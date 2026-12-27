"""IDs.

new_id()  random 30-character IDs for things this server creates (tenant, user, config file), made with
          the same id_generator.py the desktop app uses.
derive()  the ID under which a desktop record is stored. The desktop's own IDs are only unique inside one
          installation (two plants called "Main" produce the same ID), so the server stores each record under
          sha256(tenant + kind + desktop ID). One tenant can therefore never overwrite or read another's rows.
"""
import hashlib

from app.utils.id_generator import generate


def new_id(con, table: str, column: str) -> str:
    """Random ID not yet used in `table` (table and column are constants in the callers, never user input)."""
    while True:
        candidate = generate([])
        if not con.execute(f"SELECT 1 FROM {table} WHERE {column} = ?", (candidate,)).fetchone():
            return candidate


def derive(tenant_id: str, kind: str, client_id: str) -> str:
    return hashlib.sha256(f"arcadeweb:{kind}:{tenant_id}:{client_id}".encode()).hexdigest()[:30]
