import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  buildAskAbstentionResponse,
  parseContentCatalog,
  projectPublishedCatalog,
  validateAskRequest,
  validateAskSuccessResponse,
  verifyAskCitations,
  type ApiErrorCode,
  type ApiErrorResponse,
  type AskRequest,
  type AskSuccessResponse,
  type ContentCatalog,
  type PublishedCatalogResponse,
} from '../../packages/contracts/src';
import { FixedWindowRateLimiter, type RateLimiter } from './rateLimit';

export const DEFAULT_MAX_ASK_BODY_BYTES = 8 * 1024;
export const DEFAULT_ASK_TIMEOUT_MS = 5_000;

export interface AskRetriever {
  retrieve(request: AskRequest, signal: AbortSignal): Promise<AskSuccessResponse | null>;
}

export interface WorkerAppOptions {
  catalog?: ContentCatalog;
  askRetriever?: AskRetriever | null;
  rateLimiter?: RateLimiter;
  maxAskBodyBytes?: number;
  askTimeoutMs?: number;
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

function getClientKey(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim().length > 0) return cfIp.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded && forwarded.trim().length > 0) {
    return forwarded.split(',')[0]!.trim() || 'unknown';
  }
  return 'local-client';
}

function isJsonContentType(headerValue: string | null): boolean {
  if (!headerValue) return false;
  const mediaType = headerValue.split(';')[0]!.trim().toLowerCase();
  return mediaType === 'application/json' || mediaType === 'application/problem+json';
}

async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; status: 413 }> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413 };
    }
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    return { ok: false, status: 413 };
  }

  return {
    ok: true,
    text: new TextDecoder().decode(buffer),
  };
}

/**
 * Credential-free Sabilo Worker Fetch handler.
 * - Exposes only qualified-human-approved published content on GET /api/catalog.
 * - Enforces strict request/response validation, rate limits, timeouts, and citation
 *   abstention on POST /api/ask without logging raw user questions.
 */
export function createWorkerApp(options: WorkerAppOptions = {}) {
  const validatedCatalog = parseContentCatalog(options.catalog ?? SAMPLE_DRAFT_CATALOG);
  const askRetriever = options.askRetriever ?? null;
  const rateLimiter =
    options.rateLimiter ?? new FixedWindowRateLimiter({ maxRequests: 20, windowMs: 60_000 });
  const maxAskBodyBytes = options.maxAskBodyBytes ?? DEFAULT_MAX_ASK_BODY_BYTES;
  const askTimeoutMs = options.askTimeoutMs ?? DEFAULT_ASK_TIMEOUT_MS;
  const now = options.now ?? (() => new Date());
  const generateRequestId = options.generateRequestId ?? defaultRequestId;

  function buildPublishedCatalog(): PublishedCatalogResponse {
    return projectPublishedCatalog(validatedCatalog, now().toISOString());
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

    const limit = rateLimiter.check(getClientKey(request), now().getTime());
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

    const published = buildPublishedCatalog();
    const publishedLessonIds = new Set(published.lessons.map((l) => l.id));
    const validatedRequest = validateAskRequest(parsedJson, publishedLessonIds);
    if (!validatedRequest.ok) {
      return errorResponse(400, 'invalid_request', validatedRequest.error.error.message, requestId);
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

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), askTimeoutMs);

    try {
      const candidate = await askRetriever.retrieve(validatedRequest.data, controller.signal);
      clearTimeout(timer);

      if (!candidate) {
        return jsonResponse(
          buildAskAbstentionResponse('No verified source retrieval result matched the question.'),
          200,
          { 'Cache-Control': 'no-store' },
        );
      }

      const verifiedSourceIds = new Set(published.sources.map((s) => s.id));
      const citationCheck = verifyAskCitations(candidate, verifiedSourceIds);
      const finalPayload = citationCheck.verified ? citationCheck.response : citationCheck.response;

      const outputCheck = validateAskSuccessResponse(
        finalPayload,
        citationCheck.verified ? verifiedSourceIds : undefined,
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
      clearTimeout(timer);
      return errorResponse(
        502,
        'upstream_failure',
        'Source retrieval failed or timed out. Core lessons and Practice guides remain available.',
        requestId,
      );
    }
  }

  return {
    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);
      const requestId = generateRequestId();

      if (url.pathname === '/api/health') {
        if (request.method !== 'GET') {
          return errorResponse(405, 'method_not_allowed', 'Use GET for /api/health.', requestId);
        }
        const published = buildPublishedCatalog();
        return jsonResponse(
          {
            status: 'ok',
            contractVersion: CONTRACT_VERSION,
            publicationGateStatus: published.publicationGateStatus,
            publishedLessonCount: published.lessons.length,
            publishedGuideCount: published.guides.length,
            askConfigured: Boolean(askRetriever),
          },
          200,
          { 'Cache-Control': 'no-store' },
        );
      }

      if (url.pathname === '/api/catalog') {
        if (request.method !== 'GET') {
          return errorResponse(405, 'method_not_allowed', 'Use GET for /api/catalog.', requestId);
        }
        return jsonResponse(buildPublishedCatalog(), 200, {
          'Cache-Control': 'public, max-age=60',
        });
      }

      if (url.pathname === '/api/ask') {
        if (request.method !== 'POST') {
          return errorResponse(405, 'method_not_allowed', 'Use POST for /api/ask.', requestId);
        }
        return handleAsk(request, requestId);
      }

      return errorResponse(404, 'invalid_request', `Unknown route "${url.pathname}".`, requestId);
    },
  };
}
