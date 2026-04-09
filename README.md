# MediAssist AI — Voice Medical Triage Agent

Cross-platform voice agent (iOS, Android, Windows) backed by a local Python server running meditron LLM.

## Architecture

```
[Expo Mobile App] ──audio──► [FastAPI Backend]
                              ├── Whisper STT
                              ├── meditron-7b (Ollama)
                              ├── Google Places (hospitals)
                              └── Twilio (ambulance + SMS)
```

## Setup

### 1. Install Ollama + meditron

```bash
# Install Ollama: https://ollama.com
ollama pull meditron
# If meditron is unavailable, fallback:
ollama pull mistral
# Then set OLLAMA_MODEL=mistral in .env
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in your API keys in .env

pip install -r requirements.txt
py -3 main.py
# Runs on http://0.0.0.0:8001
```

### 3. Mobile App

```bash
cd mobile
npm install

# Install Expo CLI
npm install -g expo-cli eas-cli
```

Edit `src/services/api.ts`:
- Set `BACKEND_URL` to your PC's local IP (e.g., `http://192.168.1.100:8001`)
- Set `API_KEY` to match `INTERNAL_API_KEY` in your backend `.env`

```bash
# Run on device/simulator
npx expo start

# Press 'a' for Android emulator
# Press 'i' for iOS simulator (Mac only)
# Scan QR with Expo Go app on physical device
```

## API Keys Needed

| Service | Where to get | Cost |
|---|---|---|
| Google Places | console.cloud.google.com | Free tier: 200$/mo credit |
| Twilio | twilio.com | ~$1/mo + per-call cost |

## App Store Deployment

```bash
# Android (APK / Play Store)
eas build --platform android

# iOS (App Store) — requires Mac + Apple Developer account ($99/yr)
eas build --platform ios

# Windows (via Expo for Windows)
expo run:windows  # requires Windows + Visual Studio
```

## Triage Flow

1. User holds mic button → speaks symptoms
2. Whisper transcribes audio on backend
3. meditron asks follow-up questions (1 at a time)
4. After 3–6 turns, triage decision: EMERGENCY / URGENT / NON_URGENT
5. EMERGENCY → red banner appears → user confirms → Twilio dials ambulance

## Disclaimer

This is an AI assistant for triage assistance only. It does not replace professional medical advice or emergency services. Always call 911 directly in a life-threatening emergency.
