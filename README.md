# 🏥 SRM BioVault — Smart Hospital OPD Management System

A full-stack, AI-powered Outpatient Department (OPD) management system featuring real-time queue management, voice assistant with multilingual support, role-based dashboards, and seamless patient-doctor-lab workflows.

---

## 📋 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Quick Start](#-quick-start)
- [Environment Variables](#-environment-variables)
- [Roles & Demo Accounts](#-roles--demo-accounts)
- [Project Structure](#-project-structure)
- [API Routes](#-api-routes)
- [Mobile App](#-mobile-app-capacitor)
- [Deployment](#-deployment)
- [Testing](#-testing)

---

## ✨ Features

### 🤖 AI-Powered Assistant
- **Symptom Checker** — Patients describe symptoms in natural language; AI triages and suggests next steps
- **Voice Assistant** — Multilingual voice interaction using OpenAI Whisper (STT) and TTS
- **Wake Word Detection** — Browser-based wake word service with offline Vosk speech recognition
- **Consultation AI** — AI-generated consultation summaries and treatment suggestions
- **Wellness Plans** — Personalized post-visit wellness recommendations

### 🏥 OPD Management
- **Real-time Queue** — Live queue board with Socket.IO updates
- **Check-in Flow** — Streamlined patient check-in with vitals recording
- **OPD Traffic Dashboard** — Visual monitoring of department traffic and wait times
- **Appointment Booking** — Schedule and manage follow-up appointments
- **Consultation Room** — Doctor-patient consultation interface with AI assist

### 🔬 Lab & Diagnostics
- **Lab Dashboard** — Track lab orders, sample collection, and results
- **Sample Tracking** — QR-code based sample tracking with real-time status updates
- **Lab Results** — View and download lab reports
- **Vitals Entry & Kiosk** — Record vitals (BP, temperature, pulse, SpO2) via kiosk or manual entry

### 💊 Patient Care
- **Medication Reminders** — Track medications and set dosage reminders
- **Health Tracking** — Longitudinal health metrics with charts and trends
- **Follow-up Booking** — Easy post-visit follow-up scheduling
- **Notifications** — Real-time in-app notifications via WebSocket

### 👥 Role-Based Dashboards
| Role | Capabilities |
|------|-------------|
| **Patient** | Self-service check-in, view consultations, lab results, medications, health tracking |
| **Doctor** | Patient queue, consultation room, write prescriptions, lab orders |
| **Receptionist** | Register patients, manage queue, book appointments, assign doctors |
| **Lab Technician** | View lab orders, update sample status, enter results |

### 📱 Cross-Platform
- **Web App** — React SPA optimized for desktop and tablet
- **Mobile App** — Capacitor-based Android/iOS wrapper
- **Progressive Web App** — Service worker for offline support

---

## 🏗 Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Frontend  │────▶│     Backend      │────▶│  MongoDB Atlas  │
│  React/Vite │     │  Node/Express    │     │    (M0 Free)    │
│   Tailwind  │     │  Socket.IO       │     └─────────────────┘
│  Vercel     │     │  Render          │
└─────────────┘     └────────┬─────────┘
                             │
                    ┌────────▼─────────┐
                    │   OpenAI API     │
                    │  GPT / Whisper   │
                    │  / TTS           │
                    └──────────────────┘
```

| Service | Stack | Host |
|---------|-------|------|
| Frontend | React 19, Vite 8, Tailwind CSS 4 | Vercel |
| Backend | Node.js, Express 5, Socket.IO | Render |
| Database | MongoDB Atlas (M0) | MongoDB Cloud |
| AI | OpenAI GPT-5, Whisper, TTS | OpenAI API |
| Mobile | Capacitor 8 | Android Studio / Xcode |

---

## 🛠 Tech Stack

**Frontend**
- React 19 + Vite 8
- Tailwind CSS 4
- React Router DOM 7
- Chart.js + react-chartjs-2
- Framer Motion (animations)
- Socket.IO Client (real-time)
- Lucide React (icons)
- react-hook-form (forms)
- vosk-browser (offline speech recognition)

**Backend**
- Node.js (≥18) + Express 5
- Mongoose 9 (MongoDB ODM)
- Socket.IO 4 (real-time events)
- OpenAI SDK 6 (AI features)
- JWT + bcryptjs (authentication)
- Nodemailer (email notifications)
- Multer (file uploads)
- Tesseract.js (OCR for documents)
- QRCode generation

**DevOps**
- Docker (multi-stage build)
- Render Blueprints (`render.yaml`)
- Vercel (frontend hosting)
- Concurrently (local dev)

---

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) ≥ 18
- [MongoDB Atlas](https://cloud.mongodb.com/) account (free tier works)
- [OpenAI API key](https://platform.openai.com/) (optional, for AI features)

### 1. Clone the repository

```bash
git clone https://github.com/sa9446/medical-agent.git
cd medical-agent
```

### 2. Install dependencies

```bash
# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 3. Configure environment variables

```bash
# Backend
cp server/.env.example server/.env
# Edit server/.env with your MongoDB URI, JWT secret, etc.
```

### 4. Start development servers

```bash
# From project root — runs both backend and frontend concurrently
npm run dev
```

Or run them separately:

```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173)
cd client && npm run dev
```

### 5. Open in browser

- **Web Dashboard:** [http://localhost:5173](http://localhost:5173)
- **API:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## ⚙️ Environment Variables

### Server (`server/.env`)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `5000` | Server port |
| `NODE_ENV` | Yes | — | `production` or `development` |
| `MONGO_URI` | Yes | — | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | — | Secret for JWT token signing |
| `OPENAI_API_KEY` | No | — | OpenAI API key for AI features |
| `CLIENT_URL` | Yes | — | Frontend URL for CORS (e.g., `http://localhost:5173`) |
| `DEMO_MODE` | No | `false` | Set `true` to auto-seed demo data |
| `EMAIL_HOST` | No | `smtp.gmail.com` | SMTP host |
| `EMAIL_PORT` | No | `465` | SMTP port |
| `EMAIL_USER` | No | — | SMTP email address |
| `EMAIL_PASS` | No | — | SMTP app password |
| `OPENAI_MODEL_MEDICAL` | No | `gpt-5` | Model for medical consultations |
| `OPENAI_MODEL_ASSISTANT` | No | `gpt-5` | Model for voice assistant |
| `OPENAI_MODEL_STT` | No | `gpt-4o-transcribe` | Speech-to-text model |
| `OPENAI_MODEL_TTS` | No | `gpt-4o-mini-tts` | Text-to-speech model |
| `OPENAI_TTS_VOICE` | No | `alloy` | TTS voice preset |

### Client (`client/.env.production`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | Yes | Backend API URL |

---

## 👤 Roles & Demo Accounts

When `DEMO_MODE=true`, the following accounts are seeded automatically:

| Role | Email | Password |
|------|-------|----------|
| Patient | `rahul@patient.com` | `patient123` |
| Doctor | `dr.priya@smartopd.com` | `doctor123` |
| Receptionist | `reception@smartopd.com` | `reception123` |
| Lab Technician | `lab@smartopd.com` | `lab12345` |

---

## 📁 Project Structure

```
medical-agent/
├── client/                        # React frontend
│   ├── src/
│   │   ├── pages/                 # Route-level components
│   │   │   ├── auth/              # Login, Signup, OTP, Reset
│   │   │   ├── admin/             # User management, feedback
│   │   │   ├── Dashboard.jsx      # Patient dashboard
│   │   │   ├── DoctorPatients.jsx # Doctor's patient list
│   │   │   ├── ConsultationRoom.jsx
│   │   │   ├── LabDashboard.jsx
│   │   │   ├── ReceptionDashboard.jsx
│   │   │   └── ...                # 25+ page components
│   │   ├── assistant/             # Voice AI subsystem
│   │   │   ├── VoiceAssistant.jsx
│   │   │   ├── AssistantRuntime.js
│   │   │   ├── SpeechRecognitionService.js
│   │   │   ├── WakeWordService.js
│   │   │   └── VoiceOutputService.js
│   │   ├── components/            # Shared UI components
│   │   ├── context/               # React context (auth, etc.)
│   │   ├── lib/                   # API client, utils, hooks
│   │   ├── assets/                # Static assets
│   │   └── App.jsx                # Root router
│   ├── public/                    # PWA manifest, icons
│   ├── vite.config.js
│   └── package.json
│
├── server/                        # Node.js backend
│   ├── routes/                    # Express route handlers
│   │   ├── auth.js                # Login / signup / OTP
│   │   ├── appointment.js         # Appointment CRUD
│   │   ├── consultation.js        # Consultation management
│   │   ├── lab.js                 # Lab orders & results
│   │   ├── vitalsKiosk.js         # Vitals entry
│   │   ├── assistant.js           # AI assistant endpoints
│   │   ├── transcribe.js          # Speech-to-text
│   │   ├── tts.js                 # Text-to-speech
│   │   ├── wellness.js            # Wellness plans
│   │   ├── notification.js        # In-app notifications
│   │   ├── admin.js               # Admin operations
│   │   └── workflow.js            # OPD workflow engine
│   ├── models/                    # Mongoose schemas
│   │   ├── User.js, Patient.js, Appointment.js
│   │   ├── Consultation.js, LabResult.js
│   │   ├── Medication.js, Vitals.js
│   │   └── Notification.js, Feedback.js, WorkflowState.js
│   ├── services/                  # Business logic
│   │   ├── ai.js                  # OpenAI integration
│   │   ├── assistant/             # Unified assistant service
│   │   ├── otp.js, qr.js         # OTP & QR code generation
│   │   └── simulationEngine.js    # Demo data seeder
│   ├── middleware/
│   │   └── auth.js                # JWT verification
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   └── index.js                   # Entry point
│
├── scripts/                       # Validation & audit scripts
│   ├── ai-harness/                # AI evaluation harness
│   ├── assistant_health_check.js
│   └── assistant_multilingual_validation.js
│
├── tests-e2e/                     # Playwright E2E tests
│   └── tests/
│       ├── 01-auth.spec.js
│       ├── 02-patient-workflow.spec.js
│       ├── 03-reception-workflow.spec.js
│       ├── 04-doctor-workflow.spec.js
│       ├── 05-lab-workflow.spec.js
│       ├── 06-ai-assistant.spec.js
│       └── ...                    # 14 test suites
│
├── Dockerfile                     # Multi-stage Docker build
├── render.yaml                    # Render deployment blueprint
└── package.json                   # Root scripts (dev, build, start)
```

---

## 🌐 API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new account |
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/request-otp` | Request OTP for verification |
| POST | `/api/auth/verify-otp` | Verify OTP code |
| GET | `/api/auth/me` | Get current user profile |
| GET | `/api/health` | Health check |
| GET | `/api/health/diag` | Detailed diagnostics |
| POST | `/api/patients` | Register a patient |
| GET | `/api/patients` | List patients |
| POST | `/api/appointments` | Book appointment |
| GET | `/api/appointments` | List appointments |
| POST | `/api/consultations` | Start consultation |
| POST | `/api/lab/orders` | Create lab order |
| GET | `/api/lab/results/:id` | Get lab results |
| POST | `/api/vitals` | Record vitals |
| POST | `/api/assistant/chat` | Chat with AI assistant |
| POST | `/api/transcribe` | Speech-to-text |
| POST | `/api/tts` | Text-to-speech |
| GET | `/api/wellness/:patientId` | Get wellness plan |
| GET | `/api/notifications` | Get notifications |

---

## 📱 Mobile App (Capacitor)

The web app can be wrapped as a native Android/iOS app using Capacitor:

```bash
cd client

# Build the web app
npm run build

# Sync with Capacitor
npx cap sync android

# Open in Android Studio
npx cap open android
```

For iOS:
```bash
npx cap sync ios
npx cap open ios
```

---

## 🚀 Deployment

### Frontend (Vercel)

```bash
cd client
vercel --prod --yes
```

### Backend (Render)

The project includes a `render.yaml` blueprint for one-click deployment:

1. Push to GitHub
2. Go to [render.com](https://render.com) → **New Blueprint Instance**
3. Connect the repo
4. Set environment variables
5. Deploy

### Docker

```bash
docker build -t biovault .
docker run -p 5000:5000 biovault
```

### Validate Deployment

```bash
npm run validate:assistant:deploy
```

---

## 🧪 Testing

### E2E Tests (Playwright)

```bash
cd tests-e2e
npm install
npx playwright install
npx playwright test
```

### AI Assistant Validation

```bash
# Health check (local)
npm run validate:assistant:deploy

# Multilingual validation
cd scripts && node assistant_multilingual_validation.js
```

---

## 📄 License

This project is for educational purposes — SRM BioVault Smart OPD Management System.

---

<p align="center">Built with ❤️ for smarter healthcare</p>
