"""Read endpoints for the web dashboard (signed-in browser)."""
from fastapi import APIRouter, Depends, Query

from app.core.deps import Caller, current_caller
from app.services import dashboard_service

router = APIRouter(prefix="/v1", tags=["dashboard"])


@router.get("/plants")
def plants(caller: Caller = Depends(current_caller)):
    """The tenant's plants -> PLCs -> sensors, each sensor with its latest value."""
    return dashboard_service.list_plants(caller.tenant_id)


@router.get("/sensors/{sensor_id}/readings")
def sensor_readings(sensor_id: str, limit: int = Query(100, ge=1, le=1000), caller: Caller = Depends(current_caller)):
    """Newest `limit` readings of one sensor, oldest first."""
    return dashboard_service.sensor_history(caller.tenant_id, sensor_id, limit)
