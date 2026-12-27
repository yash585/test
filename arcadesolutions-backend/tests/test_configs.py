"""Plant configuration files: stored on disk under ARCADE_CONFIG_DIR, recorded in the config table."""
import os
from pathlib import Path

from app import config
from app.db import sqlite
from tests.conftest import make_account

TOML = b'[client]\nsite_name = "Plant"\n\n[[plcs]]\nid = "plc_1"\n'


def upload(client, t, name="plant.toml", body=TOML):
    return client.put(f"/api/v1/configs/{name}", content=body, headers=t["headers"])


def test_upload_list_download_delete(client):
    t = make_account(client)
    r = upload(client, t)
    assert r.status_code == 200
    config_id = r.json()["config_id"]
    assert len(config_id) == 30

    [listed] = client.get("/api/v1/configs", headers=t["headers"]).json()
    assert (listed["config_id"], listed["file_name"], listed["size"]) == (config_id, "plant.toml", len(TOML))
    assert listed["updated"].endswith("Z")
    d = client.get(f"/api/v1/configs/{config_id}/download", headers=t["headers"])
    assert d.status_code == 200 and d.content == TOML and "plant.toml" in d.headers["content-disposition"]

    with sqlite.connect() as con:
        path = Path(con.execute("SELECT file_path FROM config").fetchone()[0])
    assert path.is_file() and path.parent.parent == config.CONFIG_DIR                       # <CONFIG_DIR>/<user_id>/<config_id>.toml
    assert client.delete(f"/api/v1/configs/{config_id}", headers=t["headers"]).status_code == 200
    assert not path.exists() and client.get("/api/v1/configs", headers=t["headers"]).json() == []


def test_uploading_the_same_name_again_replaces_the_file(client):
    t = make_account(client)
    first = upload(client, t).json()["config_id"]
    second = upload(client, t, body=b'[client]\nsite_name = "Changed"\n').json()["config_id"]
    assert first == second
    assert len(client.get("/api/v1/configs", headers=t["headers"]).json()) == 1
    assert b"Changed" in client.get(f"/api/v1/configs/{first}/download", headers=t["headers"]).content


def test_invalid_files_are_422(client):
    t = make_account(client)
    assert upload(client, t, body=b"this is = = not toml").status_code == 422
    assert upload(client, t, body=b"\xff\xfe\x00").status_code == 422
    assert upload(client, t, name="plant.txt").status_code == 422
    assert upload(client, t, name="..%2Fescape.toml").status_code in (404, 405, 422)
    assert upload(client, t, name=".hidden.toml").status_code == 422
    assert client.get("/api/v1/configs", headers=t["headers"]).json() == []


def test_a_file_that_is_too_large_is_413(client):
    t = make_account(client)
    r = upload(client, t, body=b"# " + b"x" * config.CONFIG_MAX_BYTES + b"\n")
    assert r.status_code == 413


def test_other_users_cannot_see_download_or_delete_the_file(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    config_id = upload(client, a).json()["config_id"]
    assert client.get("/api/v1/configs", headers=b["headers"]).json() == []
    assert client.get(f"/api/v1/configs/{config_id}/download", headers=b["headers"]).status_code == 404
    assert client.delete(f"/api/v1/configs/{config_id}", headers=b["headers"]).status_code == 404
    assert client.get(f"/api/v1/configs/{config_id}/download", headers=a["headers"]).status_code == 200


def test_both_users_may_use_the_same_file_name(client):
    a = make_account(client, email="a@acme.example")
    b = make_account(client, email="b@acme.example", device="dev-2")
    assert upload(client, a).status_code == 200 and upload(client, b, body=b"x = 1\n").status_code == 200
    assert upload(client, a).json()["config_id"] != upload(client, b).json()["config_id"]


def test_the_files_need_a_login(client):
    assert client.get("/api/v1/configs").status_code == 401
    assert client.put("/api/v1/configs/a.toml", content=TOML).status_code == 401


def test_an_unwritable_config_folder_is_a_503_not_a_crash(client, monkeypatch):
    t = make_account(client)
    monkeypatch.setattr(config, "CONFIG_DIR", Path("/proc/arcadeweb-cannot-write-here"))
    assert upload(client, t).status_code == 503
