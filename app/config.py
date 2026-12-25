"""Settings for the arcadesolutions.in backend. Every value can be overridden with an environment variable."""
import os
from pathlib import Path


def _int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, default))
    except ValueError:
        return default


def _bool(name: str, default: bool) -> bool:
    value = os.getenv(name)
    return default if value is None else value.strip().lower() in ("1", "true", "yes", "on")


# SQLite: tenants, users, config-file records, login tokens (created automatically, parent folder included)
SQLITE_PATH = os.getenv("ARCADE_SQLITE_PATH", str(Path.home() / ".arcadeweb" / "arcadeweb.db"))

# TimescaleDB: projects, PLCs, sensors and the sensor readings (tables are created by scripts/init_db.py)
TSDB_URL = os.getenv("ARCADE_TSDB_URL", "postgresql://localhost:5432/arcade")
TSDB_POOL_MAX = _int("ARCADE_TSDB_POOL_MAX", 10)

# Where uploaded plant configuration files are stored
CONFIG_DIR = Path(os.getenv("ARCADE_CONFIG_DIR", "/var/www/arcadesolutions/configs"))
CONFIG_MAX_BYTES = 256 * 1024

# Login tokens. The desktop app refreshes its access token 30 s before it runs out.
ACCESS_SECONDS = _int("ARCADE_ACCESS_SECONDS", 900)
REFRESH_SECONDS = _int("ARCADE_REFRESH_SECONDS", 30 * 24 * 3600)

# 5 wrong passwords per account+client, or 30 per client, within 10 minutes -> 429
LOGIN_WINDOW = 600
LOGIN_MAX_FAILURES = 5
LOGIN_IP_MAX_FAILURES = 30

# POST /api/account/signup (5 per client per hour). Set ARCADE_ALLOW_SIGNUP=0 to create accounts only with scripts/create_tenant.py
ALLOW_SIGNUP = _bool("ARCADE_ALLOW_SIGNUP", True)
SIGNUP_MAX_PER_HOUR = 5

# A PLC with no reading for this long is shown as offline
LIVE_STALE_SECONDS = 60
# Readings stamped further in the future than this are ignored (a wrong clock must not become the "latest" value)
FUTURE_TOLERANCE_SECONDS = 24 * 3600
MAX_READINGS_PER_REQUEST = 5000
