"""POST /api/account/signup: creates a tenant (and its tenant_id) together with its first user."""
from fastapi import APIRouter, Request

from app import config
from app.api.auth import client_ip
from app.core.errors import NotFound
from app.db import sqlite
from app.schemas.account import SignupRequest
from app.services import tenant_service

router = APIRouter(prefix="/account", tags=["account"])


@router.post("/signup", status_code=201)
def signup(body: SignupRequest, request: Request):
    if not config.ALLOW_SIGNUP:
        raise NotFound("Not found")
    with sqlite.connect() as con:
        account = tenant_service.create_account_from_web(con, body, client_ip(request))
    return {"tenant_id": account["tenant_id"]}
