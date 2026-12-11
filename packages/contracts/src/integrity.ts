import type { Exercise, Guide, Lesson, SourceRecord } from './types';

export const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

/**
 * Explicit list of claim-bearing fields included in the SHA-256 integrity seal.
 * Any change to these fields after human approval invalidates the seal and requires re-review.
 */
export const INTEGRITY_PROTECTED_FIELDS = {
  lesson: [
    'id',
    'slug',
    'version',
    'locale',
    'audience (sorted)',
    'title',
    'objective',
    'schoolScope',
    'steps (ordered: id, title, body, excerpt{label, arabic, transliteration, translation}, schoolNote)',
    'exercises (ordered by exerciseIds: id, lessonId, type, prompt, options{id, label, hint, feedback}, correctOptionId, takeaway, sourceIds)',
    'sources (unique referenced SourceRecords sorted by id: id, type, work, locator, translationAttribution, license, url, verificationStatus, verifiedBy, verifiedAt)',
    'reviewBinding (decision, approvedVersion)',
  ],
  guide: [
    'id',
    'slug',
    'category',
    'version',
    'title',
    'objective',
    'directAccess',
    'schoolScope',
    'steps (ordered: id, title, instruction, arabic, transliteration, translation, schoolScope)',
    'sourceIds (ordered)',
    'sources (unique referenced SourceRecords sorted by id: id, type, work, locator, translationAttribution, license, url, verificationStatus, verifiedBy, verifiedAt)',
    'reviewBinding (decision, approvedVersion)',
  ],
} as const;

/**
 * Explicitly non-claim presentation or post-approval lifecycle metadata excluded from the seal
 * so stage ordering updates or later withdrawal/supersession metadata do not corrupt historical hashes.
 */
export const INTEGRITY_EXCLUDED_PRESENTATION_FIELDS = [
  'status',
  'stageId',
  'author',
  'durationMinutes',
  'review.reviewerName',
  'review.reviewerRole',
  'review.reviewedAt',
  'review.notes',
  'review.approvedContentHash',
  'supersededByVersion',
  'withdrawnAt',
  'withdrawalReason',
  'correctionNote',
] as const;

/**
 * Deterministic recursive canonicalizer matching JSON semantics:
 * - Objects have lexicographically sorted keys and omit keys with `undefined` values.
 * - Arrays preserve order (callers sort explicitly only for unordered sets).
 */
export function canonicalizeForIntegrity(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => canonicalizeForIntegrity(entry));
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const prop = record[key];
      if (prop !== undefined) {
        sorted[key] = canonicalizeForIntegrity(prop);
      }
    }
    return sorted;
  }
  return value;
}

function canonicalSourcePayload(source: SourceRecord): Record<string, unknown> {
  return {
    id: source.id,
    type: source.type,
    work: source.work,
    locator: source.locator,
    translationAttribution: source.translationAttribution,
    license: source.license,
    url: source.url,
    verificationStatus: source.verificationStatus,
    verifiedBy: source.verifiedBy,
    verifiedAt: source.verifiedAt,
  };
}

function collectOrderedUniqueSources(
  sourceIds: readonly string[],
  sourcesById: ReadonlyMap<string, SourceRecord>,
): Array<Record<string, unknown>> {
  const uniqueIds = [...new Set(sourceIds)].sort();
  return uniqueIds.map((id) => {
    const src = sourcesById.get(id);
    if (!src) {
      return { id, missingSourceRecord: true };
    }
    return canonicalSourcePayload(src);
  });
}

/**
 * Builds the canonical object serialized before SHA-256 hashing a Lesson.
 */
export function buildLessonCanonicalPayload(
  lesson: Lesson,
  exercisesById: ReadonlyMap<string, Exercise>,
  sourcesById: ReadonlyMap<string, SourceRecord>,
): Record<string, unknown> {
  const exercises = lesson.exerciseIds.map((exId) => {
    const ex = exercisesById.get(exId);
    if (!ex) {
      return { id: exId, missingExerciseRecord: true };
    }
    return {
      id: ex.id,
      lessonId: ex.lessonId,
      type: ex.type,
      prompt: ex.prompt,
      options: ex.options.map((opt) => ({
        id: opt.id,
        label: opt.label,
        hint: opt.hint,
        feedback: opt.feedback,
      })),
      correctOptionId: ex.correctOptionId,
      takeaway: ex.takeaway,
      sourceIds: [...ex.sourceIds],
    };
  });

  const allSourceIds = [
    ...lesson.sourceIds,
    ...lesson.exerciseIds.flatMap((id) => exercisesById.get(id)?.sourceIds ?? []),
  ];

  return canonicalizeForIntegrity({
    kind: 'lesson',
    id: lesson.id,
    slug: lesson.slug,
    version: lesson.version,
    locale: lesson.locale,
    audience: [...lesson.audience].sort(),
    title: lesson.title,
    objective: lesson.objective,
    schoolScope: lesson.schoolScope,
    steps: lesson.steps.map((step) => ({
      id: step.id,
      title: step.title,
      body: [...step.body],
      excerpt: step.excerpt
        ? {
            label: step.excerpt.label,
            arabic: step.excerpt.arabic,
            transliteration: step.excerpt.transliteration,
            translation: step.excerpt.translation,
          }
        : undefined,
      schoolNote: step.schoolNote,
    })),
    exerciseIds: [...lesson.exerciseIds],
    exercises,
    sourceIds: [...lesson.sourceIds],
    sources: collectOrderedUniqueSources(allSourceIds, sourcesById),
    reviewBinding: {
      decision: lesson.review.decision,
      approvedVersion: lesson.review.approvedVersion,
    },
  }) as Record<string, unknown>;
}

/**
 * Builds the canonical object serialized before SHA-256 hashing a Guide.
 */
export function buildGuideCanonicalPayload(
  guide: Guide,
  sourcesById: ReadonlyMap<string, SourceRecord>,
): Record<string, unknown> {
  return canonicalizeForIntegrity({
    kind: 'guide',
    id: guide.id,
    slug: guide.slug,
    category: guide.category,
    version: guide.version,
    title: guide.title,
    objective: guide.objective,
    directAccess: guide.directAccess,
    schoolScope: guide.schoolScope,
    steps: guide.steps.map((step) => ({
      id: step.id,
      title: step.title,
      instruction: step.instruction,
      arabic: step.arabic,
      transliteration: step.transliteration,
      translation: step.translation,
      schoolScope: step.schoolScope,
    })),
    sourceIds: [...guide.sourceIds],
    sources: collectOrderedUniqueSources(guide.sourceIds, sourcesById),
    reviewBinding: {
      decision: guide.review.decision,
      approvedVersion: guide.review.approvedVersion,
    },
  }) as Record<string, unknown>;
}

async function sha256HexFromCanonical(payload: Record<string, unknown>): Promise<string> {
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeLessonIntegrityHash(
  lesson: Lesson,
  exercisesById: ReadonlyMap<string, Exercise>,
  sourcesById: ReadonlyMap<string, SourceRecord>,
): Promise<string> {
  return sha256HexFromCanonical(buildLessonCanonicalPayload(lesson, exercisesById, sourcesById));
}

export async function computeGuideIntegrityHash(
  guide: Guide,
  sourcesById: ReadonlyMap<string, SourceRecord>,
): Promise<string> {
  return sha256HexFromCanonical(buildGuideCanonicalPayload(guide, sourcesById));
}

export interface IntegritySealCheckResult {
  ok: boolean;
  computedHash: string;
  expectedHash?: string;
  reason?: string;
}

function evaluateSeal(
  recordedHash: string | undefined,
  computedHash: string,
  requireSeal: boolean,
): IntegritySealCheckResult {
  if (!recordedHash) {
    if (requireSeal) {
      return {
        ok: false,
        computedHash,
        reason: 'Missing approvedContentHash integrity seal.',
      };
    }
    return { ok: true, computedHash };
  }

  if (!SHA256_HEX_RE.test(recordedHash)) {
    return {
      ok: false,
      computedHash,
      expectedHash: recordedHash,
      reason: 'Malformed approvedContentHash integrity seal format.',
    };
  }

  if (recordedHash !== computedHash) {
    return {
      ok: false,
      computedHash,
      expectedHash: recordedHash,
      reason:
        'Integrity seal mismatch: claims, translations, exercises, school scope, or verified sources changed after approval.',
    };
  }

  return { ok: true, computedHash, expectedHash: recordedHash };
}

export async function verifyLessonIntegritySeal(
  lesson: Lesson,
  exercisesById: ReadonlyMap<string, Exercise>,
  sourcesById: ReadonlyMap<string, SourceRecord>,
  options: { requireSeal?: boolean } = {},
): Promise<IntegritySealCheckResult> {
  const computedHash = await computeLessonIntegrityHash(lesson, exercisesById, sourcesById);
  return evaluateSeal(lesson.review.approvedContentHash, computedHash, options.requireSeal ?? true);
}

export async function verifyGuideIntegritySeal(
  guide: Guide,
  sourcesById: ReadonlyMap<string, SourceRecord>,
  options: { requireSeal?: boolean } = {},
): Promise<IntegritySealCheckResult> {
  const computedHash = await computeGuideIntegrityHash(guide, sourcesById);
  return evaluateSeal(guide.review.approvedContentHash, computedHash, options.requireSeal ?? true);
}
