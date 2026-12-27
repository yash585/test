"""PUT /v1/plant, POST /v1/readings and the dashboard reads. Needs the readings database."""
import json
from datetime import datetime, timedelta, timezone

import psycopg

from tests.conftest import TSDB, make_account, needs_tsdb, plant_body

pytestmark = needs_tsdb

NOW = datetime.now(timezone.utc).replace(microsecond=0)


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def plants(client, t):
    r = client.get("/api/v1/plants", headers=t["headers"])
    assert r.status_code == 200, r.text
    return r.json()["plants"]


def sensor_ids(client, t):
    return {s["sensor_name"]: s["id"] for p in plants(client, t) for plc in p["plcs"] for s in plc["sensors"]}


def reading(sensor, seconds_ago, value=1.0, **extra):
    return {"sensor_id": sensor, "plc_id": "plc-1", "value": value, "timestamp": iso(NOW - timedelta(seconds=seconds_ago)), **extra}


def test_plant_is_stored_and_shown(client):
    t = make_account(client)
    r = client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    assert r.status_code == 200 and r.json()["sensors"] == 2
    [plant] = plants(client, t)
    assert plant["plant_name"] == "Main Plant" and plant["plant_city"] == "Pune"
    [plc] = plant["plcs"]
    assert plc["plc_name"] == "PLC One" and plc["online"] is False
    assert {s["sensor_name"] for s in plc["sensors"]} == {"Temperature", "Pressure"}
    assert all(s["value"] is None for s in plc["sensors"])


def test_resending_the_plant_updates_it_and_creates_no_duplicates(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    body = plant_body(plant_city="Mumbai")
    body["plcs"][0]["sensors"][0]["unit"] = "F"
    assert client.put("/api/v1/plant", json=body, headers=t["headers"]).status_code == 200
    [plant] = plants(client, t)
    assert plant["plant_city"] == "Mumbai" and len(plant["plcs"]) == 1 and len(plant["plcs"][0]["sensors"]) == 2
    assert {s["unit"] for s in plant["plcs"][0]["sensors"]} == {"F", "bar"}


def test_the_tenant_comes_from_the_token_not_from_the_body(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])          # body says tenant_id "ignored-by-the-server"
    with psycopg.connect(TSDB) as conn:
        assert conn.execute("SELECT DISTINCT tenant_id FROM project").fetchall() == [(t["tenant_id"],)]


def test_two_tenants_sending_identical_desktop_ids_never_touch_each_other(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    client.put("/api/v1/plant", json=plant_body(plant_name="Plant A"), headers=a["headers"])
    client.put("/api/v1/plant", json=plant_body(plant_name="Plant B"), headers=b["headers"])      # same ids: proj-1, plc-1 ...
    assert [p["plant_name"] for p in plants(client, a)] == ["Plant A"]
    assert [p["plant_name"] for p in plants(client, b)] == ["Plant B"]
    with psycopg.connect(TSDB) as conn:
        assert conn.execute("SELECT COUNT(DISTINCT id) FROM project").fetchone()[0] == 2


def test_readings_are_stored_and_the_latest_is_shown(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    r = client.post("/api/v1/readings", headers=t["headers"], json={"tenant_id": "x", "readings": [
        reading("sen-1", 30, 20.5), reading("sen-1", 3, 21.5), reading("sen-2", 3, 4.0)]})
    assert r.status_code == 200 and r.json() == {"ok": True, "received": 3, "stored": 3}
    [plant] = plants(client, t)
    values = {s["sensor_name"]: s["value"] for s in plant["plcs"][0]["sensors"]}
    assert values == {"Temperature": 21.5, "Pressure": 4.0}
    assert plant["plcs"][0]["online"] is True


def test_sending_a_batch_twice_stores_each_reading_once(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    batch = {"readings": [reading("sen-1", 20, 1), reading("sen-1", 10, 2), reading("sen-1", 10, 2)]}   # one repeated inside the batch
    assert client.post("/api/v1/readings", json=batch, headers=t["headers"]).json()["stored"] == 2
    assert client.post("/api/v1/readings", json=batch, headers=t["headers"]).json()["stored"] == 0
    history = client.get(f"/api/v1/sensors/{sensor_ids(client, t)['Temperature']}/readings", headers=t["headers"]).json()
    assert [h["value"] for h in history] == [1, 2]                                       # oldest first


def test_readings_of_unknown_sensors_and_of_other_tenants_are_skipped(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    client.put("/api/v1/plant", json=plant_body(), headers=a["headers"])                 # only tenant A has sen-1
    r = client.post("/api/v1/readings", headers=b["headers"], json={"readings": [reading("sen-1", 5), reading("nope", 5)]})
    assert r.status_code == 200 and r.json()["stored"] == 0
    with psycopg.connect(TSDB) as conn:
        assert conn.execute("SELECT COUNT(*) FROM sensor_data").fetchone()[0] == 0


def test_a_future_timestamp_and_a_non_finite_value_are_skipped(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    batch = {"readings": [reading("sen-1", -3 * 86400, 1), {**reading("sen-1", 5), "value": float("nan")}, reading("sen-1", 5, 7)]}
    raw = json.dumps(batch)                                                              # writes the NaN literal; httpx's json= refuses to
    r = client.post("/api/v1/readings", content=raw, headers={**t["headers"], "Content-Type": "application/json"})
    assert r.json() == {"ok": True, "received": 3, "stored": 1}


def test_timestamps_without_a_zone_are_taken_as_utc(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    naive = (NOW - timedelta(seconds=5)).strftime("%Y-%m-%dT%H:%M:%S")
    client.post("/api/v1/readings", headers=t["headers"], json={"readings": [
        {"sensor_id": "sen-1", "value": 3, "timestamp": naive}]})
    [h] = client.get(f"/api/v1/sensors/{sensor_ids(client, t)['Temperature']}/readings", headers=t["headers"]).json()
    assert h["timestamp"].startswith(naive)


def test_malformed_payloads_are_422(client):
    t = make_account(client)
    assert client.post("/api/v1/readings", headers=t["headers"], json={"readings": [{"sensor_id": "s", "value": "abc", "timestamp": "x"}]}).status_code == 422
    assert client.post("/api/v1/readings", headers=t["headers"], json={"readings": [{"sensor_id": "s", "value": 1, "timestamp": iso(NOW), "quality": 9}]}).status_code == 422
    assert client.post("/api/v1/readings", headers=t["headers"], json={}).status_code == 422
    assert client.put("/api/v1/plant", headers=t["headers"], json={"project": {"id": "p"}}).status_code == 422
    body = plant_body()
    body["project"]["plant_name"] = "x" * 101                                            # longer than the VARCHAR(100) column
    assert client.put("/api/v1/plant", headers=t["headers"], json=body).status_code == 422


def test_duplicate_names_in_one_plant_are_422_and_change_nothing(client):
    t = make_account(client)
    body = plant_body()
    body["plcs"][0]["sensors"][1]["sensor_name"] = "Temperature"                        # two sensors with one name in one PLC
    assert client.put("/api/v1/plant", json=body, headers=t["headers"]).status_code == 422
    assert plants(client, t) == []


def test_history_of_another_tenants_sensor_is_404(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    client.put("/api/v1/plant", json=plant_body(), headers=a["headers"])
    sid = sensor_ids(client, a)["Temperature"]
    assert client.get(f"/api/v1/sensors/{sid}/readings", headers=a["headers"]).status_code == 200
    assert client.get(f"/api/v1/sensors/{sid}/readings", headers=b["headers"]).status_code == 404
    assert client.get("/api/v1/sensors/unknown/readings", headers=a["headers"]).status_code == 404


def test_history_limit_is_validated(client):
    t = make_account(client)
    assert client.get("/api/v1/sensors/x/readings?limit=0", headers=t["headers"]).status_code == 422
    assert client.get("/api/v1/sensors/x/readings?limit=5000", headers=t["headers"]).status_code == 422


def test_a_large_batch_is_stored_in_one_request(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    batch = {"readings": [reading("sen-1", i, float(i)) for i in range(1, 501)]}
    assert client.post("/api/v1/readings", json=batch, headers=t["headers"]).json()["stored"] == 500


def test_health_reports_the_readings_database(client):
    assert client.get("/api/health").json() == {"status": "ok", "readings_db": True}


def history(client, t, sensor, range_key):
    r = client.get(f"/api/v1/sensors/{sensor}/history", params={"range": range_key}, headers=t["headers"])
    assert r.status_code == 200, r.text
    return r.json()


def test_history_is_averaged_into_buckets_with_a_summary_of_the_whole_window(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    hour = 3600
    client.post("/api/v1/readings", headers=t["headers"], json={"readings": [
        reading("sen-1", 30 * hour, 1000),                       # 30 h old: outside the 24 h window, inside the 7 d one
        reading("sen-1", 5 * hour + 60, 10), reading("sen-1", 5 * hour, 20),         # the same 3-hour bucket
        reading("sen-1", 60, 40)]})
    sid = sensor_ids(client, t)["Temperature"]

    day = history(client, t, sid, "24h")
    assert (day["range"], day["bucket_seconds"]) == ("24h", 3 * 3600)
    assert [p["count"] for p in day["points"]] == [2, 1]
    assert day["points"][0]["avg"] == 15 and (day["points"][0]["min"], day["points"][0]["max"]) == (10, 20)
    assert day["summary"] == {"min": 10, "max": 40, "avg": (10 + 20 + 40) / 3, "count": 3}
    assert day["points"][0]["start"] < day["points"][1]["start"]

    week = history(client, t, sid, "7d")
    assert week["bucket_seconds"] == 86400 and week["summary"]["count"] == 4 and week["summary"]["max"] == 1000
    month = history(client, t, sid, "30d")
    assert month["bucket_seconds"] == 5 * 86400 and month["summary"]["count"] == 4


def test_history_of_a_sensor_without_readings_is_empty_not_an_error(client):
    t = make_account(client)
    client.put("/api/v1/plant", json=plant_body(), headers=t["headers"])
    empty = history(client, t, sensor_ids(client, t)["Pressure"], "7d")
    assert empty["points"] == [] and empty["summary"] is None


def test_history_rejects_other_ranges_and_other_tenants(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    client.put("/api/v1/plant", json=plant_body(), headers=a["headers"])
    sid = sensor_ids(client, a)["Temperature"]
    assert client.get(f"/api/v1/sensors/{sid}/history?range=1y", headers=a["headers"]).status_code == 422
    assert client.get(f"/api/v1/sensors/{sid}/history?range=24h", headers=b["headers"]).status_code == 404
    assert client.get(f"/api/v1/sensors/{sid}/history?range=24h").status_code == 401
