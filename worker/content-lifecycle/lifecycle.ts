export type LifecycleStatus =
  | 'draft'
  | 'source_checked'
  | 'scholarly_review'
  | 'approved'
  | 'published'
  | 'withdrawn'
  | 'superseded';

export interface LifecycleItem {
  id: string;
  version: number;
  status: LifecycleStatus;
  title: string;
  objective: string;
  schoolScope: string;
  sourceIds: string[];
  /** Canonical representation of claims, steps, translations, and exercises. */
  religiousPayload: unknown;
  review: {
    decision: 'pending' | 'approved' | 'changes_requested' | 'withdrawn';
    reviewerName?: string;
    reviewerRole?: string;
    reviewedAt?: string;
    approvedVersion?: number;
    approvedContentHash?: string;
  };
}

export interface LifecycleSource {
  id: string;
  type: 'quran' | 'hadith' | 'scholarly' | 'editorial_placeholder';
  work: string;
  locator: string;
  translationAttribution?: string;
  license: string;
  verificationStatus: 'verified' | 'pending_verification';
  verifiedBy?: string;
  verifiedAt?: string;
}

const ALLOWED_TRANSITIONS: Record<LifecycleStatus, readonly LifecycleStatus[]> = {
  draft: ['source_checked', 'withdrawn'],
  source_checked: ['draft', 'scholarly_review', 'withdrawn'],
  scholarly_review: ['draft', 'source_checked', 'approved', 'withdrawn'],
  approved: ['published', 'draft', 'withdrawn', 'superseded'],
  published: ['withdrawn', 'superseded'],
  withdrawn: [],
  superseded: [],
};

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Computes a deterministic SHA-256 integrity hash over all religious claims,
 * steps, translations, school scope, and source IDs using Web Crypto.
 */
export async function computeContentIntegrityHash(item: LifecycleItem): Promise<string> {
  const canonical = JSON.stringify(
    sortKeysDeep({
      id: item.id,
      version: item.version,
      title: item.title,
      objective: item.objective,
      schoolScope: item.schoolScope,
      sourceIds: [...item.sourceIds].sort(),
      religiousPayload: item.religiousPayload,
    }),
  );

  const bytes = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface TransitionCheckResult {
  allowed: boolean;
  reasons: string[];
}

/**
 * Enforces docs/CONTENT_POLICY.md lifecycle transitions and seals published items
 * against silent post-approval modifications via SHA-256 content hash verification.
 */
export async function validateLifecycleTransition(
  item: LifecycleItem,
  nextStatus: LifecycleStatus,
  sourcesById: ReadonlyMap<string, LifecycleSource>,
): Promise<TransitionCheckResult> {
  const reasons: string[] = [];

  if (!ALLOWED_TRANSITIONS[item.status].includes(nextStatus)) {
    reasons.push(`Transition from "${item.status}" to "${nextStatus}" is not permitted.`);
  }

  if (nextStatus === 'source_checked' || nextStatus === 'scholarly_review') {
    if (item.sourceIds.length === 0) {
      reasons.push('At least one source record is required.');
    }
    for (const srcId of item.sourceIds) {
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
  }

  if (nextStatus === 'approved' || nextStatus === 'published') {
    if (item.review.decision !== 'approved') {
      reasons.push('Human review decision must be "approved".');
    }
    if (!item.review.reviewerName || !item.review.reviewerRole || !item.review.reviewedAt) {
      reasons.push('Reviewer identity, role, and timestamp are required.');
    }
    if (item.review.approvedVersion !== item.version) {
      reasons.push('Approved version does not match item version.');
    }
    if (item.sourceIds.length === 0) {
      reasons.push('At least one verified source record is required.');
    }
    for (const srcId of item.sourceIds) {
      const src = sourcesById.get(srcId);
      if (!src || src.verificationStatus !== 'verified' || src.type === 'editorial_placeholder') {
        reasons.push(`Source "${srcId}" must be human-verified prior to approval.`);
      }
    }

    const currentHash = await computeContentIntegrityHash(item);
    if (!item.review.approvedContentHash) {
      reasons.push('approvedContentHash seal is required for approved/published content.');
    } else if (item.review.approvedContentHash !== currentHash) {
      reasons.push(
        'Content hash mismatch: claims, translations, or sources changed after human approval.',
      );
    }
  }

  return { allowed: reasons.length === 0, reasons };
}

export interface ReviewReadinessEntry {
  id: string;
  version: number;
  status: LifecycleStatus;
  readyForScholarlyReview: boolean;
  blockers: string[];
  integrityHash: string;
}

/**
 * Generates a checklist for qualified human reviewers showing exactly which
 * sources, attributions, or approval fields remain incomplete.
 */
export async function buildReviewReadinessReport(
  items: LifecycleItem[],
  sourcesById: ReadonlyMap<string, LifecycleSource>,
): Promise<ReviewReadinessEntry[]> {
  const entries: ReviewReadinessEntry[] = [];

  for (const item of items) {
    const blockers: string[] = [];

    if (item.sourceIds.length === 0) {
      blockers.push('No source records linked.');
    }
    for (const srcId of item.sourceIds) {
      const src = sourcesById.get(srcId);
      if (!src) {
        blockers.push(`Missing source "${srcId}".`);
      } else {
        if (src.type === 'editorial_placeholder' || src.verificationStatus !== 'verified') {
          blockers.push(`Source "${srcId}" pending human verification.`);
        }
        if ((src.type === 'quran' || src.type === 'hadith') && !src.translationAttribution) {
          blockers.push(`Source "${srcId}" missing translation attribution.`);
        }
      }
    }
    if (item.review.decision !== 'approved') {
      blockers.push(`Human scholarly review decision is "${item.review.decision}".`);
    }

    const integrityHash = await computeContentIntegrityHash(item);
    entries.push({
      id: item.id,
      version: item.version,
      status: item.status,
      readyForScholarlyReview: blockers.filter((b) => !b.includes('decision')).length === 0,
      blockers,
      integrityHash,
    });
  }

  return entries;
}
