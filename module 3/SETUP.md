# Module 3 — Setup Guide

## Requirements

| Tool | Version | Purpose |
|---|---|---|
| Python | 3.10+ | Backend runtime |
| Ollama | Latest | Local AI model (meditron / mistral) |
| Node.js | 18+ | Mobile app |
| Expo Go | Latest | Run mobile app on phone |

---

## Step 1 — Clone the repo

```bash
git clone https://github.com/sa9446/medical-agent.git
cd medical-agent
```

---

## Step 2 — Set up Ollama

Download Ollama from https://ollama.com and install it. Then pull the medical model:

```bash
ollama pull meditron
```

If meditron is unavailable, use mistral as a fallback:

```bash
ollama pull mistral
```

Start the Ollama server (runs on port 11434 by default):

```bash
ollama serve
```

---

## Step 3 — Backend

```bash
cd backend
pip install -r requirements.txt
```

Create your `.env` file:

```bash
cp .env.example .env
```

Edit `.env`:

```env
INTERNAL_API_KEY=your-secret-key      # Any string — must match the mobile app
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=meditron                 # or mistral

# Optional TTS voice overrides
TTS_VOICE_EN=en-US-JennyNeural
TTS_VOICE_HI=hi-IN-SwaraNeural
TTS_VOICE_TA=ta-IN-PallaviNeural
```

Start the backend:

```bash
py -3 main.py        # Windows
python main.py       # Mac / Linux
```

The API runs on **http://0.0.0.0:8001**  
Swagger UI: **http://localhost:8001/docs**

---

## Step 4 — Mobile App

```bash
cd mobile
npm install
```

Find your PC's local IP address:

```bash
# Windows
ipconfig

# Mac / Linux
ifconfig
```

Edit `mobile/src/services/api.ts`:

```ts
const BACKEND_URL = "http://192.168.X.X:8001";  // your PC's local IP
const API_KEY = "your-secret-key";               // same as INTERNAL_API_KEY in .env
```

Start Expo:

```bash
npx expo start
```

Scan the QR code with the **Expo Go** app on your phone (iOS or Android).

---

## Step 5 — Test Module 3

Once both servers are running:

1. Open the app → tap the **OPD** tab (💊)
2. Register a patient — fill in details, tap **Register**
3. Note the 6-character **Patient ID** shown in the confirmation
4. Use the 5 tabs: **Summary → Diagnose → Treatment → Notes → Referral**

### Quick API test (optional)

```bash
# Register a patient
curl -X POST http://localhost:8001/consultation/patient \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Patient","age":40,"gender":"Male","known_conditions":["Diabetes"],"allergies":["Penicillin"],"current_medications":["Metformin 500mg"]}'

# Generate summary (replace PATIENT_ID with returned id)
curl http://localhost:8001/consultation/patient/PATIENT_ID/summary \
  -H "x-api-key: your-secret-key"
```

---

## Module 3 API Endpoints

| Method | Endpoint | Feature |
|---|---|---|
| POST | `/consultation/patient` | Register patient |
| GET | `/consultation/patient/{id}` | Get profile |
| PUT | `/consultation/patient/{id}` | Update profile |
| GET | `/consultation/patient/{id}/summary` | AI clinical brief (3.1) |
| POST | `/consultation/diagnose` | Differential diagnosis (3.3) |
| POST | `/consultation/treatment` | Treatment plan (3.5) |
| POST | `/consultation/notes` | Save notes (3.6) |
| POST | `/consultation/referral/{id}` | Referral PDF (3.7) |

---

## Troubleshooting

**"No module named meditron"** — run `ollama pull meditron` or set `OLLAMA_MODEL=mistral` in `.env`

**TTS audio silent on device** — the app falls back to device TTS if backend audio fails; this is expected behaviour

**Tamil / Hindi voice recognition fails** — install the language pack on your phone (iOS: Settings → General → Language & Region; Android: Settings → General Management → Language)

**Patient data lost after restart** — patient records are saved to `backend/data/patients.json`; keep this file between sessions

**Connection refused on mobile** — make sure phone and PC are on the same Wi-Fi, and use the PC's LAN IP (not `localhost`)
