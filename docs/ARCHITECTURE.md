# System Design & Architecture Guide

This document explains how all layers of our full-stack JavaScript clinical system connect together.

---

## 1. The Two User Roles & Workstations

| Role | Route | Responsibility |
| :--- | :--- | :--- |
| **Nurse (Counter)** | `/nurse` | Selects or registers a patient, uploads lab report or prescription images, triggers AI analysis, and sends the summary to the doctor's queue. |
| **Doctor (Consultation Room)** | `/doctor` | Views incoming analyzed patient summaries sorted by urgency, inspects abnormal markers, sees longitudinal changes from previous visits, reviews suggested focus areas, and marks cases as `Reviewed`. |

---

## 2. How Next.js Connects Frontend, Backend, and Database

In **Next.js (App Router)**, both the frontend and backend live in one codebase:

1. **Browser (React Client Components)**:
   - Nurse uploads an image using standard `fetch('/api/reports/analyze', { method: 'POST', body: formData })`.
   - Doctor's screen fetches `/api/summaries` to display waiting patients and updates status via `PATCH /api/summaries/[id]`.
2. **Server (Next.js Route Handlers in `src/app/api/**/route.js`)**:
   - Runs safely on Node.js (never exposed to the user's browser).
   - Holds secret keys (`MONGODB_URI`, `GEMINI_API_KEY`).
   - Validates input, calls the AI model, calculates biomarker trends, and reads/writes MongoDB.
3. **Database (MongoDB + Mongoose)**:
   - Stores structured JSON-like documents with strict schemas enforced by Mongoose.

---

## 3. MongoDB Data Model (3 Core Collections)

### A. `Patient`
Represents a patient visiting the clinic.
- `mrn` (String, unique): Medical Record Number (e.g., `MRN-1001`)
- `fullName` (String, required)
- `age` (Number)
- `gender` (String)
- `phone` (String)
- `createdAt`, `updatedAt` (Timestamps)

### B. `Report`
Each individual uploaded medical report or prescription image.
- `patientId` (ObjectId -> `Patient`)
- `reportType` (Enum: `'lab_report' | 'prescription' | 'imaging_summary'`)
- `reportDate` (Date)
- `uploadedBy` (String, e.g., `'Nurse Counter 1'`)
- `extractedMarkers` (Array of objects):
  - `name` (String, e.g., `"Hemoglobin"`, `"HbA1c"`, `"Creatinine"`)
  - `value` (Number or String)
  - `unit` (String, e.g., `"g/dL"`, `"%"`)
  - `referenceRange` (String, e.g., `"13.0 - 17.0"`)
  - `status` (Enum: `'normal' | 'low' | 'high' | 'critical'`)
- `prescribedMedications` (Array of objects, if prescription):
  - `name`, `dosage`, `frequency`, `duration`
- `rawAiNotes` (String)

### C. `ClinicalSummary`
The doctor-ready summary generated after analyzing the new upload against previous `Report` records.
- `patientId` (ObjectId -> `Patient`)
- `sourceReportIds` (Array of ObjectId -> `Report`)
- `urgencyLevel` (Enum: `'routine' | 'attention' | 'urgent'`)
- `triageSummary` (String — 2-3 sentence executive summary for the doctor)
- `concerningMarkers` (Array — flagged abnormal items)
- `markerTrends` (Array — changes across visits, e.g., `previousValue -> currentValue`, `direction: 'up' | 'down' | 'stable'`)
- `possibleConditions` (Array of objects):
  - `condition` (String)
  - `confidence` (Enum: `'low' | 'moderate' | 'high'`)
  - `reasoning` (String)
- `recommendedFocusAreas` (Array of Strings — e.g., `"Evaluate iron-deficiency anemia; check ferritin & dietary history"`)
- `doctorStatus` (Enum: `'pending_review' | 'reviewed'`)
- `doctorNotes` (String)
- `createdAt` (Date)

---

## 4. Core API Endpoints (Planned)

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verify server & MongoDB connection status |
| `GET / POST` | `/api/patients` | Search/list patients or register a new patient |
| `POST` | `/api/reports/analyze` | Upload image(s), run AI extraction + history trend comparison, save `Report` + `ClinicalSummary` |
| `GET` | `/api/summaries` | Fetch summaries for Doctor's workstation (filterable by `pending_review` / `reviewed`) |
| `PATCH` | `/api/summaries/[id]` | Doctor marks summary as reviewed and saves clinical notes |
