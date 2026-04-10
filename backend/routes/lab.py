"""Module 4 — POST OPD Lab Results routes."""
from fastapi import APIRouter, HTTPException
from models.lab import LabResultsIn, LabOrderIn, LabStatusUpdate
from services import lab_analysis, lab_store

router = APIRouter(prefix="/lab", tags=["lab"])


# ── Test catalog ──────────────────────────────────────────────────────────────

@router.get("/tests")
async def get_test_catalog():
    """Return the list of all available lab tests."""
    return {"tests": lab_analysis.LAB_TEST_CATALOG}


# ── Lab Orders (4.3 Simulated) ────────────────────────────────────────────────

@router.post("/order")
async def create_lab_order(body: LabOrderIn):
    """4.3 — Create a simulated lab order for a patient."""
    order = lab_store.create_order(
        patient_id=body.patient_id,
        tests=body.tests,
        notes=body.notes,
    )
    return order


@router.get("/order/{patient_id}")
async def get_patient_orders(patient_id: str):
    """Get all lab orders for a patient."""
    orders = lab_store.get_orders(patient_id)
    return {"orders": orders}


@router.put("/order/{order_id}/status")
async def update_order_status(order_id: str, body: LabStatusUpdate):
    """4.4 — Advance the order status in the simulated pipeline."""
    if body.status not in lab_store.ORDER_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {lab_store.ORDER_STATUSES}",
        )
    order = lab_store.update_order_status(order_id, body.status)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.get("/order/detail/{order_id}")
async def get_order_detail(order_id: str):
    order = lab_store.get_order(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


# ── Lab Results + AI Flagging (4.1) ──────────────────────────────────────────

@router.post("/results")
async def submit_results(body: LabResultsIn):
    """
    4.1 — Submit lab result values.
    Returns colour-coded analysis, critical flags, and AI plain-language interpretation.
    Also creates a notification entry (4.2).
    """
    raw = [{"test_name": r.test_name, "value": r.value, "unit": r.unit} for r in body.results]
    analysed = lab_analysis.analyse_results(raw)

    # Generate AI plain-language interpretation
    interpretation = await lab_analysis.generate_interpretation(analysed["results"])
    analysed["interpretation"] = interpretation

    # Persist
    record = lab_store.save_results(body.patient_id, analysed)

    # Create notification (4.2)
    if analysed["has_critical"]:
        critical_names = ", ".join(analysed["critical_tests"])
        notif = lab_store.add_notification(
            patient_id=body.patient_id,
            title="CRITICAL Lab Results",
            body=f"Critical values detected: {critical_names}. Contact your doctor immediately.",
            is_critical=True,
        )
    else:
        notif = lab_store.add_notification(
            patient_id=body.patient_id,
            title="Lab Results Ready",
            body=interpretation[:150] + ("…" if len(interpretation) > 150 else ""),
            is_critical=False,
        )

    return {
        "result_id": record["result_id"],
        "submitted_at": record["submitted_at"],
        **analysed,
        "notification": notif,
    }


# ── Patient Result History (4.5) ──────────────────────────────────────────────

@router.get("/results/{patient_id}")
async def get_patient_results(patient_id: str):
    """4.5 — Get all lab result history for a patient."""
    results = lab_store.get_results(patient_id)
    return {"patient_id": patient_id, "result_sets": results}


# ── Notifications (4.2) ───────────────────────────────────────────────────────

@router.get("/notifications/{patient_id}")
async def get_notifications(patient_id: str):
    """4.2 — Get notification history for a patient."""
    notifs = lab_store.get_notifications(patient_id)
    unread = sum(1 for n in notifs if not n["read"])
    return {"notifications": notifs, "unread_count": unread}


@router.put("/notifications/{patient_id}/{notif_id}/read")
async def mark_notification_read(patient_id: str, notif_id: str):
    lab_store.mark_read(patient_id, notif_id)
    return {"marked_read": True}
