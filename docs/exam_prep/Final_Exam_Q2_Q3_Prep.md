# Final Exam Prep — Question 2 & Question 3 (ME02320 | Intro to AI)

**Instructor**: Dr. Muhammad Awais · **Paper Format**: 3 Questions  
- **Question 1**: Before Mid *(covered in your mid-term syllabus)*  
- **Question 2**: **Any AI Product** — System Architecture Diagram + Tech Stack + Reasoning  
- **Question 3**: **Your Project (`ClinicalPulse AI`)** — Architecture, Tech Stack, Pipeline, Data, Security & Viva-style Reasoning

---

## PART A — How to Crush Question 2 (Any AI Product)

### 1. The 5-Stage Diagram Pattern (Matches `architecture question_.jpg`)

No matter what AI product Dr. Awais asks about on the exam, draw **5 dashed vertical stage boxes across the top** + **1 dashed Backend Infrastructure bar across the bottom** + a **Legend**:

1. **Stage 1 — `USER & INPUT`**: User input type (Text / Photo / PDF / Audio / Sensor JSON) + Client Pre-processing (validation, resize, tokenization, cleaning).
2. **Stage 2 — `PRE-ANALYSIS / ROUTING / CONTEXT`**: Auth check, rate limit, safety/format check, and loading user history or retrieved context (RAG / DB).
3. **Stage 3 — `CORE AI ENGINE`**: Exact model(s) used (e.g., Vision CNN / BERT / Whisper / Gemini LLM / Embeddings), task rules, and prompt/inference step.
4. **Stage 4 — `VERIFICATION & POST-PROCESSING`**: JSON schema parse, confidence threshold check, deterministic calculation, or fallback/re-try loop.
5. **Stage 5 — `STORAGE & OUTPUT`**: Persist structured result + history in DB (`MongoDB` / `PostgreSQL`) and render actionable UI (score, flags, recommendations, export).
6. **Bottom Bar — `BACKEND INFRASTRUCTURE`**:
   - **Frontend**: `React / Next.js` (why: component-based responsive UI, fast state updates)
   - **Backend**: `Node.js` (Next.js API Routes / Express) — *All AI keys & DB access run here, never in the browser!*
   - **Database**: `MongoDB Atlas` (unstructured/nested JSON documents) OR `PostgreSQL` (strict relational tables / transactions)
   - **Security Layer**: Env vars, password hashing (`scrypt`/`bcrypt`), input validation, rate limits
   - **Legend**: Solid arrow (`Primary data flow`), Dashed arrow (`Internal / API call`), White box (`Main component`), Shaded box (`Sub-component`)

---

### 2. Three Complete Worked Question-2 Examples (Likely Exam Systems)

#### Example A: Campus Policy RAG Assistant (Question-Answering over University Handbooks)
- **Data Type**: PDF handbooks = **Unstructured**; Chunk metadata & user logs = **Structured**.
- **AI Pipeline (5 Stages)**:
  1. `USER & INPUT`: Student question + Admin PDF handbook upload → text cleaning & chunking.
  2. `EMBEDDING & RETRIEVAL`: Convert query to vector (`embedding-001`) → top-k cosine similarity search in Vector DB.
  3. `LLM GENERATION ENGINE`: Pass retrieved chunks + strict prompt (*"Answer ONLY from context; cite page number; log if unanswered"*) to Gemini / LLM.
  4. `VERIFICATION`: Check citation presence + confidence / fallback (*"Not found in handbook — logged for admin"*).
  5. `STORAGE & OUTPUT`: Save Q&A log & unanswered query count in DB → Display answer with clickable page citations.
- **Tech Stack & Reason**:
  - Frontend: **Next.js / React** (clean chat + cited PDF panel)
  - Backend: **Node.js** (keeps API keys & retrieval logic server-side)
  - Database: **MongoDB Atlas Vector Search** or **PostgreSQL + pgvector** (stores chunks + embeddings + query logs together)
  - AI: **Embeddings API + LLM** (RAG prevents hallucinating fake university rules)
- **Evaluation Metric**: Retrieval Recall@K (did top-K chunks contain the right page?) + Citation Faithfulness / Answer Accuracy.

#### Example B: Crop Leaf Doctor (Plant Disease Detection for Farmers)
- **Data Type**: Leaf photos = **Unstructured**; Field profiles & scan logs = **Structured**.
- **ML Setting & Output**: **Supervised Image Classification** (Disease Grade/Class + Confidence %) + **Structured Generation** (3–5 treatment steps in Urdu/English).
- **5 Stages**:
  1. `USER & INPUT`: Farmer uploads leaf photo + selects crop & field → resize/compress (`<= 5 MB`), MIME check.
  2. `VALIDATION & HISTORY`: Auth check + fetch last 3 scans for that field.
  3. `VISION + LLM ENGINE`: Image classifier (CNN / Vision LLM) predicts disease + confidence → LLM generates localized Urdu/English prevention & treatment JSON.
  4. `CONFIDENCE GUARD`: **If `confidence < 0.60`, loop back asking farmer to retake a clearer photo.**
  5. `STORAGE & OUTPUT`: Save photo URL (Cloud/Blob) + scan history in DB → Treatment checklist + `"Was this correct?"` feedback.
- **Tech Stack & Reason**:
  - Frontend: **Next.js (Mobile-first React)** (farmers use phones)
  - Backend: **Node.js** + **Cloud Storage (Vercel Blob / Cloudinary)** (serverless has no permanent disk for photos)
  - Database: **MongoDB Atlas** or **PostgreSQL** (stores field profiles + scan history)
  - AI: **CNN / Roboflow / Vision LLM** (vision model classifies disease; LLM explains treatment simply)
- **Why Accuracy Alone Is Misleading**: If 95% of leaves are healthy and 5% have severe blight, predicting "Healthy" always gives 95% accuracy but misses 100% of diseased crops → use **Precision, Recall, F1-Score, and Confusion Matrix**.

#### Example C: Receipt-Scan Expense Tracker
- **Data Type**: Receipt photo = **Unstructured**; Extracted items/totals & monthly budgets = **Structured**.
- **5 Stages**:
  1. `USER & INPUT`: Upload receipt photo → size/type check + image compression.
  2. `OCR & EXTRACTION`: Vision LLM / OCR extracts `{ shop, date, items[], total }` as strict JSON.
  3. `CATEGORIZATION & RULES`: Classify into `Food / Transport / Bills` + compare against monthly budget.
  4. `ANOMALY & INSIGHT`: Detect unusual spending spikes vs. user's past 3 months.
  5. `STORAGE & OUTPUT`: Save expense rows in **PostgreSQL** (chosen because financial totals & monthly `SUM/GROUP BY` queries need strict relational ACID math) → Monthly charts & alerts.

---

## PART B — Question 3: Your Project (`ClinicalPulse AI`) Exam Bank

### 1. Quick-Reference Facts About ClinicalPulse AI
- **Live URL**: `https://clinical-report-analyzer.vercel.app`
- **Frontend**: Next.js 16 (App Router, React 19) + Minimalist CSS
- **Backend**: Node.js Route Handlers (`src/app/api/*`) + `src/proxy.js`
- **Database**: MongoDB Atlas (`clinical_ai`) + Mongoose (`StaffUser`, `Patient`, `Report`, `ClinicalSummary`)
- **AI Model**: Google Gemini `gemini-3.5-flash` (fallback `gemini-3.5-flash-lite`) via `@google/genai`
- **Auth**: `scryptSync` + 16-byte salt + `timingSafeEqual`, HMAC-SHA256 `HttpOnly` role cookies + `sessionStorage` tab Bearer tokens, Admin-only staff creation, `⋮` Change Password.

---

### 2. High-Probability Question-3 Exam Questions & Model Answers

#### Q3.1: Classify every data source in ClinicalPulse AI (Structured / Semi-Structured / Unstructured) and explain preprocessing.
- **Uploaded Lab Report & Prescription Images (`PNG`, `JPG`, `WebP`)**: **Unstructured** pixel data. *Preprocessing*: MIME detection (with filename fallback), size limit (`<= 10 MB`), in-memory `Buffer` conversion & base64 encoding for Gemini.
- **Uploaded Lab PDFs (`application/pdf`)**: **Unstructured / Semi-structured** multi-page document. *Preprocessing*: MIME validation, buffer read, multi-file aggregation (`<= 10` files).
- **Patient Intake & Staff Records (`CNIC`, `MRN`, `age`, `gender`, `username`)**: **Structured** tabular/schema-validated fields. *Preprocessing*: CNIC normalization (`normalizeCnic()` strips non-digits, validates 13 digits, formats `XXXXX-XXXXXXX-X`), username lowercasing/trimming, `scrypt` password hashing.
- **Gemini JSON Response & Trend Records**: **Semi-structured** JSON converted to schema-validated Mongoose documents.

#### Q3.2: Why did you choose MongoDB Atlas + Mongoose instead of PostgreSQL for ClinicalPulse AI?
- **Reason**: Medical reports vary widely (a CBC has Hemoglobin/WBC, a Lipid panel has LDL/HDL, a Prescription has `prescribedMedications[]`, an Imaging report has narrative findings). MongoDB stores variable nested arrays (`extractedMarkers[]`, `markerTrends[]`, `possibleConditions[]`) natively as documents without complex multi-table joins, while Mongoose still enforces schema validation and indexes (`mrn`, `cnicNormalized`).
- **Serverless Detail (`src/lib/mongodb.js`)**: Uses `global.mongoose` connection caching (`maxPoolSize: 10`) so Vercel serverless functions reuse connections instead of exhausting Atlas free-tier connection limits.

#### Q3.3: Why is 13-digit CNIC stored alongside MRN, and why does `cnicNormalized` have a `sparse: true` unique index?
- **Architectural Reason**: Patients bring reports from multiple external labs/hospitals, and **each lab assigns a different MRN**. Only a citizen's **13-digit CNIC** is globally unique across facilities. Anchoring `Patient` on `cnicNormalized` prevents duplicate charts, allows dash-insensitive search (`3520212345671` matches `35202-1234567-1`), and lets doctors search by **CNIC**, **clinic MRN**, OR extracted **`externalMrn`**.
- **Why `sparse: true`**: Older legacy patient records in Atlas without a `cnicNormalized` field would trigger a MongoDB `E11000 duplicate key` crash on `null` if the index weren't `sparse`.

#### Q3.4: Why do you compute biomarker trends in `src/lib/trendEngine.js` instead of letting Gemini compute them?
- **Reason**: LLMs are probabilistic language/vision models and can make subtle arithmetic mistakes or hallucinate differences. Therefore, Gemini's job is strictly **extraction & clinical reasoning**, while `trendEngine.js` deterministically normalizes marker names, parses numbers, and computes exact `up` / `down` / `stable` / `new` deltas and percentages from MongoDB's stored prior reports.

#### Q3.5: Why is ClinicalPulse AI considered Level 3 AI (not a Level 1 ChatGPT wrapper)?
- **Passes ChatGPT Test**: Pasting a single image into ChatGPT has no CNIC-anchored patient database, no automated comparison against previous visits, no Nurse→Doctor→Admin multi-role workflow, and no persistent audit trail.
- **Passes Remove-the-AI Test**: Without Gemini Vision extraction, nurses would have to manually type every lab biomarker and medication from multi-page scans/PDFs, defeating the system's core purpose.
- **Level 3 Criteria**: Multi-file multimodal input + DB-backed longitudinal history context + structured JSON verification + deterministic trend computation + human-in-the-loop doctor review actions.

#### Q3.6: What happens if Gemini fails, returns bad JSON, or is wrong?
- `parseJsonResponse()` strips markdown fences and validates JSON.
- If `gemini-3.5-flash` returns `404`, `aiAnalyzer.js` falls back to `gemini-3.5-flash-lite`.
- On API failure in `AI_MODE=gemini`, it throws an explicit `502` error to the nurse UI—we intentionally removed silent demo fallback so fake lab numbers are never shown as real patient results.
- Clinical safety disclaimer + Doctor review step (`pending_review` → `reviewed`) ensure a licensed clinician always verifies outputs.

#### Q3.7: Why would accuracy be a misleading metric for flagging critical lab markers, and how should AI quality be measured?
- In real clinics, most lab values in routine checkups are normal (class imbalance: e.g., 95% normal, 5% critical). Predicting "normal" for everything gives 95% accuracy while missing life-threatening critical markers!
- Therefore we evaluate using **Precision, Recall (Sensitivity — crucial so critical values aren't missed!), and F1-Score** on abnormal/critical markers, plus field-level **Extraction Exact-Match Accuracy** across an evaluation set of 20+ real/synthetic reports.

#### Q3.8: Trace authentication, authorization, and multi-tab login isolation.
1. Passwords hashed with `crypto.scryptSync` + 16-byte random salt (`src/lib/password.js`), verified with `crypto.timingSafeEqual`.
2. On `POST /api/auth/login`, backend issues an HMAC-SHA256 signed token stored in **both** a role-scoped `HttpOnly` cookie (`clinical_session_nurse`, `clinical_session_doctor`, `clinical_session_admin`) and `sessionStorage` (`clinical_tab_token` via `src/lib/clientAuth.js`).
3. Every API route calls `requireRole([...])` (`src/lib/auth.js`), which verifies the token signature AND checks `user.isActive` in MongoDB.
4. `sessionStorage` isolates tabs even if two accounts (e.g., Doctor + Admin) are open in the same browser, and `window.location.assign()` + `prefetch={false}` prevent Next.js Client Router redirect caching.
