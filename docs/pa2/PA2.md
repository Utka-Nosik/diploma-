ArtEX: Safe Artist–Client Commission Exchange. Individual part: web
frontend. Capstone Project (CP 2026), 6B06102 Software Engineering.

| **Item**            | **Value**                                                                                          |
|---------------------|----------------------------------------------------------------------------------------------------|
| Student             | Abrayev Daniyal (GitHub: helpicantchoose, commit author “PrimaryKey”)                              |
| Group / instructor  | \[fill in your group\] / \[fill in your instructor\]                                               |
| Own responsibility  | Frontend UI/UX, client integration, frontend verification                                          |
| Shared project with | Abdikul Bakdaulet (SE-2418, backend and governance), who belongs to a different instructor’s group |
| Repository and tag  | https://github.com/Utka-Nosik/diploma- (tag pa2)                                                   |
| Supervisor feedback | None recorded (optional item)                                                                      |

# 1. Scope and own contribution

Artists and clients arrange commissions through social networks and
informal transfers, with no visible deal status. ArtEX combines a
portfolio gallery, commission orders, deal chat and a simulated escrow
workflow. Real payments are out of scope. This submission covers the
browser client. The backend and shared documents are referenced, not
retold: README.md, docs/CHARTER.md, docs/MVP.md, routes/.

| **Commits**                 | **Own work recorded in Git**                                              | **Note**                                               |
|-----------------------------|---------------------------------------------------------------------------|--------------------------------------------------------|
| 6ab5138, f233fd8            | Frontend skeleton, styles, login and profile pages, static serving        | Pages were later redesigned by teammate (b32f610)      |
| 0e90ad3                     | Login page and its stylesheet, related data and server routes             | Authentication logic added later by teammate (63c4899) |
| c64517c, 457cdb4, 5376299   | README and team table                                                     | README later rewritten                                 |
| 179752b, aed27e1            | UI screenshots                                                            | Used in section 6                                      |
| 1381318 (27 December 2026)  | Redesign: theme, side rail and top bar (shell.js), login carousel, images | Also added local test data to data/db.json             |
| PA2 proof of concept (poc/) | Deal action rules and 7 tests (section 5)                                 | Prepared with AI; not yet used by the pages            |

Pull requests and reviews: none by me are recorded in the Git history up
to 1381318. The PA2 files add documents and poc/ only; application code
is unchanged.

# 2. Requirements specification (frontend)

Priority uses MoSCoW. Status was checked by reading the code at main
1381318: Done, Partial or Planned. Acceptance tests (AT) 01–07 are
automated and check the FR-07 rules; AT-08 and above are manual or
planned.

| **ID** | **Functional requirement**                                          | **Priority** | **Status** | **Acceptance criterion**                                                                    | **Test**     |
|--------|---------------------------------------------------------------------|--------------|------------|---------------------------------------------------------------------------------------------|--------------|
| FR-01  | A visitor can register and log in.                                  | Must         | Done       | Valid data opens the gallery signed in; an error message is shown otherwise.                | AT-08        |
| FR-02  | The gallery lists artworks and filters by category and search text. | Must         | Done       | Only matching cards are shown; an empty result shows a message.                             | AT-09        |
| FR-03  | The directory lists users and filters by role and text.             | Must         | Done       | Selecting a role shows only that role.                                                      | AT-10        |
| FR-04  | A profile page shows the artist’s details, portfolio and prices.    | Must         | Done       | /pages/profile.html?id=X shows user X.                                                      | AT-11        |
| FR-05  | “Order” on a card or profile preselects that artist.                | Must         | Planned    | The order form shows the artist from artistId; the list comes from the API.                 | AT-12        |
| FR-06  | A user can create a commission with title, price and deadline.      | Must         | Partial    | The new deal appears in the list as requested.                                              | AT-13        |
| FR-07  | Deal actions depend on status and role, including “accept”.         | Must         | PoC only   | Only transitions in Figure 5 are offered; today five buttons are always shown.              | AT-01–07, 14 |
| FR-08  | Delivery is submitted with a preview URL.                           | Should       | Planned    | The client calls POST /deliver and the preview is shown.                                    | AT-15        |
| FR-09  | Participants can read and send deal messages.                       | Must         | Done       | A sent message appears in the thread after sending.                                         | AT-16        |
| FR-11  | Log in and log out are reachable at every screen width.             | Must         | Partial    | At 360 px each page offers the control; today it is hidden on gallery, directory and deals. | AT-22        |
| FR-10  | “My profile” and lists use the signed-in user, not demo data.       | Should       | Planned    | No hard-coded u_mikudasu links; guests are asked to log in.                                 | AT-17        |

| **ID** | **Non-functional requirement (testable)**                                                           | **Priority** | **Status**          | **Test** |
|--------|-----------------------------------------------------------------------------------------------------|--------------|---------------------|----------|
| NFR-01 | User-supplied text is never executed as markup: 0 payload executions on gallery, profile and chats. | Must         | Planned             | AT-23    |
| NFR-02 | Image URLs from data accept only http(s) or same-site paths.                                        | Must         | Planned             | AT-24    |
| NFR-03 | At 360 px width, no page scrolls horizontally.                                                      | Should       | Partial             | AT-18    |
| NFR-04 | Gallery cards appear within 2 s on localhost with 100 artworks.                                     | Should       | Not measured        | AT-19    |
| NFR-05 | Every API failure shows a visible message within 1 s of the response.                               | Should       | Partial             | AT-20    |
| NFR-06 | Email addresses are not shown publicly without consent.                                             | Must         | Planned (needs API) | AT-21    |

**Prioritised product backlog (order of work):**

| **Rank** | **Item**                                         | **Requirement**   | **Effort, h** | **Sprint** |
|----------|--------------------------------------------------|-------------------|---------------|------------|
| 1        | Encode user content in pages                     | NFR-01, 02        | 4             | S1         |
| 2        | Connect deal action rules to the page            | FR-07             | 8             | S1         |
| 3        | Preselect artist, load artist list               | FR-05, 06         | 5             | S1         |
| 4        | Use signed-in user everywhere                    | FR-10             | 6             | S2         |
| 5        | Delivery form with preview                       | FR-08             | 6             | S2         |
| 6        | Visible error states                             | NFR-05            | 4             | S2         |
| 7        | Mobile layout, mobile login/logout, speed checks | FR-11, NFR-03, 04 | 6             | S3         |
| 8        | Hide email (with backend owner)                  | NFR-06            | 2             | S3         |

# 3. Standards check

| **Guidance / requirement**                                       | **How it is applied**                                                                                                                | **Applicability**                                                                                                              |
|------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------|
| ISO/IEC/IEEE 29148 \[1\]: requirements                           | Unique IDs, one behaviour per requirement, acceptance criteria and test links (section 2).                                           | Selected practices only; no full conformance is claimed.                                                                       |
| ISO/IEC/IEEE 42010 \[2\]: architecture description               | Stakeholders and concerns mapped to views (Figures 1–5); decisions recorded with rationale.                                          | Lightweight tailoring for a student project.                                                                                   |
| Law of RK No. 94-V on personal data \[3\], amended in 2026 \[4\] | ArtEX handles usernames, emails and messages. Needed: consent, data minimisation (NFR-06), deletion, and review of storage location. | Applicable. To confirm with the supervisor, including whether hosting on Atlas and Render meets the storage rules (risk R-05). |
| OWASP XSS prevention \[5\]                                       | Context-based output encoding and URL scheme check.                                                                                  | Planned (NFR-01, 02); not yet applied.                                                                                         |
| PCI DSS                                                          | No card data is processed.                                                                                                           | Not applicable in this version.                                                                                                |

| **Stakeholder**             | **Concern**                                 | **View**          |
|-----------------------------|---------------------------------------------|-------------------|
| Artist, client              | What can I do, and what is the deal status? | Use case, state   |
| Developer                   | Where do data and session logic live?       | Component         |
| Assessor, security reviewer | Can user input run as code?                 | Sequence, context |

# 4. Architecture and diagrams

A static multi-page client (HTML, CSS, JavaScript), with a shared
navigation shell (shell.js), is served by the Express application and
calls its REST API. Editable Mermaid sources are in docs/pa2/diagrams/.

<img src="media/af1e4dbbb70b22162ae07b319c1a1928d893f5d1.png"
style="width:5.41667in;height:1.21875in" />

*Figure 1. System context. Purpose: show boundaries. Elements: users,
client, API, database, external images. Alternative: a separately hosted
client, rejected to keep one deployment. Implementation: server.js,
frontend/js/api.js.*

<img src="media/a0535b82a1e86d12fa6f8ffe9ef72f5658c7192a.png"
style="width:2.08333in;height:4.09375in" />

*Figure 2. Use cases (flowchart notation). Purpose: link actors to
FR-01–09. Elements: visitor, client, artist. Alternative: one diagram
per role, not needed at this size. Implementation: frontend/pages/.*

<img src="media/4561e9653f21a7ab94957c6e906c580582cc8595.png"
style="width:5.41667in;height:2.55208in" />

*Figure 3. Client components (draft). Purpose: separate rendering,
session, transport and deal rules. Elements: pages, shell.js, auth.js,
api.js, escrow-actions.js. Alternative: rules written inside each page,
which is hard to test. Implementation: frontend/js/ and poc/; the rules
are not yet connected.*

<img src="media/9a951bb91ef82048586e07cb0110dc368564d350.png"
style="width:4.375in;height:2.6875in" />

*Figure 4. Planned deal status change. Purpose: show the riskiest
interaction, where page and API must agree on the next step.
Alternative: the API returns the allowed actions, safer but needs
backend work. Implementation: poc/escrow-actions.js, then chats.html.*

<img src="media/84bf5ccfee8be1134a8c25e996541c12bddf98d9.png"
style="width:5.41667in;height:0.70833in" />

*Figure 5. Target commission states. Purpose: define the actions allowed
per role (FR-07). Alternative: free status changes, which is current
behaviour: the API accepts any listed status from any caller.
Implementation: planned in chats.html; enforcement belongs in
routes/commissions.js. “cancelled” transitions are still to be agreed.*

# 5. Architecture decisions and proof of concept

## ADR-01. Define deal actions in one rules module

| **Context**  | **chats.html shows five status buttons for every deal and user, has no “accept” button, and the API accepts any listed status (FR-07, risk R-03).** |
|--------------|-----------------------------------------------------------------------------------------------------------------------------------------------------|
| Decision     | One table maps status and role to allowed actions; pages build their buttons from allowedActions().                                                 |
| Alternatives | Conditions inside chats.html: quick but hard to test. Rules returned by the API: strongest, but depends on backend work in another group.           |
| Trade-off    | Testable and needs no dependency, but it only guides the interface; the server must still enforce the rules.                                        |
| Status       | Implemented as a proof of concept in poc/; not yet connected to the page.                                                                           |

## ADR-02. Keep a static multi-page client without a framework

| **Context**  | **Two developers, a working client, limited remaining weeks.**                                                                                           |
|--------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| Decision     | Keep HTML, CSS and vanilla JavaScript; move repeated logic into js/ modules.                                                                             |
| Alternatives | React or Vue: automatic escaping and reusable components, but a rewrite and a build step. Server-side templates: couples UI to backend work.             |
| Trade-off    | Fast delivery and simple deployment at the cost of manual encoding. Navigation is now built once by shell.js, which replaces the old header at run time. |
| Status       | Accepted; revisit if page scripts keep growing.                                                                                                          |

## Proof of concept: deal action rules

Risk tested: the interface and the API disagree on the next step, so
users see invalid actions and deals skip stages. The proof of concept
implements the rules of Figure 5 in poc/escrow-actions.js, with tests in
poc/escrow-actions.test.js.

| **Checked**                                                           | **Result**                                  |
|-----------------------------------------------------------------------|---------------------------------------------|
| Allowed actions for each status and role (AT-01–05)                   | Passed                                      |
| Buttons shown today that the rules do not allow (AT-06)               | 45 of 50 (5 statuses × 2 roles × 5 buttons) |
| Current API accepts the full path from requested to completed (AT-07) | Passed                                      |

Run: npm install, then node --test poc/escrow-actions.test.js. Result on
27 December 2026: 7 tests, 7 passed.

Limits: the pages do not use the rules yet, and the API does not enforce
them.

Known security issue, still open: on 27 December 2026, harmless marker
scripts saved as an artwork title, a deal title and a message ran on the
gallery, profile and deals pages (stored cross-site scripting). The
login token is in localStorage, so a real attack could read it. Fixing
it is backlog rank 1. Server issues for the backend owner:
unauthenticated write routes, no status transition rules, a
client-chosen senderId and a fallback JWT secret.

# 6. UX prototype: key scenarios

The running application is the prototype. Screenshots show main at
1381318 with seed data, captured on 27 December 2026. External images
are replaced by grey placeholders and web fonts by fallbacks.

<img src="media/5191a9c69df4c762710646fcf9e466d032e3a581.png"
style="width:3.33333in;height:1.85417in" />
<img src="media/223d3be158d69ebd5a87c54c8b607963f0661d87.png"
style="width:3.33333in;height:1.85417in" />

*Figure 6. Discover: gallery (left) and directory (right).*

<img src="media/35149653b49386a25cda64234180497d39691ad1.png"
style="width:3.33333in;height:1.85417in" />
<img src="media/5058fc65dcb6e99706ebbf9061201d9857625739.png"
style="width:3.33333in;height:1.85417in" />

*Figure 7. Sign in (left); manage a deal and chat (right).*

<img src="media/d5397771f02a25a814563963ed01e2dc90b75009.png"
style="width:1.51042in;height:3.10417in" />
<img src="media/79211cc85a3b2c6860789b1ecb08a858729a76d7.png"
style="width:1.51042in;height:3.10417in" />
<img src="media/fc982c8506033c549aab56cb4d4ca3155d464cac.png"
style="width:1.51042in;height:3.10417in" />

*Figure 8. Phone width (360 px): gallery, deals and profile.*

**Planned deal action bar (FR-07):**

| **Status**   | **Artist sees**                   | **Client sees**         |
|--------------|-----------------------------------|-------------------------|
| requested    | \[Accept\]                        | “Waiting for artist”    |
| accepted     | “Waiting for deposit”             | \[Lock funds\]          |
| payment_held | \[Start work\]                    | “Waiting for artist”    |
| in_progress  | \[Submit delivery: URL, comment\] | “Work in progress”      |
| delivered    | “Waiting for review”              | \[Approve\] \[Dispute\] |

# 7. Verification and evaluation plan

Aim: users can find an artist and follow a deal safely. Baseline: the
client at 1381318. Conditions: local file store, seeded data, desktop
Chromium at 1366 px and 360 px. Unmeasured baselines will be recorded in
Sprint 1, before the related changes.

| **Metric**                                   | **Measurement**                                      | **Baseline**                       | **Target**        |
|----------------------------------------------|------------------------------------------------------|------------------------------------|-------------------|
| Pages executing injected payloads            | Marker test, 3 pages                                 | 3 of 3                             | 0 of 3 (after S1) |
| Offered deal actions that are invalid        | Compare buttons with Figure 5 for 5 states × 2 roles | 45 of 50                           | 0                 |
| Task success: find an artist, order, approve | 5 participants, no help                              | Measure in S1                      | ≥ 4 of 5          |
| Pages with horizontal scroll at 360 px       | 5 pages                                              | 2 of 5 (profile 15 px, deals 2 px) | 0                 |
| Gallery load, 100 artworks                   | Median of 5 runs                                     | Measure in S1                      | ≤ 2 s             |
| Automated test pass rate                     | npm test and PoC tests                               | 5 of 5; 7 of 7                     | 100%              |

Cases AT-08–24 follow the acceptance criteria in section 2; results will
be recorded with date and commit. Participant data will be anonymised.

# 8. Project plan

Assumptions to adjust: PA2 is due in week 4, the plan covers weeks 5–10,
and I have about 8 hours a week. Owner of every task: A. Daniyal;
backend changes are dependencies on A. Bakdaulet.

| **Sprint** | **Weeks** | **Tasks and effort**                                                                    | **Hours** | **Milestone / dependency**                                   |
|------------|-----------|-----------------------------------------------------------------------------------------|-----------|--------------------------------------------------------------|
| S1         | 5–6       | Encode user content (4), baselines (3), connect deal rules (8), artist preselection (5) | 20        | M1: safe, state-aware deals. Agree transitions with backend. |
| S2         | 7–8       | Signed-in user (6), delivery form (6), error states (4)                                 | 16        | M2: full deal flow. Needs authorised write routes.           |
| S3         | 9         | Mobile and speed checks (6), email privacy (2), usability sessions (4)                  | 12        | M3: measured results. Needs API change and 5 participants.   |
| S4         | 10        | Fixes (6), report and demo (6)                                                          | 12        | M4: final release.                                           |

Total: 60 hours against 48 available in 6 weeks. The 12-hour gap is
handled by dropping or moving FR-08 (6 h) and mobile/speed checks (6 h)
if S1 runs late.

# 9. Risk register

P and I are scored 1–5; score = P × I. Cost is expected rework: hours ×
assumed probability × a notional 3,000 ₸ per hour. Probability 1–5 is
taken as 10, 30, 50, 70, 90%. Financial items are estimates, not quotes.

| **ID** | **Risk**                                                                    | **P** | **I** | **Score** | **Cost, ₸**                               | **Owner** | **Response**                                                              |
|--------|-----------------------------------------------------------------------------|-------|-------|-----------|-------------------------------------------|-----------|---------------------------------------------------------------------------|
| R-01   | Stored user text runs as script and exposes login tokens (present today).   | 5     | 5     | 25        | 21,600 (8 h)                              | Daniyal   | Mitigate in S1: encode output; add test and CSP.                          |
| R-02   | Unauthenticated API writes let anyone change deals or post as another user. | 5     | 5     | 25        | 43,200 (16 h)                             | Bakdaulet | Mitigate: authentication and ownership checks; no real users before that. |
| R-03   | UI and API disagree on statuses, so deals get stuck.                        | 4     | 4     | 16        | 16,800 (8 h)                              | Daniyal   | Mitigate: agree Figure 5; PoC rules and tests.                            |
| R-04   | Teammate in another group is unavailable and API changes slip.              | 3     | 3     | 9         | 9,000 (6 h)                               | Daniyal   | Accept and plan: request by week 5; mock responses.                       |
| R-05   | Storing personal data abroad breaches local law \[3\], \[4\].               | 3     | 5     | 15        | 18,000 (12 h) plus hosting                | Both      | Avoid: test data only; confirm with supervisor; plan local hosting.       |
| R-06   | Free hosting sleeps or fails during the demo.                               | 3     | 3     | 9         | 3,000 (2 h); paid tier if needed          | Bakdaulet | Contingency: local run and recorded demo.                                 |
| R-07   | Financial: simulated escrow is mistaken for real money protection.          | 2     | 5     | 10        | 3,600 (4 h); legal exposure not estimated | Both      | Avoid: label as simulation; change “guarantee” wording.                   |
| R-08   | Study load reduces available hours.                                         | 4     | 3     | 12        | 25,200 (12 h)                             | Daniyal   | Mitigate: backlog order; defer Should items.                              |
| R-09   | Login slide or banner images are used without permission.                   | 3     | 3     | 9         | 6,000 (4 h); licence fees not estimated   | Daniyal   | Mitigate: record author and licence of each image; replace if unknown.    |

# 10. Project management evidence

Shared task board: https://github.com/users/Utka-Nosik/projects/5.
Backlog ranks 1–8 (section 2) are my assigned tasks; add them to the
board before submission. Contributions are visible through commit
authors (section 1). Next steps: fix the open security issue, agree the
state rules, measure the remaining baselines.

# 11. AI use statement

Tool: Claude (Anthropic). Purpose and scope: Claude read the assignment
and repository; drafted this whole document, including requirements,
decisions, plan, effort and risk estimates and diagrams; wrote
poc/escrow-actions.js and its tests; reviewed commit 1381318; captured
the screenshots; and ran the tests and browser checks. \[Add any other
AI use of yours, including for the commits in section 1.\] Key prompts
are in docs/ai-log.md.

# References

\[1\] ISO/IEC/IEEE 29148:2018, Systems and software engineering — Life
cycle processes — Requirements engineering.
https://www.iso.org/standard/72089.html

\[2\] ISO/IEC/IEEE 42010:2022, Software, systems and enterprise —
Architecture description. https://www.iso.org/standard/74393.html

\[3\] Republic of Kazakhstan, Law No. 94-V, “On personal data and their
protection,” May 21, 2013. https://adilet.zan.kz/eng/docs/Z1300000094

\[4\] Morgan Lewis, “Republic of Kazakhstan data protection law:
amendments in 2026,” Jul. 2026.
https://www.morganlewis.com/ja/pubs/2026/07/republic-of-kazakhstan-data-protection-law-amendments-in-2026

\[5\] OWASP, “Cross site scripting prevention cheat sheet.”
https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
