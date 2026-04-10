"""
Module 4 — Lab result analysis.
Rule-based flagging against clinical normal ranges + LLM plain-language explanation.
"""
import os
import httpx

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "meditron")

# ── Normal ranges ─────────────────────────────────────────────────────────────
# Each entry: {min, max, unit, critical_low (optional), critical_high (optional)}
# None means no critical threshold in that direction.

NORMAL_RANGES: dict[str, dict] = {
    "Hemoglobin":         {"min": 12.0, "max": 17.5, "unit": "g/dL",    "crit_low": 7.0,  "crit_high": 20.0},
    "WBC":                {"min": 4.0,  "max": 11.0,  "unit": "10³/µL", "crit_low": 2.0,  "crit_high": 30.0},
    "Platelets":          {"min": 150,  "max": 400,   "unit": "10³/µL", "crit_low": 50,   "crit_high": 1000},
    "Glucose (Fasting)":  {"min": 70,   "max": 100,   "unit": "mg/dL",  "crit_low": 40,   "crit_high": 500},
    "Glucose (Random)":   {"min": 70,   "max": 140,   "unit": "mg/dL",  "crit_low": 40,   "crit_high": 500},
    "HbA1c":              {"min": 0,    "max": 5.7,   "unit": "%",      "crit_low": None, "crit_high": 9.0},
    "Creatinine":         {"min": 0.6,  "max": 1.2,   "unit": "mg/dL",  "crit_low": None, "crit_high": 10.0},
    "Urea":               {"min": 15,   "max": 40,    "unit": "mg/dL",  "crit_low": None, "crit_high": 200},
    "Sodium":             {"min": 135,  "max": 145,   "unit": "mEq/L",  "crit_low": 120,  "crit_high": 160},
    "Potassium":          {"min": 3.5,  "max": 5.0,   "unit": "mEq/L",  "crit_low": 2.5,  "crit_high": 6.5},
    "ALT (SGPT)":         {"min": 7,    "max": 56,    "unit": "U/L",    "crit_low": None, "crit_high": 500},
    "AST (SGOT)":         {"min": 10,   "max": 40,    "unit": "U/L",    "crit_low": None, "crit_high": 500},
    "Bilirubin Total":    {"min": 0.2,  "max": 1.2,   "unit": "mg/dL",  "crit_low": None, "crit_high": 15.0},
    "TSH":                {"min": 0.4,  "max": 4.0,   "unit": "mIU/L",  "crit_low": None, "crit_high": None},
    "Cholesterol Total":  {"min": 0,    "max": 200,   "unit": "mg/dL",  "crit_low": None, "crit_high": 300},
    "Triglycerides":      {"min": 0,    "max": 150,   "unit": "mg/dL",  "crit_low": None, "crit_high": 500},
    "HDL Cholesterol":    {"min": 40,   "max": 999,   "unit": "mg/dL",  "crit_low": 25,   "crit_high": None},
    "LDL Cholesterol":    {"min": 0,    "max": 100,   "unit": "mg/dL",  "crit_low": None, "crit_high": 190},
    "Uric Acid":          {"min": 3.5,  "max": 7.2,   "unit": "mg/dL",  "crit_low": None, "crit_high": 13.0},
    "CRP":                {"min": 0,    "max": 10,    "unit": "mg/L",   "crit_low": None, "crit_high": None},
    "D-Dimer":            {"min": 0,    "max": 0.5,   "unit": "mg/L",   "crit_low": None, "crit_high": None},
    "INR":                {"min": 0.8,  "max": 1.2,   "unit": "",       "crit_low": None, "crit_high": 3.5},
    "SpO2":               {"min": 95,   "max": 100,   "unit": "%",      "crit_low": 88,   "crit_high": None},
    "Temperature":        {"min": 97.0, "max": 99.5,  "unit": "°F",     "crit_low": 95.0, "crit_high": 104.0},
    "Systolic BP":        {"min": 90,   "max": 130,   "unit": "mmHg",   "crit_low": 70,   "crit_high": 180},
    "Diastolic BP":       {"min": 60,   "max": 85,    "unit": "mmHg",   "crit_low": 40,   "crit_high": 120},
    "Heart Rate":         {"min": 60,   "max": 100,   "unit": "bpm",    "crit_low": 40,   "crit_high": 150},
}

# Available tests catalog (for lab order screen)
LAB_TEST_CATALOG: list[str] = sorted(NORMAL_RANGES.keys())


def flag_result(test_name: str, value: float) -> dict:
    """
    Analyse a single test result.
    Returns: {test_name, value, unit, status, color, normal_range, is_critical, flag_message}
    status: "normal" | "low" | "high" | "critical_low" | "critical_high"
    color:  "green"  | "yellow" | "red"
    """
    ref = NORMAL_RANGES.get(test_name)
    if not ref:
        return {
            "test_name": test_name,
            "value": value,
            "unit": "",
            "status": "unknown",
            "color": "grey",
            "normal_range": "No reference range available",
            "is_critical": False,
            "flag_message": "",
        }

    unit = ref["unit"]
    low, high = ref["min"], ref["max"]
    crit_low = ref.get("crit_low")
    crit_high = ref.get("crit_high")

    # Build normal range string
    if high >= 900:
        range_str = f"> {low} {unit}"
    else:
        range_str = f"{low} – {high} {unit}"

    is_critical = False
    status = "normal"
    color = "green"
    flag = ""

    if crit_low is not None and value < crit_low:
        status, color, is_critical = "critical_low", "red", True
        flag = f"CRITICAL LOW — value {value} {unit} is dangerously below {crit_low} {unit}"
    elif crit_high is not None and value > crit_high:
        status, color, is_critical = "critical_high", "red", True
        flag = f"CRITICAL HIGH — value {value} {unit} is dangerously above {crit_high} {unit}"
    elif value < low:
        status, color = "low", "yellow"
        flag = f"Low — normal range is {range_str}"
    elif value > high:
        status, color = "high", "yellow"
        flag = f"High — normal range is {range_str}"

    return {
        "test_name": test_name,
        "value": value,
        "unit": unit,
        "status": status,
        "color": color,
        "normal_range": range_str,
        "is_critical": is_critical,
        "flag_message": flag,
    }


def analyse_results(results: list[dict]) -> dict:
    """
    Analyse a full set of lab results.
    Returns flagged list + summary counts.
    results: [{"test_name": str, "value": float, "unit": str}]
    """
    flagged = [flag_result(r["test_name"], r["value"]) for r in results]
    critical = [f for f in flagged if f["is_critical"]]
    abnormal = [f for f in flagged if f["status"] in ("low", "high")]
    normal = [f for f in flagged if f["status"] == "normal"]

    return {
        "results": flagged,
        "summary": {
            "total": len(flagged),
            "critical": len(critical),
            "abnormal": len(abnormal),
            "normal": len(normal),
        },
        "has_critical": len(critical) > 0,
        "critical_tests": [c["test_name"] for c in critical],
    }


async def generate_interpretation(flagged_results: list[dict]) -> str:
    """
    Use LLM to generate a plain-language interpretation of the lab results.
    Only called when there are abnormal/critical values.
    """
    abnormal = [r for r in flagged_results if r["status"] != "normal" and r["status"] != "unknown"]
    if not abnormal:
        return "All results are within normal limits. No abnormal values detected."

    result_lines = "\n".join(
        f"- {r['test_name']}: {r['value']} {r['unit']} ({r['status'].upper()}, normal: {r['normal_range']})"
        for r in abnormal
    )

    prompt = f"""You are a medical AI assistant. Explain the following abnormal lab results in simple,
plain language that a patient can understand. Be brief (3-5 sentences), clear, and reassuring but accurate.
Do NOT suggest specific medications. Do mention which results need urgent attention if any are critical.

Abnormal results:
{result_lines}

Plain-language explanation:"""

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.2, "num_predict": 200},
                },
            )
            resp.raise_for_status()
            return resp.json()["response"].strip()
    except Exception:
        # Fallback to rule-based summary
        critical = [r for r in abnormal if r["is_critical"]]
        if critical:
            names = ", ".join(r["test_name"] for r in critical)
            return (
                f"URGENT: The following values are at critical levels and require immediate medical attention: {names}. "
                "Please contact your doctor right away."
            )
        names = ", ".join(r["test_name"] for r in abnormal)
        return f"Some results are outside the normal range: {names}. Please discuss these with your doctor."
