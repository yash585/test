"""When the readings database is down, login and the config files keep working and the desktop gets a retryable 503."""
from app.db import timescale
from tests.conftest import make_account, plant_body


def test_a_readings_database_outage_is_a_503_and_does_not_stop_the_site(client, monkeypatch):
    t = make_account(client)
    monkeypatch.setattr(timescale, "_pool", None)
    assert client.put("/api/v1/plant", json=plant_body(), headers=t["headers"]).status_code == 503
    assert client.post("/api/v1/readings", headers=t["headers"], json={"readings": [
        {"sensor_id": "s", "value": 1, "timestamp": "2026-01-01T00:00:00Z"}]}).status_code == 503
    assert client.get("/api/v1/plants", headers=t["headers"]).status_code == 503
    assert client.get("/api/health").json() == {"status": "ok", "readings_db": False}
    assert client.get("/api/v1/configs", headers=t["headers"]).status_code == 200
    assert client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "correct horse"}).status_code == 200


def test_an_empty_batch_needs_no_database(client):
    t = make_account(client)
    assert client.post("/api/v1/readings", headers=t["headers"], json={"readings": []}).json() == {"ok": True, "received": 0, "stored": 0}
