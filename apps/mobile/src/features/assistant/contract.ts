/**
 * Local typed boundary matching docs/API.md for optional P1 POST /api/ask.
 * Live Qaf retrieval is unconfigured in P0; Ask abstains safely when unavailable.
 */

export interface AskRequest {
  question: string;
  lessonId?: string;
}

export interface AskCitation {
  sourceId: string;
  locator: string;
  title: string;
  url?: string;
}

export interface AskSuccessResponse {
  answer: string;
  citations: AskCitation[];
  uncertainty: string | null;
}

export type AskErrorCode =
  | 'invalid_request'
  | 'rate_limited'
  | 'unavailable'
  | 'upstream_failure';

export interface AskErrorResponse {
  error: {
    code: AskErrorCode;
    message: string;
    requestId?: string;
  };
}

export function validateAskRequest(
  raw: unknown,
  publishedLessonIds: Set<string>,
): { ok: true; data: AskRequest } | { ok: false; status: 400; error: AskErrorResponse } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {
      ok: false,
      status: 400,
      error: { error: { code: 'invalid_request', message: 'Malformed ask request.' } },
    };
  }

  const obj = raw as Record<string, unknown>;
  const allowedKeys = new Set(['question', 'lessonId']);
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.has(key)) {
      return {
        ok: false,
        status: 400,
        error: { error: { code: 'invalid_request', message: `Unknown field "${key}".` } },
      };
    }
  }

  if (typeof obj.question !== 'string') {
    return {
      ok: false,
      status: 400,
      error: {
        error: { code: 'invalid_request', message: 'Question must be between 1 and 1000 characters.' },
      },
    };
  }

  const trimmed = obj.question.trim();
  if (trimmed.length < 1 || trimmed.length > 1000) {
    return {
      ok: false,
      status: 400,
      error: {
        error: { code: 'invalid_request', message: 'Question must be between 1 and 1000 characters.' },
      },
    };
  }

  let lessonId: string | undefined;
  if (obj.lessonId !== undefined) {
    if (typeof obj.lessonId !== 'string' || !obj.lessonId.trim()) {
      return {
        ok: false,
        status: 400,
        error: {
          error: { code: 'invalid_request', message: 'lessonId must be a non-empty string.' },
        },
      };
    }
    if (!publishedLessonIds.has(obj.lessonId)) {
      return {
        ok: false,
        status: 400,
        error: {
          error: { code: 'invalid_request', message: 'lessonId must reference a published lesson.' },
        },
      };
    }
    lessonId = obj.lessonId;
  }

  return { ok: true, data: lessonId ? { question: trimmed, lessonId } : { question: trimmed } };
}

export function buildAbstentionResponse(reason: string): AskSuccessResponse {
  return {
    answer:
      'I cannot provide a verified source-grounded answer for this question right now. Please consult the reviewed lessons or a qualified scholar for personal rulings.',
    citations: [],
    uncertainty: reason,
  };
}

export function verifyResponseCitations(
  response: AskSuccessResponse,
  verifiedSourceIds: Set<string>,
): { verified: boolean; abstention: AskSuccessResponse | null } {
  const validCitations = response.citations.filter((c) => verifiedSourceIds.has(c.sourceId));
  if (validCitations.length === 0 || validCitations.length !== response.citations.length) {
    return {
      verified: false,
      abstention: buildAbstentionResponse(
        'Retrieval could not verify every citation against a human-reviewed source record.',
      ),
    };
  }
  return { verified: true, abstention: null };
}

/**
 * Honest P0 client call: validates the request against docs/API.md and returns a typed
 * 503 unavailable error because live source-grounded retrieval is not configured yet.
 */
export function submitAskOfflineUnavailable(
  raw: unknown,
  publishedLessonIds: Set<string>,
): { ok: false; status: 400 | 503; error: AskErrorResponse } {
  const validated = validateAskRequest(raw, publishedLessonIds);
  if (!validated.ok) return validated;
  return {
    ok: false,
    status: 503,
    error: {
      error: {
        code: 'unavailable',
        message:
          'Source-grounded Ask is not configured yet. No answer or citation will be invented while retrieval is offline.',
      },
    },
  };
}
