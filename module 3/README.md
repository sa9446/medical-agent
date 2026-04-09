# Module 3 — OPD Core AI Assistant

> Part of the **MediAssist AI** OPD Workflow System  
> Stack: FastAPI (Python) + Expo React Native  
> AI Model: Ollama (meditron-7b / mistral) + edge-tts neural voices

---

## What This Module Does

Module 3 is the core of the OPD system — it sits between patient registration (Module 2) and lab results (Module 4). It gives the doctor an AI-powered clinical co-pilot during the consultation.

| # | Feature | Status |
|---|---|---|
| 3.1 | AI Summarised Patient History | ✅ Fully implemented |
| 3.2 | Voice-to-Text Transcription (Tamil / Hindi / English) | ✅ Fully implemented |
| 3.3 | AI Diagnostic Decision Support | ✅ Fully implemented |
| 3.4 | Regional Language Voice Assistant (TTS) | ✅ Fully implemented |
| 3.5 | Automated Treatment Plan Suggestion | 🟡 Simulated (basic AI) |
| 3.6 | Clinical Decision Notes to EHR | 🟡 Simulated (local JSON store) |
| 3.7 | Instant Referral Letter Generation | 🟡 Simulated (PDF download) |

---

## Prerequisites

### 1. Ollama + AI Model

Install [Ollama](https://ollama.com) and pull the medical model:

```bash
ollama pull meditron
# If meditron is unavailable on your machine, use mistral as fallback:
ollama pull mistral
```

### 2. Python 3.10+

Check your version:
```bash
python --version
```

### 3. Node.js 18+ and Expo CLI

```bash
node --version
npm install -g expo-cli eas-cli
```

---

## Backend Setup

All backend code lives in `../backend/`.

### Step 1 — Install dependencies

```bash
cd backend
pip install -r requirements.txt
```

Key packages added for Module 3:
- `fpdf2` — PDF referral letter generation
- `edge-tts` — Free Microsoft neural TTS (Tamil, Hindi, English)
- `httpx` — Async HTTP calls to Ollama

### Step 2 — Configure environment

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Open `.env` and set:

```env
INTERNAL_API_KEY=your-secret-key-here   # Used by mobile app to authenticate
OLLAMA_BASE_URL=http://localhost:11434   # Default Ollama address
OLLAMA_MODEL=meditron                   # or mistral

# Optional: override TTS voices
TTS_VOICE_EN=en-US-JennyNeural
TTS_VOICE_HI=hi-IN-SwaraNeural
TTS_VOICE_TA=ta-IN-PallaviNeural
```

### Step 3 — Start the backend

```bash
cd backend
py -3 main.py        # Windows
# or
python main.py       # Mac / Linux
```

Server starts on **http://0.0.0.0:8001**

Interactive API docs: **http://localhost:8001/docs**

### Step 4 — Verify Module 3 endpoints are live

```bash
curl http://localhost:8001/health
```

Expected response:
```json
{"status": "ok", "model": "meditron"}
```

---

## Mobile App Setup

All mobile code lives in `../mobile/`.

### Step 1 — Install dependencies

```bash
cd mobile
npm install
```

### Step 2 — Set your backend IP

Find your PC's local IP:
```bash
# Windows
ipconfig

# Mac / Linux
ifconfig
```

Edit `mobile/src/services/api.ts`:

```ts
const BACKEND_URL = "http://192.168.X.X:8001";   // your PC's IP
const API_KEY = "your-secret-key-here";            // matches INTERNAL_API_KEY in .env
```

### Step 3 — Start Expo

```bash
cd mobile
npx expo start
```

Scan the QR code with the **Expo Go** app (iOS or Android), or press `w` for web preview.

---

## How to Use Module 3 in the App

1. Open the app and tap the **OPD** tab (💊) in the bottom nav.
2. **Register a new patient** — fill in name, age, gender, conditions, allergies, medications. Tap **Register**. You'll get a short Patient ID (e.g. `A3F2B1`) — save it for return visits.
3. Use the **5 tabs** in the consultation screen:

| Tab | What it does |
|---|---|
| **Summary** | Tap "Generate Summary" — AI reads the patient profile and produces a 5-line clinical brief for the doctor. Tap "Read Aloud" to hear it spoken. |
| **Diagnose** | Hold the mic button and describe symptoms in English, Hindi, or Tamil. Tap "Analyse Symptoms" to get a ranked differential diagnosis list, investigation suggestions, and a patient-facing explanation spoken aloud in their language. |
| **Treatment** | After running diagnosis and tapping a condition to select it, tap "Generate Treatment Plan" for AI-suggested medications, lifestyle advice, and follow-up timing. |
| **Notes** | Type or auto-fill the chief complaint, diagnosis, and free-text doctor notes. Tap "Save to Patient Record" — the visit is appended to the patient's history. |
| **Referral** | Enter the specialist department and reason, then tap "Generate Referral PDF" to download a formatted referral letter. |

---

## API Reference

All endpoints require the `x-api-key` header matching `INTERNAL_API_KEY`.

### Patient Profile

```
POST   /consultation/patient              Register new patient → returns patient_id
GET    /consultation/patient/{id}         Fetch full profile + visit history
PUT    /consultation/patient/{id}         Update patient profile
```

**Register patient request body:**
```json
{
  "name": "Priya Sharma",
  "age": 34,
  "gender": "Female",
  "blood_group": "B+",
  "phone": "+91 9876543210",
  "known_conditions": ["Diabetes Type 2"],
  "allergies": ["Penicillin"],
  "current_medications": ["Metformin 500mg"]
}
```

### Feature Endpoints

```
GET    /consultation/patient/{id}/summary     3.1 — AI 5-line clinical brief
POST   /consultation/diagnose                 3.3 — Differential diagnosis
POST   /consultation/treatment               3.5 — Treatment plan suggestion
POST   /consultation/notes                   3.6 — Save consultation to EHR
POST   /consultation/referral/{id}           3.7 — Download referral PDF
```

**Diagnose request body:**
```json
{
  "patient_id": "A3F2B1",
  "transcript": "Patient reports fever for 3 days, headache, body ache",
  "language": "English"
}
```

**Diagnose response:**
```json
{
  "diagnoses": [
    {"condition": "Viral Fever", "likelihood": "High", "reasoning": "..."},
    {"condition": "Dengue", "likelihood": "Medium", "reasoning": "..."}
  ],
  "investigations": ["CBC with differential", "Dengue NS1 antigen", "Peripheral smear"],
  "reply": "Your symptoms suggest a viral infection. We will run some blood tests to confirm.",
  "red_flags": ["Platelet count must be monitored"],
  "audio_base64": "..."
}
```

---

## File Structure

```
backend/
├── models/
│   └── patient.py              Pydantic schemas for all Module 3 data
├── prompts/
│   └── consultation.py         LLM prompts (summary / diagnosis / treatment)
├── routes/
│   └── consultation.py         All 7 Module 3 API routes
├── services/
│   ├── consultation.py         AI logic — calls Ollama, parses JSON responses
│   ├── patient_store.py        In-memory store with patients.json persistence
│   ├── referral.py             fpdf2 PDF referral letter generator
│   └── tts.py                  Multi-language TTS (Tamil / Hindi / English)
└── data/
    └── patients.json           Auto-created on first patient registration

mobile/src/
├── screens/
│   ├── ConsultationScreen.tsx  Main Module 3 UI — 5 tabs
│   └── PatientProfileScreen.tsx Patient registration and ID lookup
└── services/
    └── api.ts                  All API calls including Module 3 endpoints
```

---

## Languages Supported

| Language | Voice Recognition Locale | TTS Voice (edge-tts) |
|---|---|---|
| English | `en-US` | `en-US-JennyNeural` |
| Hindi | `hi-IN` | `hi-IN-SwaraNeural` |
| Tamil | `ta-IN` | `ta-IN-PallaviNeural` |

The language selector at the top of the consultation screen controls all three: voice input locale, AI response language, and TTS voice used to speak back to the patient.

---

## Simulated vs Real Features

| Feature | What the simulation does | What the real version would need |
|---|---|---|
| 3.5 Treatment Plan | AI suggests basic first-line medications | Doctor-verified protocol database, licensed physician review |
| 3.6 Notes / EHR | Saves visit records to local `patients.json` | Bidirectional sync with hospital EHR (HL7 FHIR) |
| 3.7 Referral PDF | Generates a downloadable PDF | Electronic transmission to specialist's system |

---

## Troubleshooting

**Ollama not responding**
```bash
# Check Ollama is running
ollama list
# Start it if needed
ollama serve
```

**TTS audio not playing on device**
- The app falls back to the device's built-in `expo-speech` if backend TTS fails.
- Ensure the device and PC are on the same Wi-Fi network.

**Voice recognition not starting**
- Grant microphone permission when prompted.
- Make sure the selected language (`hi-IN`, `ta-IN`) is installed on the device (Settings → General → Language & Region on iOS).

**Patient ID not found**
- Patient IDs are stored in `backend/data/patients.json`. If the backend was restarted and that file was deleted, IDs will be lost.
- Always back up `patients.json` between sessions during development.
