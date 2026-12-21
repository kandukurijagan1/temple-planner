"""FastAPI entry point for AI Temple Explorer (Google-Powered, Login-Free)."""

from __future__ import annotations

from collections import defaultdict, deque
from contextlib import asynccontextmanager
import time

from fastapi import Depends, FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.v1.health import health_check
from app.api.v1.router import api_router
from app.core.config import settings
from app.database.seed import seed_temples
from app.database.session import Base, SessionLocal, engine, get_db
from app.models import temple as _models  # noqa: F401
from app.schemas.temple import HealthResponse

_rate_buckets: dict[str, deque[float]] = defaultdict(deque)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_temples(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.4.0",
    description=(
        "Login-free FastAPI backend for AI Temple Explorer powered by OpenStreetMap/OSRM routing, "
        "Overpass temple discovery, Nominatim geocoding, Google Gemini AI, and SQLAlchemy/Alembic."
    ),
    openapi_url=f"{settings.api_v1_prefix}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.middleware("http")
async def basic_security_and_rate_limit(request: Request, call_next):
    guarded_prefixes = (
        f"{settings.api_v1_prefix}/ai",
        f"{settings.api_v1_prefix}/routes",
        f"{settings.api_v1_prefix}/places",
        f"{settings.api_v1_prefix}/geocode",
    )
    if any(request.url.path.startswith(p) for p in guarded_prefixes):
        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        bucket = _rate_buckets[client_ip]
        while bucket and now - bucket[0] > 60.0:
            bucket.popleft()
        if len(bucket) >= settings.rate_limit_per_minute:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded to protect API quotas. Please retry shortly."},
            )
        bucket.append(now)

    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/", tags=["root"])
def root():
    return {
        "name": settings.app_name,
        "version": "0.4.0",
        "authRequired": False,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", response_model=HealthResponse, tags=["health"])
async def root_health(db: Session = Depends(get_db)) -> HealthResponse:
    return await health_check(db)


app.include_router(api_router, prefix=settings.api_v1_prefix)
