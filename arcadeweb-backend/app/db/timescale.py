"""TimescaleDB access through a connection pool. A database outage becomes a 503, which the desktop app retries."""
import logging
from contextlib import contextmanager

import psycopg
from psycopg_pool import ConnectionPool, PoolClosed, PoolTimeout

from app import config
from app.core.errors import Unavailable

log = logging.getLogger("timescale")
_pool = None


def open_pool() -> None:
    """Does not wait for the database: the site (login, config files) must start even when it is down."""
    global _pool
    _pool = ConnectionPool(config.TSDB_URL, min_size=1, max_size=config.TSDB_POOL_MAX, timeout=5, open=False,
                           check=ConnectionPool.check_connection, name="timescale")
    _pool.open(wait=False)


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def connection():
    """A pooled connection: commits when the block ends, rolls back when it raises."""
    if _pool is None:
        raise Unavailable("The readings database is not available. Try again later.")
    try:
        with _pool.connection() as conn:
            yield conn
    except (PoolTimeout, PoolClosed, psycopg.OperationalError) as e:
        log.error("Readings database unavailable: %s", e)
        raise Unavailable("The readings database is not available. Try again later.") from e
