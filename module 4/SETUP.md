# Module 4 — Setup Guide

Module 4 builds on top of Module 3. Complete the [Module 3 setup](../module%203/SETUP.md) first before following these steps.

---

## Prerequisites

Same as Module 3:
- Python 3.10+, Ollama running, Node.js 18+, Expo Go on phone

Module 4 adds **no new Python packages** — everything it needs is already in `requirements.txt`.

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

Verify Module 4 routes are live:

```bash
curl http://localhost:8001/lab/tests -H "x-api-key: your-secret-key"
```

Expected: a JSON list of 27 test names.

---

## Step 3 — Start the mobile app

```bash
cd mobile
npx expo start
```

The bottom nav now has a **Lab** tab (🧪). Tap it to open Module 4.

---

## Step 4 — Using Module 4 in the app

### Order tab
1. Enter a Patient ID (registered in Module 3), or register a new patient.
2. Search for tests and tap to select them (e.g. Hemoglobin, Glucose, Platelets).
3. Add optional notes and tap **Place Lab Order**.

### Track tab
1. Tap **Refresh Orders** to load the patient's orders.
2. Tap **Advance →** to move the order to the next pipeline stage:
   - Order Placed → Sample Collected → Processing → Results Ready

### Results tab
1. Search and add tests, enter the numeric values.
2. Tap **Analyse Results** — the AI returns a colour-coded report:
   - 🟢 Green = Normal
   - 🟡 Yellow = Abnormal (outside reference range)
   - 🔴 Red = Critical (dangerous threshold crossed)
3. Scroll down to see the **AI Interpretation** in plain language.

### Alerts tab
1. A notification is created automatically each time results are submitted.
2. Critical results show a red card.
3. Tap any notification to mark it as read.

---

## API Quick Reference

All requests need the `x-api-key` header.

### Place a lab order
```bash
curl -X POST http://localhost:8001/lab/order \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"patient_id":"A3F2B1","tests":["Hemoglobin","WBC","Platelets"]}'
```

### Advance order status
```bash
curl -X PUT http://localhost:8001/lab/order/ORDER_ID/status \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"status":"sample_collected"}'
```

Valid statuses (in order): `ordered` → `sample_collected` → `processing` → `results_ready`

### Submit lab results
```bash
curl -X POST http://localhost:8001/lab/results \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": "A3F2B1",
    "results": [
      {"test_name": "Hemoglobin", "value": 9.2},
      {"test_name": "Glucose (Fasting)", "value": 320},
      {"test_name": "Platelets", "value": 180}
    ]
  }'
```

### Get notification history
```bash
curl http://localhost:8001/lab/notifications/A3F2B1 \
  -H "x-api-key: your-secret-key"
```

---

## Data Persistence

Module 4 stores all data in `backend/data/lab_data.json` (auto-created on first use):

```json
{
  "orders": { "ORDER_ID": { ... } },
  "results": { "PATIENT_ID": [ ... ] },
  "notifications": { "PATIENT_ID": [ ... ] }
}
```

Back up this file between sessions during development to avoid losing data on restart.

---

## Troubleshooting

**"Order not found"** — Order IDs are case-sensitive 8-character codes (e.g. `A3F2B1`). Copy from the order response or Track tab.

**AI interpretation is slow** — The LLM call (Ollama) takes 10–30 seconds. The rule-based colour coding is instant. If Ollama times out, a fallback plain-text summary is returned automatically.

**Lab tab shows no orders after refresh** — Make sure the Patient ID entered on the Lab screen matches the one used when placing the order.

**`lab_data.json` not created** — The `backend/data/` folder is created automatically. If there's a permission error, create it manually: `mkdir backend/data`.
