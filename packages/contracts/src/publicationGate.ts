import {
  CONTRACT_VERSION,
  type ContentCatalog,
  type ContentStatus,
  type Exercise,
  type Guide,
  type Lesson,
  type PublishedCatalogResponse,
  type ReviewMetadata,
  type SourceRecord,
  type Stage,
  type WithdrawnContentNotice,
} from './types';

export interface PublicationCheckResult {
  allowed: boolean;
  reasons: string[];
}

export interface CatalogIndex {
  stages: Stage[];
  lessons: Lesson[];
  guides: Guide[];
  exercisesById: Map<string, Exercise>;
  sourcesById: Map<string, SourceRecord>;
}

/**
 * Verifies every requirement in docs/CONTENT_POLICY.md before an item may appear
 * in any authoritative public catalog or API response.
 */
export function checkHumanApproval(
  version: number,
  status: ContentStatus,
  review: ReviewMetadata,
  sourceIds: string[],
  sourceMap: ReadonlyMap<string, SourceRecord>,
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
 * Authoritative public projection: strictly excludes drafts, withdrawn,
 * superseded, and unreviewed items along with any unreferenced exercises or sources.
 */
export function projectPublishedCatalog(
  catalog: ContentCatalog,
  generatedAt: string = new Date().toISOString(),
): PublishedCatalogResponse {
  const sourceMap = new Map(catalog.sources.map((s) => [s.id, s]));
  const exerciseMap = new Map(catalog.exercises.map((e) => [e.id, e]));

  const publishedLessons = catalog.lessons.filter(
    (lesson) =>
      checkHumanApproval(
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
      checkHumanApproval(guide.version, guide.status, guide.review, guide.sourceIds, sourceMap)
        .allowed,
  );

  const publishedExerciseIds = new Set(publishedLessons.flatMap((lesson) => lesson.exerciseIds));
  const publishedExercises = [...publishedExerciseIds]
    .map((id) => exerciseMap.get(id))
    .filter((exercise): exercise is Exercise => exercise !== undefined);

  const publishedSourceIds = new Set([
    ...publishedLessons.flatMap((lesson) => lesson.sourceIds),
    ...publishedGuides.flatMap((guide) => guide.sourceIds),
    ...publishedExercises.flatMap((exercise) => exercise.sourceIds),
  ]);
  const publishedSources = [...publishedSourceIds]
    .map((id) => sourceMap.get(id))
    .filter((source): source is SourceRecord => source !== undefined);

  const withdrawnNotices: WithdrawnContentNotice[] = [
    ...catalog.lessons
      .filter((l) => l.status === 'withdrawn' || l.status === 'superseded')
      .map((l): WithdrawnContentNotice => ({
        contentType: 'lesson',
        id: l.id,
        slug: l.slug,
        version: l.version,
        status: l.status === 'superseded' ? 'superseded' : 'withdrawn',
        ...(l.supersededByVersion !== undefined
          ? { supersededByVersion: l.supersededByVersion }
          : {}),
        ...(l.withdrawnAt ? { withdrawnAt: l.withdrawnAt } : {}),
        ...(l.withdrawalReason ? { reason: l.withdrawalReason } : {}),
        ...(l.correctionNote ? { correctionNote: l.correctionNote } : {}),
      })),
    ...catalog.guides
      .filter((g) => g.status === 'withdrawn' || g.status === 'superseded')
      .map((g): WithdrawnContentNotice => ({
        contentType: 'guide',
        id: g.id,
        slug: g.slug,
        version: g.version,
        status: g.status === 'superseded' ? 'superseded' : 'withdrawn',
        ...(g.supersededByVersion !== undefined
          ? { supersededByVersion: g.supersededByVersion }
          : {}),
        ...(g.withdrawnAt ? { withdrawnAt: g.withdrawnAt } : {}),
        ...(g.withdrawalReason ? { reason: g.withdrawalReason } : {}),
        ...(g.correctionNote ? { correctionNote: g.correctionNote } : {}),
      })),
  ];

  return {
    contractVersion: CONTRACT_VERSION,
    generatedAt,
    publicationGateStatus:
      publishedLessons.length > 0 || publishedGuides.length > 0
        ? 'published_available'
        : 'active_empty',
    stages: [...catalog.stages].sort((a, b) => a.order - b.order),
    lessons: publishedLessons,
    guides: publishedGuides,
    exercises: publishedExercises,
    sources: publishedSources,
    withdrawnNotices,
  };
}

/**
 * Non-authoritative projection for explicit opt-in draft review sandboxes only.
 * Never expose in authoritative public API responses.
 */
export function projectDraftSandboxCatalog(catalog: ContentCatalog): CatalogIndex {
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

export function indexCatalogResponse(response: PublishedCatalogResponse): CatalogIndex {
  return {
    stages: [...response.stages].sort((a, b) => a.order - b.order),
    lessons: response.lessons,
    guides: response.guides,
    exercisesById: new Map(response.exercises.map((e) => [e.id, e] as const)),
    sourcesById: new Map(response.sources.map((s) => [s.id, s] as const)),
  };
}
