# Antigravity implementation backlog

The repository contains specifications only. P0 means required for the first working demo; P1 follows a usable guest path. Do not mark tasks complete without commands/results, browser evidence where relevant, and content review status. No credentials, paid services, or religious approvals are supplied.

## P0 — build in dependency order

- [ ] 1. Scaffold React, TypeScript, Vite, Tailwind, PWA manifest/service worker, pinned runtime and lockfile. Add lint, format, typecheck, unit test, build, and preview scripts. Extend CI with those commands. Acceptance: clean install/build on a fresh checkout; no credentials required.
- [ ] 2. Implement docs/DESIGN.md tokens, responsive shell, Journey/Practice/Ask/Profile navigation, guest onboarding, and accessible states. Acceptance: keyboard, 320px, 200% zoom, and reduced-motion smoke evidence.
- [ ] 3. Implement validated content schema, source records, versioning, and published-only filtering. Acceptance: drafts cannot appear in public views; malformed content fails checks.
- [ ] 4. Build one complete reviewed lesson with exercise feedback, local progress, refresh/resume, and corrupt-data recovery. Dependency: 3. Acceptance: real guest end-to-end path; qualified review recorded before publication.
- [ ] 5. Add direct wudu and salah rehearsal, then first Ramadan basics. Dependency: content review per guide. Acceptance: no stage unlock required; reviewed claims and practice steps.
- [ ] 6. Run local gates and browser/accessibility smoke tests; fix defects. Create a public demo only with founder-approved hosting and verified current competition requirements. Acceptance: tested URL and recorded results.

## P1 — after usable guest path

- [ ] 7. Supabase migrations, auth, owner-only RLS, and idempotent guest progress merge. Acceptance: cross-user isolation tests and no guest data loss.
- [ ] 8. Verify Qaf and model provider documentation, access, billing, limits, and live response shape. Then implement docs/API.md assistant with verified citations, abstention, rate limits, and failure states. Acceptance: live retrieval test; no fabricated citation or fallback answer.
- [ ] 9. Learning-only milestones, licensed verified audio, and tested offline/install behavior.
- [ ] 10. Consent-based user testing, corrections, demo recording, and release decision.

Internal target noted in the original plan: Dec 13, 2026, 7 PM Central, subject to organizer confirmation. Verify current competition rules and deadline before committing to a launch date. No task above is represented as completed.
