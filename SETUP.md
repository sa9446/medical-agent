# MediAssist — Setup Guide (From Scratch)

## What You Need Before Starting

- Windows PC with at least 8GB RAM
- Python 3.11 ([download](https://www.python.org/downloads/release/python-3119/))
- Node.js 18+ ([download](https://nodejs.org))
- Ollama ([download](https://ollama.com))
- A smartphone with **Expo Go** installed (iOS App Store / Google Play)
- Your PC and phone on the **same WiFi network**

Optional (for hospital finder + ambulance call):
- Google Places API key
- Twilio account

---

## Step 1 — Clone the Repo

```bash
git clone https://github.com/sa9446/medical-agent.git
cd medical-agent
```

---

## Step 2 — Pull the Medical LLM

Make sure Ollama is installed and running, then pull the meditron model:

```bash
ollama pull meditron
```

> This is a 4GB download. It only needs to be done once.
> If meditron is unavailable, use `ollama pull mistral` and set `OLLAMA_MODEL=mistral` in your `.env` later.

---

## Step 3 — Set Up the Backend

### 3a. Install Python dependencies

```bash
cd backend
py -3.11 -m pip install -r requirements.txt
```

### 3b. Create your config file

```bash
copy .env.example .env
```

Open `.env` in any text editor and fill in the values:

```env
# Required — leave as-is for local dev
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=meditron

# Optional — needed for hospital finder
GOOGLE_PLACES_API_KEY=your_key_here

# Optional — needed for ambulance call + SMS
TWILIO_ACCOUNT_SID=your_sid_here
TWILIO_AUTH_TOKEN=your_token_here
TWILIO_FROM_NUMBER=+1xxxxxxxxxx
EMERGENCY_NUMBER=+1911

# Required — change this to any secret string
INTERNAL_API_KEY=change-this-secret-key
```

> You can skip Google/Twilio keys for now — voice chat and triage will still work without them.

### 3c. Find your PC's local IP address

```bash
ipconfig
```

Look for **IPv4 Address** under your WiFi adapter. It will look like `192.168.1.105`. Save this — you'll need it in Step 4.

### 3d. Start the backend

```bash
py -3.11 main.py
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8001
```

Test it's working by opening `http://localhost:8001/health` in your browser. You should see `{"status":"ok"}`.

---

## Step 4 — Set Up the Mobile App

### 4a. Install dependencies

```bash
cd ../mobile
npm install
```

### 4b. Set your backend URL

Open `mobile/src/services/api.ts` in a text editor.

Change line 4 to your PC's IP from Step 3c:

```ts
const BACKEND_URL = "http://192.168.1.105:8001";  // ← your PC's IP
```

Also make sure `API_KEY` on line 5 matches `INTERNAL_API_KEY` in your `.env`:

```ts
const API_KEY = "change-this-secret-key";  // ← must match .env
```

### 4c. Install Expo Go on your phone

- iPhone: search **Expo Go** in the App Store
- Android: search **Expo Go** in the Play Store

### 4d. Start the mobile app

```bash
npx expo start
```

A QR code will appear in your terminal. Scan it:
- **iPhone**: use the default Camera app
- **Android**: use the Expo Go app directly

The app will load on your phone.

---

## Step 5 — Test It

1. Make sure the backend is running (`py -3.11 main.py`)
2. Open the app on your phone
3. Press and hold the **mic button**
4. Say something like: *"I have chest pain and I'm sweating"*
5. Release — the AI will respond with a follow-up question
6. After a few exchanges it will give a triage decision

If it detects an **EMERGENCY**, a red banner appears with a button to dispatch an ambulance (requires Twilio to be configured).

---

## Getting API Keys (Optional)

### Google Places API (hospital finder)
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a project → Enable **Places API**
3. Go to Credentials → Create API Key
4. Paste into `.env` as `GOOGLE_PLACES_API_KEY`
5. Free tier gives $200/month credit — more than enough for personal use

### Twilio (ambulance call + SMS)
1. Sign up at [twilio.com](https://twilio.com) (free trial available)
2. Get a phone number from the Twilio console
3. Copy Account SID, Auth Token, and your Twilio number into `.env`
4. Note: on a free trial account you can only call verified numbers

---

## Building for App Store / Play Store

You'll need the EAS CLI:

```bash
npm install -g eas-cli
eas login
```

**Android (APK or Play Store):**
```bash
cd mobile
eas build --platform android
```

**iOS (App Store):**
```bash
eas build --platform ios
```
> Requires a Mac and an Apple Developer account ($99/year).

---

## Troubleshooting

**"Connection error" in the app**
- Make sure your phone and PC are on the same WiFi
- Check the IP in `api.ts` matches your PC's current IP (`ipconfig`)
- Confirm the backend is running and shows no errors

**"Model not found" error**
- Run `ollama list` to see installed models
- If meditron isn't listed, run `ollama pull meditron` again

**App won't load on phone**
- Make sure Expo Go is installed
- Try pressing `r` in the terminal to reload

**Ollama not responding**
- Open the Ollama desktop app or run `ollama serve` in a separate terminal
