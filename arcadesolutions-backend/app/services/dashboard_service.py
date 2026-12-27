"""What the web dashboard shows: the tenant's plants with each sensor's latest value, and one sensor's history."""
from datetime import datetime, timedelta, timezone

from app import config
from app.core.errors import NotFound
from app.db import timescale
from app.services.live_hub import hub
from app.services.reading_service import as_utc

_PLANTS = """
SELECT j.id AS project_id, j.plant_name, j.plant_address, j.plant_city, j.plant_pincode, j.plant_contact_number,
       p.id AS plc_id, p.plc_name,
       s.id AS sensor_id, s.sensor_name, s.sensor_type, s.memory_address, s.unit, s.is_active,
       d.recorded_at, d.sensor_value
FROM project j
LEFT JOIN plc p ON p.project_id = j.id
LEFT JOIN sensor_info s ON s.plc_id = p.id
LEFT JOIN LATERAL (SELECT recorded_at, sensor_value FROM sensor_data WHERE sensor_id = s.id
                   ORDER BY recorded_at DESC LIMIT 1) d ON TRUE
WHERE j.tenant_id = %s
ORDER BY j.plant_name, p.plc_name, s.sensor_name
"""

_OWNED = """
SELECT 1 FROM sensor_info s JOIN plc p ON p.id = s.plc_id JOIN project j ON j.id = p.project_id
WHERE s.id = %s AND j.tenant_id = %s
"""

_HISTORY = "SELECT recorded_at, sensor_value FROM sensor_data WHERE sensor_id = %s ORDER BY recorded_at DESC LIMIT %s"

# range -> (how far back, bucket size in seconds): 8 points for a day, 7 for a week, 6 for a month
RANGES = {"24h": (timedelta(hours=24), 3 * 3600), "7d": (timedelta(days=7), 24 * 3600), "30d": (timedelta(days=30), 5 * 24 * 3600)}

# Buckets are aligned to the start of the window. date_bin works on plain PostgreSQL and on TimescaleDB.
_BUCKETS = """
SELECT date_bin(make_interval(secs => %s), recorded_at, %s::timestamptz) AS bucket,
       AVG(sensor_value), MIN(sensor_value), MAX(sensor_value), COUNT(*)
FROM sensor_data WHERE sensor_id = %s AND recorded_at >= %s AND recorded_at <= %s
GROUP BY 1 ORDER BY 1
"""


def iso(when: datetime) -> str:
    return as_utc(when).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def list_plants(tenant_id: str) -> dict:
    with timescale.connection() as conn, conn.cursor() as cur:
        cur.execute(_PLANTS, (tenant_id,))
        rows = cur.fetchall()
        columns = [c.name for c in cur.description]

    plants: dict[str, dict] = {}
    plcs: dict[str, dict] = {}
    for values in rows:
        r = dict(zip(columns, values))
        plant = plants.get(r["project_id"])
        if plant is None:
            plant = plants[r["project_id"]] = {
                "id": r["project_id"], "plant_name": r["plant_name"], "plant_address": r["plant_address"],
                "plant_city": r["plant_city"], "plant_pincode": r["plant_pincode"],
                "plant_contact_number": r["plant_contact_number"], "plcs": []}
        if r["plc_id"] is None:
            continue
        plc = plcs.get(r["plc_id"])
        if plc is None:
            plc = plcs[r["plc_id"]] = {"id": r["plc_id"], "plc_name": r["plc_name"], "sensors": [], "_newest": None}
            plant["plcs"].append(plc)
        if r["sensor_id"] is None:
            continue

        when, value = r["recorded_at"], r["sensor_value"]
        live = hub.sensor(tenant_id, r["sensor_id"])
        if live and (when is None or live[0] > as_utc(when)):          # a live value newer than the stored one
            when, value = live
        if when is not None and (plc["_newest"] is None or as_utc(when) > plc["_newest"]):
            plc["_newest"] = as_utc(when)
        plc["sensors"].append({"id": r["sensor_id"], "sensor_name": r["sensor_name"], "sensor_type": r["sensor_type"],
                               "memory_address": r["memory_address"], "unit": r["unit"], "is_active": r["is_active"],
                               "value": value, "timestamp": iso(when) if when else None})

    now = datetime.now(timezone.utc)
    for plc_id, plc in plcs.items():
        newest = plc.pop("_newest")
        status = hub.plc_status(tenant_id, plc_id)
        plc["status"] = status
        plc["last_reading"] = iso(newest) if newest else None
        plc["online"] = (status != "no-response" and newest is not None
                         and (now - newest).total_seconds() <= config.LIVE_STALE_SECONDS)
    return {"plants": list(plants.values())}


def sensor_history(tenant_id: str, sensor_id: str, limit: int) -> list[dict]:
    """Newest `limit` readings of one sensor of this tenant, oldest first."""
    with timescale.connection() as conn, conn.cursor() as cur:
        cur.execute(_OWNED, (sensor_id, tenant_id))
        if cur.fetchone() is None:
            raise NotFound("Sensor not found")
        cur.execute(_HISTORY, (sensor_id, limit))
        rows = cur.fetchall()
    return [{"timestamp": iso(when), "value": value} for when, value in reversed(rows)]


def sensor_history_range(tenant_id: str, sensor_id: str, range_key: str) -> dict:
    """Averaged readings of one sensor over the last 24 hours, 7 days or 30 days, for the sensor page's chart.
    Buckets with no readings are left out. `summary` covers every reading in the window."""
    span, bucket_seconds = RANGES[range_key]
    end = datetime.now(timezone.utc)
    start = end - span
    with timescale.connection() as conn, conn.cursor() as cur:
        cur.execute(_OWNED, (sensor_id, tenant_id))
        if cur.fetchone() is None:
            raise NotFound("Sensor not found")
        cur.execute(_BUCKETS, (float(bucket_seconds), start, sensor_id, start, end))
        rows = cur.fetchall()
    points = [{"start": iso(when), "avg": avg, "min": low, "max": high, "count": count} for when, avg, low, high, count in rows]
    total = sum(p["count"] for p in points)
    summary = ({"min": min(p["min"] for p in points), "max": max(p["max"] for p in points),
                "avg": sum(p["avg"] * p["count"] for p in points) / total, "count": total} if total else None)
    return {"range": range_key, "bucket_seconds": bucket_seconds, "start": iso(start), "end": iso(end),
            "points": points, "summary": summary}
