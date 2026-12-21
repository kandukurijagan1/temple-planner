"""Hybrid Free-Maps + Google Gemini configuration (Phase 4).

Paid Google Maps Platform APIs removed.
- Mapping: OpenStreetMap + Leaflet
- Routing: OSRM (configurable `OSRM_BASE_URL` for self-hosting)
- Discovery: OpenStreetMap Overpass API (configurable `OVERPASS_BASE_URL`)
- Geocoding: OpenStreetMap Nominatim (existing, backend-only, <= 1 req/s, cached)
- AI Guide: Google Gemini API (KEPT backend-only via `GEMINI_API_KEY`)
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[3]
load_dotenv(ROOT_DIR / ".env")


def _is_set(value: str) -> bool:
    return bool(value and not value.startswith("YOUR_"))


@dataclass(frozen=True)
class Settings:
    app_name: str = "AI Temple Explorer API (Free OSM + Gemini Edition)"
    api_v1_prefix: str = "/api/v1"
    environment: str = os.getenv("ENVIRONMENT", "development").strip().lower()

    database_url: str = (
        os.getenv("DATABASE_URL", "").strip()
        or f"sqlite:///{(ROOT_DIR / 'backend' / 'temple_explorer_phase2.db').as_posix()}"
    )

    frontend_url: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
    cors_origins_raw: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,https://localhost,capacitor://localhost",
    )

    # Free OSRM road routing (set OSRM_BASE_URL for self-hosted production instance)
    osrm_base_url: str = os.getenv("OSRM_BASE_URL", "").strip().rstrip("/")
    osrm_allow_public_demo: bool = (
        os.getenv("OSRM_ALLOW_PUBLIC_DEMO", "true").strip().lower() in ("1", "true", "yes")
    )
    osrm_public_demo_url: str = "https://router.project-osrm.org"
    osrm_max_demo_requests_per_hour: int = int(os.getenv("OSRM_MAX_DEMO_REQUESTS_PER_HOUR", "40"))
    route_cache_ttl_seconds: int = int(os.getenv("ROUTE_CACHE_TTL_SECONDS", str(7 * 24 * 3600)))

    # Free OpenStreetMap Overpass API (configurable for self-hosted instances)
    overpass_base_url: str = (
        os.getenv("OVERPASS_BASE_URL", "https://overpass-api.de/api/interpreter").strip()
        or "https://overpass-api.de/api/interpreter"
    )
    overpass_fallback_urls_raw: str = os.getenv(
        "OVERPASS_FALLBACK_URLS",
        "https://overpass.openstreetmap.fr/api/interpreter",
    ).strip()
    overpass_cache_ttl_seconds: int = int(
        os.getenv("OVERPASS_CACHE_TTL_SECONDS", str(7 * 24 * 3600))
    )

    @property
    def overpass_endpoints(self) -> list[str]:
        urls = [self.overpass_base_url]
        # Only fall back to secondary public mirrors when using the default public instance
        # or when the operator explicitly lists fallback URLs.
        if (
            self.overpass_base_url == "https://overpass-api.de/api/interpreter"
            or "OVERPASS_FALLBACK_URLS" in os.environ
        ):
            for u in self.overpass_fallback_urls_raw.split(","):
                cleaned = u.strip()
                if cleaned and cleaned not in urls:
                    urls.append(cleaned)
        return urls

    # Free OpenStreetMap Nominatim geocoding (existing, strictly <= 1 req/s, cached)
    nominatim_base_url: str = (
        os.getenv("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org").strip().rstrip("/")
        or "https://nominatim.openstreetmap.org"
    )
    nominatim_user_agent: str = os.getenv(
        "NOMINATIM_USER_AGENT",
        "AITempleExplorer/0.6 (Chidambaram Pilgrimage Planner; contact: local-dev@aitempleexplorer.local)",
    ).strip()
    geocode_cache_ttl_seconds: int = int(
        os.getenv("GEOCODE_CACHE_TTL_SECONDS", str(30 * 24 * 3600))
    )

    # Google Gemini AI (KEPT backend-only!)
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()

    rate_limit_per_minute: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "30"))

    @property
    def cors_origins(self) -> list[str]:
        origins = [item.strip() for item in self.cors_origins_raw.split(",") if item.strip()]
        if self.frontend_url and self.frontend_url not in origins:
            origins.append(self.frontend_url)
        return origins

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")

    @property
    def active_osrm_url(self) -> str | None:
        if self.osrm_base_url:
            return self.osrm_base_url
        if self.environment != "production" and self.osrm_allow_public_demo:
            return self.osrm_public_demo_url
        return None

    @property
    def using_public_osrm_demo(self) -> bool:
        return self.active_osrm_url == self.osrm_public_demo_url

    @property
    def osrm_configured(self) -> bool:
        return self.active_osrm_url is not None

    @property
    def gemini_configured(self) -> bool:
        return _is_set(self.gemini_api_key)


settings = Settings()
