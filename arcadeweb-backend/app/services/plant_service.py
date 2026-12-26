"""PUT /v1/plant: stores the desktop app's project, PLCs and sensors in TimescaleDB."""
import psycopg

from app.core.errors import Invalid
from app.core.ids import derive
from app.db import timescale
from app.schemas.plant import PlantRequest

_PROJECT = """
INSERT INTO project (id, tenant_id, plant_name, plant_address, plant_city, plant_pincode, plant_contact_number)
VALUES (%s, %s, %s, %s, %s, %s, %s)
ON CONFLICT (id) DO UPDATE SET
    plant_name = EXCLUDED.plant_name, plant_address = EXCLUDED.plant_address, plant_city = EXCLUDED.plant_city,
    plant_pincode = EXCLUDED.plant_pincode, plant_contact_number = EXCLUDED.plant_contact_number, updated_at = NOW()
WHERE project.tenant_id = EXCLUDED.tenant_id
"""

_PLC = """
INSERT INTO plc (id, project_id, plc_name) VALUES (%s, %s, %s)
ON CONFLICT (id) DO UPDATE SET plc_name = EXCLUDED.plc_name, updated_at = NOW()
"""

_SENSOR = """
INSERT INTO sensor_info (id, plc_id, sensor_name, sensor_type, memory_address, unit, is_active)
VALUES (%s, %s, %s, %s, %s, %s, %s)
ON CONFLICT (id) DO UPDATE SET
    sensor_name = EXCLUDED.sensor_name, sensor_type = EXCLUDED.sensor_type, memory_address = EXCLUDED.memory_address,
    unit = EXCLUDED.unit, is_active = EXCLUDED.is_active, updated_at = NOW()
"""


def upsert_plant(tenant_id: str, body: PlantRequest) -> dict:
    """Upsert by tenant + the desktop's IDs, all or nothing. Rows that are no longer sent are left as they are
    (their readings stay), so removing a PLC on the desktop never deletes history."""
    p = body.project
    project_id = derive(tenant_id, "project", p.id)
    plcs, sensors = [], []
    for plc in body.plcs:
        plc_id = derive(tenant_id, "plc", plc.id)
        plcs.append((plc_id, project_id, plc.plc_name))
        for s in plc.sensors:
            sensors.append((derive(tenant_id, "sensor", s.id), plc_id, s.sensor_name, s.sensor_type,
                            s.memory_address, s.unit or None, s.enabled))
    try:
        with timescale.connection() as conn, conn.cursor() as cur:
            cur.execute(_PROJECT, (project_id, tenant_id, p.plant_name, p.plant_address or None, p.plant_city or None,
                                   p.plant_pincode or None, p.plant_contact_number or None))
            if plcs:
                cur.executemany(_PLC, plcs)
            if sensors:
                cur.executemany(_SENSOR, sensors)
    except psycopg.errors.UniqueViolation as e:
        raise Invalid("Two plants, PLCs or sensors in this request have the same name.") from e
    return {"plcs": len(plcs), "sensors": len(sensors)}
