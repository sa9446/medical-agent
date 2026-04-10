"""In-memory aftercare store with JSON persistence for Module 5."""
import json
import os
import uuid
from datetime import datetime

_DATA_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "aftercare_data.json")

_store: dict = {
    "medications": {},      # med_id -> medication record
    "appointments": {},     # appt_id -> appointment record
    "feedback": {},         # patient_id -> [feedback records]
    "vitals": {},           # patient_id -> [vitals entries]
    "symptoms": {},         # patient_id -> [symptom entries]
}


def _load() -> None:
    global _store
    os.makedirs(os.path.dirname(_DATA_FILE), exist_ok=True)
    if os.path.exists(_DATA_FILE):
        try:
            with open(_DATA_FILE, "r", encoding="utf-8") as f:
                loaded = json.load(f)
                for key in _store:
                    _store[key] = loaded.get(key, {})
        except Exception:
            pass


def _save() -> None:
    os.makedirs(os.path.dirname(_DATA_FILE), exist_ok=True)
    with open(_DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(_store, f, indent=2, ensure_ascii=False)


_load()


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def _today() -> str:
    return datetime.now().strftime("%Y-%m-%d")


# ── 5.1 Medications ───────────────────────────────────────────────────────────

def add_medication(patient_id: str, data: dict) -> dict:
    med_id = str(uuid.uuid4())[:8].upper()
    record = {
        "med_id": med_id,
        "patient_id": patient_id.upper(),
        "created_at": _now(),
        "taken_log": [],   # [{date, time, taken}]
        **data,
    }
    _store["medications"][med_id] = record
    _save()
    return record


def get_medications(patient_id: str) -> list[dict]:
    pid = patient_id.upper()
    return [m for m in _store["medications"].values() if m["patient_id"] == pid]


def mark_taken(med_id: str, date: str, time: str) -> dict | None:
    med = _store["medications"].get(med_id.upper())
    if not med:
        return None
    med["taken_log"].append({"date": date, "time": time, "taken": True, "logged_at": _now()})
    _save()
    return med


def delete_medication(med_id: str) -> bool:
    if med_id.upper() in _store["medications"]:
        del _store["medications"][med_id.upper()]
        _save()
        return True
    return False


# ── 5.2 Appointments ─────────────────────────────────────────────────────────

def add_appointment(patient_id: str, data: dict) -> dict:
    appt_id = str(uuid.uuid4())[:8].upper()
    record = {
        "appt_id": appt_id,
        "patient_id": patient_id.upper(),
        "status": "scheduled",
        "created_at": _now(),
        **data,
    }
    _store["appointments"][appt_id] = record
    _save()
    return record


def get_appointments(patient_id: str) -> list[dict]:
    pid = patient_id.upper()
    appts = [a for a in _store["appointments"].values() if a["patient_id"] == pid]
    return sorted(appts, key=lambda a: (a["date"], a["time"]))


def update_appointment_status(appt_id: str, status: str) -> dict | None:
    appt = _store["appointments"].get(appt_id.upper())
    if not appt:
        return None
    appt["status"] = status
    _save()
    return appt


# ── 5.3 Feedback ─────────────────────────────────────────────────────────────

def save_feedback(patient_id: str, data: dict) -> dict:
    pid = patient_id.upper()
    record = {"feedback_id": str(uuid.uuid4())[:8].upper(), "patient_id": pid, "submitted_at": _now(), **data}
    _store["feedback"].setdefault(pid, []).append(record)
    _save()
    return record


def get_feedback(patient_id: str) -> list[dict]:
    return list(reversed(_store["feedback"].get(patient_id.upper(), [])))


# ── 5.5 Vitals ───────────────────────────────────────────────────────────────

def log_vitals(patient_id: str, data: dict) -> dict:
    pid = patient_id.upper()
    record = {"vitals_id": str(uuid.uuid4())[:8].upper(), "patient_id": pid, "logged_at": _now(), "date": _today(), **data}
    _store["vitals"].setdefault(pid, []).append(record)
    _store["vitals"][pid] = _store["vitals"][pid][-365:]  # keep 1 year
    _save()
    return record


def get_vitals(patient_id: str) -> list[dict]:
    return _store["vitals"].get(patient_id.upper(), [])


def log_symptom(patient_id: str, data: dict) -> dict:
    pid = patient_id.upper()
    record = {"symptom_id": str(uuid.uuid4())[:8].upper(), "patient_id": pid, "logged_at": _now(), "date": _today(), **data}
    _store["symptoms"].setdefault(pid, []).append(record)
    _store["symptoms"][pid] = _store["symptoms"][pid][-365:]
    _save()
    return record


def get_symptoms(patient_id: str) -> list[dict]:
    return _store["symptoms"].get(patient_id.upper(), [])
