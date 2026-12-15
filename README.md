# ArtEX — Safe Artist–Client Commission Exchange

A full-stack web platform designed to give independent artists and art clients a single, transparent workspace for portfolio discovery, custom artwork commissions, commission-linked chat, and escrow-style transaction validation.

> **Course Learning Outcomes:** CLO1 (Project Planning & Chartering) & CLO3 (Collaboration, Tooling & Execution Governance)  
> **Competition Track:** **Track B — Engineering Governance & Zero-Defect Challenge**

---

## Project Initiation & Governance Package (CLO1 & CLO3)

All required project initiation, MVP, baseline, governance, and accountability artifacts are versioned in `docs/`:

| Deliverable | Document | CLO Focus | Summary |
| :--- | :--- | :-: | :--- |
| **1. Project Charter** | [docs/CHARTER.md](./docs/CHARTER.md) | CLO1 | Problem statement, stakeholders, academic & product objectives, In/Out-of-Scope boundaries, measurable success criteria |
| **2. Agreed MVP** | [docs/MVP.md](./docs/MVP.md) | CLO1 | MoSCoW-prioritized MVP (`MVP-1`–`MVP-9`), concrete Definition of Done, and rationale for deferring v2 features |
| **3. Prior-Work Snapshot** | [docs/PRIOR_WORK.md](./docs/PRIOR_WORK.md) | CLO3 | Immutable baseline captured at commit `090fe3b67c9a35d5a982259ac2148c5467d610c4`, prior assets, baseline gaps, and kickoff risks |
| **4. Repo & Task Board Setup** | [docs/WORKSPACE_SETUP.md](./docs/WORKSPACE_SETUP.md) | CLO3 | Directory layout, branch protection & PR rules, CI pipeline, YouTrack/GitHub board columns, WIP limits, and populated backlog (`AWS-01`–`AWS-12`) |
| **5. Individual Responsibilities** | [docs/RESPONSIBILITIES.md](./docs/RESPONSIBILITIES.md) | CLO3 | Role ownership table, RACI governance matrix, verifiable contribution evidence, and unavailability handoff protocol |
| **6. QA & Pre-Submission Audit** | [docs/QA_CHECKLIST.md](./docs/QA_CHECKLIST.md) | CLO1, CLO3 | Automated `npm test` coverage matrix, defects caught & fixed, and assignment self-check audit |
| **7. Unified Capstone Report** | [docs/REPORT.md](./docs/REPORT.md) | CLO1, CLO3 | Complete consolidated submission report for Moodle & solo Capstone defense |

---

## Project Overview

### Problem Statement
- **Artists:** Struggle to reach commission-ready buyers on general social media and face payment scams, fraudulent chargebacks, vague briefs, and plagiarism.
- **Clients & Supporters:** Find it difficult to discover artists and track portfolios across fragmented platforms.
- **Both Sides:** Lack a neutral mediating layer that enforces transparent commission stages and maintains an auditable record of deliverables and agreements.

### Target Users
- **Artists** showcasing portfolios, setting commission pricing/availability, and delivering custom artwork safely.
- **Clients & Art Enthusiasts** discovering creators, initiating escrow-validated commissions, and communicating directly in platform chats.

### Current Scope & Implementation Status
ArtEX MVP v1 provides a working full-stack application with:
- Real **bcrypt + JWT authentication** (registration, login, `/api/auth/me`, ownership-enforced profile editing).
- **Artwork gallery & artist directory** with search, category/tag filtering, artwork publishing, and likes.
- **Escrow-validated commission lifecycle** (`requested -> accepted -> payment_held -> in_progress -> delivered -> completed | disputed`) with deliverable preview uploads and automated `ArtEX Validator` audit messages.
- **Commission-linked chats** automatically created per order.
- **Hybrid persistence:** Connects to **MongoDB Atlas (Mongoose)** when `MONGODB_URI` is configured and falls back seamlessly to local `data/db.json` for offline development and automated testing.

> **Scope note:** Real card payment acquiring (Stripe/Kaspi), WebSocket/email notifications, cloud raw-file storage, and native mobile apps are explicitly **Out-of-Scope for v1** (see [docs/MVP.md](./docs/MVP.md)).

### Technologies
- **Backend:** Node.js, Express 5, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`
- **Database:** MongoDB Atlas (Mongoose) with local JSON fallback (`data/db.json`)
- **Frontend:** Responsive HTML5, CSS3, and vanilla browser JavaScript
- **Testing & CI:** Node.js built-in test runner (`node --test`), GitHub Actions (`.github/workflows/ci.yml`)

### Team

| Team Member | GitHub | Responsibilities |
| :--- | :--- | :--- |
| **Abdikul Bakdaulet** (`SE-2418`) | `@Utka-Nosik` (`Bako`) | Team Lead, Backend API, Auth, Hybrid DB, Escrow Logic, Repo Governance & CI |
| **Abrayev Daniyal** | `@PrimaryKey` | Frontend UI/UX, Multi-Page Client Integration, MVP Verification & QA |

**Supervisor:** Botagoz Mirzagalikova

### Project Links
- **Live Deployment:** [https://diploma-art.onrender.com](https://diploma-art.onrender.com)
- **Capstone Task Board (GitHub Projects):** [ArtEX Capstone (CLO1 & CLO3)](https://github.com/users/Utka-Nosik/projects/5)
- **Passing CI Verification:** [GitHub Actions (`CI / mvp-tests`)](https://github.com/Utka-Nosik/diploma-/actions)
- **Project Documentation:** [Google Docs Specification](https://docs.google.com/document/d/1T23-jNKXgyj6EZ1w5x4RADl2IdUHlHtGefdcC9VqiD8/edit?usp=sharing)

---

## Screenshots

![ArtEX gallery view](https://github.com/Utka-Nosik/diploma-/blob/main/frontend/assets/preview/photo_1_2026-10-23_16-46-45.jpg?raw=true)
![ArtEX artists view](https://github.com/Utka-Nosik/diploma-/blob/main/frontend/assets/preview/photo_2_2026-10-23_16-46-45.jpg?raw=true)
![ArtEX profile view](https://github.com/Utka-Nosik/diploma-/blob/main/frontend/assets/preview/photo_3_2026-10-23_16-46-45.jpg?raw=true)
![ArtEX commissions and chat view](https://github.com/Utka-Nosik/diploma-/blob/main/frontend/assets/preview/photo_4_2026-10-23_16-46-45.jpg?raw=true)
![ArtEX login view](https://github.com/Utka-Nosik/diploma-/blob/main/frontend/assets/preview/photo_5_2026-10-23_16-46-45.jpg?raw=true)

---

## Getting Started

### Requirements
- Node.js 20+
- npm 10+

### Run Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional)* Configure environment variables by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   If `MONGODB_URI` is left empty, the server automatically uses the seeded local store (`data/db.json`).
3. Start the server:
   ```bash
   npm start
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser (`http://localhost:3000/pages/login.html` to register or sign in).

### Run Automated Verification Tests
```bash
npm test
```
Runs the end-to-end MVP API suite ([tests/mvp.test.js](./tests/mvp.test.js)) covering `/api/health`, bcrypt/JWT auth, profile ownership protection, artwork CRUD/filter/like, the full escrow commission lifecycle, and commission-linked chat audit logs — automatically restoring `data/db.json` after execution.

---

## API Overview

| Area | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| Health Check | `/api/health` | `GET /api/health` — Server status & active database mode |
| Authentication | `/api/auth` | `POST /register`, `POST /login`, `GET /me` (Bearer JWT) |
| Users & Profiles | `/api/users` | `GET /`, `GET /:id`, `PUT /:id` (owner-authenticated) |
| Artworks | `/api/artworks` | `GET /` (filters), `GET /:id`, `POST /`, `POST /:id/like` |
| Commissions (Escrow) | `/api/commissions` | `GET /`, `POST /`, `PATCH /:id/status`, `POST /:id/deliver` |
| Chats | `/api/chats` | `GET /`, `GET /:id`, `POST /:id/messages` |

---

## Project Structure

```text
.
├── .github/        # PR & Issue templates, CODEOWNERS, GitHub Actions CI
├── config/         # MongoDB Atlas connection logic
├── data/           # Seeded JSON store and hybrid repository layer
├── docs/           # CLO1 & CLO3 Charter, MVP, Prior-Work, Workspace, RACI, QA
├── frontend/       # Static HTML pages, CSS, client JS, and screenshots
├── middleware/     # JWT Bearer authentication middleware
├── models/         # Mongoose schemas (User, Artwork, Commission, Chat)
├── routes/         # Modular Express API routers
├── tests/          # Automated MVP API verification suite (`npm test`)
├── .env.example    # Environment configuration template
├── package.json
└── server.js       # Express entrypoint and static frontend host
```
