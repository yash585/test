-- SQLite: tenant data and everything that is not a sensor reading.
-- tenant, users and config are the agreed schema (only IF NOT EXISTS added so the script can run again).
-- auth_token and rate_event are the two extra tables the login endpoints need.

CREATE TABLE IF NOT EXISTS tenant (
    tenant_id TEXT PRIMARY KEY,

    tenant_name TEXT NOT NULL,
    tenant_email TEXT NOT NULL UNIQUE,
    tenant_mob TEXT NOT NULL,

    organization TEXT,

    address_line_1 TEXT,
    city TEXT,
    pincode TEXT,
    state TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,

    tenant_id TEXT NOT NULL,

    user_email TEXT NOT NULL,
    password_hash TEXT NOT NULL,

    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (tenant_id)
        REFERENCES tenant(tenant_id)
        ON DELETE CASCADE,

    UNIQUE (tenant_id, user_email)
);

CREATE TABLE IF NOT EXISTS config (
    config_id TEXT PRIMARY KEY,

    user_id TEXT NOT NULL,

    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    UNIQUE (user_id, file_name)
);

-- Login sessions. Only the SHA-256 of a token is stored. A refresh token is deleted the moment it is used.
CREATE TABLE IF NOT EXISTS auth_token (
    token_hash TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('access', 'refresh')),
    user_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    device_name TEXT,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_auth_token_user_device ON auth_token (user_id, device_id);

-- Failed logins and signups, for the 429 limits (kept in the database so every worker sees them).
CREATE TABLE IF NOT EXISTS rate_event (
    key TEXT NOT NULL,
    at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_event_key ON rate_event (key, at);
