## Summary
<!-- Briefly describe what this Pull Request changes and why. -->

## Traceability (Track B Governance — Required)
- **Board Ticket ID (YouTrack / GitHub Issue):** `AWS-XX` / `#XX`
- **Charter / MVP Reference:** `MVP-X` / `SC-X`
- **CLO Alignment:**
  - [ ] CLO1 (Project Planning, Charter & MVP Scope)
  - [ ] CLO3 (Collaboration, Governance, Tooling & QA)

## Scope & Hygiene Checklist
- [ ] Changes stay strictly within the Agreed MVP (`docs/MVP.md`) — zero unapproved scope creep.
- [ ] Developed on a feature branch (no direct pushes to `main`).
- [ ] Commit messages reference the ticket/issue ID.
- [ ] Documentation (`README.md` / `docs/*`) updated if behavior, API, or setup changed.
- [ ] No secrets, `.env` files, or unintended `data/db.json` mutations committed.

## Verification & QA
- [ ] `npm test` passes locally with **0 failures**.
- [ ] GitHub Actions `CI / mvp-tests` check is green.
- [ ] Manually verified affected user flows / UI pages.

### Test Evidence / Notes
<!-- Paste test output, API responses, or screenshots of UI changes below. -->
