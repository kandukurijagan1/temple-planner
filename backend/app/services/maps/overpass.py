"""OpenStreetMap Overpass API service for free Hindu temple discovery.

Queries strictly `amenity=place_of_worship` + `religion=hindu`, classifies tags
conservatively (never assuming every place of worship is a temple), deduplicates
by OSM element ID, spatial distance, and normalized name against curated DB temples,
and caches responses in SQLite/PostgreSQL to respect public Overpass capacity.
"""

from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import math
import re
import time

import httpx
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.temple import RouteCacheORM
from app.repositories import temple_repo

USER_AGENT = "AITempleExplorer/0.6 (Chidambaram Pilgrimage Planner; non-commercial)"
OSM_ATTRIBUTION = "© OpenStreetMap contributors (Overpass API)"

STOP_WORDS = {"temple", "kovil", "koil", "swamy", "swami", "sri", "shri", "lord", "amman", "thillai", "arulmigu"}
TEMPLE_KEYWORDS = {"temple", "kovil", "koil", "devalaya", "mandir", "sannidhi", "amman", "swamy", "swami", "eshwarar", "perumal", "murugan", "vinayagar", "pillaiyar"}


def _tokens(text: str) -> set[str]:
    words = re.findall(r"[a-z]{3,}", text.lower())
    return {w for w in words if w not in STOP_WORDS}


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _cache_key(kind: str, params: dict) -> str:
    raw = json.dumps({"provider": "overpass", "kind": kind, **params}, sort_keys=True)
    return "ovp_" + hashlib.sha256(raw.encode("utf-8")).hexdigest()[:60]


def _read_cache(db: Session, key: str) -> dict | None:
    entry = db.get(RouteCacheORM, key)
    if not entry:
        return None
    if time.time() - entry.created_at_epoch > settings.overpass_cache_ttl_seconds:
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


def _classify_osm_temple(tags: dict, name: str) -> tuple[bool, str]:
    """Conservative check: never assume every religious place is a Hindu temple."""
    amenity = (tags.get("amenity") or "").lower()
    religion = (tags.get("religion") or "").lower()
    denomination = (tags.get("denomination") or "").lower()
    lower_name = name.lower()

    if amenity != "place_of_worship":
        return False, "not_place_of_worship"
    if religion and religion != "hindu":
        return False, f"non_hindu:{religion}"
    if religion == "hindu":
        label = f"hindu_temple ({denomination})" if denomination else "hindu_temple"
        return True, label
    # If religion tag missing, require explicit temple keyword in name
    if any(kw in lower_name for kw in TEMPLE_KEYWORDS):
        return True, "inferred_temple_needs_verification"
    return False, "ambiguous_place_of_worship"


def _match_curated(place: dict, curated_temples: list) -> tuple[str | None, str | None, str | None]:
    lat = place.get("latitude")
    lng = place.get("longitude")
    if lat is None or lng is None:
        return None, None, None

    p_tokens = _tokens(place.get("name", ""))
    for temple in curated_temples:
        dist_km = _haversine_km(lat, lng, temple.latitude, temple.longitude)
        t_tokens = _tokens(" ".join([temple.name] + temple.alternativeNames))
        if dist_km <= 0.4 or (dist_km <= 1.5 and bool(p_tokens & t_tokens)):
            return temple.id, temple.name, temple.slug
    return None, None, None


def _normalize_and_dedupe_osm(elements: list[dict], curated_temples: list, max_results: int) -> list[dict]:
    seen_osm_ids: set[str] = set()
    out: list[dict] = []

    for el in elements:
        el_type = el.get("type", "node")
        el_id = el.get("id")
        if not el_id:
            continue
        osm_uid = f"{el_type}/{el_id}"
        if osm_uid in seen_osm_ids:
            continue

        tags = el.get("tags") or {}
        name = (tags.get("name") or tags.get("name:en") or tags.get("name:ta") or "").strip()
        if not name:
            continue

        is_temple, classification = _classify_osm_temple(tags, name)
        if not is_temple:
            continue

        lat = el.get("lat") if el.get("lat") is not None else (el.get("center") or {}).get("lat")
        lng = el.get("lon") if el.get("lon") is not None else (el.get("center") or {}).get("lon")
        if lat is None or lng is None:
            continue

        seen_osm_ids.add(osm_uid)

        addr_parts = [
            tags.get("addr:street"),
            tags.get("addr:city") or tags.get("addr:town") or tags.get("addr:village"),
            tags.get("addr:district"),
            tags.get("addr:state"),
            tags.get("addr:postcode"),
        ]
        address = ", ".join(p for p in addr_parts if p)

        place = {
            "placeId": osm_uid,
            "osmType": el_type,
            "osmId": el_id,
            "name": name,
            "nameTa": tags.get("name:ta"),
            "nameTe": tags.get("name:te"),
            "religion": tags.get("religion") or "untagged",
            "denomination": tags.get("denomination"),
            "deity": tags.get("deity"),
            "classification": classification,
            "address": address,
            "latitude": float(lat),
            "longitude": float(lng),
            "mapsUri": f"https://www.openstreetmap.org/{el_type}/{el_id}",
            "source": "osm_overpass_api",
            "attribution": OSM_ATTRIBUTION,
            "openingHoursRaw": tags.get("opening_hours"),
        }
        mid, mname, mslug = _match_curated(place, curated_temples)
        place["matchesCuratedId"] = mid
        place["matchesCuratedName"] = mname
        place["matchesCuratedSlug"] = mslug
        place["recordType"] = "matches_curated_record" if mid else "osm_overpass_discovery"
        out.append(place)

        if len(out) >= max_results:
            break

    return out


async def _run_overpass_query(ql: str) -> tuple[int, list[dict]]:
    headers = {
        "User-Agent": USER_AGENT,
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "Accept": "application/json",
    }
    last_error: HTTPException | None = None

    for endpoint in settings.overpass_endpoints:
        try:
            async with httpx.AsyncClient(timeout=22.0) as client:
                resp = await client.post(
                    endpoint,
                    data={"data": ql},
                    headers=headers,
                )
        except httpx.TimeoutException as exc:
            last_error = HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Live data unavailable: OpenStreetMap Overpass API request timed out.",
            )
            last_error.__cause__ = exc
            continue
        except httpx.RequestError as exc:
            last_error = HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Live data unavailable: OpenStreetMap Overpass API unreachable ({exc}).",
            )
            last_error.__cause__ = exc
            continue

        if resp.status_code == 429:
            last_error = HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Overpass API rate limit reached (HTTP 429). Please retry shortly or self-host Overpass.",
            )
            continue
        if resp.status_code in (502, 503, 504):
            last_error = HTTPException(
                status_code=(
                    status.HTTP_504_GATEWAY_TIMEOUT
                    if resp.status_code == 504
                    else status.HTTP_502_BAD_GATEWAY
                ),
                detail=f"Live data unavailable: Overpass API returned HTTP {resp.status_code} (public server busy or at capacity).",
            )
            continue
        if resp.status_code != 200:
            last_error = HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Live data unavailable: Overpass API returned HTTP {resp.status_code}.",
            )
            continue

        try:
            data = resp.json()
        except ValueError as exc:
            last_error = HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Live data unavailable: Overpass API returned a non-JSON error payload.",
            )
            last_error.__cause__ = exc
            continue

        if not isinstance(data, dict) or "elements" not in data:
            last_error = HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Live data unavailable: Overpass API response missing 'elements'.",
            )
            continue

        return resp.status_code, data.get("elements") or []

    raise last_error or HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Live data unavailable: no Overpass API endpoint responded.",
    )


async def discover_nearby_temples(
    db: Session,
    latitude: float,
    longitude: float,
    radius_meters: int = 25000,
    max_results: int = 18,
) -> dict:
    if abs(latitude) < 1e-6 and abs(longitude) < 1e-6:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Invalid coordinates (0, 0). Provide a valid center coordinate.",
        )

    safe_radius = min(max(radius_meters, 500), 50000)
    safe_limit = min(max(1, max_results), 30)
    lat_r, lng_r = round(latitude, 4), round(longitude, 4)
    key = _cache_key("nearby", {"lat": lat_r, "lng": lng_r, "r": safe_radius, "lim": safe_limit})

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

    ql = (
        f"[out:json][timeout:18];"
        f"("
        f'node["amenity"="place_of_worship"]["religion"="hindu"]["name"](around:{safe_radius},{lat_r},{lng_r});'
        f'way["amenity"="place_of_worship"]["religion"="hindu"]["name"](around:{safe_radius},{lat_r},{lng_r});'
        f");"
        f"out center {safe_limit * 2};"
    )

    http_status, elements = await _run_overpass_query(ql)
    curated, _ = temple_repo.list_temples(db, limit=100)
    places = _normalize_and_dedupe_osm(elements, curated, safe_limit)
    fetched_at = datetime.now(timezone.utc).isoformat()

    result = {
        "provider": "osm_overpass_api",
        "attribution": OSM_ATTRIBUTION,
        "places": places,
        "total": len(places),
        "cached": False,
        "cacheStatus": "MISS",
        "fetchedAt": fetched_at,
        "diagnostics": {
            "apiProvider": "OpenStreetMap Overpass API",
            "httpStatus": http_status,
            "apiStatus": f"OK ({len(places)})",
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


async def search_temples_by_name(
    db: Session,
    query: str,
    latitude: float = 11.4000,
    longitude: float = 79.6939,
    radius_meters: int = 50000,
    max_results: int = 15,
) -> dict:
    cleaned = query.strip()
    if len(cleaned) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Enter at least 2 characters to search OpenStreetMap temples.",
        )

    # Escape regex metacharacters for safe Overpass QL pattern
    escaped = re.escape(cleaned).replace('"', '\\"')
    safe_radius = min(max(radius_meters, 1000), 100000)
    safe_limit = min(max(1, max_results), 25)
    lat_r, lng_r = round(latitude, 4), round(longitude, 4)

    key = _cache_key(
        "search",
        {"q": cleaned.lower(), "lat": lat_r, "lng": lng_r, "r": safe_radius, "lim": safe_limit},
    )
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

    ql = (
        f"[out:json][timeout:18];"
        f"("
        f'node["amenity"="place_of_worship"]["religion"="hindu"]["name"~"{escaped}",i](around:{safe_radius},{lat_r},{lng_r});'
        f'way["amenity"="place_of_worship"]["religion"="hindu"]["name"~"{escaped}",i](around:{safe_radius},{lat_r},{lng_r});'
        f");"
        f"out center {safe_limit * 2};"
    )

    http_status, elements = await _run_overpass_query(ql)
    curated, _ = temple_repo.list_temples(db, limit=100)
    places = _normalize_and_dedupe_osm(elements, curated, safe_limit)
    fetched_at = datetime.now(timezone.utc).isoformat()

    result = {
        "provider": "osm_overpass_api",
        "attribution": OSM_ATTRIBUTION,
        "query": cleaned,
        "places": places,
        "total": len(places),
        "cached": False,
        "cacheStatus": "MISS",
        "fetchedAt": fetched_at,
        "diagnostics": {
            "apiProvider": "OpenStreetMap Overpass API",
            "httpStatus": http_status,
            "apiStatus": f"OK ({len(places)})",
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
