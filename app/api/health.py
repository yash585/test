from fastapi import APIRouter

from app.core.errors import Unavailable
from app.db import sqlite, timescale

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    """200 while the service runs; `readings_db` says whether TimescaleDB answers."""
    with sqlite.connect() as con:
        con.execute("SELECT 1")
    try:
        with timescale.connection() as conn:
            conn.execute("SELECT 1")
        readings_db = True
    except Unavailable:
        readings_db = False
    return {"status": "ok", "readings_db": readings_db}
