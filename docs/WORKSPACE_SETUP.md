# Repository & Task Board Setup — ArtEX

> **Aligned Course Learning Outcome:** CLO3 (Collaboration, Tooling & Execution Governance)  
> **Competition Track:** Track B — Engineering Governance & Zero-Defect Challenge  
> **Repository:** [https://github.com/Utka-Nosik/diploma-](https://github.com/Utka-Nosik/diploma-)  
> **Primary Task Board:** [GitHub Projects — ArtEX Capstone (CLO1 & CLO3)](https://github.com/users/Utka-Nosik/projects/5) (Public Board linked to `Utka-Nosik/diploma-`)

---

## 1. Step 1 — Repository Directory Layout & Branching Rules

### 1.1 Standardized Directory Structure
```text
diploma-/
├── .github/
│   ├── CODEOWNERS                      # Automatic reviewer routing
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug-report.md               # Structured bug reporting template
│   │   └── mvp-task.md                 # CLO1/CLO3 ticket template with DoD
│   ├── pull_request_template.md        # Track B PR traceability & QA checklist
│   └── workflows/
│       └── ci.yml                      # Automated CI running `npm test` on PRs
├── config/
│   └── db.js                           # MongoDB Atlas connection manager
├── data/
│   ├── db.json                         # Local fallback JSON store
│   └── store.js                        # Hybrid Atlas + JSON repository layer
├── docs/
│   ├── CHARTER.md                      # Deliverable 1: Project Charter (CLO1)
│   ├── MVP.md                          # Deliverable 2: Agreed MVP (CLO1)
│   ├── PRIOR_WORK.md                   # Deliverable 3: Baseline Snapshot (CLO3)
│   ├── WORKSPACE_SETUP.md              # Deliverable 4: Repo & Board Governance (CLO3)
│   ├── RESPONSIBILITIES.md             # Deliverable 5: RACI & Ownership (CLO3)
│   └── QA_CHECKLIST.md                 # Track B Verification & Pre-Submission Audit
├── frontend/                           # Static HTML/CSS/JS client + preview assets
├── middleware/
│   └── auth.js                         # JWT verification middleware
├── models/                             # Mongoose schemas (User, Artwork, Commission, Chat)
├── routes/                             # Express API routers (auth, users, artworks, commissions, chats)
├── tests/
│   └── mvp.test.js                     # Automated end-to-end MVP API verification suite
├── .env.example                        # Safe environment variable template
├── package.json                        # Dependencies and `npm start` / `npm test` scripts
├── README.md                           # Project overview, setup, API, and docs index
└── server.js                           # Express server entrypoint
```

### 1.2 Branching, Commit & Pull Request Rules (Track B — Solo Defense Adapted)
1. **Protected `main` Branch:**
   - **Zero direct pushes to `main`** after baseline commit `090fe3b`.
   - GitHub Branch Protection settings configured on `main`:
     - Require a Pull Request before merging.
     - Require status checks to pass before merging (`CI / mvp-tests`).
     - Require completed `.github/pull_request_template.md` self-audit checklist (and peer review whenever syncing cross-group frontend changes; optional during solo backend defense so solo delivery is never deadlocked).
     - Block force pushes and branch deletion.
2. **Feature Branch Naming Convention:**
   - `feat/<short-name>` — new MVP feature (e.g., `feat/clo1-clo3-project-initiation`)
   - `fix/<short-name>` — defect resolution (e.g., `fix/escrow-status-validation`)
   - `docs/<short-name>` — documentation updates (e.g., `docs/charter-and-mvp`)
   - `test/<short-name>` — test coverage improvements (e.g., `test/mvp-api-suite`)
   - `chore/<short-name>` — tooling, CI, or workspace maintenance
3. **Commit & PR Traceability Standard:**
   - Every commit and PR title follows Conventional Commits and links its board ticket ID:
     - Example: `docs(charter): add ArtEX project charter and MVP scope (AWS-01 / #1)`
     - Example: `test(mvp): add automated API verification suite for escrow and auth (AWS-10 / #10)`
   - Every PR must complete `.github/pull_request_template.md` (linking the Charter/MVP ID, ticket ID, and QA verification results).

---

## 2. Step 2 — Task Board Columns, WIP Limits & Custom Fields

Configured consistently across the **ArtEX YouTrack Board (`AWS`)** and mirrored in **GitHub Issues / Projects**:

### 2.1 Workflow Columns
| Column | Purpose | WIP Limit | Exit Criteria |
| :--- | :--- | :-: | :--- |
| **1. Charter & Setup** | Initiation artifacts, baseline snapshot, repo/CI/board setup | None | Approved by both teammates and linked to repo files |
| **2. To Do (MVP)** | Groomed, prioritized `Must Have` / `Should Have` backlog items ready for execution | None | Clear Acceptance Criteria, Priority, Assignee, and CLO Tag set |
| **3. In Progress** | Active development or authoring | **1–2 tasks / person** (max 4 team-wide) | Feature branch pushed; tests passing locally |
| **4. Review / QA** | Open Pull Request awaiting peer review, CI check, and manual QA checklist | **2 tasks / person** | CI green (`npm test`), teammate approval, QA checklist verified |
| **5. Done** | Merged to `main` via reviewed PR and verified against Definition of Done | None | Linked PR merged, ticket closed, traceable commit on `main` |

### 2.2 Custom Ticket Fields
- **Assignee:** `Abdikul Bakdaulet` | `Abrayev Daniyal`
- **Priority:** `P1 (Must Have / Launch-Blocking)` | `P2 (Should Have / Governance Enhancement)`
- **CLO Tag:** `CLO1` | `CLO3` | `CLO1, CLO3`
- **MVP Ref:** `MVP-1` .. `MVP-8`
- **Due Date:** Sprint target date (`YYYY-MM-DD`)

---

## 3. Step 3 — Populated Backlog Tickets & Traceability Matrix

| Ticket ID | Title | Column | Assignee | Priority | CLO Tag | MVP Ref | Acceptance Criteria & Commit/PR Traceability |
| :--- | :--- | :--- | :--- | :-: | :-: | :-: | :--- |
| **AWS-01** | Draft Project Charter (5 mandatory sections + Track B selection) | Review / QA | Bakdaulet | P1 | CLO1 | MVP-7 | `docs/CHARTER.md` covers Problem, Stakeholders, Objectives, Scope, Measurable Success Criteria; merged via PR |
| **AWS-02** | Define Agreed MVP (MoSCoW table, DoD, v2 deferral rationale) | Review / QA | Bakdaulet | P1 | CLO1 | MVP-7 | `docs/MVP.md` lists `MVP-1`..`MVP-9` with concrete DoD and scope freeze policy |
| **AWS-03** | Capture Prior-Work Snapshot anchored to baseline commit `090fe3b` | Review / QA | Bakdaulet | P1 | CLO3 | MVP-7 | `docs/PRIOR_WORK.md` logs exact SHA `090fe3b67c9a35d5a982259ac2148c5467d610c4`, prior assets, gaps, and risks |
| **AWS-04** | Configure Repo Governance Templates, CODEOWNERS & GitHub Actions CI | Review / QA | Bakdaulet | P1 | CLO3 | MVP-7 | `.github/pull_request_template.md`, `ISSUE_TEMPLATE/*`, `CODEOWNERS`, `workflows/ci.yml` active and passing |
| **AWS-05** | Define Individual Responsibilities (Solo Scope, RACI & Handoff Protocol) | Review / QA | Bakdaulet | P1 | CLO3 | MVP-7 | `docs/RESPONSIBILITIES.md` separates solo backend/governance scope from cross-group frontend |
| **AWS-06** | Implement Secure Auth (`bcryptjs` + JWT + Login/Register API) | Done | Bakdaulet | P1 | CLO3 | MVP-1 | Verified in baseline commits `63c4899`, `090fe3b` + automated auth tests |
| **AWS-07** | Implement Artwork Gallery, Upload, Search/Filter & Likes API | Done | Bakdaulet (API) / Daniyal (UI, cross-group) | P1 | CLO3 | MVP-2 | Verified in baseline commits `1ecb93f`, `b32f610` + automated artwork tests |
| **AWS-08** | Implement Artist Directory & Ownership-Protected Profile API | Done | Bakdaulet | P1 | CLO3 | MVP-3 | Verified in `routes/users.js` (`403` on non-owner) + automated profile tests |
| **AWS-09** | Implement Escrow Commission Lifecycle & Validator Audit Messages | Done | Bakdaulet | P1 | CLO1, CLO3 | MVP-4, MVP-5 | Verified in `routes/commissions.js` & `routes/chats.js` + automated lifecycle tests |
| **AWS-10** | Build Automated MVP API Verification Suite & Fix Fallback Async Bugs | Review / QA | Bakdaulet | P1 | CLO3 | MVP-7 | `npm test` passes 5/5 (0 failures); fixed 4 missing `await` defects in `data/store.js` |
| **AWS-11** | Synchronize `README.md` & Compile Moodle Capstone Report (`docs/REPORT.md`) | Review / QA | Bakdaulet | P1 | CLO1, CLO3 | MVP-7 | Outdated "mocked auth" notes replaced; unified CLO1/CLO3 report generated |
| **AWS-12** | Complete Track B QA Audit, Enable `main` Protection & Solo Defense Prep | To Do (MVP) | Bakdaulet | P1 | CLO1, CLO3 | MVP-7 | Branch protection enabled on GitHub, PR merged via green CI, live demo verified |

---

## 4. Step 4 — Progress Checkpoints & Audit Cadence

1. **Kickoff Checkpoint (`2026-12-15`):** Baseline commit `090fe3b` frozen in `docs/PRIOR_WORK.md`; feature branch created; Charter, MVP, and RACI drafted.
2. **Mid-Sprint Governance Sync:** Verify WIP limits (max 1–2 tasks/person in `In Progress`), confirm `docs/PRIOR_WORK.md` reflects true pre-sprint state, clear any blocked reviews, and confirm CI passes on open PRs.
3. **Pre-Submission Track B Audit:** Execute [docs/QA_CHECKLIST.md](./QA_CHECKLIST.md), confirm zero direct pushes to `main` post-baseline, verify 100% ticket-to-PR-to-commit traceability, and rehearse live demo + defense Q&A.
