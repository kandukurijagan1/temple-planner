"""Comprehensive pytest suite for Free-Maps (OSM/Leaflet/OSRM/Overpass/Nominatim) + Gemini AI Temple Explorer."""

from __future__ import annotations

from dataclasses import replace
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.seed import seed_temples
from app.database.session import Base, SessionLocal
from app.main import app
from app.models.temple import RouteCacheORM, TempleORM, TempleSourceORM
from app.services.maps.overpass import _classify_osm_temple, _normalize_and_dedupe_osm
from app.services.routes.optimizer import solve_open_tsp_nearest_neighbor_2opt

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _delete_cache_keys_containing(needles: list[str]) -> None:
    """Remove only synthetic test entries from route_cache so repeated runs are deterministic."""
    with SessionLocal() as sess:
        rows = sess.query(RouteCacheORM).all()
        for row in rows:
            blob = str(row.payload)
            if any(n in blob for n in needles):
                sess.delete(row)
        sess.commit()


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_alembic_upgrade_and_downgrade_migrations_work():
    with tempfile.TemporaryDirectory() as tmpdir:
        db_file = Path(tmpdir) / "mig_sub.db"
        db_url = f"sqlite:///{db_file.as_posix()}"
        env = {**os.environ, "DATABASE_URL": db_url}
        up = subprocess.run(
            [sys.executable, "-m", "alembic", "upgrade", "head"],
            cwd=str(BACKEND_DIR),
            env=env,
            capture_output=True,
            text=True,
        )
        assert up.returncode == 0, f"alembic upgrade failed: {up.stderr}\n{up.stdout}"

        eng = create_engine(db_url)
        tables = set(inspect(eng).get_table_names())
        expected = {
            "temples",
            "temple_translations",
            "temple_timings",
            "temple_images",
            "temple_facilities",
            "temple_events",
            "temple_sources",
            "trips",
            "trip_stops",
            "route_cache",
        }
        assert expected.issubset(tables)
        assert "users" not in tables

        with Session(eng) as sess:
            assert seed_temples(sess) == 9
            assert sess.query(TempleSourceORM).count() >= 9
            assert seed_temples(sess) == 0
        eng.dispose()

        down = subprocess.run(
            [sys.executable, "-m", "alembic", "downgrade", "base"],
            cwd=str(BACKEND_DIR),
            env=env,
            capture_output=True,
            text=True,
        )
        assert down.returncode == 0


def test_temple_coordinate_check_constraints():
    eng = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(eng)
    with Session(eng) as sess:
        bad = TempleORM(
            external_id="bad-temple",
            slug="bad-temple",
            name="Invalid Coord",
            deity="Shiva",
            deity_tradition="shiva",
            temple_type="Test",
            district="Cuddalore",
            latitude=125.0,
            longitude=79.5,
            verification_status="needs_local_confirmation",
        )
        sess.add(bad)
        with pytest.raises(IntegrityError):
            sess.commit()
    eng.dispose()


def test_health_reports_free_osm_stack_and_gemini_without_exposing_secrets(client: TestClient):
    for path in ("/health", "/api/v1/health"):
        resp = client.get(path)
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "ok"
        assert body["authRequired"] is False
        assert body["templeCount"] == 9
        integ = body["integrations"]
        assert integ["mappingProvider"] == "openstreetmap_leaflet"
        assert integ["routingProvider"] == "osrm"
        assert integ["discoveryProvider"] == "osm_overpass_api"
        assert integ["geocodingProvider"] == "openstreetmap_nominatim"
        assert integ["geocodingFree"] is True
        assert integ["aiProvider"] == "google_gemini"
        if settings.gemini_api_key:
            assert settings.gemini_api_key not in resp.text


def test_temple_endpoints_and_trip_crud(client: TestClient):
    d = client.get("/api/v1/temples?page=1&limit=4&sort=name").json()
    assert d["total"] == 9
    assert len(d["items"]) == 4

    assert len(client.get("/api/v1/temples?tradition=vishnu").json()["items"]) == 1
    assert len(client.get("/api/v1/temples/nearby?lat=11.4&lng=79.6939&radius_km=5").json()) >= 2
    assert any(
        t["id"] == "vaitheeswaran-koil"
        for t in client.get("/api/v1/temples/search?q=வைத்தீஸ்வரன்").json()
    )
    assert len(client.get("/api/v1/temples/chidambaram-nataraja/timings").json()) >= 2
    assert client.get("/api/v1/temples/missing").status_code == 404

    created = client.post(
        "/api/v1/trips",
        json={
            "clientId": "phase4-osm-test-client",
            "name": "Chidambaram OSM Trail",
            "stops": [{"templeId": "chidambaram-nataraja", "order": 1, "visitMinutes": 90}],
        },
    )
    assert created.status_code == 201
    tid = created.json()["id"]
    assert client.get(f"/api/v1/trips/{tid}").status_code == 200
    assert client.delete(f"/api/v1/trips/{tid}").json() == {"deleted": True, "id": tid}


def test_gemini_ai_status_and_tsp_optimizer(client: TestClient):
    st = client.get("/api/v1/ai/status")
    assert st.status_code == 200
    assert st.json()["provider"] == "google_gemini"
    matrix = [
        [0.0, 10.0, 100.0, 5.0],
        [10.0, 0.0, 6.0, 50.0],
        [100.0, 6.0, 0.0, 40.0],
        [5.0, 50.0, 40.0, 0.0],
    ]
    order = solve_open_tsp_nearest_neighbor_2opt(matrix, start_idx=0)
    assert order[0] == 0 and set(order) == {0, 1, 2, 3}


def test_invalid_coordinates_and_coincident_destinations_rejected(client: TestClient):
    # (0, 0) null island rejected
    r_zero = client.post(
        "/api/v1/routes/calculate",
        json={
            "origin": {"latitude": 0.0, "longitude": 0.0},
            "destinations": [{"templeId": "vaitheeswaran-koil", "latitude": 11.195, "longitude": 79.7142}],
        },
    )
    assert r_zero.status_code == 422

    # Out-of-range coordinates rejected
    r_bad = client.post(
        "/api/v1/routes/calculate",
        json={
            "origin": {"latitude": 120.0, "longitude": 79.6939},
            "destinations": [{"templeId": "vaitheeswaran-koil", "latitude": 11.195, "longitude": 79.7142}],
        },
    )
    assert r_bad.status_code == 422

    # Sole destination coincident with origin rejected (never returns bogus 0 km / 1 min leg)
    r_same = client.post(
        "/api/v1/routes/calculate",
        json={
            "origin": {"latitude": 11.4, "longitude": 79.6939},
            "destinations": [{"templeId": "chidambaram-nataraja", "latitude": 11.4, "longitude": 79.6939}],
        },
    )
    assert r_same.status_code == 400


def test_osrm_route_calculate_multistop_matrix_optimize_and_cache(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    import app.services.maps.osrm as osrm_mod

    _delete_cache_keys_containing(["11.39111", "11.39222"])
    osrm_mod._reset_throttle_for_tests()
    monkeypatch.setattr(
        osrm_mod,
        "settings",
        replace(osrm_mod.settings, osrm_base_url="http://mock-osrm.local", osrm_allow_public_demo=False),
    )

    calls: list[str] = []

    class FakeOsrmClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def get(self, url, params=None):
            calls.append(url)
            if "/table/v1/" in url:
                # 4 pts: origin(0), srimushnam(1), thillai-kali(2), vaitheeswaran(3)
                # Optimal open path: 0 -> 2 (2km) -> 3 (24km) -> 1 (50km) or 0 -> 2 -> 1 -> 3
                return httpx.Response(
                    200,
                    json={
                        "code": "Ok",
                        "distances": [
                            [0, 35000, 2000, 27000],
                            [35000, 0, 34000, 48000],
                            [2000, 34000, 0, 26000],
                            [27000, 48000, 26000, 0],
                        ],
                        "durations": [
                            [0, 3000, 300, 2200],
                            [3000, 0, 2900, 3900],
                            [300, 2900, 0, 2100],
                            [2200, 3900, 2100, 0],
                        ],
                    },
                )
            # /route/v1/
            n_coords = url.split("/")[-1].count(";") + 1
            n_legs = max(1, n_coords - 1)
            legs = [
                {
                    "distance": 12000.0 + i * 1000.0,
                    "duration": 900.0 + i * 60.0,
                    "steps": [
                        {
                            "maneuver": {"type": "depart", "modifier": "left"},
                            "name": "East Car Street",
                            "distance": 500.0,
                            "duration": 60.0,
                        }
                    ],
                }
                for i in range(n_legs)
            ]
            total_d = sum(l["distance"] for l in legs)
            total_t = sum(l["duration"] for l in legs)
            return httpx.Response(
                200,
                json={
                    "code": "Ok",
                    "routes": [
                        {
                            "distance": total_d,
                            "duration": total_t,
                            "geometry": {
                                "type": "LineString",
                                "coordinates": [[79.69, 11.40], [79.71, 11.20]],
                            },
                            "legs": legs,
                        },
                        {
                            "distance": total_d + 2500.0,
                            "duration": total_t + 180.0,
                            "geometry": {"type": "LineString", "coordinates": [[79.69, 11.40], [79.71, 11.20]]},
                            "legs": [],
                        },
                    ],
                },
            )

    monkeypatch.setattr(osrm_mod.httpx, "AsyncClient", FakeOsrmClient)

    # 1) Single-stop route MISS (unique mock coordinate to avoid colliding with live cache)
    payload_single = {
        "origin": {"latitude": 11.39111, "longitude": 79.68111},
        "destinations": [{"templeId": "vaitheeswaran-koil", "latitude": 11.19501, "longitude": 79.71421}],
        "travelMode": "DRIVE",
    }
    r1 = client.post("/api/v1/routes/calculate", json=payload_single)
    assert r1.status_code == 200
    b1 = r1.json()
    assert b1["provider"] == "osrm"
    assert b1["trafficAware"] is False
    assert b1["isEstimate"] is True
    assert b1["cacheStatus"] == "MISS"
    assert b1["legValidation"]["matchesTotals"] is True
    assert len(b1["steps"]) >= 1
    assert len(b1["alternatives"]) == 1
    calls_after_r1 = len(calls)

    # 2) Same route HIT (no outgoing OSRM call)
    r2 = client.post("/api/v1/routes/calculate", json=payload_single)
    assert r2.status_code == 200
    assert r2.json()["cacheStatus"] == "HIT"
    assert len(calls) == calls_after_r1

    # 3) Multi-stop route optimization using OSRM table matrix + nearest-neighbor/2-opt
    opt = client.post(
        "/api/v1/routes/optimize",
        json={
            "origin": {"latitude": 11.39222, "longitude": 79.68222},
            "templeIds": ["srimushnam-bhuvaraha", "thillai-kali-amman", "vaitheeswaran-koil"],
            "travelMode": "DRIVE",
            "departureTime": "06:30",
            "availableMinutes": 360,
            "breakMinutes": 30,
        },
    )
    assert opt.status_code == 200
    ob = opt.json()
    assert ob["algorithm"] == "osrm_table_nearest_neighbor_2opt"
    assert ob["orderedTempleIds"][0] == "thillai-kali-amman"
    assert len(ob["legs"]) == 3
    assert ob["legValidation"]["matchesTotals"] is True
    assert ob["durationBreakdown"]["routingDrivingMinutes"] == ob["totalTravelMinutes"]
    assert ob["durationBreakdown"]["breakMinutes"] == 30
    assert (
        ob["totalTripMinutes"]
        == ob["totalTravelMinutes"] + ob["totalVisitMinutes"] + 30
    )
    assert len(ob["steps"]) >= 1
    _delete_cache_keys_containing(["11.39111", "11.39222"])


@pytest.mark.parametrize(
    "exc_or_status,expected_http",
    [
        (429, 429),
        ("timeout", 504),
        ("network", 503),
    ],
)
def test_osrm_unavailable_returns_honest_error(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, exc_or_status, expected_http
):
    import app.services.maps.osrm as osrm_mod

    _delete_cache_keys_containing(["11.39111", "11.39222"])
    osrm_mod._reset_throttle_for_tests()
    monkeypatch.setattr(
        osrm_mod,
        "settings",
        replace(osrm_mod.settings, osrm_base_url="http://mock-osrm.local", osrm_allow_public_demo=False),
    )

    class FailingOsrmClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def get(self, url, params=None):
            if exc_or_status == "timeout":
                raise httpx.TimeoutException("Timed out")
            if exc_or_status == "network":
                raise httpx.ConnectError("Connection refused")
            return httpx.Response(exc_or_status, text="limit")

    monkeypatch.setattr(osrm_mod.httpx, "AsyncClient", FailingOsrmClient)
    probe_lat = 11.31 + (expected_http % 7) * 0.00123
    resp = client.post(
        "/api/v1/routes/calculate",
        json={
            "origin": {"latitude": probe_lat, "longitude": 79.62345},
            "destinations": [{"templeId": "srimushnam-bhuvaraha", "latitude": 11.4019, "longitude": 79.4053}],
        },
    )
    assert resp.status_code == expected_http


def test_overpass_classification_and_deduplication_unit():
    ok_hindu, cls_hindu = _classify_osm_temple(
        {"amenity": "place_of_worship", "religion": "hindu", "denomination": "shaivism"},
        "Test Shiva Koil",
    )
    assert ok_hindu is True and "shaivism" in cls_hindu

    ok_other, cls_other = _classify_osm_temple(
        {"amenity": "place_of_worship", "religion": "christian"},
        "St Mary Church",
    )
    assert ok_other is False and "non_hindu" in cls_other

    ok_ambig, _ = _classify_osm_temple(
        {"amenity": "place_of_worship"},
        "Community Prayer Hall",
    )
    assert ok_ambig is False

    curated = [
        SimpleNamespace(
            id="chidambaram-nataraja",
            slug="chidambaram-nataraja-temple",
            name="Chidambaram Nataraja Temple",
            alternativeNames=["Thillai Nataraja Temple"],
            latitude=11.4,
            longitude=79.6939,
        )
    ]
    elements = [
        {
            "type": "way",
            "id": 1001,
            "center": {"lat": 11.3994, "lon": 79.6936},
            "tags": {
                "amenity": "place_of_worship",
                "religion": "hindu",
                "name": "Thillai Nataraja Temple",
            },
        },
        {
            "type": "way",
            "id": 1001,  # duplicate OSM element ID
            "center": {"lat": 11.3994, "lon": 79.6936},
            "tags": {
                "amenity": "place_of_worship",
                "religion": "hindu",
                "name": "Thillai Nataraja Temple",
            },
        },
        {
            "type": "node",
            "id": 2002,
            "lat": 11.19,
            "lon": 79.55,
            "tags": {
                "amenity": "place_of_worship",
                "religion": "christian",
                "name": "Town Church",
            },
        },
        {
            "type": "node",
            "id": 3003,
            "lat": 11.29,
            "lon": 79.72,
            "tags": {
                "amenity": "place_of_worship",
                "religion": "hindu",
                "name": "Kollidam Mariamman Koil",
            },
        },
    ]
    result = _normalize_and_dedupe_osm(elements, curated, max_results=10)
    assert len(result) == 2
    assert result[0]["recordType"] == "matches_curated_record"
    assert result[0]["matchesCuratedId"] == "chidambaram-nataraja"
    assert result[1]["recordType"] == "osm_overpass_discovery"
    assert result[1]["placeId"] == "node/3003"


def test_overpass_nearby_search_cache_and_timeout(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    import app.services.maps.overpass as ovp_mod

    _delete_cache_keys_containing(["MockTest Vinayagar Temple", "MockTestOvpQuery"])
    calls: list[str] = []

    class FakeOverpassClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, data=None, headers=None):
            calls.append((data or {}).get("data", ""))
            return httpx.Response(
                200,
                json={
                    "elements": [
                        {
                            "type": "node",
                            "id": 999001,
                            "lat": 11.351,
                            "lon": 79.681,
                            "tags": {
                                "amenity": "place_of_worship",
                                "religion": "hindu",
                                "name": "MockTest Vinayagar Temple",
                                "opening_hours": "06:00-11:00",
                            },
                        }
                    ]
                },
            )

    monkeypatch.setattr(ovp_mod.httpx, "AsyncClient", FakeOverpassClient)

    r1 = client.get("/api/v1/places/nearby?lat=11.3511&lng=79.6811&radius_meters=5000")
    assert r1.status_code == 200
    assert r1.json()["provider"] == "osm_overpass_api"
    assert r1.json()["cacheStatus"] == "MISS"
    assert len(r1.json()["places"]) == 1
    assert len(calls) == 1

    r2 = client.get("/api/v1/places/nearby?lat=11.3511&lng=79.6811&radius_meters=5000")
    assert r2.status_code == 200
    assert r2.json()["cacheStatus"] == "HIT"
    assert len(calls) == 1

    rs = client.get("/api/v1/places/search?q=MockTestOvpQuery&lat=11.3511&lng=79.6811&radius_meters=5000")
    assert rs.status_code == 200
    assert rs.json()["cacheStatus"] == "MISS"
    assert len(calls) == 2

    class TimeoutOverpassClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, data=None, headers=None):
            raise httpx.TimeoutException("overpass timeout")

    monkeypatch.setattr(ovp_mod.httpx, "AsyncClient", TimeoutOverpassClient)
    rt = client.get("/api/v1/places/search?q=TimeoutProbeUniqueXYZ&lat=11.21&lng=79.61&radius_meters=5000")
    assert rt.status_code == 504
    _delete_cache_keys_containing(["MockTest Vinayagar Temple", "MockTestOvpQuery"])


def test_overpass_non_json_and_502_mirror_failover(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    import app.services.maps.overpass as ovp_mod

    _delete_cache_keys_containing(["FailoverMirrorTemple"])
    monkeypatch.setattr(
        ovp_mod,
        "settings",
        replace(
            ovp_mod.settings,
            overpass_base_url="http://primary.overpass.local/api/interpreter",
            overpass_fallback_urls_raw="http://backup.overpass.local/api/interpreter",
        ),
    )
    monkeypatch.setenv("OVERPASS_FALLBACK_URLS", "http://backup.overpass.local/api/interpreter")
    seen: list[str] = []

    class MirrorClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, data=None, headers=None):
            seen.append(url)
            if "primary" in url:
                return httpx.Response(200, text="<html>OSM3S error</html>", headers={"content-type": "text/html"})
            return httpx.Response(
                200,
                json={
                    "elements": [
                        {
                            "type": "node",
                            "id": 777111,
                            "lat": 11.31,
                            "lon": 79.65,
                            "tags": {"amenity": "place_of_worship", "religion": "hindu", "name": "FailoverMirrorTemple"},
                        }
                    ]
                },
            )

    monkeypatch.setattr(ovp_mod.httpx, "AsyncClient", MirrorClient)
    resp = client.get("/api/v1/places/search?q=FailoverMirrorTest&lat=11.31&lng=79.65&radius_meters=5000")
    assert resp.status_code == 200
    assert resp.json()["places"][0]["name"] == "FailoverMirrorTemple"
    assert len(seen) == 2 and "primary" in seen[0] and "backup" in seen[1]
    _delete_cache_keys_containing(["FailoverMirrorTemple"])


def test_nominatim_reverse_search_cache_user_agent_and_rate_limit(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
):
    import asyncio
    import time
    import app.services.maps.nominatim_geocoder as nom

    _delete_cache_keys_containing(["11.40222", "Chidambaram Phase4 Regression", "Chidambaram+Phase4+Regression"])
    nom._reset_rate_limiter_for_tests()
    calls: list[tuple[str, str, float]] = []

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def get(self, url, params=None, headers=None):
            ua = (headers or {}).get("User-Agent", "")
            calls.append((url, ua, time.monotonic()))
            if url.endswith("/reverse"):
                return httpx.Response(
                    200,
                    json={
                        "place_id": 1001,
                        "osm_type": "way",
                        "osm_id": 2002,
                        "lat": "11.40222",
                        "lon": "79.69555",
                        "display_name": "East Car Street, Chidambaram, Tamil Nadu, India",
                        "address": {"town": "Chidambaram", "state": "Tamil Nadu"},
                    },
                )
            return httpx.Response(
                200,
                json=[
                    {
                        "place_id": 3003,
                        "osm_type": "node",
                        "osm_id": 4004,
                        "lat": "11.3982",
                        "lon": "79.6961",
                        "type": "station",
                        "display_name": "Chidambaram Railway Station, Tamil Nadu, India",
                    }
                ],
            )

    monkeypatch.setattr(nom.httpx, "AsyncClient", FakeAsyncClient)

    rev1 = client.get("/api/v1/geocode/reverse?lat=11.40222&lng=79.69555")
    assert rev1.status_code == 200
    assert rev1.json()["cacheStatus"] == "MISS"
    assert rev1.json()["attribution"] == "© OpenStreetMap contributors"
    assert "AITempleExplorer" in calls[0][1]

    rev2 = client.get("/api/v1/geocode/reverse?lat=11.40222&lng=79.69555")
    assert rev2.status_code == 200
    assert rev2.json()["cacheStatus"] == "HIT"
    assert len(calls) == 1

    fwd1 = client.get("/api/v1/geocode/search?q=Chidambaram+Phase4+Regression")
    assert fwd1.status_code == 200
    assert fwd1.json()["cacheStatus"] == "MISS"
    assert len(calls) == 2
    assert (calls[1][2] - calls[0][2]) >= 1.0

    fwd2 = client.get("/api/v1/geocode/search?q=Chidambaram+Phase4+Regression")
    assert fwd2.status_code == 200
    assert fwd2.json()["cacheStatus"] == "HIT"
    assert len(calls) == 2

    assert client.get("/api/v1/geocode/search?q=ch").status_code == 422
    assert asyncio.iscoroutinefunction(nom._enforce_global_rate_limit)
    _delete_cache_keys_containing(["11.40222", "Chidambaram Phase4 Regression", "Chidambaram+Phase4+Regression"])


@pytest.mark.parametrize(
    "exc_or_status,expected_http",
    [
        (429, 429),
        (403, 403),
        ("timeout", 504),
        ("network", 503),
    ],
)
def test_nominatim_handles_429_403_timeout_and_unavailable_honestly(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, exc_or_status, expected_http
):
    import app.services.maps.nominatim_geocoder as nom

    _delete_cache_keys_containing(["11.40222", "Chidambaram Phase4 Regression", "Chidambaram+Phase4+Regression"])
    nom._reset_rate_limiter_for_tests()

    class FailingAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def get(self, url, params=None, headers=None):
            if exc_or_status == "timeout":
                raise httpx.TimeoutException("Timed out")
            if exc_or_status == "network":
                raise httpx.ConnectError("Connection refused")
            return httpx.Response(exc_or_status, text="blocked")

    monkeypatch.setattr(nom.httpx, "AsyncClient", FailingAsyncClient)
    resp = client.get(f"/api/v1/geocode/search?q=Phase4NomFail+{exc_or_status}")
    assert resp.status_code == expected_http
    assert "display_name" not in resp.text
