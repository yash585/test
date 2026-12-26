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


# Columns added to the agreed tenant/users tables for the web app. Added in code (not in sqlite_schema.sql) so a
# database created earlier is upgraded in place the next time the service starts.
_ADDED_COLUMNS = (
    ("tenant", "workspace_id", "TEXT"),      # the short name the account owner chose at signup ("@acme"); tenant_id stays internal
    ("users", "first_name", "TEXT"),
    ("users", "last_name", "TEXT"),
)


def init() -> None:
    Path(config.SQLITE_PATH).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(config.SQLITE_PATH, timeout=10)
    try:
        con.execute("PRAGMA journal_mode=WAL")
        con.executescript(_SCHEMA.read_text())
        for table, column, ddl in _ADDED_COLUMNS:
            if column not in [row[1] for row in con.execute(f"PRAGMA table_info({table})")]:
                con.execute(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")
        con.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_workspace_id ON tenant (workspace_id)")   # NULLs may repeat
        con.commit()
    finally:
        con.close()
