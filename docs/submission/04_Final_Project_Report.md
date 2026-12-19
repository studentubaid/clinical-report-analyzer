# Final Project Report — ClinicalPulse AI

**Subtitle**: An AI-Powered Full-Stack Clinical Report Analyzer & Longitudinal Decision Support System  
**Author**: Ubaid ur Rehman (`70177775@student.uol.edu.pk`) · Student ID: `[INSERT ROLL NUMBER]`  
**Live Deployment**: [https://clinical-report-analyzer.vercel.app](https://clinical-report-analyzer.vercel.app)  
**GitHub Repository**: [https://github.com/studentubaid/clinical-report-analyzer](https://github.com/studentubaid/clinical-report-analyzer)  
**Date**: December 2026

> **Medical Disclaimer**: ClinicalPulse AI is an educational **Clinical Decision Support** prototype ("not medical advice"). AI-extracted markers, trend flags, possible considerations, and focus areas assist licensed clinicians and must never replace professional medical judgment or diagnosis.

---

## Chapter 1 — Introduction

### 1.1 Problem & Motivation
In outpatient clinics, patients routinely bring multi-page printed blood panels, radiology summaries, and handwritten or printed prescriptions from multiple independent diagnostic laboratories. Because each laboratory assigns its own Medical Record Number (MRN), clinicians cannot easily trace one patient's longitudinal biomarker trajectory across separate PDFs and paper scans. Physicians spend valuable consultation minutes manually scanning dense tables to answer two questions: *What is abnormal today?* and *What changed compared with the patient's previous report?*

### 1.2 Objectives
1. Enable reception nurses to register/search patients by **13-digit CNIC** and **clinic MRN**, and upload multiple medical report images or PDFs at once.
2. Build a **Level 3 AI pipeline** using Google Gemini Vision (`gemini-3.5-flash`) that extracts structured biomarkers and medications while comparing results against stored patient history.
3. Deliver prioritized, scannable clinical summaries to the physician's workstation (`/doctor`) highlighting concerning markers, possible considerations, suggested focus areas, and visit-to-visit biomarker trends.
4. Enforce role-based access control across **Nurse**, **Doctor**, and **Admin** accounts with admin-only user creation, multi-tab session isolation, and self-service password updates.
5. Deploy a responsive, production-ready Next.js application backed by MongoDB Atlas on Vercel.

### 1.3 Target Users & Scope
- **Reception Nurses (`/nurse`)**: Patient intake, CNIC/MRN lookup, multi-file report upload.
- **Physicians (`/doctor`)**: Queue review, MRN/CNIC search, longitudinal trend inspection, consultation notes.
- **Clinic Administrators (`/admin`)**: Staff provisioning, account activation/deactivation, password resets, clinic metrics.
- **Out of Scope**: Billing, pharmacy dispensing, direct EMR HL7/FHIR integration, and autonomous clinical diagnosis.

---

## Chapter 2 — Background & Related Work

### 2.1 Existing Solutions & Gap Analysis
| Alternative | Strengths | Gaps for Clinic Workflow |
| :--- | :--- | :--- |
| **Manual Paper Review** | No software setup | Slow per consultation; easy to miss gradual trends (e.g., Hemoglobin dropping across 2 months). |
| **Enterprise Hospital EHRs** | Full hospital billing & scheduling | Expensive; rarely parse third-party lab photos/PDFs from outside labs with different MRNs. |
| **Pasting Scans into ChatGPT** | Quick ad-hoc text summary | Fails the ChatGPT test: no persistent patient database, no CNIC anchoring across labs, no longitudinal delta tracking, and no Nurse→Doctor→Admin workflow. |

### 2.2 AI Techniques Selected & Why
- **Multimodal Vision + Structured JSON Output (`gemini-3.5-flash`)**: Directly processes `image/png`, `image/jpeg`, `image/webp`, and `application/pdf` attachments in one unified request, returning strict JSON (`responseMimeType: "application/json"`).
- **Deterministic Longitudinal Trend Engine (`src/lib/trendEngine.js`)**: Instead of letting an LLM guess arithmetic differences, JavaScript normalizes biomarker names and computes exact numeric deltas and percentage changes against stored prior reports (`up`, `down`, `stable`, `new`).

---

## Chapter 3 — Requirements

### 3.1 User Research Summary & Personas
- **Primary Persona 1 — Reception Nurse ("Sara", 26)**: Uses clinic desktop; needs fast CNIC/MRN lookup and multi-file drag-and-drop without technical friction.
- **Primary Persona 2 — Physician ("Dr. Tariq", 42)**: Needs a compact list view (`Pending`, `Reviewed`, `All`), instant MRN/CNIC search, and top-placed Possible Considerations & Focus Areas.
- **User Interview Evidence**: `[INSERT REAL QUOTES FROM 5 USERS YOU INTERVIEWED]`

### 3.2 User Stories & Requirements
- **Functional Requirements**: Staff login (`scrypt` + signed cookies), Admin-only user creation & status toggle, self-service Change Password, CNIC-unique Patient CRUD, multi-file upload (`<= 10` files, `<= 10 MB` each), Gemini extraction + cross-report trends, Doctor expandable list + MRN/CNIC/externalMrn search + review persistence.
- **Non-Functional Requirements**: Server-side authorization on every API route (`401`/`403`), zero secrets in GitHub, pooled serverless MongoDB connections, responsive layout for desktop and mobile (`360px`), sub-second warm login responses.

---

## Chapter 4 — System Design

### 4.1 Architecture Overview
ClinicalPulse AI follows **Path A (Next.js 16 App Router full-stack)**: React 19 UI components communicate over HTTPS with Node.js Route Handlers (`src/app/api/*`), which enforce auth, query MongoDB Atlas via Mongoose (`src/lib/mongodb.js`), invoke Gemini (`src/lib/aiAnalyzer.js`), and run trend analysis (`src/lib/trendEngine.js`). The browser never communicates directly with MongoDB Atlas or Google Gemini.

### 4.2 Database Schema (MongoDB Atlas)
1. **`staffusers` (`src/models/StaffUser.js`)**: `username` (unique), `fullName`, `role` (`nurse|doctor|admin`), `department`, `passwordHash`, `isActive`.
2. **`patients` (`src/models/Patient.js`)**: `mrn` (unique), `cnic` (`XXXXX-XXXXXXX-X`), `cnicNormalized` (13 digits, `unique: true`, `sparse: true`), `fullName`, `age`, `gender`, `phone`.
3. **`reports` (`src/models/Report.js`)**: `patientId` (ref `Patient`), `reportType` (`lab_report|prescription|imaging_summary|mixed`), `uploadedBy`, `originalFileName`, `externalMrn`, `extractedMarkers[]`, `prescribedMedications[]`, `rawAiNotes`.
4. **`clinicalsummaries` (`src/models/ClinicalSummary.js`)**: `patientId` (ref `Patient`), `sourceReportIds[]`, `urgencyLevel` (`routine|attention|urgent`), `triageSummary`, `concerningMarkers[]`, `markerTrends[]`, `possibleConditions[]`, `recommendedFocusAreas[]`, `doctorStatus`, `doctorNotes`.

### 4.3 Seven-Step AI Pipeline
1. **Input**: Nurse selects patient and attaches 1–10 images/PDFs.
2. **Validate**: `POST /api/reports/analyze` verifies Nurse/Admin role, file count, size, and MIME type (with extension fallback).
3. **Prepare**: Reads buffers in memory and loads up to 5 prior patient reports from MongoDB Atlas.
4. **AI Model**: Calls `gemini-3.5-flash` (with `gemini-3.5-flash-lite` fallback on `404`).
5. **Verify**: Strips optional markdown fences, parses strict JSON, runs `computeMarkerTrends()`, and throws `502` on API failure in `gemini` mode rather than substituting fake numbers.
6. **Store**: Saves `Report` and `ClinicalSummary` documents to Atlas.
7. **Present**: Shows extracted markers to the nurse and updates the Doctor Queue (`/doctor`).

---

## Chapter 5 — Implementation

### 5.1 Key Modules
- `src/lib/mongodb.js`: Caches `global.mongoose` connection across serverless invocations (`maxPoolSize: 10`, `minPoolSize: 1`) and guards placeholder URIs.
- `src/lib/auth.js` & `src/lib/password.js`: `scryptSync` + `timingSafeEqual` password hashing, HMAC-SHA256 token signing, `requireRole()`, and dual resolution via `Authorization: Bearer` tab tokens and role-scoped `HttpOnly` cookies.
- `src/lib/clientAuth.js`: Isolates per-tab sessions in `sessionStorage` so Doctor and Admin (or two different Doctors) stay logged in simultaneously across browser tabs.
- `src/lib/cnic.js`: Normalizes 13-digit CNICs (`XXXXX-XXXXXXX-X`) for dash-insensitive lookup and duplicate prevention.
- `src/proxy.js`: Next.js 16 proxy guarding `/nurse`, `/doctor`, and `/admin`.
- `src/lib/clinicalStore.js`: Unified data-access layer supporting MongoDB Atlas and a Local Demo Sandbox fallback when `MONGODB_URI` is unconfigured.

### 5.2 Engineering Challenges & Solutions
1. **Model Retirement (`gemini-2.5-flash` → `404 NOT_FOUND`)**: Initially, failed Gemini calls silently fell back to Demo data. We upgraded to `gemini-3.5-flash` and removed silent fallback in `gemini` mode so failures surface transparently.
2. **Next.js Production Prefetch Redirect Loop**: Prefetching `/nurse` while signed out cached `/login?next=%2Fnurse` in the Client Router Cache, causing `router.push("/nurse")` to bounce back to `/login`. Fixed via `prefetch={false}` on protected links and `window.location.assign()` on login/logout.
3. **MongoDB SRV Password Parsing Error**: Special characters (`@`, `:`) in Atlas passwords caused `mongodb+srv URI cannot have port number`. Resolved by using alphanumeric credentials / URL encoding and verifying `/api/health`.
4. **Multi-Lab MRN Variation**: Different external labs print different MRNs; solved by making 13-digit `cnicNormalized` (with `sparse: true` for legacy records) the unique patient anchor alongside `externalMrn` extraction and dual CNIC/MRN search.
5. **Sign-In Latency**: Cached `ensureStarterMongoUsers()` once per instance, added a 15-second `findStaffUserById` cache, and removed redundant `router.refresh()` calls—cutting cold login from `1809 ms` to `673 ms` and warm logins to `265–336 ms`.

---

## Chapter 6 — Testing & Evaluation

*(Full tables documented in `docs/submission/03_Testing_and_AI_Evaluation.md`)*

- **Automated & End-to-End Verification**: `16 / 16` functional, security, CNIC, multi-tab auth, multi-file Gemini PDF extraction, and MRN/CNIC search test cases passed (`npm run build` exited `0`, all 17 routes compiled).
- **AI Evaluation Set**: Initial verified runs (`3 / 3` accurate structured extractions on real single & multi-page PDFs). `[INSERT YOUR FULL 20-SAMPLE EVALUATION TABLE RESULTS]`
- **User Testing**: `[INSERT OBSERVATIONS FROM 5 REAL USERS ON THE LIVE VERCEL URL]`

---

## Chapter 7 — Deployment

- **Platform**: Vercel Hobby (`https://clinical-report-analyzer.vercel.app`), auto-deploying from `github.com/studentubaid/clinical-report-analyzer` (`main` branch).
- **Database**: MongoDB Atlas Free M0 cluster (`clinical_ai`), with Network Access `0.0.0.0/0` configured for Vercel serverless IPs.
- **Environment Variables**: `MONGODB_URI`, `AI_MODE=gemini`, `GEMINI_API_KEY`, `AUTH_SECRET` configured in Vercel Project Settings (never committed to Git).

---

## Chapter 8 — Conclusion & Future Work

### 8.1 Achievements
ClinicalPulse AI delivers an end-to-end, live-deployed clinical decision support workflow covering nurse multi-file upload, Gemini 3.5 Flash structured extraction, deterministic longitudinal trend detection, CNIC + MRN patient tracking, and role-protected Nurse/Doctor/Admin portals.

### 8.2 Honest Limitations & Future Work
1. **Per-User Daily AI Rate Limit**: Currently relies on file count/size limits and Google AI Studio quota; adding a MongoDB daily usage counter per staff user is planned next.
2. **Original Scan Archival**: Uploaded buffers are processed in memory for serverless compatibility; integrating **Vercel Blob** will allow doctors to inspect original scan thumbnails alongside extracted summaries.
3. **Clinical Validation**: All AI outputs remain decision support only and require physician review before clinical action.

---

## References & Appendices

- Next.js 16 App Router Documentation (`nextjs.org/docs`)
- MongoDB Atlas & Mongoose ODM (`mongoosejs.com/docs`)
- Google Gemini API (`@google/genai`, `ai.google.dev`)
- **Appendix A**: See `docs/submission/01_Project_Proposal.md`
- **Appendix B**: See `docs/submission/07_Viva_and_Checklist_Guide.md`
- **AI-Tool Usage Declaration**: See `docs/submission/06_AI_Tool_Usage_Declaration.md`
