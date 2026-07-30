"""API router aggregation."""

from fastapi import APIRouter

from app.api.routes import auth, events, health, ingest

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(ingest.router)
api_router.include_router(events.router)
