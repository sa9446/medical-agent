"""Pydantic models for patient profile and consultation data."""
from pydantic import BaseModel
from typing import Optional


class PatientProfileIn(BaseModel):
    name: str
    age: int
    gender: str                          # Male / Female / Other
    blood_group: str = ""
    phone: str = ""
    known_conditions: list[str] = []
    allergies: list[str] = []
    current_medications: list[str] = []


class PatientProfile(PatientProfileIn):
    patient_id: str
    previous_visits: list[dict] = []    # [{date, complaint, diagnosis, summary}]


class DiagnoseRequest(BaseModel):
    patient_id: str
    transcript: str
    language: str = "English"           # English | Hindi | Tamil


class TreatmentRequest(BaseModel):
    patient_id: str
    diagnosis: str
    language: str = "English"


class SaveNotesRequest(BaseModel):
    patient_id: str
    session_id: str = ""
    complaint: str = ""
    transcript: str = ""
    diagnosis: str = ""
    treatment: str = ""
    doctor_notes: str = ""


class ReferralRequest(BaseModel):
    patient_id: str
    department: str
    reason: str
    diagnosis: str = ""
