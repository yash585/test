"""Creates a site login (or resets its password).   python create_site.py <site-id> [password]"""
import getpass
import sys

from main import db, hash_password, init_db, new_tenant_id

if len(sys.argv) < 2:
    sys.exit("usage: python create_site.py <site-id> [password]")

username = sys.argv[1].strip()
password = sys.argv[2] if len(sys.argv) > 2 else getpass.getpass("Password: ")
if not username or not password:
    sys.exit("Site ID and password are required.")

init_db()
with db() as con:
    con.execute("INSERT INTO sites (username, password_hash, tenant_id) VALUES (?, ?, ?) "
                "ON CONFLICT(username) DO UPDATE SET password_hash=excluded.password_hash",       # an existing site keeps its tenant ID
                (username, hash_password(password), new_tenant_id()))
    tenant = con.execute("SELECT tenant_id FROM sites WHERE username=?", (username,)).fetchone()["tenant_id"]
print(f"Site '{username}' is ready. Tenant ID: {tenant}")
