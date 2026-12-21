"""Health and provider readiness endpoint (free OSM stack + Gemini AI, login-free)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.repositories import temple_repo
from app.schemas.temple import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        authRequired=False,
        database="sqlite_dev" if settings.is_sqlite else "postgresql",
        templeCount=temple_repo.count_temples(db),
        tripCount=temple_repo.count_trips(db),
        integrations={
            "mappingProvider": "openstreetmap_leaflet",
            "routingProvider": "osrm",
            "osrmConfigured": settings.osrm_configured,
            "osrmPublicDemo": settings.using_public_osrm_demo,
            "discoveryProvider": "osm_overpass_api",
            "geocodingProvider": "openstreetmap_nominatim",
            "geocodingFree": True,
            "aiProvider": "google_gemini",
            "geminiModel": settings.gemini_model,
            "geminiConfigured": settings.gemini_configured,
        },
    )
