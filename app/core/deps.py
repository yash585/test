"""Who is calling: the account behind a Bearer access token."""
import time
from dataclasses import dataclass
from typing import Optional

from fastapi import Header

from app.core.errors import Unauthorized
from app.core.security import sha
from app.db import sqlite


@dataclass
class Caller:
    user_id: str
    tenant_id: str
    expires_at: int         # when the access token runs out


def bearer_token(authorization: Optional[str]) -> str:
    scheme, _, token = (authorization or "").partition(" ")
    return token.strip() if scheme.lower() == "bearer" else ""


def authenticate(token: str) -> Optional[Caller]:
    if not token:
        return None
    with sqlite.connect() as con:
        row = con.execute(
            "SELECT u.user_id, u.tenant_id, t.expires_at FROM auth_token t JOIN users u ON u.user_id = t.user_id "
            "WHERE t.token_hash = ? AND t.kind = 'access' AND t.expires_at > ? AND u.is_active = 1",
            (sha(token), int(time.time()))).fetchone()
    return Caller(row["user_id"], row["tenant_id"], row["expires_at"]) if row else None


def current_caller(authorization: Optional[str] = Header(None)) -> Caller:
    caller = authenticate(bearer_token(authorization))
    if caller is None:
        raise Unauthorized("Invalid or expired token")
    return caller
