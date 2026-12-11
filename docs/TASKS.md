# Antigravity implementation backlog

The repository started with specifications only. P0 means required for the first working demo; P1 follows a usable guest path. Do not mark tasks complete without commands/results, browser evidence where relevant, and content review status. No credentials, paid services, or religious approvals are supplied.

## Current ownership

Replit owns mobile tasks M1–M5 in `apps/mobile`. Antigravity owns backend/shared contracts and local service preparation in `worker`, `supabase/migrations`, and proposed `packages/contracts`. Codex audits backend PRs before merge. See `docs/WORKSTREAMS.md`. Live P1 services, paid provisioning, scholarly publication, and public release remain founder gates.

## Mobile direction correction (founder, 2026-12-10)

The iOS and Android app is the product target. Tasks 1–6 and their recorded checks below describe the completed **web prototype** only; they are not mobile P0 completion. Do not publish or provision paid services yet.

### Mobile P0 — next engineering sequence

- [ ] M1. Confirm Expo/React Native architecture against current official SDK documentation and scaffold `apps/mobile` with pinned runtime, lockfile, simulator/emulator commands, and CI. Preserve the web prototype. **In progress:** Expo SDK 58 scaffold, native tabs, guest starting-point persistence, Sabilo tokens, iOS/Android bundle exports, and CI job implemented. Local iOS Simulator build installed on iPhone 17 Pro; screen flow was not verified because the simulator deep-link confirmation could not be accepted in this session. Android emulator/device verification remains.
- [ ] M2 (Antigravity contract; Replit integration). Extract or adapt platform-neutral content schemas and publication gate so draft fixtures cannot become authoritative on either platform. Add shared contract tests and obtain Codex backend audit before merge. **Backend progress (Issue #11 PR):** `packages/contracts`, `worker`, `supabase/migrations`, `docs/API.md`, and `tests/backend` prepared; awaiting Codex backend audit and Replit mobile integration.
- [ ] M3 (Replit). Build native-feeling iOS/Android Journey, Practice, Ask, Profile, onboarding, lesson player, feedback, and progress screens using Sabilo tokens and accessible React Native components.
- [ ] M4 (Replit). Implement versioned on-device guest persistence, refresh/relaunch resume, corrupt-data recovery, and idempotent future sync boundary.
- [ ] M5 (Replit). Verify real mobile flows on iOS simulator and Android emulator or devices, including accessibility, RTL, safe areas, dynamic type, reduced motion, and offline behavior. Record evidence before claiming mobile P0 done.
- [ ] M6. Obtain qualified scholarly review before any lesson or guide is published as religious guidance. App-store submission and public release remain separate founder decisions.

## Web prototype record — first vertical slice & dependency map

**First vertical slice (Milestones 1–2):**
A first-time guest visitor opens Sabilo on a mobile or desktop viewport with zero credentials -> sees the welcoming Sabilo shell (`Journey`, `Practice`, `Ask`, `Profile`) -> chooses a gentle starting point without declaring a religious identity -> enters the Journey -> views the honest publication gate (drafts excluded from authoritative public views) or enters the clearly watermarked Draft Review Sandbox -> completes a short structured lesson with Arabic/RTL support, a comprehension exercise, constructive feedback, and source attribution slots -> refreshes or closes the tab and resumes saved progress -> switches directly to `Practice` without unlocking prior stages -> sees an honest `Ask` unavailable state.

**Dependency order:**
`Task 1 (Scaffold & CI)` -> `Task 2 (Design Tokens & Shell)` & `Task 3 (Content Schema & Gate)` -> `Task 4 (Lesson Player & Guest Progress)` -> `Task 5 (Direct Practice & First Ramadan)` -> `Task 6 (Verification Matrix & Demo Readiness)` -> `Task 7–10 (P1 Services & Release)`

## Religious review & publication gate status

- **Current public religious guidance status:** `BLOCKED_PENDING_HUMAN_REVIEW` (0 lessons/guides approved for authoritative public release).
- **Authoritative public views:** Strictly filter to `status === "published"` with complete recorded qualified human review (`reviewerName`, `reviewerRole`, `reviewedAt`, `decision === "approved"`). Unreviewed `draft` fixtures are excluded from public guidance and are only inspectable inside an explicitly labeled, non-authoritative Draft Review Sandbox.

## P0 — build in dependency order

- [x] 1. **Milestone 1 — App scaffold, pinned runtime, scripts & CI** (Depends on: specs baseline)
  - [x] 1.1 Pin Node runtime (`.nvmrc` / `.node-version` `22`), initialize React + TypeScript + Vite + Tailwind CSS + `vite-plugin-pwa`, commit `package-lock.json`.
  - [x] 1.2 Add deterministic `lint`, `format:check`, `typecheck`, `test`, `build`, and `preview` scripts; verify credential-free install/build/preview.
  - [x] 1.3 Extend GitHub Actions CI (`.github/workflows/ci.yml`) alongside `rails.yml` with deterministic install, `check-rails.py`, lint, format check, typecheck, unit tests, build, and browser smoke checks.
  - Acceptance: clean install, typecheck, test, build, and preview on a fresh checkout; no credentials required.
  - Evidence: `npm run check` (`check:rails`, `eslint`, `prettier --check`, `tsc -b --noEmit`, `vitest run` 8/8, `vite build` + PWA SW) and `npm run test:e2e` (2/2 Playwright Chrome smoke tests at 320px and 1280px) passed on 2026-12-10 with Node `v22.23.5`.

- [x] 2. **Milestone 1/2 — Design tokens, reusable components, responsive shell & guest onboarding** (Depends on: 1)
  - [x] 2.1 Implement `docs/DESIGN.md` CSS custom properties (`--color-canvas`, `--color-surface`, `--color-forest`, `--color-gold`, `--color-ink`, `--color-muted`, `--color-border`, `--color-error`, `--color-focus`, radii, spacing) and verify WCAG 2.2 AA contrast pairings.
  - [x] 2.2 Build reusable accessible components (`Button`, `Card`, `Progress`, `LessonStep`, `Choice`, `Feedback`, `SourceCitation`, `GuideStep`, `Navigation`, `Dialog`, `Notice`) covering default, hover, focus, disabled, loading, error, and success states with 44x44px minimum tap targets and `prefers-reduced-motion`.
  - [x] 2.3 Implement responsive shell (`Journey`, `Practice`, `Ask`, `Profile`) and guest onboarding with gentle starting points and zero religious-identity requirement.
  - Acceptance: keyboard, 320px, 200% zoom, contrast, and reduced-motion smoke evidence.
  - Evidence: Design system contrast & component unit tests (8/8) + onboarding/shell flow tests + Playwright Chrome smoke (`tests/e2e/smoke.spec.ts` 4/4) verifying 320px mobile, 1280px desktop, 200% zoom layout, keyboard focus/skip link, and `prefers-reduced-motion`.

- [x] 3. **Milestone 2 — Validated content schema, source records, versioning & publication gate** (Depends on: 1)
  - [x] 3.1 Define runtime-validated Zod schemas for `Stage`, `Lesson`, `Exercise`, `SourceRecord`, `Guide`, and `ReviewMetadata` with stable IDs and integer versions.
  - [x] 3.2 Implement `getPublishedCatalog()` / `getPublishedLessons()` / `getPublishedGuides()` filtering strictly to `published` items with complete human approval records.
  - [x] 3.3 Create clearly labeled non-published `draft` fixtures (no fabricated Quran/hadith locators or fake approvals) for Sandbox testing; add unit tests proving drafts never leak into public views and malformed data fails validation.
  - Acceptance: drafts cannot appear in public views; malformed content fails checks.
  - Evidence: `tests/unit/contentGate.test.ts` (8/8 passed) + `tests/unit/lessonFlow.test.tsx` (2/2 passed) verifying 0 draft lessons, exercises, or sources leak into `getPublishedCatalog()` and malformed/unreviewed `published` items throw validation errors.

- [ ] 4. **Milestone 2 — Complete lesson player, exercise feedback, local progress & corrupt-data recovery** (Depends on: 2, 3)
  - [x] 4.1 Build interactive micro-lesson player (`LessonStep`, RTL Arabic blocks, comprehension `Choice`, gentle constructive `Feedback`, `SourceCitation`).
  - [x] 4.2 Implement versioned `localStorage` guest progress (`schemaVersion`, `anonymousId`, `lessonId`, `lessonVersion`, `currentStepIndex`, `completedAt`, `reviewDueAt`), refresh/resume, corrupt-data quarantine/recovery, and idempotent merge helper.
  - [x] 4.3 Add Profile inspection/reset controls and explicit Draft Review Sandbox toggle with persistent non-authoritative banner.
  - Acceptance: real guest end-to-end path verified in unit tests and browser; qualified human review still required before promoting any lesson to `published`.
  - Evidence: `tests/unit/guestProgress.test.ts` (5/5 passed), `tests/unit/lessonFlow.test.tsx` (2/2 passed), and Playwright Chrome e2e (`tests/e2e/smoke.spec.ts` 3/3 passed including mid-lesson refresh/resume and corrupt JSON recovery). Top-level item stays open until human scholarly review approves a published lesson.

- [ ] 5. **Milestone 3 — Direct wudu & salah rehearsal, First Ramadan pathway & Ask unavailable state** (Depends on: 2, 3, 4; religious publication depends on human review per guide)
  - [x] 5.1 Build `Practice` destination directly reachable from navigation with zero stage-unlock prerequisites, hosting Wudu and 2-Rakah Salah step-by-step rehearsal (`GuideStep`, explicit school-of-thought scope labels, draft-fixture gate notices).
  - [x] 5.2 Build `First Ramadan` pathway (`src/features/ramadan/`) directly accessible from Onboarding, Journey, and Practice.
  - [x] 5.3 Build `Ask` destination (`src/features/assistant/`) with honest unavailable state plus pure contract validation utilities matching `docs/API.md` `/api/ask`.
  - Acceptance: no stage unlock required; school-specific scope preserved; unreviewed content clearly gated.
  - Evidence: `tests/unit/practiceAndAsk.test.tsx` (3/3 passed) and `tests/e2e/smoke.spec.ts` (4/4 passed) verifying direct Practice/Ramadan access without completing Stage 1, RTL Arabic rendering, step practice persistence, and `/api/ask` contract validation/abstention. Top-level item stays open until human scholarly review approves published guides.

- [ ] 6. **Milestone 4 — Full local gates, browser/accessibility smoke matrix & demo readiness** (Depends on: 1–5)
  - [x] 6.1 Run full `npm run check` (`lint`, `format:check`, `typecheck`, `test`, `build`, `check-rails.py`) and contrast audit.
  - [x] 6.2 Run Playwright browser smoke matrix: first visit -> onboarding -> lesson -> feedback -> completion -> refresh/resume -> corrupt storage recovery -> direct Practice -> First Ramadan -> Ask unavailable at 320px, desktop, 200% zoom, `prefers-reduced-motion`, keyboard navigation, focus visibility, ARIA names, and Arabic/RTL.
  - [ ] 6.3 Confirm hosting decision, competition rules/deadline, and religious review status with founder before any public release.
  - Acceptance: all automated and browser checks pass and are recorded below; public URL only after founder approval.
  - Evidence: Local & CI gates green (`npm run check`, 24/24 Vitest tests, 4/4 Playwright e2e tests). Public hosting & religious content approval await founder decision.

## P1 — after usable guest path

- [ ] 7. Supabase migrations, auth, owner-only RLS, and idempotent guest progress merge. Acceptance: cross-user isolation tests and no guest data loss.
- [ ] 8. Verify Qaf and model provider documentation, access, billing, limits, and live response shape. Then implement `docs/API.md` assistant with verified citations, abstention, rate limits, and failure states. Acceptance: live retrieval test; no fabricated citation or fallback answer.
- [ ] 9. Learning-only milestones, licensed verified audio, and tested offline/install behavior.
- [ ] 10. Consent-based user testing, corrections, demo recording, and release decision.

## Verification log

| Date       | Milestone / Scope                                                     | Commands & Results                                                                                                                                                                                                                                                                                                                                | Browser / Viewport Evidence                                                                                                                                                              | Religious Review Status        | Blockers / Notes                                                                                                                       |
| ---------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-10 | Baseline rails (`main` @ `ee43aae`)                                   | `python3 tools/check-rails.py` -> passed                                                                                                                                                                                                                                                                                                          | N/A (specs only)                                                                                                                                                                         | `BLOCKED_PENDING_HUMAN_REVIEW` | No credentials, paid services, or religious approvals supplied                                                                         |
| 2026-12-10 | Milestone 1 (`feat/milestone-1-foundation`)                           | `npm run check` (rails, eslint, prettier, tsc, vitest 8/8, vite PWA build) -> passed; `npm run test:e2e` (2/2) -> passed                                                                                                                                                                                                                          | Google Chrome headless at 320x640 & 1280x800, keyboard nav, reduced motion -> passed                                                                                                     | `BLOCKED_PENDING_HUMAN_REVIEW` | Public views show publication gate; onboarding/lesson/practice/Ramadan follow in M2–M3                                                 |
| 2026-12-10 | Milestone 2 (`feat/milestone-2-guest-learning`)                       | `npm run check` (rails, eslint, prettier, tsc, vitest 21/21, vite PWA build) -> passed; `npm run test:e2e` (3/3) -> passed                                                                                                                                                                                                                        | Google Chrome headless at 320x640, 390x844 & 1280x800: onboarding, draft sandbox lesson, feedback, refresh/resume, corrupt storage recovery -> passed                                    | `BLOCKED_PENDING_HUMAN_REVIEW` | Draft lessons strictly excluded from public views; Practice/Ramadan direct guides follow in M3                                         |
| 2026-12-10 | Replit frontend reconciliation (`codex/integrate-replit-visuals`)     | `npm run check` (26/26 Vitest, PWA build) and `npm run test:e2e` (4/4) -> passed                                                                                                                                                                                                                                                                  | Chromium 390px visual check and 320px stage-expansion smoke; Journey hero, progress card, and accordion ported onto existing app                                                         | `BLOCKED_PENDING_HUMAN_REVIEW` | Kept existing npm CI, content schema, progress model, and publication gate; Replit PR #5 remains unmerged                              |
| 2026-12-10 | P0 review follow-up (`codex/review-p0-gates`)                         | `npm run check` (26/26 Vitest, PWA build) and `npm run test:e2e` (4/4) -> passed                                                                                                                                                                                                                                                                  | Chromium smoke matrix unchanged; public catalog projection now excludes draft exercise/source records                                                                                    | `BLOCKED_PENDING_HUMAN_REVIEW` | Exercise source references and verified-by/date metadata enforced before publication                                                   |
| 2026-12-10 | Milestone 3/4 (`feat/milestone-3-practice-ramadan`)                   | `npm run check` (rails, eslint, prettier, tsc, vitest 24/24, vite PWA build) -> passed; `npm run test:e2e` (4/4) -> passed                                                                                                                                                                                                                        | Google Chrome headless at 320x640, 390x844, 1280x800 & 200% zoom: onboarding, lesson/resume, corrupt recovery, direct Wudu/Salah/Ramadan, RTL Arabic, keyboard, reduced motion -> passed | `BLOCKED_PENDING_HUMAN_REVIEW` | Ready for founder religious review, P1 service credentials, and hosting release decision                                               |
| 2026-12-10 | Backend contracts & local harness (`feat/backend-contracts-issue-11`) | `npm run check` (`check:rails`, `eslint`, `prettier --check`, `typecheck` + `typecheck:backend`, `vitest` 41/41 across 8 files including 15 backend tests with local PostgreSQL 16 RLS, `backend:catalog-check`, `vite build`) -> passed; `npm run test:e2e` (4/4) -> passed; `apps/mobile` `typecheck`, `export:ios`, `export:android` -> passed | N/A (backend contracts, streaming Worker HTTP harness & local PostgreSQL 16 RLS tests)                                                                                                   | `BLOCKED_PENDING_HUMAN_REVIEW` | Codex audit findings 1–4 fixed on PR #13; awaiting Codex re-audit before merge; live Supabase & Qaf await founder approval/credentials |

Internal target noted in the original plan: Dec 13, 2026, 7 PM Central, subject to organizer confirmation. Verify current competition rules and deadline before committing to a launch date. No task above is represented as completed until evidence is recorded.
