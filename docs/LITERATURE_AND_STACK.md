# Capstone Project — Assignment 2 (CLO1 & CLO2)

**Review of Literature, Existing Solutions, and Baseline & Technology Stack Justification**

**Project:** ArtEX (Web Platform for Artist-Client Commissions)  
**Student:** Abdikul Bakdaulet, Group SE-2418  
**Defended part:** Backend, database, authentication, escrow commission logic, automated testing, and deployment (solo defense)  
**Note on team structure:** Daniyal Abrayev works on the frontend part in the same repository, but he is in a different Capstone group, so each of us defends our own part separately.  
**Supervisor:** Botagoz Mirzagalikova  
**Competition Track:** Track B (Engineering Governance & Zero-Defect Challenge)  
**Date:** December 22, 2026  

**Project Links:**
- GitHub repository: https://github.com/Utka-Nosik/diploma-
- Live deployment (Render): https://diploma-art.onrender.com
- Task board (GitHub Projects): https://github.com/users/Utka-Nosik/projects/5
- Initiation baseline commit: `090fe3b67c9a35d5a982259ac2148c5467d610c4` (current `main`: `f1a893a`)

---

## 1. Review of Literature and Existing Solutions (CLO1)

### 1.1 Problem Framing, Constraints, and Evaluation Metrics

Most independent illustrators in Kazakhstan and nearby CIS countries still take custom drawing commissions through Instagram, Telegram, or X direct messages and regular bank transfers. That creates a few obvious problems. Clients have to search across separate social media pages to compare portfolios, prices, and open slots. Artists, especially beginners, often run into clients who disappear after seeing a sketch or argue about what was agreed in chat. Because everything happens in private DMs, there is no neutral place that tracks the order status and keeps a clear log of what happened.

ArtEX puts artist portfolios, commission orders, order chats, and a step-by-step escrow flow into one web app. Since I am defending the backend part solo within one semester, the system has to work under a few strict constraints. First, our budget is $0 per month, so the backend runs on Render's free web service (512 MB RAM, ephemeral local disk, and automatic spin-down after 15 minutes of inactivity [12]) together with a free MongoDB Atlas M0 cluster (512 MB storage, up to 500 connections, and 100 operations per second [11]). Second, local artists price their commissions in KZT (for example, 15,000 to 90,000 KZT in our seed data), where USD-only payment processors and large percentage fees take too much out of each order. Third, real card acquiring (Stripe or Kaspi Pay) is deferred to v2 because merchant registration and PCI compliance are outside v1 scope. Fourth, the backend and its test suite have to run reliably offline so CI checks and live defense demos do not break if the cloud database is unreachable.

To compare existing work and measure our own backend objectively, I look at four metrics:
- Access and workflow checks: whether unauthenticated edits (401), cross-user profile edits (403), and invalid commission statuses (400) are rejected every time, and whether the backend automatically writes at least 4 ArtEX Validator status notes into the commission chat over a full order.
- Fees and onboarding barrier: how much the platform charges artists and clients, whether KZT pricing works naturally, and whether new artists can sign up openly without invite codes or crypto wallets.
- Local API response time: keeping normal local CRUD and escrow routes under 50 ms and bcrypt authentication calls under 200 ms, while accounting for Render's free-tier cold start.
- Cost and test reproducibility: $0 monthly hosting cost and 5/5 automated integration tests passing offline without external payment sandboxes.

### 1.2 Summaries of Reviewed Literature and Existing Solutions

**1. Pavlou and Gefen (2004), "Building Effective Online Marketplaces with Institution-Based Trust" [1]**  
In this study from *Information Systems Research* (vol. 15, no. 1, pp. 37-59), Pavlou and Gefen looked at why buyers feel safe ordering from strangers in online C2C marketplaces. Their survey results showed that trust in a whole community of sellers comes mostly from platform-level safeguards like feedback systems, escrow services, and clear rules enforced by the intermediary, rather than just knowing a specific seller personally. When buyers believe those institutional protections work, they see less risk and are more willing to buy. For ArtEX, this backs up our decision to make escrow stages and validator messages visible right inside the order flow. However, the paper studies standard eBay-style auctions at a behavioral level and does not give an API design, state model, or chat-linked audit log for custom artwork.

**2. Hu, Lin, Whinston, and Zhang (2004), "Hope or Hype: On the Viability of Escrow Services as Trusted Third Parties" [2]**  
Published in *Information Systems Research* (vol. 15, no. 3, pp. 236-249), this paper used economic modeling and auction data to check when online escrow services actually get used. The authors found that standalone escrow only makes sense when the item price is high enough to justify the escrow fee and when buyer inspection is straightforward. On smaller or medium-sized deals, high percentage fees or extra steps push people straight back to risky direct payments. That finding is directly relevant to 15,000-65,000 KZT art commissions. The limitation of the paper is that it focuses on separate third-party escrow websites instead of an embedded workflow built directly into the marketplace and its chat room.

**3. Afrianto et al. (2021), "Prototype Blockchain Based Smart Contract for Freelance Marketplace System" [3]**  
In this IEEE ICIC 2021 conference paper, the authors built a decentralized freelance marketplace prototype using Ethereum smart contracts for escrow and IPFS for storing deliverable files. Client funds are locked in a Solidity contract and released automatically when contract conditions are met, removing the need for a central platform company. While that approach gives a tamper-proof history, it does not fit ArtEX well. Everyday digital artists and KZT clients do not want to set up crypto wallets or pay fluctuating gas fees. On top of that, custom drawings involve subjective feedback on pose, colors, and style, which an automated smart contract cannot judge on its own if a dispute happens.

**4. VGen (Commercial Artist Commission Platform) [4]**  
VGen is a web platform made specifically for illustrators, character designers, and VTuber artists. It combines artist storefronts, structured commission forms, milestone updates, chargeback protection, and Stripe or PayPal payouts. Artists pay a flat 5% platform service fee on completed orders (plus Stripe/PayPal processing and international payout fees), while clients pay no separate VGen service fee [4]. VGen is the closest real-world reference to what artists want, but it still misses our project needs: artist registration is invite-only through Artist Codes, payouts rely on Stripe/PayPal country availability instead of local KZT methods, and the software is closed-source commercial SaaS.

**5. Fiverr (Generalist Freelance Marketplace with Escrow) [5]**  
Fiverr is a major freelance marketplace that holds client payments in escrow upfront, ties each order to its own delivery room and chat, and offers dispute support. The downside is cost and layout. Fiverr takes a flat 20% commission from sellers on every order and tip, charges buyers an extra 5.5% service fee (plus a flat small-order fee on cheaper orders), and holds cleared seller earnings for 14 days on standard accounts [5]. Its gig search is built for general freelancing rather than visual art portfolios, and losing roughly 25.5% across both sides is too steep for student and indie illustration orders.

### 1.3 Synthesis and Gap Analysis

Looking at these five sources together, along with portfolio sites like DeviantArt (which charges a 20% platform fee on non-Core accounts and requires a paid Core subscription to drop commission fees to 0% [6]), three clear patterns show up. First, platforms face a constant trade-off between safety and cost: Pavlou and Gefen [1] show that escrow builds trust, yet commercial services charge heavy cuts (20% + 5.5% on Fiverr [5], 20% non-Core on DeviantArt [6]) or limit who can join and how they get paid (VGen's invite codes and Stripe/PayPal rails [4]). As Hu et al. showed [2], too much fee or signup friction pushes mid-ticket buyers back to unprotected direct messages. Second, blockchain escrow [3] removes central fees at the cost of wallet setup, gas fees, and poor handling of subjective art revisions. Third, visual portfolio sites usually lack an embedded escrow state machine tied to order chats, while generalist escrow platforms hide art portfolios inside generic service listings.

The gap ArtEX targets is combining open artist signup, visual portfolio browsing, KZT pricing, an 8-state commission lifecycle (`requested`, `accepted`, `payment_held`, `in_progress`, `delivered`, `completed`, `disputed`, `cancelled`) in `routes/commissions.js`, and an automatic `ArtEX Validator` that logs status updates directly inside the order chat (`chat_<id>`). By simulating the escrow hold state inside the API in v1 instead of connecting a paid gateway early, the platform stays free to host, works offline in automated tests, and keeps a clean place to plug in Kaspi Pay or Stripe in v2.

---

## 2. Comparison Matrix (CLO1)

| Source / Solution | Approach / Architecture | Key Strengths | Limitations / Failure Modes | Performance / Cost | Fit to Our Constraints |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1. Pavlou & Gefen (2004) [1] | Empirical IS study modeling institution-based trust (escrow, feedback, rules) in C2C marketplaces. | Shows with survey data that platform escrow and visible safeguards lower perceived risk and increase buying intent. | Conceptual model only; no REST API structure, order state machine, or chat audit design for custom art. | Peer-reviewed ISR paper; $0 cost; behavioral evidence rather than running software. | Strong conceptual fit: supports putting visible escrow states and a neutral validator into ArtEX. |
| 2. Hu, Lin, Whinston & Zhang (2004) [2] | Economic game model and empirical study of online escrow services as external trusted third parties. | Explains when escrow succeeds or fails: high fees or awkward inspection steps drive mid-ticket users back to direct transfers. | Studies external third-party escrow websites separate from the marketplace; does not cover embedded order chats. | Peer-reviewed ISR paper; $0 cost; warns against high fee-to-price ratios on smaller deals. | Strong economic fit: justifies keeping ArtEX v1 fee-free, KZT-friendly, and built into one app. |
| 3. Afrianto et al. (2021) [3] | Ethereum Solidity smart-contract escrow with IPFS file storage for freelance deliverables. | Locks and releases funds programmatically without a central operator; tamper-resistant on-chain log and IPFS hashes. | Needs crypto wallets and gas fees; smart contracts cannot evaluate subjective art revisions during disputes without a human mediator. | Blockchain confirmation delay + variable gas fees; open academic prototype, high user setup friction. | Poor practical fit: wallets, gas fees, and no KZT flow do not work for regular local artists. |
| 4. VGen [4] | Proprietary cloud SaaS platform built for art commissions with service menus, milestones, and Stripe/PayPal payouts. | Made for illustrators; structured briefs, work-in-progress updates, chargeback protection, and 0% client platform fee. | Invite-only artist signup (Artist Codes); closed source; payouts depend on Stripe/PayPal country support. | 5% artist fee + payment processor fees (~2.9% + $0.30 US; 1.5-2.5% int'l payout); proprietary SaaS. | Moderate UX reference, low local/academic fit: closed source, invite-gated, and tied to Stripe/PayPal. |
| 5. Fiverr [5] | Centralized generalist freelance marketplace with upfront escrow, order rooms, and 14-day clearance. | Proven escrow flow, built-in order chat, large user base, and formal dispute handling. | High fees on both sides; generic gig layout buries art portfolios; 14-day payout hold delays artist income. | 20% seller fee + 5.5% buyer fee (+ small-order fee); 14-day clearance; proprietary SaaS. | Low fit: ~25.5%+ combined fees and generic gig search do not fit indie KZT art commissions. |

---

## 3. Baseline and Technology Stack Justification (CLO2)

### 3.1 Baseline Benchmark

For a clear starting benchmark, I used ArtEX's own earlier v0 prototype structure: a minimal Express CRUD API reading and writing local `data/db.json` with open routes, mocked login, an unvalidated free-text commission status field, and no automated tests (before real bcrypt/JWT auth and our Track B QA suite were added around baseline commit `090fe3b`). This baseline is the simplest working web step up from social-media DMs. Because plain local JSON CRUD already responds in under 15 ms, it sets a clear minimum threshold: adding authentication, ownership checks, Mongoose cloud storage, and validator chat logs has to improve security and auditability while keeping local non-auth endpoints under 50 ms and passing all offline tests.

Table 2 compares the baseline against our measured `npm test` run (`tests/mvp.test.js`, executed locally on December 22, 2026):

| Metric | Minimal CRUD Baseline (v0) | ArtEX MVP Target | Measured Result (`npm test`, Dec 22, 2026) |
| :--- | :--- | :--- | :--- |
| Profile ownership (`PUT /api/users/:id`) | 0% enforced; any request can edit any user profile. | 100% enforced: 401 unauth, 403 other user, 200 owner. | Passed: 401 (0 ms), 403 (1 ms), 200 (2 ms). |
| Password & token auth (`/api/auth/*`) | Mocked login; no password hashing or JWT. | OWASP bcrypt >= 10 rounds [9] + RFC 7519 JWT [10], < 200 ms. | Passed: register 201 (143 ms), duplicate 409 (0 ms), bad password 401 (85 ms), login 200 (82 ms), `/me` 200 (2 ms); hash never returned. |
| Escrow status & validator logs | Any string accepted; 0 automated chat audit notes. | Reject invalid status (400); >= 4 ArtEX Validator messages in `chat_<id>`. | Passed: invalid status 400 (1 ms); full 6-step escrow flow + delivery + chat finished in 49.8 ms with >= 4 validator logs. |
| Local latency & offline CI tests | < 15 ms local reads/writes; `npm test` exited with error. | < 50 ms local non-auth API; 5/5 tests pass offline. | Passed: 1-10 ms across health, users, artworks, commissions, and chats; 5/5 pass in 579.5 ms (1.99 s total), `db.json` restored. |

Local `npm test` output confirming the measurements above:

```text
> diploma@1.0.0 test
> node --test tests/mvp.test.js

[15:20:34] GET   /api/health                            -> 200 (7ms)
[15:20:34] POST  /api/auth/register                     -> 201 (143ms)  [bcrypt cost=10]
[15:20:34] POST  /api/auth/login                        -> 200 (82ms)   [bcrypt + JWT]
[15:20:34] PUT   /api/users/u_mikudasu                  -> 403 (1ms)    [ownership check]
[15:20:34] PATCH /api/commissions/comm_179793.../status -> 400 (1ms)    [invalid status]
[15:20:34] PATCH /api/commissions/comm_179793.../status -> 200 (2-4ms)  [escrow + Validator]
tests 5 | pass 5 | fail 0 | suite 579.5ms | total 1995.0ms
```

### 3.2 Technology Stack Justification

| Component / Layer | Chosen Solution | Alternative(s) Considered | Justification & Cited Evidence |
| :--- | :--- | :--- | :--- |
| Baseline Benchmark | Minimal Express CRUD + `data/db.json` (unvalidated status, no auth) | Full Stripe Connect Escrow or Ethereum Smart Contract in v1 | Gives a repeatable, $0 floor for access checks (401/403), status checks (400), and local latency (1-10 ms). Skipping live acquiring avoids merchant/PCI delays, and rejecting smart contracts avoids gas fees and wallet barriers [2], [3]. |
| Core Language / Runtime | Node.js 20 LTS (CI) / 20+ (CommonJS JS) | Python 3.12 (FastAPI / Django) or Go | Keeps both backend and Daniyal's frontend (`frontend/js/api.js`) in JavaScript, which avoids switching languages across the shared repo. Node.js 20 includes a stable built-in `node:test` runner and native `fetch` [7], cutting out extra test dependencies. |
| Backend Web Framework | Express 5 (`express@^5.3.0`) | NestJS or Django REST Framework | Simple router/middleware structure fits 5 route files maintained by one student without NestJS TypeScript/DI overhead or a two-language backend/frontend split. Express 5 automatically passes rejected async route promises to error middleware [8]. |
| Authentication & Security | `bcryptjs` (10 rounds) + Bearer JWT (`jsonwebtoken`, HS256, 7d) | Express Sessions + Redis or Auth0 SaaS | Stateless RFC 7519 JWTs [10] do not require a separate Redis server on Render's free tier and survive restarts cleanly. Pure-JS `bcryptjs` avoids native C++ `node-gyp` build issues across Windows and Linux CI while meeting OWASP's >= 10 bcrypt work factor [9] at 82-143 ms. |
| Data Storage & Persistence | Hybrid MongoDB Atlas M0 (Mongoose 9) + Local `data/db.json` (`data/store.js`) | Managed PostgreSQL (RDS / Supabase) or SQLite-only | Document schemas fit nested `Commission.escrowValidator`, `timeline[]`, and `Chat.messages[]` without extra join tables. Atlas M0 gives 512 MB cloud storage and 500 connections at $0/month [11], solving Render's ephemeral disk wipe [12], while `db.json` keeps CI and local demos working offline. |
| Testing, CI & Deployment | Built-in `node --test` + GitHub Actions CI + Render Free Web Service | Jest + Supertest + Docker / Kubernetes (AWS EKS) | `node --test` runs all 5 integration tests in 1.99 s with zero extra `devDependencies` [7]. GitHub Actions is free for public repos, and Render auto-deploys from `main` with TLS and 512 MB RAM at $0/month [12], avoiding Kubernetes cost and setup complexity. |

### 3.3 Known Limitations and Next-Sprint Fixes

There are two practical limits in v1 that are worth stating plainly. First, Render's free web service spins down after 15 minutes with no traffic and takes about 50-60 seconds to wake up on the next request [12]. Before a live demo I hit `/api/health` to warm it up, and if internet access drops, the same server runs locally on `data/db.json`. Second, `PATCH /api/commissions/:id/status` currently checks against the 8-state whitelist (returning 400 on unknown values) and `PUT /api/users/:id` enforces JWT ownership (401/403). Before connecting real payments in v2, the next backend sprint will enforce strict step-by-step state transitions (so an order cannot jump from `requested` straight to `completed`) and put `authenticateToken` participant checks on all commission and artwork write routes.

---

## 4. References

[1] P. A. Pavlou and D. Gefen, "Building Effective Online Marketplaces with Institution-Based Trust," *Information Systems Research*, vol. 15, no. 1, pp. 37-59, Mar. 2004, doi: 10.1287/isre.1040.0015.

[2] X. Hu, Z. Lin, A. B. Whinston, and H. Zhang, "Hope or Hype: On the Viability of Escrow Services as Trusted Third Parties in Online Auction Environments," *Information Systems Research*, vol. 15, no. 3, pp. 236-249, Sep. 2004, doi: 10.1287/isre.1040.0027.

[3] I. Afrianto, C. R. Moa, S. Atin, I. Rosyidin, and Suryani, "Prototype Blockchain Based Smart Contract for Freelance Marketplace System," in *Proc. 6th Int. Conf. on Informatics and Computing (ICIC)*, Jakarta, Indonesia, Nov. 2021, pp. 1-6, doi: 10.1109/ICIC54025.2021.9633001.

[4] VGen, "Fees, Payouts, and Artist Verification," *VGen Help Center*. [Online]. Available: https://help.vgen.co (accessed Dec. 2026).

[5] Fiverr International Ltd., "Payment Terms and Service Fees (20% Seller Fee, 5.5% Buyer Service Fee, 14-Day Clearance)," *Fiverr Help & Legal Portal*. [Online]. Available: https://www.fiverr.com/legal-portal/legal-terms/payment-terms (accessed Dec. 2026).

[6] DeviantArt, Inc., "Platform Fees for Commissions and Monetization (Core vs. Non-Core Tiers)," *DeviantArt Support Center*. [Online]. Available: https://www.deviantartsupport.com (accessed Dec. 2026).

[7] OpenJS Foundation, "Node.js 20.0.0 Release Announcement — Stable Test Runner (`node:test`)," Apr. 2023. [Online]. Available: https://nodejs.org/en/blog/release/v20.0.0 (accessed Dec. 2026).

[8] Express.js Technical Committee, "Introducing Express v5 & Express 5 Migration Guide," OpenJS Foundation, Oct. 2024. [Online]. Available: https://expressjs.com/en/guide/migrating-5.html (accessed Dec. 2026).

[9] OWASP Foundation, "Password Storage Cheat Sheet," *OWASP Cheat Sheet Series*. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (accessed Dec. 2026).

[10] M. B. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)," IETF, RFC 7519, May 2015, doi: 10.17487/RFC7519.

[11] MongoDB, Inc., "Atlas Free (M0) Cluster Limits," *MongoDB Atlas Documentation*. [Online]. Available: https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/ (accessed Dec. 2026).

[12] Render Services, Inc., "Deploying for Free — Free Web Service Limits and Spin-Down Behavior," *Render Documentation*. [Online]. Available: https://render.com/docs/free (accessed Dec. 2026).

---

## Appendix: Control Questions (Self-Check & Oral Defense Prep)

**Q1. Source Selection (CLO1): Why did you select these specific 3-5 sources or solutions rather than other well-known alternatives in the same domain?**  
Instead of listing five similar freelance sites, I picked three different types of sources. Pavlou & Gefen [1] and Hu et al. [2] give peer-reviewed evidence on when online escrow builds trust and when fees stop people from using it. Afrianto et al. [3] covers the blockchain smart-contract alternative that people often suggest for freelance escrow. VGen [4] and Fiverr [5] represent the two real platforms artists actually run into: a dedicated invite-only art commission site (5% fee) and a large general freelance marketplace (20% seller + 5.5% buyer fee). Sites like Upwork or Behance repeat those same trade-offs.

**Q2. Gap Identification (CLO1): Which limitation across your reviewed solutions most directly motivates your proposed approach, and what metric will prove you overcame it?**  
The main problem is that existing tools split visual portfolio discovery from low-friction, auditable escrow: commercial platforms charge 20%-25.5%+ or limit signup and payouts [4], [5], [6], while smart-contract prototypes add wallet and gas friction [3]. ArtEX puts open signup, KZT pricing, an 8-state escrow validator, and order-linked chats into one app with $0 fee in v1. In `tests/mvp.test.js`, this is verified by 100% rejection of invalid commission statuses (400), 100% ownership enforcement on profile edits (401/403), at least 4 automatic ArtEX Validator logs per completed order, and local non-auth response times under 50 ms (1-10 ms measured).

**Q3. Matrix Weighting (CLO1): Which single criterion in your comparison matrix carries the highest priority for your project, and why?**  
Fit to our project constraints has the highest priority, especially local KZT usability with open signup, embedded escrow logs, and $0 hosting. Even a strong technical prototype like Ethereum smart contracts [3] or a huge platform like Fiverr [5] fails our target users if local student artists need crypto wallets, invite codes, or have to give up 20% of a 35,000 KZT order.

**Q4. Baseline Validity (CLO2): How does your chosen baseline prove that a more complex solution is actually necessary—what happens if your proposed method fails to outperform the baseline?**  
The minimal CRUD baseline (`data/db.json` with open routes and free-text status) already replies in under 15 ms, so plain API speed is not why we added more layers. Where it fails is security (0% ownership enforcement) and auditability (0 validator messages). If our JWT/bcrypt middleware, hybrid Mongoose store, or escrow logic failed tests or slowed local non-auth routes past 50 ms, the extra complexity would not be worth keeping. Testing against the baseline actually caught 4 missing-`await` bugs in `data/store.js` offline mode (fixed in commit `a8d8b0e`).

**Q5. Stack Risk & Fallback (CLO2): Which component in your technology stack introduces the highest technical risk or vendor lock-in, and what fallback alternative will you use if it fails?**  
The free-tier cloud pair of MongoDB Atlas M0 [11] and Render Free Web Service [12] carries the highest operational risk (Atlas M0 pauses after 30 idle days and caps at 100 ops/sec; Render spins down after 15 minutes with a ~1-minute cold start and wipes local disk on restart). For storage, `config/db.js` and `data/store.js` already fall back automatically to local `data/db.json` if `MONGODB_URI` is missing or unreachable. For hosting, `server.js` uses plain Node.js and Express with no Render-only SDKs, so moving to Railway, Fly.io, or a university Linux VM only takes setting `PORT`, `JWT_SECRET`, and `MONGODB_URI`.

**Q6. Constraint Trade-Offs (CLO2): How did your hardware, budget, timeline, or privacy/compliance constraints rule out at least one popular technology that looks superior on paper?**  
Three common technologies were ruled out directly by our constraints. Kubernetes (AWS EKS/GKE) scales well on paper, but its cost and setup work make no sense for a $0 solo Capstone app. Real payment acquiring (Stripe Connect or Kaspi Pay) was pushed to v2 because merchant compliance, KZT payout setup, and webhook debugging could easily break our deadline. Pure-JS `bcryptjs` (10 rounds) was picked over native C++ Argon2 or `bcrypt` bindings to avoid `node-gyp` build errors between Windows and Linux CI while still meeting OWASP's >= 10 bcrypt cost recommendation [9].

**Q7. Evidence Traceability (CLO1, CLO2): Which specific claim in your stack or baseline justification relies on empirical benchmark data or official documentation rather than assumption, and where is it cited?**  
All main technical claims tie back to official docs or our own test measurements: Render's 512 MB RAM, 750 hours/month, 15-minute spin-down, and ephemeral disk limits come from Render's documentation [12]; Atlas M0's 512 MB storage, 500 connections, and 100 ops/sec limits come from MongoDB Atlas docs [11]; Express 5's built-in async promise error handling and Node.js 20's stable `node:test` runner come from official release notes [7], [8]; bcrypt cost 10 and JWT format follow OWASP [9] and RFC 7519 [10]; and the latency and pass numbers (82-143 ms auth, 1-10 ms CRUD/escrow, 5/5 pass in 579.5 ms) come directly from running `npm test` on `tests/mvp.test.js`.
