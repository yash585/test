"""Login, refresh-token rotation and logout. All state lives in SQLite (users, auth_token, rate_event)."""
import time

from app import config
from app.core import rate
from app.core.errors import Forbidden, TooManyRequests, Unauthorized
from app.core.security import DUMMY_HASH, new_token, sha, verify_password


def _issue(con, user_id: str, tenant_id: str, device_id: str, device_name: str) -> dict:
    now = int(time.time())
    con.execute("DELETE FROM auth_token WHERE expires_at < ?", (now,))
    out = {"expires_in": config.ACCESS_SECONDS, "tenant_id": tenant_id}
    for kind, ttl in (("access", config.ACCESS_SECONDS), ("refresh", config.REFRESH_SECONDS)):
        token = new_token()
        con.execute("INSERT INTO auth_token (token_hash, kind, user_id, device_id, device_name, expires_at) "
                    "VALUES (?, ?, ?, ?, ?, ?)", (sha(token), kind, user_id, device_id, device_name, now + ttl))
        out[f"{kind}_token"] = token
    return out


def login(con, username: str, password: str, device_id: str, device_name: str, ip: str) -> dict:
    email = username.strip().lower()
    key_account, key_client = f"login|{ip}|{email}", f"login|{ip}"
    if (rate.count(con, key_account, config.LOGIN_WINDOW) >= config.LOGIN_MAX_FAILURES
            or rate.count(con, key_client, config.LOGIN_WINDOW) >= config.LOGIN_IP_MAX_FAILURES):
        raise TooManyRequests("Too many failed logins. Try again in a few minutes.")

    users = con.execute("SELECT user_id, tenant_id, password_hash FROM users WHERE user_email = ? AND is_active = 1",
                        (email,)).fetchall()
    if not users:
        verify_password(password, DUMMY_HASH)
    matches = [u for u in users if verify_password(password, u["password_hash"])]
    if len(matches) != 1:                       # wrong password, unknown account, or (never expected) an ambiguous one
        rate.add(con, key_account)
        rate.add(con, key_client)
        con.commit()                            # the failure must be kept even though the request ends in an error
        raise Unauthorized("Invalid username or password")

    user = matches[0]
    rate.clear(con, key_account)
    con.execute("DELETE FROM auth_token WHERE user_id = ? AND device_id = ?", (user["user_id"], device_id))
    return _issue(con, user["user_id"], user["tenant_id"], device_id, device_name)


def refresh(con, refresh_token: str, device_id: str) -> dict:
    """Single use: the presented token is deleted and a new pair is issued."""
    digest = sha(refresh_token)
    row = con.execute(
        "SELECT t.user_id, t.device_name, u.tenant_id FROM auth_token t JOIN users u ON u.user_id = t.user_id "
        "WHERE t.token_hash = ? AND t.kind = 'refresh' AND t.expires_at > ? AND t.device_id = ? AND u.is_active = 1",
        (digest, int(time.time()), device_id)).fetchone()
    if not row or con.execute("DELETE FROM auth_token WHERE token_hash = ?", (digest,)).rowcount != 1:
        raise Unauthorized("Invalid or expired refresh token")
    return _issue(con, row["user_id"], row["tenant_id"], device_id, row["device_name"] or "")


def logout(con, refresh_token: str, device_id: str) -> None:
    """Forgets that device's tokens. Safe to call twice, and with a token that is already gone."""
    row = con.execute("SELECT user_id FROM auth_token WHERE token_hash = ? AND kind = 'refresh' AND device_id = ?",
                      (sha(refresh_token), device_id)).fetchone()
    if row:
        con.execute("DELETE FROM auth_token WHERE user_id = ? AND device_id = ?", (row["user_id"], device_id))


def confirm_password(con, user_id: str, password: str) -> None:
    """Re-checks the signed-in user's own password before a sensitive action. Does not change the session.
    Wrong answers count toward the same lock-out as login (5 in 10 minutes)."""
    key = f"confirm|{user_id}"
    if rate.count(con, key, config.LOGIN_WINDOW) >= config.LOGIN_MAX_FAILURES:
        raise TooManyRequests("Too many wrong passwords. Try again in a few minutes.")
    row = con.execute("SELECT password_hash FROM users WHERE user_id = ? AND is_active = 1", (user_id,)).fetchone()
    if not row or not verify_password(password, row["password_hash"]):
        rate.add(con, key)
        con.commit()
        raise Forbidden("The password is incorrect.", "invalid-credentials")
    rate.clear(con, key)
