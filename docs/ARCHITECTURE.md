# Architecture direction

**Product target: iOS and Android.** The current React/TypeScript/Vite PWA is a web prototype and reference implementation. It is not the release artifact. Keep it working while implementing mobile; do not spend further P0 effort on PWA install or web deployment as substitutes for mobile builds.

Proposed mobile stack: Expo + React Native + TypeScript in `apps/mobile`, sharing platform-neutral content schemas, publication rules, and API contracts with the web prototype where practical. Confirm Expo SDK and dependency compatibility from official docs before scaffolding. Use development builds or simulators for testing; do not require paid Apple or Google provisioning to begin. App-store submissions, external hosting, and paid provisioning require founder approval.

Mobile P0: guest onboarding, Journey, directly accessible Practice/Ramadan, lesson player, exercise feedback, versioned on-device progress, draft publication gate, Ask unavailable state, accessibility, and device testing on iOS and Android. The current web prototype offers behavior and visual references; React DOM components and browser localStorage must be replaced with React Native UI and appropriate on-device persistence.

Data proposal: stages(id,slug,order), lessons(id,stage_id,slug,version,status,body), exercises(id,lesson_id,type,payload), sources(id,reference,locator,license), lesson_sources, user_progress(user_id,lesson_id,version,completed_at), profiles(user_id,preferences). Use stable IDs; on-device guest progress; idempotent authenticated migration; RLS restricting personal rows to the owner and public reads to published content. Avoid storing religious identity or chat logs by default.

The local `POST /api/ask` contract is in `docs/API.md`. Qaf and model credentials stay server-side. Verify actual provider docs and response shapes before live integration. No invented citations; show unavailable when retrieval fails. Core lessons must work without AI.

Environment templates contain placeholders only. Never place service-role or model keys in mobile bundles. Audit offline content caching and withdrawn-content behavior before release.

The mobile app as built is described in [MOBILE_ARCHITECTURE.md](MOBILE_ARCHITECTURE.md) (screens, state, content, sources, Ask, builds) and [UI_GRAPHICS.md](UI_GRAPHICS.md) (visual system, characters, scenes, animated guides).
