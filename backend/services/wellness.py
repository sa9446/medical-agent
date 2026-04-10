"""Module 5.4 — AI Wellness Plan generator via Ollama."""
import os
import json
import re
import httpx

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "meditron")

WELLNESS_PROMPT = """You are a health wellness AI. Given the patient's conditions, generate a practical wellness plan.

Patient Conditions: {conditions}
Language: {language}

Return ONLY valid JSON (no markdown, no extra text):
{{
  "diet": [
    "specific dietary advice 1",
    "specific dietary advice 2",
    "specific dietary advice 3"
  ],
  "exercise": [
    "specific exercise recommendation 1",
    "specific exercise recommendation 2"
  ],
  "lifestyle": [
    "lifestyle tip 1",
    "lifestyle tip 2"
  ],
  "avoid": [
    "thing to avoid 1",
    "thing to avoid 2"
  ],
  "monitoring": [
    "what to self-monitor 1",
    "what to self-monitor 2"
  ],
  "summary": "One sentence overall wellness message in {language}",
  "disclaimer": "This is general AI-generated wellness advice. Consult your doctor for personalised clinical guidance."
}}

Rules:
- Be specific to the conditions listed
- Use simple, clear language the patient can understand
- If language is not English, translate the string values (not keys) to that language
- 3–4 items per category maximum"""

FOLLOWUP_PROMPT = """You are a clinical AI assistant. Based on the diagnosis below, recommend a follow-up interval.

Diagnosis: {diagnosis}
Language: {language}

Return ONLY valid JSON:
{{
  "recommended_interval": "e.g. 2 weeks / 1 month / 3 months",
  "reason": "One sentence explaining why this interval",
  "warning_signs": ["symptom that should trigger an earlier visit", "another warning sign"],
  "reply": "Patient-facing message about their follow-up in {language}"
}}"""


def _extract_json(text: str) -> dict:
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass
    match = re.search(r"(\{.*\})", text, re.DOTALL)
    if match:
        return json.loads(match.group(1))
    raise ValueError("No JSON found in LLM response")


async def _ollama(prompt: str) -> str:
    async with httpx.AsyncClient(timeout=90.0) as client:
        resp = await client.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {"temperature": 0.3, "num_predict": 500},
            },
        )
        resp.raise_for_status()
        return resp.json()["response"]


async def generate_wellness_plan(conditions: list[str], language: str = "English") -> dict:
    conditions_str = ", ".join(conditions) if conditions else "General health"
    prompt = WELLNESS_PROMPT.format(conditions=conditions_str, language=language)
    raw = await _ollama(prompt)
    try:
        return _extract_json(raw)
    except Exception:
        return {
            "diet": ["Eat a balanced diet with plenty of vegetables and fruits.", "Reduce processed foods and excess sugar.", "Stay hydrated — drink 8 glasses of water daily."],
            "exercise": ["30 minutes of moderate walking daily.", "Gentle stretching exercises in the morning."],
            "lifestyle": ["Get 7–8 hours of sleep each night.", "Manage stress through breathing exercises or meditation."],
            "avoid": ["Smoking and alcohol.", "Prolonged sitting — take breaks every hour."],
            "monitoring": ["Check your vitals weekly and log them in the app.", "Note any new symptoms in your symptom diary."],
            "summary": "Focus on consistent healthy habits to support your recovery.",
            "disclaimer": "This is general AI-generated wellness advice. Consult your doctor for personalised clinical guidance.",
        }


async def suggest_followup(diagnosis: str, language: str = "English") -> dict:
    prompt = FOLLOWUP_PROMPT.format(diagnosis=diagnosis, language=language)
    raw = await _ollama(prompt)
    try:
        return _extract_json(raw)
    except Exception:
        return {
            "recommended_interval": "2 weeks",
            "reason": "Standard follow-up to review recovery progress.",
            "warning_signs": ["Worsening symptoms", "New or severe pain", "Fever above 101°F"],
            "reply": "Please book a follow-up appointment in 2 weeks to check your progress.",
        }
