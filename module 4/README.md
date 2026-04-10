# Module 4 — POST OPD: Lab Results

> Part of the **MediAssist AI** OPD Workflow System  
> Comes after Module 3 (Consultation) — handles lab orders, sample tracking, result analysis, and patient notifications.

---

## What This Module Does

Module 4 manages everything that happens after the doctor orders lab tests — from ordering to result interpretation.

| # | Feature | Status |
|---|---|---|
| 4.1 | AI-Flagged High-Risk Lab Results | ✅ Fully implemented |
| 4.2 | Push Notification with Test Interpretations | ✅ Fully implemented |
| 4.3 | Automated Lab Orders & Scheduling | 🟡 Simulated (list select) |
| 4.4 | Track Real-Time Sample Status | 🟡 Simulated (manual pipeline) |
| 4.5 | Centralized EHR Integration | 🟡 Simulated (local JSON store) |

---

## Feature Details

### 4.1 — AI-Flagged High-Risk Lab Results
- 27 common lab tests with clinical normal ranges built in
- Each result colour-coded: **Green** (normal) / **Yellow** (abnormal) / **Red** (critical)
- Critical threshold detection separate from abnormal range
- AI (Ollama/meditron) generates a plain-language explanation of all flagged results

### 4.2 — Notifications with Interpretations
- Notification created automatically when results are submitted
- Critical results trigger a red alert notification
- Full notification history viewable in the app
- Unread count shown on the Lab tab badge

### 4.3 — Lab Orders (Simulated)
- Doctor selects tests from a 27-test catalog
- Order stored with timestamp and patient ID
- Separate clinical notes field per order

### 4.4 — Sample Status Tracker (Simulated)
- 4-stage pipeline: `Order Placed → Sample Collected → Processing → Results Ready`
- Manually advanced in app (simulates real lab system updates)
- Full status history with timestamps per order

### 4.5 — Result History (Simulated EHR)
- All result sets stored per patient in `backend/data/lab_data.json`
- Retrievable via API for timeline view

---

## Lab Test Catalog (27 tests)

Hemoglobin, WBC, Platelets, Glucose (Fasting), Glucose (Random), HbA1c, Creatinine, Urea, Sodium, Potassium, ALT (SGPT), AST (SGOT), Bilirubin Total, TSH, Cholesterol Total, Triglycerides, HDL Cholesterol, LDL Cholesterol, Uric Acid, CRP, D-Dimer, INR, SpO2, Temperature, Systolic BP, Diastolic BP, Heart Rate

---

## New Files

```
backend/
├── models/
│   └── lab.py                  Pydantic schemas for lab requests
├── routes/
│   └── lab.py                  9 API endpoints for Module 4
├── services/
│   ├── lab_analysis.py         Normal ranges + AI flagging + interpretation
│   └── lab_store.py            In-memory store with lab_data.json persistence
└── data/
    └── lab_data.json           Auto-created — stores orders, results, notifications

mobile/src/
└── screens/
    └── LabScreen.tsx           Module 4 UI — 4 tabs (Order, Track, Results, Alerts)
```

---

## API Endpoints

All endpoints require `x-api-key` header.

| Method | Endpoint | Feature |
|---|---|---|
| GET | `/lab/tests` | Full test catalog |
| POST | `/lab/order` | Place lab order (4.3) |
| GET | `/lab/order/{patient_id}` | Patient's orders |
| PUT | `/lab/order/{order_id}/status` | Advance order status (4.4) |
| GET | `/lab/order/detail/{order_id}` | Single order detail |
| POST | `/lab/results` | Submit values + AI analysis (4.1) |
| GET | `/lab/results/{patient_id}` | Full result history (4.5) |
| GET | `/lab/notifications/{patient_id}` | Notification history (4.2) |
| PUT | `/lab/notifications/{patient_id}/{notif_id}/read` | Mark as read |

---

## Example: Submit Results

```bash
curl -X POST http://localhost:8001/lab/results \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "A3F2B1",
    "results": [
      {"test_name": "Hemoglobin", "value": 6.5},
      {"test_name": "Platelets", "value": 45},
      {"test_name": "Glucose (Fasting)", "value": 380}
    ]
  }'
```

Example response:
```json
{
  "result_id": "B2C4D1",
  "has_critical": true,
  "critical_tests": ["Hemoglobin", "Platelets", "Glucose (Fasting)"],
  "summary": {"total": 3, "critical": 3, "abnormal": 0, "normal": 0},
  "results": [
    {
      "test_name": "Hemoglobin",
      "value": 6.5,
      "unit": "g/dL",
      "status": "critical_low",
      "color": "red",
      "normal_range": "12.0 – 17.5 g/dL",
      "is_critical": true,
      "flag_message": "CRITICAL LOW — value 6.5 g/dL is dangerously below 7.0 g/dL"
    }
  ],
  "interpretation": "URGENT: Three values are at critical levels...",
  "notification": {"title": "CRITICAL Lab Results", "is_critical": true, ...}
}
```

---

## Simulated vs Real

| Feature | Simulation | Production upgrade |
|---|---|---|
| 4.3 Lab Orders | Stored in local JSON | Transmitted to Hospital Lab Information System |
| 4.4 Sample Tracking | Manually advanced in app | Real-time pull from lab analyser API |
| 4.5 EHR Integration | Local `lab_data.json` | Bidirectional sync with hospital EHR (HL7 FHIR) |
| Notifications | Stored in backend + shown in app | FCM/APNs push to patient's device |
