# QA Verification & Pre-Submission Audit Checklist — ArtEX

> **Competition Track:** Track B — Engineering Governance & Zero-Defect Challenge  
> **Verification Scope:** CLO1 (Charter & MVP) + CLO3 (Workspace, Baseline Integrity, RACI, Automated & Manual QA)

---

## 1. Pre-Submission Self-Check List (Assignment Section 4)

- [x] **Project Charter ([docs/CHARTER.md](./CHARTER.md)):** Explicitly defines Problem Statement, Stakeholders table, Academic & Product Objectives, In-Scope/Out-of-Scope boundaries, and 4 objectively measurable Success Criteria (`SC-1`–`SC-4`).
- [x] **Agreed MVP ([docs/MVP.md](./MVP.md)):** Prioritized with MoSCoW (`MVP-1`–`MVP-9`), cleanly separated from deferred v2 features with engineering rationale, and includes concrete Definition of Done criteria for every item.
- [x] **Prior-Work Snapshot ([docs/PRIOR_WORK.md](./PRIOR_WORK.md)):** Reflects the real starting baseline at commit `090fe3b67c9a35d5a982259ac2148c5467d610c4` (`2026-12-02`), listing prior commits, existing assets/links, honest baseline gaps, and kickoff risks.
- [x] **Repository & Task Board Setup ([docs/WORKSPACE_SETUP.md](./WORKSPACE_SETUP.md)):** Documents repository layout, branching/PR rules, `.github/` governance templates, GitHub Actions CI, YouTrack/GitHub board columns with WIP limits (1–2 tasks/person), custom fields, and populated backlog tickets (`AWS-01`–`AWS-12`).
- [x] **Individual Responsibilities ([docs/RESPONSIBILITIES.md](./RESPONSIBILITIES.md)):** Assigns specific roles, artifacts, RACI ownership, and unavailability handoff rules across both team members (`Abdikul Bakdaulet` and `Abrayev Daniyal`) plus Supervisor review.

---

## 2. Automated QA Verification (`npm test`)

Run locally and automatically in GitHub Actions (`.github/workflows/ci.yml`):

```bash
npm test
```

| Test Case | Verified MVP Flow | Expected Outcome |
| :--- | :--- | :--- |
| `GET /api/health` | MVP-6 (Health & DB Mode) | Returns `200 OK` with `status: "ok"` and active DB mode |
| `POST /api/auth/register` -> `POST /api/auth/login` -> `GET /api/auth/me` | MVP-1 (Bcrypt + JWT Auth) | Creates hashed user (`201`), rejects duplicates (`409`), issues valid JWT (`200`), rejects invalid password (`401`), resolves `/me` (`200`) |
| `GET /api/artworks` (filters) + `POST /api/artworks` + `POST /api/artworks/:id/like` | MVP-2 (Gallery & Portfolio) | Filters by category/tag/search, creates artwork (`201`), increments likes cleanly |
| `GET /api/users` + `PUT /api/users/:id` (owner vs. non-owner) | MVP-3 (Directory & Profile Ownership) | Lists/searches artists, allows owner update (`200`), blocks unauthorized edit (`403`) |
| `POST /api/commissions` -> `PATCH /status` -> `POST /deliver` -> `GET /api/chats/:id` | MVP-4 & MVP-5 (Escrow Lifecycle & Chat) | Creates commission (`201`) + auto chat thread, validates state transitions (`requested -> accepted -> payment_held -> in_progress -> delivered -> completed`), rejects invalid status (`400`), posts `ArtEX Validator` audit messages, sends user chat message (`201`) |

---

## 3. Defects Caught & Fixed by Track B QA Suite

During initial automated QA execution (`npm test` against offline fallback mode), the test suite uncovered **4 real async defects** in `data/store.js` left over from the baseline MongoDB Atlas migration (`4f4d03d`):
1. `likeArtwork()` missed `await` on `this.getArtworkById(id)` — likes returned `0` instead of incrementing.
2. `updateCommissionStatus()` missed `await` on `this.getCommissionById(id)` — escrow status updates failed in local fallback mode.
3. `submitDelivery()` missed `await` on `this.getCommissionById(id)` — delivery preview submissions failed in local fallback mode.
4. `addMessage()` missed `await` on `this.getChatById(chatId)` — `POST /api/commissions` crashed with `500 TypeError` when posting the initial `ArtEX Validator` chat message offline.

All 4 defects were resolved and verified with **5/5 passing tests (0 failures)** prior to PR review.

---

## 4. Manual UI & Governance Walkthrough Checklist (Before Defense)

- [ ] **GitHub Branch Protection:** `main` requires Pull Requests and passing `CI / mvp-tests` status check (Solo Defense mode; zero direct pushes to `main` post-`090fe3b`).
- [ ] **Pull Request Traceability:** Initiation PR merged via GitHub PR UI with completed `.github/pull_request_template.md` and green GitHub Actions CI run.
- [x] **Task Board Sync:** Shared public GitHub Projects board ([ArtEX Capstone (CLO1 & CLO3)](https://github.com/users/Utka-Nosik/projects/5)) configured for both teammates with 5 columns (`Charter & Setup`, `To Do (MVP)`, `In Progress`, `Review / QA`, `Done`) and 12 populated cards (9 Backend/Governance + 3 Frontend).
- [ ] **Live Deployment Check:** Open [https://diploma-art.onrender.com](https://diploma-art.onrender.com) and verify:
  - Gallery loads and search/category filters work.
  - Registration/Login creates a real session and syncs user header across pages.
  - Profile displays artworks & commissions; Chats displays `ArtEX Validator` audit messages.
