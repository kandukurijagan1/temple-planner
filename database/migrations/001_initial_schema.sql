-- ============================================================================
-- AI Temple Explorer — Phase 2 Login-Free PostgreSQL Schema (Migration 001)
-- Zero authentication tables. Zero paid APIs. Zero user PII.
-- Tables:
--   temples, temple_translations, temple_timings, temple_images,
--   temple_facilities, temple_events, temple_sources, trips, trip_stops,
--   route_cache (Google Routes API road-route & matrix cache)
-- ============================================================================

-- 1. Core Temples Catalog
create table if not exists temples (
  id bigint generated always as identity primary key,
  external_id text not null unique,
  slug text not null unique,
  name text not null,
  alternative_names jsonb not null default '[]'::jsonb,
  deity text not null,
  deity_tradition text not null check (deity_tradition in ('shiva', 'vishnu', 'shakti', 'ganesha', 'murugan')),
  consort text,
  temple_type text not null,
  district text not null,
  state text not null default 'Tamil Nadu',
  country text not null default 'India',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  official_website text,
  entry_info text not null default '',
  suggested_visit_minutes integer not null default 60 check (suggested_visit_minutes > 0),
  verification_status text not null check (
    verification_status in ('official_verified', 'cross_checked_reference', 'needs_local_confirmation')
  ),
  coordinate_precision_note text not null default '',
  last_verified_at date,
  tags jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  popular_rank integer not null default 100 check (popular_rank > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists temples_tradition_district_idx
  on temples (deity_tradition, district);
create index if not exists temples_lat_lng_idx
  on temples (latitude, longitude);
create index if not exists temples_featured_rank_idx
  on temples (featured, popular_rank);

-- 2. Temple Translations (en, ta, te)
create table if not exists temple_translations (
  id bigint generated always as identity primary key,
  temple_id bigint not null references temples(id) on delete cascade,
  language_code text not null check (language_code in ('en', 'ta', 'te')),
  name text not null,
  short_description text not null default '',
  history text not null default '',
  mythology text not null default '',
  architecture text not null default '',
  significance text not null default '',
  address text not null default '',
  timing_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (temple_id, language_code)
);

create index if not exists temple_translations_temple_id_idx
  on temple_translations (temple_id);

-- 3. Temple Timings (reference schedules with explicit verification flag)
create table if not exists temple_timings (
  id bigint generated always as identity primary key,
  temple_id bigint not null references temples(id) on delete cascade,
  session text not null check (session in ('morning', 'evening', 'special')),
  opens_time text not null,
  closes_time text not null,
  note text,
  verified boolean not null default false,
  source_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists temple_timings_temple_id_idx
  on temple_timings (temple_id);

-- 4. Temple Images
create table if not exists temple_images (
  id bigint generated always as identity primary key,
  temple_id bigint not null references temples(id) on delete cascade,
  src text not null,
  alt text not null,
  is_representative_art boolean not null default false,
  credit text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists temple_images_temple_id_idx
  on temple_images (temple_id);

-- 5. Temple Facilities
create table if not exists temple_facilities (
  id bigint generated always as identity primary key,
  temple_id bigint not null references temples(id) on delete cascade,
  facility_code text not null check (
    facility_code in (
      'parking',
      'drinking_water',
      'restrooms',
      'footwear_stand',
      'prasad_counter',
      'wheelchair_partial',
      'accommodation_nearby'
    )
  ),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (temple_id, facility_code)
);

create index if not exists temple_facilities_temple_id_idx
  on temple_facilities (temple_id);

-- 6. Temple Events & Festivals
create table if not exists temple_events (
  id bigint generated always as identity primary key,
  temple_id bigint not null references temples(id) on delete cascade,
  name text not null,
  tamil_month_or_period text not null default '',
  significance text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists temple_events_temple_id_idx
  on temple_events (temple_id);

-- 7. Temple Verification Sources (normalized)
create table if not exists temple_sources (
  id bigint generated always as identity primary key,
  temple_id bigint not null references temples(id) on delete cascade,
  label text not null,
  url text not null,
  checked_at date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (temple_id, url)
);

create index if not exists temple_sources_temple_id_idx
  on temple_sources (temple_id);

-- 8. Anonymous Login-Free Trips (UUID primary key prevents sequential enumeration)
create table if not exists trips (
  id text primary key,
  client_id text not null,
  name text not null check (char_length(name) between 2 and 120),
  travel_mode text not null default 'DRIVE' check (travel_mode in ('DRIVE', 'TWO_WHEELER', 'WALK')),
  departure_time text,
  max_distance_km integer not null default 50 check (max_distance_km between 5 and 500),
  available_hours double precision not null default 6.0 check (available_hours > 0 and available_hours <= 48),
  break_minutes integer not null default 45 check (break_minutes >= 0 and break_minutes <= 360),
  total_road_distance_km double precision,
  total_travel_minutes integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trips_client_id_idx on trips (client_id);

-- 9. Trip Stops
create table if not exists trip_stops (
  id bigint generated always as identity primary key,
  trip_id text not null references trips(id) on delete cascade,
  temple_id bigint not null references temples(id) on delete restrict,
  stop_order integer not null check (stop_order > 0),
  visit_minutes integer not null default 60 check (visit_minutes > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (trip_id, stop_order)
);

create index if not exists trip_stops_trip_id_idx on trip_stops (trip_id);
create index if not exists trip_stops_temple_id_idx on trip_stops (temple_id);

-- 10. Route & Matrix Cache (saves Google Routes API quota & credit)
create table if not exists route_cache (
  cache_key text primary key,
  payload jsonb not null,
  created_at_epoch double precision not null
);
