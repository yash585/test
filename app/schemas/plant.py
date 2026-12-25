"""PUT /v1/plant: the project, its PLCs and their sensors, as the desktop app sends them."""
from pydantic import Field

from app.schemas.common import ClientId, Loose, text


class Sensor(Loose):
    id: ClientId
    sensor_name: text(100, 1)
    sensor_type: text(50) = ""
    memory_address: text(100) = ""
    unit: text(30) = ""
    enabled: bool = True


class Plc(Loose):
    id: ClientId
    plc_name: text(100, 1)
    sensors: list[Sensor] = Field(default_factory=list, max_length=5000)


class Project(Loose):
    id: ClientId
    plant_name: text(100, 1)
    plant_address: text(255) = ""
    plant_city: text(100) = ""
    plant_pincode: text(10) = ""
    plant_contact_number: text(20) = ""


class PlantRequest(Loose):
    # the tenant_id the desktop sends is ignored on purpose: the tenant comes from the access token
    project: Project
    plcs: list[Plc] = Field(default_factory=list, max_length=500)
