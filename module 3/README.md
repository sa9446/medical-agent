# Module 3 — OPD Core AI Assistant

This folder marks the Module 3 implementation of the MediAssist AI OPD system.

## Features Implemented

| Feature | Status | Files |
|---|---|---|
| 3.1 AI Summarised Patient History | ✅ Implement Now | `backend/routes/consultation.py`, `backend/services/consultation.py` |
| 3.2 Voice-to-Text (Tamil/Hindi/English) | ✅ Implement Now | `backend/routes/voice.py`, `mobile/src/screens/ConsultationScreen.tsx` |
| 3.3 AI Diagnostic Decision Support | ✅ Implement Now | `backend/services/consultation.py`, `backend/prompts/consultation.py` |
| 3.4 Regional Language Voice Assistant | ✅ Implement Now | `backend/services/tts.py` (Tamil/Hindi/English TTS) |
| 3.5 Automated Treatment Plan Suggestion | 🟡 Simulated | `backend/routes/consultation.py` → `/consultation/treatment` |
| 3.6 Clinical Decision Notes to EHR | 🟡 Simulated | `backend/services/patient_store.py` (Firestore-ready) |
| 3.7 Instant Referral Generation | 🟡 Simulated | `backend/services/referral.py` (fpdf2 PDF) |

## New Backend Files

```
backend/
├── models/
│   └── patient.py              # Patient profile + request schemas
├── prompts/
│   └── consultation.py         # LLM prompts for summary/diagnosis/treatment
├── routes/
│   └── consultation.py         # 7 new API endpoints
├── services/
│   ├── consultation.py         # AI logic (Ollama/meditron)
│   ├── patient_store.py        # In-memory patient DB with JSON persistence
│   └── referral.py             # PDF referral generator (fpdf2)
└── data/
    └── patients.json           # Persisted patient records (auto-created)
```

## New Mobile Files

```
mobile/src/
├── screens/
│   ├── ConsultationScreen.tsx  # Main Module 3 UI (5 tabs)
│   └── PatientProfileScreen.tsx# Patient registration / lookup
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/consultation/patient` | Register new patient |
| GET | `/consultation/patient/{id}` | Fetch patient profile |
| PUT | `/consultation/patient/{id}` | Update patient profile |
| GET | `/consultation/patient/{id}/summary` | AI 5-line clinical brief (3.1) |
| POST | `/consultation/diagnose` | Differential diagnosis + investigations (3.3) |
| POST | `/consultation/treatment` | Simulated treatment plan (3.5) |
| POST | `/consultation/notes` | Save consultation notes to visit history (3.6) |
| POST | `/consultation/referral/{id}` | Download referral PDF (3.7) |

## Languages Supported

| Language | STT Locale | TTS Voice |
|---|---|---|
| English | `en-US` | `en-US-JennyNeural` |
| Hindi | `hi-IN` | `hi-IN-SwaraNeural` |
| Tamil | `ta-IN` | `ta-IN-PallaviNeural` |

## Running

```bash
# Backend (port 8001)
cd backend
py -3 main.py

# Mobile
cd mobile
npx expo start
```
