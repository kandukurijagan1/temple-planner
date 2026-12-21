# AI Temple Explorer — Free OpenStreetMap Stack + Gemini AI (Login-Free)

Initial Region: **Chidambaram & ~50 km radius, Tamil Nadu, India**  
Focus: **Responsive Website + FastAPI Backend** *(Android/Capacitor paused until website is complete)*

## Stack

| Module | Technology | Cost / Key |
|---|---|---|
| Frontend Website | React 18 + TypeScript + Vite + Tailwind CSS + TanStack Query + Zustand + i18next (EN/TA/TE) | Free |
| Interactive Map | **OpenStreetMap + Leaflet + React Leaflet** (`© OpenStreetMap contributors`) | Free · No API key |
| Road Routing & Optimization | **OSRM** (`/route/v1` with steps + `/table/v1` matrix, cached 7 days) + Python nearest-neighbor + 2-opt optimizer | Free · No API key |
| Temple Discovery | **OpenStreetMap Overpass API** (`amenity=place_of_worship`, `religion=hindu`, deduplicated against curated DB, cached 7 days) | Free · No API key |
| Geocoding | **OpenStreetMap Nominatim** (backend-only, `≤1 req/sec`, 30-day DB cache, submit-only — no autocomplete) | Free · No API key |
| AI Temple Guide | **Google Gemini API** (`gemini-3.5-flash-lite`, backend-only via `GEMINI_API_KEY`, grounded in curated DB records) | `GEMINI_API_KEY` (backend `.env` only) |
| Database | SQLAlchemy 2.0 + Alembic migrations (`postgresql+psycopg` ready; local SQLite dev DB by default; **login-free**, zero auth tables) | Free |

## Public Service Policy & Self-Hosting (Production)

Public OpenStreetMap, Nominatim, Overpass, and OSRM demo servers are **not** unlimited production infrastructure:

- **OSM Tiles**: Respect `tile.openstreetmap.org` usage policy (no bulk scraping/offline caching). For high traffic, use a self-hosted tile server or dedicated tile provider.
- **OSRM**: In development, `OSRM_ALLOW_PUBLIC_DEMO=true` enables `router.project-osrm.org` with a `≥1.1 s` throttle, `40 req/hr` cap, and 7-day DB cache (`route_cache`). In production, **self-host OSRM** with Tamil Nadu / Southern India Geofabrik PBF data and set `OSRM_BASE_URL=http://your-osrm:5000`:
  ```bash
  # Example (Docker) — Southern India extract from Geofabrik
  docker run -t -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-extract -p /opt/car.lua /data/southern-zone-latest.osm.pbf
  docker run -t -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-partition /data/southern-zone-latest.osrm
  docker run -t -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-customize /data/southern-zone-latest.osrm
  docker run -t -i -p 5000:5000 -v "${PWD}:/data" ghcr.io/project-osrm/osrm-backend osrm-routed --algorithm mld /data/southern-zone-latest.osrm
  ```
- **Overpass API**: Defaults to `overpass-api.de` with automatic failover to `OVERPASS_FALLBACK_URLS` (`overpass.openstreetmap.fr`) when public workers return `502`/`504`. For heavy production traffic, run a self-hosted Overpass container and point `OVERPASS_BASE_URL` to it (clearing `OVERPASS_FALLBACK_URLS`).
- **Nominatim**: Strictly `≤1 req/sec` globally, descriptive `User-Agent`, submit-only (no autocomplete), 30-day DB cache.
- **No live traffic feed**: OSRM durations are routing estimates based on OpenStreetMap road geometry, not guaranteed travel times.

## Security Hygiene

- **`GEMINI_API_KEY`** stays strictly in the gitignored root `.env` file loaded only by FastAPI. It is **never** exposed in frontend bundles or API responses.
- **Zero paid Google Maps Platform keys** (`GOOGLE_MAPS_SERVER_KEY` / `VITE_GOOGLE_MAPS_BROWSER_KEY`) are required or used anywhere in the application.

## Windows PowerShell Commands

```powershell
# Backend (FastAPI + SQLite dev DB)
cd "c:\Users\ADMIN\Pictures\temple explore\backend"
python -m alembic upgrade head
python -m uvicorn app.main:app --port 8000 --host 127.0.0.1

# Frontend Website
cd "c:\Users\ADMIN\Pictures\temple explore\frontend"
npm run dev -- --port 5173 --strictPort

# Automated Tests & Production Build
cd "c:\Users\ADMIN\Pictures\temple explore\backend"; python -m pytest -v
cd "c:\Users\ADMIN\Pictures\temple explore\frontend"; npm run lint; npx tsc --noEmit; npm test; npm run build
```
