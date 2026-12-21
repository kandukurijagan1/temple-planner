# Live HTTPS Backend Deployment (for Android APK & Web)

To let the Android APK call a live ("realtime") backend over HTTPS from any network (Wi-Fi or mobile data) without keeping your PC running, deploy the FastAPI service from this GitHub repository.

## Option 1 — Render (Docker Blueprint, HTTPS Included)

1. Push this repository to GitHub (`https://github.com/kandukurijagan1/temple-planner`).
2. Sign in to [Render](https://render.com) → **New** → **Blueprint** → select `kandukurijagan1/temple-planner`.
3. Render reads [render.yaml](../render.yaml) and builds [Dockerfile](../Dockerfile).
4. Set secret environment variables in the Render dashboard (never commit them):
   - `GEMINI_API_KEY` — your Google AI Studio Gemini key (backend-only).
   - `DATABASE_URL` — optional managed PostgreSQL URL (`postgres://...` / `postgresql://...` from Supabase, Neon, or Render Postgres). Without it, SQLite resets on container restarts.
   - `NOMINATIM_USER_AGENT` — replace `replace-with-your-email@example.com` with your contact email (required by OpenStreetMap Nominatim policy).
   - `OSRM_BASE_URL` — defaults to `https://router.project-osrm.org` in `render.yaml` for low-volume personal use; replace with your self-hosted OSRM instance before heavy traffic.
5. Wait for `/health` to return `200 OK` (Render gives you an HTTPS URL like `https://ai-temple-explorer-api.onrender.com`).

## Connect the Android APK to the Live HTTPS Backend

### Without rebuilding (Debug APK already installed)
Open the app → **Profile** → **Backend Server Connection** → enter:
```
https://<your-deployed-backend>/api/v1
```
Tap **Save & Test**.

### Baked into a Release APK
Create `frontend/.env.production.local`:
```env
VITE_ANDROID_API_BASE_URL=https://<your-deployed-backend>/api/v1
```
Then build & sync:
```powershell
Set-Location "c:\Users\ADMIN\Pictures\temple explore\frontend"
npm run build; npx cap sync android
```
(Release builds enforce HTTPS-only via `src/main/res/xml/network_security_config.xml` and never contain `GEMINI_API_KEY`.)

## Notes
- Free-tier cloud hosts may sleep after inactivity (first request can take ~30–60 s to wake).
- For persistent saved trips across container restarts, connect a PostgreSQL `DATABASE_URL` (Supabase/Neon free tier).
