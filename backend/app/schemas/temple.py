"""Pydantic v2 request & response schemas for Phase 2 (login-free, zero-cost)."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


SupportedLanguage = Literal["en", "ta", "te"]
DeityTradition = Literal["shiva", "vishnu", "shakti", "ganesha", "murugan"]
TravelMode = Literal["DRIVE", "TWO_WHEELER", "WALK"]
VerificationStatus = Literal[
    "official_verified",
    "cross_checked_reference",
    "needs_local_confirmation",
]


class CamelModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class TempleTranslationSchema(CamelModel):
    name: str
    shortDescription: str
    history: str
    mythology: str
    architecture: str
    significance: str
    address: str
    timingNote: str


class TempleTimingSchema(CamelModel):
    session: Literal["morning", "evening", "special"]
    opens: str
    closes: str
    note: str | None = None
    verified: bool
    sourceName: str


class TempleSourceSchema(CamelModel):
    label: str
    url: str
    checkedAt: str


class TempleEventSchema(CamelModel):
    name: str
    tamilMonthOrPeriod: str
    significance: str


class TempleImageSchema(CamelModel):
    src: str
    alt: str
    isRepresentativeArt: bool
    credit: str


class TempleOut(CamelModel):
    id: str
    slug: str
    name: str
    alternativeNames: list[str]
    deity: str
    deityTradition: DeityTradition
    consort: str | None = None
    templeType: str
    district: str
    state: str
    country: str
    latitude: float
    longitude: float
    officialWebsite: str | None = None
    verificationStatus: VerificationStatus
    lastVerifiedAt: str
    coordinatePrecisionNote: str
    entryInfo: str
    suggestedVisitMinutes: int
    facilities: list[str]
    timings: list[TempleTimingSchema]
    events: list[TempleEventSchema]
    sources: list[TempleSourceSchema]
    images: list[TempleImageSchema]
    tags: list[str]
    featured: bool
    popularRank: int
    translations: dict[str, TempleTranslationSchema]
    straightLineDistanceKm: float | None = Field(
        default=None,
        description="Mathematical Haversine straight-line distance only — NOT road distance.",
    )


class TempleListResponse(CamelModel):
    items: list[TempleOut]
    total: int
    page: int
    limit: int
    dataSource: Literal["sqlite_dev", "postgresql"]


class CoordinatePoint(CamelModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class RouteDestinationInput(CoordinatePoint):
    templeId: str


class RouteCalculationRequest(CamelModel):
    origin: CoordinatePoint
    destinations: list[RouteDestinationInput] = Field(..., min_length=1, max_length=15)
    travelMode: TravelMode = "DRIVE"
    departureTime: str | None = None


class RouteOptimizationRequest(CamelModel):
    origin: CoordinatePoint
    templeIds: list[str] = Field(..., min_length=1, max_length=12)
    travelMode: TravelMode = "DRIVE"
    departureTime: str = "06:30"
    availableMinutes: int = Field(default=360, ge=30, le=1440)
    breakMinutes: int = Field(default=45, ge=0, le=300)
    preferredTraditions: list[DeityTradition] | None = None


class AIChatRequest(CamelModel):
    message: str = Field(..., min_length=2, max_length=1500)
    language: SupportedLanguage = "en"
    conversationId: str | None = None
    currentLocation: CoordinatePoint | None = None


class AIRecommendationRequest(CamelModel):
    language: SupportedLanguage = "en"
    availableMinutes: int = Field(default=240, ge=30, le=1440)
    preferredTraditions: list[DeityTradition] = Field(default_factory=list)
    currentLocation: CoordinatePoint | None = None


class TripStopInput(CamelModel):
    templeId: str = Field(..., min_length=1, max_length=140)
    order: int = Field(..., ge=1, le=50)
    visitMinutes: int = Field(default=60, ge=5, le=480)
    notes: str | None = Field(default=None, max_length=400)


class TripCreateRequest(CamelModel):
    clientId: str = Field(..., min_length=4, max_length=120)
    name: str = Field(..., min_length=2, max_length=120)
    travelMode: TravelMode = "DRIVE"
    departureTime: str | None = Field(default="06:30", max_length=16)
    maxDistanceKm: int = Field(default=50, ge=5, le=500)
    availableHours: float = Field(default=6.0, gt=0, le=48)
    includeBreakMinutes: int = Field(default=45, ge=0, le=360)
    totalRoadDistanceKm: float | None = Field(default=None, ge=0)
    totalTravelMinutes: int | None = Field(default=None, ge=0)
    stops: list[TripStopInput] = Field(..., min_length=1, max_length=25)


class TripStopOut(CamelModel):
    templeId: str
    order: int
    visitMinutes: int
    notes: str | None = None


class TripOut(CamelModel):
    id: str
    clientId: str
    name: str
    travelMode: TravelMode
    departureTime: str | None = None
    maxDistanceKm: int
    availableHours: float
    includeBreakMinutes: int
    totalRoadDistanceKm: float | None = None
    totalTravelMinutes: int | None = None
    stops: list[TripStopOut]
    source: Literal["backend_saved"] = "backend_saved"
    createdAt: str
    updatedAt: str


class TripDeleteResponse(CamelModel):
    deleted: bool
    id: str


class HealthResponse(CamelModel):
    status: Literal["ok"]
    authRequired: bool = False
    database: str
    templeCount: int
    tripCount: int
    integrations: dict[str, bool | str]
