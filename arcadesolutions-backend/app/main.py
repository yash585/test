"""arcadeweb-backend: the API behind arcadesolutions.in (the website is the separate arcadeweb-frontend, served by nginx).

  uvicorn app.main:app --host 127.0.0.1 --port 9000 --proxy-headers --forwarded-allow-ips=127.0.0.1

Run ONE worker process: the live values sent over /api/ws/live are kept in that process's memory.
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app import config
from app.api.router import api_router
from app.core.errors import AppError
from app.db import sqlite, timescale

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("app")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    sqlite.init()
    timescale.open_pool()
    try:
        config.CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    except OSError as e:
        log.warning("Config folder %s is not writable (%s): config uploads will fail until it is fixed", config.CONFIG_DIR, e)
    yield
    timescale.close_pool()


app = FastAPI(title="arcadesolutions.in API", lifespan=lifespan)
app.include_router(api_router)


@app.exception_handler(AppError)
async def app_error(_request: Request, error: AppError):
    headers = {"WWW-Authenticate": "Bearer"} if error.status_code == 401 else None
    body = {"detail": error.detail, **({"code": error.code} if error.code else {})}
    return JSONResponse(body, status_code=error.status_code, headers=headers)
