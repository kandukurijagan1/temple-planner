"""OSRM (Open Source Routing Machine) service for road routing, steps & distance matrices.

Free, open-source, zero API key required.
Public demo server is strictly cached & rate-limited for low-volume personal use only;
configure `OSRM_BASE_URL` for a self-hosted OSRM instance in production.
"""

from __future__ import annotations

import asyncio
from collections import deque
from datetime import datetime, timezone
import hashlib
import json
import math
import time

import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.temple import RouteCacheORM
from app.schemas.temple import CoordinatePoint, TravelMode

USER_AGENT = "AITempleExplorer/0.6 (Chidambaram Pilgrimage Planner; non-commercial)"
COINCIDENT_THRESHOLD_METERS = 35.0
_demo_request_times: deque[float] = deque()
_throttle_lock = asyncio.Lock()


def _reset_throttle_for_tests() -> None:
    _demo_request_times.clear()


def _distance_meters(a: CoordinatePoint, b: CoordinatePoint) -> float:
    r = 6371000.0
    phi1, phi2 = math.radians(a.latitude), math.radians(b.latitude)
    dphi = math.radians(b.latitude - a.latitude)
    dlam = math.radians(b.longitude - a.longitude)
    h = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(h), math.sqrt(1 - h))


def _validate_coordinate(pt: CoordinatePoint, label: str) -> None:
    if not (-90 <= pt.latitude <= 90) or not (-180 <= pt.longitude <= 180):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid {label} coordinates ({pt.latitude}, {pt.longitude}).",
        )
    if abs(pt.latitude) < 1e-6 and abs(pt.longitude) < 1e-6:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid {label} coordinates (0, 0). Provide a real starting/destination location.",
        )


def _profile_for_mode(mode: TravelMode) -> str:
    return "foot" if mode == "WALK" else "driving"


def _make_cache_key(prefix: str, profile: str, coords: list[CoordinatePoint]) -> str:
    rounded = [(round(c.latitude, 5), round(c.longitude, 5)) for c in coords]
    raw = json.dumps({"prefix": prefix, "profile": profile, "coords": rounded}, sort_keys=True)
    return "osrm_" + hashlib.sha256(raw.encode("utf-8")).hexdigest()[:58]


def _read_cache(db: Session, key: str) -> dict | None:
    entry = db.get(RouteCacheORM, key)
    if not entry:
        return None
    if time.time() - entry.created_at_epoch > settings.route_cache_ttl_seconds:
        return None
    return dict(entry.payload)


def _write_cache(db: Session, key: str, payload: dict) -> None:
    existing = db.get(RouteCacheORM, key)
    if existing:
        existing.payload = payload
        existing.created_at_epoch = time.time()
    else:
        db.add(RouteCacheORM(cache_key=key, payload=payload, created_at_epoch=time.time()))
    db.commit()


def _require_osrm_url() -> str:
    url = settings.active_osrm_url
    if not url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Live data unavailable: OSRM routing is not configured. Set OSRM_BASE_URL for a "
                "self-hosted OSRM instance (recommended for production) or set "
                "OSRM_ALLOW_PUBLIC_DEMO=true in development for low-volume personal use."
            ),
        )
    return url


async def _respect_public_demo_limits() -> None:
    if not settings.using_public_osrm_demo:
        return
    async with _throttle_lock:
        now = time.monotonic()
        while _demo_request_times and now - _demo_request_times[0] > 3600.0:
            _demo_request_times.popleft()
        if len(_demo_request_times) >= settings.osrm_max_demo_requests_per_hour:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    "Hourly courtesy cap reached for the public OSRM demo server. "
                    "Self-host OSRM and set OSRM_BASE_URL for unlimited free routing."
                ),
            )
        if _demo_request_times and now - _demo_request_times[-1] < 1.1:
            await asyncio.sleep(1.1 - (now - _demo_request_times[-1]))
        _demo_request_times.append(time.monotonic())


def _format_step_instruction(step: dict) -> str:
    maneuver = step.get("maneuver") or {}
    m_type = maneuver.get("type", "").replace("_", " ").capitalize()
    modifier = (maneuver.get("modifier") or "").replace("_", " ")
    road = (step.get("name") or "").strip()
    parts = [m_type]
    if modifier:
        parts.append(modifier)
    if road:
        parts.append(f"onto {road}")
    return " ".join(p for p in parts if p).strip() or "Continue"


def filter_coincident_destinations(
    origin: CoordinatePoint, destinations: list[tuple[str, CoordinatePoint]]
) -> tuple[list[tuple[str, CoordinatePoint]], list[str]]:
    _validate_coordinate(origin, "origin")
    if not destinations:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one destination temple is required.",
        )
    for tid, pt in destinations:
        _validate_coordinate(pt, f"destination '{tid}'")

    if len(destinations) == 1 and _distance_meters(origin, destinations[0][1]) < COINCIDENT_THRESHOLD_METERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Origin coincides with destination '{destinations[0][0]}' (< 35 m apart). "
                "Select a different starting location."
            ),
        )

    skipped: list[str] = []
    active: list[tuple[str, CoordinatePoint]] = []
    for tid, pt in destinations:
        if len(active) == 0 and _distance_meters(origin, pt) < COINCIDENT_THRESHOLD_METERS:
            skipped.append(tid)
            continue
        active.append((tid, pt))

    if not active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="All selected destinations coincide with the starting location (< 35 m apart).",
        )
    return active, skipped


async def calculate_osrm_route(
    db: Session,
    origin: CoordinatePoint,
    destinations: list[tuple[str, CoordinatePoint]],
    travel_mode: TravelMode = "DRIVE",
) -> dict:
    """Calculate real OpenStreetMap road route, polyline, leg sums, and turn-by-turn steps."""
    active_destinations, skipped_coincident = filter_coincident_destinations(origin, destinations)
    base_url = _require_osrm_url()
    profile = _profile_for_mode(travel_mode)
    all_points = [origin] + [pt for _, pt in active_destinations]
    cache_key = _make_cache_key("route_v2", profile, all_points)

    cached = _read_cache(db, cache_key)
    if cached:
        cached["cached"] = True
        cached["cacheStatus"] = "HIT"
        cached["skippedCoincidentIds"] = skipped_coincident
        if isinstance(cached.get("diagnostics"), dict):
            cached["diagnostics"] = {
                **cached["diagnostics"],
                "cached": True,
                "cacheStatus": "HIT",
                "apiStatus": "CACHE_HIT",
            }
        return cached

    await _respect_public_demo_limits()

    coord_str = ";".join(f"{p.longitude:.6f},{p.latitude:.6f}" for p in all_points)
    url = f"{base_url}/route/v1/{profile}/{coord_str}"
    params = {
        "overview": "full",
        "geometries": "geojson",
        "steps": "true",
        "alternatives": "true" if len(active_destinations) == 1 else "false",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0, headers={"User-Agent": USER_AGENT}) as client:
            resp = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Live data unavailable: OSRM routing request timed out.",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live data unavailable: OSRM routing server unreachable ({exc}).",
        ) from exc

    if resp.status_code == 429:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="OSRM routing rate limit reached (HTTP 429). Retry shortly or self-host OSRM.",
        )
    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Live data unavailable: OSRM routing server returned HTTP {resp.status_code}.",
        )

    data = resp.json()
    routes = data.get("routes") or []
    if data.get("code") != "Ok" or not routes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No road route found between the selected coordinates by OSRM.",
        )

    primary = routes[0]
    coords_latlng = [
        [round(pt[1], 6), round(pt[0], 6)]
        for pt in primary.get("geometry", {}).get("coordinates", [])
    ]
    total_meters = round(float(primary.get("distance", 0.0)))
    total_seconds = round(float(primary.get("duration", 0.0)))

    legs_out = []
    steps_out = []
    legs_m_sum = 0.0
    legs_s_sum = 0.0
    for idx, leg in enumerate(primary.get("legs", [])):
        leg_m = float(leg.get("distance", 0.0))
        leg_s = float(leg.get("duration", 0.0))
        legs_m_sum += leg_m
        legs_s_sum += leg_s
        target_id = active_destinations[idx][0] if idx < len(active_destinations) else active_destinations[-1][0]
        from_label = "Origin" if idx == 0 else active_destinations[idx - 1][0]
        legs_out.append(
            {
                "fromLabel": from_label,
                "toTempleId": target_id,
                "distanceMeters": round(leg_m),
                "durationSeconds": round(leg_s),
                "distanceKm": round(leg_m / 1000.0, 2),
                # Honest rounding — never fabricate 1 min for a 0 s leg!
                "durationMinutes": round(leg_s / 60.0),
            }
        )
        for s in (leg.get("steps") or [])[:25]:
            steps_out.append(
                {
                    "legIndex": idx + 1,
                    "instruction": _format_step_instruction(s),
                    "distanceMeters": round(float(s.get("distance", 0.0))),
                    "durationSeconds": round(float(s.get("duration", 0.0))),
                }
            )

    alternatives = [
        {
            "description": f"OSRM alternative route {idx + 1}",
            "distanceKm": round(float(alt.get("distance", 0.0)) / 1000.0, 2),
            "durationMinutes": round(float(alt.get("duration", 0.0)) / 60.0),
        }
        for idx, alt in enumerate(routes[1:3])
    ]

    note = "Routing estimate based on OpenStreetMap road geometry (no live traffic feed; not a guaranteed travel time)."
    if settings.using_public_osrm_demo:
        note = (
            "Public OSRM demo server (cached, throttled for low-volume personal use — self-host OSRM for production). "
            + note
        )
    if travel_mode == "TWO_WHEELER":
        note += " Two-wheeler ETA approximated using driving road network."

    total_km = round(total_meters / 1000.0, 2)
    total_min = round(total_seconds / 60.0)
    legs_match = abs(legs_m_sum - total_meters) <= 50 and abs(legs_s_sum - total_seconds) <= 5
    fetched_at = datetime.now(timezone.utc).isoformat()

    result = {
        "provider": "osrm",
        "isPublicDemoServer": settings.using_public_osrm_demo,
        "profile": profile,
        "totalDistanceMeters": total_meters,
        "totalDurationSeconds": total_seconds,
        "totalDistanceKm": total_km,
        "totalDurationMinutes": total_min,
        "coordinates": coords_latlng,
        "legs": legs_out,
        "steps": steps_out[:40],
        "legValidation": {
            "legsSumDistanceKm": round(legs_m_sum / 1000.0, 2),
            "legsSumDurationMinutes": round(legs_s_sum / 60.0),
            "matchesTotals": legs_match,
        },
        "skippedCoincidentIds": skipped_coincident,
        "alternatives": alternatives,
        "trafficAware": False,
        "isEstimate": True,
        "cached": False,
        "cacheStatus": "MISS",
        "note": note,
        "attribution": "© OpenStreetMap contributors · OSRM",
        "fetchedAt": fetched_at,
        "diagnostics": {
            "apiProvider": "OSRM (OpenStreetMap)",
            "httpStatus": resp.status_code,
            "apiStatus": "OK",
            "origin": {"latitude": origin.latitude, "longitude": origin.longitude},
            "destination": {
                "latitude": active_destinations[-1][1].latitude,
                "longitude": active_destinations[-1][1].longitude,
            },
            "distanceKm": total_km,
            "durationMinutes": total_min,
            "cached": False,
            "cacheStatus": "MISS",
            "error": None,
            "fetchedAt": fetched_at,
        },
    }
    _write_cache(db, cache_key, result)
    return result


async def fetch_osrm_table_matrix(
    db: Session,
    points: list[CoordinatePoint],
    travel_mode: TravelMode = "DRIVE",
) -> tuple[list[list[float]], list[list[float]], bool]:
    """Fetch real road distance (km) and duration (min) matrices via OSRM `/table/v1`."""
    for idx, pt in enumerate(points):
        _validate_coordinate(pt, f"waypoint {idx}")

    base_url = _require_osrm_url()
    profile = _profile_for_mode(travel_mode)
    cache_key = _make_cache_key("table_v2", profile, points)

    cached = _read_cache(db, cache_key)
    if cached:
        return cached["distanceKm"], cached["durationMin"], True

    await _respect_public_demo_limits()

    coord_str = ";".join(f"{p.longitude:.6f},{p.latitude:.6f}" for p in points)
    url = f"{base_url}/table/v1/{profile}/{coord_str}"
    params = {"annotations": "distance,duration"}

    try:
        async with httpx.AsyncClient(timeout=20.0, headers={"User-Agent": USER_AGENT}) as client:
            resp = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Live data unavailable: OSRM distance matrix request timed out.",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live data unavailable: OSRM table server unreachable ({exc}).",
        ) from exc

    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Live data unavailable: OSRM table endpoint returned HTTP {resp.status_code}.",
        )

    data = resp.json()
    if data.get("code") != "Ok" or "distances" not in data or "durations" not in data:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="OSRM table response did not include road distance/duration matrices.",
        )

    dist_km = [
        [0.0 if v is None else round(float(v) / 1000.0, 3) for v in row]
        for row in data["distances"]
    ]
    dur_min = [
        [0.0 if v is None else round(float(v) / 60.0, 2) for v in row]
        for row in data["durations"]
    ]
    _write_cache(db, cache_key, {"distanceKm": dist_km, "durationMin": dur_min})
    return dist_km, dur_min, False
