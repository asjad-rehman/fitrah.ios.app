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
- `GET /api/catalog` never returns `withdrawn` or `superseded` lesson/guide bodies; instead it may include claim-free `withdrawnNotices` (`contentType`, `id`, `slug`, `version`, `status`, optional `supersededByVersion` and `withdrawnAt`).
- Editorial withdrawal reasons and correction notes stay private. Saved guest/user progress tied to an older or withdrawn `(lessonId, lessonVersion)` is **never silently deleted**. `reconcileProgressWithCatalog(records, catalog, { draftCatalog })` offline classifies each record as `active`, `superseded` (pointing to `latestLessonId` / `latestVersionAvailable`), `withdrawn`, `draft_sandbox` (`countsTowardApprovedCompletion: false`, never counting draft completions toward approved releases), or `unavailable`. See `RECONCILED_PROGRESS_UI_GUIDANCE` for per-state display guidance.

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

- Idempotent merge by `(lessonId, lessonVersion)`: prefers a complete record over an in-progress record, then compares completion or update time, step, option, refresher and remaining timestamps in order, and executes atomically (`atomicBatch: true` — either all records persist or none commit so clients can safely retry on `502 upstream_failure`).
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

Migrations live in `supabase/migrations/0001_initial_schema.sql` through `0004_integrity_seals_and_sync_indexes.sql` (with destructive disposable-DB reset `rollback_all.sql`). Public reads expose human-approved `published` content (at most one published version per slug) and verified linked sources only; `get_content_withdrawal_notices()` exposes claim-free withdrawal/supersession notices. Personal `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies compare `auth.uid()` with `user_id` and deny anonymous rows. `UNIQUE (user_id, lesson_id, lesson_version)`, `public.upsert_user_progress(...)`, and `public.sync_user_progress_batch(jsonb)` (all restricted to `authenticated`) support atomic idempotent batch sync. Service-role credentials never reach mobile or browser bundles.

## Expo / Replit integration handoff kit

1. **Contract versions:** Current `CONTRACT_VERSION = "1.1.0"`, `SUPPORTED_CONTRACT_VERSIONS = ["1.0.0", "1.1.0"]`. Use `parseCompatibleCatalogResponse` / `checkContractCompatibility`: same-major `1.x.y` payloads pass ignoring additive optional fields; major `2.0.0+` payloads fail cleanly before rendering guidance.
2. **Exact imports (`packages/contracts/src` — zero DOM/Node deps):**
   `CONTRACT_VERSION`, `SUPPORTED_CONTRACT_VERSIONS`, `parseCompatibleCatalogResponse`, `checkContractCompatibility`, `projectPublishedCatalog`, `projectPublishedCatalogVerified`, `projectDraftSandboxCatalog`, `reconcileProgressWithCatalog`, `RECONCILED_PROGRESS_UI_GUIDANCE`, `validateGuestProgressStore`, `salvageGuestProgressPayload`, `mergeProgressRecords`, `validateProgressSyncRequest`, `validateProgressSyncResponse`, `validateAskRequest`, `validateAskSuccessResponse`, `validateApiErrorResponse`, `SAMPLE_DRAFT_CATALOG`, `SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE`, and test-only `createSealedSyntheticTestCatalog` / `createSealedSyntheticRevisionTestCatalog`.
3. **Example empty published catalog (`active_empty`):** See `GET /api/catalog` above (0 lessons, 0 guides, 6 stages).
4. **Example synthetic published catalog (TEST-ONLY, non-authoritative):**

```json
{
  "contractVersion": "1.1.0",
  "generatedAt": "2026-12-10T19:00:00Z",
  "publicationGateStatus": "published_available",
  "stages": [{ "id": "stage-believe", "slug": "believe", "order": 1, "title": "Believe", "summary": "...", "moduleTitles": ["..."] }],
  "lessons": [
    {
      "id": "lesson-believe-who-is-allah",
      "slug": "who-is-allah",
      "version": 1,
      "status": "published",
      "title": "Who is Allah?",
      "review": {
        "decision": "approved",
        "reviewerName": "Test Scholarly Reviewer",
        "reviewerRole": "Contract Test Reviewer",
        "reviewedAt": "2026-12-10T12:00:00Z",
        "approvedVersion": 1,
        "approvedContentHash": "<64-hex sha256>"
      }
    }
  ],
  "guides": [],
  "exercises": ["..."],
  "sources": ["..."],
  "withdrawnNotices": []
}
```

5. **Example draft sandbox bundle (NON-AUTHORITATIVE REVIEW ONLY):** Produced by `ingestCatalogBundle` (`draft-review-bundle.json`) with `isNonAuthoritativeDraftBundle: true` and `warning: "UNREVIEWED DRAFT FIXTURES — FOR EDITORIAL & SCHOLARLY REVIEW ONLY. DO NOT PUBLISH AS AUTHORITATIVE GUIDANCE."`.
6. **Example editorial validation failure:**

```json
{
  "ok": false,
  "diagnostics": [
    {
      "itemId": "ex-01",
      "fieldPath": "exercises[0].lessonId",
      "reason": "Exercise \"ex-01\" references missing lesson \"other-missing-lesson\".",
      "recommendedNextStep": "Repair referential link at \"exercises[0].lessonId\" so IDs resolve cleanly across catalog tables."
    }
  ]
}
```

7. **HTTP error status codes & payloads:** Standard `ApiErrorResponse` `{ error: { code, message, requestId? } }`: `400 invalid_request`, `401 unauthorized` (`/api/progress/sync`), `405 method_not_allowed`, `413 payload_too_large` (8 KiB Ask / 32 KiB Progress Sync), `415 unsupported_media_type`, `429 rate_limited`, `502 upstream_failure`, `503 unavailable`.
8. **Progress reconciliation states (`reconcileProgressWithCatalog`):** `active` (normal resume/completion), `superseded` (keep progress + link optional `latestLessonId`), `withdrawn` (keep record + show the standard withdrawal message), `draft_sandbox` (`countsTowardApprovedCompletion: false`), `unavailable` (keep intact offline).
9. **Local backend startup commands (from repo root, Node 22):**
   - `npm run backend:catalog-check` (asserts empty authoritative catalog)
   - `npm run backend:ingest -- --dry-run` (runs strict ingestion + integrity check preview without writing files)
   - `npm run backend:dev` (starts local server on `http://127.0.0.1:8787`, default `active_empty`)
   - `npm run backend:dev -- --scenario=synthetic_published` (TEST-ONLY sealed fixture)
   - `npm run backend:dev -- --scenario=withdrawn_revision` (TEST-ONLY revision v1->v2 & withdrawal notices)
   - `npm run backend:dev -- --scenario=progress_sync_local` (TEST-ONLY `Bearer sabilo-dev-token` in-memory `/api/progress/sync`)
   - `npm run test:backend` (contracts, lifecycle, ingestion, worker HTTP/TCP, progress sync, e2e integration, PostgreSQL 16 RLS)
10. **Host networking for simulators/emulators (never commit private LAN IPs):**
    - **iOS Simulator:** `http://127.0.0.1:8787`
    - **Android Emulator:** `http://10.0.2.2:8787` (Android emulator host loopback alias)
    - **Physical device on local network:** Start temporarily with `SABILO_LOCAL_HOST=0.0.0.0 npm run backend:dev` and pass an ignored local env variable to Expo Go; do not commit private IP addresses.
11. **Offline guarantees:** Journey, Draft Review Sandbox, Practice guides, lesson exercises, `salvageGuestProgressPayload`, and `reconcileProgressWithCatalog` run 100% locally with zero network requests when the Worker is stopped or unreachable.
12. **Mobile migration impact:** Strictly additive over `1.0.0`. Replit's `1.0.0` adapters require zero breaking changes; adopt `parseCompatibleCatalogResponse`, `withdrawnNotices`, and `reconcileProgressWithCatalog` incrementally when adding revision banners or future account sync.
13. **Capability Readiness vs Founder Approval Gates:**

| Capability | Status | Gate |
| --- | --- | --- |
| `@sabilo/contracts` `1.1.0`, SHA-256 `approvedContentHash`, lifecycle state machine | Implemented & verified locally | Codex audit on open stacked PRs |
| Editorial ingestion (`--dry-run`, checksums, strict schema & seal exclusion) | Implemented & verified locally | Codex audit |
| Worker HTTP API (`/api/health`, `/api/catalog` ETag, `/api/ask`, `/api/progress/sync` boundary) | Implemented & verified locally (TCP + Worker tests) | Codex audit |
| PostgreSQL migrations `0001`–`0004` + RLS + batch sync RPC | Implemented & verified on disposable Postgres 16 | Live Supabase credentials & founder P1 approval |
| Real lesson / Wudu / Salah / Ramadan publication | `active_empty` (`0` published) | Qualified human scholarly review & founder publication approval |
| Live Qaf-grounded Ask retrieval / production Cloudflare Worker deploy | Stubbed `503 unavailable` | Provider credentials & founder release decision |

### Internal beta source search

The private beta Worker handles `POST /api/ask/sources`. Send a tester bearer code and a JSON body containing `question` (1–1,000 characters) and `consent: true`. The app sends a request only after the tester presses **Send question to Qaf**. A successful response contains `links`, with up to three original Qaf passage titles and HTTPS URLs. An empty array means the search returned no matches. Only the reviewed-answer endpoint may return a Sabilo answer.

Deploy the dedicated Worker with `npx wrangler@4 deploy --config wrangler.beta.jsonc`. Supply `QAF_API_KEY` and a random `BETA_ACCESS_CODE` of at least 20 characters through Wrangler secrets. Share the Worker origin and tester code privately. The app holds the code in memory and can prefill the origin from `EXPO_PUBLIC_ASK_ORIGIN`. A missing secret returns 503, an invalid tester code returns 401, a rate limit returns 429, and a provider failure or invalid response returns 502. Each Worker instance permits up to six authenticated attempts per minute. Worker observability is disabled.
