# 🔐 SecureSphere — Digital Safety Platform for India

<div align="center">

![SecureSphere Banner](https://img.shields.io/badge/SecureSphere-Digital%20Safety%20for%20India-00e5ff?style=for-the-badge&logo=shield&logoColor=white)

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=flat-square&logo=vite)](https://vitejs.dev)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.0%20Flash-4285F4?style=flat-square&logo=google)](https://ai.google.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

**SecureSphere** is an AI-powered digital safety platform built specifically for Indian internet users. It helps detect scam calls, phishing messages, fraudulent QR codes, fake doctors, and more — all in real time using Google Gemini AI.

[Live Demo](#) · [Report Bug](https://github.com/MitulNayakwadi/SecureSphere/issues) · [Request Feature](https://github.com/MitulNayakwadi/SecureSphere/issues)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [API Endpoints](#-api-endpoints)
- [Database Setup](#-database-setup)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

India faces a massive digital scam epidemic — from fake KBC lottery calls, TRAI SIM-block threats, and phishing OTP messages to fraudulent QR codes and fake doctors. SecureSphere is a one-stop defence platform that puts AI-powered scam detection in every Indian's pocket.

### Why SecureSphere?
- 🇮🇳 Built specifically for **Indian scam patterns** (KBC, TRAI, KYC, OTP theft, etc.)
- 🤖 Powered by **Google Gemini 2.0 Flash** — handles Hindi, Hinglish, Tamil, Telugu, Marathi
- 🔒 **No data sold** — analysis happens on-device or through your own API key
- 📱 Fully **responsive** — works on mobile, tablet, and desktop
- ⚡ **Real-time analysis** — results in seconds

---

## ✨ Features

### 🎙️ Audio Scam Detector
Upload or record suspicious call audio. Gemini AI transcribes the audio (supporting Hindi, Hinglish, Tamil, Telugu) and classifies it for scam patterns:
- KBC lottery / fake prize win calls
- TRAI SIM disconnection threats
- Bank OTP/KYC impersonation
- Fake loan offers
- Investment fraud calls
- Aadhaar/PAN data harvesting

### 📩 Message Phishing Scanner
Paste any SMS, WhatsApp, or chat message to instantly detect:
- Phishing links with typosquatted domains (e.g., `jm101.com` vs `jiomart.com`)
- Urgency language and pressure tactics
- Requests for OTP, Aadhaar, bank details
- Fake government scheme notifications
- Suspicious UPI IDs and phone numbers

### 📷 QR Code Validator
Scan any QR code via camera or upload an image:
- Decodes QR content using multi-tier strategy (client-side → server proxy → fallback)
- Analyzes destination URLs for phishing, malware, and redirect chains
- Rates every QR code as **Safe / Suspicious / Dangerous**
- Shows full threat report with AI-generated explanation

### 🔍 AI Universal Scanner
Deep-scan any content — phone numbers, URLs, UPI IDs, messages, emails:
- Detects typosquatting domains
- Extracts and validates all entities (phones, URLs, UPIs, bank accounts)
- Generates structured risk report with indicators and recommendations
- Risk levels: LOW / MEDIUM / HIGH / CRITICAL

### 🏥 Doctor Verification
Verify if a doctor is registered with the Indian Medical Council:
- Search by name, location, or registration number
- Shows doctor details with specialization and registration status
- Interactive **OpenStreetMap** to find verified doctors near you
- Prevents patients from visiting quacks and unregistered practitioners

### 🌐 Web Intelligence
Real-time scam news and threat intelligence:
- Live feed of scam reports from across India
- Trending fraud patterns and warnings
- Community-sourced scam reports
- Searchable scam database

### 🚨 Report a Scam
Community crowdsourcing of scam reports:
- Submit scam reports with full details
- Categorize by type (call, SMS, QR, online, investment, etc.)
- AI-powered scam type classification
- Public feed helps others identify similar scams

### 🤖 AI Safety Assistant
24/7 chatbot powered by Gemini AI:
- Answers questions about online safety in plain English
- Guides users on what to do if they've been scammed
- Provides cybercrime reporting instructions (cybercrime.gov.in, 1930 helpline)
- Supports Hindi and English

### 🔐 Authentication
Full authentication system via Supabase:
- Email/password signup and login
- Persistent scan history per user
- Profile management
- History viewing and deletion

---

## 📸 Screenshots
<img width="1891" height="1019" alt="Screenshot_16-4-2026_16531_localhost" src="https://github.com/user-attachments/assets/99fd20bb-274f-4393-bdfb-d3dfce6eafeb" />
<img width="1878" height="1003" alt="Screenshot_16-4-2026_165352_localhost" src="https://github.com/user-attachments/assets/5a04e81f-f455-4f79-8f37-a4ac0a46f89c" />

> Screenshots show the dark-mode glassmorphism UI with cyan accents.

| Home | Audio Detector | Message Scanner |
|------|---------------|-----------------|
| Dashboard with feature cards | Real-time transcript + spam score | Risk banner + indicators panel |

| QR Validator | Doctor Verify | Universal Scanner |
|-------------|--------------|-----------------|
| Camera + upload + Gemini analysis | Map + NMC search | Deep entity extraction |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript 5.8, Vite 6.2 |
| **Styling** | Tailwind CSS v4, Custom CSS (Glassmorphism) |
| **Animations** | Framer Motion (Motion v12) |
| **Icons** | Lucide React |
| **Routing** | React Router DOM v7 |
| **AI Engine** | Google Gemini 2.0 Flash (`@google/genai`) |
| **Backend** | Express.js (Node.js), TypeScript, tsx |
| **Database** | Supabase (PostgreSQL with Row Level Security) |
| **Auth** | Supabase Auth (email/password) |
| **Maps** | Leaflet.js + React Leaflet + OpenStreetMap |
| **QR Scanning** | html5-qrcode (camera) + server proxy (image) |
| **HTTP Client** | Axios |
| **Fonts** | DM Sans + Sora (Google Fonts) |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    SecureSphere                         │
├──────────────────────┬──────────────────────────────────┤
│   React Frontend     │        Express Backend           │
│  (Vite Dev Server)   │        (server.ts)               │
│                      │                                  │
│  Pages:              │  API Routes:                     │
│  ├─ Home             │  ├─ /api/maps   (OpenStreetMap)  │
│  ├─ AudioDetector    │  ├─ /api/proxy  (CORS bypass)    │
│  ├─ MessageScanner   │  ├─ /api/chat   (AI assistant)   │
│  ├─ QRValidator      │  └─ /api/report (scam reports)   │
│  ├─ UniversalScanner │                                  │
│  ├─ DoctorVerify     │  External APIs:                  │
│  ├─ WebIntelligence  │  ├─ Google Gemini 2.0 Flash      │
│  ├─ ReportScam       │  ├─ Supabase (DB + Auth)         │
│  └─ Auth             │  └─ OpenStreetMap (Nominatim)    │
│                      │                                  │
│  Components:         │                                  │
│  ├─ Sidebar/Navbar   │                                  │
│  ├─ AIAssistantBot   │                                  │
│  ├─ EmergencyButton  │                                  │
│  └─ ScamReportsFeed  │                                  │
└──────────────────────┴──────────────────────────────────┘
```

**Data Flow:**
1. User inputs content (audio/text/QR/URL)
2. Frontend sends to **Gemini API** directly (client-side)
3. Results saved to **Supabase** (optional, requires auth)
4. Express server handles CORS proxying and map requests

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- A **Google Gemini API key** (free at [ai.google.dev](https://ai.google.dev))
- A **Supabase** project (free at [supabase.com](https://supabase.com))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/MitulNayakwadi/SecureSphere.git
   cd SecureSphere
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` with your actual keys (see [Environment Variables](#-environment-variables)).

4. **Set up the database**
   - Go to your Supabase project → SQL Editor
   - Run the contents of `supabase_setup.sql`

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   ```
   http://localhost:3000
   ```

---

## 🔑 Environment Variables

Create a `.env` file in the project root. Use `.env.example` as a template:

```env
# ── Supabase ──────────────────────────────────────────────────────────────────
VITE_SUPABASE_URL=https://yourproject.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# ── Google Gemini AI ──────────────────────────────────────────────────────────
VITE_GEMINI_API_KEY=your_gemini_api_key
GEMINI_API_KEY=your_gemini_api_key

# ── RapidAPI (optional — for Web Intelligence news feed) ─────────────────────
RAPIDAPI_KEY=your_rapidapi_key
```

### Getting API Keys

| Key | Where to get it | Cost |
|-----|----------------|------|
| `VITE_GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/app/apikey) | Free (15 req/min) |
| `VITE_SUPABASE_URL` | Supabase Dashboard → Settings → API | Free |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API | Free |
| `RAPIDAPI_KEY` | [RapidAPI Hub](https://rapidapi.com) | Free tier available |

> **⚠️ Security Note:** Never commit `.env` to Git. It is already in `.gitignore`.

---

## 📁 Project Structure

```
SecureSphere/
│
├── server.ts                  # Express server entry point
├── index.html                 # HTML template
├── vite.config.ts             # Vite + Tailwind configuration
├── tsconfig.json              # TypeScript configuration
├── supabase_setup.sql         # Database schema + RLS policies
├── .env.example               # Environment variable template
│
├── server/                    # Backend API routes
│   └── routes/
│       ├── chat.ts            # AI assistant chat endpoint
│       ├── maps.ts            # OpenStreetMap / Nominatim proxy
│       ├── proxy.ts           # General CORS proxy
│       └── report.ts          # Scam report submission
│
└── src/                       # Frontend source
    ├── main.tsx               # React entry point
    ├── App.tsx                # Router + layout
    ├── index.css              # Global styles + design tokens
    │
    ├── lib/
    │   ├── gemini.ts          # Gemini AI client factory
    │   └── supabase.ts        # Supabase client
    │
    ├── context/
    │   └── AuthContext.tsx    # Global auth state
    │
    ├── pages/
    │   ├── Home.tsx           # Landing / dashboard
    │   ├── AudioDetector.tsx  # 🎙️ Call scam detector
    │   ├── MessageScanner.tsx # 📩 Phishing SMS scanner
    │   ├── QRValidator.tsx    # 📷 QR code fraud checker
    │   ├── UniversalScanner.tsx # 🔍 Deep content analyzer
    │   ├── DoctorVerify.tsx   # 🏥 Doctor verification + map
    │   ├── WebIntelligence.tsx # 🌐 Scam news feed
    │   ├── ReportScam.tsx     # 🚨 Community reporting
    │   └── Auth.tsx           # 🔐 Login / Signup
    │
    └── components/
        ├── Sidebar.tsx        # Navigation sidebar
        ├── Navbar.tsx         # Top navigation bar
        ├── AIAssistantBot.tsx # Floating AI chat widget
        ├── EmergencyButton.tsx # Quick 1930/100 dial
        ├── ScamReportsFeed.tsx # Live scam reports
        ├── ResultCard.tsx     # Scan result card
        ├── RiskBadge.tsx      # Risk level badge
        ├── ProfileHeader.tsx  # User profile header
        ├── LoadingSpinner.tsx # Loading state
        └── ErrorBoundary.tsx  # Error handling
```

---

## 🔗 API Endpoints

The Express backend exposes these endpoints (all under `localhost:3000`):

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/maps/search` | Search doctors/places via Nominatim |
| `GET` | `/api/maps/reverse` | Reverse geocode coordinates |
| `POST` | `/api/proxy` | Generic CORS proxy for external APIs |
| `POST` | `/api/chat` | AI safety assistant (Gemini) |
| `POST` | `/api/report` | Submit a scam report |

> The Vite dev server proxies all `/api/*` requests to Express automatically.

---

## 🗄️ Database Setup

Run `supabase_setup.sql` in your Supabase SQL Editor to create:

### Tables

| Table | Purpose |
|-------|---------|
| `profiles` | User profiles linked to auth.users |
| `scans` | Records of text/QR/URL scan results |
| `calls` | Records of audio call analysis results |
| `reports` | Community-submitted scam reports |

### Row Level Security (RLS)

All tables have RLS enabled:
- **`profiles`** — users can only read/update their own profile
- **`scans`** — users see only their own scans; anonymous scans allowed
- **`calls`** — users see only their own call analyses
- **`reports`** — publicly readable; anyone can insert

---

## 🚢 Deployment

### Option 1: Vercel + Supabase (Recommended)

1. Push to GitHub
2. Import project in [Vercel Dashboard](https://vercel.com)
3. Add all environment variables from `.env`
4. Deploy!

> Note: The Express server must be adapted to a Vercel serverless function or deployed separately (e.g., Railway, Render).

### Option 2: Railway (Full-stack)

1. Create a new Railway project
2. Connect your GitHub repository
3. Add environment variables
4. Railway auto-detects `npm run start` (`tsx server.ts`)

### Option 3: Self-hosted

```bash
# Build frontend
npm run build

# Start production server
npm run start
```

---

## 🤝 Contributing

Contributions are welcome! Here's how to contribute:

1. **Fork** the repository
2. **Create** your feature branch: `git checkout -b feature/AmazingFeature`
3. **Commit** your changes: `git commit -m 'Add some AmazingFeature'`
4. **Push** to the branch: `git push origin feature/AmazingFeature`
5. **Open** a Pull Request

### Development Guidelines

- Use **TypeScript** — no plain JS files in `src/`
- Follow the existing **glassmorphism** design language
- Test on **mobile viewport** (360px width minimum)
- AI prompts must include **Indian scam pattern context**
- All new pages must have **loading**, **error**, and **empty** states

---

## 📞 Emergency Contacts (India)

| Service | Number |
|---------|--------|
| Cyber Crime Helpline | **1930** |
| Police | **100** |
| National Cyber Crime Portal | **cybercrime.gov.in** |
| RBI Ombudsman | **1800 11 2018** |
| SEBI SCORES (Investment Fraud) | **1800 22 7575** |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgements

- [Google Gemini AI](https://ai.google.dev) — for powering all AI analysis
- [Supabase](https://supabase.com) — for the backend database and authentication
- [OpenStreetMap](https://www.openstreetmap.org) & [Nominatim](https://nominatim.org) — for maps and geocoding
- [Lucide Icons](https://lucide.dev) — for the beautiful icon set
- [Framer Motion](https://www.framer.com/motion/) — for smooth animations
- [html5-qrcode](https://github.com/mebjas/html5-qrcode) — for QR scanning

---

<div align="center">

Made with ❤️ for a safer digital India

**[⬆ back to top](#-securesphere--digital-safety-platform-for-india)**

</div>
