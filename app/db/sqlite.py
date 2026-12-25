"""SQLite access: one short-lived connection per use, WAL mode so readers never block the writer."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path

from app import config

_SCHEMA = Path(__file__).with_name("sqlite_schema.sql")


@contextmanager
def connect():
    """Commits when the block ends, rolls back when it raises. SELECTs run without a transaction; the first
    INSERT/UPDATE/DELETE takes SQLite's write lock, so nothing slow (password hashing) may run after it."""
    con = sqlite3.connect(config.SQLITE_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    try:
        yield con
        con.commit()
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def init() -> None:
    Path(config.SQLITE_PATH).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(config.SQLITE_PATH, timeout=10)
    try:
        con.execute("PRAGMA journal_mode=WAL")
        con.executescript(_SCHEMA.read_text())
    finally:
        con.close()
