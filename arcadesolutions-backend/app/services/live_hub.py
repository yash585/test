"""Latest live values and PLC statuses pushed over WSS /ws/live, kept in memory only.

History is stored from POST /v1/readings (at-least-once, retried). The live frames are not stored again; they only
make the dashboard fresher and carry the one thing no table holds: whether a PLC is answering. After a restart the
hub is empty and the dashboard falls back to the stored readings. Run one worker process (see README).
"""
import threading
from datetime import datetime
from typing import Optional

MAX_SENSORS_PER_TENANT = 20000
MAX_PLCS_PER_TENANT = 2000


class LiveHub:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._sensors: dict[str, dict[str, tuple[datetime, float]]] = {}
        self._plcs: dict[str, dict[str, str]] = {}

    def set_reading(self, tenant_id: str, sensor_id: str, when: datetime, value: float) -> None:
        with self._lock:
            sensors = self._sensors.setdefault(tenant_id, {})
            current = sensors.get(sensor_id)
            if current is None and len(sensors) >= MAX_SENSORS_PER_TENANT:
                return                                      # a client inventing IDs cannot grow memory without limit
            if current is None or when >= current[0]:
                sensors[sensor_id] = (when, value)

    def set_status(self, tenant_id: str, plc_id: str, status: str) -> None:
        with self._lock:
            plcs = self._plcs.setdefault(tenant_id, {})
            if plc_id in plcs or len(plcs) < MAX_PLCS_PER_TENANT:
                plcs[plc_id] = status

    def sensor(self, tenant_id: str, sensor_id: str) -> Optional[tuple[datetime, float]]:
        with self._lock:
            return self._sensors.get(tenant_id, {}).get(sensor_id)

    def plc_status(self, tenant_id: str, plc_id: str) -> Optional[str]:
        with self._lock:
            return self._plcs.get(tenant_id, {}).get(plc_id)


hub = LiveHub()
