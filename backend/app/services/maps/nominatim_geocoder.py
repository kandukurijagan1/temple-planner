"""OpenStreetMap Nominatim geocoding service (free, no API key, no billing).

Compliance guarantees:
- Called ONLY via FastAPI backend (never directly from the browser).
- Sends a descriptive application User-Agent header.
- Enforces a global maximum of 1 outgoing request per second across the entire app.
- Caches successful responses in the existing SQLAlchemy `route_cache` table.
- Never used for live keystroke autocomplete (explicit submit-only searches).
- Returns honest HTTP errors on 429, 403, timeout, unavailable, or empty responses.
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import hashlib
import json
import time

import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.temple import RouteCacheORM

OSM_ATTRIBUTION = "© OpenStreetMap contributors"
MIN_INTERVAL_SECONDS = 1.05  # Strict <= 1 req/sec with safety margin

_rate_lock = asyncio.Lock()
_last_outgoing_monotonic: float = 0.0


def _reset_rate_limiter_for_tests() -> None:
    global _last_outgoing_monotonic
    _last_outgoing_monotonic = 0.0


def _cache_key(kind: str, params: dict) -> str:
    raw = json.dumps({"provider": "nominatim", "kind": kind, **params}, sort_keys=True)
    return "geo_" + hashlib.sha256(raw.encode("utf-8")).hexdigest()[:60]


def _read_cache(db: Session, key: str) -> dict | None:
    entry = db.get(RouteCacheORM, key)
    if not entry:
        return None
    if time.time() - entry.created_at_epoch > settings.geocode_cache_ttl_seconds:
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


async def _enforce_global_rate_limit() -> None:
    """Enforce strictly <= 1 outgoing HTTP request per second across the entire backend."""
    global _last_outgoing_monotonic
    async with _rate_lock:
        now = time.monotonic()
        elapsed = now - _last_outgoing_monotonic
        if _last_outgoing_monotonic > 0.0 and elapsed < MIN_INTERVAL_SECONDS:
            await asyncio.sleep(MIN_INTERVAL_SECONDS - elapsed)
        _last_outgoing_monotonic = time.monotonic()


async def _nominatim_get(path: str, params: dict) -> tuple[int, dict | list]:
    await _enforce_global_rate_limit()
    url = f"{settings.nominatim_base_url}{path}"
    headers = {
        "User-Agent": settings.nominatim_user_agent,
        "Accept": "application/json",
        "Accept-Language": "en",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, params=params, headers=headers)
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Live data unavailable: OpenStreetMap Nominatim request timed out.",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live data unavailable: OpenStreetMap Nominatim is unreachable ({exc}).",
        ) from exc

    if resp.status_code == 429:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                "OpenStreetMap Nominatim rate limit reached (HTTP 429). "
                "Please wait a few seconds before trying again."
            ),
        )
    if resp.status_code == 403:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "OpenStreetMap Nominatim rejected the request (HTTP 403). "
                "Verify your descriptive NOMINATIM_USER_AGENT and usage policy compliance."
            ),
        )
    if resp.status_code >= 500:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Live data unavailable: OpenStreetMap Nominatim returned HTTP {resp.status_code}.",
        )
    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Live data unavailable: OpenStreetMap Nominatim returned HTTP {resp.status_code}.",
        )

    return resp.status_code, resp.json()


async def reverse_geocode(db: Session, latitude: float, longitude: float) -> dict:
    if abs(latitude) < 1e-6 and abs(longitude) < 1e-6:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Invalid coordinates (0, 0). Provide real latitude and longitude.",
        )

    # Round to 5 decimals (~1.1 m) for cache efficiency
    lat_r = round(latitude, 5)
    lng_r = round(longitude, 5)
    key = _cache_key("reverse", {"lat": lat_r, "lon": lng_r})

    cached = _read_cache(db, key)
    if cached:
        cached["cached"] = True
        cached["cacheStatus"] = "HIT"
        if isinstance(cached.get("diagnostics"), dict):
            cached["diagnostics"] = {
                **cached["diagnostics"],
                "cached": True,
                "cacheStatus": "HIT",
                "apiStatus": "CACHE_HIT",
            }
        return cached

    http_status, data = await _nominatim_get(
        "/reverse",
        {"lat": str(lat_r), "lon": str(lng_r), "format": "jsonv2", "addressdetails": "1"},
    )
    if not isinstance(data, dict) or data.get("error") or not data.get("display_name"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No address found for those coordinates on OpenStreetMap.",
        )

    fetched_at = datetime.now(timezone.utc).isoformat()
    result = {
        "formattedAddress": data["display_name"],
        "placeId": str(data.get("place_id", "")),
        "osmType": data.get("osm_type"),
        "osmId": data.get("osm_id"),
        "latitude": float(data.get("lat", lat_r)),
        "longitude": float(data.get("lon", lng_r)),
        "address": data.get("address") or {},
        "source": "openstreetmap_nominatim",
        "attribution": OSM_ATTRIBUTION,
        "cached": False,
        "cacheStatus": "MISS",
        "fetchedAt": fetched_at,
        "diagnostics": {
            "apiProvider": "OpenStreetMap Nominatim",
            "httpStatus": http_status,
            "apiStatus": "OK",
            "origin": {"latitude": lat_r, "longitude": lng_r},
            "destination": None,
            "cached": False,
            "cacheStatus": "MISS",
            "error": None,
            "fetchedAt": fetched_at,
        },
    }
    _write_cache(db, key, result)
    return result


async def search_address(db: Session, query: str, limit: int = 5) -> dict:
    cleaned = " ".join(query.strip().split())
    if len(cleaned) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Enter at least 3 characters to search an address (submit manually — no autocomplete).",
        )

    safe_limit = min(max(1, limit), 10)
    key = _cache_key("search", {"q": cleaned.lower(), "limit": safe_limit})

    cached = _read_cache(db, key)
    if cached:
        cached["cached"] = True
        cached["cacheStatus"] = "HIT"
        if isinstance(cached.get("diagnostics"), dict):
            cached["diagnostics"] = {
                **cached["diagnostics"],
                "cached": True,
                "cacheStatus": "HIT",
                "apiStatus": "CACHE_HIT",
            }
        return cached

    http_status, data = await _nominatim_get(
        "/search",
        {
            "q": cleaned,
            "format": "jsonv2",
            "limit": str(safe_limit),
            "countrycodes": "in",
            "addressdetails": "1",
        },
    )
    if not isinstance(data, list) or len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No matching address found on OpenStreetMap for '{cleaned}'.",
        )

    items = [
        {
            "formattedAddress": row.get("display_name", ""),
            "placeId": str(row.get("place_id", "")),
            "osmType": row.get("osm_type"),
            "osmId": row.get("osm_id"),
            "latitude": float(row["lat"]),
            "longitude": float(row["lon"]),
            "type": row.get("type"),
            "source": "openstreetmap_nominatim",
        }
        for row in data
        if row.get("lat") is not None and row.get("lon") is not None and row.get("display_name")
    ]
    if not items:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No valid address coordinates returned for '{cleaned}'.",
        )

    fetched_at = datetime.now(timezone.utc).isoformat()
    result = {
        "query": cleaned,
        "results": items,
        "source": "openstreetmap_nominatim",
        "attribution": OSM_ATTRIBUTION,
        "cached": False,
        "cacheStatus": "MISS",
        "fetchedAt": fetched_at,
        "diagnostics": {
            "apiProvider": "OpenStreetMap Nominatim",
            "httpStatus": http_status,
            "apiStatus": f"OK ({len(items)})",
            "origin": None,
            "destination": {
                "latitude": items[0]["latitude"],
                "longitude": items[0]["longitude"],
            },
            "cached": False,
            "cacheStatus": "MISS",
            "error": None,
            "fetchedAt": fetched_at,
        },
    }
    _write_cache(db, key, result)
    return result
