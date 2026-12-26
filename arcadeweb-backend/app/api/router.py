from fastapi import APIRouter

from app.api import account, auth, configs, dashboard, health, live, plant, readings

# every route lives under /api (the desktop app's default ARCADE_CLOUD_URL is https://arcadesolutions.in/api)
api_router = APIRouter(prefix="/api")
for module in (auth, account, plant, readings, dashboard, configs, live, health):
    api_router.include_router(module.router)
