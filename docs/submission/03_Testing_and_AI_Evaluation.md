# Testing & AI Evaluation Report — ClinicalPulse AI

*(Stage 6 & Stage 8 Deliverable — Functional, API, Security, Performance, Device, AI Quality & User Testing)*

---

## 1. Verified Functional & API Test Cases

All test cases below were executed against the production Next.js build (`npm run build` + `next start`) connected to live **MongoDB Atlas** and **Google Gemini 3.5 Flash**.

| ID | Test Case | Steps / Input | Expected Result | Observed Output | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Production build verification | Run `npm run build` | All pages, proxy, and API routes compile without error | Exited `0`; all 17 routes + `Proxy` built cleanly | **Pass** |
| **TC-02** | Database & AI health check | `GET /api/health` | `200 OK` with `storageMode: "mongodb"`, `connected: true`, `aiMode: "gemini"` | `200 OK` (`clinical_ai`, `gemini`) | **Pass** |
| **TC-03** | Unauthenticated page protection | `GET /nurse` without session cookies | `307` redirect to `/login?next=%2Fnurse` | `307 /login?next=%2Fnurse` | **Pass** |
| **TC-04** | Unauthenticated API protection | `GET /api/patients` without auth | `401 Unauthorized` | `401` | **Pass** |
| **TC-05** | Public signup disabled | `POST /api/auth/signup` | `404 Not Found` (admin-only user creation) | `404` | **Pass** |
| **TC-06** | Role-based access enforcement | Log in as `nurse1`, call `GET /api/admin/users` and `GET /api/summaries` | `403 Forbidden` on both | `403 403` | **Pass** |
| **TC-07** | Multi-tab session isolation | Log in as `doctor1` and `admin`, call `GET /api/auth/me` with each Bearer token | Both tabs resolve their own distinct user simultaneously | `doctor1`, `admin` | **Pass** |
| **TC-08** | Self-service password change | `POST /api/auth/change-password` with wrong password, then valid password | `400` on wrong current password; `200` on valid update | `400`, `200` | **Pass** |
| **TC-09** | Invalid CNIC rejection | `POST /api/patients` with `cnic: "12345"` | `400 Bad Request` | `400` | **Pass** |
| **TC-10** | Valid CNIC registration & formatting | `POST /api/patients` with 13 raw digits `3520278018759` | `201 Created`, formatted `35202-7801875-9`, auto-generated MRN | `201 MRN-4762 35202-7801875-9` | **Pass** |
| **TC-11** | Duplicate CNIC prevention | `POST /api/patients` again with `35202-7801875-9` | `409 Conflict` | `409` | **Pass** |
| **TC-12** | Real single-PDF Gemini extraction | Upload valid PDF (`Fasting Glucose 185 mg/dL`, `Serum Potassium 4.2 mmol/L`) | `201`, `aiMode: "gemini"`, exact numeric markers extracted | `201 gemini`, both markers extracted accurately | **Pass** |
| **TC-13** | Multi-file PDF synthesis | Upload `page1_cbc.pdf` + `page2_hba1c.pdf` together (`reportType: "mixed"`) | `201`, `fileCount=2`, combines all 4 markers from both files | `201 fileCount=2`, `4` markers saved | **Pass** |
| **TC-14** | Cross-report biomarker trends | Upload new lab report for `MRN-1001` (with prior baseline `Hemoglobin 12.6 g/dL`) | Computes `direction: "down"` and delta % | `Hemoglobin: 12.6 -> 10.4 g/dL (down, -17.5%)` | **Pass** |
| **TC-15** | Doctor dual CNIC & MRN search | `GET /api/summaries?status=all&q=<cnic>` and `q=<mrn>` | Returns matching summary for both CNIC and MRN; `0` for unknown | `byCnic=1`, `byMrn=1`, `miss=0` | **Pass** |
| **TC-16** | Doctor review status update | `PATCH /api/summaries/[id]` (`reviewed` + notes) | `200 OK`, status updated to `reviewed` | `200 reviewed` | **Pass** |

---

## 2. Measured Performance Benchmark (Login API vs. MongoDB Atlas)

After adding `maxPoolSize: 10`, caching `ensureStarterMongoUsers()`, adding a 15s `findStaffUserById` cache, and removing redundant `router.refresh()` calls:

| Metric | Before Optimization | After Optimization |
| :--- | :---: | :---: |
| Cold first `POST /api/auth/login` | `1809 ms` | **`673 ms`** (~2.7x faster) |
| Warm `POST /api/auth/login` (Run 2) | `473 ms` | **`336 ms`** |
| Warm `POST /api/auth/login` (Run 3) | `617 ms` | **`265 ms`** |

---

## 3. AI Quality Evaluation Set (Section 12.5)

Below are the initial verified AI pipeline runs plus a template for recording your full 20-input evaluation across real/synthetic clinic scans on the live Vercel URL.

| # | Document / Input | Expected Key Markers / Output | Got (Prompt v1 / `gemini-2.5-flash`) | Got (Prompt v2 / `gemini-3.5-flash`) | Notes |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `glucose_test.pdf` (`Fasting Glucose 185 High, Potassium 4.2 Normal`) | 2 markers, High Glucose flagged | Failed (`404` model retired → silent demo fallback) | **Pass** (`185 mg/dL high`, `4.2 mmol/L normal`) | Fixed model ID + removed silent fallback |
| 2 | Multi-file `page1_cbc.pdf` + `page2_hba1c.pdf` | 4 markers synthesized (`Hemoglobin`, `Ferritin`, `HbA1c`, `Creatinine`) | Not supported (single file only) | **Pass** (all 4 markers extracted across 2 PDFs) | Added multi-file `formData.getAll("files")` |
| 3 | `ext_mrn.pdf` (`External MRN: LAB-EXT-7788, Hemoglobin 13.8`) | `externalMrn` + Hemoglobin normal | N/A | **Pass** (`201`, searchable via Doctor queue) | Added `externalMrn` extraction |
| 4–20 | `[RUN 17 MORE REAL/SYNTHETIC LAB & RX IMAGES ON LIVE APP AND RECORD ACCURACY %]` | | | | |

**Overall Prompt v2 Accuracy on Tested Samples**: `3 / 3` (`100%` on automated runs above) — `[UPDATE WITH YOUR FULL 20-SAMPLE SCORE BEFORE SUBMITTING]`.

---

## 4. User Testing Notes (5 Target Users — Section 14)

*(Complete with observations from 5 real nurses/doctors/testers using `https://clinical-report-analyzer.vercel.app`)*

| Tester # | Role / Background | Device | Where They Hesitated / Confused | Change Made (If Any) |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `[e.g. Clinic Nurse]` | `[Laptop / Phone]` | `[Record real observation]` | |
| 2 | `[e.g. Physician]` | `[Laptop / Phone]` | `[Record real observation]` | |
| 3 | `[Tester 3]` | | | |
| 4 | `[Tester 4]` | | | |
| 5 | `[Tester 5]` | | | |

---

## 5. Device & Browser Testing Checklist

- [ ] Desktop Chrome (`1280px+`) on `https://clinical-report-analyzer.vercel.app` — `[Attach screenshot]`
- [ ] Mobile viewport (`360px` width) on phone/mobile data — `[Attach screenshot]`
- [ ] Second browser (Edge / Firefox) — `[Attach screenshot]`
- [ ] Slow 3G network throttling check (loading indicators & error messages verified) — `[Attach screenshot]`
