# Privacy & API Security Policy — AI Temple Explorer

- **Login-Free**: No accounts, passwords, or personal profile tables are stored.
- **Explicit GPS**: Device location is read only when clicking **Detect GPS** and is not automatically persisted in `localStorage`.
- **Zero Paid Mapping Keys**: Interactive maps, road routing, temple discovery, and geocoding rely on free OpenStreetMap services (Leaflet, OSRM, Overpass API, Nominatim) with no billing account or mapping API key required.
- **Key Isolation**: Only **`GEMINI_API_KEY`** is used for the AI Temple Guide, stored strictly in the gitignored backend `.env` file and never embedded in frontend code or browser bundles.
- **Public Service Respect**: Requests to Nominatim (`≤1 req/sec`, submit-only), OSRM public demo (`≥1.1 s`, `40 req/hr` cap in dev), and Overpass are throttled and cached locally; self-hosting is documented for production traffic.
