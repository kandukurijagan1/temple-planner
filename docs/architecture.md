# Architecture Overview — AI Temple Explorer

- **Login-free** design: Favourites, visited marks, and preferences live in browser `localStorage`; anonymous pilgrimage trips save to SQLite/PostgreSQL using a local UUID `client_id`.
- **Free OpenStreetMap Stack + Server-Side Gemini AI**:
  - Frontend renders **OpenStreetMap** tiles via **Leaflet + React Leaflet** with numbered temple markers, GPS pin, OSRM road polyline, dashed straight-line sequence guide, honest tile error banner, and mandatory `© OpenStreetMap contributors` attribution.
  - Backend proxies **OSRM** (`/route/v1` + `/table/v1`), **Overpass API** (Hindu temple discovery + deduplication + failover mirror), **Nominatim** (geocoding, `≤1 req/sec`, submit-only, zero autocomplete), and **Google Gemini API** (`gemini-3.5-flash-lite`).
  - Route optimization uses **OSRM `/table/v1` matrix + nearest-neighbor + 2-opt** and always reconciles total distance/duration against `/route/v1` leg sums (`legValidation`).
- **Security & Public-Service Hygiene**: `GEMINI_API_KEY` never leaves FastAPI; zero paid Google Maps Platform keys exist; `route_cache` caches OSRM (7 d), Overpass (7 d), and Nominatim (30 d) responses, alongside per-IP sliding-window rate limiting.
