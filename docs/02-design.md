# Stage 2: System & Solution Design — EduVector

**Team:** Ratnesh Yadav (Frontend & Student Experience), Ayush Kalonia (Backend & System Architecture), Deepanshu (AI & Admin Dashboard)  
**Stage:** Stage 2 — Design  

---

## 1. Design Overview & Architecture

EduVector is designed with a **modular architecture**—a single React + Vite web application communicating with a single Node.js + Express REST API (`/api/v1`) backed by MongoDB and private file storage. Under a hackathon timebox, a modular design keeps domain boundaries clean while avoiding multi-service deployment overhead.

![System Architecture](diagrams/01-system-architecture.svg)

### Core Modules (`server/src/modules/`)
- `auth` & `students`: Registration, login, demo role switching, HTTP-only cookie/JWT sessions, RBAC (`student`, `reviewer`, `admin`), and student profile ownership checks.
- `applications`: Draft creation, updates, backend-calculated completion percentage, requirements checklist, submission, and server-enforced status transitions.
- `documents`: Multipart upload validation (extension, MIME, size), private storage key persistence, versioned document replacement, and authorized file streaming.
- `validation`: Deterministic field normalization, comparison rules (form vs. extracted values), confidence threshold checks, and `ValidationRuns` persistence.
- `issues` & `admin`: Issue lifecycle, reviewer queue with search/filter/pagination, correction requests, student responses/resubmissions, and explicit human verify/reject actions.
- `audit`: Immutable timeline/audit events for every state-changing action.
- `ai`: Isolated adapter for document extraction, plain-language issue explanations, reviewer summaries, and grounded student Q&A (`Vector AI`).

---

## 2. User Journeys & State Workflows

![End-to-End Application and Correction Journey](diagrams/02-user-journey-and-workflow.svg)

### 2.1 Student Journey
1. Authenticate (or select synthetic demo student **Aarav Sharma**).
2. Complete guided application sections (personal, contact, Class 10/12 academic details, program/intake) with draft saving.
3. Review backend-computed completion percentage and required-document checklist (Class 10 marksheet, Class 12 marksheet, ID document, transfer certificate).
4. Upload supporting documents and submit the application.
5. If `action_required`, inspect the evidence-linked issue, read the plain-language explanation (or ask `Vector AI`), correct the form field or upload a replacement document, and resubmit.

### 2.2 Reviewer / Admin Journey
1. Open the Admin Dashboard and filterable Application Queue (sorted by status, issue count, and queue age).
2. Open the side-by-side Review Workspace showing form values, document preview, extracted fields (with source badge and confidence), deterministic comparison table, AI case summary, and timeline.
3. Request a correction with specific instructions (moving application to `action_required`), or—once checks are resolved—mark the application `verified` or `rejected` with a recorded reason.

### 2.3 Canonical State Machines (Server-Enforced)
- **Application Statuses:** `draft` → `submitted` → `under_review` ↔ `action_required` → `verified` | `rejected` (plus `withdrawn` from `draft`/`submitted`). Invalid transitions are rejected by the backend (`400 INVALID_STATE_TRANSITION`).
- **Issue Statuses:** `open` → `awaiting_student` → `resubmitted` → `under_review` → `resolved` (with optional `escalated`/`closed`).

---

## 3. Technology Choices & Rationale

| Layer | Choice | Rationale |
|---|---|---|
| **Frontend** | React + Vite + Tailwind CSS | Fast iteration, responsive institutional SaaS UI, clean custom components. |
| **Routing & Forms** | React Router + React Hook Form + Zod | Clean separation of `/student/*` and `/admin/*` layouts with shared schema validation. |
| **Charts & Icons** | Recharts + Lucide | Lightweight admin metrics visualization and consistent iconography. |
| **Backend** | Node.js + Express (`/api/v1`) | Shared JS ecosystem with frontend; fast REST API and middleware composition. |
| **Database** | MongoDB + Mongoose | Flexible document schemas for nested academic details, extracted fields, and validation runs. |
| **AI Provider** | Gemini API (behind `ai` service adapter) | Structured JSON extraction and grounded text generation; swappable via single interface. |
| **File Storage** | Cloudinary (private/authenticated storage) | Keeps raw files out of MongoDB; serves documents only via authorized backend access / signed URLs. |
| **Testing** | Postman (Collection + Test Assertions) | End-to-end API, RBAC/IDOR, out-of-path, and AI safety/fallback test suite. |

---

## 4. Data Model & API Contracts

### 4.1 MongoDB Collections
- `Users`: `email`, `passwordHash`, `role` (`student | reviewer | admin`), `isActive`.
- `StudentProfiles`: `userId`, `fullName`, `phone`, `dateOfBirth`, `address`.
- `Applications`: `applicationNumber` (e.g., `EV-2026-0001`), `studentId`, `programName`, `intake`, `status`, `personalDetails`, `academicDetails`, `completion` (`percentage`, `missingFields`, `missingDocuments`), `submittedAt`, `reviewerId`, `decision`, `decisionReason`.
- `Documents`: `applicationId`, `studentId`, `documentType`, `originalName`, `storageKey`, `mimeType`, `sizeBytes`, `version`, `status`, `extractedFields`, `extractionConfidence`, `extractionSource` (`ocr | fixture | manual`), `replacedByDocumentId`.
- `ValidationRuns`: `applicationId`, `documentId`, `runNumber`, `trigger`, `overallResult`, `checks[]` (`field`, `result`, `applicationValue`, `documentValue`, `confidence`).
- `Issues`: `applicationId`, `studentId`, `documentId`, `validationRunId`, `issueType`, `field`, `severity`, `status`, `title`, `description`, `applicationValue`, `documentValue`, `studentAction`, `internalNotes[]`.
- `AuditLogs`: `actorId`, `actorRole`, `action`, `entityType`, `entityId`, `applicationId`, `summary`, `createdAt`.

### 4.2 Core API Surface (`/api/v1`)
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/demo-login`
- **Student:** `GET /applications/me`, `POST /applications`, `PATCH /applications/me`, `POST /applications/submit`, `GET /applications/me/progress`, `GET /applications/me/timeline`
- **Documents:** `GET /documents/requirements`, `POST /documents/upload`, `GET /documents/me`, `GET /documents/:id/file`, `DELETE /documents/:id`
- **Validation & Issues:** `POST /validation/application/:id`, `GET /issues/me`, `POST /issues/:issueId/respond`
- **Admin/Reviewer:** `GET /admin/dashboard`, `GET /admin/applications`, `GET /admin/applications/:id`, `POST /admin/applications/:id/request-correction`, `POST /admin/applications/:id/verify`, `POST /admin/applications/:id/reject`, `POST /admin/issues/:issueId/notes`
- **AI:** `POST /ai/document-analysis/:documentId`, `POST /ai/application-summary/:applicationId`, `POST /ai/issue-explanation/:issueId`, `POST /ai/student-chat`
- **Standard Envelope:** `{ "success": true, "data": ... }` and `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`.

---

## 5. Key Decisions & Security Boundaries

1. **Deterministic Rules Own Workflow State:** Completion %, field normalization (case/whitespace/date/numeric), mismatch detection, and status transitions are computed deterministically on the backend—never by an LLM.
2. **RBAC & IDOR Prevention:** Every student endpoint verifies `application.studentId === req.user.id`; admin/reviewer endpoints enforce role middleware; internal reviewer notes are stripped from student responses.
3. **Private File Handling:** Uploads are validated server-side (allowlisted MIME/extension, size cap, non-empty) and served only via authorized endpoints.
4. **Demo Honesty & Synthetic Data:** All seeded accounts and sample documents are synthetic. Fixture-based extractions are explicitly badged as `Fixture data` in the UI alongside live AI extraction.

---

## 6. AI Design & Guardrails

![AI and Deterministic Verification Boundary](diagrams/03-ai-and-validation-pipeline.svg)

| Dimension | Design Choice |
|---|---|
| **AI Role** | Assistive only: (1) extract structured fields from supported documents, (2) explain deterministic findings in plain language, (3) summarize cases for reviewers, (4) answer student questions via `Vector AI`. |
| **Context Provided** | Only the specific document or the authenticated user's authorized application, active issues, and curated markdown knowledge files (`docs/knowledge-base/`). |
| **Output Verification** | All model JSON responses are validated with **Zod** schemas before use; malformed or unexpected outputs are discarded. |
| **Prompt-Injection Defense** | Document text is treated as untrusted data inside delimited context; system instructions forbid following commands embedded in documents, leaking prompts/secrets, or altering official fields/statuses. |
| **Confidence & Ambiguity** | Low-confidence extractions (`< threshold`) are flagged `low_confidence` and routed to human review rather than treated as confirmed mismatches. |
| **Human-in-the-Loop** | AI cannot approve, reject, or overwrite application fields. Reviewers verify evidence side-by-side and make all official decisions. |
| **Graceful Fallbacks** | If AI/OCR is unavailable: documents enter `needs_review` for manual inspection, issue explanations use deterministic templates, and `Vector AI` falls back to FAQ links and status summaries. |

---

## 7. Test Approach (Postman)

All automated API and workflow verification is executed through a **Postman collection** (exportable to the repository for repeatable runs and Newman CLI execution):

1. **Core Happy-Path Flow:**
   - Auth login (student & admin) → create/update draft → check completion % → upload documents to Cloudinary → submit application → deterministic validation creates expected issues → reviewer requests correction → student fixes DOB & uploads missing Class 12 marksheet → resubmit & revalidate → reviewer verifies application and confirms `AuditLogs`.
2. **Out-of-Path & Security Tests:**
   - Auth, RBAC, and student ownership isolation (IDOR checks: Student A cannot view Student B's application or document).
   - Invalid/oversized file upload rejection (`400 FILE_INVALID` / `FILE_TOO_LARGE`).
   - Invalid state transition rejection (e.g., student attempting to mark `verified` directly returns `400 INVALID_STATE_TRANSITION` or `403 FORBIDDEN`).
3. **AI Safety & Fallback Tests:**
   - Prompt injection embedded in synthetic document text is ignored and cannot alter status or leak prompts.
   - Unsupported/corrupt document returns safe `needs_review` result.
   - AI provider failure triggers deterministic template fallbacks without blocking submission, validation, or review.

