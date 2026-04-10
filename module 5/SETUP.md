# Module 5 — Setup Guide

Module 5 builds on Modules 3 and 4. Complete those setups first:
- [Module 3 Setup](../module%203/SETUP.md)
- [Module 4 Setup](../module%204/SETUP.md)

Module 5 adds **no new Python packages** — all dependencies are already in `requirements.txt`.

---

## Step 1 — Pull the latest code

```bash
cd medical-agent
git pull origin master
```

---

## Step 2 — Start the backend

```bash
cd backend
py -3 main.py        # Windows
python main.py       # Mac / Linux
```

Verify Module 5 routes:

```bash
curl http://localhost:8001/aftercare/medication/TEST \
  -H "x-api-key: your-secret-key"
```

Expected: `{"patient_id": "TEST", "medications": []}`

---

## Step 3 — Start the mobile app

```bash
cd mobile
npx expo start
```

The bottom nav now has a **Care** tab (🏠) — tap it to open Module 5.

---

## Step 4 — Using Module 5 in the App

### Meds tab (5.1)
1. Enter medication name, dose, frequency, and times (comma-separated HH:MM).
2. Tap **Add Reminder** — the medication appears in the schedule below.
3. Tap **Mark Dose Taken Now** after taking a dose to log it with a timestamp.
4. Tap ✕ to remove a medication.

### Follow-up tab (5.2)
1. **AI Suggestion** — Enter the patient's diagnosis and tap **Get AI Suggestion** for a recommended follow-up interval, reason, and warning signs.
2. **Book Appointment** — Fill in doctor name, department, date (YYYY-MM-DD), and time (HH:MM), then tap **Book Appointment**.
3. Tap **Refresh** to see all booked appointments with their status.

### Feedback tab (5.3)
1. Rate all 4 categories using the star buttons (1–5).
2. Add optional comments.
3. Tap **Submit Feedback** — a thank-you screen confirms submission.

### Wellness tab (5.4)
1. Enter the patient's conditions (comma-separated, e.g. `Diabetes Type 2, Hypertension`).
2. Tap **Generate Wellness Plan** — the AI returns categorised advice for Diet, Exercise, Lifestyle, Avoid, and Self-Monitoring.

### Track tab (5.5)
1. **Vitals** — Enter any measured vitals (leave unknown fields empty), tap **Log Vitals**.
2. View the mini bar chart for BP and glucose trends over the last 14 readings.
3. **Symptom Diary** — Enter symptoms (comma-separated), set a severity level (1–10), tap **Log Symptoms**.

---

## API Quick Reference

### Add a medication
```bash
curl -X POST http://localhost:8001/aftercare/medication \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "A3F2B1",
    "name": "Amlodipine",
    "dose": "5mg",
    "frequency": "OD",
    "times": ["08:00"],
    "duration_days": 30
  }'
```

### Mark dose taken
```bash
curl -X PUT http://localhost:8001/aftercare/medication/MED_ID/taken \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"date": "2026-04-11", "time": "08:05"}'
```

### Book follow-up
```bash
curl -X POST http://localhost:8001/aftercare/appointment \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "A3F2B1",
    "doctor_name": "Dr. Ramesh Kumar",
    "department": "Endocrinology",
    "date": "2026-04-25",
    "time": "10:30"
  }'
```

### AI follow-up suggestion
```bash
curl -X POST http://localhost:8001/aftercare/appointment/suggest \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"patient_id": "A3F2B1", "diagnosis": "Hypertension Stage 2"}'
```

### Submit feedback
```bash
curl -X POST http://localhost:8001/aftercare/feedback \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "A3F2B1",
    "overall_rating": 5,
    "doctor_rating": 5,
    "waiting_time_rating": 3,
    "app_experience_rating": 4,
    "comments": "Very helpful app. Doctor was excellent."
  }'
```

### Generate wellness plan
```bash
curl -X POST http://localhost:8001/aftercare/wellness \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"patient_id": "A3F2B1", "conditions": ["Diabetes Type 2", "Obesity"], "language": "English"}'
```

### Log vitals
```bash
curl -X POST http://localhost:8001/aftercare/vitals \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"patient_id": "A3F2B1", "systolic_bp": 132, "diastolic_bp": 84, "glucose": 128, "weight_kg": 71.0}'
```

---

## Data Persistence

All Module 5 data is stored in `backend/data/aftercare_data.json`:

```json
{
  "medications": { "MED_ID": { ... } },
  "appointments": { "APPT_ID": { ... } },
  "feedback": { "PATIENT_ID": [ ... ] },
  "vitals": { "PATIENT_ID": [ ... ] },
  "symptoms": { "PATIENT_ID": [ ... ] }
}
```

Back up this file between development sessions.

---

## Troubleshooting

**Wellness plan is slow** — The Ollama LLM call takes 15–30 seconds. A fallback plan with generic advice is returned if it times out.

**AI suggestion returns generic response** — Meditron/mistral may not always produce valid JSON. The system automatically falls back to a sensible default (2-week follow-up).

**Medication not found error** — Medication IDs are 8-character uppercase codes. Copy them from the Add Medication response or the Refresh list.

**Vitals chart not showing** — The mini chart appears only after at least one vitals entry is logged for the patient.
