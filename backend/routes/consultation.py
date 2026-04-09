"""Module 3 — OPD Core AI Assistant routes."""
import base64
from datetime import datetime
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from models.patient import (
    PatientProfileIn,
    DiagnoseRequest,
    TreatmentRequest,
    SaveNotesRequest,
    ReferralRequest,
)
from services import patient_store, consultation, tts, referral as referral_svc

router = APIRouter(prefix="/consultation", tags=["consultation"])


# ── 3.1  Patient Profile & History ──────────────────────────────────────────

@router.post("/patient")
async def create_patient(body: PatientProfileIn):
    """Register a new patient and return their profile with ID."""
    profile = patient_store.create_patient(body)
    return profile


@router.get("/patient/{patient_id}")
async def get_patient(patient_id: str):
    profile = patient_store.get_patient(patient_id.upper())
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")
    return profile


@router.put("/patient/{patient_id}")
async def update_patient(patient_id: str, body: PatientProfileIn):
    profile = patient_store.update_patient(patient_id.upper(), body)
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")
    return profile


@router.get("/patient/{patient_id}/summary")
async def get_patient_summary(patient_id: str):
    """
    3.1 — Generate AI clinical summary for doctor before consultation.
    Returns a 5-line brief and a TTS audio clip (English only).
    """
    profile = patient_store.get_patient(patient_id.upper())
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")

    summary_text = await consultation.generate_patient_summary(profile)

    try:
        audio_bytes = await tts.synthesize(summary_text, "English")
        audio_b64 = base64.b64encode(audio_bytes).decode()
    except Exception:
        audio_b64 = None

    return {
        "patient_id": patient_id,
        "summary": summary_text,
        "audio_base64": audio_b64,
    }


# ── 3.3  AI Diagnostic Decision Support ──────────────────────────────────────

@router.post("/diagnose")
async def diagnose(body: DiagnoseRequest):
    """
    3.3 — Differential diagnosis list, investigations, multilingual reply.
    """
    profile = patient_store.get_patient(body.patient_id.upper())
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")

    result = await consultation.get_diagnosis(profile, body.transcript, body.language)

    # Generate TTS for the patient-facing reply
    try:
        audio_bytes = await tts.synthesize(result.get("reply", ""), body.language)
        result["audio_base64"] = base64.b64encode(audio_bytes).decode()
    except Exception:
        result["audio_base64"] = None

    return result


# ── 3.5  Simulated Treatment Plan ────────────────────────────────────────────

@router.post("/treatment")
async def treatment(body: TreatmentRequest):
    """
    3.5 — Basic AI medication and lifestyle suggestion (simulated).
    """
    profile = patient_store.get_patient(body.patient_id.upper())
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")

    result = await consultation.get_treatment_plan(profile, body.diagnosis, body.language)
    return result


# ── 3.6  Doctor Notes / EHR Storage ──────────────────────────────────────────

@router.post("/notes")
async def save_notes(body: SaveNotesRequest):
    """
    3.6 — Save consultation notes and append to patient visit history.
    """
    profile = patient_store.get_patient(body.patient_id.upper())
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")

    visit = {
        "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "session_id": body.session_id,
        "complaint": body.complaint,
        "transcript": body.transcript,
        "diagnosis": body.diagnosis,
        "treatment": body.treatment,
        "doctor_notes": body.doctor_notes,
    }
    patient_store.append_visit(body.patient_id.upper(), visit)
    return {"saved": True, "patient_id": body.patient_id, "visit_date": visit["date"]}


# ── 3.7  Referral PDF Generator ───────────────────────────────────────────────

@router.post("/referral/{patient_id}")
async def generate_referral(patient_id: str, body: ReferralRequest):
    """
    3.7 — Generate a formatted referral letter PDF.
    Returns the PDF as a downloadable file.
    """
    profile = patient_store.get_patient(patient_id.upper())
    if not profile:
        raise HTTPException(status_code=404, detail="Patient not found")

    try:
        pdf_bytes = referral_svc.generate_referral_pdf(
            profile=profile,
            department=body.department,
            reason=body.reason,
            diagnosis=body.diagnosis,
        )
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))

    filename = f"referral_{patient_id}_{datetime.now().strftime('%Y%m%d_%H%M')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
