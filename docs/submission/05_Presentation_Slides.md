# Presentation Slides — ClinicalPulse AI

*(12-Slide Presentation Deck — Printable 16:9 PDF exported as `ClinicalPulse_AI_Slides.pdf`)*

---

## Slide 1 — Title
- **ClinicalPulse AI**: Clinical Report Analyzer & Longitudinal Decision Support System
- **Live App**: `https://clinical-report-analyzer.vercel.app`
- **GitHub**: `github.com/studentubaid/clinical-report-analyzer`
- **Presenter**: Ubaid ur Rehman (`[Roll Number]`) · December 2026

## Slide 2 — The Real Clinical Problem
- Outpatient clinics receive multi-page lab PDFs, blood panels, and handwritten prescriptions from many labs.
- **Pain points**:
  1. Doctors waste consultation minutes reading raw pages.
  2. Gradual biomarker changes (e.g., falling Hemoglobin, rising HbA1c) are easy to miss across visits.
  3. Each external lab prints a different MRN, breaking patient continuity.

## Slide 3 — Why Existing Tools Fall Short
- **Manual Paper Review**: Slow, unsearchable, no cross-visit trend table.
- **Hospital EHRs**: Expensive; rarely parse third-party lab photos/PDFs.
- **Pasting into ChatGPT**: Fails the **ChatGPT test** (no CNIC-anchored DB history, no Nurse→Doctor workflow, no role security) and **Remove-the-AI test** (without AI extraction, scanning reports stops working).

## Slide 4 — Our Solution & Live Workflow
1. **Admin (`/admin`)**: Provisions Nurse and Doctor accounts; controls active access.
2. **Nurse Counter (`/nurse`)**: Searches/registers patient by unique **13-digit CNIC + MRN**, uploads **multiple images/PDFs** at once.
3. **AI + Trend Engine**: Extracts markers & compares against prior visits.
4. **Doctor Queue (`/doctor`)**: Compact expandable list, **MRN & CNIC search**, top-placed **Considerations & Focus Areas**, and review notes.

## Slide 5 — System Architecture (Next.js Path A on Vercel)
- Browser (`/nurse`, `/doctor`, `/admin`) → Vercel Next.js Server (`src/proxy.js` + Node.js Route Handlers) → **MongoDB Atlas** (`clinical_ai`) + **Google Gemini 3.5 Flash**.
- Zero direct browser-to-DB or browser-to-AI calls; all secrets stored in `.env.local` / Vercel Environment Variables.

## Slide 6 — 7-Step Engineered AI Pipeline (Level 3)
1. **Input**: Multi-file images/PDFs + patient CNIC/MRN.
2. **Validate**: Auth role check, MIME type & 10 MB limit.
3. **Prepare**: In-memory buffers + up to 5 prior reports from Atlas.
4. **AI Model**: `gemini-3.5-flash` (`responseMimeType: "application/json"`).
5. **Verify**: Strict JSON parse + deterministic JS delta math (`src/lib/trendEngine.js`) + explicit `502` on errors.
6. **Store**: Persist `Report` & `ClinicalSummary` in MongoDB Atlas.
7. **Present**: Nurse extraction preview + prioritized Doctor Queue.

## Slide 7 — Data Model & CNIC Architectural Decision
- **4 Collections**: `staffusers`, `patients`, `reports`, `clinicalsummaries`.
- **Key Decision**: External labs print different MRNs (`externalMrn`), so **13-digit CNIC (`cnicNormalized`, unique sparse index)** serves as the master patient anchor across labs, enabling dual **MRN + CNIC** search.

## Slide 8 — Security, Multi-Tab Auth & Password Management
- `scryptSync` + 16-byte salt password hashing + `timingSafeEqual` verification.
- Admin-only user creation (no public self-signup).
- **Multi-Tab Isolation**: Per-tab `sessionStorage` Bearer tokens + role-scoped `HttpOnly` cookies allow Doctor and Admin tabs simultaneously.
- Top-right `⋮` menu provides self-service **Change Password** & **Sign Out**.

## Slide 9 — Real Engineering Challenges Solved
- **Gemini `2.5-flash` 404 Retirement** → Upgraded to `gemini-3.5-flash` & removed silent demo fallback.
- **Next.js Prefetch Redirect Loop** → Fixed with `prefetch={false}` and `window.location.assign()` on login/logout.
- **Login Latency** → Pooled MongoDB + 15s user cache cut cold login `1809 ms → 673 ms` and warm logins to `265–336 ms`.

## Slide 10 — Testing & Verification
- `npm run build` exited `0` (all 17 routes compiled).
- **16 / 16 verified test cases**: `401`/`403`/`404` security checks, `400`/`409`/`201` CNIC rules, multi-tab isolation, single & multi-file real PDF Gemini extraction, longitudinal trend deltas, and Doctor MRN/CNIC search.

## Slide 11 — Honest Limitations & Future Roadmap
- **Medical Disclaimer**: Decision support only, never autonomous diagnosis.
- **Limitations & Next Steps**: Add per-user daily AI rate counter, **Vercel Blob** archival for viewing original scans, and expand 20-sample / 5-user clinical evaluation.

## Slide 12 — Live Demo & Q&A
- **Live URL**: `https://clinical-report-analyzer.vercel.app`
- **Starter Evaluator Accounts**: `nurse1 / nurse123` · `doctor1 / doctor123` · `admin / admin123`
- Ready for live walkthrough & viva questions!
