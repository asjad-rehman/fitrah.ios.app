# Local data and API contracts

These are Sabilo contracts (`contractVersion: "1.1.0"` in `packages/contracts/src`, backward-compatible with `"1.0.0"`), not claims about Qaf, Supabase, or any model provider. Verify provider documentation, authentication, limits, cost, and actual responses before live integration. Core lessons must work without external credentials.

## Shared package (`@sabilo/contracts`)

Platform-neutral TypeScript contracts and zero-dependency runtime validators live in `packages/contracts/src`:

- Zero DOM or Node runtime APIs (safe for Expo/React Native iOS & Android, Cloudflare Workers, and Node).
- Key exports: `CONTRACT_VERSION` (`"1.1.0"`), `SUPPORTED_CONTRACT_VERSIONS` (`["1.0.0", "1.1.0"]`), `PROGRESS_SYNC_SCHEMA_VERSION` (`1`), `MAX_PROGRESS_SYNC_RECORDS` (`100`), `MAX_PROGRESS_SYNC_BODY_BYTES` (`32768`), `parseContentCatalog`, `validateContentCatalog`, `validateCatalogRevisions`, `projectPublishedCatalog`, `projectPublishedCatalogVerified`, `projectDraftSandboxCatalog`, `validatePublishedCatalogResponse`, `checkContractCompatibility`, `parseCompatibleCatalogResponse`, `reconcileProgressWithCatalog`, `RECONCILED_PROGRESS_UI_GUIDANCE`, `validateGuestProgressStore`, `validateProgressSyncRequest`, `validateProgressSyncResponse`, `salvageGuestProgressPayload`, `mergeProgressRecords`, `validateGuestPreferences`, `validateAskRequest`, `validateAskSuccessResponse`, `validateApiErrorResponse`, `verifyAskCitations`, `buildGroundedCitation`, `buildAskAbstentionResponse`, and fixtures (`SAMPLE_DRAFT_CATALOG`, `SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE`).

## Content, revisions, withdrawals, and progress

Use stable string IDs and positive integer versions. Stage: `id`, `slug`, `order`, `title`, `summary`, `moduleTitles`. Lesson: `id`, `stageId`, `slug`, `version`, `status` (`draft|source_checked|scholarly_review|approved|published|withdrawn|superseded`), `title`, `objective`, `audience`, `locale`, `author`, `durationMinutes`, `schoolScope`, `steps`, `exerciseIds`, `sourceIds`, `review`, and optional `supersededByVersion`, `withdrawnAt`, `withdrawalReason`, `correctionNote`. Exercise: `id`, `lessonId`, `type`, `prompt`, `options`, `correctOptionId`, `takeaway`, `sourceIds`. Guide: `id`, `slug`, `category` (`wudu|salah|ramadan`), `version`, `status`, `title`, `objective`, `directAccess` (`true`), `schoolScope`, `steps`, `sourceIds`, `review`, plus optional revision/withdrawal metadata. Source: `id`, `type`, `work`, `locator`, `translationAttribution`, `license`, optional `url`, `verificationStatus`, `verifiedBy`, `verifiedAt`. Public queries return human-approved `published` versions and verified sources only.

Revision & withdrawal rules:
- At most one `published` version per `slug` is allowed at any time.
- Replacing a published version marks the old version `superseded` with `supersededByVersion > version`; withdrawing removes public access (`status: "withdrawn"`, `review.decision: "withdrawn"`, `withdrawnAt`) without deleting historical records.
- `GET /api/catalog` never returns `withdrawn` or `superseded` lesson/guide bodies; instead it may include claim-free `withdrawnNotices` (`contentType`, `id`, `slug`, `version`, `status`, optional `supersededByVersion`, `withdrawnAt`, `reason`, `correctionNote`).
- Saved guest/user progress tied to an older or withdrawn `(lessonId, lessonVersion)` is **never silently deleted**. `reconcileProgressWithCatalog(records, catalog, { draftCatalog })` offline classifies each record as `active`, `superseded` (pointing to `latestLessonId` / `latestVersionAvailable`), `withdrawn`, `draft_sandbox` (`countsTowardApprovedCompletion: false`, never counting draft completions toward approved releases), or `unavailable`. See `RECONCILED_PROGRESS_UI_GUIDANCE` for per-state display guidance.

Guest progress uses versioned on-device storage: `schemaVersion` (`1`), `anonymousId`, `records` (`lessonId`, `lessonVersion`, `status`, `currentStepIndex`, optional `selectedOptionId`, `updatedAt`, optional `completedAt`, optional `reviewDueAt`), and `rehearsedGuideSteps`. Reject or salvage malformed records safely via `salvageGuestProgressPayload`. On sign-in, merge by `(lessonId, lessonVersion)` via `mergeProgressRecords` and retain latest completion. Retrying must not duplicate rows. Never upload religious identity or chat history.

## GET /api/catalog

Read-only endpoint returning only human-approved published content (`projectPublishedCatalogVerified`). Drafts, withdrawn items, and unverified sources never appear. With zero lessons approved today, `lessons`, `guides`, `exercises`, `sources`, and `withdrawnNotices` are empty arrays.

**Freshness & withdrawal cache invalidation policy:**
- Responses emit deterministic content-hashed `ETag` headers (excluding `generatedAt`) and support `If-None-Match` (`304 Not Modified`).
- `Cache-Control: public, max-age=60, must-revalidate` (tightened automatically to `max-age=15, must-revalidate` whenever `withdrawnNotices` are non-empty) with no stale-while-revalidate bypass so a stale cached catalog cannot remain unvalidated across a content withdrawal. On publication or withdrawal, the deterministic `ETag` changes immediately.

**Contract version compatibility policy:**
- Clients inspect `X-Sabilo-Contract-Version` or `contractVersion`. Use `parseCompatibleCatalogResponse` / `checkContractCompatibility`: same-major versions (`1.0.0`, `1.1.0`, `1.x.y`) parse safely ignoring additive optional fields; major mismatches (`2.0.0`) are rejected before rendering guidance.

Success JSON (`200`, `Cache-Control: public, max-age=60, must-revalidate`, `ETag: "sabilo-..."`, `X-Sabilo-Contract-Version: 1.1.0`):

```json
{
  "contractVersion": "1.1.0",
  "generatedAt": "2026-12-10T19:00:00Z",
  "publicationGateStatus": "active_empty",
  "stages": [
    {
      "id": "stage-believe",
      "slug": "believe",
      "order": 1,
      "title": "Believe",
      "summary": "Core questions on God, purpose, revelation, and faith—explained calmly.",
      "moduleTitles": ["Who is Allah", "Purpose of life", "Tawheed (Oneness of God)", "Prophets and revelation", "Six articles of faith", "Shahadah"]
    }
  ],
  "lessons": [],
  "guides": [],
  "exercises": [],
  "sources": [],
  "withdrawnNotices": []
}
```

## GET /api/health

Credential-free readiness probe returning `{ status: "ok", contractVersion, publicationGateStatus, publishedLessonCount, publishedGuideCount, askConfigured }`.

## POST /api/ask — optional P1

Request JSON (`Content-Type: application/json`, max 8 KiB streamed): `{ question: string, lessonId?: string }`. Trim `question` and require 1–1000 characters. `lessonId` must reference a published lesson. Reject unknown keys, oversized bodies (`413 payload_too_large`), unsupported media types (`415 unsupported_media_type`), wrong HTTP methods (`405 method_not_allowed`), and malformed JSON (`400 invalid_request`). Apply rate limits (`429 rate_limited`) and hard timeouts (`502 upstream_failure`). Do not log raw questions by default.

Success JSON (`200`, `Cache-Control: no-store`): `{ answer: string, citations: [{ sourceId: string, locator: string, title: string, url?: string }], uncertainty: string|null }`. Every citation must match a verified published source record (`sourceId`, `work`, `locator`, `url`) and support the linked claim. Abstain when retrieval is empty, conflicting, or unverifiable. Never return an uncited answer as source-grounded guidance.

Error JSON (`Cache-Control: no-store`): `{ error: { code: string, message: string, requestId?: string } }`. Codes: `invalid_request` (400), `unauthorized` (401), `method_not_allowed` (405), `payload_too_large` (413), `unsupported_media_type` (415), `rate_limited` (429), `unavailable` (503), `upstream_failure` (502). Do not expose provider errors, tokens, or prompts. When unconfigured in P0, `/api/ask` returns `503 unavailable`. The client displays a friendly unavailable/failure state and leaves lessons usable.

Example `503` response when Qaf is unconfigured:

```json
{
  "error": {
    "code": "unavailable",
    "message": "Ask is currently unavailable because verified source retrieval is not configured on this server.",
    "requestId": "req-example-001"
  }
}
```

## POST /api/progress/sync — P1 contract boundary (disabled in production until approved)

Authenticates via server-verified bearer identity (`Authorization: Bearer ...` mapped server-side by `PrincipalResolver`, never accepting client-supplied `user_id` or `userId` in the request body). When remote persistence is unconfigured (production default before founder approval), returns `503 unavailable` cleanly while on-device guest progress continues working.

Request JSON (`Content-Type: application/json`, max 32 KiB streamed, max 100 records):

```json
{
  "schemaVersion": 1,
  "clientSyncId": "sync-retry-001",
  "resetPolicy": "local_only",
  "records": [
    {
      "lessonId": "lesson-believe-who-is-allah",
      "lessonVersion": 1,
      "status": "completed",
      "currentStepIndex": 2,
      "selectedOptionId": "opt-creator-mercy",
      "updatedAt": "2026-12-10T18:10:00Z",
      "completedAt": "2026-12-10T18:10:00Z"
    }
  ]
}
```

Success JSON (`200`, `Cache-Control: no-store`):

- Idempotent merge by `(lessonId, lessonVersion)`: preserves `completed` status, keeps latest timestamp, breaks equal-timestamp ties deterministically, and executes atomically (`atomicBatch: true` — either all records persist or none commit so clients can safely retry on `502 upstream_failure`).
- Explicit reset rule: `resetPolicy: "local_only"` clears local device storage only (`resetBehavior: "local_only_no_remote_delete"`); remote account rows are never deleted unless an explicit server deletion flow is later approved.
- Personal sync rows omit religious identity, chat history, and raw analytics.

```json
{
  "schemaVersion": 1,
  "contractVersion": "1.1.0",
  "syncedAt": "2026-12-10T19:05:00Z",
  "atomicBatch": true,
  "resetBehavior": "local_only_no_remote_delete",
  "deduplicatedInputCount": 1,
  "acceptedCount": 1,
  "records": [
    {
      "lessonId": "lesson-believe-who-is-allah",
      "lessonVersion": 1,
      "status": "completed",
      "currentStepIndex": 2,
      "selectedOptionId": "opt-creator-mercy",
      "updatedAt": "2026-12-10T18:10:00Z",
      "completedAt": "2026-12-10T18:10:00Z"
    }
  ],
  "reconciliation": [
    {
      "record": {
        "lessonId": "lesson-believe-who-is-allah",
        "lessonVersion": 1,
        "status": "completed",
        "currentStepIndex": 2,
        "selectedOptionId": "opt-creator-mercy",
        "updatedAt": "2026-12-10T18:10:00Z",
        "completedAt": "2026-12-10T18:10:00Z"
      },
      "state": "draft_sandbox",
      "countsTowardApprovedCompletion": false,
      "notice": "Recorded in the non-authoritative draft sandbox (not approved public guidance)."
    }
  ]
}
```

## Database access

Migrations live in `supabase/migrations/0001_initial_schema.sql`, `0002_rls_and_progress_upsert.sql`, and `0003_revisions_and_withdrawals.sql` (with `rollback_all.sql`). Public reads expose human-approved `published` content (at most one published version per slug) and verified linked sources only; `get_content_withdrawal_notices()` exposes claim-free withdrawal/supersession notices. Personal `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies compare `auth.uid()` with `user_id` and deny anonymous rows. `UNIQUE (user_id, lesson_id, lesson_version)` and `public.upsert_user_progress(...)` (restricted to `authenticated`) support idempotent upsert. Service-role credentials never reach mobile or browser bundles.

## Expo / Replit integration note

- **Imports:** Import contracts and helpers from `packages/contracts/src` (zero DOM/Node dependencies). Contract `1.1.0` adds only optional fields (`withdrawnNotices`, `supersededByVersion`, `withdrawnAt`, `withdrawalReason`, `correctionNote`) and `reconcileProgressWithCatalog`, so existing `1.0.0` mobile models remain compatible with zero breaking changes.
- **Local backend commands (from repo root, Node 22):**
  - `npm run backend:catalog-check` (verifies empty authoritative catalog)
  - `npm run backend:ingest` (validates editor catalog and isolates draft bundle)
  - `npm run backend:dev` (serves `http://127.0.0.1:8787` with CORS and local `X-Sabilo-Test-Scenario` support)
  - `npm run test:backend` (runs contract, ingestion, worker, and PostgreSQL 16 RLS tests)
- **Guest & fixture handling:** Mobile P0 must work completely offline without hitting the Worker. Use `SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE` (or `GET /api/catalog`) for authoritative public views (`0` published items today). Use `projectDraftSandboxCatalog(SAMPLE_DRAFT_CATALOG)` only behind an explicit, non-authoritative Draft Review Sandbox banner. Use `salvageGuestProgressPayload`, `mergeProgressRecords`, and `reconcileProgressWithCatalog` with `AsyncStorage`.
- **Error states:** Handle `400`, `429`, `502`, and `503` from `/api/ask` using `validateApiErrorResponse` (testable locally with `X-Sabilo-Test-Scenario: rate_limited | upstream_failure | abstain`) and always show an honest unavailable/retry state without blocking Journey or Practice.
