# Backend — Free OpenStreetMap Stack + Gemini AI (Login-Free FastAPI)

- **Database**: SQLAlchemy 2.0 + Alembic (`0001_initial_phase2_schema`) + `psycopg 3`. Uses PostgreSQL when `DATABASE_URL` is set, or local SQLite dev DB (`backend/temple_explorer_phase2.db`) otherwise. Zero authentication/user tables.
- **Free OpenStreetMap Services** (`app/services/maps/`):
  - `osrm.py` — OSRM `/route/v1` (with `steps=true`, alternatives, leg validation) and `/table/v1` matrices, cached 7 days in `route_cache`, configurable `OSRM_BASE_URL` (public demo server throttled to `≥1.1 s`, `40 req/hr`).
  - `overpass.py` — Overpass API discovery (`amenity=place_of_worship`, `religion=hindu`), conservative classification, deduplication by OSM element ID + proximity + normalized name tokens against curated DB records, 7-day DB cache, configurable `OVERPASS_BASE_URL` + `OVERPASS_FALLBACK_URLS`, non-JSON error protection.
  - `nominatim_geocoder.py` — Reverse & submit-only address search via `nominatim.openstreetmap.org` (no API key, `User-Agent`, global `≤1 req/sec`, 30-day DB cache, honest `429`/`403`/`504`/`503` errors).
- **Route Optimizer** (`app/services/routes/optimizer.py`):
  - Open-path nearest-neighbor + 2-opt over real OSRM `/table/v1` road distance matrices, reconciled against `/route/v1` legs, explicit `durationBreakdown` formula, coincident destination handling.
- **Google Gemini AI** (`app/services/google/gemini_ai.py`):
  - Grounded chat & structured recommendations via `gemini-3.5-flash-lite` (`GEMINI_API_KEY`, backend-only).
- **Fallback Safety**: Missing `GEMINI_API_KEY`, disabled OSRM in production without `OSRM_BASE_URL`, or unavailable external services return honest HTTP `429`/`502`/`503`/`504` errors — never fabricated data.
