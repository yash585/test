"""Test setup.

SQLite and the config folder are temporary. The tests that need the readings database run only when
ARCADE_TEST_TSDB_URL points at an EMPTY-OR-DISPOSABLE PostgreSQL/TimescaleDB database: they truncate its tables.
Without TimescaleDB installed the tables are created as plain PostgreSQL tables (no hypertable).
"""
import os
import shutil
import sys
import tempfile
from pathlib import Path

import pytest

_TMP = tempfile.mkdtemp(prefix="arcadeweb-test-")
os.environ["ARCADE_SQLITE_PATH"] = f"{_TMP}/test.db"
os.environ["ARCADE_CONFIG_DIR"] = f"{_TMP}/configs"
TSDB = os.environ.get("ARCADE_TEST_TSDB_URL")
if TSDB:
    os.environ["ARCADE_TSDB_URL"] = TSDB
else:
    os.environ["ARCADE_TSDB_URL"] = "postgresql://nobody@127.0.0.1:1/none"        # nothing listens here

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import psycopg  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

import init_db  # noqa: E402
from app.db import sqlite  # noqa: E402
from app.main import app  # noqa: E402
from app.services.live_hub import hub  # noqa: E402

needs_tsdb = pytest.mark.skipif(not TSDB, reason="set ARCADE_TEST_TSDB_URL to run the readings-database tests")


@pytest.fixture(scope="session")
def client():
    if TSDB:
        with psycopg.connect(TSDB, autocommit=True) as conn:
            has_timescale = conn.execute("SELECT 1 FROM pg_available_extensions WHERE name = 'timescaledb'").fetchone()
            conn.execute(init_db.timescale_sql(plain=not has_timescale))
    with TestClient(app) as c:
        yield c
    shutil.rmtree(_TMP, ignore_errors=True)


@pytest.fixture(autouse=True)
def clean(client):
    """Every test starts with no tenants, no readings, no files, no live values and no failed-login history."""
    with sqlite.connect() as con:
        for table in ("auth_token", "config", "users", "tenant", "rate_event"):
            con.execute(f"DELETE FROM {table}")
    if TSDB:
        with psycopg.connect(TSDB, autocommit=True) as conn:
            conn.execute("TRUNCATE sensor_data, sensor_info, plc, project")
    hub.__init__()
    shutil.rmtree(os.environ["ARCADE_CONFIG_DIR"], ignore_errors=True)


def make_account(client, email="owner@acme.example", password="correct horse", device="dev-1"):
    """Signs a new tenant up and logs it in. Returns the login response plus handy headers."""
    r = client.post("/api/account/signup", json={"tenant_name": "Acme", "tenant_email": email,
                                                 "tenant_mob": "+911234567890", "password": password})
    assert r.status_code == 201, r.text
    r = client.post("/api/auth/login", json={"username": email, "password": password, "device_id": device,
                                             "device_name": "test"})
    assert r.status_code == 200, r.text
    tokens = r.json()
    tokens["headers"] = {"Authorization": f"Bearer {tokens['access_token']}"}
    tokens["device_id"] = device
    return tokens


def plant_body(**project):
    return {
        "tenant_id": "ignored-by-the-server",
        "project": {"id": "proj-1", "plant_name": "Main Plant", "plant_address": "1 Road", "plant_city": "Pune",
                    "plant_pincode": "411001", "plant_contact_number": "123456", **project},
        "plcs": [{"id": "plc-1", "plc_name": "PLC One", "host": "10.0.0.1", "port": "502", "enabled": "1",
                  "sensors": [
                      {"id": "sen-1", "sensor_name": "Temperature", "sensor_type": "temperature",
                       "memory_address": "40001", "unit": "C", "enabled": "1"},
                      {"id": "sen-2", "sensor_name": "Pressure", "sensor_type": "pressure",
                       "memory_address": "40002", "unit": "bar", "enabled": "1"}]}],
    }
