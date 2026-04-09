"""Medical LLM agent via Ollama."""
import os
import re
import httpx
from prompts.medical import SYSTEM_PROMPT, DISCLAIMER

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "meditron")

# In-memory session store: {session_id: [{"role": ..., "content": ...}]}
_sessions: dict[str, list[dict]] = {}


def get_history(session_id: str) -> list[dict]:
    if session_id not in _sessions:
        _sessions[session_id] = [{"role": "system", "content": SYSTEM_PROMPT}]
    return _sessions[session_id]


def clear_session(session_id: str) -> None:
    _sessions.pop(session_id, None)


def extract_triage(text: str) -> str | None:
    """Extract triage level from LLM response."""
    match = re.search(r"TRIAGE:\s*(EMERGENCY|URGENT|NON_URGENT)", text, re.IGNORECASE)
    return match.group(1).upper() if match else None


async def chat(session_id: str, user_message: str) -> dict:
    """
    Send user message to Ollama, return:
      {text, triage_level, full_history}
    """
    history = get_history(session_id)
    history.append({"role": "user", "content": user_message})

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            f"{OLLAMA_BASE_URL}/api/chat",
            json={
                "model": OLLAMA_MODEL,
                "messages": history,
                "stream": False,
                "options": {"temperature": 0.3, "num_predict": 300},
            },
        )
        resp.raise_for_status()
        data = resp.json()

    assistant_text: str = data["message"]["content"]
    history.append({"role": "assistant", "content": assistant_text})

    triage = extract_triage(assistant_text)
    # Remove the TRIAGE: tag from spoken response
    clean_text = re.sub(r"TRIAGE:\s*(EMERGENCY|URGENT|NON_URGENT)", "", assistant_text).strip()
    clean_text += DISCLAIMER

    return {
        "text": clean_text,
        "triage_level": triage,
    }
