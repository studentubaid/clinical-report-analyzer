# Requirements & System Design Document — ClinicalPulse AI

*(Stage 3 Deliverable — User Stories, Wireframes, Architecture, Database Schema, and API Design)*

---

## 1. User Stories & Acceptance Criteria

### US-01: Staff Authentication & Password Management
**As a** clinic staff member (Nurse, Doctor, or Admin), **I want to** sign in securely with my role credentials and update my password when needed **so that** patient data is only accessible to authorized staff and multiple roles can stay logged in across tabs.
- **Acceptance Criteria**:
  - Passwords are hashed using `scrypt` with random 16-byte salts (`src/lib/password.js`).
  - `/nurse`, `/doctor`, and `/admin` redirect unauthenticated visitors to `/login`.
  - Wrong role returns an Access Restricted screen; API endpoints return `401` / `403`.
  - Tab sessions use `sessionStorage` Bearer tokens plus role-scoped `HttpOnly` cookies so Doctor and Admin tabs work independently.
  - Top-right `⋮` menu provides **Change Password** (`POST /api/auth/change-password`) and **Sign Out**.

### US-02: Admin-Only Staff Management
**As a** Clinic Admin, **I want to** create, enable/disable, and reset passwords for Nurse and Doctor accounts **so that** only verified staff can enter the clinical portal.
- **Acceptance Criteria**:
  - Public self-signup is disabled (`/api/auth/signup` removed).
  - `/admin` displays clinic metrics (active nurses, active doctors, patients, reports, pending/reviewed summaries).
  - Admin cannot accidentally disable or demote their own active admin account.

### US-03: CNIC-Anchored Patient Registration & Search
**As a** reception nurse, **I want to** search or register patients by 13-digit CNIC, clinic MRN, or name **so that** reports from different labs are always linked to the exact same patient.
- **Acceptance Criteria**:
  - New patients require a valid 13-digit CNIC (auto-formatted as `XXXXX-XXXXXXX-X`).
  - Duplicate CNIC or MRN returns `409 Conflict` with the existing patient's MRN and name.
  - Searching by CNIC works with or without dashes.

### US-04: Multi-File Report/Prescription Upload & AI Trend Analysis
**As a** reception nurse, **I want to** upload multiple report images or PDFs at once and send an AI clinical summary to the doctor **so that** the doctor sees abnormal markers and visit-to-visit changes immediately.
- **Acceptance Criteria**:
  - Accepts up to 10 `PNG`, `JPG`, `WebP`, or `PDF` files (`<= 10 MB` each); rejects unsupported files clearly.
  - Shows loading state, thumbnail/PDF preview chips, and extracted markers upon completion.
  - Compares new biomarkers against prior stored reports (`up`, `down`, `stable`, `new`).
  - Surfaces clear `502` error if Gemini fails when `AI_MODE=gemini` (never substitutes fake demo numbers).

### US-05: Doctor Queue, Dual MRN/CNIC Search & Review Workflow
**As a** physician, **I want to** view incoming summaries as a compact expandable list, search by MRN or CNIC, see considerations and focus areas first, and mark cases reviewed **so that** I can process patient charts rapidly.
- **Acceptance Criteria**:
  - Filter tabs: `Pending`, `Reviewed`, `All`, plus `Search MRN or CNIC...` matching clinic MRN, CNIC, and extracted `externalMrn`.
  - Clicking any row expands **Summary → Highlighted Markers → Possible Considerations & Focus Areas → Biomarker Trend → Medications → Consultation Notes**.
  - Saving notes and clicking **Mark Reviewed** persists to MongoDB Atlas via `PATCH /api/summaries/[id]`.

---

## 2. Screen & Wireframe Map

| Route | Role | Key UI Elements |
| :--- | :--- | :--- |
| `/` | Public Landing | Clinic hero banner with overlaid action buttons (`Nurse Counter`, `Doctor Queue`, `Admin Panel`, `Staff Sign In`), workflow guide with images, and benefits strip. |
| `/login` | Public | Minimalist username/password form + quick-fill starter buttons + admin-only creation notice. |
| `/nurse` | Nurse / Admin | 2-column workspace: left **Patient** search/select + collapsible `+ New Patient` (with CNIC auto-format); right **Analyze Documents** type pills + multi-file drag-dropzone + result card. |
| `/doctor` | Doctor / Admin | `Pending` / `Reviewed` / `All` tabs + `Search MRN or CNIC...` + compact expandable list rows with top-placed Considerations & Focus Areas. |
| `/admin` | Admin only | 6 clinic metric cards + `+ Add Staff User` modal + staff table with role badges, Active/Disabled switch, and `Reset Password` modal. |

---

## 3. System Architecture

```text
User Browser (React 19 Client Components + sessionStorage Tab Token)
   │  HTTPS + HttpOnly Role Cookies + Bearer Token
   ▼
Vercel Next.js 16 Server
   ├── src/proxy.js (Optimistic unauthenticated redirect)
   ├── Server Component Pages (/nurse, /doctor, /admin) ──▶ Role check via src/lib/auth.js
   └── Route Handlers (/api/*)
          ├── src/lib/clinicalStore.js ──▶ MongoDB Atlas (Mongoose + global.mongoose pool)
          ├── src/lib/aiAnalyzer.js    ──▶ Google Gemini API (gemini-3.5-flash)
          └── src/lib/trendEngine.js   ──▶ Deterministic cross-report delta calculation
```

---

## 4. Database Schema (MongoDB Atlas via Mongoose)

| Collection | Model File | Key Fields | Relationships & Indexes |
| :--- | :--- | :--- | :--- |
| `staffusers` | `src/models/StaffUser.js` | `_id`, `username` (unique), `fullName`, `role` (`nurse\|doctor\|admin`), `department`, `passwordHash`, `isActive`, `createdAt` | Staff accounts created/managed by Admin |
| `patients` | `src/models/Patient.js` | `_id`, `mrn` (unique), `cnic` (`XXXXX-XXXXXXX-X`), `cnicNormalized` (unique, sparse), `fullName`, `age`, `gender`, `phone`, `createdAt` | Master patient identity anchored by CNIC |
| `reports` | `src/models/Report.js` | `_id`, `patientId` (ObjectId), `reportType` (`lab_report\|prescription\|imaging_summary\|mixed`), `reportDate`, `uploadedBy`, `originalFileName`, `externalMrn`, `extractedMarkers[]`, `prescribedMedications[]`, `rawAiNotes` | Belongs to `Patient` (`patientId` indexed) |
| `clinicalsummaries` | `src/models/ClinicalSummary.js` | `_id`, `patientId` (ObjectId), `sourceReportIds[]`, `urgencyLevel` (`routine\|attention\|urgent`), `triageSummary`, `concerningMarkers[]`, `markerTrends[]`, `possibleConditions[]`, `recommendedFocusAreas[]`, `doctorStatus` (`pending_review\|reviewed`), `doctorNotes`, `createdAt` | Belongs to `Patient`; references `Report[]` |

---

## 5. API Design

| Method | Endpoint | Purpose | Auth / Role |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Check server, AI mode, and MongoDB Atlas status | Public |
| `POST` | `/api/auth/login` | Verify `scrypt` password, set role cookie & return tab token | Public |
| `POST` | `/api/auth/logout` | Clear role session cookie | Public / Session |
| `GET` | `/api/auth/me` | Resolve active tab/cookie user | Authenticated |
| `POST` | `/api/auth/change-password` | Verify current password & update hash | `nurse`, `doctor`, `admin` |
| `GET` | `/api/admin/users` | List staff users (without hashes) & clinic stats | `admin` |
| `POST` | `/api/admin/users` | Create Nurse, Doctor, or Admin account | `admin` |
| `PATCH` | `/api/admin/users/[id]` | Enable/disable staff, edit role/dept, reset password | `admin` |
| `GET` | `/api/patients?q=` | Search patients by CNIC, MRN, or name | `nurse`, `doctor`, `admin` |
| `POST` | `/api/patients` | Register patient with validated unique 13-digit CNIC | `nurse`, `admin` |
| `POST` | `/api/reports/analyze` | Upload 1–10 images/PDFs → Gemini extraction + trends → save Report & Summary | `nurse`, `admin` |
| `GET` | `/api/summaries?status=&q=` | Fetch summaries filtered by review status & MRN/CNIC/externalMrn | `doctor`, `admin` |
| `PATCH` | `/api/summaries/[id]` | Save doctor notes & update `pending_review` / `reviewed` | `doctor`, `admin` |
