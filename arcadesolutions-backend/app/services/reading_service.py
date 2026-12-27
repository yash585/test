"""POST /v1/readings: stores a batch of sensor readings in the sensor_data hypertable."""
import logging
import math
import time
from datetime import datetime, timezone

from app import config
from app.core.ids import derive
from app.db import timescale
from app.schemas.reading import Reading

log = logging.getLogger("readings")

# One statement for the whole batch. The joins keep only sensors that belong to this tenant, so a reading for a
# sensor of another tenant (or one that was never sent in a plant) is skipped. Delivery is at-least-once: a reading
# already stored (same sensor and timestamp) is skipped, so a retry never creates a copy.
_INSERT = """
INSERT INTO sensor_data (recorded_at, sensor_id, sensor_value, quality)
SELECT u.ts, u.sid, u.val, u.q
FROM unnest(%s::timestamptz[], %s::text[], %s::float8[], %s::int2[]) AS u(ts, sid, val, q)
JOIN sensor_info s ON s.id = u.sid
JOIN plc p ON p.id = s.plc_id
JOIN project j ON j.id = p.project_id AND j.tenant_id = %s
ON CONFLICT (sensor_id, recorded_at) DO NOTHING
"""


def as_utc(when: datetime) -> datetime:
    return when.replace(tzinfo=timezone.utc) if when.tzinfo is None else when.astimezone(timezone.utc)


def store_readings(tenant_id: str, readings: list[Reading]) -> dict:
    latest = datetime.fromtimestamp(time.time() + config.FUTURE_TOLERANCE_SECONDS, timezone.utc)
    rows = [(as_utc(r.timestamp), derive(tenant_id, "sensor", r.sensor_id), r.value, r.quality) for r in readings
            if math.isfinite(r.value) and as_utc(r.timestamp) <= latest]
    skipped = len(readings) - len(rows)
    if skipped:
        log.warning("Skipped %d reading(s) with a non-numeric value or a timestamp in the future", skipped)
    stored = 0
    if rows:
        with timescale.connection() as conn, conn.cursor() as cur:
            cur.execute(_INSERT, ([r[0] for r in rows], [r[1] for r in rows], [r[2] for r in rows],
                                  [r[3] for r in rows], tenant_id))
            stored = cur.rowcount
    return {"received": len(readings), "stored": stored}
