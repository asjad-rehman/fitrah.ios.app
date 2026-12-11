# Sabilo workstreams and handoff

Decision: the product is an iOS and Android app built with Expo/React Native. The existing PWA is a reference prototype. Antigravity owns backend and shared service contracts. Replit owns the complete React Native application in `apps/mobile`. Codex independently audits Antigravity backend pull requests before they merge. The founder owns religious publication, live service provisioning, spending, and release.

## Ownership boundaries

| Area                          | Owner       | Paths and decisions                                                                                                                                              |
| ----------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile application            | Replit      | `apps/mobile/**`: navigation, native UI, offline guest flow, accessibility, device tests, mobile integration                                                     |
| Backend and contracts         | Antigravity | `worker/**`, `supabase/migrations/**`, backend tests, and proposed `packages/contracts/**`; `docs/API.md` changes                                                |
| Backend audit                 | Codex       | Review each backend PR's diff, security, content publication gate, data model, tests, and live-service boundaries; request fixes or report evidence before merge |
| Product and religious release | Founder     | Scope, qualified scholarly approval, provider credentials, paid provisioning, public hosting, app-store submission                                               |

No workstream may silently change another's owned files. Contract changes need a versioned proposal and an example payload before mobile integration. Replit may use local fixtures that match the published contract while backend work proceeds; no backend service may be required for the guest learning path. Shared changes should be a separate PR coordinated by the affected owners.

## Sequence and interface

1. Antigravity defines and tests a versioned content contract first, using the existing web content schema/publication gate as a reference. It must specify IDs, versions, review metadata, sources, exercises, guides, errors, and withdrawn-content behavior. Any local content packaging or read-only endpoint must expose only reviewed published material. With zero approved lessons today, the authoritative catalog is empty.
2. Replit builds native screens and on-device progress against that contract, starting with local development fixtures explicitly marked non-authoritative. The app must work offline for the guest path and must never treat fixtures as approved content.
3. Antigravity may prepare migrations and server adapters locally, with tests and placeholders only. On 11 December 2026 the founder authorized Qaf source search on Cloudflare Workers Free for a private phone beta and internal iOS TestFlight distribution. Only the beta Worker receives the Qaf credential. Live Supabase, answer generation, public release and spending still require founder approval.
4. Codex audits each backend PR before merge. Replit validates mobile integration against the merged contract. No backend PR is represented as audited merely because CI passed.
5. Mobile P0 is complete only after a full guest lesson/resume path and direct Practice/Ramadan path are observed on iOS and Android, plus accessibility and content-gate evidence. Publishing religious instructions requires separate qualified human approval.

## Antigravity backend deliverables

- A shared, versioned contract package or equivalent typed schema usable by React Native without DOM or Node runtime APIs. Include example valid/invalid payloads and tests. Preserve stable IDs and explicit versions.
- Content ingestion/packaging that rejects broken references, duplicate IDs, invalid approval metadata, unverified source locators, and draft/withdrawn content in authoritative output. Keep a clearly isolated draft review fixture path.
- A local, credential-free server or worker test harness for any proposed `GET /api/catalog` and `POST /api/ask` endpoints. Define exact request/response/error shapes in `docs/API.md`; never assert a third-party provider endpoint without verification.
- Migration and RLS preparation only when useful for the contract. Test owner-only access and idempotent progress upsert in a local database. Do not provision or connect a live project without founder authorization.
- Input limits, output validation, no raw-question logging by default, rate-limit and timeout behavior, abstention when citations cannot be verified, and no secrets in mobile bundles.
- Backend PRs must include test commands/results, threat or privacy notes, schema change notes, sample responses, and a list of credentials or approvals still needed.

## Replit mobile deliverables

- Build on `apps/mobile` at current `main`. Do not continue the obsolete web-only PR #5 or replace the current web prototype. Keep the Expo SDK compatible lockfile and mobile CI passing.
- Complete onboarding, Journey, lesson player, exercises/feedback, local versioned progress and relaunch/resume, direct Wudu/Salah/Ramadan Practice, Ask unavailable state, and Profile reset/preferences. Use native navigation and accessible React Native controls.
- Apply `docs/DESIGN.md` thoughtfully to iOS and Android, including safe areas, dynamic text, VoiceOver/TalkBack, touch targets, reduced motion, RTL Arabic, and offline behavior.
- Render only reviewed/published content as guidance. Draft fixtures may appear only in a clearly labeled, opt-in review sandbox. No invented citations, audio licenses, or scholarly approvals.
- Use the shared contract once merged; until then use contract-shaped local fixtures and an adapter boundary. Do not add secrets, live Supabase/Qaf, paid services, or app-store release steps.
- Each mobile PR needs iOS and Android type/bundle checks, relevant unit/component tests, and simulator/emulator or device evidence. State explicitly when a platform was only bundle-tested.

## Codex backend audit gate

For each Antigravity backend PR, Codex will inspect the diff and independently run available local checks. Audit findings are prioritized by severity with file/line evidence. Required checks: source/review gate cannot be bypassed; personal rows are owner-only; writes are idempotent; inputs and errors match the contract; citation IDs resolve to verified sources; secrets never enter clients or logs; guest flow still works without services; migrations are reversible or explicitly assessed. Codex will record pass/fail and remaining risks. The founder decides any release or service activation.

## Current status

The web prototype passes its checks. The Expo mobile project has a native shell and local starting-point preference, and both platform bundles pass. The iOS Simulator build installed, but the screen flow was not observed because a system deep-link confirmation could not be accepted in that session. Android emulator/device testing and the complete mobile lesson path remain open. No religious lesson or guide is approved for publication.
