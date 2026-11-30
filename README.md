# EduVector — AI-Assisted Student Application Onboarding & Verification

> **Tagline:** Navigate your journey. Start with confidence.

EduVector is an AI-assisted student application onboarding, document verification, and issue-resolution platform built for the **Customer Onboarding Hackathon Challenge**.

---

## Team

| Member | Role | Ownership |
|---|---|---|
| **Ratnesh Yadav** | Frontend & Student Experience Lead | Student Portal, Design System, Guided Application UI/UX, Frontend Integration |
| **Ayush Kalonia** | Backend & System Architecture Lead | APIs, Database (MongoDB), Auth/RBAC, Deterministic Validation Engine, Workflow & Audit |
| **Deepanshu** | AI & Admin Dashboard Lead | Document Intelligence, AI Assistance (Extraction, Summaries, Vector AI), Admin Review Workspace |

---

## Sector & Context

- **Sector Assumption:** Higher Education / University Student Admissions (fictional institution, synthetic student & document data only).
- **Selected Problem:** Incomplete student applications, undetected discrepancies between form fields and supporting documents, and slow manual verification/correction loops.
- **Parked Candidate Problems:** Documented in [`docs/01-problem-framing.md`](docs/01-problem-framing.md) (Stage 1 checkpoint).

---

## Solution Summary

EduVector connects students and admissions reviewers in one traceable workflow:
1. **Guided Application & Checklist:** Students complete personal/academic details with backend-calculated completion percentage and a required-document checklist.
2. **Document Intake & Extraction:** Uploaded documents are validated and processed via an AI/OCR adapter (or clearly labeled synthetic demo fixtures).
3. **Deterministic Validation:** Backend rules normalize and compare extracted fields against application entries, creating evidence-linked issues for missing items or mismatches.
4. **Human-in-the-Loop Review:** Reviewers inspect side-by-side evidence in the Admin Workspace, request corrections, and retain sole authority to verify or reject.
5. **AI Assistance (Non-Authoritative):** AI explains findings in plain language, summarizes cases for reviewers, and powers a grounded student Q&A assistant (`Vector AI`). Core workflow and validation continue to work even if AI is unavailable.

---

## Technology Stack

- **Frontend (`client/`):** React, Vite, Tailwind CSS, shadcn/ui, React Router, React Hook Form, Zod, Recharts, Lucide Icons
- **Backend (`server/`):** Node.js, Express (`/api/v1` modular monolith), HTTP-only cookie / JWT auth, Zod
- **Database:** MongoDB + Mongoose
- **AI:** Gemini API (behind a provider adapter with schema validation and deterministic fallbacks)
- **File Storage:** Private local/object storage (metadata in MongoDB; authorized streaming access)
- **Testing:** Vitest / Jest, Supertest (unit, API, out-of-path, and AI safety/fallback tests)

---

## Repository Structure

```text
HCL-Hackathon/
├── README.md
├── .gitignore
├── .env.example
├── docs/
│   ├── 01-problem-framing.md      # Stage 1 deliverable (tag: stage1-complete)
│   ├── 02-design.md               # Stage 2 deliverable (tag: stage2-complete)
│   ├── diagrams/                  # Exported architecture & workflow diagrams (PNG/PDF)
│   └── knowledge-base/            # Grounded FAQ & guidelines for Vector AI
├── client/                        # React + Vite frontend (Student & Admin portals)
└── server/                        # Express + MongoDB backend (REST API, validation, AI)
```

---

## Setup & Run Instructions

> Setup commands will be updated as `client/` and `server/` are scaffolded during Stage 3.

1. Copy `.env.example` to `server/.env` and `client/.env` and fill in local values.
2. Install dependencies in `server/` and `client/`.
3. Start MongoDB and run the seed script for synthetic demo data.
4. Start the backend API (`http://localhost:5000`) and frontend (`http://localhost:5173`).

---

## Implemented vs. Simulated Components

*To be updated as implementation progresses:*
- **Implemented:** *(Auth/RBAC, application CRUD, deterministic validation, issue workflow, admin review, AI adapter)*
- **Simulated / Synthetic:** *(Fictional institution/programs, synthetic student profiles and sample documents, clearly labeled demo extraction fixtures where used)*

---

## Assumptions, Known Limitations & AI Design Note

- **Assumptions & Limitations:** Detailed in [`docs/01-problem-framing.md`](docs/01-problem-framing.md) and [`docs/02-design.md`](docs/02-design.md).
- **AI Design Note:** Model used, prompt boundaries, Zod schema validation, prompt-injection defenses, deterministic fallbacks, and evaluation results will be documented here and in [`docs/02-design.md`](docs/02-design.md) before `hackathon-final`.

---

## Testing Instructions

*To be added in Stage 3/4 once test suites are in place.*

