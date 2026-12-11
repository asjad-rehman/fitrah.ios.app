# Sabilo Mobile (`apps/mobile`)

Native iOS and Android application for **Sabilo** built with Expo SDK 58, React Native, and Expo Router.

## Architecture

- `src/app/` — Native Expo Router navigation (`(tabs)` for Journey, Practice, Ask, Profile; stack routes `lesson/[slug]` and `practice/[slug]`).
- `src/design/` — Sabilo design tokens (`docs/DESIGN.md`) and accessible native UI primitives (safe areas, keyboard handling, dynamic text scaling, VoiceOver/TalkBack labels, reduced motion, RTL Arabic passages).
- `src/content/` — Platform-neutral content schemas, strict human-review publication gate (`publicationGate.ts`), contract-shaped local draft fixtures, and isolated `adapter.ts` boundary ready to consume Antigravity's audited shared contract package.
- `src/features/assistant/contract.ts` — Typed `docs/API.md` Ask boundary returning an honest `unavailable` state while live retrieval is unconfigured.
- `src/state/` — Versioned on-device `AsyncStorage` guest progress and preferences (`sabilo.mobile.guest_progress.v1`) with legacy key migration, corrupt-data quarantine and recovery, and idempotent `mergeProgressRecords()`.
- `src/__tests__/` — Unit and contract tests run with Node's built-in test runner (`npm test`).

## Commands

```bash
npm ci
npm run typecheck
npm test
npm run doctor
npm run export:ios
npm run export:android
```

## Content & Service Boundaries

- Authoritative public views publish **0** religious lessons or guides until qualified human scholarly review is recorded.
- Unreviewed draft fixtures are accessible only via the opt-in **Draft Review Sandbox**, clearly marked non-authoritative.
- No live Supabase auth, cloud sync, Qaf retrieval, analytics, licensed audio, or paid cloud builds are enabled.
