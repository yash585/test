"""POST /api/v1/readings (the desktop app)"""
from fastapi import APIRouter, Depends

from app.core.deps import Caller, current_caller
from app.schemas.reading import ReadingBatch
from app.services import reading_service

router = APIRouter(prefix="/v1", tags=["desktop"])


@router.post("/readings")
def post_readings(body: ReadingBatch, caller: Caller = Depends(current_caller)):
    """Idempotent on sensor_id + timestamp. The tenant is the account's own; the tenant_id in the body is ignored."""
    return {"ok": True, **reading_service.store_readings(caller.tenant_id, body.readings)}
