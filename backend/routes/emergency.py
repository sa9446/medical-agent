"""Emergency dispatch route."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.emergency import call_ambulance, send_sms_alert

router = APIRouter(prefix="/emergency", tags=["emergency"])


class EmergencyRequest(BaseModel):
    location: str          # Human-readable address or lat,lng string
    triage_level: str      # EMERGENCY | URGENT
    contact_number: str | None = None  # Optional SMS contact


@router.post("/dispatch")
async def dispatch(req: EmergencyRequest):
    """Calls ambulance and sends SMS alert."""
    if req.triage_level not in ("EMERGENCY", "URGENT"):
        raise HTTPException(status_code=400, detail="Only EMERGENCY or URGENT triggers dispatch")

    call_result = call_ambulance(req.location)

    sms_result = None
    if req.contact_number:
        sms_result = send_sms_alert(req.contact_number, req.location, req.triage_level)

    return {
        "call": call_result,
        "sms": sms_result,
    }
