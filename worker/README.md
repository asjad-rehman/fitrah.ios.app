# Sabilo Backend Worker & Local Harness

Credential-free backend service implementing the `docs/API.md` contracts using `@sabilo/contracts`.

## Local commands (from repository root, Node 22)

- Validate authoritative catalog projection (asserts 0 unreviewed drafts leak):
  `npm run backend:catalog-check`
- Start local HTTP API server on `http://127.0.0.1:8787`:
  `npm run backend:dev`
- Run backend contract, worker, and migration tests:
  `npm run test:backend`

## Endpoints

- `GET /api/health` — returns `contractVersion`, `publicationGateStatus`, published counts, and `askConfigured: false`.
- `GET /api/catalog` — returns `PublishedCatalogResponse` (`contractVersion: "1.0.0"`). Currently returns `publicationGateStatus: "active_empty"` with `lessons: []`, `guides: []`, `exercises: []`, `sources: []`, and the 6 curriculum `stages`.
- `POST /api/ask` — enforces `application/json`, `8 KiB` max body, strict keys (`question`, optional `lessonId` in published lessons), rate limits, timeouts, and citation verification. Returns `503 unavailable` when Qaf retrieval is not configured.
