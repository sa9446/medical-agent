# Module 5 — After Hospital: Recovery & Follow-up

> Part of the **MediAssist AI** OPD Workflow System  
> This is the final module — it supports the patient after they leave the hospital.

---

## What This Module Does

| # | Feature | Status |
|---|---|---|
| 5.1 | Automated Medication Reminders | ✅ Fully implemented |
| 5.2 | Follow-up Appointment Scheduling + AI Timing Suggestion | ✅ Fully implemented |
| 5.3 | Post-Visit Feedback Survey | ✅ Fully implemented |
| 5.4 | Personalised AI Wellness Plan | 🟡 Simulated (AI tips) |
| 5.5 | Long-Term Vitals & Symptom Tracking | 🟡 Simulated (manual log + chart) |

---

## Feature Details

### 5.1 — Medication Reminders
- Add medications with name, dose, frequency (OD/BD/TDS/QDS), and specific times
- Multi-medication support — unlimited reminders per patient
- Mark dose as taken with timestamp logging
- Taken count shown per day

### 5.2 — Follow-up Appointments
- Book appointments with doctor name, department, date, and time
- **AI Follow-up Suggestion** — enter a diagnosis and the AI recommends the optimal follow-up interval with reasoning and warning signs
- Appointment status tracking (scheduled / completed / cancelled)

### 5.3 — Feedback Survey
- 5-question post-visit survey (4 star ratings + comments)
- Ratings: Overall experience, Doctor, Waiting time, App experience
- Average rating auto-calculated and stored

### 5.4 — Wellness Plan (Simulated)
- Enter patient conditions (e.g. Diabetes, Hypertension)
- AI generates personalised plan across 5 categories: Diet, Exercise, Lifestyle, Avoid, Self-Monitoring
- Responses in English, Hindi, or Tamil

### 5.5 — Vitals & Symptom Tracking (Simulated)
- Log BP, glucose, weight, heart rate, temperature
- Mini bar chart for BP and glucose trends (last 14 readings)
- Symptom diary with severity scale (1–10)
- All data persisted in `backend/data/aftercare_data.json`

---

## New Files

```
backend/
├── models/
│   └── aftercare.py            Pydantic schemas for all Module 5 data
├── routes/
│   └── aftercare.py            15 API endpoints
├── services/
│   ├── aftercare_store.py      In-memory + JSON persistence
│   └── wellness.py             AI wellness plan + follow-up suggestion (Ollama)
└── data/
    └── aftercare_data.json     Auto-created — stores meds, appointments, feedback, vitals

mobile/src/
└── screens/
    └── AftercareScreen.tsx     Module 5 UI — 5 tabs
```

---

## API Endpoints

All endpoints require `x-api-key` header.

### Medications (5.1)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/aftercare/medication` | Add medication reminder |
| GET | `/aftercare/medication/{patient_id}` | Get medication schedule |
| PUT | `/aftercare/medication/{med_id}/taken` | Mark dose taken |
| DELETE | `/aftercare/medication/{med_id}` | Remove medication |

### Appointments (5.2)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/aftercare/appointment` | Book follow-up |
| GET | `/aftercare/appointment/{patient_id}` | Get appointments |
| PUT | `/aftercare/appointment/{appt_id}/status` | Update status |
| POST | `/aftercare/appointment/suggest` | AI follow-up interval suggestion |

### Feedback (5.3)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/aftercare/feedback` | Submit survey |
| GET | `/aftercare/feedback/{patient_id}` | Get feedback history |

### Wellness (5.4)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/aftercare/wellness` | Get AI wellness plan |

### Vitals & Symptoms (5.5)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/aftercare/vitals` | Log vitals entry |
| GET | `/aftercare/vitals/{patient_id}` | Get vitals history |
| POST | `/aftercare/symptom` | Log symptom diary |
| GET | `/aftercare/symptom/{patient_id}` | Get symptom diary |

---

## Example Requests

### Add medication
```json
POST /aftercare/medication
{
  "patient_id": "A3F2B1",
  "name": "Metformin",
  "dose": "500mg",
  "frequency": "BD",
  "times": ["08:00", "20:00"],
  "duration_days": 30
}
```

### AI follow-up suggestion
```json
POST /aftercare/appointment/suggest
{
  "patient_id": "A3F2B1",
  "diagnosis": "Type 2 Diabetes with poor glycaemic control",
  "language": "English"
}
```
Response:
```json
{
  "recommended_interval": "2 weeks",
  "reason": "Blood sugar levels need close monitoring during medication titration.",
  "warning_signs": ["Glucose > 300 mg/dL", "Severe hypoglycaemia symptoms"],
  "reply": "Please come back in 2 weeks so we can check how well your medication is working."
}
```

### Wellness plan
```json
POST /aftercare/wellness
{
  "patient_id": "A3F2B1",
  "conditions": ["Diabetes Type 2", "Hypertension"],
  "language": "Tamil"
}
```

### Log vitals
```json
POST /aftercare/vitals
{
  "patient_id": "A3F2B1",
  "systolic_bp": 138,
  "diastolic_bp": 88,
  "glucose": 145,
  "weight_kg": 72.5
}
```

---

## Simulated vs Real

| Feature | Simulation | Production upgrade |
|---|---|---|
| 5.1 Medication reminders | Stored in JSON, mark taken manually | FCM/APNs push at scheduled times daily |
| 5.4 Wellness plan | AI-generated general advice | Physician-verified personalised plan |
| 5.5 Vitals tracking | Manual entry + View-based bar chart | IoT device auto-capture, predictive risk model |

---

## Complete App Navigation

After Module 5, the full app has 5 tabs:

| Tab | Icon | Module |
|---|---|---|
| Triage | 🩺 | Pre-hospital voice triage |
| OPD | 💊 | Module 3 — Consultation AI assistant |
| Lab | 🧪 | Module 4 — Lab results & orders |
| Care | 🏠 | Module 5 — Recovery & follow-up |
| Hospitals | 🏥 | Nearby hospital finder |
