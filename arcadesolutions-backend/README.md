# arcadeweb-backend

The web server backend behind **arcadesolutions.in**: it receives plant structure and sensor readings from the ArcadeOT
desktop app, stores them per tenant, and answers the website. Python, FastAPI.

## The four folders

| Folder | What it is |
|---|---|
| `arcadesolutions` | desktop application backend (reads the PLCs, stores in Redis, sends to this server) |
| `arcadeweb` | the desktop application's browser dashboard (runs on the laptop) |
| **`arcadeweb-backend`** | **this folder: the web server backend** |
| `arcadeweb-frontend` | the web server's frontend, the website (React; built to static files) |

| Data | Stored in |
|---|---|
| tenants, users, config-file records, login tokens | **SQLite** (a file; no database server to run) |
| projects (plants), PLCs, sensors, sensor readings | **TimescaleDB** (`sensor_data` is a hypertable) |
| uploaded plant configuration files | disk, `ARCADE_CONFIG_DIR` |

## Requests

All routes are under `/api` (the desktop's default `ARCADE_CLOUD_URL` is `https://arcadesolutions.in/api`).

**From the desktop app**

| Request | Does |
|---|---|
| `POST /auth/login` | e-mail + password → `access_token`, `refresh_token`, `expires_in`, `tenant_id`. 429 after 5 failures in 10 min |
| `POST /auth/refresh` | rotates the refresh token (single use, bound to `device_id`) |
| `POST /auth/logout` | forgets that device's tokens |
| `PUT /v1/plant` | upsert project → PLCs → sensors. The tenant is the token's; the body's `tenant_id` is ignored |
| `POST /v1/readings` | batch insert, idempotent on `sensor_id` + `timestamp` |
| `WSS /ws/live` | `reading` and `plc_status` frames; `Authorization` header at the handshake |

**From the website (arcadeweb-frontend)**

| Request | Does |
|---|---|
| `POST /account/signup` | first name, last name, e-mail, phone, password, workspace ID → creates the tenant and its first user (409 `email-taken` / `tenant-taken`) |
| `GET /account/me`, `PATCH /account/me` | the signed-in person's profile and company name |
| `POST /auth/confirm-password` | re-checks the user's own password (403 when wrong, 429 after 5 wrong answers) |
| `GET /v1/plants` | plants → PLCs → sensors with each sensor's latest value |
| `GET /v1/sensors/{id}/history?range=24h\|7d\|30d` | averaged readings in buckets plus min/avg/max of the range |
| `GET /v1/sensors/{id}/readings` | the newest raw readings of a sensor |
| `GET /v1/configs`, `GET /v1/configs/{id}/download`, `PUT /v1/configs/{file name}`, `DELETE /v1/configs/{id}` | plant configuration files |
| `GET /health` | service state |

Errors carry `{"detail": "...", "code": "..."}`; `code` is set where the website needs to tell causes apart.
This server only answers `/api`. The website's pages are static files served by nginx (see `deploy/nginx.conf`).

## Layout

```
app/
  main.py            app and error handler
  config.py          settings (environment variables)
  api/               one file per group of routes
  services/          the logic, no HTTP code
  schemas/           request models (lengths match the database columns)
  core/              errors, passwords/tokens, ids, rate limits, "who is calling"
  db/                sqlite.py, timescale.py, the two schema files
  utils/id_generator.py   copied unchanged from the desktop app
scripts/             init_db.py, create_tenant.py
tests/               pytest
deploy/              arcadeweb-backend.service (systemd), nginx.conf
.env.example         settings template
```

## Run it on a development machine

```bash
python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
export ARCADE_TSDB_URL=postgresql://user:password@localhost:5432/arcade     # any PostgreSQL database you own
python scripts/init_db.py --plain          # --plain = no TimescaleDB installed (plain table instead of a hypertable)
python scripts/create_tenant.py --name "Acme" --email owner@acme.example --mobile +911234567890
uvicorn app.main:app --port 9000
```

Then start the website (`npm run dev` in `arcadeweb-frontend`; it forwards `/api` to port 9000). The desktop app uses
`ARCADE_CLOUD_URL=http://127.0.0.1:9000/api` and the same e-mail and password.

## Put it on the Ubuntu server

Server layout, everything under `/var/www/arcadesolutions`:

```
/var/www/arcadesolutions/
  arcadeweb-backend/   app/  scripts/  requirements.txt  .env  .venv/      (this folder, without tests/ and deploy/)
  arcadeweb-frontend/  index.html  assets/  favicon.svg                      (the website: contents of the frontend's dist/)
  configs/                                                                   (uploaded config files, written by the backend)
  data/                                                                      (arcadeweb.db, the SQLite file)
```

Only two files must sit outside it, because the system reads them from fixed places:
`/etc/systemd/system/arcadeweb-backend.service` and `/etc/nginx/sites-available/arcadesolutions.in`.

### 1. Build the website (on your own machine)

```bash
cd ~/Downloads/arcadeweb-frontend && npm install && npm run build        # creates dist/
```

### 2. Prepare the server (ssh in)

```bash
sudo apt update && sudo apt install -y python3-venv python3-pip nginx certbot python3-certbot-nginx
sudo mkdir -p /var/www/arcadesolutions/{arcadeweb-backend,arcadeweb-frontend,configs,data}
sudo chown -R ubuntu:ubuntu /var/www/arcadesolutions/{arcadeweb-backend,arcadeweb-frontend,configs,data}   # only these, not the whole folder

# TimescaleDB 2.20 or newer must already be installed; this prints its version
sudo -u postgres psql -c "SELECT default_version FROM pg_available_extensions WHERE name='timescaledb'"
sudo -u postgres psql -c "CREATE ROLE arcade LOGIN PASSWORD 'choose-a-password'" -c "CREATE DATABASE arcade OWNER arcade"
sudo -u postgres psql arcade -c "CREATE EXTENSION IF NOT EXISTS timescaledb"
```
SQLite needs no installing: it comes with Python.

### 3. Upload (from your own machine)

```bash
scp -r ~/arcadeweb-backend/{app,scripts,requirements.txt,.env.example} ubuntu@<server-ip>:/var/www/arcadesolutions/arcadeweb-backend/
scp -r ~/Downloads/arcadeweb-frontend/dist/* ubuntu@<server-ip>:/var/www/arcadesolutions/arcadeweb-frontend/
scp ~/arcadeweb-backend/deploy/{arcadeweb-backend.service,nginx.conf} ubuntu@<server-ip>:/tmp/
```

### 4. Set up and start the backend (on the server)

```bash
cd /var/www/arcadesolutions/arcadeweb-backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cp .env.example .env && nano .env && chmod 600 .env     # put the database password in ARCADE_TSDB_URL (percent-encode special characters)
set -a; . ./.env; set +a
.venv/bin/python scripts/init_db.py                     # creates the tables
.venv/bin/python scripts/create_tenant.py --name "Your Name" --email you@example.com --mobile +911234567890   # asks for a password

sudo cp /tmp/arcadeweb-backend.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now arcadeweb-backend
curl http://127.0.0.1:9000/api/health                   # {"status":"ok","readings_db":true}
```
If an older service named `arcadeweb` is still installed from before, stop it first: `sudo systemctl disable --now arcadeweb`.

### 5. nginx, HTTPS, firewall

```bash
sudo cp /tmp/nginx.conf /etc/nginx/sites-available/arcadesolutions.in     # if a site file for this domain exists, merge instead
sudo ln -s /etc/nginx/sites-available/arcadesolutions.in /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d arcadesolutions.in
```
Open ports 80 and 443 in the OCI security list (and the instance firewall). Then open https://arcadesolutions.in and sign in
with the e-mail and password from step 4. The desktop app needs no change.
A Cloudflare **521** means nginx or the service is not answering on the origin: check
`systemctl status arcadeweb-backend`, `sudo nginx -t` and the ports.

### Updating later

Backend: `scp` the new `app/` (and `scripts/`) over the old one, then `sudo systemctl restart arcadeweb-backend`.
Website: `npm run build`, then `scp -r dist/* ...:/var/www/arcadesolutions/arcadeweb-frontend/` (no restart).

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
* **Added to the agreed SQLite tables** (done in code at start-up, so an existing database is upgraded in place):
  `tenant.workspace_id` (the "@name" chosen at sign-up, unique), `users.first_name` and `users.last_name`. The agreed
  columns are unchanged; `tenant_id` stays the random value the desktop app uses.
* **Not stored:** PLC host/port/slave id (the schema has no columns for them), and nothing is deleted when the desktop
  stops sending a PLC or sensor (readings are history; the foreign keys are `RESTRICT`).
* **Not built:** prepaid plans and their limits. The agreed schema has no plan tables, so nothing enforces quotas yet.
* **Readings** more than 24 h in the future, or with a non-finite value, are skipped (a wrong desktop clock must not
  become a sensor's "latest" value).
