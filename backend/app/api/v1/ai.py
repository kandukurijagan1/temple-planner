"""Google Gemini AI Temple Guide endpoints (/api/v1/ai/*)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.schemas.temple import AIChatRequest, AIRecommendationRequest
from app.services.google.gemini_ai import (
    generate_gemini_chat_reply,
    generate_gemini_recommendations,
)

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("/status")
async def ai_status():
    return {
        "provider": "google_gemini",
        "model": settings.gemini_model,
        "configured": settings.gemini_configured,
    }


@router.post("/chat")
async def ai_chat(payload: AIChatRequest, db: Session = Depends(get_db)):
    return await generate_gemini_chat_reply(
        db,
        message=payload.message,
        language=payload.language,
        current_location=payload.currentLocation,
    )


@router.post("/recommendations")
async def ai_recommendations(payload: AIRecommendationRequest, db: Session = Depends(get_db)):
    return await generate_gemini_recommendations(
        db,
        language=payload.language,
        available_minutes=payload.availableMinutes,
        preferred_traditions=payload.preferredTraditions,
        current_location=payload.currentLocation,
    )
