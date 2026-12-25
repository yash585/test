"""WSS /ws/live: handshake authentication, live frames, and the dashboard's Live/Offline state."""
import json
import time
from datetime import datetime, timedelta, timezone

import pytest
from starlette.websockets import WebSocketDisconnect

from app import config
from app.db import sqlite
from tests.conftest import make_account, needs_tsdb, plant_body


def stamp(seconds_ago=0):
    return (datetime.now(timezone.utc) - timedelta(seconds=seconds_ago)).strftime("%Y-%m-%dT%H:%M:%SZ")


def test_handshake_without_a_valid_token_is_refused(client):
    for headers in ({}, {"Authorization": "Bearer nonsense"}):
        with pytest.raises(WebSocketDisconnect):
            with client.websocket_connect("/api/ws/live", headers=headers):
                pass


def test_a_token_is_not_accepted_from_the_url(client):
    t = make_account(client)
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect(f"/api/ws/live?token={t['access_token']}"):
            pass


def test_garbage_frames_are_ignored_and_the_connection_stays_open(client):
    t = make_account(client)
    with client.websocket_connect("/api/ws/live", headers=t["headers"]) as ws:
        for junk in ("not json", "[]", "123", json.dumps({"type": "reading"}), json.dumps({"type": "other"}), "x" * 70000):
            ws.send_text(junk)
        ws.send_bytes(b"\x00\x01")
        ws.send_text(json.dumps({"type": "plc_status", "plc_id": "plc-1", "status": "connected"}))     # still processed


@needs_tsdb
def test_live_frames_show_up_on_the_dashboard(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    with client.websocket_connect("/api/ws/live", headers=t["headers"]) as ws:
        ws.send_text(json.dumps({"type": "reading", "sensor_id": "sen-1", "plc_id": "plc-1", "value": 55.5, "timestamp": stamp(1)}))
        ws.send_text(json.dumps({"type": "plc_status", "plc_id": "plc-1", "status": "connected", "last_response": stamp(1)}))
    [plant] = client.get("/api/v1/plants", headers=t["headers"]).json()["plants"]
    [plc] = plant["plcs"]
    assert plc["status"] == "connected" and plc["online"] is True
    assert {s["sensor_name"]: s["value"] for s in plc["sensors"]}["Temperature"] == 55.5


@needs_tsdb
def test_a_no_response_status_marks_the_plc_offline_even_with_a_fresh_reading(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    with client.websocket_connect("/api/ws/live", headers=t["headers"]) as ws:
        ws.send_text(json.dumps({"type": "reading", "sensor_id": "sen-1", "value": 1, "timestamp": stamp(1)}))
        ws.send_text(json.dumps({"type": "plc_status", "plc_id": "plc-1", "status": "no-response"}))
    [plant] = client.get("/api/v1/plants", headers=t["headers"]).json()["plants"]
    assert plant["plcs"][0]["online"] is False


@needs_tsdb
def test_live_frames_of_one_tenant_never_reach_another(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    for t in (a, b):
        client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    with client.websocket_connect("/api/ws/live", headers=a["headers"]) as ws:
        ws.send_text(json.dumps({"type": "reading", "sensor_id": "sen-1", "value": 99, "timestamp": stamp(1)}))
    [pb] = client.get("/api/v1/plants", headers=b["headers"]).json()["plants"]
    assert all(s["value"] is None for s in pb["plcs"][0]["sensors"])


def test_the_connection_is_closed_when_the_access_token_runs_out(client, monkeypatch):
    monkeypatch.setattr(config, "ACCESS_SECONDS", 1)
    t = make_account(client)
    with client.websocket_connect("/api/ws/live", headers=t["headers"]) as ws:
        time.sleep(2.2)
        with pytest.raises(WebSocketDisconnect):
            ws.receive_text()


def test_the_page_is_served(client):
    r = client.get("/")
    assert r.status_code == 200 and "Arcade" in r.text and r.headers["x-frame-options"] == "DENY"
