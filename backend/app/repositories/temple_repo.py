"""Repository for temples (with facility filter, sorting, pagination) and login-free trips."""

from __future__ import annotations

import math
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.temple import (
    TempleFacilityORM,
    TempleORM,
    TempleTimingORM,
    TempleTranslationORM,
    TripORM,
    TripStopORM,
)
from app.schemas.temple import (
    TempleEventSchema,
    TempleImageSchema,
    TempleOut,
    TempleSourceSchema,
    TempleTimingSchema,
    TempleTranslationSchema,
    TripCreateRequest,
    TripOut,
    TripStopOut,
)

EARTH_RADIUS_KM = 6371.0


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    return round(EARTH_RADIUS_KM * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


def _to_out(row: TempleORM, straight_line_km: float | None = None) -> TempleOut:
    return TempleOut(
        id=row.external_id,
        slug=row.slug,
        name=row.name,
        alternativeNames=list(row.alternative_names or []),
        deity=row.deity,
        deityTradition=row.deity_tradition,  # type: ignore[arg-type]
        consort=row.consort,
        templeType=row.temple_type,
        district=row.district,
        state=row.state,
        country=row.country,
        latitude=row.latitude,
        longitude=row.longitude,
        officialWebsite=row.official_website,
        verificationStatus=row.verification_status,  # type: ignore[arg-type]
        lastVerifiedAt=row.last_verified_at.isoformat() if row.last_verified_at else "",
        coordinatePrecisionNote=row.coordinate_precision_note,
        entryInfo=row.entry_info,
        suggestedVisitMinutes=row.suggested_visit_minutes,
        facilities=[f.facility_code for f in row.facilities],
        timings=[
            TempleTimingSchema(
                session=t.session,  # type: ignore[arg-type]
                opens=t.opens_time,
                closes=t.closes_time,
                note=t.note,
                verified=t.verified,
                sourceName=t.source_name,
            )
            for t in row.timings
        ],
        events=[
            TempleEventSchema(
                name=e.name,
                tamilMonthOrPeriod=e.tamil_month_or_period,
                significance=e.significance,
            )
            for e in row.events
        ],
        sources=[
            TempleSourceSchema(
                label=s.label,
                url=s.url,
                checkedAt=s.checked_at.isoformat(),
            )
            for s in row.sources
        ],
        images=[
            TempleImageSchema(
                src=i.src,
                alt=i.alt,
                isRepresentativeArt=i.is_representative_art,
                credit=i.credit,
            )
            for i in row.images
        ],
        tags=list(row.tags or []),
        featured=row.featured,
        popularRank=row.popular_rank,
        translations={
            tr.language_code: TempleTranslationSchema(
                name=tr.name,
                shortDescription=tr.short_description,
                history=tr.history,
                mythology=tr.mythology,
                architecture=tr.architecture,
                significance=tr.significance,
                address=tr.address,
                timingNote=tr.timing_note,
            )
            for tr in row.translations
        },
        straightLineDistanceKm=straight_line_km,
    )


def _trip_to_out(trip: TripORM) -> TripOut:
    return TripOut(
        id=trip.id,
        clientId=trip.client_id,
        name=trip.name,
        travelMode=trip.travel_mode,  # type: ignore[arg-type]
        departureTime=trip.departure_time,
        maxDistanceKm=trip.max_distance_km,
        availableHours=trip.available_hours,
        includeBreakMinutes=trip.break_minutes,
        totalRoadDistanceKm=trip.total_road_distance_km,
        totalTravelMinutes=trip.total_travel_minutes,
        stops=[
            TripStopOut(
                templeId=stop.temple.external_id,
                order=stop.stop_order,
                visitMinutes=stop.visit_minutes,
                notes=stop.notes,
            )
            for stop in trip.stops
        ],
        source="backend_saved",
        createdAt=trip.created_at.isoformat(),
        updatedAt=trip.updated_at.isoformat(),
    )


def count_temples(db: Session) -> int:
    return int(db.scalar(select(func.count(TempleORM.id))) or 0)


def count_trips(db: Session) -> int:
    return int(db.scalar(select(func.count(TripORM.id))) or 0)


def list_temples(
    db: Session,
    *,
    tradition: str | None = None,
    district: str | None = None,
    facility: str | None = None,
    featured: bool | None = None,
    sort_by: str = "popular",
    lat: float | None = None,
    lng: float | None = None,
    page: int = 1,
    limit: int = 20,
) -> tuple[list[TempleOut], int]:
    stmt = select(TempleORM)

    if tradition:
        stmt = stmt.where(TempleORM.deity_tradition == tradition.lower())
    if district:
        stmt = stmt.where(func.lower(TempleORM.district) == district.lower())
    if featured is not None:
        stmt = stmt.where(TempleORM.featured == featured)
    if facility:
        fac_ids = select(TempleFacilityORM.temple_id).where(
            TempleFacilityORM.facility_code == facility.lower()
        )
        stmt = stmt.where(TempleORM.id.in_(fac_ids))

    rows = list(db.scalars(stmt).all())
    total = len(rows)

    if sort_by == "name":
        rows.sort(key=lambda r: r.name.lower())
        out = [_to_out(r) for r in rows]
    elif sort_by == "distance" and lat is not None and lng is not None:
        paired = [(haversine_km(lat, lng, r.latitude, r.longitude), r) for r in rows]
        paired.sort(key=lambda pair: pair[0])
        out = [_to_out(r, straight_line_km=dist) for dist, r in paired]
    else:
        rows.sort(key=lambda r: (r.popular_rank, r.id))
        out = [
            _to_out(
                r,
                straight_line_km=(
                    haversine_km(lat, lng, r.latitude, r.longitude)
                    if lat is not None and lng is not None
                    else None
                ),
            )
            for r in rows
        ]

    start = (page - 1) * limit
    return out[start : start + limit], total


def get_temple_by_identifier(db: Session, identifier: str) -> TempleORM | None:
    ident = identifier.strip().lower()
    if ident.isdigit():
        found = db.get(TempleORM, int(ident))
        if found:
            return found

    found = db.scalar(
        select(TempleORM).where(
            or_(
                func.lower(TempleORM.slug) == ident,
                func.lower(TempleORM.external_id) == ident,
            )
        )
    )
    return found


def get_temple_out(db: Session, identifier: str) -> TempleOut | None:
    row = get_temple_by_identifier(db, identifier)
    return _to_out(row) if row else None


def get_temple_timings(db: Session, identifier: str) -> list[TempleTimingSchema] | None:
    row = get_temple_by_identifier(db, identifier)
    if not row:
        return None
    timings = db.scalars(
        select(TempleTimingORM).where(TempleTimingORM.temple_id == row.id)
    ).all()
    return [
        TempleTimingSchema(
            session=t.session,  # type: ignore[arg-type]
            opens=t.opens_time,
            closes=t.closes_time,
            note=t.note,
            verified=t.verified,
            sourceName=t.source_name,
        )
        for t in timings
    ]


def search_temples(
    db: Session,
    query: str,
    *,
    tradition: str | None = None,
    district: str | None = None,
) -> list[TempleOut]:
    q = query.strip().lower()
    if not q:
        items, _ = list_temples(db, tradition=tradition, district=district, limit=50)
        return items

    pattern = f"%{q}%"
    matched_ids = set(
        db.scalars(
            select(TempleTranslationORM.temple_id).where(
                or_(
                    func.lower(TempleTranslationORM.name).like(pattern),
                    func.lower(TempleTranslationORM.short_description).like(pattern),
                )
            )
        ).all()
    )

    stmt = select(TempleORM).order_by(TempleORM.popular_rank.asc())
    if tradition:
        stmt = stmt.where(TempleORM.deity_tradition == tradition.lower())
    if district:
        stmt = stmt.where(func.lower(TempleORM.district) == district.lower())

    all_rows = db.scalars(stmt).all()
    results: list[TempleOut] = []
    for row in all_rows:
        searchable = " ".join(
            [
                row.name,
                " ".join(row.alternative_names or []),
                row.deity,
                row.consort or "",
                row.district,
                row.temple_type,
                " ".join(row.tags or []),
            ]
        ).lower()
        if q in searchable or row.id in matched_ids:
            results.append(_to_out(row))
    return results


def find_nearby_temples(
    db: Session, latitude: float, longitude: float, radius_km: float = 50.0
) -> list[TempleOut]:
    rows = db.scalars(select(TempleORM)).all()
    nearby: list[tuple[float, TempleOut]] = []
    for row in rows:
        dist = haversine_km(latitude, longitude, row.latitude, row.longitude)
        if dist <= radius_km:
            nearby.append((dist, _to_out(row, straight_line_km=dist)))
    nearby.sort(key=lambda pair: pair[0])
    return [item for _, item in nearby]


# ---- Login-Free Anonymous Trips ----

def create_trip(db: Session, payload: TripCreateRequest) -> TripOut:
    # Validate every temple stop exists in DB and prevent duplicate stop orders
    seen_orders: set[int] = set()
    resolved_stops: list[tuple[int, int, int, str | None]] = []
    for stop in payload.stops:
        if stop.order in seen_orders:
            raise ValueError(f"Duplicate stop order {stop.order}.")
        seen_orders.add(stop.order)
        temple = get_temple_by_identifier(db, stop.templeId)
        if not temple:
            raise LookupError(f"Temple '{stop.templeId}' not found.")
        resolved_stops.append((temple.id, stop.order, stop.visitMinutes, stop.notes))

    trip = TripORM(
        id=str(uuid.uuid4()),
        client_id=payload.clientId.strip(),
        name=payload.name.strip(),
        travel_mode=payload.travelMode,
        departure_time=payload.departureTime,
        max_distance_km=payload.maxDistanceKm,
        available_hours=payload.availableHours,
        break_minutes=payload.includeBreakMinutes,
        total_road_distance_km=payload.totalRoadDistanceKm,
        total_travel_minutes=payload.totalTravelMinutes,
    )
    for temple_pk, order, visit_mins, notes in sorted(resolved_stops, key=lambda x: x[1]):
        trip.stops.append(
            TripStopORM(
                temple_id=temple_pk,
                stop_order=order,
                visit_minutes=visit_mins,
                notes=notes,
            )
        )

    db.add(trip)
    db.commit()
    db.refresh(trip)
    return _trip_to_out(trip)


def list_trips(db: Session, *, client_id: str | None = None) -> list[TripOut]:
    stmt = select(TripORM).order_by(TripORM.created_at.desc())
    if client_id:
        stmt = stmt.where(TripORM.client_id == client_id.strip())
    rows = db.scalars(stmt).all()
    return [_trip_to_out(r) for r in rows]


def get_trip(db: Session, trip_id: str) -> TripOut | None:
    trip = db.get(TripORM, trip_id.strip())
    return _trip_to_out(trip) if trip else None


def delete_trip(db: Session, trip_id: str) -> bool:
    trip = db.get(TripORM, trip_id.strip())
    if not trip:
        return False
    db.delete(trip)
    db.commit()
    return True
