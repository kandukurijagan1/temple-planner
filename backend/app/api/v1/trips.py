"""Login-free anonymous trip storage endpoints (/api/v1/trips/*)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.repositories import temple_repo
from app.schemas.temple import TripCreateRequest, TripDeleteResponse, TripOut

router = APIRouter(prefix="/trips", tags=["trips"])


@router.post("", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def create_trip(payload: TripCreateRequest, db: Session = Depends(get_db)) -> TripOut:
    try:
        return temple_repo.create_trip(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("", response_model=list[TripOut])
def list_trips(
    client_id: str | None = Query(
        default=None, description="Anonymous local device ID (no login required)"
    ),
    db: Session = Depends(get_db),
) -> list[TripOut]:
    return temple_repo.list_trips(db, client_id=client_id)


@router.get("/{trip_id}", response_model=TripOut)
def get_trip(trip_id: str, db: Session = Depends(get_db)) -> TripOut:
    trip = temple_repo.get_trip(db, trip_id)
    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip '{trip_id}' not found.",
        )
    return trip


@router.delete("/{trip_id}", response_model=TripDeleteResponse)
def delete_trip(trip_id: str, db: Session = Depends(get_db)) -> TripDeleteResponse:
    deleted = temple_repo.delete_trip(db, trip_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trip '{trip_id}' not found.",
        )
    return TripDeleteResponse(deleted=True, id=trip_id)
