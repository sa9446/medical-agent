"""AI consultation support: patient summary, diagnosis, treatment."""
import json
import re
import httpx
import os
from models.patient import PatientProfile
from prompts.consultation import SUMMARY_PROMPT, DIAGNOSIS_PROMPT, TREATMENT_PROMPT

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "meditron")


def _profile_text(profile: PatientProfile) -> str:
    conditions = ", ".join(profile.known_conditions) or "None"
    allergies = ", ".join(profile.allergies) or "None"
    meds = ", ".join(profile.current_medications) or "None"
    visits = profile.previous_visits

    visit_summary = "First visit"
    if visits:
        last = visits[-1]
        visit_summary = (
            f"Last visit {last.get('date', 'unknown')}: "
            f"{last.get('complaint', '')} — {last.get('diagnosis', '')}"
        )

    return (
        f"Name: {profile.name}, Age: {profile.age}, Gender: {profile.gender}, "
        f"Blood Group: {profile.blood_group or 'Unknown'}\n"
        f"Known Conditions: {conditions}\n"
        f"Allergies: {allergies}\n"
        f"Current Medications: {meds}\n"
        f"Previous Visits: {visit_summary}"
    )


async def _ollama_complete(prompt: str) -> str:
    async with httpx.AsyncClient(timeout=90.0) as client:
        resp = await client.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {"temperature": 0.2, "num_predict": 600},
            },
        )
        resp.raise_for_status()
        return resp.json()["response"]


def _extract_json(text: str) -> dict:
    """Extract first JSON object from LLM response."""
    # Try direct parse first
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass
    # Find JSON block in markdown code fences or bare
    match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if match:
        return json.loads(match.group(1))
    match = re.search(r"(\{.*\})", text, re.DOTALL)
    if match:
        return json.loads(match.group(1))
    raise ValueError("No valid JSON found in LLM response")


async def generate_patient_summary(profile: PatientProfile) -> str:
    """Generate a 5-line clinical summary for the doctor."""
    prompt = SUMMARY_PROMPT.format(profile=_profile_text(profile))
    return await _ollama_complete(prompt)


async def get_diagnosis(
    profile: PatientProfile, transcript: str, language: str = "English"
) -> dict:
    """Return differential diagnoses, investigations, patient reply, red flags."""
    prompt = DIAGNOSIS_PROMPT.format(
        profile=_profile_text(profile),
        transcript=transcript,
        language=language,
    )
    raw = await _ollama_complete(prompt)
    try:
        result = _extract_json(raw)
    except (ValueError, json.JSONDecodeError):
        # Graceful fallback
        result = {
            "diagnoses": [{"condition": "Unable to determine", "likelihood": "Unknown", "reasoning": raw[:200]}],
            "investigations": ["Consult treating physician"],
            "reply": raw[:300],
            "red_flags": [],
        }
    return result


async def get_treatment_plan(
    profile: PatientProfile, diagnosis: str, language: str = "English"
) -> dict:
    """Return a simulated basic treatment plan."""
    prompt = TREATMENT_PROMPT.format(
        profile=_profile_text(profile),
        diagnosis=diagnosis,
        language=language,
    )
    raw = await _ollama_complete(prompt)
    try:
        result = _extract_json(raw)
    except (ValueError, json.JSONDecodeError):
        result = {
            "medications": [],
            "lifestyle": ["Please consult your doctor for a treatment plan."],
            "follow_up": "As advised by doctor",
            "disclaimer": "AI-generated suggestion only. Doctor review required.",
        }
    return result
