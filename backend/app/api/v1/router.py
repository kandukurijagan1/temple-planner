"""Aggregated /api/v1 router (Google-powered, login-free)."""

from fastapi import APIRouter

from app.api.v1 import ai, geocode, health, places, routes, temples, trips

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(temples.router)
api_router.include_router(trips.router)
api_router.include_router(routes.router)
api_router.include_router(places.router)
api_router.include_router(geocode.router)
api_router.include_router(ai.router)
