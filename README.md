# EduVector — AI-Assisted Student Application Onboarding & Verification

> **Tagline:** Navigate your journey. Start with confidence.

EduVector is an AI-assisted student application onboarding, document verification, and issue-resolution platform built for the **HCL Customer Onboarding Hackathon Challenge**.

---

## Team

| Member | Role | Ownership |
|---|---|---|
| **Ratnesh Yadav** | Frontend & Student Experience Lead | Student Portal, Tailwind Design System, Guided Application UI/UX, Frontend Integration |
| **Ayush Kalonia** | Backend & System Architecture Lead | Express API (`/api/v1`), MongoDB Models, Auth/RBAC, Cloudinary Storage, Deterministic Validation Engine, Admin Portal Integration |
| **Deepanshu** | AI & Admin Dashboard Lead | AI Microservice (`ai-service/`), Gemini RAG & OCR Document Intelligence, Knowledge Base, Admin Review Experience |

---

## Problem Statement & Parked Candidates

- **Sector Assumption:** Higher Education / University Student Admissions (fictional institution, **100% synthetic data**, demo program: `B.Tech Computer Science`, Intake `2026`).
- **Selected Problem (Problems 1 & 3 combined):** Prospective students frequently submit incomplete applications or upload documents whose details conflict with form entries (e.g., Date of Birth or percentage mismatches), while admissions officers lack a unified, evidence-linked workflow to detect discrepancies early, request clear corrections, and track resubmissions to resolution.
- **Parked Candidate Problem & Next Steps:**
  - *Difficulty Understanding Admission Requirements* (cross-institution eligibility, deadlines, and policy discovery) was parked to keep scope focused on the end-to-end verification and correction loop. **Next step:** ingest verified university policy documents into the RAG pipeline for multi-institution guidance.
  - Full problem framing, research evidence, and assumptions are documented in [`docs/01-problem-framing.md`](docs/01-problem-framing.md).

---

## Solution Summary

EduVector connects students and admissions officers in one traceable workflow:
1. **Guided Application & Checklist:** Students fill personal/academic details with Zod validation, partial draft saving, backend-computed completion %, and a 4-document requirements checklist.
2. **Private Cloud Storage & Live OCR:** Uploaded PDF/JPG/PNG files undergo magic-byte validation, are stored privately in Cloudinary, and are processed by the `ai-service` Gemini OCR pipeline.
3. **Deterministic Validation:** Backend rules normalize and compare form values against extracted document fields (`Full Name`, `Date of Birth`, `Class 10 %`, `Class 12 %`, document presence) and automatically generate or resolve evidence-linked `Issues`.
4. **Human-in-the-Loop Admin Console:** Reviewers sign in at the shared login entry point (`Admin / Reviewer` mode), inspect side-by-side comparisons and private documents (streamed inline in a new tab), run re-OCR/re-validation, add internal-only notes, request corrections, or record final `verified`/`rejected` decisions with an immutable `AuditLog`.
5. **Assistive Vector AI:** A floating corner chatbot provides RAG-grounded answers using the student's authenticated MongoDB context and `docs/knowledge-base/` guidelines.

---

## Technology Stack

- **Frontend (`client/`):** React 18, Vite, Tailwind CSS, React Router, React Hook Form, Zod, Lucide Icons
- **Backend Core (`server/`):** Node.js, Express (`/api/v1` modular API), HTTP-only cookie JWT auth (`bcryptjs`), Helmet, `express-rate-limit`, Multer, Zod
- **AI Microservice (`ai-service/`):** Node.js, Express (`port 5001`), LangChain (`@langchain/google-genai`), `pdf-parse`, Zod
- **Database:** MongoDB Atlas + Mongoose (`Users`, `Applications`, `Documents`, `ValidationRuns`, `Issues`, `AuditLogs`, `KnowledgeChunks`, `Conversations`)
- **File Storage:** Cloudinary private authenticated storage (streamed via authorized `/api/v1/documents/:id/file`)
- **Testing:** Postman Collection (`docs/EduVector.postman_collection.json`) + automated E2E/security verification

---

## Repository Structure

```text
HCL-Hackathon/
├── README.md
├── .gitignore
├── .env.example
├── docs/
│   ├── 01-problem-framing.md               # Stage 1 deliverable (tag: stage1-complete)
│   ├── 02-design.md                        # Stage 2 deliverable (tag: stage2-complete)
│   ├── 03-testing-and-learnings.md         # Stage 4 test report & learnings
│   ├── EduVector.postman_collection.json   # Exported Postman test suite
│   ├── diagrams/                           # Architecture, workflow, and AI boundary SVGs
│   └── knowledge-base/                     # Grounded markdown docs for Vector AI RAG
├── client/                                 # React + Vite SPA (Student Portal & Admin Console)
├── server/                                 # Express + MongoDB Core API (Port 5000)
└── ai-service/                             # Gemini RAG & OCR Microservice (Port 5001)
```

---

## Setup & Run Instructions

### Prerequisites
- Node.js `v20+` and npm
- MongoDB Atlas (or local MongoDB) URI
- Cloudinary account (for private document uploads)
- Gemini API key (for OCR & Vector AI)

### 1. Configure Environment Variables
Copy the example files (never commit `.env` files):
```powershell
cp server/.env.example server/.env
cp ai-service/.env.example ai-service/.env
cp client/.env.example client/.env
```
Fill in `MONGODB_URI`, `JWT_SECRET` (same value in `server/.env` and `ai-service/.env`), Cloudinary keys in `server/.env`, and `GEMINI_API_KEY` in `ai-service/.env`.

### 2. Install, Seed & Start All Three Services
Open three terminals from the repository root:

```powershell
# Terminal 1 — Backend Core (http://localhost:5000)
cd server
npm install
npm run seed    # Seeds synthetic demo accounts & records in MongoDB
npm run dev

# Terminal 2 — AI Microservice (http://localhost:5001)
cd ai-service
npm install
npm run ingest  # Ingests docs/knowledge-base/ into MongoDB KnowledgeChunks
npm run dev

# Terminal 3 — Frontend (http://localhost:5173)
cd client
npm install
npm run dev
```

### Synthetic Demo Accounts (Seeded)
- **1-Click Demo Buttons:** Available on `/auth/login` for both **Student (Demo)** and **Admin / Reviewer**.
- **Student:** `aarav.sharma@demo.eduvector.in` / `demo-student-123`
- **Admin / Reviewer:** `reviewer@demo.eduvector.in` / `demo-admin-123`

---

## Implemented vs. Simulated Components

- **Implemented (Live):**
  - Cookie-based JWT auth, RBAC (`student`, `reviewer`, `admin`), and per-student ownership (IDOR) checks.
  - MongoDB persistence across all collections (`Users`, `Applications`, `Documents`, `ValidationRuns`, `Issues`, `AuditLogs`, `KnowledgeChunks`, `Conversations`).
  - Cloudinary private uploads, magic-byte file verification, versioning, and inline authorized streaming.
  - Deterministic field normalization, comparison, auto-revalidation, and issue lifecycle.
  - Live Gemini OCR extraction (`ocrService.js`) and LangChain RAG chatbot (`assistantService.js`).
  - Full Student Portal and separate dark-theme Admin Console UI.
- **Simulated / Synthetic:**
  - Fictional university, synthetic student personas (*Aarav Sharma*, *Priya Nair*, *Rohan Verma*), and pre-seeded demo fixture fields (`extractionSource: "fixture"`) on initial seeded documents before new uploads.

---

## AI Design Note

- **Models & Service:** `ai-service` uses Gemini (`gemini-2.5-flash` / `gemini-embedding-001` via `@langchain/google-genai`) for OCR extraction and RAG student Q&A.
- **Strict Boundary:** AI is strictly advisory—it never modifies form fields, issue states, or application status. Only deterministic backend rules compare values, and only human reviewers verify or reject.
- **Context & Prompt-Injection Guardrails:**
  - Vector AI receives only the authenticated student's scoped MongoDB data + retrieved `docs/knowledge-base/` chunks.
  - OCR wraps extracted PDF text in `<UNTRUSTED_DOCUMENT_TEXT>` tags, instructs the model to ignore embedded commands, and validates outputs with Zod (`ocrResponseSchema`).
- **Confidence & Fallbacks:** Extractions with confidence `< 0.7` route to `needs_review` and raise a `low_confidence` issue. If `ai-service` or Gemini is unavailable, uploads still succeed (`needs_review`), issue explanations use deterministic templates, and Vector AI returns a deterministic MongoDB status summary (`fallback: true`).
- **Evaluation:** Verified in Stage 4 across `16/16` live automated checks including prompt-injection resistance, low-confidence handling, and `AI_UNAVAILABLE` fallback.

---

## Assumptions & Known Limitations

- **Assumptions:** Single institution (`B.Tech Computer Science`, Intake `2026`), 4 mandatory documents, and mismatch flags treated neutrally as review items rather than fraud verdicts.
- **Known Limitations:**
  - No antivirus/malware scanning engine (mitigated partially via MIME, 5 MB limit, and magic-byte validation).
  - OCR accuracy depends on scan clarity; low-confidence extractions require human inspection.
  - In-app timeline and toast notifications only (no external email/SMS delivery in MVP).

---

## Testing Instructions & Results

1. Ensure `server/` (`5000`) and `ai-service/` (`5001`) are running and seeded (`npm run seed` & `npm run ingest`).
2. Import [`docs/EduVector.postman_collection.json`](docs/EduVector.postman_collection.json) into **Postman** and run via **Collection Runner** (or run with Newman):
   ```powershell
   npx newman run docs/EduVector.postman_collection.json --cookie-jar cookies.txt
   ```
3. Full test matrix, out-of-path cases (`403 FORBIDDEN`, IDOR, spoofed PDF magic bytes, blank rejection reason), AI safety/fallback tests, and observed `16/16` pass results are recorded in [`docs/03-testing-and-learnings.md`](docs/03-testing-and-learnings.md).
