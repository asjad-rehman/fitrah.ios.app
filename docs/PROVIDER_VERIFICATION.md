# Third-Party Provider Verification (P1 Reference)

This document records verified third-party platform capabilities, constraints, and remaining unverified questions before any live integration or paid provisioning is approved by the founder. No live credentials are stored or exercised here.

## 1. Qaf API (Islamic-Heritage Retrieval)

Verified from `qaf.ai` developer documentation (`https://api.qaf.ai/v1/openapi.json` discovery):

- **Base URL:** `https://api.qaf.ai/v1`
- **Authentication:** Bearer API key generated in user settings (`Settings > API` on `qaf.ai`), server-side only.
- **Core REST endpoints:**
  - `POST /v1/search` — semantic and keyword passage search across classical Arabic texts.
  - `GET /v1/passages/{id}` — retrieve a specific passage and surrounding context.
  - `GET /v1/catalog/lookup` — look up books or authors.
- **Observed limits:**
  - **60 requests / minute** global limit per account across keys (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`).
  - **2,500 searches / week** on `POST /v1/search` (shared across direct API and MCP access; `GET /v1/passages/{id}` and catalog lookups do not consume search quota).
- **Still unverified until founder provides account/access:**
  - Exact request/response JSON field schema for `POST /v1/search` from `openapi.json` in a live authenticated check.
  - Post-introductory commercial pricing, SLA, and redistribution licensing for quoted passages.
  - Language alignment (Qaf indexes primarily classical Arabic volumes; Sabilo UI and lessons are English-first with verified translations).

**Design implication:** `worker/providers/qafAdapter.ts` stays disabled (`503 unavailable`) by default and strictly maps any future retrieval hits only onto verified Sabilo `SourceRecord` entries, abstaining whenever retrieval fails, times out, or cannot verify source attribution.

## 2. Supabase (Auth & PostgreSQL with RLS)

Verified from Supabase platform documentation:

- **Free tier limits:** 500 MB database, max 2 active projects, **automatic pause after 1 week of inactivity**, 5 GB monthly egress, 50,000 Monthly Active Users (MAUs).
- **Auth email constraint:** Built-in default email delivery is heavily throttled; real user auth testing requires configuring a custom SMTP provider.
- **RLS & Postgres:** Native PostgreSQL 15/16 RLS with `auth.uid()` works directly; Pro tier ($25/month) removes the 1-week pause and 24-hour log limit.

**Design implication:** Keep guest mode 100% local and credential-free in P0; keep P1 sync idempotent and owner-isolated (`auth.uid() = user_id`), and confirm SMTP + inactivity expectations before activating live Auth.

## 3. Cloudflare Workers (API Hosting)

Verified from Cloudflare Workers documentation:

- **Free tier limits:** 100,000 requests/day, **10 ms active CPU limit per invocation** (awaited network `fetch()` calls do not count toward CPU ms), 128 MB isolate memory, 50 subrequests per invocation, 100 MB platform max request body.
- **Paid plan ($5/month):** 10 million requests/month and higher CPU time limits.

**Design implication:** Keep Worker request validation lightweight (`<= 8 KiB` streaming body limit, bounded regex/string checks, zero heavy runtime dependencies) so invocations stay comfortably within the 10 ms CPU ceiling.

## 4. Runtime Model Provider (Synthesis)

- **Status:** **UNSELECTED / UNVERIFIED.** No model provider is integrated or funded. Sabilo forbids generating ungrounded religious guidance or AI fatwas (`docs/CONTENT_POLICY.md`).
