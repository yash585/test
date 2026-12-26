"""Plant configuration files. The file lives on disk under CONFIG_DIR; the config table records who owns it.

Layout: CONFIG_DIR/<user_id>/<config_id>.toml. The path is built from generated IDs only, never from the name
the user typed, so a file name can never point outside the folder.
"""
import os
import re
import tomllib
from datetime import datetime, timezone
from pathlib import Path

from app import config
from app.core.errors import Invalid, NotFound, Unavailable
from app.core.ids import new_id

_NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 _.\-]{0,195}\.toml$")


def _check_name(file_name: str) -> None:
    if not _NAME.match(file_name):
        raise Invalid("The file name must be letters, digits, spaces, dots, dashes or underscores, and end with .toml.")


def _inside_config_dir(path: Path) -> Path:
    resolved = path.resolve()
    if not resolved.is_relative_to(config.CONFIG_DIR.resolve()):
        raise NotFound("File not found")
    return resolved


def save_config(con, user_id: str, file_name: str, content: bytes) -> dict:
    """Creates the file, or replaces it when this user already has one with that name."""
    _check_name(file_name)
    if len(content) > config.CONFIG_MAX_BYTES:
        raise Invalid(f"The file is larger than {config.CONFIG_MAX_BYTES // 1024} KB.")
    try:
        tomllib.loads(content.decode("utf-8"))
    except UnicodeDecodeError as e:
        raise Invalid("The file is not UTF-8 text.") from e
    except tomllib.TOMLDecodeError as e:
        raise Invalid(f"The file is not valid TOML: {e}") from e

    row = con.execute("SELECT config_id FROM config WHERE user_id = ? AND file_name = ?", (user_id, file_name)).fetchone()
    config_id = row["config_id"] if row else new_id(con, "config", "config_id")
    path = config.CONFIG_DIR / user_id / f"{config_id}.toml"
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix(".tmp")
        temporary.write_bytes(content)
        os.replace(temporary, path)                         # a reader never sees a half-written file
    except OSError as e:
        raise Unavailable("The server cannot write to its configuration folder.") from e

    con.execute("INSERT INTO config (config_id, user_id, file_name, file_path) VALUES (?, ?, ?, ?) "
                "ON CONFLICT (user_id, file_name) DO UPDATE SET file_path = excluded.file_path",
                (config_id, user_id, file_name, str(path)))
    return {"config_id": config_id, "file_name": file_name}


def list_configs(con, user_id: str) -> list[dict]:
    """Each file with its size and the time it was last written (read from the disk; the table does not store them)."""
    out = []
    for r in con.execute("SELECT config_id, file_name, file_path FROM config WHERE user_id = ? ORDER BY file_name", (user_id,)):
        try:
            stat = Path(r["file_path"]).stat()
            size, updated = stat.st_size, datetime.fromtimestamp(stat.st_mtime, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        except OSError:
            size, updated = 0, None
        out.append({"config_id": r["config_id"], "file_name": r["file_name"], "size": size, "updated": updated})
    return out


def get_config(con, user_id: str, config_id: str) -> tuple[str, Path]:
    row = con.execute("SELECT file_name, file_path FROM config WHERE config_id = ? AND user_id = ?",
                      (config_id, user_id)).fetchone()
    if not row:
        raise NotFound("File not found")
    path = _inside_config_dir(Path(row["file_path"]))
    if not path.is_file():
        raise NotFound("File not found")
    return row["file_name"], path


def delete_config(con, user_id: str, config_id: str) -> None:
    row = con.execute("SELECT file_path FROM config WHERE config_id = ? AND user_id = ?", (config_id, user_id)).fetchone()
    if not row:
        raise NotFound("File not found")
    con.execute("DELETE FROM config WHERE config_id = ?", (config_id,))
    try:
        _inside_config_dir(Path(row["file_path"])).unlink(missing_ok=True)
    except (OSError, NotFound):
        pass                                                # the record is gone; a leftover file is harmless
