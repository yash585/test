"""POST /v1/readings and the live frames of WSS /ws/live."""
from datetime import datetime
from typing import Optional

from pydantic import Field

from app import config
from app.schemas.common import ClientId, Loose, text


class Reading(Loose):
    sensor_id: ClientId
    value: float
    timestamp: datetime
    quality: int = Field(0, ge=0, le=2)         # 0 good, 1 and 2 as the sensor_data table defines them


class ReadingBatch(Loose):
    # the tenant_id the desktop sends is informational: the tenant comes from the access token
    readings: list[Reading] = Field(max_length=config.MAX_READINGS_PER_REQUEST)


class LiveReading(Loose):
    sensor_id: ClientId
    value: float
    timestamp: datetime


class LivePlcStatus(Loose):
    plc_id: ClientId
    status: text(30, 1)
    last_response: Optional[datetime] = None
