# AI Temple Explorer — REST API Reference

Base URL: `http://localhost:8000` · OpenAPI UI: `http://localhost:8000/docs` · Auth: **None (login-free).**

- `GET /health` & `GET /api/v1/health` — DB status, temple/trip counts, free OSM provider readiness & Gemini status (never returns secrets).
- `GET /api/v1/temples`, `/temples/nearby`, `/temples/search`, `/temples/{id}`, `/temples/{id}/timings`
- `POST /api/v1/trips`, `GET /api/v1/trips?client_id=`, `GET /api/v1/trips/{id}`, `DELETE /api/v1/trips/{id}`
- `POST /api/v1/routes/calculate` & `POST /api/v1/routes/optimize` — Free **OSRM** routing & `/table/v1` matrix optimization (`steps`, `alternatives`, `legValidation`, `isEstimate: true`, `trafficAware: false`, 7-day DB cache, `© OpenStreetMap contributors · OSRM`).
- `GET /api/v1/places/nearby` & `GET /api/v1/places/search` — Free **OpenStreetMap Overpass API** Hindu temple discovery (`lat`, `lng`, `radius_meters`, `max_results`), deduplicated against curated DB records, 7-day DB cache.
- `GET /api/v1/geocode/reverse` & `GET /api/v1/geocode/search` — Free **OpenStreetMap Nominatim** geocoding (DB-cached 30 days, global `≤1 req/sec`, no autocomplete, `© OpenStreetMap contributors`).
- `GET /api/v1/ai/status`, `POST /api/v1/ai/chat`, `POST /api/v1/ai/recommendations` — Server-side **Google Gemini AI** (`gemini-3.5-flash-lite`), grounded in curated DB records.
