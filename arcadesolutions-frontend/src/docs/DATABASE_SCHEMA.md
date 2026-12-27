# Database schema (development backend)

Status: schema of the **local development backend** in `deploy/api/` (`store.py`). It is a working proposal, not confirmed by the backend developer; replace it when the real schema exists. The earlier schema proposal was discarded.

## SQLite (`SQLITE_PATH`, volume `api-data`): accounts
- `users`: id, email (unique, case-insensitive), first_name, last_name, phone, tenant_id (unique), password_hash (scrypt), created_at.
- `sessions`: token, user_id, expires_at. The token is sent as the HttpOnly cookie `arcade_session`.

## TimescaleDB (`DATABASE_URL`): plant data, every row carries `tenant_id`
- `sites`: id, tenant_id, name, city, phone, site_login (unique Windows-app Site ID), password_enc (Fernet-encrypted with `SECRET_KEY`, so the admin can view it again).
- `plcs`: id, tenant_id, site_id, name, type.
- `sensors`: id, tenant_id, site_id, plc_id, name, type, address; `sim_base` / `sim_lag_s` exist only for the seeded demo simulator.
- `readings`: hypertable (time, sensor_id, value), index on (sensor_id, time desc).
- `alerts`: id, tenant_id, severity, title, source, created_at.

Sensor status is derived from the latest reading's age: online under 2 min, delayed under 30 min, otherwise offline; no reading means pending. Schema is created on startup (no migrations yet). The demo tenant `elecdesign` is seeded (sites, PLCs, sensors, 30 days of hourly readings, alerts) and fed a new reading every 10 s.

Redis (`REDIS_URL`) is for the desktop app; nothing is stored in it yet.
