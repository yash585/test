"""Plant configuration files of the signed-in user (stored under ARCADE_CONFIG_DIR, recorded in the config table)."""
from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app import config
from app.core.deps import Caller, current_caller
from app.core.errors import TooLarge
from app.db import sqlite
from app.services import config_service

router = APIRouter(prefix="/v1/configs", tags=["configs"])


@router.get("")
def list_configs(caller: Caller = Depends(current_caller)):
    with sqlite.connect() as con:
        return config_service.list_configs(con, caller.user_id)


@router.put("/{file_name}")
async def upload_config(file_name: str, request: Request, caller: Caller = Depends(current_caller)):
    """The request body is the file itself (TOML text). Uploading a name that already exists replaces that file."""
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > config.CONFIG_MAX_BYTES:
            raise TooLarge(f"The file is larger than {config.CONFIG_MAX_BYTES // 1024} KB.")

    def save():
        with sqlite.connect() as con:
            return config_service.save_config(con, caller.user_id, file_name, bytes(body))
    return await run_in_threadpool(save)


@router.get("/{config_id}/download")
def download_config(config_id: str, caller: Caller = Depends(current_caller)):
    with sqlite.connect() as con:
        file_name, path = config_service.get_config(con, caller.user_id, config_id)
    return FileResponse(path, media_type="application/toml", filename=file_name)


@router.delete("/{config_id}")
def delete_config(config_id: str, caller: Caller = Depends(current_caller)):
    with sqlite.connect() as con:
        config_service.delete_config(con, caller.user_id, config_id)
    return {"ok": True}
