# Database schema proposal (not confirmed)

Proposal for the backend developer. [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) stays empty until the backend developer confirms or replaces this. Full SQL: [database/schema.proposal.sql](database/schema.proposal.sql) (PostgreSQL + TimescaleDB; not yet run against a server).

## Shape

```
organizations (provider -> customer)
   └─ sites ─┬─ plcs ─── sensors ──┬─ sensor_readings   (hypertable, raw)
             │       └─ plc_config_files (versioned)    ├─ sensor_latest     (1 row per sensor, live value)
             │                                           └─ sensor_readings_1m / _1h (continuous aggregates)
             ├─ alerts ── notifications
             └─ collector_installs (Windows machines)

accounts  ← the ONE login table (web, Windows, Android)
   ├─ person_profiles      (name, phone; email is accounts.login_id)
   ├─ site_credentials     (recoverable Windows password, optional)
   ├─ sessions             (client = web | windows | android | ios)
   ├─ account_tokens       (password reset, email/phone verify)
   ├─ sso_identities       (future)
   └─ account_preferences
audit_log
```

## Auth: one table, one sign-in

| `accounts.role` | Signs in with `login_id` | Scope | Client |
| --- | --- | --- | --- |
| `master` | email | whole platform (`org_id` NULL) | web |
| `super_admin` | email | their provider organization and its customers | web, Android |
| `admin` | email | their customer organization and all its sites | web, Android |
| `site` | Site ID (`elecdesign-nashik-plant-k7m4`) | exactly one site (`site_id` set) | Windows |

- One shared sign-in endpoint looks up `login_id` (case-insensitive). The role decides what the session may do and where the web app lands. A `site` account is refused by web/Android sign-in, a person account by the Windows app.
- Emails contain `@`, Site IDs never do (CHECK constraint), so one unique column works for both.
- Accounts are never hard-deleted: `status = 'closed'` keeps a Site ID reserved (D022: never reused).
- Passwords are argon2id hashes. Sessions store only a SHA-256 of the opaque token. Failed attempts and lockout live on `accounts`.
- `site_credentials` holds an encrypted copy of the site password because the Admin can view it again. If the product goes "regenerate only", drop that table. Regenerating must update the hash and revoke the site's open sessions (`revoked_reason = 'password_regenerated'`).

## Live data flow (WebSocket)

```
Windows collector --WS/HTTP batch--> FastAPI ingest
   1. validate sensors belong to the signed-in site
   2. INSERT sensor_readings ... ON CONFLICT (sensor_id, ts) DO NOTHING   (re-sent buffered batches are safe)
   3. UPSERT sensor_latest (only if newer)
   4. publish {site_id, readings} to a bus (Redis pub/sub, or LISTEN/NOTIFY to start)
FastAPI WebSocket gateway --> web / Android clients subscribed to that site (authorized via accounts.org_id scope)
```

- The database never pushes to browsers; the WebSocket layer does. Suggested server → client events: `reading` (batch of `sensor_id, ts, value, quality`), `status` (site/PLC/sensor state change), `alert`, `config_changed`.
- On connect and after every reconnect the client calls an HTTP snapshot built from `sensor_latest` plus `sites/plcs/sensors.status`, then applies live events newer than the snapshot (D005).
- `sites.config_version` is bumped on any PLC or sensor change. The collector compares it and re-fetches its configuration; `config_changed` can notify it instantly.
- Status (`online / delayed / offline / pending`) is stored on sites, PLCs and sensors. A background job downgrades to `delayed` / `offline` when `last_seen_at` is too old. Collector wording maps: connected → online, stale → delayed, no-response → offline, not-checked → pending.
- History chart and min/avg/max read `sensor_readings_1m` (24h) and `sensor_readings_1h` (7d, 30d), never the raw table. Average = `sum_value / samples`.

## Authorization

Every web/WebSocket query is scoped from the session, never from client-supplied ids: Admin → `org_id = own`; Super Admin → own org and `organizations.parent_id = own`; Master → all; site account → its `site_id`. Consider Postgres row-level security keyed on a per-request setting as a second layer.

## Mapping from the current UI

| UI | Tables |
| --- | --- |
| Sign-up (names, email, phone, password, workspace ID) | `organizations`, `accounts`, `person_profiles` |
| Setup flow: site → PLC → sensors | `sites`, `plcs`, `sensors` |
| Site credentials step / "Windows app sign-in" panel / Regenerate | `accounts` (role `site`), `site_credentials`, `sessions`, `audit_log` |
| Overview KPIs, Sites, Equipment | `sites`, `plcs`, `sensors`, `sensor_latest` (counts and status) |
| Sensor page (latest, min/avg/max, 24h/7d/30d chart) | `sensor_latest`, `sensor_readings_1m`, `sensor_readings_1h` |
| Alerts, bell drawer | `alerts`, `notifications` |
| Files (config.toml per PLC, password confirm) | `plc_config_files`, `audit_log` |
| Settings (theme, notifications, time zone), Profile | `account_preferences`, `organizations.timezone`, `person_profiles` |
| Windows app Overview / Configuration | same domain tables, filtered to its one site |

## Open questions for the backend developer

1. Is "user" in the single sign-in only Admin / Super Admin / site login, as D017 and D022 assume? If per-person staff accounts return, add `role = 'user'` plus an `account_site_access (account_id, site_id)` table.
2. Reveal the site password (encrypted copy) or regenerate only?
3. Should a customer organization have one Admin or several? Schema allows several.
4. Collector wire format (Modbus type, batch size, timestamps) and ingest rate per site; sizes the chunk interval and retention.
5. Retention: proposed raw 1 year, 1-minute rollup 2 years, hourly rollup forever.
6. Supported PLC and sensor types (`plc_types`, `sensor_types` seeds); the frontend lists are placeholders.
7. Collector `config.toml` schema; the web copy is a dummy layout.
8. WebSocket bus: Redis pub/sub, or Postgres `LISTEN/NOTIFY` for the first release.
