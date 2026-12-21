"""Idempotent Phase 2 database seeder reading database/seeds/chidambaram_temples.json."""

from __future__ import annotations

import json
from datetime import date
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import ROOT_DIR
from app.models.temple import (
    TempleEventORM,
    TempleFacilityORM,
    TempleImageORM,
    TempleORM,
    TempleSourceORM,
    TempleTimingORM,
    TempleTranslationORM,
)

SEED_FILE = ROOT_DIR / "database" / "seeds" / "chidambaram_temples.json"


def seed_temples(db: Session) -> int:
    """Insert missing Chidambaram-region temples (with normalized sources table)."""
    if not SEED_FILE.exists():
        raise FileNotFoundError(f"Seed file missing: {SEED_FILE}")

    records = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    inserted = 0

    for item in records:
        existing = db.scalar(select(TempleORM).where(TempleORM.slug == item["slug"]))
        if existing:
            continue

        verified_str = item.get("lastVerifiedAt")
        verified_date = date.fromisoformat(verified_str) if verified_str else None

        temple = TempleORM(
            external_id=item["id"],
            slug=item["slug"],
            name=item["name"],
            alternative_names=item.get("alternativeNames", []),
            deity=item["deity"],
            deity_tradition=item["deityTradition"],
            consort=item.get("consort"),
            temple_type=item["templeType"],
            district=item["district"],
            state=item.get("state", "Tamil Nadu"),
            country=item.get("country", "India"),
            latitude=float(item["latitude"]),
            longitude=float(item["longitude"]),
            official_website=item.get("officialWebsite"),
            entry_info=item.get("entryInfo", ""),
            suggested_visit_minutes=int(item.get("suggestedVisitMinutes", 60)),
            verification_status=item["verificationStatus"],
            coordinate_precision_note=item.get("coordinatePrecisionNote", ""),
            last_verified_at=verified_date,
            tags=item.get("tags", []),
            featured=bool(item.get("featured", False)),
            popular_rank=int(item.get("popularRank", 100)),
        )

        for lang_code, tr in item.get("translations", {}).items():
            temple.translations.append(
                TempleTranslationORM(
                    language_code=lang_code,
                    name=tr["name"],
                    short_description=tr.get("shortDescription", ""),
                    history=tr.get("history", ""),
                    mythology=tr.get("mythology", ""),
                    architecture=tr.get("architecture", ""),
                    significance=tr.get("significance", ""),
                    address=tr.get("address", ""),
                    timing_note=tr.get("timingNote", ""),
                )
            )

        for slot in item.get("timings", []):
            temple.timings.append(
                TempleTimingORM(
                    session=slot["session"],
                    opens_time=slot["opens"],
                    closes_time=slot["closes"],
                    note=slot.get("note"),
                    verified=bool(slot.get("verified", False)),
                    source_name=slot["sourceName"],
                )
            )

        for idx, img in enumerate(item.get("images", [])):
            temple.images.append(
                TempleImageORM(
                    src=img["src"],
                    alt=img["alt"],
                    is_representative_art=bool(img.get("isRepresentativeArt", False)),
                    credit=img.get("credit", ""),
                    sort_order=idx,
                )
            )

        for fac in item.get("facilities", []):
            temple.facilities.append(TempleFacilityORM(facility_code=fac))

        for evt in item.get("events", []):
            temple.events.append(
                TempleEventORM(
                    name=evt["name"],
                    tamil_month_or_period=evt.get("tamilMonthOrPeriod", ""),
                    significance=evt.get("significance", ""),
                )
            )

        for src in item.get("sources", []):
            checked_at = date.fromisoformat(src["checkedAt"]) if src.get("checkedAt") else date.today()
            temple.sources.append(
                TempleSourceORM(
                    label=src["label"],
                    url=src["url"],
                    checked_at=checked_at,
                )
            )

        db.add(temple)
        inserted += 1

    if inserted:
        db.commit()
    return inserted
