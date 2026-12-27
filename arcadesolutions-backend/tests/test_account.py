"""What the web app's sign-up, profile and password-confirmation screens call."""
import sqlite3

import pytest

from app import config
from app.db import sqlite
from tests.conftest import make_account

SIGNUP = {"first_name": "Adi", "last_name": "Sakhare", "tenant_email": "adi@elecdesign.example", "tenant_mob": "+919876500000",
          "password": "Arcade@123", "workspace_id": "elecdesign"}


def login(client, email, password, device="d1"):
    return client.post("/api/auth/login", json={"username": email, "password": password, "device_id": device})


def test_signup_stores_names_and_the_workspace_id_and_the_account_can_sign_in(client):
    r = client.post("/api/account/signup", json=SIGNUP)
    assert r.status_code == 201 and r.json()["workspace_id"] == "elecdesign" and len(r.json()["tenant_id"]) == 30
    t = login(client, "ADI@elecdesign.example", "Arcade@123").json()
    me = client.get("/api/account/me", headers={"Authorization": f"Bearer {t['access_token']}"}).json()
    assert (me["first_name"], me["last_name"], me["email"], me["phone"], me["workspace_id"]) == (
        "Adi", "Sakhare", "adi@elecdesign.example", "+919876500000", "elecdesign")
    assert me["tenant_id"] == t["tenant_id"] and me["company"] == ""


def test_the_workspace_id_is_lowercased_and_must_follow_the_rule(client):
    assert client.post("/api/account/signup", json={**SIGNUP, "workspace_id": "ElecDesign"}).json()["workspace_id"] == "elecdesign"
    for bad in ("ab", "-abc", "abc-", "a b c", "x" * 31, "under_score"):
        r = client.post("/api/account/signup", json={**SIGNUP, "tenant_email": f"{len(bad)}@x.example", "workspace_id": bad})
        assert r.status_code == 422, bad


def test_signup_without_a_workspace_id_still_works(client):
    r = client.post("/api/account/signup", json={k: v for k, v in SIGNUP.items() if k != "workspace_id"})
    assert r.status_code == 201 and r.json()["workspace_id"] is None
    t = login(client, SIGNUP["tenant_email"], SIGNUP["password"]).json()
    assert client.get("/api/account/me", headers={"Authorization": f"Bearer {t['access_token']}"}).json()["workspace_id"] == ""


def test_duplicate_email_and_duplicate_workspace_have_their_own_codes(client):
    assert client.post("/api/account/signup", json=SIGNUP).status_code == 201
    mail = client.post("/api/account/signup", json={**SIGNUP, "workspace_id": "other-one"})
    assert (mail.status_code, mail.json()["code"]) == (409, "email-taken")
    space = client.post("/api/account/signup", json={**SIGNUP, "tenant_email": "new@elecdesign.example"})
    assert (space.status_code, space.json()["code"]) == (409, "tenant-taken")


def test_a_name_is_required_in_one_form_or_the_other(client):
    body = {k: v for k, v in SIGNUP.items() if k not in ("first_name", "last_name")}
    assert client.post("/api/account/signup", json=body).status_code == 422
    assert client.post("/api/account/signup", json={**body, "first_name": "Adi"}).status_code == 422
    assert client.post("/api/account/signup", json={**body, "tenant_name": "Adi Sakhare"}).status_code == 201


def test_an_account_made_with_one_full_name_shows_it_split_in_two(client):
    t = make_account(client)                                      # signed up with tenant_name "Acme"
    me = client.get("/api/account/me", headers=t["headers"]).json()
    assert (me["first_name"], me["last_name"]) == ("Acme", "")


def test_profile_changes_only_what_is_sent_and_the_new_email_signs_in(client):
    client.post("/api/account/signup", json=SIGNUP)
    t = login(client, SIGNUP["tenant_email"], SIGNUP["password"]).json()
    h = {"Authorization": f"Bearer {t['access_token']}"}
    r = client.patch("/api/account/me", headers=h, json={"first_name": "Aditya", "phone": "+911234567890", "company": "ElecDesign Technology"})
    assert r.status_code == 200
    assert (r.json()["first_name"], r.json()["last_name"], r.json()["phone"], r.json()["company"]) == ("Aditya", "Sakhare", "+911234567890", "ElecDesign Technology")
    assert r.json()["email"] == "adi@elecdesign.example" and r.json()["workspace_id"] == "elecdesign"

    r = client.patch("/api/account/me", headers=h, json={"email": "Aditya@Elecdesign.example"})
    assert r.status_code == 200 and r.json()["email"] == "aditya@elecdesign.example"
    assert login(client, "aditya@elecdesign.example", SIGNUP["password"]).status_code == 200
    assert login(client, SIGNUP["tenant_email"], SIGNUP["password"]).status_code == 401
    con = sqlite3.connect(config.SQLITE_PATH)
    assert con.execute("SELECT tenant_name, tenant_email, tenant_mob, organization FROM tenant").fetchall() == [
        ("Aditya Sakhare", "aditya@elecdesign.example", "+911234567890", "ElecDesign Technology")]
    con.close()


def test_profile_refuses_an_email_another_account_uses_and_bad_values(client):
    make_account(client, email="other@acme.example")
    client.post("/api/account/signup", json=SIGNUP)
    t = login(client, SIGNUP["tenant_email"], SIGNUP["password"]).json()
    h = {"Authorization": f"Bearer {t['access_token']}"}
    r = client.patch("/api/account/me", headers=h, json={"email": "other@acme.example"})
    assert (r.status_code, r.json()["code"]) == (409, "email-taken")
    assert client.patch("/api/account/me", headers=h, json={"email": "same@elecdesign.example"}).status_code == 200
    assert client.patch("/api/account/me", headers=h, json={"email": "adi@elecdesign.example"}).status_code == 200      # back again
    for bad in ({"phone": "abc"}, {"email": "nope"}, {"first_name": ""}, {"first_name": "x" * 51}):
        assert client.patch("/api/account/me", headers=h, json=bad).status_code == 422, bad


def test_profile_needs_a_login(client):
    assert client.get("/api/account/me").status_code == 401
    assert client.patch("/api/account/me", json={"first_name": "A"}).status_code == 401


def test_confirm_password_right_wrong_and_locked_out(client):
    t = make_account(client)
    ok = client.post("/api/auth/confirm-password", json={"password": "correct horse"}, headers=t["headers"])
    assert ok.status_code == 200
    wrong = client.post("/api/auth/confirm-password", json={"password": "nope"}, headers=t["headers"])
    assert (wrong.status_code, wrong.json()["code"]) == (403, "invalid-credentials")
    for _ in range(config.LOGIN_MAX_FAILURES - 1):
        assert client.post("/api/auth/confirm-password", json={"password": "nope"}, headers=t["headers"]).status_code == 403
    assert client.post("/api/auth/confirm-password", json={"password": "correct horse"}, headers=t["headers"]).status_code == 429


def test_confirm_password_does_not_touch_the_session_and_needs_a_login(client):
    t = make_account(client)
    client.post("/api/auth/confirm-password", json={"password": "nope"}, headers=t["headers"])
    assert client.get("/api/account/me", headers=t["headers"]).status_code == 200            # a wrong answer is not a sign-out
    assert client.post("/api/auth/confirm-password", json={"password": "x"}).status_code == 401


def test_a_database_made_before_these_columns_is_upgraded_in_place(client, tmp_path, monkeypatch):
    old = tmp_path / "old.db"
    con = sqlite3.connect(old)
    con.executescript("""
        CREATE TABLE tenant (tenant_id TEXT PRIMARY KEY, tenant_name TEXT NOT NULL, tenant_email TEXT NOT NULL UNIQUE,
            tenant_mob TEXT NOT NULL, organization TEXT, address_line_1 TEXT, city TEXT, pincode TEXT, state TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE users (user_id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, user_email TEXT NOT NULL, password_hash TEXT NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (tenant_id, user_email));
        INSERT INTO tenant (tenant_id, tenant_name, tenant_email, tenant_mob) VALUES ('t1', 'Old Name', 'old@x.example', '123456');
    """)
    con.commit()
    con.close()
    monkeypatch.setattr(config, "SQLITE_PATH", str(old))
    sqlite.init()
    sqlite.init()                                                  # and again: nothing to add, nothing breaks
    con = sqlite3.connect(old)
    assert {"workspace_id"} <= {r[1] for r in con.execute("PRAGMA table_info(tenant)")}
    assert {"first_name", "last_name"} <= {r[1] for r in con.execute("PRAGMA table_info(users)")}
    assert con.execute("SELECT tenant_name, workspace_id FROM tenant").fetchall() == [("Old Name", None)]
    con.close()


def test_two_accounts_cannot_share_a_workspace_id_in_the_database_either(client):
    client.post("/api/account/signup", json=SIGNUP)
    con = sqlite3.connect(config.SQLITE_PATH)
    with pytest.raises(sqlite3.IntegrityError):
        con.execute("INSERT INTO tenant (tenant_id, tenant_name, tenant_email, tenant_mob, workspace_id) VALUES ('z', 'Z', 'z@x.example', '1234567', 'elecdesign')")
    con.close()
