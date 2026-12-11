import {
  CONTRACT_VERSION,
  MAX_PROGRESS_SYNC_BODY_BYTES,
  PROGRESS_SYNC_SCHEMA_VERSION,
  SAMPLE_DRAFT_CATALOG,
  buildAskAbstentionResponse,
  canonicalizeForIntegrity,
  deduplicateProgressRecords,
  parseContentCatalog,
  projectPublishedCatalogVerified,
  reconcileProgressWithCatalog,
  validateAskRequest,
  validateAskSuccessResponse,
  validateProgressSyncRequest,
  validateProgressSyncResponse,
  verifyAskCitations,
  type ApiErrorCode,
  type ApiErrorResponse,
  type AskRequest,
  type AskSuccessResponse,
  type ContentCatalog,
  type PublishedCatalogResponse,
  type SourceRecord,
} from '../../packages/contracts/src';
import type { PrincipalResolver, ProgressSyncRepository } from './progressSync';
import { FixedWindowRateLimiter, type RateLimiter } from './rateLimit';

export const DEFAULT_MAX_ASK_BODY_BYTES = 8 * 1024;
export const DEFAULT_ASK_TIMEOUT_MS = 5_000;

export interface AskRetriever {
  retrieve(request: AskRequest, signal: AbortSignal): Promise<AskSuccessResponse | null>;
}

export type TrustProxyHeadersMode = 'none' | 'cloudflare' | 'forwarded';

export interface WorkerAppOptions {
  catalog?: ContentCatalog;
  /** Optional non-authoritative draft catalog used only to classify `draft_sandbox` records in reconciliation (never exposed on GET /api/catalog). */
  draftReconciliationCatalog?: ContentCatalog;
  askRetriever?: AskRetriever | null;
  progressSyncRepository?: ProgressSyncRepository | null;
  principalResolver?: PrincipalResolver | null;
  rateLimiter?: RateLimiter;
  maxAskBodyBytes?: number;
  maxProgressSyncBodyBytes?: number;
  askTimeoutMs?: number;
  enableLocalTestScenarios?: boolean;
  /** Controls which forwarding headers rate limiting trusts (default 'cloudflare' on Workers; localServer defaults to 'none'). */
  trustProxyHeaders?: TrustProxyHeadersMode;
  /** Optional explicit CORS origin allowlist. Omit for non-CORS Worker responses or set ['*'] in local harness only. */
  allowedCorsOrigins?: readonly string[];
  /** Catalog Cache-Control max-age in seconds when no active withdrawal notices are present (default 60). */
  catalogMaxAgeSeconds?: number;
  /** When true, published items without approvedContentHash are excluded (mismatched hashes are always excluded). */
  requireIntegritySeal?: boolean;
  now?: () => Date;
  generateRequestId?: () => string;
}

function defaultRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Math.random().toString(36).slice(2, 12)}`;
}

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Sabilo-Contract-Version': CONTRACT_VERSION,
      ...extraHeaders,
    },
  });
}

function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  requestId: string,
  extraHeaders: Record<string, string> = {},
): Response {
  const payload: ApiErrorResponse = {
    error: {
      code,
      message,
      requestId,
    },
  };
  return jsonResponse(payload, status, {
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
}

function getClientKey(request: Request, trustMode: TrustProxyHeadersMode): string {
  if (trustMode === 'none') {
    return 'direct-socket-client';
  }
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim().length > 0) return cfIp.trim();
  if (trustMode === 'forwarded') {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded && forwarded.trim().length > 0) {
      return forwarded.split(',')[0]!.trim() || 'unknown';
    }
  }
  return 'unattributed-client';
}

async function computeCatalogETag(catalog: PublishedCatalogResponse): Promise<string> {
  const { generatedAt: _ignoredTs, ...substantive } = catalog;
  void _ignoredTs;
  const canonical = JSON.stringify(canonicalizeForIntegrity(substantive));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `"sabilo-${hex}"`;
}

function buildCorsHeaders(
  request: Request,
  allowedOrigins?: readonly string[],
): Record<string, string> {
  if (!allowedOrigins || allowedOrigins.length === 0) {
    return {};
  }
  const requestOrigin = request.headers.get('origin');
  const headers: Record<string, string> = {
    Vary: 'Origin',
  };
  if (allowedOrigins.includes('*')) {
    headers['Access-Control-Allow-Origin'] = '*';
  } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    headers['Access-Control-Allow-Origin'] = requestOrigin;
  } else {
    return headers;
  }
  headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Sabilo-Test-Scenario';
  headers['Access-Control-Max-Age'] = '600';
  return headers;
}

function isJsonContentType(headerValue: string | null): boolean {
  if (!headerValue) return false;
  const mediaType = headerValue.split(';')[0]!.trim().toLowerCase();
  return mediaType === 'application/json' || mediaType === 'application/problem+json';
}

/**
 * Reads an untrusted request body by streaming chunks and canceling immediately
 * if the byte cap is exceeded, avoiding unbounded memory buffering.
 */
async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; status: 413 }> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      if (request.body) {
        await request.body.cancel().catch(() => {});
      }
      return { ok: false, status: 413 };
    }
  }

  if (!request.body) {
    return { ok: true, text: '' };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let totalBytes = 0;
  let text = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      if (totalBytes + value.byteLength > maxBytes) {
        await reader.cancel('Payload exceeds max byte limit').catch(() => {});
        return { ok: false, status: 413 };
      }

      totalBytes += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }

    text += decoder.decode();
    return { ok: true, text };
  } finally {
    reader.releaseLock();
  }
}

async function retrieveWithHardTimeout(
  retriever: AskRetriever,
  request: AskRequest,
  timeoutMs: number,
): Promise<AskSuccessResponse | null> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const retrievePromise = Promise.resolve().then(() =>
    retriever.retrieve(request, controller.signal),
  );
  // Prevent unhandled rejection if a slow retriever rejects after timeout wins the race.
  retrievePromise.catch(() => {});

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('Ask retrieval timed out'));
    }, timeoutMs);
  });

  try {
    return await Promise.race([retrievePromise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Credential-free Sabilo Worker Fetch handler.
 * - Exposes only qualified-human-approved published content on GET /api/catalog.
 * - Enforces streaming body limits, strict request/response validation, rate limits,
 *   hard timeouts, and field-grounded citation verification on POST /api/ask without
 *   logging raw user questions.
 */
export function createWorkerApp(options: WorkerAppOptions = {}) {
  const validatedCatalog = parseContentCatalog(options.catalog ?? SAMPLE_DRAFT_CATALOG);
  const askRetriever = options.askRetriever ?? null;
  const progressSyncRepository = options.progressSyncRepository ?? null;
  const principalResolver = options.principalResolver ?? null;
  const draftReconciliationCatalog = options.draftReconciliationCatalog ?? validatedCatalog;
  const rateLimiter =
    options.rateLimiter ?? new FixedWindowRateLimiter({ maxRequests: 20, windowMs: 60_000 });
  const maxAskBodyBytes = options.maxAskBodyBytes ?? DEFAULT_MAX_ASK_BODY_BYTES;
  const maxProgressSyncBodyBytes = options.maxProgressSyncBodyBytes ?? MAX_PROGRESS_SYNC_BODY_BYTES;
  const askTimeoutMs = options.askTimeoutMs ?? DEFAULT_ASK_TIMEOUT_MS;
  const enableLocalTestScenarios = options.enableLocalTestScenarios ?? false;
  const trustProxyHeaders: TrustProxyHeadersMode = options.trustProxyHeaders ?? 'cloudflare';
  const allowedCorsOrigins = options.allowedCorsOrigins;
  const catalogMaxAgeSeconds = options.catalogMaxAgeSeconds ?? 60;
  const requireIntegritySeal = options.requireIntegritySeal ?? false;
  const now = options.now ?? (() => new Date());
  const generateRequestId = options.generateRequestId ?? defaultRequestId;

  async function buildPublishedCatalog(): Promise<PublishedCatalogResponse> {
    const result = await projectPublishedCatalogVerified(validatedCatalog, now().toISOString(), {
      requireIntegritySeal,
    });
    return result.catalog;
  }

  async function handleAsk(request: Request, requestId: string): Promise<Response> {
    if (!isJsonContentType(request.headers.get('content-type'))) {
      return errorResponse(
        415,
        'unsupported_media_type',
        'Content-Type must be application/json.',
        requestId,
      );
    }

    const limit = rateLimiter.check(getClientKey(request, trustProxyHeaders), now().getTime());
    if (!limit.allowed) {
      return errorResponse(
        429,
        'rate_limited',
        'Too many questions in a short period. Please wait a moment before trying again.',
        requestId,
        { 'Retry-After': String(limit.retryAfterSeconds) },
      );
    }

    const bodyRead = await readBoundedText(request, maxAskBodyBytes);
    if (!bodyRead.ok) {
      return errorResponse(
        413,
        'payload_too_large',
        `Request body exceeds ${maxAskBodyBytes} bytes.`,
        requestId,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(bodyRead.text);
    } catch {
      return errorResponse(400, 'invalid_request', 'Malformed JSON request body.', requestId);
    }

    const published = await buildPublishedCatalog();
    const publishedLessonIds = new Set(published.lessons.map((l) => l.id));
    const validatedRequest = validateAskRequest(parsedJson, publishedLessonIds);
    if (!validatedRequest.ok) {
      return errorResponse(400, 'invalid_request', validatedRequest.error.error.message, requestId);
    }

    // Optional credential-free scenario simulation for local mobile adapter tests only.
    if (enableLocalTestScenarios) {
      const scenario = request.headers.get('x-sabilo-test-scenario')?.trim().toLowerCase();
      if (scenario === 'rate_limited') {
        return errorResponse(
          429,
          'rate_limited',
          'Simulated rate limit for local adapter testing.',
          requestId,
          { 'Retry-After': '30' },
        );
      }
      if (scenario === 'upstream_failure') {
        return errorResponse(
          502,
          'upstream_failure',
          'Simulated upstream failure for local adapter testing.',
          requestId,
        );
      }
      if (scenario === 'abstain') {
        return jsonResponse(
          buildAskAbstentionResponse(
            'Simulated abstention: no verified published source matched this test query.',
          ),
          200,
          { 'Cache-Control': 'no-store' },
        );
      }
    }

    // Do not fabricate or call live third-party providers without verified integration/approval.
    if (!askRetriever) {
      return errorResponse(
        503,
        'unavailable',
        'Ask is currently unavailable because verified source retrieval is not configured.',
        requestId,
      );
    }

    try {
      const candidate = await retrieveWithHardTimeout(
        askRetriever,
        validatedRequest.data,
        askTimeoutMs,
      );

      if (!candidate) {
        return jsonResponse(
          buildAskAbstentionResponse('No verified source retrieval result matched the question.'),
          200,
          { 'Cache-Control': 'no-store' },
        );
      }

      const verifiedSourcesById = new Map<string, SourceRecord>(
        published.sources.map((s) => [s.id, s] as const),
      );
      const citationCheck = verifyAskCitations(candidate, verifiedSourcesById);
      const finalPayload = citationCheck.response;

      const outputCheck = validateAskSuccessResponse(
        finalPayload,
        citationCheck.verified ? verifiedSourcesById : undefined,
      );
      if (!outputCheck.ok) {
        return jsonResponse(
          buildAskAbstentionResponse(
            'Retrieved output did not pass citation verification and was withheld.',
          ),
          200,
          { 'Cache-Control': 'no-store' },
        );
      }

      return jsonResponse(outputCheck.data, 200, { 'Cache-Control': 'no-store' });
    } catch {
      return errorResponse(
        502,
        'upstream_failure',
        'Source retrieval failed or timed out. Core lessons and Practice guides remain available.',
        requestId,
      );
    }
  }

  async function handleProgressSync(request: Request, requestId: string): Promise<Response> {
    if (!progressSyncRepository || !principalResolver) {
      return errorResponse(
        503,
        'unavailable',
        'Account progress sync is not enabled yet. Local guest progress remains safely saved on your device.',
        requestId,
      );
    }

    if (!isJsonContentType(request.headers.get('content-type'))) {
      return errorResponse(
        415,
        'unsupported_media_type',
        'Content-Type must be application/json.',
        requestId,
      );
    }

    const limit = rateLimiter.check(
      `progress:${getClientKey(request, trustProxyHeaders)}`,
      now().getTime(),
    );
    if (!limit.allowed) {
      return errorResponse(
        429,
        'rate_limited',
        'Too many progress sync requests in a short period. Please retry shortly.',
        requestId,
        { 'Retry-After': String(limit.retryAfterSeconds) },
      );
    }

    const principal = await principalResolver(request).catch(() => null);
    if (!principal || !principal.userId || principal.userId.trim().length === 0) {
      return errorResponse(
        401,
        'unauthorized',
        'Authentication is required to sync progress.',
        requestId,
        { 'WWW-Authenticate': 'Bearer' },
      );
    }

    const bodyRead = await readBoundedText(request, maxProgressSyncBodyBytes);
    if (!bodyRead.ok) {
      return errorResponse(
        413,
        'payload_too_large',
        `Request body exceeds ${maxProgressSyncBodyBytes} bytes.`,
        requestId,
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(bodyRead.text);
    } catch {
      return errorResponse(400, 'invalid_request', 'Malformed JSON request body.', requestId);
    }

    const validatedReq = validateProgressSyncRequest(parsedJson);
    if (!validatedReq.ok) {
      return errorResponse(
        400,
        'invalid_request',
        validatedReq.issues.map((i) => `${i.path}: ${i.message}`).join(' | '),
        requestId,
      );
    }

    const deduplicatedInput = deduplicateProgressRecords(validatedReq.data.records);

    try {
      const mergedRecords = await progressSyncRepository.syncProgressBatch(
        principal.userId,
        deduplicatedInput,
      );
      const published = await buildPublishedCatalog();
      const reconciliation = reconcileProgressWithCatalog(mergedRecords, published, {
        draftCatalog: draftReconciliationCatalog,
      });

      const payload = {
        schemaVersion: PROGRESS_SYNC_SCHEMA_VERSION,
        contractVersion: CONTRACT_VERSION,
        syncedAt: now().toISOString(),
        atomicBatch: true as const,
        resetBehavior: 'local_only_no_remote_delete' as const,
        deduplicatedInputCount: deduplicatedInput.length,
        acceptedCount: mergedRecords.length,
        records: mergedRecords,
        reconciliation,
      };

      const validOut = validateProgressSyncResponse(payload);
      if (!validOut.ok) {
        return errorResponse(
          502,
          'upstream_failure',
          'Progress sync response failed contract validation.',
          requestId,
        );
      }

      return jsonResponse(validOut.data, 200, { 'Cache-Control': 'no-store' });
    } catch {
      return errorResponse(
        502,
        'upstream_failure',
        'Progress could not be persisted cleanly; no partial changes were saved. Please retry.',
        requestId,
      );
    }
  }

  function withCors(response: Response, request: Request): Response {
    const cors = buildCorsHeaders(request, allowedCorsOrigins);
    const entries = Object.entries(cors);
    if (entries.length === 0) return response;
    const headers = new Headers(response.headers);
    for (const [key, value] of entries) {
      headers.set(key, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return {
    async fetch(request: Request): Promise<Response> {
      const requestId = generateRequestId();
      let url: URL;
      try {
        url = new URL(request.url);
      } catch {
        return withCors(
          errorResponse(400, 'invalid_request', 'Malformed request URL.', requestId),
          request,
        );
      }

      if (request.method === 'OPTIONS') {
        const cors = buildCorsHeaders(request, allowedCorsOrigins);
        return new Response(null, {
          status: 204,
          headers: {
            'X-Content-Type-Options': 'nosniff',
            'X-Sabilo-Contract-Version': CONTRACT_VERSION,
            ...cors,
          },
        });
      }

      if (url.pathname === '/api/health') {
        if (request.method !== 'GET') {
          return withCors(
            errorResponse(405, 'method_not_allowed', 'Use GET for /api/health.', requestId),
            request,
          );
        }
        const published = await buildPublishedCatalog();
        return withCors(
          jsonResponse(
            {
              status: 'ok',
              contractVersion: CONTRACT_VERSION,
              publicationGateStatus: published.publicationGateStatus,
              publishedLessonCount: published.lessons.length,
              publishedGuideCount: published.guides.length,
              askConfigured: Boolean(askRetriever),
              progressSyncConfigured: Boolean(progressSyncRepository && principalResolver),
            },
            200,
            { 'Cache-Control': 'no-store' },
          ),
          request,
        );
      }

      if (url.pathname === '/api/catalog') {
        if (request.method !== 'GET') {
          return withCors(
            errorResponse(405, 'method_not_allowed', 'Use GET for /api/catalog.', requestId),
            request,
          );
        }
        const published = await buildPublishedCatalog();
        const etag = await computeCatalogETag(published);
        const hasWithdrawals = (published.withdrawnNotices?.length ?? 0) > 0;
        const effectiveMaxAge = hasWithdrawals
          ? Math.min(catalogMaxAgeSeconds, 15)
          : catalogMaxAgeSeconds;
        const cacheControl = `public, max-age=${effectiveMaxAge}, must-revalidate`;

        if (request.headers.get('if-none-match') === etag) {
          return withCors(
            new Response(null, {
              status: 304,
              headers: {
                ETag: etag,
                'Cache-Control': cacheControl,
                'X-Content-Type-Options': 'nosniff',
                'X-Sabilo-Contract-Version': CONTRACT_VERSION,
              },
            }),
            request,
          );
        }

        return withCors(
          jsonResponse(published, 200, {
            ETag: etag,
            'Cache-Control': cacheControl,
          }),
          request,
        );
      }

      if (url.pathname === '/api/ask') {
        if (request.method !== 'POST') {
          return withCors(
            errorResponse(405, 'method_not_allowed', 'Use POST for /api/ask.', requestId),
            request,
          );
        }
        return withCors(await handleAsk(request, requestId), request);
      }

      if (url.pathname === '/api/progress/sync') {
        if (request.method !== 'POST') {
          return withCors(
            errorResponse(405, 'method_not_allowed', 'Use POST for /api/progress/sync.', requestId),
            request,
          );
        }
        return withCors(await handleProgressSync(request, requestId), request);
      }

      return withCors(
        errorResponse(404, 'invalid_request', `Unknown route "${url.pathname}".`, requestId),
        request,
      );
    },
  };
}
