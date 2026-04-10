"""MediAssist AI Backend — FastAPI entry point."""
import os
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Security, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security.api_key import APIKeyHeader

from routes.voice import router as voice_router
from routes.hospitals import router as hospital_router
from routes.emergency import router as emergency_router
from routes.consultation import router as consultation_router
from routes.lab import router as lab_router
from routes.aftercare import router as aftercare_router

INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "change-this-secret-key")

app = FastAPI(
    title="MediAssist AI",
    description="Voice-enabled medical triage + OPD consultation agent",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Lock down to your app's domain in production
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key_header = APIKeyHeader(name="x-api-key", auto_error=False)


async def verify_key(api_key: str = Security(api_key_header)):
    if api_key != INTERNAL_API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key")
    return api_key


# All routes require API key
app.include_router(voice_router, dependencies=[Security(verify_key)])
app.include_router(hospital_router, dependencies=[Security(verify_key)])
app.include_router(emergency_router, dependencies=[Security(verify_key)])
app.include_router(consultation_router, dependencies=[Security(verify_key)])
app.include_router(lab_router, dependencies=[Security(verify_key)])
app.include_router(aftercare_router, dependencies=[Security(verify_key)])


@app.get("/health")
async def health():
    return {"status": "ok", "model": os.getenv("OLLAMA_MODEL", "meditron")}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
