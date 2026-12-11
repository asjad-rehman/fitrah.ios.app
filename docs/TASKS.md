# Antigravity implementation backlog

    The repository now includes the Sabilo frontend vertical slice (Milestones 1–3) alongside the original specifications. P0 means required for the first working demo; P1 follows a usable guest path. Do not mark tasks complete without commands/results, browser evidence where relevant, and content review status. No credentials, paid services, or religious approvals are supplied.

    ## P0 — build in dependency order

    - [x] 1. Scaffold React, TypeScript, Vite, Tailwind, PWA manifest/service worker, pinned runtime and lockfile. Add lint, format, typecheck, unit test, build, and preview scripts. Extend CI with those commands.
    - Status: Implemented on branch `feat/frontend-mvp-pwa`.
    - Commands verified: `python3 tools/check-rails.py`, `pnpm run typecheck`, `pnpm test` (12/12 passing), `pnpm run build`.
    - No external credentials required.
    - [x] 2. Implement docs/DESIGN.md tokens, responsive shell, Journey/Practice/Ask/Profile navigation, guest onboarding, and accessible states.
    - Status: Implemented with `--color-canvas` (#F8F5ED), `--color-forest` (#173D32), `--color-gold` (#B17B32) tokens, reusable components in `src/components/sabilo/`, skip link, keyboard focus rings, `prefers-reduced-motion` + in-app motion toggle, and Arabic `lang="ar" dir="rtl"` passage support.
    - Browser preview verified in Replit preview across `/` (390×844 mobile & 1280×800 desktop), `/lesson/welcome-to-sabilo` (320×720 narrow mobile), `/practice`, `/ramadan`, `/ask`, and `/profile` with zero console errors and zero horizontal overflow.
    - [x] 3. Implement validated content schema, source records, versioning, and published-only filtering.
    - Status: Implemented in `src/content/schema.ts` and `src/content/fixtures.ts` with Zod validation, cross-reference checks, and strict `isPubliclyPublished` / `filterPublishedLessons` / `filterPublishedPracticeGuides` gates. Verified by unit tests (`src/__tests__/content.test.ts`).
    - [ ] 4. Build one complete reviewed lesson with exercise feedback, local progress, refresh/resume, and corrupt-data recovery. Dependency: 3.
    - Status: Frontend vertical slice implemented using a clearly labeled **development preview fixture** (`welcome-to-sabilo`) with 3 steps, Arabic/RTL linguistic greeting example, comprehension exercise with encouraging feedback, versioned localStorage persistence, refresh/resume, and corrupt-data recovery (`src/__tests__/progress.test.ts`, `src/__tests__/ui-flows.test.tsx`).
    - Remaining blocker: Qualified human scholarly review is required before marking any religious lesson `published`.
    - [ ] 5. Add direct wudu and salah rehearsal, then first Ramadan basics. Dependency: content review per guide.
    - Status: Direct-access Practice hub (`/practice`), Wudu (`/practice/wudu`), Salah (`/practice/salah`), and First Ramadan (`/ramadan`) routes and guide step UI are implemented with no stage unlock required. All guides currently render an honest "Pending qualified scholarly review" state rather than fabricated religious steps.
    - Remaining blocker: Qualified human scholarly review for Wudu, Salah, and Ramadan guide steps.
    - [ ] 6. Run local gates and browser/accessibility smoke tests; fix defects. Create a public demo only with founder-approved hosting and verified current competition requirements.
    - Status: Automated unit/component tests, typecheck, production build, and Replit preview viewport captures complete. Full manual 200% zoom, screen-reader announcement pass, and founder-approved public hosting remain open.

    ## P1 — after usable guest path

    - [ ] 7. Supabase migrations, auth, owner-only RLS, and idempotent guest progress merge. Acceptance: cross-user isolation tests and no guest data loss. (Note: idempotent `mergeGuestProgress` helper is prepared in `src/features/progress/storage.ts`.)
    - [ ] 8. Verify Qaf and model provider documentation, access, billing, limits, and live response shape. Then implement docs/API.md assistant with verified citations, abstention, rate limits, and failure states. Acceptance: live retrieval test; no fabricated citation or fallback answer. (Note: `/ask` currently renders an honest unavailable state.)
    - [ ] 9. Learning-only milestones, licensed verified audio, and tested offline/install behavior.
    - [ ] 10. Consent-based user testing, corrections, demo recording, and release decision.

    Internal target noted in the original plan: Dec 13, 2026, 7 PM Central, subject to organizer confirmation. Verify current competition rules and deadline before committing to a launch date.
    