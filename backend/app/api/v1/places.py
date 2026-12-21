"""OpenStreetMap Overpass API Hindu temple discovery endpoints (/api/v1/places/*)."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.services.maps.overpass import discover_nearby_temples, search_temples_by_name

router = APIRouter(prefix="/places", tags=["places"])


@router.get("/nearby")
async def places_nearby(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    radius_meters: int = Query(default=25000, ge=500, le=50000),
    max_results: int = Query(default=18, ge=1, le=30),
    db: Session = Depends(get_db),
):
    return await discover_nearby_temples(
        db, lat, lng, radius_meters=radius_meters, max_results=max_results
    )


@router.get("/search")
async def places_search(
    q: str = Query(..., min_length=2, max_length=120),
    lat: float = Query(default=11.4000, ge=-90, le=90),
    lng: float = Query(default=79.6939, ge=-180, le=180),
    radius_meters: int = Query(default=50000, ge=1000, le=100000),
    max_results: int = Query(default=15, ge=1, le=25),
    db: Session = Depends(get_db),
):
    return await search_temples_by_name(
        db, q, latitude=lat, longitude=lng, radius_meters=radius_meters, max_results=max_results
    )
