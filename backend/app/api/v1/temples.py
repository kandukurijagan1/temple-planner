"""Versioned Temple Discovery API endpoints (/api/v1/temples/*)."""

from __future__ import annotations

from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.repositories import temple_repo
from app.schemas.temple import TempleListResponse, TempleOut, TempleTimingSchema

router = APIRouter(prefix="/temples", tags=["temples"])


@router.get("", response_model=TempleListResponse)
def list_temples(
    tradition: str | None = Query(default=None, description="Filter by deity tradition"),
    district: str | None = Query(default=None, description="Filter by district"),
    facility: str | None = Query(default=None, description="Filter by facility code"),
    featured: bool | None = Query(default=None),
    sort: Literal["popular", "name", "distance"] = Query(default="popular"),
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> TempleListResponse:
    items, total = temple_repo.list_temples(
        db,
        tradition=tradition,
        district=district,
        facility=facility,
        featured=featured,
        sort_by=sort,
        lat=lat,
        lng=lng,
        page=page,
        limit=limit,
    )
    return TempleListResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        dataSource="sqlite_dev" if settings.is_sqlite else "postgresql",
    )


@router.get("/nearby", response_model=list[TempleOut])
def nearby_temples(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lng: float = Query(..., ge=-180, le=180, description="Longitude"),
    radius_km: float = Query(default=50.0, gt=0, le=500),
    db: Session = Depends(get_db),
) -> list[TempleOut]:
    """Returns temples sorted by Haversine straight-line distance (NOT road distance)."""
    return temple_repo.find_nearby_temples(db, lat, lng, radius_km=radius_km)


@router.get("/search", response_model=list[TempleOut])
def search_temples(
    q: str = Query(default="", max_length=120),
    tradition: str | None = Query(default=None),
    district: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[TempleOut]:
    return temple_repo.search_temples(db, q, tradition=tradition, district=district)


@router.get("/{temple_id}", response_model=TempleOut)
def get_temple(temple_id: str, db: Session = Depends(get_db)) -> TempleOut:
    temple = temple_repo.get_temple_out(db, temple_id)
    if not temple:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Temple '{temple_id}' not found.",
        )
    return temple


@router.get("/{temple_id}/timings", response_model=list[TempleTimingSchema])
def get_temple_timings(temple_id: str, db: Session = Depends(get_db)) -> list[TempleTimingSchema]:
    timings = temple_repo.get_temple_timings(db, temple_id)
    if timings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Temple '{temple_id}' not found.",
        )
    return timings
