# Prior-Work Snapshot — ArtEX

> **Aligned Course Learning Outcome:** CLO3 (Collaboration, Tooling & Execution Governance — Baseline Integrity)  
> **Snapshot Date:** `2026-12-15`  
> **Purpose:** Capture an exact, auditable baseline of the ArtEX repository, existing code/assets, external links, and known gaps **prior to starting the CLO1/CLO3 Governance & Verification Sprint**.

---

## 1. Repository Baseline Reference

A reviewer or instructor can verify the exact pre-sprint state of the codebase at any time by inspecting or checking out the immutable Git commit hash below:

- **Repository URL:** [https://github.com/Utka-Nosik/diploma-](https://github.com/Utka-Nosik/diploma-)
- **Default Branch:** `main`
- **Exact Baseline Commit Hash:** `090fe3b67c9a35d5a982259ac2148c5467d610c4` (short: `090fe3b`)
- **Baseline Commit Date:** `2026-12-02 11:33:22 +0500`
- **Baseline Commit Author:** `Bako <bakoabdi77@gmail.com>`
- **Baseline Commit Message:** `fix(deploy): use window.location.origin for API_BASE_URL and sync auth user across pages`
- **Secondary Branch Present at Baseline:** `feature/frontend-shell` at commit `f233fd8cb449f942aaaf5e7f1839a469baf78c99` (`feat: add frontend skeleton and static serving`)

**How to verify locally:**
```bash
git checkout 090fe3b67c9a35d5a982259ac2148c5467d610c4
git log -n 10 --oneline
```

---

## 2. Work Completed Prior to Sprint Start

### 2.1 Verifiable Commit Milestones (Pre-Baseline History)

| Commit | Date | Author | Summary of Prior Work |
| :--- | :--- | :--- | :--- |
| `aa4c6df` / `e313871` | `2026-10-13` – `2026-10-21` | Bako | Initial ArtEX repository skeleton (`server.js`, basic frontend, `package.json`) |
| `6ab5138` | `2026-10-22` | PrimaryKey | Collaborator repository access verification (`Acces test`) |
| `f233fd8` | `2026-10-22` | Team (`feature/frontend-shell`) | Initial frontend shell and static serving prototype |
| `c0c766d` – `c53dc06` | `2026-10-22` | Bako | Early course criterion drafts (`docs/05`–`docs/10`), later removed in `23dc03c` during repository restructuring (preserved in Git history) |
| `1ecb93f` | `2026-10-22` | Bako | Implemented modular Express REST API (`users`, `artworks`, `commissions`, escrow validator, `chats`) |
| `b32f610` | `2026-10-22` | Bako | Built responsive multi-page UI (Gallery, Artists, Profile, Chats) |
| `0e90ad3` | `2026-10-23` | PrimaryKey | Implemented Login page frontend (`frontend/pages/login.html`, `frontend/css/login.css`) |
| `c64517c` – `5376299` | `2026-10-23` | PrimaryKey | Initial `README.md`, team table, project links, and 5 UI preview screenshots |
| `4f4d03d` | `2026-10-27` | Bako | Integrated MongoDB Atlas with Mongoose models (`User`, `Artwork`, `Commission`, `Chat`), `dotenv`, and hybrid fallback store (`data/store.js`) |
| `63c4899` | `2026-12-02` | Bako | Replaced mocked auth with real `bcryptjs` password hashing, JWT authentication (`middleware/auth.js`), and login/register UI |
| **`090fe3b`** | **`2026-12-02`** | **Bako** | **Baseline HEAD:** Switched frontend `API_BASE_URL` to `window.location.origin` for Render deployment and synced auth state across pages |

### 2.2 Baseline Codebase & External Assets Inventory

| Asset Category | Baseline State at Commit `090fe3b` | Status |
| :--- | :--- | :--- |
| **Backend Server & API** | `server.js`, `config/db.js`, `middleware/auth.js`, 5 route modules (`routes/{auth,users,artworks,commissions,chats}.js`) | Working prototype |
| **Data Models & Storage** | 4 Mongoose schemas (`models/{User,Artwork,Commission,Chat}.js`) + hybrid `data/store.js` & seeded `data/db.json` | Working (Atlas + offline fallback) |
| **Frontend UI** | `frontend/index.html`, `frontend/pages/{login,profile,users,chats}.html`, CSS (`main`, `auth`, `login`, `profile`), JS (`api`, `auth`, `profile`), 5 screenshots in `frontend/assets/preview/` | Working prototype |
| **Live Deployment** | [https://diploma-art.onrender.com](https://diploma-art.onrender.com) | Live on Render |
| **External Task Tracker** | Earlier YouTrack project (`AWS`) from a prior Cloud Computing course; replaced in this Capstone sprint by a dedicated public GitHub Projects board ([projects/5](https://github.com/users/Utka-Nosik/projects/5)) | Migrated to GitHub Projects |
| **External Documentation** | [Google Docs Project Specification](https://docs.google.com/document/d/1T23-jNKXgyj6EZ1w5x4RADl2IdUHlHtGefdcC9VqiD8/edit?usp=sharing) | External draft |

---

## 3. Baseline Gaps Identified at Kickoff (What Was NOT Done Yet)

Capturing an honest snapshot requires documenting what was missing at commit `090fe3b` before this iteration began:

1. **Missing Formal CLO1/CLO3 Charter & Governance Docs in Git:** No `docs/CHARTER.md`, `docs/MVP.md`, `docs/PRIOR_WORK.md`, `docs/RESPONSIBILITIES.md`, or `docs/WORKSPACE_SETUP.md` existed on `main`.
2. **Outdated `README.md`:** `README.md` still described authentication as "mocked" ("press Forgot password?") and storage as "JSON-backed only", contradicting the real `bcryptjs`/JWT and MongoDB Atlas implementation added in `4f4d03d` and `63c4899`.
3. **Lack of Repository Governance Automation (Track B Gap):**
   - No `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/`, `.github/CODEOWNERS`, or `.github/workflows/ci.yml`.
   - Prior commits were pushed directly to `main` without PR reviews or ticket ID references.
4. **Zero Automated Tests:** `package.json` contained `"test": "echo \"Error: no test specified\" && exit 1"` with no `tests/` directory.
5. **Minor Repository Hygiene Clutter:** An unused empty file (`Текстовый документ.txt`) existed in the repository root since commit `aa4c6df`.

---

## 4. Initial Risks at Kickoff

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | **Unreviewed direct pushes to `main`** violating Track B governance rules | Medium | High | Enable GitHub Branch Protection on `main` (require PR + review + passing CI); enforce feature branch workflow for all post-baseline work. |
| **R-02** | **Scope creep** (attempting to add real payment gateways or WebSockets before verifying core MVP) | High | Medium | Lock MVP scope in `docs/MVP.md` (MoSCoW); defer all v2 items strictly to the post-MVP backlog. |
| **R-03** | **2-person team bottleneck / temporary unavailability** around exam weeks | Medium | High | Enforce WIP limit (1–2 tasks/person), document explicit RACI backup roles in `docs/RESPONSIBILITIES.md`, and keep PRs small and self-contained. |
| **R-04** | **Escrow state-machine edge-case defects** or regressions when refactoring routes | Medium | High | Add automated integration tests (`tests/mvp.test.js`) covering auth, profile ownership (`403`), artworks, full commission lifecycle, and chat; run automatically via GitHub Actions CI. |
| **R-05** | **Cloud database (`MONGODB_URI`) unavailability during live defense** | Low | High | Preserve and test the hybrid fallback store (`data/db.json`) so the entire app and test suite run seamlessly both with MongoDB Atlas and offline. |
| **R-06** | **Documentation drift** between live code and `README.md`/task board | Medium | Medium | Include a documentation-sync checkbox in `.github/pull_request_template.md` and run a mid-sprint & pre-submission audit. |
