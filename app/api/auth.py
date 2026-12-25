"""POST /api/auth/login, /api/auth/refresh, /api/auth/logout"""
from fastapi import APIRouter, Request

from app.db import sqlite
from app.schemas.auth import LoginRequest, RefreshRequest
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


def client_ip(request: Request) -> str:
    return request.client.host if request.client else ""


@router.post("/login")
def login(body: LoginRequest, request: Request):
    """-> access_token, refresh_token, expires_in, tenant_id. 429 after repeated failures."""
    with sqlite.connect() as con:
        return auth_service.login(con, body.username, body.password, body.device_id, body.device_name, client_ip(request))


@router.post("/refresh")
def refresh(body: RefreshRequest):
    """-> a new access_token and refresh_token (the old refresh token stops working) and the tenant_id."""
    with sqlite.connect() as con:
        return auth_service.refresh(con, body.refresh_token, body.device_id)


@router.post("/logout")
def logout(body: RefreshRequest):
    with sqlite.connect() as con:
        auth_service.logout(con, body.refresh_token, body.device_id)
    return {"ok": True}
