"""PUT /api/v1/plant (the desktop app)"""
from fastapi import APIRouter, Depends

from app.core.deps import Caller, current_caller
from app.schemas.plant import PlantRequest
from app.services import plant_service

router = APIRouter(prefix="/v1", tags=["desktop"])


@router.put("/plant")
def put_plant(body: PlantRequest, caller: Caller = Depends(current_caller)):
    """Upsert by tenant + id. The tenant is the account's own; the tenant_id in the body is ignored."""
    return {"ok": True, **plant_service.upsert_plant(caller.tenant_id, body)}
