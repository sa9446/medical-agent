"""In-memory lab results and orders store with JSON persistence."""
import json
import os
import uuid
from datetime import datetime

_DATA_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "lab_data.json")

# Structure: {"orders": {order_id: {...}}, "results": {patient_id: [...]}, "notifications": {patient_id: [...]}}
_store: dict = {"orders": {}, "results": {}, "notifications": {}}


def _load() -> None:
    global _store
    os.makedirs(os.path.dirname(_DATA_FILE), exist_ok=True)
    if os.path.exists(_DATA_FILE):
        try:
            with open(_DATA_FILE, "r", encoding="utf-8") as f:
                _store = json.load(f)
                _store.setdefault("orders", {})
                _store.setdefault("results", {})
                _store.setdefault("notifications", {})
        except Exception:
            _store = {"orders": {}, "results": {}, "notifications": {}}


def _save() -> None:
    os.makedirs(os.path.dirname(_DATA_FILE), exist_ok=True)
    with open(_DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(_store, f, indent=2, ensure_ascii=False)


_load()

# ── Lab Orders (4.3) ──────────────────────────────────────────────────────────

ORDER_STATUSES = ["ordered", "sample_collected", "processing", "results_ready"]


def create_order(patient_id: str, tests: list[str], notes: str = "") -> dict:
    order_id = str(uuid.uuid4())[:8].upper()
    order = {
        "order_id": order_id,
        "patient_id": patient_id.upper(),
        "tests": tests,
        "notes": notes,
        "status": "ordered",
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "status_history": [
            {"status": "ordered", "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M")}
        ],
    }
    _store["orders"][order_id] = order
    _save()
    return order


def get_orders(patient_id: str) -> list[dict]:
    pid = patient_id.upper()
    return [o for o in _store["orders"].values() if o["patient_id"] == pid]


def update_order_status(order_id: str, status: str) -> dict | None:
    order = _store["orders"].get(order_id.upper())
    if not order:
        return None
    if status not in ORDER_STATUSES:
        return None
    order["status"] = status
    order["status_history"].append(
        {"status": status, "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M")}
    )
    _save()
    return order


def get_order(order_id: str) -> dict | None:
    return _store["orders"].get(order_id.upper())


# ── Lab Results (4.1 / 4.5) ───────────────────────────────────────────────────

def save_results(patient_id: str, analysed: dict) -> dict:
    """Store a full analysed result set for a patient."""
    pid = patient_id.upper()
    record = {
        "result_id": str(uuid.uuid4())[:8].upper(),
        "patient_id": pid,
        "submitted_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        **analysed,
    }
    _store["results"].setdefault(pid, []).append(record)
    # Keep last 50 result sets per patient
    _store["results"][pid] = _store["results"][pid][-50:]
    _save()
    return record


def get_results(patient_id: str) -> list[dict]:
    return _store["results"].get(patient_id.upper(), [])


# ── Notifications (4.2) ───────────────────────────────────────────────────────

def add_notification(patient_id: str, title: str, body: str, is_critical: bool = False) -> dict:
    pid = patient_id.upper()
    notif = {
        "notif_id": str(uuid.uuid4())[:8].upper(),
        "patient_id": pid,
        "title": title,
        "body": body,
        "is_critical": is_critical,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "read": False,
    }
    _store["notifications"].setdefault(pid, []).append(notif)
    _store["notifications"][pid] = _store["notifications"][pid][-100:]
    _save()
    return notif


def get_notifications(patient_id: str) -> list[dict]:
    return list(reversed(_store["notifications"].get(patient_id.upper(), [])))


def mark_read(patient_id: str, notif_id: str) -> None:
    for n in _store["notifications"].get(patient_id.upper(), []):
        if n["notif_id"] == notif_id:
            n["read"] = True
    _save()
