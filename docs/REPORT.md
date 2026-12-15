# Capstone Assignment Report — Project Initiation, Charter & Delivery Workspace Setup (CLO1 & CLO3)

**Project Title:** ArtEX — Design and Development of a Full-Stack Web Application for Safe Artist–Client Commission Exchange  
**Student (Solo Defender):** Abdikul Bakdaulet (`Group: SE-2418`, `GitHub: @Utka-Nosik`)  
**Defended Scope:** Backend Architecture, Security & JWT Authentication, Hybrid MongoDB/JSON Persistence, Escrow Validator State Machine, Automated QA Testing, CI/CD & Delivery Governance  
**Cross-Group Collaborator Note:** Abrayev Daniyal (`@PrimaryKey`, enrolled in a separate Capstone group) collaborates on the Frontend UI/UX in the shared repository and defends his Frontend portion independently.  
**Supervisor / Instructor:** Botagoz Mirzagalikova  
**Competition Track:** Track B — Engineering Governance & Zero-Defect Challenge  
**Submission Date:** `2026-12-15`

### Quick Evidence Links
- **GitHub Repository:** [https://github.com/Utka-Nosik/diploma-](https://github.com/Utka-Nosik/diploma-)
- **Baseline Commit (Prior-Work Snapshot):** [`090fe3b67c9a35d5a982259ac2148c5467d610c4`](https://github.com/Utka-Nosik/diploma-/commit/090fe3b67c9a35d5a982259ac2148c5467d610c4)
- **Live Cloud Deployment:** [https://diploma-art.onrender.com](https://diploma-art.onrender.com)
- **Task Board (GitHub Projects):** [https://github.com/users/Utka-Nosik/projects/5](https://github.com/users/Utka-Nosik/projects/5)
- **External Project Docs:** [Google Docs Specification](https://docs.google.com/document/d/1T23-jNKXgyj6EZ1w5x4RADl2IdUHlHtGefdcC9VqiD8/edit?usp=sharing)

---

## 1. Project Charter (CLO1)

### 1.1 Problem Statement
Independent digital artists and clients currently manage custom artwork commissions across fragmented social networks, direct messages, and informal transfers. This causes three interconnected problems:
1. **Artists** face non-target audiences on general social platforms as well as payment scams, chargebacks, vague briefs, and artwork plagiarism.
2. **Clients & Supporters** struggle to discover reliable artists and track portfolios scattered across platforms.
3. **Both Parties** lack a neutral mediating layer and auditable transaction trail that protects funds until delivery is verified.

**ArtEX** solves this by uniting portfolio discovery, structured commission requests, commission-linked chats, and a transparent escrow-style validation workflow in one full-stack web application.

### 1.2 Stakeholders
| Stakeholder | Role / Interest | Influence | Engagement Strategy |
| :--- | :--- | :-: | :--- |
| **Botagoz Mirzagalikova** (Supervisor / Instructor / PO) | Evaluates alignment with CLO1/CLO3, academic rigor, MVP quality, governance hygiene, and solo Capstone defense | High | Weekly sprint demos, artifact reviews, formal rubric sign-off |
| **Abdikul Bakdaulet** (Solo Defender — Backend & Governance Lead) | Owns and defends Express REST API, JWT/bcrypt auth, MongoDB Atlas + local JSON hybrid store, escrow validator state machine, automated QA, CI/CD, and CLO1/CLO3 docs | High | Primary author and solo defender; maintains branch protection, CI, and milestone delivery |
| **Abrayev Daniyal** (Cross-Group Frontend Collaborator) | Contributes frontend UI/UX pages and visual assets in the shared repo; enrolled in a separate Capstone group and defends Frontend separately | Medium | Asynchronous API-contract coordination via shared repository and YouTrack |
| **Commission Artists** (Target Users) | Need portfolio hosting, clear commission status/pricing, and protection against unpaid work | Medium | Usability walkthroughs of portfolio upload and commission delivery |
| **Clients & Art Enthusiasts** (Target Users) | Need reliable artist discovery, structured ordering, and safe escrow delivery verification | Medium | Usability walkthroughs of gallery filtering, ordering, and chat |

### 1.3 Objectives
- **Academic Objective (CLO1 & CLO3):** Demonstrate structured project initiation, MoSCoW MVP scoping, verifiable baseline snapshotting, and Track B engineering governance (feature branches, zero direct pushes to `main` post-baseline, PR/Issue templates, CI automation, and automated zero-defect verification).
- **Product Objective:** Deliver and verify a reliable ArtEX Backend & Full-Stack MVP supporting bcrypt/JWT authentication, artwork gallery CRUD/filtering/likes, ownership-protected user profiles, the 6-stage escrow commission workflow with automated `ArtEX Validator` audit messages, commission-linked chats, and hybrid MongoDB Atlas + local JSON persistence.

### 1.4 Scope Boundaries
- **In-Scope (MVP v1):**
  - Registration, login, bcrypt password hashing, JWT Bearer auth (`/api/auth/*`), ownership-protected profile edits (`PUT /api/users/:id` returning `403` for non-owners).
  - Artwork listing, category/tag/keyword filtering, artwork creation, and likes (`/api/artworks/*`).
  - Escrow commission lifecycle (`requested -> accepted -> payment_held -> in_progress -> delivered -> completed | disputed`), delivery preview submission, and automated `ArtEX Validator` chat messages (`/api/commissions/*`, `/api/chats/*`).
  - Hybrid persistence (MongoDB Atlas via Mongoose + offline `data/db.json` fallback) and Render deployment (`/api/health`).
  - Full CLO1/CLO3 documentation (`docs/`), `.github/` templates & CI, and automated integration tests (`tests/mvp.test.js`).
- **Out-of-Scope (Deferred to v2):**
  - Real payment acquiring (Stripe / Kaspi Pay), WebSocket real-time push & SMTP email notifications, cloud raw-file storage (S3/Cloudinary) & AI plagiarism scanning, standalone moderator admin console, and native iOS/Android mobile apps.

### 1.5 Measurable Success Criteria
| ID | Success Criterion | Target | Verifiable Evidence |
| :--- | :--- | :--- | :--- |
| **SC-1** | Charter & MVP Approval (CLO1) | All 5 Charter sections + MoSCoW MVP table with concrete DoD and v2 deferral rationale completed | `docs/CHARTER.md`, `docs/MVP.md` |
| **SC-2** | Workspace & Track B Governance (CLO3) | `.github/` PR & Issue templates, `CODEOWNERS`, GitHub Actions CI, `main` branch protection, zero direct pushes post-baseline, board columns & backlog active | `docs/WORKSPACE_SETUP.md`, `.github/*`, GitHub PR history, YouTrack `AWS` |
| **SC-3** | Functional Zero-Defect Verification (CLO1/CLO3) | 100% of Must-Have API flows pass automated tests with **0 failures**; `/api/health` returns `200 OK` | `npm test` (`tests/mvp.test.js`: 5/5 pass), GitHub Actions `CI / mvp-tests`, `docs/QA_CHECKLIST.md` |
| **SC-4** | Baseline & Solo Accountability (CLO3) | Exact pre-sprint commit hash recorded; solo ownership & RACI clearly separated from cross-group frontend | `docs/PRIOR_WORK.md`, `docs/RESPONSIBILITIES.md`, `git log` |

---

## 2. Agreed MVP (CLO1)

| ID | Feature / MVP Element | Priority | Definition of Done (DoD) |
| :--- | :--- | :-: | :--- |
| **MVP-1** | Secure Authentication (`bcryptjs` + JWT + `/api/auth/me`) | **Must Have** | Registers hashed users (`201`), blocks duplicates (`409`), rejects bad passwords (`401`), issues valid JWT and resolves `/me` (`200`) |
| **MVP-2** | Artwork Gallery, Publishing, Filtering & Likes | **Must Have** | Lists/filters artworks by `category`, `tag`, `artistId`, `search`; creates artworks (`201`); increments and persists likes |
| **MVP-3** | Artist Directory & Ownership-Protected Profiles | **Must Have** | Lists/searches artists (`GET /api/users`); allows owner profile edit (`200`), blocks unauthenticated (`401`) and cross-user (`403`) edits |
| **MVP-4** | Escrow-Validated Commission Workflow | **Must Have** | Supports `requested -> accepted -> payment_held -> in_progress -> delivered -> completed \| disputed`, rejects invalid states (`400`), submits delivery previews, logs `ArtEX Validator` audit messages |
| **MVP-5** | Commission-Linked In-Platform Chat | **Must Have** | Automatically initializes `chat_<commissionId>`, stores system validator logs and participant messages (`GET/POST /api/chats`) |
| **MVP-6** | Hybrid Persistence & Live Deployment | **Must Have** | Connects to MongoDB Atlas when `MONGODB_URI` is set and falls back cleanly to `data/db.json` offline; `/api/health` returns `200 OK` |
| **MVP-7** | CLO1/CLO3 Docs, Governance Templates, CI & Automated QA | **Must Have** | All docs in `docs/`, `.github/` templates & CI workflow, updated `README.md`, and `npm test` passing 5/5 |
| **MVP-8** | Responsive Multi-Page UI & Cross-Page Auth Sync | **Should Have** | Dynamic `window.location.origin` API base URL and synced session state across Gallery, Artists, Profile, Chats, and Login |
| **MVP-9** | Real Payment Gateway (Stripe/Kaspi), WebSockets/Email, S3 Uploads, Admin Panel, Native Mobile | **Won't Have (v1)** | Deferred to v2 to prevent PCI-DSS/legal delays, third-party sandbox fragility, and defect injection during Track B sprint |

---

## 3. Prior-Work Snapshot (CLO3)

- **Snapshot Date:** `2026-12-15`
- **Repository Baseline:** `https://github.com/Utka-Nosik/diploma-` (`main` branch)
- **Immutable Baseline Commit Hash:** `090fe3b67c9a35d5a982259ac2148c5467d610c4` (`090fe3b`, `2026-12-02 11:33:22 +0500`, author `Bako` — `fix(deploy): use window.location.origin for API_BASE_URL and sync auth user across pages`)
- **Secondary Branch Present:** `feature/frontend-shell` (`f233fd8`)
- **Prior Completed Milestones:**
  - `aa4c6df` / `e313871` (Oct 2026): Initial ArtEX Express skeleton
  - `1ecb93f` / `b32f610` (Oct 2026): Modular REST API (users, artworks, commissions, escrow validator, chats) and multi-page UI
  - `0e90ad3`–`5376299` (Oct 2026, `PrimaryKey`): Login page frontend, initial README, 5 UI screenshots
  - `4f4d03d` (Oct 2026, `Bako`): MongoDB Atlas + Mongoose models + hybrid fallback store
  - `63c4899` / `090fe3b` (Dec 2026, `Bako`): Real `bcryptjs` + JWT auth and Render deployment fix
- **Honest Baseline Gaps Identified Before Sprint Start:**
  1. Missing formal CLO1/CLO3 documentation (`docs/CHARTER.md`, `MVP.md`, `PRIOR_WORK.md`, `WORKSPACE_SETUP.md`, `RESPONSIBILITIES.md`).
  2. Outdated `README.md` still referring to mocked auth and JSON-only storage.
  3. No `.github/` PR/Issue templates, CI workflow, or branch protection (earlier commits were pushed directly to `main`).
  4. Zero automated tests (`npm test` exited with error) and stray empty root file `Текстовый документ.txt`.
- **Key Kickoff Risks:** Unreviewed direct pushes (`R-01`), scope creep (`R-02`), cross-group scheduling mismatch (`R-03`), escrow/fallback regression bugs (`R-04`), cloud DB outage during defense (`R-05`), documentation drift (`R-06`).

---

## 4. Repository, Task Board Setup & Track B Zero-Defect Evidence (CLO3)

### 4.1 Repository Structure & Governance
- Added standardized `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/{mvp-task,bug-report}.md`, `.github/CODEOWNERS`, and `.github/workflows/ci.yml` (`CI / mvp-tests` running on Node 20 on every PR).
- Enforced feature-branch workflow (`feat/clo1-clo3-project-initiation`) from baseline `090fe3b` with **zero direct pushes to `main`**, atomic Conventional Commits linked to YouTrack ticket IDs (`AWS-01`–`AWS-11`), and clean PR merge gated by green CI.

### 4.2 Task Board Configuration (YouTrack `AWS`)
- **Columns:** `Charter & Setup` -> `To Do (MVP)` -> `In Progress (WIP limit: 1–2 tasks/person)` -> `Review / QA` -> `Done`.
- **Custom Fields:** `Assignee`, `Priority (P1/P2)`, `CLO Tag (CLO1/CLO3)`, `MVP Ref`, `Due Date`.
- **Populated Backlog:** 12 actionable tickets (`AWS-01`–`AWS-12`) fully documented in `docs/WORKSPACE_SETUP.md` with direct commit/PR traceability.

### 4.3 Automated QA Results & Real Defects Caught (Track B Proof)
Running `npm test` (`tests/mvp.test.js`) against offline fallback mode immediately uncovered **4 real async defects** in `data/store.js` left from the MongoDB Atlas migration (`4f4d03d`) where `await` was missing on async lookups (`likeArtwork`, `updateCommissionStatus`, `submitDelivery`, `addMessage`), causing `POST /api/artworks/:id/like` to return `0` and `POST /api/commissions` to throw `500 TypeError` offline.

All 4 bugs were fixed in commit `a8d8b0e` (`fix(store): await async lookups in local fallback store for likes, commissions & chats (AWS-10)`). Subsequent verification result:

```text
> diploma@1.0.0 test
> node --test tests/mvp.test.js

✔ MVP-6: GET /api/health returns 200 OK with application status and DB mode
✔ MVP-1: Auth registers a hashed user, blocks duplicates, logs in, rejects bad password, and resolves /api/auth/me
✔ MVP-3: Users directory lists artists and PUT /api/users/:id enforces profile ownership
✔ MVP-2: Artworks can be listed, filtered, created, and liked
✔ MVP-4 & MVP-5: Commission escrow lifecycle transitions cleanly and posts Validator audit messages to linked chat

tests 5 | pass 5 | fail 0
```

---

## 5. Individual Responsibilities & Solo Defense Scope (CLO3)

| Contributor | Capstone Context | Owned Artifacts & Deliverables | Defended Here |
| :--- | :--- | :--- | :-: |
| **Abdikul Bakdaulet** (`@Utka-Nosik`) | **Solo Defender (This Group)** — Backend, Auth, DB, Escrow & Governance Lead | `server.js`, `config/db.js`, `middleware/auth.js`, `models/*`, `routes/*`, `data/store.js`, `tests/mvp.test.js`, `.github/*`, `docs/*`, Render deployment, YouTrack governance | **Yes (100%)** |
| **Abrayev Daniyal** (`@PrimaryKey`) | **Separate Capstone Group** — Cross-Group Frontend Collaborator | Frontend UI pages (`frontend/pages/login.html`, `frontend/css/login.css`, preview assets) | **No (Defends separately)** |
| **Botagoz Mirzagalikova** | **Supervisor / Product Owner** | Academic evaluation, Charter/MVP approval, defense grading | Evaluator |

*Full RACI Matrix and Cross-Group Continuity Protocol are documented in [docs/RESPONSIBILITIES.md](./RESPONSIBILITIES.md).*

---

## 6. Pre-Submission Self-Check Summary

- [x] **Project Charter:** All 5 sections + measurable Success Criteria (`SC-1`–`SC-4`).
- [x] **Agreed MVP:** MoSCoW table (`MVP-1`–`MVP-9`) + DoD + v2 deferral rationale.
- [x] **Prior-Work Snapshot:** Anchored to real pre-sprint commit `090fe3b67c9a35d5a982259ac2148c5467d610c4`.
- [x] **Repository & Task Board Setup:** Templates, CI, branch protection rules, YouTrack columns/WIP/backlog (`AWS-01`–`AWS-12`).
- [x] **Individual Responsibilities:** Solo defense boundary clearly documented with verifiable Git authorship and RACI.
- [x] **Zero-Defect Verification:** `npm test` passes 5/5 (0 failures); 4 real async fallback bugs caught and fixed prior to PR merge.
