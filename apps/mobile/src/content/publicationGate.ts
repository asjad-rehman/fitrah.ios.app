import {
  validateContentCatalogShape,
  type ContentCatalog,
  type Exercise,
  type Guide,
  type Lesson,
  type ReviewMetadata,
  type SourceRecord,
  type Stage,
} from './schema';

export interface PublicationCheckResult {
  allowed: boolean;
  reasons: string[];
}

export function hasValidHumanApproval(
  version: number,
  status: Lesson['status'],
  review: ReviewMetadata,
  sourceIds: string[],
  sourceMap: Map<string, SourceRecord>,
): PublicationCheckResult {
  const reasons: string[] = [];

  if (status !== 'published') {
    reasons.push(`Status is "${status}", must be "published"`);
  }
  if (review.decision !== 'approved') {
    reasons.push(`Review decision is "${review.decision}", must be "approved"`);
  }
  if (!review.reviewerName || !review.reviewerRole || !review.reviewedAt) {
    reasons.push('Missing reviewer identity, role, or review date');
  }
  if (review.approvedVersion !== version) {
    reasons.push('Approved version does not match item version');
  }
  if (sourceIds.length === 0) {
    reasons.push('At least one verified source record is required');
  }
  for (const sourceId of sourceIds) {
    const src = sourceMap.get(sourceId);
    if (!src) {
      reasons.push(`Missing source record "${sourceId}"`);
    } else if (
      src.verificationStatus !== 'verified' ||
      src.type === 'editorial_placeholder' ||
      !src.verifiedBy ||
      !src.verifiedAt
    ) {
      reasons.push(`Source "${sourceId}" is not human-verified`);
    }
  }

  return { allowed: reasons.length === 0, reasons };
}

/**
 * Validates raw catalog data at runtime and rejects broken foreign keys, duplicate IDs,
 * or invalid published entries.
 */
export function parseAndValidateCatalog(raw: unknown): ContentCatalog {
  const catalog = validateContentCatalogShape(raw);

  const stageIds = new Set<string>();
  for (const stage of catalog.stages) {
    if (stageIds.has(stage.id)) throw new Error(`Duplicate stage id "${stage.id}"`);
    stageIds.add(stage.id);
  }

  const sourceMap = new Map<string, SourceRecord>();
  for (const src of catalog.sources) {
    if (sourceMap.has(src.id)) throw new Error(`Duplicate source id "${src.id}"`);
    sourceMap.set(src.id, src);
  }

  const exerciseMap = new Map<string, Exercise>();
  for (const ex of catalog.exercises) {
    if (exerciseMap.has(ex.id)) throw new Error(`Duplicate exercise id "${ex.id}"`);
    exerciseMap.set(ex.id, ex);
  }

  const lessonIds = new Set<string>();
  const lessonSlugs = new Set<string>();
  for (const lesson of catalog.lessons) {
    if (lessonIds.has(lesson.id)) throw new Error(`Duplicate lesson id "${lesson.id}"`);
    if (lessonSlugs.has(lesson.slug)) throw new Error(`Duplicate lesson slug "${lesson.slug}"`);
    lessonIds.add(lesson.id);
    lessonSlugs.add(lesson.slug);

    if (!stageIds.has(lesson.stageId)) {
      throw new Error(`Lesson "${lesson.id}" references unknown stage "${lesson.stageId}"`);
    }
    for (const exId of lesson.exerciseIds) {
      const ex = exerciseMap.get(exId);
      if (!ex) {
        throw new Error(`Lesson "${lesson.id}" references missing exercise "${exId}"`);
      }
      if (ex.lessonId !== lesson.id) {
        throw new Error(`Exercise "${exId}" lessonId mismatch for "${lesson.id}"`);
      }
      if (!ex.options.some((o) => o.id === ex.correctOptionId)) {
        throw new Error(`Exercise "${exId}" correctOptionId does not match any option`);
      }
      for (const srcId of ex.sourceIds) {
        if (!sourceMap.has(srcId)) {
          throw new Error(`Exercise "${exId}" references missing source "${srcId}"`);
        }
      }
    }
    for (const srcId of lesson.sourceIds) {
      if (!sourceMap.has(srcId)) {
        throw new Error(`Lesson "${lesson.id}" references missing source "${srcId}"`);
      }
    }
    if (lesson.status === 'published') {
      const check = hasValidHumanApproval(
        lesson.version,
        lesson.status,
        lesson.review,
        [
          ...lesson.sourceIds,
          ...lesson.exerciseIds.flatMap((id) => exerciseMap.get(id)?.sourceIds ?? []),
        ],
        sourceMap,
      );
      if (!check.allowed) {
        throw new Error(
          `Published lesson "${lesson.id}" failed publication gate: ${check.reasons.join('; ')}`,
        );
      }
    }
  }

  const guideIds = new Set<string>();
  const guideSlugs = new Set<string>();
  for (const guide of catalog.guides) {
    if (guideIds.has(guide.id)) throw new Error(`Duplicate guide id "${guide.id}"`);
    if (guideSlugs.has(guide.slug)) throw new Error(`Duplicate guide slug "${guide.slug}"`);
    guideIds.add(guide.id);
    guideSlugs.add(guide.slug);

    for (const srcId of guide.sourceIds) {
      if (!sourceMap.has(srcId)) {
        throw new Error(`Guide "${guide.id}" references missing source "${srcId}"`);
      }
    }
    if (guide.status === 'published') {
      const check = hasValidHumanApproval(
        guide.version,
        guide.status,
        guide.review,
        guide.sourceIds,
        sourceMap,
      );
      if (!check.allowed) {
        throw new Error(
          `Published guide "${guide.id}" failed publication gate: ${check.reasons.join('; ')}`,
        );
      }
    }
  }

  return catalog;
}

export interface PublishedCatalogView {
  stages: Stage[];
  lessons: Lesson[];
  guides: Guide[];
  exercisesById: Map<string, Exercise>;
  sourcesById: Map<string, SourceRecord>;
}

/**
 * Authoritative public query: strictly excludes drafts, withdrawn, superseded, and unreviewed items.
 */
export function getPublishedCatalog(catalog: ContentCatalog): PublishedCatalogView {
  const sourceMap = new Map(catalog.sources.map((s) => [s.id, s]));
  const exerciseMap = new Map(catalog.exercises.map((e) => [e.id, e]));

  const publishedLessons = catalog.lessons.filter(
    (lesson) =>
      hasValidHumanApproval(
        lesson.version,
        lesson.status,
        lesson.review,
        [
          ...lesson.sourceIds,
          ...lesson.exerciseIds.flatMap((id) => exerciseMap.get(id)?.sourceIds ?? []),
        ],
        sourceMap,
      ).allowed,
  );

  const publishedGuides = catalog.guides.filter(
    (guide) =>
      hasValidHumanApproval(guide.version, guide.status, guide.review, guide.sourceIds, sourceMap)
        .allowed,
  );

  const publishedExerciseIds = new Set(publishedLessons.flatMap((lesson) => lesson.exerciseIds));
  const exercisesById = new Map(
    [...publishedExerciseIds]
      .map((id) => exerciseMap.get(id))
      .filter((exercise): exercise is Exercise => exercise !== undefined)
      .map((exercise) => [exercise.id, exercise] as const),
  );
  const publishedSourceIds = new Set([
    ...publishedLessons.flatMap((lesson) => lesson.sourceIds),
    ...publishedGuides.flatMap((guide) => guide.sourceIds),
    ...[...exercisesById.values()].flatMap((exercise) => exercise.sourceIds),
  ]);
  const sourcesById = new Map(
    [...publishedSourceIds]
      .map((id) => sourceMap.get(id))
      .filter((source): source is SourceRecord => source !== undefined)
      .map((source) => [source.id, source] as const),
  );

  return {
    stages: [...catalog.stages].sort((a, b) => a.order - b.order),
    lessons: publishedLessons,
    guides: publishedGuides,
    exercisesById,
    sourcesById,
  };
}

/**
 * Non-authoritative sandbox query for opt-in review and product testing only.
 * Never use for authoritative public guidance.
 */
export function getDraftSandboxCatalog(catalog: ContentCatalog): PublishedCatalogView {
  const sourceMap = new Map(catalog.sources.map((s) => [s.id, s]));
  const exercisesById = new Map(catalog.exercises.map((e) => [e.id, e]));

  return {
    stages: [...catalog.stages].sort((a, b) => a.order - b.order),
    lessons: catalog.lessons.filter((l) => l.status !== 'withdrawn' && l.status !== 'superseded'),
    guides: catalog.guides.filter((g) => g.status !== 'withdrawn' && g.status !== 'superseded'),
    exercisesById,
    sourcesById: sourceMap,
  };
}
