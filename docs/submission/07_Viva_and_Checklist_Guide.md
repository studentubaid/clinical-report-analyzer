# Demo Video Script, Viva Prep & Final Submission Checklist

*(Sections 16.3, 16.4 & Appendix B of the Semester Project Guide)*

---

## 1. Demo Video Recording Script (3–5 Minutes — Record Yourself)

Record your screen with your voice on the **live Vercel URL** (`https://clinical-report-analyzer.vercel.app`), then upload to YouTube (Unlisted) or Google Drive ("Anyone with the link can view").

| Time | What to Show on Screen | What to Say |
| :--- | :--- | :--- |
| **0:00 – 0:30** | Open `https://clinical-report-analyzer.vercel.app/` (clinic hero banner & intro cards). | Introduce the real clinical problem: patients bring multi-page reports from different labs with varying MRNs, forcing doctors to waste time reading raw scans. State your one-line pitch. |
| **0:30 – 1:15** | Open `/login`, log in as **Admin** (`admin` / `admin123`) in Tab 1 → show `/admin` stats, create a test nurse or show staff toggles & reset password. Open `⋮` menu to show **Change Password**. | Explain why only Admins can create Nurse/Doctor accounts and how multi-tab sessions allow Nurse, Doctor, and Admin tabs to stay logged in simultaneously. |
| **1:15 – 2:30** | In Tab 2, log in as **Nurse** (`nurse1` / `nurse123`) → search patient by CNIC/MRN (`MRN-1001` / `35202-1001001-1`) → register a patient or select `MRN-1001` → upload **multiple files** (e.g., lab PDF + prescription image) → click **Analyze & Send to Doctor**. Also show **1 error case** (e.g., invalid 5-digit CNIC or unsupported file rejected cleanly). | Show real Gemini 3.5 Flash output (extracted markers + urgency badge) and explain that real errors never silently fake results. |
| **2:30 – 3:30** | In Tab 3, log in as **Doctor** (`doctor1` / `doctor123`) → show compact queue list (`Pending`, `Reviewed`, `All`) → **Search by CNIC or MRN** → click a row to expand **Summary → Highlighted Markers → Possible Considerations & Focus Areas → Biomarker Trend (`↑`/`↓`)** → add consultation note → click **Mark Reviewed** → refresh page to prove MongoDB Atlas persistence. | Highlight how cross-report trend detection works across visits and how MRN + CNIC search bridges multiple external labs. |
| **3:30 – 4:30** | Briefly show architecture diagram / `src/lib/aiAnalyzer.js` + `src/lib/trendEngine.js` + `src/models/` + MongoDB Atlas / Vercel dashboard. | Walk through the 7-step AI pipeline (Input → Validate → Prepare → Gemini 3.5 Flash → Verify JSON → Store in Atlas → Present to Doctor). |
| **4:30 – 5:00** | Return to homepage disclaimer / future work slide. | Summarize impact, honest limitations (medical disclaimer, per-user AI rate limit, Vercel Blob scan archival), and future roadmap. |

---

## 2. Viva Questions & Prepared Answers (Section 16.4)

1. **"Walk me through what happens from click to database when a nurse uploads reports."**
   - `NurseWorkstation.js` sends a `FormData` `POST` via `authFetch` (carrying tab `Bearer` token + `HttpOnly` cookie) to `/api/reports/analyze`.
   - The Route Handler checks Nurse/Admin auth (`requireRole`), validates file count (`<=10`), size (`<=10 MB`), and MIME type (`image/*`, `application/pdf`), fetches up to 5 prior reports from MongoDB Atlas, and sends all file buffers + history to `analyzeClinicalDocument()` in `src/lib/aiAnalyzer.js`.
   - Gemini 3.5 Flash returns structured JSON; `computeMarkerTrends()` in `src/lib/trendEngine.js` computes deterministic `up`/`down`/`stable`/`new` deltas; `Report` and `ClinicalSummary` are saved in MongoDB Atlas.

2. **"Where do you validate input and check user authorization?"**
   - **Page routing**: `src/proxy.js` checks session cookies optimistically; Server Components (`src/app/nurse/page.js`, `doctor/page.js`, `admin/page.js`) verify signed tokens & role via `getSessionUser()`.
   - **API routes**: Every protected endpoint calls `requireRole([...])` in `src/lib/auth.js`, which verifies the HMAC-SHA256 signature AND checks `user.isActive` in MongoDB. Input validation runs server-side in each route (`normalizeCnic()` in `src/lib/cnic.js`, file MIME/size checks in `reports/analyze/route.js`, password length/hash check in `change-password/route.js`).

3. **"What happens if the AI returns invalid output or the API fails?"**
   - `parseJsonResponse()` strips markdown fences and throws if invalid JSON; `runGeminiExtraction()` retries `gemini-3.5-flash-lite` ONLY on `404` model-not-found errors, and otherwise throws a `502` error returned clearly to the nurse UI—never silently substituting fake demo medical numbers when `AI_MODE=gemini`.

4. **"Why did you choose MongoDB Atlas, Next.js App Router, and Gemini 3.5 Flash?"**
   - **Next.js App Router (Path A)**: Keeps React UI and secure Node.js API routes in one repo with native Vercel deployment and no CORS setup.
   - **MongoDB Atlas + Mongoose**: Medical lab reports have varying markers and nested arrays (`extractedMarkers[]`, `markerTrends[]`, `prescribedMedications[]`), which map naturally to MongoDB documents while enforcing strict schemas and `sparse` unique indexes on `cnicNormalized`.
   - **Gemini 3.5 Flash**: Supports native multimodal PDF + image reading in one call with `responseMimeType: "application/json"` and a free Google AI Studio tier.

5. **"Why did you add CNIC alongside MRN?"**
   - External labs and hospitals issue different MRNs per facility. Adding a unique 13-digit CNIC (`cnicNormalized`) anchors all reports to one patient identity across labs, while `externalMrn` and dual search let doctors find summaries by either CNIC or MRN.

6. **"Show me one challenge you solved during deployment."**
   - Two real examples: (a) Google retired `gemini-2.5-flash` (`404 NOT_FOUND`), fixed by upgrading to `gemini-3.5-flash` with strict error reporting; (b) Next.js prefetched `/nurse` while signed out and cached the `/login` redirect, fixed by `prefetch={false}` and `window.location.assign()` on login/logout.

---

## 3. Appendix B — Remaining Manual Checks Before You Submit

- [ ] Fill in your **University Roll Number / Student ID** in `01_Project_Proposal.md`, `04_Final_Project_Report.md`, and `05_Presentation_Slides.md` (and re-export PDFs if you edit the HTML/MD).
- [ ] Add **real user interview quotes** (from 5 nurses/doctors/testers) and **20-input AI evaluation results** in `03_Testing_and_AI_Evaluation.md` & Chapter 6 of the Final Report.
- [ ] Capture **real screenshots** of the live Vercel app (desktop + mobile 360px) and add them to `README.md` / Report if required by your instructor.
- [ ] Record your **3–5 minute demo video** on `https://clinical-report-analyzer.vercel.app` and upload it (Unlisted YouTube / Google Drive).
- [ ] Confirm in **Vercel → Environment Variables** that `MONGODB_URI`, `AI_MODE=gemini`, `GEMINI_API_KEY`, and `AUTH_SECRET` are set, and verify the live link works on **phone mobile data** before the deadline.
