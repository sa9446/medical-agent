"""In-memory patient store with optional JSON persistence."""
import json
import os
import uuid
from datetime import datetime
from models.patient import PatientProfile, PatientProfileIn

_DATA_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "patients.json")
_store: dict[str, dict] = {}


def _load() -> None:
    """Load patients from JSON file on startup."""
    global _store
    os.makedirs(os.path.dirname(_DATA_FILE), exist_ok=True)
    if os.path.exists(_DATA_FILE):
        try:
            with open(_DATA_FILE, "r", encoding="utf-8") as f:
                _store = json.load(f)
        except Exception:
            _store = {}


def _save() -> None:
    """Persist store to JSON file."""
    os.makedirs(os.path.dirname(_DATA_FILE), exist_ok=True)
    with open(_DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(_store, f, indent=2, ensure_ascii=False)


# Load on import
_load()


def create_patient(data: PatientProfileIn) -> PatientProfile:
    patient_id = str(uuid.uuid4())[:8].upper()
    record = {
        "patient_id": patient_id,
        **data.model_dump(),
        "previous_visits": [],
    }
    _store[patient_id] = record
    _save()
    return PatientProfile(**record)


def get_patient(patient_id: str) -> PatientProfile | None:
    record = _store.get(patient_id)
    if not record:
        return None
    return PatientProfile(**record)


def update_patient(patient_id: str, data: PatientProfileIn) -> PatientProfile | None:
    if patient_id not in _store:
        return None
    _store[patient_id].update(data.model_dump())
    _save()
    return PatientProfile(**_store[patient_id])


def append_visit(patient_id: str, visit: dict) -> None:
    """Append a consultation visit record to patient history."""
    if patient_id not in _store:
        return
    visit["date"] = visit.get("date") or datetime.now().strftime("%Y-%m-%d %H:%M")
    _store[patient_id].setdefault("previous_visits", []).append(visit)
    # Keep last 20 visits
    _store[patient_id]["previous_visits"] = _store[patient_id]["previous_visits"][-20:]
    _save()


def list_patients() -> list[PatientProfile]:
    return [PatientProfile(**v) for v in _store.values()]
