# ClinicalPulse AI — Clinical Report Analyzer & Decision Support System

**One-line pitch**: For busy clinic nurses and doctors who waste consultation time manually reading multi-page lab reports and prescriptions, **ClinicalPulse AI** is a full-stack Next.js web application that extracts biomarkers from uploaded images and PDFs with Gemini Vision AI, detects longitudinal changes across visits, and routes prioritized action summaries to the doctor's workstation.

- **Live Vercel URL**: [https://clinical-report-analyzer.vercel.app](https://clinical-report-analyzer.vercel.app)
- **GitHub Repository**: [https://github.com/studentubaid/clinical-report-analyzer](https://github.com/studentubaid/clinical-report-analyzer)

> **Medical Disclaimer**: This software is an educational **Clinical Decision Support** prototype ("not medical advice"). AI-generated summaries, marker flags, and suggested focus areas assist licensed clinicians and must never replace professional medical judgment or diagnosis.

---

## Evaluator Test Credentials

Sign in at **`https://clinical-report-analyzer.vercel.app/login`** (new Nurse and Doctor accounts are created by the Clinic Admin in `/admin`):

| Role | Username | Password | Workstation |
| :--- | :--- | :--- | :--- |
| **Nurse (Reception)** | `nurse1` | `nurse123` | `/nurse` |
| **Doctor (Physician)** | `doctor1` | `doctor123` | `/doctor` |
| **Clinic Admin** | `admin` | `admin123` | `/admin` |

- **Pre-seeded Sample Patient**: `MRN-1001` · `Ayesha Khan` · CNIC `35202-1001001-1` (includes a baseline lab report so uploading a new report demonstrates cross-report trend detection).

---

## Preview

![ClinicalPulse AI Clinic Hero](public/images/clinic-hero.jpg)

| Reception Nurse Upload | Doctor Consultation Trends |
| :---: | :---: |
| ![Nurse Counter Workflow](public/images/workflow-nurse.jpg) | ![Doctor Consultation Workflow](public/images/workflow-doctor.jpg) |

---

## Problem, Target Users & Key Features

- **Problem**: Patients bring multi-page lab reports and prescriptions from different laboratories with varying MRNs. Doctors spend valuable consultation minutes flipping through paper scans to spot abnormal values and subtle changes since previous visits.
- **Target Users**: Reception Nurses (`/nurse`), Consulting Physicians (`/doctor`), and Clinic Administrators (`/admin`).
- **Key Features**:
  - **Unique Patient CNIC + Clinic MRN Identity**: Prevents duplicate patient records across different labs and supports searching by CNIC (with or without dashes), clinic MRN, or extracted external lab MRN.
  - **Multi-File Upload**: Nurses upload multiple report images (`PNG`, `JPG`, `WebP`) and/or `PDF` documents together in one visit.
  - **7-Step AI Pipeline & Cross-Report Trend Engine**: Extracts markers & medications in structured JSON, computes `↑ UP` / `↓ DOWN` / `STABLE` / `NEW` deltas against prior visits, and surfaces **Possible Considerations** and **Focus Areas** at the top of each doctor card.
  - **Doctor Queue List View**: Compact expandable rows across `Pending`, `Reviewed`, and `All`, with live 10s polling, consultation notes, and `Mark Reviewed` / `Reopen`.
  - **Role-Based Multi-Tab Auth & Admin Panel**: `scrypt` salted password hashing, HMAC-SHA256 signed `HttpOnly` role-scoped cookies + per-tab `sessionStorage` Bearer tokens, admin-only staff creation/enable/disable/reset, and self-service **Change Password** in the top-right `⋮` menu.

---

## Tech Stack & Architecture

- **Frontend & Backend**: Next.js 16 (App Router, React 19, JavaScript, Node.js Route Handlers + `src/proxy.js`)
- **Database**: MongoDB Atlas + Mongoose ODM (`global.mongoose` connection caching + connection pooling)
- **AI Vision & Reasoning**: Google Gemini API (`@google/genai`, `gemini-3.5-flash` with `gemini-3.5-flash-lite` fallback) + Demo Mode fallback
- **Hosting**: Vercel

```text
[Nurse Browser (/nurse)] ──(Multipart Images/PDFs)──▶ [Next.js API: POST /api/reports/analyze]
                                                                │
                               ┌────────────────────────────────┴────────────────────────────────┐
                               ▼                                                                 ▼
                [Fetch Patient History]                                              [Gemini 3.5 Flash]
              (MongoDB Atlas via Mongoose)                                    (Structured JSON Extraction)
                               └────────────────────────────────┬────────────────────────────────┘
                                                                ▼
                                           [Trend Engine: src/lib/trendEngine.js]
                                           (Prior vs. Current Deltas & Urgency)
                                                                │
                                                                ▼
                                           [Save Report & ClinicalSummary in Atlas]
                                                                │
                                                                ▼
[Doctor Browser (/doctor)] ◀──(CNIC/MRN Search & Queue: GET /api/summaries)──────────────────────┘
```

### How the AI Pipeline Works

1. **Input**: Nurse selects/registers a patient (by 13-digit CNIC + MRN) and attaches up to 10 images/PDFs.
2. **Validate** ([`src/app/api/reports/analyze/route.js`](src/app/api/reports/analyze/route.js)): Enforces Nurse/Admin role auth, MIME type (`image/*`, `application/pdf`), and 10 MB per-file limit before calling AI.
3. **Prepare** ([`src/lib/aiAnalyzer.js`](src/lib/aiAnalyzer.js)): Reads buffers in memory (serverless-safe), retrieves up to 5 prior reports from MongoDB, and attaches them as longitudinal context.
4. **AI Model**: Calls `gemini-3.5-flash` (`responseMimeType: "application/json"`, prompt defined in [`src/lib/aiAnalyzer.js`](src/lib/aiAnalyzer.js)).
5. **Verify**: Strips markdown fences, parses strict JSON, computes deterministic biomarker deltas in [`src/lib/trendEngine.js`](src/lib/trendEngine.js), and returns explicit `502` errors if Gemini fails (no silent fake fallback in `gemini` mode).
6. **Store**: Persists `Report` and `ClinicalSummary` documents in MongoDB Atlas.
7. **Present**: Displays extracted markers to the nurse and routes the prioritized expandable summary card to `/doctor`.

---

## Local Setup

1. **Prerequisites**: Node.js LTS, a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, and a free [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key *(optional for Demo Mode)*.
2. **Configure environment**:
   ```bash
   cp .env.example .env.local
   # Fill in MONGODB_URI, AI_MODE (gemini or demo), GEMINI_API_KEY, and AUTH_SECRET
   ```
3. **Install & run**:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000`.

---

## Submission Documentation (`/docs/submission/`)

- [Project Proposal (Appendix A)](docs/submission/01_Project_Proposal.md)
- [Requirements & System Design](docs/submission/02_Design_Document.md)
- [Testing & AI Evaluation Report](docs/submission/03_Testing_and_AI_Evaluation.md)
- [Final Project Report (Markdown)](docs/submission/04_Final_Project_Report.md) | [Final Report PDF](docs/submission/ClinicalPulse_AI_Final_Report.pdf)
- [Presentation Slides (Markdown)](docs/submission/05_Presentation_Slides.md) | [Slides PDF](docs/submission/ClinicalPulse_AI_Slides.pdf)
- [AI-Tool Usage Declaration](docs/submission/06_AI_Tool_Usage_Declaration.md)
- [Demo Video Script, Viva Prep & Submission Checklist](docs/submission/07_Viva_and_Checklist_Guide.md)

---

## Credits & License

Built by **Ubaid ur Rehman** (`70177775@student.uol.edu.pk`) using Next.js, React, Mongoose, MongoDB Atlas, and `@google/genai`. Licensed under [MIT](LICENSE).
