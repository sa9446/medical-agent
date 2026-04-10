"""Pydantic models for Module 5 — After Hospital (Recovery & Follow-up)."""
from pydantic import BaseModel
from typing import Optional


# ── 5.1 Medication Reminders ─────────────────────────────────────────────────

class MedicationIn(BaseModel):
    patient_id: str
    name: str                   # Drug name
    dose: str                   # e.g. "500mg"
    frequency: str              # OD | BD | TDS | QDS
    times: list[str]            # e.g. ["08:00", "14:00", "20:00"]
    duration_days: int = 7
    notes: str = ""


class MarkTakenIn(BaseModel):
    date: str                   # YYYY-MM-DD
    time: str                   # HH:MM


# ── 5.2 Follow-up Appointments ───────────────────────────────────────────────

class AppointmentIn(BaseModel):
    patient_id: str
    doctor_name: str
    department: str
    date: str                   # YYYY-MM-DD
    time: str                   # HH:MM
    notes: str = ""


class FollowUpSuggestIn(BaseModel):
    patient_id: str
    diagnosis: str
    language: str = "English"


# ── 5.3 Feedback Survey ──────────────────────────────────────────────────────

class FeedbackIn(BaseModel):
    patient_id: str
    overall_rating: int         # 1–5
    doctor_rating: int          # 1–5
    waiting_time_rating: int    # 1–5
    app_experience_rating: int  # 1–5
    comments: str = ""


# ── 5.4 Wellness Plan ────────────────────────────────────────────────────────

class WellnessIn(BaseModel):
    patient_id: str
    conditions: list[str]       # e.g. ["Diabetes Type 2", "Hypertension"]
    language: str = "English"


# ── 5.5 Vitals Tracking ──────────────────────────────────────────────────────

class VitalsEntry(BaseModel):
    patient_id: str
    systolic_bp: Optional[float] = None
    diastolic_bp: Optional[float] = None
    glucose: Optional[float] = None
    weight_kg: Optional[float] = None
    heart_rate: Optional[float] = None
    temperature_f: Optional[float] = None
    notes: str = ""


class SymptomEntry(BaseModel):
    patient_id: str
    symptoms: list[str]         # e.g. ["Headache", "Fatigue"]
    severity: int               # 1–10
    notes: str = ""
