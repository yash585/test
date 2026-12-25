# arcadeweb-backend

The server behind **arcadesolutions.in**: it receives plant structure and sensor readings from the ArcadeOT desktop
app, stores them per tenant, and serves a small web dashboard.

| Data | Database |
|---|---|
| tenants, users, config-file records, login tokens | **SQLite** |
| projects (plants), PLCs, sensors, sensor readings | **TimescaleDB** (`sensor_data` is a hypertable) |
| uploaded plant configuration files | disk, `ARCADE_CONFIG_DIR` (default `/var/www/arcadesolutions/configs`) |

## What the desktop app calls

All routes are under `/api` (the desktop's default `ARCADE_CLOUD_URL` is `https://arcadesolutions.in/api`).

| Request | Does | File |
|---|---|---|
| `POST /auth/login` | e-mail + password → `access_token`, `refresh_token`, `expires_in`, `tenant_id`. 429 after 5 failures in 10 min | `app/api/auth.py`, `services/auth_service.py` |
| `POST /auth/refresh` | rotates the refresh token (single use, bound to `device_id`) → new tokens + `tenant_id` | same |
| `POST /auth/logout` | forgets that device's tokens (safe to repeat) | same |
| `PUT /v1/plant` | upsert project → PLCs → sensors. The tenant is the token's, the body's `tenant_id` is ignored | `api/plant.py`, `services/plant_service.py` |
| `POST /v1/readings` | batch insert, idempotent on `sensor_id` + `timestamp` | `api/readings.py`, `services/reading_service.py` |
| `WSS /ws/live` | `reading` and `plc_status` frames; `Authorization` header at the handshake | `api/live.py`, `services/live_hub.py` |

For the web dashboard (signed-in browser): `POST /account/signup`, `GET /v1/plants`, `GET /v1/sensors/{id}/readings`,
and `GET|PUT|DELETE /v1/configs…` for configuration files. `GET /api/health` reports the service state.

## Layout

```
app/
  main.py            app, error handler, page
  config.py          settings (environment variables)
  api/               one file per group of routes
  services/          the logic, no HTTP code
  schemas/           request models (lengths match the database columns)
  core/              errors, passwords/tokens, ids, rate limits, "who is calling"
  db/                sqlite.py, timescale.py, the two schema files
  web/index.html     the dashboard page
  utils/id_generator.py   copied unchanged from the desktop app
scripts/             init_db.py, create_tenant.py
tests/               pytest
deploy/              systemd unit, nginx site
```

## Run it on a development machine

```bash
python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
export ARCADE_TSDB_URL=postgresql://user:password@localhost:5432/arcade     # any PostgreSQL database you own
python scripts/init_db.py --plain          # --plain = no TimescaleDB installed (plain table instead of a hypertable)
python scripts/create_tenant.py --name "Acme" --email owner@acme.example --mobile +911234567890
uvicorn app.main:app --port 9000           # open http://127.0.0.1:9000
```

Point the desktop app at it with `ARCADE_CLOUD_URL=http://127.0.0.1:9000/api` and sign in with the e-mail and password.

## Deploy on the Ubuntu server

1. **TimescaleDB** (2.20 or newer, the schema uses the `tsdb.*` table options): install PostgreSQL and the TimescaleDB
   package from Timescale's apt repository, then `sudo timescaledb-tune` and restart PostgreSQL.
2. **Database and role:**
   ```bash
   sudo -u postgres psql -c "CREATE ROLE arcade LOGIN PASSWORD 'change-me'" -c "CREATE DATABASE arcade OWNER arcade"
   sudo -u postgres psql arcade -c "CREATE EXTENSION IF NOT EXISTS timescaledb"
   ```
3. **Code:** copy this folder to `/opt/arcadeweb-backend`, then
   `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`.
4. **Folders:** the web service runs as `ubuntu` and must be able to write both of these:
   ```bash
   sudo mkdir -p /var/www/arcadesolutions/configs /var/lib/arcadeweb
   sudo chown -R ubuntu:ubuntu /var/www/arcadesolutions/configs /var/lib/arcadeweb
   ```
5. **Settings:** `sudo cp .env.example /etc/arcadeweb.env`, edit it, then `sudo chown ubuntu:ubuntu /etc/arcadeweb.env && sudo chmod 600 /etc/arcadeweb.env`.
6. **Tables:** `set -a; . /etc/arcadeweb.env; set +a; .venv/bin/python scripts/init_db.py`
7. **First account:** `.venv/bin/python scripts/create_tenant.py --name … --email … --mobile …`
8. **Service:** `sudo cp deploy/arcadeweb.service /etc/systemd/system/ && sudo systemctl enable --now arcadeweb`
9. **nginx:** `sudo cp deploy/nginx.conf /etc/nginx/sites-available/arcadesolutions.in`, link it into `sites-enabled`,
   `sudo nginx -t && sudo systemctl reload nginx`, then `sudo certbot --nginx -d arcadesolutions.in` for HTTPS.
   The desktop app refuses plain `http://` for anything but localhost.
10. **Check:** `curl https://arcadesolutions.in/api/health` → `{"status":"ok","readings_db":true}`.
    A Cloudflare **521** means nginx or the service is not answering on the origin: check `systemctl status arcadeweb`,
    `sudo nginx -t` and that ports 80/443 are open in the OCI security list and the instance firewall.

## Tests

```bash
pytest                                                     # SQLite parts only; the readings-database tests are skipped
ARCADE_TEST_TSDB_URL=postgresql://user@localhost/arcade_test pytest      # all of them
```
The second form **truncates** the project, PLC, sensor and reading tables of that database: use a throwaway one.
Without the TimescaleDB extension the tests create plain tables, so the hypertable options themselves are only
exercised on a real TimescaleDB.

## Design notes

* **Desktop IDs are re-keyed.** The desktop's project/PLC/sensor IDs are only unique inside one installation, and the
  schema makes `project.id` a global primary key. The server stores each record under
  `sha256(tenant + kind + desktop id)[:30]` (`core/ids.py`), so one tenant can never overwrite or read another's rows.
  IDs the server creates itself (tenant, user, config file) are random, from the same `id_generator.py` as the desktop.
* **Tenant isolation:** the tenant always comes from the access token. Every query that touches plant data filters on it.
* **Errors the desktop understands:** malformed payloads are 422 (the desktop drops that batch); an unreachable
  readings database is 503 and a bad token 401 (the desktop keeps its data and retries).
* **Live values are memory only** (`services/live_hub.py`); history comes from `POST /v1/readings`. Run **one** worker
  process. After a restart the dashboard works from the stored readings until frames arrive again.
* **Not stored:** PLC host/port/slave id (the schema has no columns for them), and nothing is deleted when the desktop
  stops sending a PLC or sensor (readings are history; the foreign keys are `RESTRICT`).
* **Not built:** prepaid plans and their limits. The agreed schema has no plan tables, so nothing enforces quotas yet.
* **Readings** more than 24 h in the future, or with a non-finite value, are skipped (a wrong desktop clock must not
  become a sensor's "latest" value).
