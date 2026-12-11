import { z } from 'zod';

/**
 * Local typed boundary matching docs/API.md for optional P1 POST /api/ask.
 * Live Qaf retrieval is unconfigured in P0; Ask abstains safely when unavailable.
 */
export const AskRequestSchema = z
  .object({
    question: z
      .string()
      .transform((s) => s.trim())
      .refine((s) => s.length >= 1 && s.length <= 1000, {
        message: 'Question must be between 1 and 1000 characters.',
      }),
    lessonId: z.string().min(1).optional(),
  })
  .strict();

export type AskRequest = z.infer<typeof AskRequestSchema>;

export const AskCitationSchema = z.object({
  sourceId: z.string().min(1),
  locator: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url().optional(),
});

export type AskCitation = z.infer<typeof AskCitationSchema>;

export const AskSuccessSchema = z
  .object({
    answer: z.string().min(1),
    citations: z.array(AskCitationSchema),
    uncertainty: z.string().nullable(),
  })
  .refine(
    (data) =>
      data.citations.length > 0 || (data.uncertainty !== null && data.uncertainty.length > 0),
    {
      message: 'Uncited answers must abstain with a non-null uncertainty message.',
    },
  );

export type AskSuccessResponse = z.infer<typeof AskSuccessSchema>;

export const AskErrorCodeSchema = z.enum([
  'invalid_request',
  'rate_limited',
  'unavailable',
  'upstream_failure',
]);

export const AskErrorSchema = z.object({
  error: z.object({
    code: AskErrorCodeSchema,
    message: z.string().min(1),
    requestId: z.string().optional(),
  }),
});

export type AskErrorResponse = z.infer<typeof AskErrorSchema>;

export function validateAskRequest(
  raw: unknown,
  publishedLessonIds: Set<string>,
): { ok: true; data: AskRequest } | { ok: false; status: 400; error: AskErrorResponse } {
  const parsed = AskRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: {
        error: {
          code: 'invalid_request',
          message: parsed.error.issues[0]?.message ?? 'Malformed ask request.',
        },
      },
    };
  }

  if (parsed.data.lessonId && !publishedLessonIds.has(parsed.data.lessonId)) {
    return {
      ok: false,
      status: 400,
      error: {
        error: {
          code: 'invalid_request',
          message: 'lessonId must reference a published lesson.',
        },
      },
    };
  }

  return { ok: true, data: parsed.data };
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

export function buildAbstentionResponse(reason: string): AskSuccessResponse {
  return {
    answer:
      'I cannot provide a verified source-grounded answer for this question right now. Please consult the reviewed lessons or a qualified scholar for personal rulings.',
    citations: [],
    uncertainty: reason,
  };
}
