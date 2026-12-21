"""
Minimal arcadesolutions.in backend: exactly the requests the ArcadeOT desktop app sends, nothing else.

  POST /api/auth/login      Site ID + password          -> access_token, refresh_token, expires_in
  POST /api/auth/refresh    refresh_token + device_id   -> new tokens (the refresh token is single-use)
  POST /api/auth/logout     refresh_token + device_id   -> forgets that device's tokens
  PUT  /api/v1/plant        project, PLCs and sensors   -> upsert
  POST /api/v1/readings     batch of sensor readings    -> stored (duplicates ignored)
  WS   /api/ws/live         live "reading" / "plc_status" frames from the desktop app

Run:   pip install -r requirements.txt
       python create_site.py <site-id>              (creates a login; asks for the password)
       uvicorn main:app --host 127.0.0.1 --port 9000
Put it behind HTTPS (nginx / Caddy) at https://arcadesolutions.in/api; the WebSocket needs the Upgrade headers passed through.
"""
import asyncio
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, ConfigDict, Field, ValidationError

DB_PATH = os.getenv("ARCADE_WEB_DB", str(Path(__file__).with_name("arcadeweb.db")))
ACCESS_SECONDS = 900                    # the desktop app refreshes 30 s before this runs out
REFRESH_SECONDS = 30 * 24 * 3600

SCHEMA = """
CREATE TABLE IF NOT EXISTS sites    (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tokens   (token_hash TEXT PRIMARY KEY, site_id INTEGER NOT NULL, kind TEXT NOT NULL,
                                     device_id TEXT NOT NULL, expires_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS projects (site_id INTEGER, id TEXT, tenant_id TEXT, plant_name TEXT, plant_address TEXT,
                                     plant_city TEXT, plant_pincode TEXT, plant_contact_number TEXT, timezone TEXT,
                                     PRIMARY KEY (site_id, id));
CREATE TABLE IF NOT EXISTS plcs     (site_id INTEGER, id TEXT, project_id TEXT, plc_name TEXT, config_id TEXT, plc_type TEXT,
                                     host TEXT, port INTEGER, slave_id INTEGER, enabled INTEGER, PRIMARY KEY (site_id, id));
CREATE TABLE IF NOT EXISTS sensors  (site_id INTEGER, id TEXT, plc_id TEXT, sensor_name TEXT, sensor_type TEXT,
                                     memory_address TEXT, config_id TEXT, unit TEXT, enabled INTEGER, PRIMARY KEY (site_id, id));
CREATE TABLE IF NOT EXISTS readings (site_id INTEGER, sensor_id TEXT, timestamp TEXT, plc_id TEXT, value REAL,
                                     PRIMARY KEY (site_id, sensor_id, timestamp)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS plc_status (site_id INTEGER, plc_id TEXT, status TEXT, last_response TEXT, PRIMARY KEY (site_id, plc_id));
"""


# ---- database ----------------------------------------------------------------------------------
@contextmanager
def db():
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    try:
        yield con
        con.commit()
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def init_db():
    with db() as con:
        con.execute("PRAGMA journal_mode=WAL")
        con.executescript(SCHEMA)


# ---- passwords and tokens (standard library only) ------------------------------------------------------
def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}${hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()}"


def verify_password(password: str, stored: str) -> bool:
    salt, _, digest = stored.partition("$")
    expected = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1).hex()
    return hmac.compare_digest(expected, digest)


_DUMMY_HASH = hash_password("unused")          # checked when the username is unknown, so timing does not reveal it


def sha(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def issue_tokens(con, site_id: int, device_id: str) -> dict:
    now = time.time()
    con.execute("DELETE FROM tokens WHERE expires_at < ?", (now,))
    out = {"expires_in": ACCESS_SECONDS}
    for kind, ttl in (("access", ACCESS_SECONDS), ("refresh", REFRESH_SECONDS)):
        token = secrets.token_urlsafe(32)
        con.execute("INSERT INTO tokens VALUES (?,?,?,?,?)", (sha(token), site_id, kind, device_id, now + ttl))
        out[f"{kind}_token"] = token
    return out


def site_from_token(token: str) -> Optional[int]:
    with db() as con:
        row = con.execute("SELECT site_id FROM tokens WHERE token_hash=? AND kind='access' AND expires_at>?",
                          (sha(token), time.time())).fetchone()
    return row["site_id"] if row else None


def bearer(authorization: Optional[str]) -> str:
    scheme, _, token = (authorization or "").partition(" ")
    return token if scheme.lower() == "bearer" else ""


def current_site(authorization: Optional[str] = Header(None)) -> int:
    site_id = site_from_token(bearer(authorization)) if bearer(authorization) else None
    if site_id is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return site_id


# ---- request bodies (lenient on purpose: the desktop app drops a batch the server answers 422 to) -----------------
class Loose(BaseModel):
    model_config = ConfigDict(extra="ignore")


class LoginBody(Loose):
    username: str
    password: str
    device_id: str = ""
    device_name: str = ""


class RefreshBody(Loose):
    refresh_token: str
    device_id: str = ""


class Sensor(Loose):
    id: str
    sensor_name: str = ""
    sensor_type: str = ""
    memory_address: str = ""
    config_id: str = ""
    unit: str = ""
    enabled: bool = True


class Plc(Loose):
    id: str
    project_id: str = ""
    plc_name: str = ""
    config_id: str = ""
    plc_type: str = ""
    host: str = ""
    port: int = 502
    slave_id: int = 1
    enabled: bool = True
    sensors: list[Sensor] = []


class Project(Loose):
    id: str
    tenant_id: str = ""
    plant_name: str = ""
    plant_address: str = ""
    plant_city: str = ""
    plant_pincode: str = ""
    plant_contact_number: str = ""
    timezone: str = ""


class PlantBody(Loose):
    project: Project
    plcs: list[Plc] = []


class Reading(Loose):
    sensor_id: str
    plc_id: str = ""
    value: float
    timestamp: str


class ReadingsBody(Loose):
    readings: list[Reading] = Field(max_length=5000)


class PlcStatus(Loose):
    plc_id: str
    status: str
    last_response: Optional[str] = None


def store_readings(con, site_id: int, readings: list) -> None:
    con.executemany("INSERT OR IGNORE INTO readings VALUES (?,?,?,?,?)",
                    [(site_id, r.sensor_id, r.timestamp, r.plc_id, r.value) for r in readings])


# ---- routes ------------------------------------------------------------------------------------------------------
router = APIRouter(prefix="/api")


@router.post("/auth/login")
def login(body: LoginBody):
    with db() as con:
        site = con.execute("SELECT id, password_hash FROM sites WHERE username=?", (body.username,)).fetchone()
        valid = verify_password(body.password, site["password_hash"] if site else _DUMMY_HASH)
        if not site or not valid:
            raise HTTPException(status_code=401, detail="Invalid username or password")
        return issue_tokens(con, site["id"], body.device_id)


@router.post("/auth/refresh")
def refresh(body: RefreshBody):
    with db() as con:
        row = con.execute("SELECT * FROM tokens WHERE token_hash=? AND kind='refresh'", (sha(body.refresh_token),)).fetchone()
        if not row or row["expires_at"] < time.time() or row["device_id"] != body.device_id:
            raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
        con.execute("DELETE FROM tokens WHERE token_hash=?", (row["token_hash"],))    # single-use: rotated on every refresh
        return issue_tokens(con, row["site_id"], row["device_id"])


@router.post("/auth/logout")
def logout(body: RefreshBody):
    with db() as con:
        row = con.execute("SELECT site_id, device_id FROM tokens WHERE token_hash=? AND kind='refresh'",
                          (sha(body.refresh_token),)).fetchone()
        if row:
            con.execute("DELETE FROM tokens WHERE site_id=? AND device_id=?", (row["site_id"], row["device_id"]))
    return {"ok": True}


@router.put("/v1/plant")
def put_plant(body: PlantBody, site_id: int = Depends(current_site)):
    p = body.project
    with db() as con:
        con.execute("INSERT OR REPLACE INTO projects VALUES (?,?,?,?,?,?,?,?,?)",
                    (site_id, p.id, p.tenant_id, p.plant_name, p.plant_address, p.plant_city, p.plant_pincode,
                     p.plant_contact_number, p.timezone))
        for plc in body.plcs:
            con.execute("INSERT OR REPLACE INTO plcs VALUES (?,?,?,?,?,?,?,?,?,?)",
                        (site_id, plc.id, plc.project_id or p.id, plc.plc_name, plc.config_id, plc.plc_type, plc.host,
                         plc.port, plc.slave_id, int(plc.enabled)))
            for s in plc.sensors:
                con.execute("INSERT OR REPLACE INTO sensors VALUES (?,?,?,?,?,?,?,?,?)",
                            (site_id, s.id, plc.id, s.sensor_name, s.sensor_type, s.memory_address, s.config_id, s.unit,
                             int(s.enabled)))
    return {"ok": True}


@router.post("/v1/readings")
def post_readings(body: ReadingsBody, site_id: int = Depends(current_site)):
    with db() as con:
        store_readings(con, site_id, body.readings)
    return {"ok": True, "received": len(body.readings)}


def save_event(site_id: int, event) -> None:
    """One live frame from the desktop app. Frames that are not understood are ignored."""
    try:
        kind = event.get("type")
        with db() as con:
            if kind == "reading":
                store_readings(con, site_id, [Reading.model_validate(event)])      # the same row arrives later in a batch: ignored then
            elif kind == "plc_status":
                s = PlcStatus.model_validate(event)
                con.execute("INSERT OR REPLACE INTO plc_status VALUES (?,?,?,?)", (site_id, s.plc_id, s.status, s.last_response))
    except (ValidationError, AttributeError):
        pass


@router.websocket("/ws/live")
async def live(ws: WebSocket):
    site_id = site_from_token(bearer(ws.headers.get("authorization"))) if bearer(ws.headers.get("authorization")) else None
    if site_id is None:
        await ws.close(code=1008)
        return
    await ws.accept()
    try:
        while True:
            try:
                event = json.loads(await ws.receive_text())
            except ValueError:
                continue
            await asyncio.to_thread(save_event, site_id, event)
    except WebSocketDisconnect:
        pass


@asynccontextmanager
async def lifespan(_app):
    init_db()
    yield


app = FastAPI(title="arcadesolutions.in API", lifespan=lifespan)
app.include_router(router)
