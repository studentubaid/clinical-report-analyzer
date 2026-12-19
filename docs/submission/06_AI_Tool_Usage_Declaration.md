# AI-Tool Usage Declaration

*(Required Deliverable — Section 16.5 & Section 19: Academic Integrity and Use of AI Coding Tools)*

- **Project**: ClinicalPulse AI — Clinical Report Analyzer & Decision Support System
- **Student**: Ubaid ur Rehman (`70177775@student.uol.edu.pk`) · Student ID: `[INSERT YOUR ROLL NUMBER]`
- **Repository**: [https://github.com/studentubaid/clinical-report-analyzer](https://github.com/studentubaid/clinical-report-analyzer)
- **Live URL**: [https://clinical-report-analyzer.vercel.app](https://clinical-report-analyzer.vercel.app)

---

## 1. AI Tools Used During Development

| Tool | Purpose & How It Was Used | Human Verification & Ownership |
| :--- | :--- | :--- |
| **Google Antigravity (AI Coding Assistant)** | Assisted step-by-step with Next.js App Router scaffolding, Mongoose schema design, writing REST API route handlers, refactoring CSS into a minimalist palette, diagnosing a `gemini-2.5-flash` 404 deprecation and Next.js prefetch redirect loop, and drafting documentation. | Every architecture decision (MongoDB Atlas selection, Vercel deployment workflow, Admin-only user creation, Doctor expandable list view, 3-dot account menu, multi-file upload, and CNIC + MRN dual identity) was directed, reviewed, and tested by the student locally and on Vercel. |
| **Nano Banana (`image-generator`)** | Generated 3 custom editorial clinical images (`public/images/clinic-hero.jpg`, `public/images/workflow-nurse.jpg`, `public/images/workflow-doctor.jpg`) and 2 pre-implementation UI design mockups. | Reviewed visually before implementation and adjusted per design feedback. |
| **Google Gemini API (`gemini-3.5-flash`)** | Runtime AI engine inside `src/lib/aiAnalyzer.js` that extracts structured biomarkers and medications from uploaded lab report images and PDFs. | Prompt rules, JSON parsing, error handling, and deterministic delta checks (`src/lib/trendEngine.js`) were tested with real PDFs and verified. |

---

## 2. Student Understanding & Code Ownership Statement

I declare that:
1. I understand the architecture, database schemas, authentication/authorization checks, AI pipeline, and deployment configuration of this project and can explain and modify the codebase during the viva.
2. All automated test outputs reported in `docs/submission/03_Testing_and_AI_Evaluation.md` and the final report were genuinely executed against this codebase.
3. No real patient confidential records (PHI) or secret API keys/passwords were committed to GitHub.

**Signature / Date**: Ubaid ur Rehman — `[INSERT DATE]`
