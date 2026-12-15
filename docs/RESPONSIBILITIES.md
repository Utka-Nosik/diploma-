# Individual Responsibilities & RACI Matrix — ArtEX

> **Aligned Course Learning Outcome:** CLO3 (Collaboration, Tooling & Execution Governance — Individual Accountability)  
> **Team Size:** 2 Core Developers + 1 Academic Supervisor (Product Owner / Reviewer)  
> **Competition Track:** Track B — Engineering Governance & Zero-Defect Challenge

---

## 1. Team Roles & Ownership Summary

| Team Member | GitHub / Handle | Primary Area of Responsibility | Key Artifacts / Tasks | CLO |
| :--- | :--- | :--- | :--- | :--- |
| **Abdikul Bakdaulet** (Team Lead / Backend & Governance) | `Utka-Nosik` (`Bako`) | Project Charter & Scope alignment, Backend REST API, JWT/bcrypt Auth, MongoDB Atlas + JSON hybrid store, Escrow Validator state machine, Repository Governance & CI | `docs/CHARTER.md`, `docs/PRIOR_WORK.md`, `server.js`, `routes/*`, `models/*`, `middleware/auth.js`, `data/store.js`, `.github/workflows/ci.yml`, `tests/mvp.test.js`, Branch Protection & PR merges | CLO1, CLO3 |
| **Abrayev Daniyal** (Frontend / UX & QA Lead) | `PrimaryKey` | Frontend UI/UX pages & styling, Login/Gallery/Artists/Profile/Chats integration, Agreed MVP verification, Manual QA checklists, User-facing README & Demo prep | `docs/MVP.md`, `docs/QA_CHECKLIST.md`, `README.md`, `frontend/index.html`, `frontend/pages/*`, `frontend/css/*`, `frontend/js/*`, `frontend/assets/preview/*`, PR peer reviews & UAT | CLO1, CLO3 |
| **Botagoz Mirzagalikova** (Supervisor / Product Owner) | Academic Reviewer | Academic oversight, CLO1/CLO3 compliance review, MVP scope approval, and Defense evaluation | Charter & MVP sign-off, weekly sprint feedback, defense rubric evaluation | CLO1, CLO3 |

---

## 2. RACI Governance Matrix

**Legend:**  
- **R (Responsible):** Executes the work and submits the PR/deliverable.  
- **A (Accountable):** Final owner who verifies Definition of Done and approves sign-off (exactly one `A` per row).  
- **C (Consulted):** Provides review, feedback, or mandatory PR approval prior to merge.  
- **I (Informed):** Updated via task board status changes and weekly demos.

| # | Deliverable / Governance Activity | Abdikul Bakdaulet (Backend / Lead) | Abrayev Daniyal (Frontend / QA) | Botagoz Mirzagalikova (Supervisor / PO) |
| :-: | :--- | :-: | :-: | :-: |
| 1 | **Project Charter** (`docs/CHARTER.md`) | **A / R** | **C** | **C / I** |
| 2 | **Agreed MVP & Scope Freeze** (`docs/MVP.md`) | **C** | **A / R** | **C / I** |
| 3 | **Prior-Work Snapshot** (`docs/PRIOR_WORK.md`) | **A / R** | **C** | **I** |
| 4 | **Repository Structure, Branch Rules & CI** (`docs/WORKSPACE_SETUP.md`, `.github/`) | **A / R** | **C** | **I** |
| 5 | **Task Board Hygiene & WIP Limit Enforcement** (YouTrack `AWS` & GitHub Issues) | **R** | **A / R** | **I** |
| 6 | **Backend API, JWT Auth & Hybrid DB** (`routes/`, `models/`, `data/store.js`) | **A / R** | **C** | **I** |
| 7 | **Frontend Pages, Responsive CSS & API Integration** (`frontend/`) | **C** | **A / R** | **I** |
| 8 | **Escrow Commission Logic & Validator Audit Trail** (`routes/commissions.js`, `chats.html`) | **A / R** | **R** | **I** |
| 9 | **Automated Tests & Manual QA Sign-Off** (`tests/mvp.test.js`, `docs/QA_CHECKLIST.md`) | **R** | **A / R** | **I** |
| 10 | **Final README, Live Demo & Defense Q&A** (`README.md`, Render deployment) | **A / R** | **R** | **I** |

---

## 3. Verifiable Contribution Evidence

Individual contributions are independently verifiable via:
1. **Git Commit Authorship (`git shortlog -sn`):** Both `Bako` (Abdikul Bakdaulet) and `PrimaryKey` (Abrayev Daniyal) have verifiable commits across backend, frontend, assets, and documentation.
2. **Pull Request Reviews:** Under Track B governance, every PR authored by Bakdaulet is reviewed by Daniyal, and every PR authored by Daniyal is reviewed by Bakdaulet before merging into `main`.
3. **Task Board Assignment:** Every ticket in YouTrack (`AWS`) and GitHub Issues carries a single explicit `Assignee` and `CLO Tag` (`CLO1` or `CLO3`).

---

## 4. Continuity, Backup & Handoff Protocol (Unavailability Plan)

Because ArtEX is built by a focused 2-person team, sudden unavailability (illness, exams, or blockers) is mitigated through four explicit governance rules:

1. **Cross-Owner Backup Map:**
   - If **Abdikul Bakdaulet** is unavailable -> **Abrayev Daniyal** assumes temporary ownership of `P1` blockers using the documented `.env.example`, modular `routes/` structure, and offline `data/db.json` fallback, verified by `npm test`.
   - If **Abrayev Daniyal** is unavailable -> **Abdikul Bakdaulet** assumes temporary ownership of `P1` UI fixes and QA sign-off using the shared CSS tokens and `frontend/js/api.js` layer.
2. **Strict WIP Limit (1–2 Tasks per Person):** Prevents half-finished work from accumulating across multiple subsystems simultaneously.
3. **No Work Duplication:** Before picking up a blocked teammate's ticket, the covering member:
   - Checks the ticket status in `In Progress` on the task board and reads the latest comment/linked draft PR.
   - Reassigns the ticket explicitly on the board and posts a handoff note (`Handoff from @teammate at commit <sha>`).
   - Continues on the **existing feature branch** instead of opening a parallel branch.
4. **Scope Trade-Off Escalation:** If unavailability threatens a deadline, `Should Have` items (`MVP-8`) are paused first while `Must Have` items (`MVP-1`–`MVP-7`) remain protected; any schedule or scope impact is logged transparently for the Supervisor.
