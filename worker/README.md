# Sabilo Backend Worker & Local Harness

Credential-free backend service, editor ingestion pipeline, and local HTTP harness implementing `docs/API.md` using `@sabilo/contracts` (`contractVersion: "1.1.0"`, backward-compatible with `"1.0.0"`).

## Local commands (from repository root, Node 22)

- Validate authoritative catalog projection (asserts 0 unreviewed drafts leak):
  `npm run backend:catalog-check`
- Run editor ingestion & validation workflow (validates catalog, isolates drafts, emits authoritative vs draft report, summary Markdown, and timestamp-isolated SHA-256 release checksums):
  - Default check: `npm run backend:ingest`
  - Preview authoritative output without writing files (`--dry-run`): `npm run backend:ingest -- --input path/to/bundle.json --dry-run`
  - Write outputs (`published-catalog.json`, `draft-review-bundle.json`, `ingestion-report.json`, `ingestion-summary.md`, `release-checksums.json`):
    `npm run backend:ingest -- --input path/to/bundle.json --out-dir ./tmp-out`
- Start local HTTP API server on `http://127.0.0.1:8787` (with CORS, local Ask test scenarios, and reproducible fixture `--scenario` modes):
  - Default empty catalog (`active_empty`): `npm run backend:dev`
  - Sealed synthetic test lesson (`synthetic_published`, TEST-ONLY): `npm run backend:dev -- --scenario=synthetic_published`
  - Superseded + withdrawn notice test fixture (`withdrawn_revision`, TEST-ONLY): `npm run backend:dev -- --scenario=withdrawn_revision`
  - Local authenticated sync test harness (`progress_sync_local`, `Authorization: Bearer sabilo-dev-token`): `npm run backend:dev -- --scenario=progress_sync_local`
  - Simulator networking: iOS Simulator uses `http://127.0.0.1:8787`; Android Emulator uses `http://10.0.2.2:8787`. Override host/port via `SABILO_LOCAL_HOST` / `SABILO_LOCAL_PORT` (never commit private LAN IPs).
- Run backend contract, worker, ingestion, revision, and PostgreSQL 16 RLS tests:
  `npm run test:backend`

## Endpoints (`http://127.0.0.1:8787`)

- `GET /api/health` — returns `contractVersion`, `publicationGateStatus`, published counts, `askConfigured`, and `progressSyncConfigured`.
- `GET /api/catalog` — returns `PublishedCatalogResponse` (`contractVersion: "1.1.0"`) with content-hashed `ETag` (`If-None-Match` -> `304`), `Cache-Control: public, max-age=60, must-revalidate` (tightened to `max-age=15` when `withdrawnNotices` exist). Currently returns `publicationGateStatus: "active_empty"` with empty content arrays and the 6 curriculum `stages`.
- `POST /api/ask` — enforces `application/json` (`415`), `8 KiB` streaming body limit (`413`), strict keys (`question`, optional `lessonId` in published lessons -> `400`), rate limits (`429`), timeouts (`502`), and field-grounded citation verification. Returns `503 unavailable` by default when Qaf retrieval is unconfigured.
- `POST /api/progress/sync` — P1 credential-free contract boundary (`application/json`, `32 KiB` streaming limit, max `100` records, rejects client-supplied `user_id`/`userId`, idempotent `(lessonId, lessonVersion)` merge, atomic batch semantics, and `reconcileProgressWithCatalog` outcomes). Returns `503 unavailable` by default unless configured with an injected `ProgressSyncRepository` + `PrincipalResolver` in local test harnesses.
- **Security & Proxy Boundaries:**
  - `trustProxyHeaders` defaults to `'none'` in `localServer.ts` (ignoring spoofed `X-Forwarded-For` / `CF-Connecting-IP` headers) and `'cloudflare'` in Worker edge handlers (`CF-Connecting-IP` only, never trusting raw `X-Forwarded-For` outside `'forwarded'`).
  - `X-Sabilo-Test-Scenario` (`rate_limited`, `upstream_failure`, `abstain`) is enabled ONLY in `localServer.ts` on `127.0.0.1` (`enableLocalTestScenarios: true`) and disabled unconditionally in the production entrypoint `worker/src/index.ts`.
  - CORS headers (`allowedCorsOrigins`) are an explicit browser convenience control for development and are never relied upon for authentication or authorization.
