# Database Setup — PostgreSQL & Local SQLite Dev

## Windows PostgreSQL Installation & Database Creation

1. **Install PostgreSQL (free, open-source)**:
   ```powershell
   winget install PostgreSQL.PostgreSQL.17
   ```
   Remember the password you set for the `postgres` superuser during installation.

2. **Add PostgreSQL `bin` to PATH (if needed) and create the database**:
   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "CREATE DATABASE ai_temple_explorer;"
   ```

3. **Configure `.env` at repository root**:
   ```env
   DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/ai_temple_explorer
   ```

4. **Run Alembic migrations & seed the 9 verified temples**:
   ```powershell
   cd backend
   python -m alembic upgrade head
   python -c "from app.database.session import SessionLocal; from app.database.seed import seed_temples; db = SessionLocal(); print('Seeded:', seed_temples(db)); db.close()"
   ```

*(Alternatively, execute `database/migrations/001_initial_schema.sql` directly in `psql` or pgAdmin.)*

## Local SQLite Dev Mode (Zero Setup)
When `DATABASE_URL` is omitted from `.env`, FastAPI automatically uses `backend/temple_explorer_phase2.db` and seeds all 9 verified temples on startup.

## Files
- `migrations/001_initial_schema.sql` — Clean login-free PostgreSQL DDL (9 domain tables + `route_cache`).
- `seeds/chidambaram_temples.json` — Canonical verified 9-temple dataset (EN/TA/TE, coordinates, sources).
