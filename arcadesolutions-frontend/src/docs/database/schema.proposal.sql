-- ArcadeOT: PROPOSED database schema (PostgreSQL 15+ with TimescaleDB 2.13+).
-- Status: proposal drafted from the web app and Windows collector prototype. NOT confirmed by the backend developer.
-- Shared by the Windows collector, the web app and the future Android app. See ../DATABASE_SCHEMA_PROPOSAL.md.

CREATE EXTENSION IF NOT EXISTS timescaledb;
CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------------------------
CREATE TYPE org_kind       AS ENUM ('provider', 'customer');                 -- provider = Super Admin's company
CREATE TYPE account_role   AS ENUM ('master', 'super_admin', 'admin', 'site');
CREATE TYPE account_status AS ENUM ('active', 'suspended', 'closed');
CREATE TYPE client_type    AS ENUM ('web', 'windows', 'android', 'ios');
CREATE TYPE conn_state     AS ENUM ('online', 'delayed', 'offline', 'pending'); -- collector: connected/stale/no-response/not-checked
CREATE TYPE alert_severity AS ENUM ('critical', 'warning', 'info');
CREATE TYPE token_purpose  AS ENUM ('password_reset', 'email_verify', 'phone_verify');

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ---------------------------------------------------------------------------------------------
-- Tenancy: provider (Super Admin) -> customer (Admin's company) -> sites -> PLCs -> sensors
-- ---------------------------------------------------------------------------------------------
CREATE TABLE organizations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind        org_kind       NOT NULL,
  parent_id   uuid           REFERENCES organizations(id),          -- customer -> its provider; NULL for self-registered customers
  name        text           NOT NULL,
  slug        citext         NOT NULL UNIQUE,                       -- workspace ID shown as @slug
  timezone    text           NOT NULL DEFAULT 'Asia/Kolkata',
  status      account_status NOT NULL DEFAULT 'active',
  created_at  timestamptz    NOT NULL DEFAULT now(),
  updated_at  timestamptz    NOT NULL DEFAULT now(),
  CONSTRAINT org_slug_format CHECK (slug ~ '^[a-z0-9-]{3,30}$'),
  CONSTRAINT org_provider_is_root CHECK (kind <> 'provider' OR parent_id IS NULL)
);
CREATE INDEX organizations_parent_idx ON organizations (parent_id);
CREATE TRIGGER organizations_updated BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE sites (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id         uuid        NOT NULL REFERENCES organizations(id),
  name           text        NOT NULL,
  slug           text        NOT NULL,                              -- used in URLs: /sites/:slug
  location       text,
  phone          text,
  timezone       text,                                              -- NULL = inherit the organization's
  status         conn_state  NOT NULL DEFAULT 'pending',            -- maintained by the backend from collector heartbeat / PLC states
  last_seen_at   timestamptz,
  config_version bigint      NOT NULL DEFAULT 1,                    -- bumped on any PLC/sensor change so the collector re-syncs
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz,
  UNIQUE (org_id, slug)
);
CREATE UNIQUE INDEX sites_org_name_uq ON sites (org_id, lower(name)) WHERE deleted_at IS NULL;
CREATE TRIGGER sites_updated BEFORE UPDATE ON sites FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE plc_types (
  code   text PRIMARY KEY,                                          -- e.g. 'siemens-s7', 'modbus-tcp'
  label  text NOT NULL,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE sensor_types (
  code   text PRIMARY KEY,                                          -- e.g. 'temperature'
  label  text NOT NULL,
  unit   text NOT NULL,                                             -- the type fixes the unit
  icon   text,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE plcs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id         uuid        NOT NULL REFERENCES sites(id),
  code            text        NOT NULL,                             -- PLC ID, unique inside the site (backend generates one when the web app creates the PLC)
  name            text        NOT NULL,
  plc_type        text        NOT NULL REFERENCES plc_types(code),
  ip_address      inet,
  port            integer     NOT NULL DEFAULT 502,                 -- Modbus TCP
  modbus_unit_id  smallint    NOT NULL DEFAULT 1,
  status          conn_state  NOT NULL DEFAULT 'pending',
  last_seen_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz,
  UNIQUE (site_id, code),
  UNIQUE (id, site_id)                                              -- target of sensors' composite FK
);
CREATE UNIQUE INDEX plcs_site_name_uq ON plcs (site_id, lower(name)) WHERE deleted_at IS NULL;
CREATE TRIGGER plcs_updated BEFORE UPDATE ON plcs FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE sensors (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id        uuid        NOT NULL,                              -- denormalised: fast tenant checks and snapshots
  plc_id         uuid        NOT NULL,
  name           text        NOT NULL,
  sensor_type    text        NOT NULL REFERENCES sensor_types(code),
  memory_address text        NOT NULL,                              -- stored exactly as typed: 40001, D100, MW10
  -- optional Modbus decoding, only if the collector wants the server to own it
  register_type  text,                                              -- holding | input | coil | discrete
  data_type      text,                                              -- int16 | uint16 | int32 | float32 ...
  scale          double precision NOT NULL DEFAULT 1,
  "offset"       double precision NOT NULL DEFAULT 0,
  status         conn_state  NOT NULL DEFAULT 'pending',
  last_seen_at   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz,
  FOREIGN KEY (plc_id, site_id) REFERENCES plcs (id, site_id)
);
CREATE UNIQUE INDEX sensors_plc_name_uq ON sensors (plc_id, lower(name)) WHERE deleted_at IS NULL;
CREATE INDEX sensors_site_idx ON sensors (site_id);
CREATE TRIGGER sensors_updated BEFORE UPDATE ON sensors FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Auth: ONE table for every login (web, Windows, Android). One shared sign-in endpoint.
--   person accounts (master / super_admin / admin): login_id = email
--   site accounts   (Windows collector):            login_id = Site ID, e.g. elecdesign-nashik-plant-k7m4
-- ---------------------------------------------------------------------------------------------
CREATE TABLE accounts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role                account_role   NOT NULL,
  org_id              uuid           REFERENCES organizations(id),
  site_id             uuid           UNIQUE REFERENCES sites(id),   -- set only for role = 'site' (one login per site)
  login_id            citext         NOT NULL UNIQUE,               -- case-insensitive; emails and Site IDs share one namespace
  password_hash       text           NOT NULL,                      -- argon2id
  status              account_status NOT NULL DEFAULT 'active',
  failed_attempts     integer        NOT NULL DEFAULT 0,
  locked_until        timestamptz,
  password_changed_at timestamptz    NOT NULL DEFAULT now(),
  last_login_at       timestamptz,
  created_at          timestamptz    NOT NULL DEFAULT now(),
  updated_at          timestamptz    NOT NULL DEFAULT now(),
  CONSTRAINT account_scope CHECK (
       (role = 'master'                     AND org_id IS NULL     AND site_id IS NULL)
    OR (role IN ('super_admin', 'admin')    AND org_id IS NOT NULL AND site_id IS NULL)
    OR (role = 'site'                       AND org_id IS NOT NULL AND site_id IS NOT NULL)),
  -- an email always has '@', a Site ID never does, so the two can never collide
  CONSTRAINT account_login_shape CHECK ((role = 'site') = (position('@' in login_id::text) = 0))
);
-- Never hard-delete an account: status = 'closed' keeps the login_id reserved so a Site ID is never reused.
-- Also enforce in a trigger or in the API: super_admin -> org.kind = 'provider'; admin and site -> org.kind = 'customer'; site.org_id = account.org_id.
CREATE INDEX accounts_org_idx ON accounts (org_id);
CREATE TRIGGER accounts_updated BEFORE UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE person_profiles (
  account_id        uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  first_name        text NOT NULL,
  last_name         text NOT NULL,
  phone             text,
  email_verified_at timestamptz,
  phone_verified_at timestamptz
);

-- Admin can view a site's Windows password again (D022), so keep a recoverable copy next to the hash.
-- Drop this table if the product moves to "regenerate only".
CREATE TABLE site_credentials (
  account_id          uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  password_ciphertext bytea       NOT NULL,                         -- AES-256-GCM; key lives in KMS / env, never in the DB
  key_id              text        NOT NULL,
  regenerated_at      timestamptz NOT NULL DEFAULT now(),
  regenerated_by      uuid        REFERENCES accounts(id)
);

CREATE TABLE sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id    uuid        NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  client        client_type NOT NULL,
  token_hash    bytea       NOT NULL UNIQUE,                        -- SHA-256 of the opaque cookie / refresh token
  remember      boolean     NOT NULL DEFAULT false,                 -- "Keep me signed in": 30 days vs 8 hours
  device_label  text,                                               -- machine name, phone model
  push_token    text,                                               -- Android/iOS notifications (future)
  user_agent    text,
  ip            inet,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  expires_at    timestamptz NOT NULL,
  revoked_at    timestamptz,
  revoked_reason text                                               -- 'sign_out' | 'password_regenerated' | 'admin' ...
);
CREATE INDEX sessions_active_idx ON sessions (account_id) WHERE revoked_at IS NULL;

CREATE TABLE account_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id  uuid          NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  purpose     token_purpose NOT NULL,
  token_hash  bytea         NOT NULL UNIQUE,
  expires_at  timestamptz   NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz   NOT NULL DEFAULT now()
);

-- Future: "Continue with your organization" (D010)
CREATE TABLE sso_identities (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id  uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  provider    text NOT NULL,
  subject     text NOT NULL,
  UNIQUE (provider, subject)
);

CREATE TABLE account_preferences (
  account_id    uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  theme         text NOT NULL DEFAULT 'system',                     -- light | dark | system
  timezone      text,
  notifications jsonb NOT NULL DEFAULT '{}'
);

-- Windows installs that talk to a site (a site can be restored on a new machine)
CREATE TABLE collector_installs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id           uuid        NOT NULL REFERENCES sites(id),
  machine_name      text,
  app_version       text,
  os_version        text,
  last_ip           inet,
  first_seen_at     timestamptz NOT NULL DEFAULT now(),
  last_heartbeat_at timestamptz
);
CREATE INDEX collector_installs_site_idx ON collector_installs (site_id);

-- ---------------------------------------------------------------------------------------------
-- Time series
-- ---------------------------------------------------------------------------------------------
-- No FK to sensors on purpose: the ingest path validates sensor ownership once per batch and a per-row FK check is wasted work.
CREATE TABLE sensor_readings (
  sensor_id   uuid             NOT NULL,
  ts          timestamptz      NOT NULL,                            -- time the collector read the PLC
  value       double precision,                                     -- NULL when the read failed
  quality     smallint         NOT NULL DEFAULT 0,                  -- 0 good, 1 stale/uncertain, 2 bad / no response
  received_at timestamptz      NOT NULL DEFAULT now(),
  PRIMARY KEY (sensor_id, ts)                                       -- makes re-sent batches idempotent: INSERT ... ON CONFLICT DO NOTHING
);
SELECT create_hypertable('sensor_readings', by_range('ts', INTERVAL '1 day'));

ALTER TABLE sensor_readings SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'sensor_id',
  timescaledb.compress_orderby   = 'ts DESC'
);
SELECT add_compression_policy('sensor_readings', INTERVAL '7 days');
SELECT add_retention_policy('sensor_readings',  INTERVAL '1 year');  -- tune; rollups below live longer

-- Last value per sensor: the dashboard snapshot and the WebSocket reconnect snapshot read this, never the hypertable.
CREATE TABLE sensor_latest (
  sensor_id   uuid PRIMARY KEY REFERENCES sensors(id) ON DELETE CASCADE,
  ts          timestamptz      NOT NULL,
  value       double precision,
  quality     smallint         NOT NULL DEFAULT 0,
  received_at timestamptz      NOT NULL DEFAULT now()
) WITH (fillfactor = 70);
-- upsert on ingest, ignoring late (buffered) points:
--   INSERT INTO sensor_latest (...) VALUES (...)
--   ON CONFLICT (sensor_id) DO UPDATE SET ts = EXCLUDED.ts, value = EXCLUDED.value, quality = EXCLUDED.quality, received_at = EXCLUDED.received_at
--   WHERE sensor_latest.ts < EXCLUDED.ts;

-- Rollups for the 24h / 7d / 30d history chart and min / avg / max. Keep sum + count so averages stay correct when re-aggregated.
CREATE MATERIALIZED VIEW sensor_readings_1m WITH (timescaledb.continuous) AS
SELECT sensor_id,
       time_bucket('1 minute', ts) AS bucket,
       min(value) AS min_value,
       max(value) AS max_value,
       sum(value) AS sum_value,
       count(value) AS samples
FROM sensor_readings
WHERE quality = 0
GROUP BY sensor_id, bucket
WITH NO DATA;
SELECT add_continuous_aggregate_policy('sensor_readings_1m',
  start_offset => INTERVAL '2 hours', end_offset => INTERVAL '1 minute', schedule_interval => INTERVAL '1 minute');
SELECT add_retention_policy('sensor_readings_1m', INTERVAL '2 years');

CREATE MATERIALIZED VIEW sensor_readings_1h WITH (timescaledb.continuous) AS
SELECT sensor_id,
       time_bucket('1 hour', bucket) AS bucket,
       min(min_value) AS min_value,
       max(max_value) AS max_value,
       sum(sum_value) AS sum_value,
       sum(samples)   AS samples
FROM sensor_readings_1m
GROUP BY sensor_id, time_bucket('1 hour', bucket)
WITH NO DATA;
SELECT add_continuous_aggregate_policy('sensor_readings_1h',
  start_offset => INTERVAL '3 days', end_offset => INTERVAL '1 hour', schedule_interval => INTERVAL '15 minutes');
-- average = sum_value / samples

-- ---------------------------------------------------------------------------------------------
-- Alerts, notifications, config files, audit
-- ---------------------------------------------------------------------------------------------
CREATE TABLE alerts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      uuid           NOT NULL REFERENCES organizations(id),
  site_id     uuid           REFERENCES sites(id),
  plc_id      uuid           REFERENCES plcs(id),
  sensor_id   uuid           REFERENCES sensors(id),
  severity    alert_severity NOT NULL,
  kind        text           NOT NULL,                              -- 'threshold_high' | 'sensor_late' | 'plc_offline' | 'firmware' ...
  title       text           NOT NULL,
  message     text,
  dedupe_key  text,                                                 -- one open alert per condition
  opened_at   timestamptz    NOT NULL DEFAULT now(),
  resolved_at timestamptz                                           -- set by the backend; users see alerts read-only (D019)
);
CREATE UNIQUE INDEX alerts_open_dedupe_uq ON alerts (dedupe_key) WHERE resolved_at IS NULL AND dedupe_key IS NOT NULL;
CREATE INDEX alerts_org_opened_idx ON alerts (org_id, opened_at DESC);
CREATE INDEX alerts_site_open_idx  ON alerts (site_id) WHERE resolved_at IS NULL;

CREATE TABLE notifications (                                        -- the bell drawer: one row per recipient
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id  uuid        NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  alert_id    uuid        REFERENCES alerts(id) ON DELETE SET NULL,
  title       text        NOT NULL,
  body        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  read_at     timestamptz
);
CREATE INDEX notifications_account_idx ON notifications (account_id, created_at DESC);

-- One config.toml per PLC, versioned. Current = highest version. The tables above stay the source of truth; the file is a restore artifact.
CREATE TABLE plc_config_files (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plc_id      uuid        NOT NULL REFERENCES plcs(id),
  version     integer     NOT NULL,
  file_name   text        NOT NULL,                                 -- <site>__<plc>.config.toml
  content     text        NOT NULL CHECK (octet_length(content) <= 262144),  -- 256 KB
  sha256      bytea       NOT NULL,
  source      text        NOT NULL CHECK (source IN ('generated', 'uploaded', 'collector')),
  created_by  uuid        REFERENCES accounts(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plc_id, version)
);

CREATE TABLE audit_log (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ts          timestamptz NOT NULL DEFAULT now(),
  org_id      uuid        REFERENCES organizations(id),
  account_id  uuid        REFERENCES accounts(id),
  session_id  uuid        REFERENCES sessions(id) ON DELETE SET NULL,
  action      text        NOT NULL,                                 -- 'sign_in' | 'sign_in_failed' | 'password_confirm_failed' | 'site_credentials_revealed'
                                                                    -- | 'site_password_regenerated' | 'config_viewed' | 'config_downloaded' | 'config_replaced'
  target_type text,
  target_id   uuid,
  ip          inet,
  meta        jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX audit_org_ts_idx ON audit_log (org_id, ts DESC);
CREATE INDEX audit_account_ts_idx ON audit_log (account_id, ts DESC);
