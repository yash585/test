"""WSS /api/ws/live: live reading and PLC-status frames from the desktop app.

Authenticated by the Authorization header of the handshake. The connection is closed when that access token
runs out; the desktop app then reconnects with a fresh one, so a logout takes effect within one token lifetime.
"""
import asyncio
import json
import logging
import time

from fastapi import APIRouter, WebSocket
from pydantic import ValidationError

from app.core.deps import authenticate, bearer_token
from app.core.ids import derive
from app.schemas.reading import LivePlcStatus, LiveReading
from app.services.live_hub import hub
from app.services.reading_service import as_utc

log = logging.getLogger("live")
router = APIRouter()
MAX_FRAME = 64 * 1024


def handle_frame(tenant_id: str, text: str) -> None:
    """One frame. Anything that is not understood is ignored; a bad frame never closes the connection."""
    if len(text) > MAX_FRAME:
        return
    try:
        frame = json.loads(text)
        kind = frame.get("type")
        if kind == "reading":
            r = LiveReading.model_validate(frame)
            hub.set_reading(tenant_id, derive(tenant_id, "sensor", r.sensor_id), as_utc(r.timestamp), r.value)
        elif kind == "plc_status":
            s = LivePlcStatus.model_validate(frame)
            hub.set_status(tenant_id, derive(tenant_id, "plc", s.plc_id), s.status)
    except (ValueError, AttributeError, ValidationError):
        pass


@router.websocket("/ws/live")
async def live(ws: WebSocket):
    caller = await asyncio.to_thread(authenticate, bearer_token(ws.headers.get("authorization")))
    if caller is None:
        await ws.close(code=1008)                   # refused before the handshake completes
        return
    await ws.accept()
    while True:
        remaining = caller.expires_at - time.time()
        if remaining <= 0:
            await ws.close(code=1000)
            return
        try:
            message = await asyncio.wait_for(ws.receive(), timeout=remaining)
        except asyncio.TimeoutError:
            continue                                # the next pass closes the connection
        if message["type"] == "websocket.disconnect":
            return
        if message.get("text"):
            handle_frame(caller.tenant_id, message["text"])
