# Local data and API contracts

These are Sabilo contracts (`contractVersion: "1.0.0"` in `packages/contracts/src`), not claims about Qaf, Supabase, or any model provider. Verify provider documentation, authentication, limits, cost, and actual responses before live integration. Core lessons must work without external credentials.

## Shared package (`@sabilo/contracts`)

Platform-neutral TypeScript contracts and zero-dependency runtime validators live in `packages/contracts/src`:

- Zero DOM or Node runtime APIs (safe for Expo/React Native iOS & Android, Cloudflare Workers, and Node).
- Key exports: `CONTRACT_VERSION`, `parseContentCatalog`, `validateContentCatalog`, `projectPublishedCatalog`, `projectDraftSandboxCatalog`, `validatePublishedCatalogResponse`, `validateGuestProgressStore`, `salvageGuestProgressPayload`, `mergeProgressRecords`, `validateGuestPreferences`, `validateAskRequest`, `validateAskSuccessResponse`, `validateApiErrorResponse`, `verifyAskCitations`, `buildAskAbstentionResponse`, and fixtures (`SAMPLE_DRAFT_CATALOG`, `SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE`).

## Content and progress

Use stable string IDs and positive integer versions. Stage: `id`, `slug`, `order`, `title`, `summary`, `moduleTitles`. Lesson: `id`, `stageId`, `slug`, `version`, `status` (`draft|source_checked|scholarly_review|approved|published|withdrawn|superseded`), `title`, `objective`, `audience`, `locale`, `author`, `durationMinutes`, `schoolScope`, `steps`, `exerciseIds`, `sourceIds`, `review`. Exercise: `id`, `lessonId`, `type`, `prompt`, `options`, `correctOptionId`, `takeaway`, `sourceIds`. Guide: `id`, `slug`, `category` (`wudu|salah|ramadan`), `version`, `status`, `title`, `objective`, `directAccess` (`true`), `schoolScope`, `steps`, `sourceIds`, `review`. Source: `id`, `type`, `work`, `locator`, `translationAttribution`, `license`, optional `url`, `verificationStatus`, `verifiedBy`, `verifiedAt`. Public queries return human-approved `published` versions and verified sources only.

Guest progress uses versioned on-device storage: `schemaVersion` (`1`), `anonymousId`, `records` (`lessonId`, `lessonVersion`, `status`, `currentStepIndex`, optional `selectedOptionId`, `updatedAt`, optional `completedAt`, optional `reviewDueAt`), and `rehearsedGuideSteps`. Reject or salvage malformed records safely via `salvageGuestProgressPayload`. On sign-in, merge by `(lessonId, lessonVersion)` via `mergeProgressRecords` and retain latest completion. Retrying must not duplicate rows. Never upload religious identity or chat history.

## GET /api/catalog

Read-only endpoint returning only human-approved published content (`projectPublishedCatalog`). Drafts, withdrawn items, and unverified sources never appear. With zero lessons approved today, `lessons`, `guides`, `exercises`, and `sources` are empty arrays.

Success JSON (`200`, `Cache-Control: public, max-age=60`, `X-Sabilo-Contract-Version: 1.0.0`):

```json
{
  "contractVersion": "1.0.0",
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
  "sources": []
}
```

## GET /api/health

Credential-free readiness probe returning `{ status: "ok", contractVersion, publicationGateStatus, publishedLessonCount, publishedGuideCount, askConfigured }`.

## POST /api/ask — optional P1

Request JSON (`Content-Type: application/json`, max 8 KiB): `{ question: string, lessonId?: string }`. Trim `question` and require 1–1000 characters. `lessonId` must reference a published lesson. Reject unknown keys, oversized bodies (`413 payload_too_large`), unsupported media types (`415 unsupported_media_type`), wrong HTTP methods (`405 method_not_allowed`), and malformed JSON (`400 invalid_request`). Apply rate limits (`429 rate_limited`) and timeouts (`502 upstream_failure`). Do not log raw questions by default.

Success JSON (`200`, `Cache-Control: no-store`): `{ answer: string, citations: [{ sourceId: string, locator: string, title: string, url?: string }], uncertainty: string|null }`. Every citation must resolve to a verified published source and support the linked claim. Abstain when retrieval is empty, conflicting, or unverifiable. Never return an uncited answer as source-grounded guidance.

Error JSON (`Cache-Control: no-store`): `{ error: { code: string, message: string, requestId?: string } }`. Codes: `invalid_request` (400), `method_not_allowed` (405), `payload_too_large` (413), `unsupported_media_type` (415), `rate_limited` (429), `unavailable` (503), `upstream_failure` (502). Do not expose provider errors, tokens, or prompts. When unconfigured in P0, `/api/ask` returns `503 unavailable`. The client displays a friendly unavailable/failure state and leaves lessons usable.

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

## Database access

Migrations live in `supabase/migrations/0001_initial_schema.sql` and `0002_rls_and_progress_upsert.sql`. Public reads expose human-approved `published` content and verified linked sources only. Personal `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies compare `auth.uid()` with `user_id` and deny anonymous rows. `UNIQUE (user_id, lesson_id, lesson_version)` and `public.upsert_user_progress(...)` support idempotent upsert. Service-role credentials never reach mobile or browser bundles.

## Expo / Replit integration note

- **Imports:** Import contracts and helpers from `packages/contracts/src` (zero DOM/Node dependencies).
- **Local backend commands (from repo root, Node 22):** `npm run backend:catalog-check`, `npm run backend:dev` (serves `http://127.0.0.1:8787`), `npm run test:backend`.
- **Guest & fixture handling:** Mobile P0 must work completely offline without hitting the Worker. Use `SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE` (or `GET /api/catalog`) for authoritative public views (`0` published items today). Use `projectDraftSandboxCatalog(SAMPLE_DRAFT_CATALOG)` only behind an explicit, non-authoritative Draft Review Sandbox banner. Use `salvageGuestProgressPayload` and `mergeProgressRecords` with `AsyncStorage`.
- **Error states:** Handle `400`, `429`, `502`, and `503` from `/api/ask` using `validateApiErrorResponse` and always show an honest unavailable/retry state without blocking Journey or Practice.
