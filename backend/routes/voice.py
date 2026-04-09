"""Voice route: accepts transcribed text → LLM → returns text response.
STT is handled on-device (iOS/Android native speech recognition).
"""
import uuid
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services import llm, tts
import base64

router = APIRouter(prefix="/voice", tags=["voice"])


class ChatRequest(BaseModel):
    message: str
    session_id: str = ""
    language: str = "English"   # English | Hindi | Tamil


@router.post("/chat")
async def chat(body: ChatRequest):
    """
    Accepts transcribed text + session_id.
    Returns: {session_id, response_text, triage_level, audio_base64}
    """
    session_id = body.session_id or str(uuid.uuid4())
    message = body.message.strip()

    if not message:
        raise HTTPException(status_code=400, detail="message required")

    result = await llm.chat(session_id, message)

    try:
        audio_bytes = await tts.synthesize(result["text"], body.language)
        audio_b64 = base64.b64encode(audio_bytes).decode()
    except Exception:
        audio_b64 = None  # Fallback: app uses device TTS

    return {
        "session_id": session_id,
        "response_text": result["text"],
        "triage_level": result["triage_level"],
        "audio_base64": audio_b64,
    }


@router.delete("/session/{session_id}")
async def end_session(session_id: str):
    llm.clear_session(session_id)
    return {"cleared": True}
