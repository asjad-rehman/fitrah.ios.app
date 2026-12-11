/**
 * Ask boundary delegating directly to @sabilo/contracts runtime validators.
 * Live Qaf retrieval is unconfigured in P0; Ask abstains safely when unavailable.
 */
import {
  API_ERROR_CODES,
  buildAskAbstentionResponse,
  validateApiErrorResponse as sharedValidateApiErrorResponse,
  validateAskRequest,
  validateAskSuccessResponse,
  verifyAskCitations,
  type ApiErrorCode,
  type ApiErrorResponse,
  type AskCitation,
  type AskRequest,
  type AskSuccessResponse,
  type SourceRecord,
} from '../../content/contracts';

export {
  API_ERROR_CODES,
  buildAskAbstentionResponse as buildAbstentionResponse,
  validateAskRequest,
  validateAskSuccessResponse,
  verifyAskCitations,
  type ApiErrorCode,
  type ApiErrorResponse,
  type AskCitation,
  type AskRequest,
  type AskSuccessResponse,
};

export type AskErrorCode = ApiErrorCode;
export type AskErrorResponse = ApiErrorResponse;

export function validateApiErrorResponse(
  raw: unknown,
): { ok: true; data: ApiErrorResponse } | { ok: false; message: string } {
  const result = sharedValidateApiErrorResponse(raw);
  if (!result.ok) {
    return {
      ok: false,
      message: result.issues.map((i) => `${i.path}: ${i.message}`).join(' | '),
    };
  }
  return { ok: true, data: result.data };
}

export function verifyResponseCitations(
  response: AskSuccessResponse,
  verifiedSourcesById: ReadonlyMap<string, SourceRecord>,
): { verified: boolean; abstention: AskSuccessResponse | null } {
  const check = verifyAskCitations(response, verifiedSourcesById);
  return {
    verified: check.verified,
    abstention: check.verified ? null : check.response,
  };
}

/**
 * Honest P0 client call: validates the request against @sabilo/contracts and returns a
 * typed 503 unavailable error because live source-grounded retrieval is not configured yet.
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
