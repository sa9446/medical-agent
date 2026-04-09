"""Emergency services: auto-call ambulance + send SMS via Twilio."""
import os
from twilio.rest import Client

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM_NUMBER = os.getenv("TWILIO_FROM_NUMBER", "")
EMERGENCY_NUMBER = os.getenv("EMERGENCY_NUMBER", "+1911")


def _client() -> Client:
    return Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)


def call_ambulance(patient_location: str) -> dict:
    """Place a voice call to emergency services with patient location."""
    if not all([TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER]):
        return {"success": False, "error": "Twilio credentials not configured"}

    message = (
        f"Medical emergency. Patient location: {patient_location}. "
        "This is an automated emergency alert from MediAssist AI."
    )
    twiml = f"<Response><Say>{message}</Say><Pause length='2'/><Say>{message}</Say></Response>"

    try:
        call = _client().calls.create(
            to=EMERGENCY_NUMBER,
            from_=TWILIO_FROM_NUMBER,
            twiml=twiml,
        )
        return {"success": True, "call_sid": call.sid}
    except Exception as e:
        return {"success": False, "error": str(e)}


def send_sms_alert(to_number: str, patient_location: str, triage: str) -> dict:
    """Send SMS alert with location to a contact number."""
    if not all([TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER]):
        return {"success": False, "error": "Twilio credentials not configured"}

    body = (
        f"🚨 MediAssist ALERT: {triage} triage level detected.\n"
        f"Patient location: {patient_location}\n"
        "Emergency services have been notified."
    )

    try:
        msg = _client().messages.create(
            to=to_number,
            from_=TWILIO_FROM_NUMBER,
            body=body,
        )
        return {"success": True, "message_sid": msg.sid}
    except Exception as e:
        return {"success": False, "error": str(e)}
