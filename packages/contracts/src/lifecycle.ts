import {
  computeGuideIntegrityHash,
  computeLessonIntegrityHash,
  verifyGuideIntegritySeal,
  verifyLessonIntegritySeal,
} from './integrity';
import { checkHumanApproval, type PublicationCheckResult } from './publicationGate';
import {
  CONTRACT_VERSION,
  type ContentCatalog,
  type ContentStatus,
  type Exercise,
  type Guide,
  type Lesson,
  type PublishedCatalogResponse,
  type SourceRecord,
  type WithdrawnContentNotice,
} from './types';

export const LIFECYCLE_ACTOR_ROLES = [
  'author_editor',
  'source_verifier',
  'scholarly_reviewer',
  'publisher_gate',
  'governance_withdrawer',
] as const;

export type LifecycleActorRole = (typeof LIFECYCLE_ACTOR_ROLES)[number];

/**
 * Single authoritative state-transition graph aligned with docs/CONTENT_POLICY.md:
 *   draft -> source_checked -> scholarly_review -> approved -> published -> withdrawn | superseded
 *
 * Claim-changing edits on pre-published states must return cleanly to `draft` with approval cleared.
 * Published versions never revert in place to `draft` or `approved`; revisions create a new version,
 * and removals transition forward to `withdrawn` or `superseded` (both terminal for that version).
 */
export const ALLOWED_CONTENT_TRANSITIONS: Record<ContentStatus, readonly ContentStatus[]> = {
  draft: ['source_checked', 'withdrawn'],
  source_checked: ['draft', 'scholarly_review', 'withdrawn'],
  scholarly_review: ['draft', 'source_checked', 'approved', 'withdrawn'],
  approved: ['draft', 'published', 'withdrawn', 'superseded'],
  published: ['withdrawn', 'superseded'],
  withdrawn: [],
  superseded: [],
};

/**
 * Actors permitted to initiate each lifecycle transition in the local editorial workflow.
 */
export const CONTENT_TRANSITION_ACTORS: Record<string, readonly LifecycleActorRole[]> = {
  'draft->source_checked': ['author_editor', 'source_verifier'],
  'draft->withdrawn': ['author_editor', 'scholarly_reviewer', 'governance_withdrawer'],
  'source_checked->draft': ['author_editor', 'source_verifier'],
  'source_checked->scholarly_review': ['source_verifier'],
  'source_checked->withdrawn': ['scholarly_reviewer', 'governance_withdrawer'],
  'scholarly_review->draft': ['author_editor', 'scholarly_reviewer'],
  'scholarly_review->source_checked': ['source_verifier', 'scholarly_reviewer'],
  'scholarly_review->approved': ['scholarly_reviewer'],
  'scholarly_review->withdrawn': ['scholarly_reviewer', 'governance_withdrawer'],
  'approved->draft': ['author_editor'],
  'approved->published': ['scholarly_reviewer', 'publisher_gate'],
  'approved->withdrawn': ['scholarly_reviewer', 'governance_withdrawer'],
  'approved->superseded': ['scholarly_reviewer', 'publisher_gate'],
  'published->withdrawn': ['scholarly_reviewer', 'governance_withdrawer'],
  'published->superseded': ['scholarly_reviewer', 'publisher_gate'],
};

export interface TransitionValidationInput {
  itemType: 'lesson' | 'guide';
  item: Lesson | Guide;
  nextStatus: ContentStatus;
  actor: LifecycleActorRole;
  sourcesById: ReadonlyMap<string, SourceRecord>;
  exercisesById?: ReadonlyMap<string, Exercise>;
  sameSlugItems?: ReadonlyArray<Lesson | Guide>;
  /** Set true when the transition accompanies an edit to any claim, translation, step, exercise, or source. */
  claimChanged?: boolean;
}

export interface TransitionCheckResult {
  allowed: boolean;
  reasons: string[];
  computedIntegrityHash?: string;
}

/**
 * Returns a copy of an editable pre-published item reset to `draft` with any prior
 * review approval and integrity seal invalidated after a claim-changing edit.
 * Throws if called on `published`, `withdrawn`, or `superseded` versions (which require a new version).
 */
export function resetApprovalAfterClaimEdit<T extends Lesson | Guide>(
  item: T,
  editReason?: string,
): T {
  if (item.status === 'published' || item.status === 'withdrawn' || item.status === 'superseded') {
    throw new Error(
      `Cannot edit claims in-place for "${item.id}" v${item.version} in status "${item.status}"; create a new incremented version instead.`,
    );
  }
  return {
    ...item,
    status: 'draft',
    review: {
      decision: 'pending',
      ...(editReason ? { notes: editReason } : {}),
    },
  };
}

function collectItemSourceIds(
  itemType: 'lesson' | 'guide',
  item: Lesson | Guide,
  exercisesById: ReadonlyMap<string, Exercise>,
): string[] {
  if (itemType === 'guide') {
    return [...item.sourceIds];
  }
  const lesson = item as Lesson;
  return [
    ...lesson.sourceIds,
    ...lesson.exerciseIds.flatMap((exId) => exercisesById.get(exId)?.sourceIds ?? []),
  ];
}

function checkVerifiedSources(
  sourceIds: readonly string[],
  sourcesById: ReadonlyMap<string, SourceRecord>,
): string[] {
  const reasons: string[] = [];
  if (sourceIds.length === 0) {
    reasons.push('At least one verified source record is required.');
    return reasons;
  }

  for (const srcId of new Set(sourceIds)) {
    const src = sourcesById.get(srcId);
    if (!src) {
      reasons.push(`Missing source record "${srcId}".`);
    } else if (
      src.verificationStatus !== 'verified' ||
      src.type === 'editorial_placeholder' ||
      !src.verifiedBy ||
      !src.verifiedAt
    ) {
      reasons.push(`Source "${srcId}" is not human-verified.`);
    }
  }
  return reasons;
}

/**
 * Authoritative lifecycle transition check combining role permissions, source verification,
 * claim-edit invalidation, school-scope continuity, supersession/withdrawal rules,
 * and SHA-256 approvedContentHash verification.
 */
export async function validateContentTransition(
  input: TransitionValidationInput,
): Promise<TransitionCheckResult> {
  const {
    itemType,
    item,
    nextStatus,
    actor,
    sourcesById,
    exercisesById = new Map<string, Exercise>(),
    sameSlugItems = [],
    claimChanged = false,
  } = input;

  const reasons: string[] = [];
  const edge = `${item.status}->${nextStatus}`;

  if (!ALLOWED_CONTENT_TRANSITIONS[item.status].includes(nextStatus)) {
    reasons.push(`Transition "${edge}" is not permitted by content lifecycle rules.`);
  } else {
    const allowedActors = CONTENT_TRANSITION_ACTORS[edge] ?? [];
    if (!allowedActors.includes(actor)) {
      reasons.push(`Actor "${actor}" is not permitted to perform "${edge}".`);
    }
  }

  if (claimChanged && nextStatus !== 'draft') {
    reasons.push(
      `Claim-changing edits require resetting to "draft" and re-reviewing rather than transitioning to "${nextStatus}".`,
    );
  }

  const allSourceIds = collectItemSourceIds(itemType, item, exercisesById);

  if (nextStatus === 'source_checked' || nextStatus === 'scholarly_review') {
    reasons.push(...checkVerifiedSources(allSourceIds, sourcesById));

    if (itemType === 'lesson') {
      const lesson = item as Lesson;
      for (const exId of lesson.exerciseIds) {
        const ex = exercisesById.get(exId);
        if (!ex) {
          reasons.push(`Lesson "${lesson.id}" references missing exercise "${exId}".`);
        } else if (ex.lessonId !== lesson.id) {
          reasons.push(`Exercise "${exId}" does not belong to lesson "${lesson.id}".`);
        }
      }
    }
  }

  let computedIntegrityHash: string | undefined;

  if (nextStatus === 'approved' || nextStatus === 'published') {
    if (item.review.decision !== 'approved') {
      reasons.push(`Human review decision is "${item.review.decision}", must be "approved".`);
    }
    if (!item.review.reviewerName || !item.review.reviewerRole || !item.review.reviewedAt) {
      reasons.push('Reviewer identity, role, and review date are required.');
    }
    if (item.review.approvedVersion !== item.version) {
      reasons.push(
        `Approved version (${String(item.review.approvedVersion)}) does not match item version (${item.version}).`,
      );
    }

    reasons.push(...checkVerifiedSources(allSourceIds, sourcesById));

    const sealResult =
      itemType === 'lesson'
        ? await verifyLessonIntegritySeal(item as Lesson, exercisesById, sourcesById, {
            requireSeal: true,
          })
        : await verifyGuideIntegritySeal(item as Guide, sourcesById, { requireSeal: true });
    computedIntegrityHash = sealResult.computedHash;
    if (!sealResult.ok && sealResult.reason) {
      reasons.push(sealResult.reason);
    }

    if (nextStatus === 'published') {
      const otherPublished = sameSlugItems.filter(
        (candidate) =>
          candidate.slug === item.slug &&
          candidate.id !== item.id &&
          candidate.status === 'published',
      );
      if (otherPublished.length > 0) {
        reasons.push(
          `Slug "${item.slug}" already has an active published version; supersede or withdraw it before publishing v${item.version}.`,
        );
      }
    }
  }

  if (nextStatus === 'withdrawn') {
    if (item.review.decision !== 'withdrawn') {
      reasons.push('Withdrawn items must record review.decision = "withdrawn".');
    }
    if (!item.withdrawnAt) {
      reasons.push('Withdrawn items must record a withdrawnAt ISO-8601 timestamp.');
    }
    if (!item.withdrawalReason || item.withdrawalReason.trim().length === 0) {
      reasons.push(
        'Withdrawn items must record a withdrawalReason without repeating false claims.',
      );
    }
  }

  if (nextStatus === 'superseded') {
    if (typeof item.supersededByVersion !== 'number' || item.supersededByVersion <= item.version) {
      reasons.push(
        `Superseded item "${item.id}" must reference supersededByVersion > ${item.version}.`,
      );
    } else {
      const replacement = sameSlugItems.find(
        (candidate) =>
          candidate.slug === item.slug && candidate.version === item.supersededByVersion,
      );
      if (!replacement) {
        reasons.push(
          `Superseded item "${item.id}" points to missing version ${item.supersededByVersion} for slug "${item.slug}".`,
        );
      } else {
        if (replacement.status !== 'approved' && replacement.status !== 'published') {
          reasons.push(
            `Replacement version ${replacement.version} must be "approved" or "published", not "${replacement.status}".`,
          );
        }
        if (
          replacement.schoolScope !== item.schoolScope &&
          (!item.correctionNote || !item.correctionNote.toLowerCase().includes('scope'))
        ) {
          reasons.push(
            `Replacement v${replacement.version} alters schoolScope ("${item.schoolScope}" -> "${replacement.schoolScope}"); preserve schoolScope or document the scope change in correctionNote.`,
          );
        }
      }
    }
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    ...(computedIntegrityHash ? { computedIntegrityHash } : {}),
  };
}

export async function verifyPublishableLesson(
  lesson: Lesson,
  exercisesById: ReadonlyMap<string, Exercise>,
  sourcesById: ReadonlyMap<string, SourceRecord>,
  options: { requireIntegritySeal?: boolean } = {},
): Promise<PublicationCheckResult & { computedHash: string }> {
  const allSourceIds = [
    ...lesson.sourceIds,
    ...lesson.exerciseIds.flatMap((id) => exercisesById.get(id)?.sourceIds ?? []),
  ];
  const approval = checkHumanApproval(
    lesson.version,
    lesson.status,
    lesson.review,
    allSourceIds,
    sourcesById,
  );
  const seal = await verifyLessonIntegritySeal(lesson, exercisesById, sourcesById, {
    requireSeal: options.requireIntegritySeal ?? true,
  });

  const reasons = [...approval.reasons];
  if (!seal.ok && seal.reason) {
    reasons.push(seal.reason);
  }
  return {
    allowed: reasons.length === 0,
    reasons,
    computedHash: seal.computedHash,
  };
}

export async function verifyPublishableGuide(
  guide: Guide,
  sourcesById: ReadonlyMap<string, SourceRecord>,
  options: { requireIntegritySeal?: boolean } = {},
): Promise<PublicationCheckResult & { computedHash: string }> {
  const approval = checkHumanApproval(
    guide.version,
    guide.status,
    guide.review,
    guide.sourceIds,
    sourcesById,
  );
  const seal = await verifyGuideIntegritySeal(guide, sourcesById, {
    requireSeal: options.requireIntegritySeal ?? true,
  });

  const reasons = [...approval.reasons];
  if (!seal.ok && seal.reason) {
    reasons.push(seal.reason);
  }
  return {
    allowed: reasons.length === 0,
    reasons,
    computedHash: seal.computedHash,
  };
}

export interface ExcludedPublicationItem {
  contentType: 'lesson' | 'guide';
  id: string;
  slug: string;
  version: number;
  status: ContentStatus;
  reasons: string[];
  computedHash: string;
}

/**
 * Single authoritative verified public catalog projection.
 * Enforces both checkHumanApproval and SHA-256 approvedContentHash integrity verification.
 */
export async function projectPublishedCatalogVerified(
  catalog: ContentCatalog,
  generatedAt: string = new Date().toISOString(),
  options: { requireIntegritySeal?: boolean } = {},
): Promise<{
  catalog: PublishedCatalogResponse;
  excluded: ExcludedPublicationItem[];
}> {
  const requireIntegritySeal = options.requireIntegritySeal ?? true;
  const sourceMap = new Map(catalog.sources.map((s) => [s.id, s]));
  const exerciseMap = new Map(catalog.exercises.map((e) => [e.id, e]));

  const publishedLessons: Lesson[] = [];
  const publishedGuides: Guide[] = [];
  const excluded: ExcludedPublicationItem[] = [];

  for (const lesson of catalog.lessons) {
    const check = await verifyPublishableLesson(lesson, exerciseMap, sourceMap, {
      requireIntegritySeal,
    });
    if (check.allowed) {
      publishedLessons.push(lesson);
    } else {
      excluded.push({
        contentType: 'lesson',
        id: lesson.id,
        slug: lesson.slug,
        version: lesson.version,
        status: lesson.status,
        reasons: check.reasons,
        computedHash: check.computedHash,
      });
    }
  }

  for (const guide of catalog.guides) {
    const check = await verifyPublishableGuide(guide, sourceMap, {
      requireIntegritySeal,
    });
    if (check.allowed) {
      publishedGuides.push(guide);
    } else {
      excluded.push({
        contentType: 'guide',
        id: guide.id,
        slug: guide.slug,
        version: guide.version,
        status: guide.status,
        reasons: check.reasons,
        computedHash: check.computedHash,
      });
    }
  }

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
    catalog: {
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
    },
    excluded,
  };
}

export interface LifecycleReadinessEntry {
  contentType: 'lesson' | 'guide';
  id: string;
  slug: string;
  version: number;
  status: ContentStatus;
  readyForScholarlyReview: boolean;
  publishable: boolean;
  blockers: string[];
  computedIntegrityHash: string;
}

/**
 * Generates an editorial & scholarly readiness checklist over all catalog lessons and guides,
 * surfacing missing attributions, unverified sources, stale approvals, or seal mismatches.
 */
export async function buildLifecycleReadinessReport(
  catalog: ContentCatalog,
): Promise<LifecycleReadinessEntry[]> {
  const sourceMap = new Map(catalog.sources.map((s) => [s.id, s]));
  const exerciseMap = new Map(catalog.exercises.map((e) => [e.id, e]));
  const entries: LifecycleReadinessEntry[] = [];

  for (const lesson of catalog.lessons) {
    const allSourceIds = [
      ...lesson.sourceIds,
      ...lesson.exerciseIds.flatMap((id) => exerciseMap.get(id)?.sourceIds ?? []),
    ];
    const blockers = checkVerifiedSources(allSourceIds, sourceMap);

    for (const srcId of new Set(allSourceIds)) {
      const src = sourceMap.get(srcId);
      if (src && (src.type === 'quran' || src.type === 'hadith') && !src.translationAttribution) {
        blockers.push(`Source "${srcId}" missing translationAttribution.`);
      }
    }

    const readyForScholarlyReview = blockers.length === 0;
    const computedIntegrityHash = await computeLessonIntegrityHash(lesson, exerciseMap, sourceMap);

    if (lesson.review.decision !== 'approved') {
      blockers.push(`Human scholarly review decision is "${lesson.review.decision}".`);
    } else {
      if (lesson.review.approvedVersion !== lesson.version) {
        blockers.push(
          `Stale approval metadata: approvedVersion (${String(lesson.review.approvedVersion)}) !== version (${lesson.version}).`,
        );
      }
      const seal = await verifyLessonIntegritySeal(lesson, exerciseMap, sourceMap, {
        requireSeal: true,
      });
      if (!seal.ok && seal.reason) {
        blockers.push(seal.reason);
      }
    }

    const publishable = lesson.status === 'published' && blockers.length === 0;
    entries.push({
      contentType: 'lesson',
      id: lesson.id,
      slug: lesson.slug,
      version: lesson.version,
      status: lesson.status,
      readyForScholarlyReview,
      publishable,
      blockers,
      computedIntegrityHash,
    });
  }

  for (const guide of catalog.guides) {
    const blockers = checkVerifiedSources(guide.sourceIds, sourceMap);

    for (const srcId of new Set(guide.sourceIds)) {
      const src = sourceMap.get(srcId);
      if (src && (src.type === 'quran' || src.type === 'hadith') && !src.translationAttribution) {
        blockers.push(`Source "${srcId}" missing translationAttribution.`);
      }
    }

    const readyForScholarlyReview = blockers.length === 0;
    const computedIntegrityHash = await computeGuideIntegrityHash(guide, sourceMap);

    if (guide.review.decision !== 'approved') {
      blockers.push(`Human scholarly review decision is "${guide.review.decision}".`);
    } else {
      if (guide.review.approvedVersion !== guide.version) {
        blockers.push(
          `Stale approval metadata: approvedVersion (${String(guide.review.approvedVersion)}) !== version (${guide.version}).`,
        );
      }
      const seal = await verifyGuideIntegritySeal(guide, sourceMap, {
        requireSeal: true,
      });
      if (!seal.ok && seal.reason) {
        blockers.push(seal.reason);
      }
    }

    const publishable = guide.status === 'published' && blockers.length === 0;
    entries.push({
      contentType: 'guide',
      id: guide.id,
      slug: guide.slug,
      version: guide.version,
      status: guide.status,
      readyForScholarlyReview,
      publishable,
      blockers,
      computedIntegrityHash,
    });
  }

  return entries;
}
