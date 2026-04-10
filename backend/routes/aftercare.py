"""Module 5 — After Hospital: Recovery & Follow-up routes."""
from fastapi import APIRouter, HTTPException
from models.aftercare import (
    MedicationIn, MarkTakenIn,
    AppointmentIn, FollowUpSuggestIn,
    FeedbackIn, WellnessIn,
    VitalsEntry, SymptomEntry,
)
from services import aftercare_store, wellness as wellness_svc

router = APIRouter(prefix="/aftercare", tags=["aftercare"])


# ── 5.1 Medication Reminders ──────────────────────────────────────────────────

@router.post("/medication")
async def add_medication(body: MedicationIn):
    """5.1 — Add a medication reminder to the patient's schedule."""
    record = aftercare_store.add_medication(
        body.patient_id,
        {
            "name": body.name,
            "dose": body.dose,
            "frequency": body.frequency,
            "times": body.times,
            "duration_days": body.duration_days,
            "notes": body.notes,
        },
    )
    return record


@router.get("/medication/{patient_id}")
async def get_medications(patient_id: str):
    """Get all medications for a patient."""
    meds = aftercare_store.get_medications(patient_id)
    return {"patient_id": patient_id, "medications": meds}


@router.put("/medication/{med_id}/taken")
async def mark_dose_taken(med_id: str, body: MarkTakenIn):
    """5.1 — Mark a dose as taken."""
    med = aftercare_store.mark_taken(med_id, body.date, body.time)
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
    return med


@router.delete("/medication/{med_id}")
async def delete_medication(med_id: str):
    """Remove a medication reminder."""
    success = aftercare_store.delete_medication(med_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medication not found")
    return {"deleted": True}


# ── 5.2 Follow-up Appointments ────────────────────────────────────────────────

@router.post("/appointment")
async def book_appointment(body: AppointmentIn):
    """5.2 — Book a follow-up appointment."""
    record = aftercare_store.add_appointment(
        body.patient_id,
        {
            "doctor_name": body.doctor_name,
            "department": body.department,
            "date": body.date,
            "time": body.time,
            "notes": body.notes,
        },
    )
    return record


@router.get("/appointment/{patient_id}")
async def get_appointments(patient_id: str):
    """Get all follow-up appointments for a patient."""
    appts = aftercare_store.get_appointments(patient_id)
    return {"patient_id": patient_id, "appointments": appts}


@router.put("/appointment/{appt_id}/status")
async def update_appointment(appt_id: str, status: str):
    """Update appointment status (scheduled / completed / cancelled)."""
    appt = aftercare_store.update_appointment_status(appt_id, status)
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appt


@router.post("/appointment/suggest")
async def suggest_followup(body: FollowUpSuggestIn):
    """5.2 — AI-suggested follow-up interval based on diagnosis."""
    suggestion = await wellness_svc.suggest_followup(body.diagnosis, body.language)
    return suggestion


# ── 5.3 Feedback Survey ───────────────────────────────────────────────────────

@router.post("/feedback")
async def submit_feedback(body: FeedbackIn):
    """5.3 — Submit post-visit feedback survey."""
    for field in ["overall_rating", "doctor_rating", "waiting_time_rating", "app_experience_rating"]:
        val = getattr(body, field)
        if not (1 <= val <= 5):
            raise HTTPException(status_code=400, detail=f"{field} must be between 1 and 5")

    avg = (body.overall_rating + body.doctor_rating + body.waiting_time_rating + body.app_experience_rating) / 4
    record = aftercare_store.save_feedback(
        body.patient_id,
        {
            "overall_rating": body.overall_rating,
            "doctor_rating": body.doctor_rating,
            "waiting_time_rating": body.waiting_time_rating,
            "app_experience_rating": body.app_experience_rating,
            "average_rating": round(avg, 1),
            "comments": body.comments,
        },
    )
    return record


@router.get("/feedback/{patient_id}")
async def get_feedback(patient_id: str):
    """Get feedback history for a patient."""
    records = aftercare_store.get_feedback(patient_id)
    avg_overall = round(sum(r["overall_rating"] for r in records) / len(records), 1) if records else None
    return {"patient_id": patient_id, "feedback": records, "average_overall": avg_overall}


# ── 5.4 Wellness Plan ─────────────────────────────────────────────────────────

@router.post("/wellness")
async def get_wellness_plan(body: WellnessIn):
    """5.4 — AI-generated personalised wellness plan based on conditions."""
    plan = await wellness_svc.generate_wellness_plan(body.conditions, body.language)
    return {"patient_id": body.patient_id, "conditions": body.conditions, "plan": plan}


# ── 5.5 Vitals & Symptom Tracking ────────────────────────────────────────────

@router.post("/vitals")
async def log_vitals(body: VitalsEntry):
    """5.5 — Log vitals entry (BP, glucose, weight, etc.)."""
    data = body.model_dump(exclude={"patient_id"}, exclude_none=True)
    record = aftercare_store.log_vitals(body.patient_id, data)
    return record


@router.get("/vitals/{patient_id}")
async def get_vitals(patient_id: str):
    """5.5 — Get vitals history for a patient."""
    entries = aftercare_store.get_vitals(patient_id)
    return {"patient_id": patient_id, "vitals": entries, "count": len(entries)}


@router.post("/symptom")
async def log_symptom(body: SymptomEntry):
    """5.5 — Log daily symptom diary entry."""
    data = {"symptoms": body.symptoms, "severity": body.severity, "notes": body.notes}
    record = aftercare_store.log_symptom(body.patient_id, data)
    return record


@router.get("/symptom/{patient_id}")
async def get_symptoms(patient_id: str):
    """5.5 — Get symptom diary entries for a patient."""
    entries = aftercare_store.get_symptoms(patient_id)
    return {"patient_id": patient_id, "symptoms": list(reversed(entries)), "count": len(entries)}
