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
- Start local HTTP API server on `http://127.0.0.1:8787` (with CORS and local Ask test scenarios):
  `npm run backend:dev`
- Run backend contract, worker, ingestion, revision, and PostgreSQL 16 RLS tests:
  `npm run test:backend`

## Endpoints (`http://127.0.0.1:8787`)

- `GET /api/health` — returns `contractVersion`, `publicationGateStatus`, published counts, and `askConfigured: false`.
- `GET /api/catalog` — returns `PublishedCatalogResponse` (`contractVersion: "1.1.0"`). Currently returns `publicationGateStatus: "active_empty"` with `lessons: []`, `guides: []`, `exercises: []`, `sources: []`, `withdrawnNotices: []`, and the 6 curriculum `stages`.
- `POST /api/ask` — enforces `application/json` (`415`), `8 KiB` streaming body limit (`413`), strict keys (`question`, optional `lessonId` in published lessons -> `400`), rate limits (`429`), timeouts (`502`), and field-grounded citation verification. Returns `503 unavailable` by default when Qaf retrieval is unconfigured.
- `POST /api/progress/sync` — P1 credential-free contract boundary (`application/json`, `32 KiB` streaming limit, max `100` records, rejects client-supplied `user_id`/`userId`, idempotent `(lessonId, lessonVersion)` merge, atomic batch semantics, and `reconcileProgressWithCatalog` outcomes). Returns `503 unavailable` by default unless configured with an injected `ProgressSyncRepository` + `PrincipalResolver` in local test harnesses.
- **Local harness test headers on `POST /api/ask`** (enabled only in `localServer.ts` on `127.0.0.1`, disabled in production Worker):
  - `X-Sabilo-Test-Scenario: rate_limited` -> `429` (`Retry-After: 30`)
  - `X-Sabilo-Test-Scenario: upstream_failure` -> `502`
  - `X-Sabilo-Test-Scenario: abstain` -> `200` abstention (`citations: []`, non-null `uncertainty`)
