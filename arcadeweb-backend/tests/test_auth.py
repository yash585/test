import sqlite3

from app import config
from tests.conftest import make_account


def test_login_returns_tokens_and_a_30_character_tenant_id(client):
    t = make_account(client)
    assert len(t["tenant_id"]) == 30 and t["tenant_id"].isalnum()
    assert t["expires_in"] == config.ACCESS_SECONDS and t["access_token"] and t["refresh_token"]


def test_login_is_by_email_ignoring_case(client):
    make_account(client, email="Owner@Acme.Example")
    r = client.post("/api/auth/login", json={"username": "OWNER@acme.example", "password": "correct horse"})
    assert r.status_code == 200


def test_wrong_password_and_unknown_account_are_both_401(client):
    make_account(client)
    assert client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "nope"}).status_code == 401
    assert client.post("/api/auth/login", json={"username": "ghost@acme.example", "password": "x"}).status_code == 401


def test_refresh_rotates_and_the_old_refresh_token_stops_working(client):
    t = make_account(client)
    body = {"refresh_token": t["refresh_token"], "device_id": t["device_id"]}
    r = client.post("/api/auth/refresh", json=body)
    assert r.status_code == 200
    new = r.json()
    assert new["refresh_token"] != t["refresh_token"] and new["tenant_id"] == t["tenant_id"]
    assert client.post("/api/auth/refresh", json=body).status_code == 401                         # single use
    assert client.post("/api/auth/refresh", json={**body, "refresh_token": new["refresh_token"]}).status_code == 200


def test_refresh_is_bound_to_the_device(client):
    t = make_account(client)
    r = client.post("/api/auth/refresh", json={"refresh_token": t["refresh_token"], "device_id": "another-device"})
    assert r.status_code == 401
    # the failed attempt must not have used the token up
    assert client.post("/api/auth/refresh", json={"refresh_token": t["refresh_token"], "device_id": t["device_id"]}).status_code == 200


def test_logout_ends_the_session_and_can_be_repeated(client):
    t = make_account(client)
    body = {"refresh_token": t["refresh_token"], "device_id": t["device_id"]}
    assert client.post("/api/auth/logout", json=body).status_code == 200
    assert client.post("/api/auth/logout", json=body).status_code == 200
    assert client.post("/api/auth/refresh", json=body).status_code == 401
    assert client.get("/api/v1/configs", headers=t["headers"]).status_code == 401


def test_five_failures_lock_the_account_even_for_the_right_password(client):
    make_account(client)
    for _ in range(config.LOGIN_MAX_FAILURES):
        assert client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "bad"}).status_code == 401
    r = client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "correct horse"})
    assert r.status_code == 429


def test_a_successful_login_resets_the_failure_count(client):
    make_account(client)
    for _ in range(config.LOGIN_MAX_FAILURES - 1):
        client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "bad"})
    assert client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "correct horse"}).status_code == 200
    for _ in range(config.LOGIN_MAX_FAILURES - 1):
        assert client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "bad"}).status_code == 401


def test_requests_without_a_valid_token_are_401(client):
    assert client.put("/api/v1/plant", json={}).status_code == 401
    assert client.post("/api/v1/readings", json={"readings": []}, headers={"Authorization": "Bearer nonsense"}).status_code == 401


def test_a_disabled_user_cannot_log_in_or_use_a_token(client):
    t = make_account(client)
    path = config.SQLITE_PATH
    con = sqlite3.connect(path)
    con.execute("UPDATE users SET is_active = 0")
    con.commit()
    con.close()
    assert client.get("/api/v1/configs", headers=t["headers"]).status_code == 401
    assert client.post("/api/auth/login", json={"username": "owner@acme.example", "password": "correct horse"}).status_code == 401


def test_signup_rejects_duplicates_weak_passwords_and_bad_input(client):
    make_account(client)
    base = {"tenant_name": "B", "tenant_email": "b@acme.example", "tenant_mob": "+911234567890", "password": "longenough1"}
    assert client.post("/api/account/signup", json={**base, "tenant_email": "OWNER@acme.example"}).status_code == 409
    assert client.post("/api/account/signup", json={**base, "password": "short"}).status_code == 422
    assert client.post("/api/account/signup", json={**base, "tenant_email": "not-an-email"}).status_code == 422
    assert client.post("/api/account/signup", json={**base, "tenant_mob": "abc"}).status_code == 422
    assert client.post("/api/account/signup", json=base).status_code == 201


def test_every_tenant_gets_its_own_tenant_id(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    assert a["tenant_id"] != b["tenant_id"]


def test_signup_is_limited_per_client(client):
    for i in range(config.SIGNUP_MAX_PER_HOUR):
        r = client.post("/api/account/signup", json={"tenant_name": "T", "tenant_email": f"t{i}@acme.example",
                                                     "tenant_mob": "+911234567890", "password": "longenough1"})
        assert r.status_code == 201
    r = client.post("/api/account/signup", json={"tenant_name": "T", "tenant_email": "late@acme.example",
                                                 "tenant_mob": "+911234567890", "password": "longenough1"})
    assert r.status_code == 429


def test_signup_can_be_switched_off(client, monkeypatch):
    monkeypatch.setattr(config, "ALLOW_SIGNUP", False)
    r = client.post("/api/account/signup", json={"tenant_name": "T", "tenant_email": "t@acme.example",
                                                 "tenant_mob": "+911234567890", "password": "longenough1"})
    assert r.status_code == 404


def test_a_refresh_token_used_by_several_requests_at_once_works_exactly_once(client):
    from concurrent.futures import ThreadPoolExecutor
    t = make_account(client)
    body = {"refresh_token": t["refresh_token"], "device_id": t["device_id"]}
    with ThreadPoolExecutor(8) as pool:
        codes = sorted(pool.map(lambda _: client.post("/api/auth/refresh", json=body).status_code, range(8)))
    assert codes == [200] + [401] * 7
