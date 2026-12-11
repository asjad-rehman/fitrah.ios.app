# Local data and API contracts

These are Sabilo contracts, not claims about Qaf, Supabase, or any model provider. Verify provider documentation, authentication, limits, cost, and actual responses before live integration. Core lessons must work without external credentials.

## Content and progress

Use stable string IDs and positive integer versions. Stage: id, slug, order, title. Lesson: id, stageId, slug, version, status (draft|approved|published|withdrawn), title, objective, steps, exerciseIds, sourceIds, review metadata. Exercise: id, lessonId, type, prompt, answer/options, feedback. Source: id, type, work, locator, translation attribution, license, optional URL. Public queries return published reviewed versions only.

Guest progress uses versioned local storage: schemaVersion, anonymousId, lessonId, lessonVersion, completedAt, optional reviewDueAt. Reject malformed records safely. On sign-in, merge by stable lesson ID/version and retain latest completion. Retrying must not duplicate rows. Never upload religious identity or chat history.

## POST /api/ask — optional P1

Request JSON: { question: string, lessonId?: string }. Trim and require 1–1000 characters. lessonId must reference a published lesson. Reject unknown keys, oversized bodies, unsupported media types, and malformed JSON with typed 4xx errors. Apply rate limits and timeouts. Do not log raw questions by default.

Success JSON: { answer: string, citations: [{ sourceId: string, locator: string, title: string, url?: string }], uncertainty: string|null }. Every citation must resolve to a verified source and support the linked claim. Abstain when retrieval is empty, conflicting, or unverifiable. Never return an uncited answer as source-grounded guidance.

Error JSON: { error: { code: string, message: string, requestId?: string } }. Codes: invalid_request (400), rate_limited (429), unavailable (503), upstream_failure (502). Set matching HTTP status and no-store for personal queries. Do not expose provider errors, tokens, or prompts. The client displays a friendly failure state and leaves lessons usable. Document and test authentication before exposing the endpoint.

## Database access

Proposed tables are in docs/ARCHITECTURE.md. Public reads expose published content only. Personal SELECT/INSERT/UPDATE/DELETE policies compare auth.uid() with user_id and deny anonymous rows. Unique (user_id, lesson_id, version) supports idempotent upsert. Test cross-user isolation. Service-role credentials never reach browser bundles. Change migrations and generated types together.
