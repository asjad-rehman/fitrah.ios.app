# Third-party provider notes

What each provider's public documentation said on **2026-12-10**, and what Sabilo still has to settle before going live. Nothing here was tested against a live service: no account, key, or `api.qaf.ai` request was used. Check the linked pages again before relying on a limit or price.

Live access, spending, and provider choice remain founder decisions ([WORKSTREAMS.md](WORKSTREAMS.md)). This covers the documentation half of task 8 in [TASKS.md](TASKS.md); the live half is open.

## 1. Qaf API (retrieval)

Sources: [search](https://docs.qaf.ai/reference/passages/search-passages), [rate limits](https://docs.qaf.ai/api/rate-limits), [errors](https://docs.qaf.ai/api/errors), [authentication](https://docs.qaf.ai/api/authentication), [citations](https://docs.qaf.ai/guides/citations), [privacy](https://qaf.ai/privacy), [terms](https://qaf.ai/terms).

- **Base URL and auth:** `https://api.qaf.ai/v1`, `Authorization: Bearer qaf_sk_…`. Server-side only.
- **Endpoints:** `POST /search`, `GET /passages/{id}` (includes footnotes), `GET /catalog/lookup` (author or book by name).
- **Search request:** `query` (1–2,000 characters), optional `limit` (1–20, default 20), `locale` (`ar` or `en`), `filters`, `filterOperator`, `excludeIds`. Unlisted fields are refused with `422`.
- **Search response:** `{ "results": [...] }`. Each hit has `id` (UUID), `title`, `url`, `turathUrl`, `text` (Arabic), `pages[]` (`vol`, `page`), `book`, `author`, `versionId`, `sequenceNumber`. **There is no `sourceId` and no relevance score.**
- **Language:** Arabic queries match best. English queries get semantic matching only, with no keyword matching.
- **Limits:** 60 requests a minute and 2,500 searches a week, both per account and shared by every Sabilo user. The weekly figure is an introductory offer. Reads and lookups do not use the weekly allowance.
- **`429`:** has `Retry-After` in seconds and `data.reason`. `minute` is worth retrying, `week` can last days, and `invalid_keys` means check the key. The `X-RateLimit-*` headers describe the minute window only.
- **Other errors:** `{ code, status, message, data? }`. `500` and `503` carry no `Retry-After`. Qaf can take up to 30 seconds before it gives up.
- **Privacy:** Qaf says it does not store the text of API searches, but sends it to OpenRouter, Google Cloud Vertex AI, turbopuffer, and Microsoft Azure AI Foundry. It also says searches can reveal religious interests.
- **Quoting:** show the Arabic as returned, mark omissions, label translations as ours, and cite every passage used. The terms grant no right to redistribute the knowledge base in bulk.

### What a Qaf adapter must do

`POST /api/ask` returns `503 unavailable` today. A future adapter plugs into `AskRetriever` in `worker/src/app.ts`, which already applies a hard timeout (5 seconds by default), checks every citation against published, verified `SourceRecord`s, and abstains when one does not match. The adapter still needs:

1. **A reviewed link from Qaf to Sabilo sources.** Hits carry Qaf's own IDs, so nothing matches a `SourceRecord` by itself. A person must record which edition and passage correspond to each reviewed source locator. A book match can narrow the search. Never infer a passage link from titles, and never treat an unlinked hit as a citation.
2. **An answer step.** `AskRetriever` returns an answer with its citations, and no model provider is selected. A source match verifies citation metadata. Evaluate whether the exact passage supports each claim in the answer.
3. **Tests that use the documented response shape**, including `429` with each `reason`, a malformed body, and a stalled body.

### Open questions

- Are passage IDs stable when Qaf publishes a new book version? This decides whether links can use passage IDs.
- What are the price, weekly allowance, and service level after the introductory offer?
- May Sabilo store or redistribute individual quoted passages?
- What notice or consent do learners need before a question leaves Sabilo for Qaf and its processors?
- Is the timeout long enough for retrieval plus an answer?

## 2. Supabase (Auth and PostgreSQL)

Sources: [pricing](https://supabase.com/pricing), [billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [upgrading](https://supabase.com/docs/guides/platform/upgrading).

- **Free plan:** 500 MB database per project, 2 active projects, 5 GB egress, 50,000 monthly active users, 1-day log retention. Projects pause after 1 week of inactivity.
- **Pro plan:** from $25 a month, projects are not paused, 7-day log retention.
- **Auth email:** the built-in sender delivers only to addresses on the project's team, at 2 messages an hour on every plan. Real sign-in emails need custom SMTP, which works on the Free plan.
- **PostgreSQL version:** Supabase's upgrade guide covers versions 15 and 17. Our migration tests run on PostgreSQL 16, so run them on the project's actual version before going live.

Guest mode stays on the device and needs none of this.

## 3. Cloudflare Workers (API hosting)

Sources: [limits](https://developers.cloudflare.com/workers/platform/limits/), [pricing](https://developers.cloudflare.com/workers/platform/pricing/).

- **Free plan:** 100,000 requests a day, 10 ms CPU per request, 128 MB memory, 50 subrequests per request, 100 MB request body. Time spent waiting on `fetch()` does not count as CPU time.
- **Paid plan:** from $5 a month, with 10 million requests and 30 million CPU ms included.

The Worker builds the published projection and verifies content seals on routes that need the catalog, including Ask and health checks. Only the catalog route hashes the response for its ETag. Measure CPU time with a realistic number of published lessons before choosing the Free plan.

## 4. Answer model

No provider is selected, tested, or funded. Sabilo does not generate ungrounded religious guidance or AI fatwas ([CONTENT_POLICY.md](CONTENT_POLICY.md)).
