"""Creates a tenant and its first user (the same thing the signup page does), for accounts you set up yourself.

    python scripts/create_tenant.py --name "Acme Water" --email owner@acme.example --mobile +911234567890
    (asks for the password; add --organization / --city ... if you want them stored)

Prints the new tenant_id.
"""
import argparse
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pydantic import ValidationError  # noqa: E402

from app.core.errors import AppError  # noqa: E402
from app.db import sqlite  # noqa: E402
from app.schemas.account import SignupRequest  # noqa: E402
from app.services import tenant_service  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--name", required=True)
    parser.add_argument("--email", required=True, help="also the login name of the first user")
    parser.add_argument("--mobile", required=True)
    for field in ("organization", "address", "city", "pincode", "state"):
        parser.add_argument(f"--{field}")
    args = parser.parse_args()

    password = getpass.getpass("Password for the new user: ")
    try:
        data = SignupRequest(tenant_name=args.name, tenant_email=args.email, tenant_mob=args.mobile, password=password,
                             organization=args.organization, address_line_1=args.address, city=args.city,
                             pincode=args.pincode, state=args.state)
        sqlite.init()
        with sqlite.connect() as con:
            account = tenant_service.create_account(con, data)
    except ValidationError as e:
        print("Not created:", "; ".join(f"{'.'.join(map(str, err['loc']))}: {err['msg']}" for err in e.errors()))
        return 1
    except AppError as e:
        print("Not created:", e.detail)
        return 1
    print("Created.  tenant_id:", account["tenant_id"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
