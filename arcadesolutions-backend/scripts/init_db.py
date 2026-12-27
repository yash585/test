"""Creates the tables in both databases. Safe to run again.

    python scripts/init_db.py             SQLite + TimescaleDB
    python scripts/init_db.py --plain     SQLite + plain PostgreSQL, WITHOUT the TimescaleDB extension and hypertable
                                          (development and tests on a machine that has no TimescaleDB)

ARCADE_TSDB_URL must name a role allowed to CREATE EXTENSION timescaledb (for example postgres); the web service
itself only needs ordinary read/write rights on the tables afterwards.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import psycopg  # noqa: E402

from app import config  # noqa: E402
from app.db import sqlite  # noqa: E402

SCHEMA = Path(__file__).resolve().parent.parent / "app" / "db" / "timescale_schema.sql"


def timescale_sql(plain: bool) -> str:
    sql = SCHEMA.read_text()
    if plain:
        sql = re.sub(r"CREATE EXTENSION[^;]*;", "", sql)
        sql = re.sub(r"\)\s*WITH\s*\(.*?\);", ");", sql, flags=re.S)
    return sql


def main() -> None:
    plain = "--plain" in sys.argv[1:]
    sqlite.init()
    print(f"SQLite ready: {config.SQLITE_PATH}")
    with psycopg.connect(config.TSDB_URL) as conn:
        conn.execute(timescale_sql(plain))
    print("TimescaleDB tables ready" + (" (plain PostgreSQL, no hypertable)" if plain else ""))


if __name__ == "__main__":
    main()
