# Clinical Report Analyzer & Decision Support System

A full-stack JavaScript web application where a **nurse at the reception counter** uploads patient medical reports and prescription images, an **AI analyzer** extracts biomarkers, compares trends across historical reports, highlights concerning changes, suggests potential conditions/focus areas, and delivers a concise summary straight to the **doctor's workstation**—complete with role-based staff authentication and an admin management panel.

> **Medical Disclaimer**: This software is an educational **Clinical Decision Support** prototype. AI-generated summaries, marker alerts, and suggested focus areas are intended strictly to assist licensed clinicians and must never replace professional medical judgment or diagnosis.

---

## Key Features

- **Role-Based Authentication (`/login`)**: Signed `HttpOnly` role-scoped cookies + per-tab session tokens (`scrypt` salted password hashing) for **Nurses**, **Doctors**, and **Clinic Admins**, with self-service **Change Password** in the top-right `⋮` menu.
- **Admin Panel (`/admin`)**: Only Admins can create Nurse/Doctor/Admin accounts, enable/disable staff access, reset passwords, and view clinic metrics.
- **Nurse Counter (`/nurse`)**: Search/register patients by MRN, upload lab reports or prescription images/PDFs, and trigger AI analysis.
- **Cross-Report Trend Engine**: Compares biomarkers from new uploads against historical patient reports (`↑ UP`, `↓ DOWN`, `STABLE`, `NEW`) to spotlight changes over time.
- **Doctor Workstation (`/doctor`)**: Auto-syncing summary queue with **Patient MRN search**, status filters (`Pending Review`, `Reviewed`, `All Cases`), highlighted concerning markers, possible conditions, suggested clinical focus areas, and doctor consultation notes.

---

## Tech Stack

- **Full-Stack Framework**: Next.js 16 (App Router, JavaScript)
- **UI**: React 19 + CSS
- **Database**: MongoDB Atlas + Mongoose ODM (with automatic Local Demo Sandbox fallback when `MONGODB_URI` is unset)
- **AI Vision & Reasoning**: Google Gemini API (`@google/genai`) + built-in Demo fallback mode
- **Version Control & Hosting**: Git, GitHub & Vercel

---

## High-Level Architecture

```text
[Nurse Counter PC] ──(Upload Report/Rx Image)──▶ [Next.js API Route: /api/reports/analyze]
                                                          │
                         ┌────────────────────────────────┴────────────────────────────────┐
                         ▼                                                                 ▼
         [Fetch Patient History]                                              [Gemini Vision AI]
         (MongoDB via Mongoose)                                       (Extract Markers + Rx + Flags)
                         └────────────────────────────────┬────────────────────────────────┘
                                                          ▼
                                     [Compare Old vs New Biomarkers]
                                     (Compute Trends, Risks, Focus Areas)
                                                          │
                                                          ▼
                                            [Save to MongoDB Atlas]
                                                          │
                                                          ▼
[Doctor Workstation PC] ◀──(MRN Search & Queue: /doctor)── [Next.js API: /api/summaries]
```

---

## Project Roadmap (Step-by-Step)

- [x] **Step 1**: System design, database modeling, and GitHub repository setup
- [x] **Step 2**: Next.js App Router scaffold + Nurse & Doctor pages
- [x] **Step 3**: MongoDB connection (`src/lib/mongodb.js`) & Mongoose schemas
- [x] **Step 4**: Report/Prescription image upload + AI extraction API
- [x] **Step 5**: Longitudinal trend comparison across patient history
- [x] **Step 6**: Role-based authentication, Admin Panel (`/admin`) & Doctor MRN search
- [x] **Step 7**: MongoDB Atlas connected; ready for GitHub push & Vercel deployment

---

## Local Setup

1. **Node.js (LTS)** — [https://nodejs.org/](https://nodejs.org/)
2. **MongoDB Atlas** — Free M0 cluster via [MongoDB Atlas](https://www.mongodb.com/atlas) *(optional for local testing; runs in Local Demo Sandbox without it)*
3. **Google Gemini API Key** *(optional; runs in Demo AI Mode without it)* — Free tier via [Google AI Studio](https://aistudio.google.com/)

```bash
# 1. Copy environment template
cp .env.example .env.local

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

Open `http://localhost:3000/login` (starter demo accounts auto-seed on first run: `admin / admin123`, `nurse1 / nurse123`, `doctor1 / doctor123` — change/manage them in `/admin`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed database schemas and API design.
