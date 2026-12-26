"""Creating an account: one tenant (with its tenant_id) and its first user, in one transaction."""
from app import config
from app.core import rate
from app.core.errors import Conflict, TooManyRequests
from app.core.ids import new_id
from app.core.security import hash_password
from app.schemas.account import SignupRequest


def create_account(con, data: SignupRequest) -> dict:
    email = str(data.tenant_email).strip().lower()
    if (con.execute("SELECT 1 FROM tenant WHERE tenant_email = ?", (email,)).fetchone()
            or con.execute("SELECT 1 FROM users WHERE user_email = ?", (email,)).fetchone()):
        raise Conflict("An account with this e-mail address already exists.", "email-taken")
    if data.workspace_id and con.execute("SELECT 1 FROM tenant WHERE workspace_id = ?", (data.workspace_id,)).fetchone():
        raise Conflict("This workspace ID is taken. Choose another.", "tenant-taken")

    password_hash = hash_password(data.password)        # slow: done before the first write, which takes the database lock
    tenant_id = new_id(con, "tenant", "tenant_id")
    user_id = new_id(con, "users", "user_id")
    con.execute("INSERT INTO tenant (tenant_id, tenant_name, tenant_email, tenant_mob, organization, address_line_1, "
                "city, pincode, state, workspace_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (tenant_id, data.full_name, email, data.tenant_mob, data.organization, data.address_line_1,
                 data.city, data.pincode, data.state, data.workspace_id))
    con.execute("INSERT INTO users (user_id, tenant_id, user_email, password_hash, first_name, last_name) "
                "VALUES (?, ?, ?, ?, ?, ?)", (user_id, tenant_id, email, password_hash, data.first_name, data.last_name))
    return {"tenant_id": tenant_id, "user_id": user_id, "workspace_id": data.workspace_id}


def create_account_from_web(con, data: SignupRequest, ip: str) -> dict:
    """Public signup: limited per client so it cannot be used to fill the database."""
    key = f"signup|{ip}"
    if rate.count(con, key, 3600) >= config.SIGNUP_MAX_PER_HOUR:
        raise TooManyRequests("Too many accounts created from this address. Try again later.")
    account = create_account(con, data)
    rate.add(con, key)
    return account
