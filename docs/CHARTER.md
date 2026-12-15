# Project Charter — ArtEX (Safe Artist–Client Commission Exchange)

> **Course Learning Outcomes:** CLO1 (Project Planning & Chartering) & CLO3 (Collaboration, Tooling & Execution Governance)  
> **Selected Competition Track:** **Track B — Engineering Governance & Zero-Defect Challenge**  
> **Capstone Defense Mode:** **Solo Defense — Backend, Escrow Architecture, Persistence & Delivery Governance** (`Abdikul Bakdaulet`, Group `SE-2418`)  
> **Repository:** [Utka-Nosik/diploma-](https://github.com/Utka-Nosik/diploma-)  
> **Live Deployment:** [https://diploma-art.onrender.com](https://diploma-art.onrender.com)  
> **Task Board (GitHub Projects):** [ArtEX Capstone (CLO1 & CLO3)](https://github.com/users/Utka-Nosik/projects/5)  
> **Charter Version:** 1.1 (Baseline Date: `2026-12-15`)

---

## 1. Problem Statement

Independent artists and their clients currently rely on fragmented general-purpose social networks, direct messages, and informal bank transfers to manage custom artwork commissions. This creates three interconnected problems:

1. **For Artists:** Marketing on general social media exposes creators to non-target audiences, while taking direct commissions carries high financial and intellectual risks — including non-payment after delivery, fraudulent chargebacks, vague briefs, and artwork plagiarism.
2. **For Clients & Art Supporters:** Discovering reliable artists and tracking all of a creator's works and commission availability in one place is difficult because portfolios are scattered across platforms and creators frequently migrate.
3. **For Both Sides (Trust Gap):** Most informal commission deals lack a neutral mediating party and an auditable workflow that records agreement terms, holds funds until delivery is verified, and provides a structured dispute-resolution trail.

**ArtEX** solves this by unifying artist portfolio discovery, commission ordering, commission-linked chat, and a transparent escrow-style validation workflow into a single full-stack web platform.

---

## 2. Stakeholders

| Stakeholder | Role / Interest | Influence | Engagement Strategy |
| :--- | :--- | :--- | :--- |
| **Botagoz Mirzagalikova** (Supervisor / Instructor / Product Owner) | Evaluates alignment with CLO1/CLO3, academic rigor, MVP scope quality, governance discipline, and sprint progress | **High** | Weekly sprint demos, PR/artifact reviews, and formal sign-off on Charter, MVP, and Defense package |
| **Abdikul Bakdaulet** (`Utka-Nosik` / Solo Defender — Backend & Governance Lead) | Owns and defends the Express REST API, JWT/bcrypt authentication, MongoDB Atlas + JSON hybrid store, escrow validator state machine, automated QA test suite, CI/CD, and CLO1/CLO3 governance package | **High** | Primary author and solo defender for this Capstone section; maintains repo hygiene, CI checks, and milestone demos |
| **Abrayev Daniyal** (`PrimaryKey` / Cross-Group Frontend Collaborator) | Contributes frontend UI/UX pages and visual assets in the shared ArtEX repository; enrolled in a separate Capstone group and defends his Frontend scope independently | **Medium** | Asynchronous API-contract coordination via shared repository and YouTrack board |
| **Commission Artists** (Target End Users) | Need a focused portfolio showcase, clear commission pricing/status controls, and protection against unpaid work or unclear briefs | **Medium** | Usability walkthroughs of portfolio upload, profile setup, and commission delivery flows |
| **Clients & Art Enthusiasts** (Target End Users) | Need an intuitive way to discover/filter artists, place structured commission orders, track progress, and verify deliverables before funds release | **Medium** | Usability walkthroughs of gallery filtering, ordering, escrow status transitions, and chat |

---

## 3. Objectives

### Academic Objective (CLO1 & CLO3)
- Demonstrate structured project initiation, clear scope control (MoSCoW MVP), verifiable baseline snapshotting, and disciplined team execution governance aligned with **CLO1** and **CLO3**.
- Compete under **Track B: Engineering Governance & Zero-Defect Challenge** by enforcing zero direct pushes to `main` post-baseline, standardized PR and Issue templates, WIP limits on the task board, automated CI verification (`npm test`), and 100% traceability from `Charter -> Board Ticket -> PR -> Commit`.

### Product Objective
- Deliver and verify a working full-stack **ArtEX MVP** web application (Node.js/Express + Hybrid MongoDB Atlas / local JSON store + responsive HTML/CSS/JS frontend) supporting:
  1. Secure account registration and login (`bcryptjs` password hashing + JWT Bearer authentication).
  2. Public artwork gallery and artist directory with search, category/tag filtering, and likes.
  3. Authenticated artist/client profile management with ownership enforcement.
  4. End-to-end escrow-validated commission lifecycle (`requested -> accepted -> payment_held -> in_progress -> delivered -> completed | disputed`) with automated `ArtEX Validator` audit messages.
  5. Commission-linked in-platform chat threads and live cloud deployment on Render.

---

## 4. Scope Boundaries (In-Scope vs. Out-of-Scope)

### In-Scope (Included in Project & MVP v1)
- **Authentication & Security:** User registration, login, password hashing (`bcryptjs`), JWT token issuance and `/api/auth/me` session validation, and ownership-checked profile updates (`PUT /api/users/:id`).
- **Portfolio & Discovery:** Artwork gallery browsing, uploading new artworks (`POST /api/artworks`), liking artworks, and filtering/searching artworks and artists by role, category, tag, and keyword.
- **Commission & Escrow Validator Flow:** Creating commission briefs (`POST /api/commissions`), transitioning through validated lifecycle states (`PATCH /api/commissions/:id/status`), submitting delivery previews (`POST /api/commissions/:id/deliver`), and automated `ArtEX Validator` system audit logs.
- **In-Platform Messaging:** Automatic commission chat thread creation, message history retrieval, and sending messages (`GET/POST /api/chats`).
- **Persistence & Deployment:** Hybrid data layer supporting MongoDB Atlas (Mongoose) with seamless local fallback (`data/db.json`) and live Render hosting (`/api/health`).
- **Delivery Workspace & Governance (CLO1/CLO3):** Complete documentation (`README.md`, `docs/CHARTER.md`, `docs/MVP.md`, `docs/PRIOR_WORK.md`, `docs/RESPONSIBILITIES.md`, `docs/WORKSPACE_SETUP.md`, `docs/QA_CHECKLIST.md`), `.github/` PR/Issue templates & CI workflow, populated task board, and automated API integration test suite (`tests/mvp.test.js`).

### Out-of-Scope (Excluded from MVP v1 — Deferred to v2)
- **Real Payment Gateway Processing:** Live Stripe, Kaspi Pay, or bank card acquiring (escrow funding is simulated in v1 to avoid PCI-DSS and financial licensing complexity during the academic sprint).
- **Real-Time WebSockets & External Notifications:** Push notifications, email delivery (SMTP/SendGrid), and Socket.io live typing indicators.
- **Cloud Binary Asset Pipeline & Plagiarism Detection:** AWS S3/Cloudinary raw PSD/PNG storage, automated watermarking, and AI plagiarism scanning.
- **Dedicated Moderator Admin Dashboard:** Full dispute-arbitration UI and automated user ban management panel.
- **Native Mobile Applications:** Native iOS/Android apps (v1 targets responsive web browsers).

---

## 5. Success Criteria

Each success criterion below is objectively measurable and backed by verifiable repository or runtime evidence:

| ID | Success Criterion | Measurable Target | Verifiable Evidence |
| :--- | :--- | :--- | :--- |
| **SC-1** | **Charter & MVP Approval (CLO1)** | All 5 Charter sections and prioritized MoSCoW MVP table completed with explicit In-Scope / Out-of-Scope boundaries and Definition of Done; zero unresolved scope ambiguities. | [docs/CHARTER.md](./CHARTER.md), [docs/MVP.md](./MVP.md), Supervisor review sign-off. |
| **SC-2** | **Workspace & Track B Governance Readiness (CLO3)** | Repository structured cleanly; `.github/` PR template, Issue templates, CODEOWNERS, and GitHub Actions CI configured; `main` branch protection enabled; task board columns, WIP limits (1–2 tasks/person), and backlog tickets active; zero direct pushes to `main` post-baseline. | [docs/WORKSPACE_SETUP.md](./WORKSPACE_SETUP.md), `.github/` files, GitHub Pull Request history, YouTrack board (`AWS`). |
| **SC-3** | **Functional MVP Quality & Zero-Defect Verification (CLO1 & CLO3)** | 100% of Must-Have MVP user flows (Health, Auth register/login/me, Users/Profile ownership check, Artworks list/filter/create/like, Commission escrow lifecycle + delivery, Chats) pass automated integration tests with **0 failures** and live deployment responds `200 OK`. | `npm test` (`tests/mvp.test.js`) passing locally and in GitHub Actions CI, [docs/QA_CHECKLIST.md](./QA_CHECKLIST.md), live `/api/health` on Render. |
| **SC-4** | **Baseline & Accountability Traceability (CLO3)** | Prior-Work Snapshot records the exact pre-sprint commit hash (`090fe3b67c9a35d5a982259ac2148c5467d610c4`), existing assets, and kickoff risks; RACI matrix assigns clear ownership and handoff continuity across all team members. | [docs/PRIOR_WORK.md](./PRIOR_WORK.md), [docs/RESPONSIBILITIES.md](./RESPONSIBILITIES.md), `git log` commit history. |

---

## 6. Competition Track Alignment (Track B)

The ArtEX team competes under **Track B: Engineering Governance & Zero-Defect Challenge**:
- **Trade-off Chosen:** We prioritize **governance rigor and defect-free core flows** over adding extra v2 features (such as live payment gateways or WebSocket notifications).
- **Enforcement Mechanism:** Every post-baseline change is tracked via a board ticket, developed on a dedicated branch, validated automatically by GitHub Actions (`npm test`), and merged into `main` exclusively through a reviewed Pull Request using `.github/pull_request_template.md`.
