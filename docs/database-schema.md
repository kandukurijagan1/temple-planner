# AI Temple Explorer — Database Schema Documentation

All tables are **login-free** (no authentication, user, or password tables).

## Entity Relationship Diagram

```mermaid
erDiagram
  temples ||--o{ temple_translations : has
  temples ||--o{ temple_timings : has
  temples ||--o{ temple_images : has
  temples ||--o{ temple_facilities : has
  temples ||--o{ temple_events : has
  temples ||--o{ temple_sources : cites
  temples ||--o{ trip_stops : included_in
  trips ||--o{ trip_stops : contains
```

## Tables

1. **`temples`**: Core verified catalog (`id`, `external_id`, `slug`, `name`, `alternative_names`, `deity`, `deity_tradition`, `consort`, `temple_type`, `district`, `state`, `country`, `latitude`, `longitude`, `official_website`, `entry_info`, `suggested_visit_minutes`, `verification_status`, `coordinate_precision_note`, `last_verified_at`, `tags`, `featured`, `popular_rank`, `created_at`, `updated_at`). Check constraints validate coordinates (`-90..90`, `-180..180`), traditions, and verification statuses.
2. **`temple_translations`**: Multilingual content (`en`, `ta`, `te`), unique `(temple_id, language_code)`.
3. **`temple_timings`**: Daily reference schedules (`morning`, `evening`, `special`), explicit `verified` flag and `source_name`.
4. **`temple_images`**: Ordered local artwork/photo references (`is_representative_art`, `credit`, `sort_order`).
5. **`temple_facilities`**: Available facilities, unique `(temple_id, facility_code)`.
6. **`temple_events`**: Major poojas and annual festivals.
7. **`temple_sources`**: Normalized source citations (`label`, `url`, `checked_at`), unique `(temple_id, url)`.
8. **`trips`**: Login-free saved pilgrimage trips keyed by UUID `id` + anonymous local `client_id`.
9. **`trip_stops`**: Ordered stops referencing `trips.id` (`ON DELETE CASCADE`) and `temples.id` (`ON DELETE RESTRICT`).
10. **`route_cache`**: Persistent Google Routes API road-route & distance-matrix cache to protect quotas and credit.

## Migrations
- Alembic revision: `backend/alembic/versions/0001_initial_phase2_schema.py`
- Raw PostgreSQL SQL: `database/migrations/001_initial_schema.sql`
