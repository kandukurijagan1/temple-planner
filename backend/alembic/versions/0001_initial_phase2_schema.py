"""Initial Phase 2 login-free schema (9 domain tables + route_cache).

Revision ID: 0001_initial_phase2_schema
Revises:
Create Date: 2026-12-21
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_phase2_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "temples",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("external_id", sa.String(length=120), nullable=False),
        sa.Column("slug", sa.String(length=140), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("alternative_names", sa.JSON(), nullable=False),
        sa.Column("deity", sa.Text(), nullable=False),
        sa.Column("deity_tradition", sa.String(length=32), nullable=False),
        sa.Column("consort", sa.Text(), nullable=True),
        sa.Column("temple_type", sa.Text(), nullable=False),
        sa.Column("district", sa.String(length=100), nullable=False),
        sa.Column("state", sa.String(length=100), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("official_website", sa.Text(), nullable=True),
        sa.Column("entry_info", sa.Text(), nullable=False),
        sa.Column("suggested_visit_minutes", sa.Integer(), nullable=False),
        sa.Column("verification_status", sa.String(length=40), nullable=False),
        sa.Column("coordinate_precision_note", sa.Text(), nullable=False),
        sa.Column("last_verified_at", sa.Date(), nullable=True),
        sa.Column("tags", sa.JSON(), nullable=False),
        sa.Column("featured", sa.Boolean(), nullable=False),
        sa.Column("popular_rank", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_temples_lat_range"),
        sa.CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_temples_lng_range"),
        sa.CheckConstraint(
            "deity_tradition IN ('shiva','vishnu','shakti','ganesha','murugan')",
            name="ck_temples_tradition",
        ),
        sa.CheckConstraint(
            "verification_status IN ('official_verified','cross_checked_reference','needs_local_confirmation')",
            name="ck_temples_verification",
        ),
        sa.CheckConstraint("suggested_visit_minutes > 0", name="ck_temples_visit_positive"),
        sa.CheckConstraint("popular_rank > 0", name="ck_temples_rank_positive"),
        sa.UniqueConstraint("external_id", name="uq_temples_external_id"),
        sa.UniqueConstraint("slug", name="uq_temples_slug"),
    )
    op.create_index("ix_temples_external_id", "temples", ["external_id"])
    op.create_index("ix_temples_slug", "temples", ["slug"])
    op.create_index("ix_temples_deity_tradition", "temples", ["deity_tradition"])
    op.create_index("ix_temples_district", "temples", ["district"])
    op.create_index("ix_temples_latitude", "temples", ["latitude"])
    op.create_index("ix_temples_longitude", "temples", ["longitude"])
    op.create_index("ix_temples_featured", "temples", ["featured"])
    op.create_index("ix_temples_popular_rank", "temples", ["popular_rank"])

    op.create_table(
        "temple_translations",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="cascade"), nullable=False),
        sa.Column("language_code", sa.String(length=8), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("short_description", sa.Text(), nullable=False),
        sa.Column("history", sa.Text(), nullable=False),
        sa.Column("mythology", sa.Text(), nullable=False),
        sa.Column("architecture", sa.Text(), nullable=False),
        sa.Column("significance", sa.Text(), nullable=False),
        sa.Column("address", sa.Text(), nullable=False),
        sa.Column("timing_note", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("language_code IN ('en','ta','te')", name="ck_translation_lang"),
        sa.UniqueConstraint("temple_id", "language_code", name="uq_temple_lang"),
    )
    op.create_index("ix_temple_translations_temple_id", "temple_translations", ["temple_id"])

    op.create_table(
        "temple_timings",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="cascade"), nullable=False),
        sa.Column("session", sa.String(length=16), nullable=False),
        sa.Column("opens_time", sa.String(length=16), nullable=False),
        sa.Column("closes_time", sa.String(length=16), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("verified", sa.Boolean(), nullable=False),
        sa.Column("source_name", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("session IN ('morning','evening','special')", name="ck_timing_session"),
    )
    op.create_index("ix_temple_timings_temple_id", "temple_timings", ["temple_id"])

    op.create_table(
        "temple_images",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="cascade"), nullable=False),
        sa.Column("src", sa.Text(), nullable=False),
        sa.Column("alt", sa.Text(), nullable=False),
        sa.Column("is_representative_art", sa.Boolean(), nullable=False),
        sa.Column("credit", sa.Text(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_temple_images_temple_id", "temple_images", ["temple_id"])

    op.create_table(
        "temple_facilities",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="cascade"), nullable=False),
        sa.Column("facility_code", sa.String(length=48), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("temple_id", "facility_code", name="uq_temple_facility"),
    )
    op.create_index("ix_temple_facilities_temple_id", "temple_facilities", ["temple_id"])

    op.create_table(
        "temple_events",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="cascade"), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("tamil_month_or_period", sa.Text(), nullable=False),
        sa.Column("significance", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_temple_events_temple_id", "temple_events", ["temple_id"])

    op.create_table(
        "temple_sources",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="cascade"), nullable=False),
        sa.Column("label", sa.Text(), nullable=False),
        sa.Column("url", sa.Text(), nullable=False),
        sa.Column("checked_at", sa.Date(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("temple_id", "url", name="uq_temple_source_url"),
    )
    op.create_index("ix_temple_sources_temple_id", "temple_sources", ["temple_id"])

    op.create_table(
        "trips",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column("client_id", sa.String(length=120), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("travel_mode", sa.String(length=24), nullable=False),
        sa.Column("departure_time", sa.String(length=16), nullable=True),
        sa.Column("max_distance_km", sa.Integer(), nullable=False),
        sa.Column("available_hours", sa.Float(), nullable=False),
        sa.Column("break_minutes", sa.Integer(), nullable=False),
        sa.Column("total_road_distance_km", sa.Float(), nullable=True),
        sa.Column("total_travel_minutes", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("travel_mode IN ('DRIVE','TWO_WHEELER','WALK')", name="ck_trip_mode"),
        sa.CheckConstraint("max_distance_km >= 5 AND max_distance_km <= 500", name="ck_trip_max_dist"),
        sa.CheckConstraint("available_hours > 0 AND available_hours <= 48", name="ck_trip_hours"),
        sa.CheckConstraint("break_minutes >= 0 AND break_minutes <= 360", name="ck_trip_breaks"),
    )
    op.create_index("ix_trips_client_id", "trips", ["client_id"])

    op.create_table(
        "trip_stops",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("trip_id", sa.String(length=64), sa.ForeignKey("trips.id", ondelete="cascade"), nullable=False),
        sa.Column("temple_id", sa.Integer(), sa.ForeignKey("temples.id", ondelete="restrict"), nullable=False),
        sa.Column("stop_order", sa.Integer(), nullable=False),
        sa.Column("visit_minutes", sa.Integer(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("trip_id", "stop_order", name="uq_trip_stop_order"),
        sa.CheckConstraint("stop_order > 0", name="ck_trip_stop_order_positive"),
        sa.CheckConstraint("visit_minutes > 0", name="ck_trip_stop_visit_positive"),
    )
    op.create_index("ix_trip_stops_trip_id", "trip_stops", ["trip_id"])
    op.create_index("ix_trip_stops_temple_id", "trip_stops", ["temple_id"])

    op.create_table(
        "route_cache",
        sa.Column("cache_key", sa.String(length=128), primary_key=True),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("created_at_epoch", sa.Float(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("route_cache")
    op.drop_index("ix_trip_stops_temple_id", table_name="trip_stops")
    op.drop_index("ix_trip_stops_trip_id", table_name="trip_stops")
    op.drop_table("trip_stops")
    op.drop_index("ix_trips_client_id", table_name="trips")
    op.drop_table("trips")
    op.drop_index("ix_temple_sources_temple_id", table_name="temple_sources")
    op.drop_table("temple_sources")
    op.drop_index("ix_temple_events_temple_id", table_name="temple_events")
    op.drop_table("temple_events")
    op.drop_index("ix_temple_facilities_temple_id", table_name="temple_facilities")
    op.drop_table("temple_facilities")
    op.drop_index("ix_temple_images_temple_id", table_name="temple_images")
    op.drop_table("temple_images")
    op.drop_index("ix_temple_timings_temple_id", table_name="temple_timings")
    op.drop_table("temple_timings")
    op.drop_index("ix_temple_translations_temple_id", table_name="temple_translations")
    op.drop_table("temple_translations")
    op.drop_index("ix_temples_popular_rank", table_name="temples")
    op.drop_index("ix_temples_featured", table_name="temples")
    op.drop_index("ix_temples_longitude", table_name="temples")
    op.drop_index("ix_temples_latitude", table_name="temples")
    op.drop_index("ix_temples_district", table_name="temples")
    op.drop_index("ix_temples_deity_tradition", table_name="temples")
    op.drop_index("ix_temples_slug", table_name="temples")
    op.drop_index("ix_temples_external_id", table_name="temples")
    op.drop_table("temples")
