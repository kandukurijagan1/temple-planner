"""OSRM road routing & multi-stop optimization endpoints (/api/v1/routes/*)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.repositories import temple_repo
from app.schemas.temple import CoordinatePoint, RouteCalculationRequest, RouteOptimizationRequest
from app.services.maps.osrm import calculate_osrm_route
from app.services.routes.optimizer import optimize_temple_sequence

router = APIRouter(prefix="/routes", tags=["routes"])


@router.post("/calculate")
async def calculate_route(payload: RouteCalculationRequest, db: Session = Depends(get_db)):
    destinations = [
        (d.templeId, CoordinatePoint(latitude=d.latitude, longitude=d.longitude))
        for d in payload.destinations
    ]
    return await calculate_osrm_route(db, payload.origin, destinations, payload.travelMode)


@router.post("/optimize")
async def optimize_route(payload: RouteOptimizationRequest, db: Session = Depends(get_db)):
    resolved: list[tuple[str, CoordinatePoint, int]] = []
    for tid in payload.templeIds:
        temple = temple_repo.get_temple_out(db, tid)
        if not temple:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Temple '{tid}' not found in curated directory.",
            )
        resolved.append(
            (
                temple.id,
                CoordinatePoint(latitude=temple.latitude, longitude=temple.longitude),
                temple.suggestedVisitMinutes,
            )
        )

    return await optimize_temple_sequence(
        db, payload.origin, resolved, payload.travelMode, payload.breakMinutes
    )
