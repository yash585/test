"""POST /api/account/signup: creates a tenant (and its tenant_id) together with its first user."""
from fastapi import APIRouter, Depends, Request

from app import config
from app.api.auth import client_ip
from app.core.deps import Caller, current_caller
from app.core.errors import NotFound
from app.db import sqlite
from app.schemas.account import ProfileUpdate, SignupRequest
from app.services import account_service, tenant_service

router = APIRouter(prefix="/account", tags=["account"])


@router.post("/signup", status_code=201)
def signup(body: SignupRequest, request: Request):
    if not config.ALLOW_SIGNUP:
        raise NotFound("Not found")
    with sqlite.connect() as con:
        account = tenant_service.create_account_from_web(con, body, client_ip(request))
    return {"tenant_id": account["tenant_id"], "workspace_id": account["workspace_id"]}


@router.get("/me")
def me(caller: Caller = Depends(current_caller)):
    """The signed-in person: name, e-mail, phone, workspace ID (the "@name") and company name."""
    with sqlite.connect() as con:
        return account_service.get_profile(con, caller.user_id)


@router.patch("/me")
def update_me(body: ProfileUpdate, caller: Caller = Depends(current_caller)):
    """Changes only the fields that are sent. 409 with code "email-taken" when another account uses the e-mail."""
    with sqlite.connect() as con:
        return account_service.update_profile(con, caller.user_id, body)
