"""The signed-in person's own profile (users + tenant rows)."""
from app.core.errors import Conflict, NotFound
from app.schemas.account import ProfileUpdate

_PROFILE = """
SELECT u.user_id, u.first_name, u.last_name, u.user_email, t.tenant_id, t.tenant_name, t.tenant_mob,
       t.organization, t.workspace_id
FROM users u JOIN tenant t ON t.tenant_id = u.tenant_id WHERE u.user_id = ?
"""


def get_profile(con, user_id: str) -> dict:
    r = con.execute(_PROFILE, (user_id,)).fetchone()
    if r is None:
        raise NotFound("Account not found")
    first, last = r["first_name"], r["last_name"]
    if first is None and last is None:                      # an account made with scripts/create_tenant.py has one full name
        first, _, last = (r["tenant_name"] or "").partition(" ")
    return {"id": r["user_id"], "first_name": first or "", "last_name": last or "", "email": r["user_email"],
            "phone": r["tenant_mob"], "workspace_id": r["workspace_id"] or "", "company": r["organization"] or "",
            "tenant_id": r["tenant_id"]}


def update_profile(con, user_id: str, patch: ProfileUpdate) -> dict:
    current = get_profile(con, user_id)
    first = patch.first_name if patch.first_name is not None else current["first_name"]
    last = patch.last_name if patch.last_name is not None else current["last_name"]
    email = str(patch.email).strip().lower() if patch.email is not None else current["email"]
    phone = patch.phone if patch.phone is not None else current["phone"]
    company = patch.company.strip() if patch.company is not None else current["company"]

    if email != current["email"] and (
            con.execute("SELECT 1 FROM tenant WHERE tenant_email = ? AND tenant_id <> ?", (email, current["tenant_id"])).fetchone()
            or con.execute("SELECT 1 FROM users WHERE user_email = ? AND user_id <> ?", (email, user_id)).fetchone()):
        raise Conflict("Another account already uses this email.", "email-taken")

    con.execute("UPDATE users SET first_name = ?, last_name = ?, user_email = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?",
                (first, last, email, user_id))
    con.execute("UPDATE tenant SET tenant_name = ?, tenant_email = ?, tenant_mob = ?, organization = ?, "
                "updated_at = CURRENT_TIMESTAMP WHERE tenant_id = ?",
                (f"{first} {last}".strip(), email, phone, company or None, current["tenant_id"]))
    return get_profile(con, user_id)
