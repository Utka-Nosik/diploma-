# Individual Responsibilities & RACI Matrix — ArtEX (Solo Capstone Defense)

> **Aligned Course Learning Outcome:** CLO3 (Collaboration, Tooling & Execution Governance — Individual Accountability)  
> **Capstone Defense Mode:** **Solo Defense** — **Abdikul Bakdaulet** (`SE-2418`, `@Utka-Nosik`) defends his independently owned **Backend, Escrow Architecture, Data Persistence, Automated QA & Delivery Governance** scope.  
> **Cross-Group Context:** **Abrayev Daniyal** (`PrimaryKey`) is enrolled in a separate Capstone group and defends his Frontend UI/UX scope independently while collaborating on the shared ArtEX repository.  
> **Competition Track:** Track B — Engineering Governance & Zero-Defect Challenge

---

## 1. Clear Scope Ownership & Defense Boundary

| Contributor | Capstone Group / Role | Primary Area of Responsibility | Key Artifacts / Files Owned | Defended Here? | CLO |
| :--- | :--- | :--- | :--- | :-: | :-: |
| **Abdikul Bakdaulet** (`Utka-Nosik` / `Bako`) | **This Group (Solo Defender)** — Backend, Architecture, Auth, DB, Escrow & Governance Lead | Full Express REST API, `bcryptjs` + JWT auth & ownership checks, MongoDB Atlas + local JSON hybrid store, Escrow Validator state machine & automated audit messages, Render deployment fixes, Repository Governance (`.github/`, CI), Automated MVP QA Suite (`tests/mvp.test.js`), and complete CLO1/CLO3 Charter/MVP/Prior-Work/Report package | `server.js`, `config/db.js`, `middleware/auth.js`, `models/*`, `routes/*`, `data/store.js`, `tests/mvp.test.js`, `.github/*`, `docs/CHARTER.md`, `docs/MVP.md`, `docs/PRIOR_WORK.md`, `docs/WORKSPACE_SETUP.md`, `docs/RESPONSIBILITIES.md`, `docs/QA_CHECKLIST.md`, `docs/REPORT.md` | **Yes (100% Solo Scope)** | CLO1, CLO3 |
| **Abrayev Daniyal** (`PrimaryKey`) | **Separate Group (Cross-Group Collaborator)** — Frontend & UI/UX | Frontend HTML/CSS pages (including Login UI), visual preview screenshots, and initial README formatting | `frontend/pages/login.html`, `frontend/css/login.css`, `frontend/assets/preview/*` (baseline commits `0e90ad3`–`5376299`) | **No (Defends separately)** | — |
| **Botagoz Mirzagalikova** | **Supervisor / Instructor (Product Owner)** | Academic oversight, CLO1/CLO3 compliance review, MVP scope approval, and solo Capstone evaluation | Charter & MVP sign-off, milestone feedback, defense rubric evaluation | Evaluator | CLO1, CLO3 |

---

## 2. RACI Governance Matrix (Solo Capstone Scope)

**Legend:**  
- **R (Responsible):** Executes the work and submits the PR/deliverable.  
- **A (Accountable):** Final owner responsible for Definition of Done and defense.  
- **C (Consulted):** Provides feedback, API-contract alignment, or academic review.  
- **I (Informed):** Notified via task board updates and merged PRs.

| # | Deliverable / Governance Activity | Abdikul Bakdaulet (Solo Defender — Backend & Governance) | Abrayev Daniyal (Cross-Group Frontend Collaborator) | Botagoz Mirzagalikova (Supervisor / PO) |
| :-: | :--- | :-: | :-: | :-: |
| 1 | **Project Charter & Scope Definition** (`docs/CHARTER.md`) | **A / R** | **I** | **C / I** |
| 2 | **Agreed MVP & v2 Deferral Rationale** (`docs/MVP.md`) | **A / R** | **C** | **C / I** |
| 3 | **Prior-Work Snapshot** (`docs/PRIOR_WORK.md`, baseline `090fe3b`) | **A / R** | **I** | **I** |
| 4 | **Repository Governance, Templates & CI** (`docs/WORKSPACE_SETUP.md`, `.github/`) | **A / R** | **I** | **I** |
| 5 | **Task Board Hygiene & WIP Limits** (YouTrack `AWS`) | **A / R** | **I** | **I** |
| 6 | **Backend REST API, JWT/bcrypt Auth & Ownership Guards** (`routes/`, `middleware/`) | **A / R** | **C** (API consumer) | **I** |
| 7 | **Hybrid MongoDB Atlas + Local JSON Store** (`config/db.js`, `models/`, `data/store.js`) | **A / R** | **I** | **I** |
| 8 | **Escrow Commission State Machine & Validator Audit Logs** (`routes/commissions.js`, `routes/chats.js`) | **A / R** | **C** (UI consumer) | **I** |
| 9 | **Automated MVP QA Suite & Defect Fixing** (`tests/mvp.test.js`, `docs/QA_CHECKLIST.md`) | **A / R** | **I** | **I** |
| 10 | **Cross-Group Frontend UI & Visual Assets** (`frontend/pages/login.html`, screenshots) | **C / I** (integration sync) | **A / R** (separate group) | **I** |
| 11 | **Final Capstone Submission Report & Live Demo** (`docs/REPORT.md`, Render) | **A / R** | **I** | **C / I** |

---

## 3. Verifiable Individual Contribution Evidence (Solo Accountability)

An evaluator can independently verify **Abdikul Bakdaulet's** personal ownership through three objective Git & CI proofs:
1. **Git Commit Authorship (`git shortlog -sn`):** Bakdaulet (`Bako` / `Utka-Nosik`) authored all core backend, database, security, deployment, testing, and CLO1/CLO3 governance commits (`aa4c6df`, `1ecb93f`, `b32f610`, `4f4d03d`, `63c4899`, `090fe3b`, plus post-baseline commits `9a7de8d`–`343a079`).
2. **Pull Request & CI Gate Traceability:** Every post-baseline change is submitted via a dedicated feature branch and Pull Request validated automatically by GitHub Actions (`CI / mvp-tests`), proving zero-defect governance even under solo execution.
3. **Clear API-Contract Separation:** Backend endpoints (`/api/health`, `/api/auth`, `/api/users`, `/api/artworks`, `/api/commissions`, `/api/chats`) are cleanly decoupled from frontend views and independently verified via `npm test`.

---

## 4. Cross-Group Coordination & Continuity Protocol

Because the frontend collaborator is in a separate Capstone group with a different class schedule, continuity without blocking or duplicating work is enforced through four rules:
1. **Stable API Contract:** All REST endpoints, status codes, and JSON payloads are documented in `README.md` and locked by automated integration tests (`tests/mvp.test.js`) so backend updates never silently break cross-group frontend pages.
2. **Independent Execution Without Deadlocks:** In Solo Defense mode, Pull Requests are gated by **automated CI (`CI / mvp-tests`) + mandatory PR self-audit checklist**, preventing delivery blocks if the cross-group collaborator is unavailable.
3. **Strict WIP Limit (1–2 Tasks Active):** Prevents half-finished features across backend modules and ensures every task reaches `Done` cleanly before starting the next.
4. **Handoff & Onboarding Readiness:** `.env.example`, offline `data/db.json` fallback, and `docs/WORKSPACE_SETUP.md` allow any collaborator or reviewer to clone, run (`npm start`), and test (`npm test`) the entire backend in under 2 minutes without external credentials.
