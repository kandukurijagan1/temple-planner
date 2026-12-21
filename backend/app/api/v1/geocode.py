"""OpenStreetMap Nominatim geocoding endpoints (free, cached, <=1 req/s, no autocomplete)."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.services.maps.nominatim_geocoder import reverse_geocode, search_address

router = APIRouter(prefix="/geocode", tags=["geocode"])


@router.get("/reverse")
async def geocode_reverse(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    db: Session = Depends(get_db),
):
    return await reverse_geocode(db, lat, lng)


@router.get("/search")
async def geocode_search(
    q: str = Query(..., min_length=3, max_length=160),
    limit: int = Query(default=5, ge=1, le=10),
    db: Session = Depends(get_db),
):
    return await search_address(db, q, limit=limit)
