"""SQLAlchemy 2.0 ORM models for Phase 2 (login-free, zero auth tables)."""

from __future__ import annotations

from datetime import date, datetime, timezone
import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _new_uuid() -> str:
    return str(uuid.uuid4())


class TempleORM(Base):
    __tablename__ = "temples"
    __table_args__ = (
        CheckConstraint("latitude >= -90 AND latitude <= 90", name="ck_temples_lat_range"),
        CheckConstraint("longitude >= -180 AND longitude <= 180", name="ck_temples_lng_range"),
        CheckConstraint(
            "deity_tradition IN ('shiva','vishnu','shakti','ganesha','murugan')",
            name="ck_temples_tradition",
        ),
        CheckConstraint(
            "verification_status IN ('official_verified','cross_checked_reference','needs_local_confirmation')",
            name="ck_temples_verification",
        ),
        CheckConstraint("suggested_visit_minutes > 0", name="ck_temples_visit_positive"),
        CheckConstraint("popular_rank > 0", name="ck_temples_rank_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    external_id: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(140), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    alternative_names: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    deity: Mapped[str] = mapped_column(Text, nullable=False)
    deity_tradition: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    consort: Mapped[str | None] = mapped_column(Text, nullable=True)
    temple_type: Mapped[str] = mapped_column(Text, nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    state: Mapped[str] = mapped_column(String(100), default="Tamil Nadu", nullable=False)
    country: Mapped[str] = mapped_column(String(100), default="India", nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    longitude: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    official_website: Mapped[str | None] = mapped_column(Text, nullable=True)
    entry_info: Mapped[str] = mapped_column(Text, default="", nullable=False)
    suggested_visit_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), nullable=False)
    coordinate_precision_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    last_verified_at: Mapped[date | None] = mapped_column(Date, nullable=True)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    popular_rank: Mapped[int] = mapped_column(Integer, default=100, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    translations: Mapped[list[TempleTranslationORM]] = relationship(
        back_populates="temple", cascade="all, delete-orphan", lazy="selectin"
    )
    timings: Mapped[list[TempleTimingORM]] = relationship(
        back_populates="temple", cascade="all, delete-orphan", lazy="selectin"
    )
    images: Mapped[list[TempleImageORM]] = relationship(
        back_populates="temple",
        cascade="all, delete-orphan",
        order_by="TempleImageORM.sort_order",
        lazy="selectin",
    )
    facilities: Mapped[list[TempleFacilityORM]] = relationship(
        back_populates="temple", cascade="all, delete-orphan", lazy="selectin"
    )
    events: Mapped[list[TempleEventORM]] = relationship(
        back_populates="temple", cascade="all, delete-orphan", lazy="selectin"
    )
    sources: Mapped[list[TempleSourceORM]] = relationship(
        back_populates="temple", cascade="all, delete-orphan", lazy="selectin"
    )


class TempleTranslationORM(Base):
    __tablename__ = "temple_translations"
    __table_args__ = (
        UniqueConstraint("temple_id", "language_code", name="uq_temple_lang"),
        CheckConstraint("language_code IN ('en','ta','te')", name="ck_translation_lang"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="cascade"), nullable=False, index=True
    )
    language_code: Mapped[str] = mapped_column(String(8), nullable=False)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    short_description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    history: Mapped[str] = mapped_column(Text, default="", nullable=False)
    mythology: Mapped[str] = mapped_column(Text, default="", nullable=False)
    architecture: Mapped[str] = mapped_column(Text, default="", nullable=False)
    significance: Mapped[str] = mapped_column(Text, default="", nullable=False)
    address: Mapped[str] = mapped_column(Text, default="", nullable=False)
    timing_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    temple: Mapped[TempleORM] = relationship(back_populates="translations")


class TempleTimingORM(Base):
    __tablename__ = "temple_timings"
    __table_args__ = (
        CheckConstraint("session IN ('morning','evening','special')", name="ck_timing_session"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="cascade"), nullable=False, index=True
    )
    session: Mapped[str] = mapped_column(String(16), nullable=False)
    opens_time: Mapped[str] = mapped_column(String(16), nullable=False)
    closes_time: Mapped[str] = mapped_column(String(16), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    source_name: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    temple: Mapped[TempleORM] = relationship(back_populates="timings")


class TempleImageORM(Base):
    __tablename__ = "temple_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="cascade"), nullable=False, index=True
    )
    src: Mapped[str] = mapped_column(Text, nullable=False)
    alt: Mapped[str] = mapped_column(Text, nullable=False)
    is_representative_art: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    credit: Mapped[str] = mapped_column(Text, default="", nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    temple: Mapped[TempleORM] = relationship(back_populates="images")


class TempleFacilityORM(Base):
    __tablename__ = "temple_facilities"
    __table_args__ = (
        UniqueConstraint("temple_id", "facility_code", name="uq_temple_facility"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="cascade"), nullable=False, index=True
    )
    facility_code: Mapped[str] = mapped_column(String(48), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    temple: Mapped[TempleORM] = relationship(back_populates="facilities")


class TempleEventORM(Base):
    __tablename__ = "temple_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="cascade"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(Text, nullable=False)
    tamil_month_or_period: Mapped[str] = mapped_column(Text, default="", nullable=False)
    significance: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    temple: Mapped[TempleORM] = relationship(back_populates="events")


class TempleSourceORM(Base):
    __tablename__ = "temple_sources"
    __table_args__ = (
        UniqueConstraint("temple_id", "url", name="uq_temple_source_url"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="cascade"), nullable=False, index=True
    )
    label: Mapped[str] = mapped_column(Text, nullable=False)
    url: Mapped[str] = mapped_column(Text, nullable=False)
    checked_at: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    temple: Mapped[TempleORM] = relationship(back_populates="sources")


class TripORM(Base):
    """Anonymous, login-free saved pilgrimage trip keyed by UUID + local client_id."""

    __tablename__ = "trips"
    __table_args__ = (
        CheckConstraint("travel_mode IN ('DRIVE','TWO_WHEELER','WALK')", name="ck_trip_mode"),
        CheckConstraint("max_distance_km >= 5 AND max_distance_km <= 500", name="ck_trip_max_dist"),
        CheckConstraint("available_hours > 0 AND available_hours <= 48", name="ck_trip_hours"),
        CheckConstraint("break_minutes >= 0 AND break_minutes <= 360", name="ck_trip_breaks"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_new_uuid)
    client_id: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    travel_mode: Mapped[str] = mapped_column(String(24), default="DRIVE", nullable=False)
    departure_time: Mapped[str | None] = mapped_column(String(16), nullable=True)
    max_distance_km: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    available_hours: Mapped[float] = mapped_column(Float, default=6.0, nullable=False)
    break_minutes: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    total_road_distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_travel_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    stops: Mapped[list[TripStopORM]] = relationship(
        back_populates="trip",
        cascade="all, delete-orphan",
        order_by="TripStopORM.stop_order",
        lazy="selectin",
    )


class TripStopORM(Base):
    __tablename__ = "trip_stops"
    __table_args__ = (
        UniqueConstraint("trip_id", "stop_order", name="uq_trip_stop_order"),
        CheckConstraint("stop_order > 0", name="ck_trip_stop_order_positive"),
        CheckConstraint("visit_minutes > 0", name="ck_trip_stop_visit_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    trip_id: Mapped[str] = mapped_column(
        ForeignKey("trips.id", ondelete="cascade"), nullable=False, index=True
    )
    temple_id: Mapped[int] = mapped_column(
        ForeignKey("temples.id", ondelete="restrict"), nullable=False, index=True
    )
    stop_order: Mapped[int] = mapped_column(Integer, nullable=False)
    visit_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    trip: Mapped[TripORM] = relationship(back_populates="stops")
    temple: Mapped[TempleORM] = relationship(lazy="selectin")


class RouteCacheORM(Base):
    """Caches Google Routes API road-route & matrix JSON to protect API quotas."""

    __tablename__ = "route_cache"

    cache_key: Mapped[str] = mapped_column(String(128), primary_key=True)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at_epoch: Mapped[float] = mapped_column(Float, nullable=False)
