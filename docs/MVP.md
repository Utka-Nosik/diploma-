# Agreed MVP — ArtEX (Minimum Viable Product Specification)

> **Aligned Course Learning Outcome:** CLO1 (Project Planning & Chartering)  
> **Parent Document:** [docs/CHARTER.md](./CHARTER.md)  
> **Prioritization Framework:** MoSCoW (`Must Have`, `Should Have`, `Won't Have (v1)`)  
> **Scope Freeze Policy:** Locked at sprint initiation (`2026-12-15`). Zero scope creep allowed; all newly discovered ideas are routed to the v2 Backlog.

---

## 1. Prioritized MVP Backlog & Definition of Done

| ID | Feature / MVP Element | Priority | Linked CLO | Definition of Done (DoD) | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **MVP-1** | **Secure Authentication (Register, Login, JWT Session)** | **Must Have** | CLO1, CLO3 | Users can register (`POST /api/auth/register`) with `bcryptjs`-hashed passwords, log in (`POST /api/auth/login`), receive a signed JWT, and fetch their active profile (`GET /api/auth/me`); invalid credentials return `401` and duplicate accounts return `409`. | Automated API test (`tests/mvp.test.js`) + Login page walkthrough |
| **MVP-2** | **Artwork Gallery, Upload & Filtering** | **Must Have** | CLO1, CLO3 | Artists can publish artworks (`POST /api/artworks`); users can browse (`GET /api/artworks`), filter by `category`, `tag`, `artistId`, and `search` keyword, and like artworks (`POST /api/artworks/:id/like`) with persisted counts. | Automated API test + Gallery UI check (`frontend/index.html`) |
| **MVP-3** | **Artist Directory & Ownership-Protected Profiles** | **Must Have** | CLO1, CLO3 | Users can list/search artists and clients (`GET /api/users?role=...&search=...`), inspect full portfolios (`GET /api/users/:id`), and edit **only their own** profile (`PUT /api/users/:id` with Bearer JWT; editing another user returns `403`). | Automated API test + Users & Profile UI check |
| **MVP-4** | **Escrow-Validated Commission Workflow** | **Must Have** | CLO1, CLO3 | Clients can submit commission orders (`POST /api/commissions`); orders transition cleanly across `requested -> accepted -> payment_held -> in_progress -> delivered -> completed \| disputed` (`PATCH /api/commissions/:id/status`), support deliverable preview submission (`POST /api/commissions/:id/deliver`), and automatically post `ArtEX Validator` audit messages. | Automated lifecycle test + Profile/Chats UI check |
| **MVP-5** | **Commission-Linked In-Platform Chat** | **Must Have** | CLO1, CLO3 | Creating a commission automatically creates a dedicated `chat_<commissionId>` thread; participants can view chat lists (`GET /api/chats`), read thread history (`GET /api/chats/:id`), and send new messages (`POST /api/chats/:id/messages`). | Automated API test + Chats page walkthrough (`frontend/pages/chats.html`) |
| **MVP-6** | **Hybrid Persistence & Live Deployment** | **Must Have** | CLO3 | Application connects to MongoDB Atlas when `MONGODB_URI` is provided and gracefully falls back to `data/db.json` offline; `/api/health` returns `200 OK` with active DB mode; live build runs on Render (`https://diploma-art.onrender.com`). | `/api/health` automated test + Render live check |
| **MVP-7** | **CLO1/CLO3 Governance Package, CI & Automated QA** | **Must Have** | CLO1, CLO3 | `README.md`, `docs/CHARTER.md`, `docs/MVP.md`, `docs/PRIOR_WORK.md`, `docs/RESPONSIBILITIES.md`, `docs/WORKSPACE_SETUP.md`, `docs/QA_CHECKLIST.md`, `.github/` PR/Issue templates, GitHub Actions CI, and `tests/mvp.test.js` are complete, linked to tickets, and merged via reviewed PRs. | GitHub Actions CI green + Track B peer audit checklist |
| **MVP-8** | **Responsive Multi-Page UI & Cross-Page Auth Sync** | **Should Have** | CLO3 | Navigation across Gallery, Artists, Profile, Chats, and Login pages works smoothly across desktop and mobile viewports using dynamic `window.location.origin` API base URLs and synchronized auth state. | Manual UI responsive walkthrough across all 5 pages |
| **MVP-9** | **Real Payment Acquiring (Stripe/Kaspi), WebSocket/Email Notifications, S3/Cloudinary Raw Uploads, Admin Moderation Panel, Native Mobile Apps** | **Won't Have (v1)** | — | Explicitly deferred to v2 Backlog to keep v1 delivery focused, verifiable, defect-free, and on schedule. | Documented in Out-of-Scope rationale below |

---

## 2. Rationale for Deferring Out-of-Scope (v2) Features

To maintain **zero-defect engineering discipline (Track B)** with a 2-person development team within the semester timeline, the following features were intentionally excluded from MVP v1:

1. **Real Payment Gateway Integration (Stripe / Kaspi Pay):**
   - *Why deferred:* Requires merchant KYC onboarding, legal entity setup, PCI-DSS compliance, webhook reconciliation, and real-money sandbox edge cases.
   - *MVP v1 mitigation:* The full escrow state machine (`payment_held`, `completed`, `disputed`) and automated `ArtEX Validator` audit trail are already implemented and testable without processing real card transactions.
2. **Real-Time WebSockets & Email/Push Notifications:**
   - *Why deferred:* Introduces persistent connection scaling, SMTP/domain reputation configuration, and asynchronous delivery race conditions that add high debugging overhead without changing the core value proposition.
   - *MVP v1 mitigation:* Commission state transitions immediately persist system notifications inside the linked commission chat thread (`ArtEX Validator`).
3. **Cloud Binary Storage (S3/Cloudinary) & Automated Watermarking/Plagiarism AI:**
   - *Why deferred:* Adds external billing dependencies, multi-part upload infrastructure, and ML inference latency outside core capstone initiation scope.
   - *MVP v1 mitigation:* Artwork listings and commission deliveries accept validated image preview URLs so the complete discovery and delivery loop functions reliably.
4. **Full Moderator Admin Panel & Native Mobile Apps:**
   - *Why deferred:* A separate admin console and native iOS/Android codebases would double maintenance overhead and starve testing of core artist–client flows.
   - *MVP v1 mitigation:* The data model already supports the `moderator` role (`u_botagoz`) and responsive web CSS covers mobile viewports.

---

## 3. Risks of Adding v2 Features into Release v1

Including deferred v2 features before stabilizing MVP v1 would create four measurable risks:
- **Schedule Overrun:** Blocking core CLO1/CLO3 deliverables on external payment/SMTP approvals.
- **Defect Injection:** Breaking tested escrow state transitions and JWT security with rushed integration code (violating Track B zero-defect criteria).
- **Review & Governance Breakdown:** Oversized, hard-to-review Pull Requests that bypass WIP limits and degrade traceability.
- **Unverifiable Demo:** Demo failures caused by third-party API keys or sandbox outages during live defense.

---

## 4. MVP Acceptance Sign-Off Checklist

- [x] Every `Must Have` item (`MVP-1` to `MVP-7`) has an explicit, testable Definition of Done.
- [x] `Won't Have (v1)` items (`MVP-9`) are cleanly separated with engineering rationale.
- [x] Every `Must Have` item maps directly to tasks on the Task Board ([docs/WORKSPACE_SETUP.md](./WORKSPACE_SETUP.md)) and automated verification tests ([tests/mvp.test.js](../tests/mvp.test.js)).
