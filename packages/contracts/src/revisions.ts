import type { CatalogIndex } from './publicationGate';
import type {
  ContentCatalog,
  LessonProgressRecord,
  PublishedCatalogResponse,
  ReconciledProgressEntry,
  ReconciledProgressState,
  WithdrawnContentNotice,
} from './types';

export type { ReconciledProgressEntry, ReconciledProgressState };

export interface RevisionValidationIssue {
  path: string;
  message: string;
}

/**
 * Enforces safe content revision and withdrawal rules across catalog versions:
 * - At most one active `published` version per lesson or guide slug.
 * - `superseded` items must point to an existing newer `supersededByVersion > version` of the same slug.
 * - `withdrawn` items must have `review.decision === 'withdrawn'` and `withdrawnAt`.
 */
export function validateCatalogRevisions(catalog: ContentCatalog): RevisionValidationIssue[] {
  const issues: RevisionValidationIssue[] = [];

  const checkGroup = <
    T extends {
      id: string;
      slug: string;
      version: number;
      status: string;
      schoolScope: string;
      supersededByVersion?: number;
      withdrawnAt?: string;
      correctionNote?: string;
      review: { decision: string };
    },
  >(
    items: T[],
    label: 'lessons' | 'guides',
  ) => {
    const bySlug = new Map<string, Array<{ item: T; index: number }>>();
    items.forEach((item, index) => {
      const list = bySlug.get(item.slug) ?? [];
      list.push({ item, index });
      bySlug.set(item.slug, list);
    });

    for (const [slug, group] of bySlug.entries()) {
      const published = group.filter((g) => g.item.status === 'published');
      if (published.length > 1) {
        issues.push({
          path: label,
          message: `Slug "${slug}" has ${published.length} simultaneous published versions; only one published version per slug is allowed.`,
        });
      }

      const versions = new Map<number, T>();
      for (const entry of group) {
        versions.set(entry.item.version, entry.item);
      }

      for (const { item, index } of group) {
        if (item.status === 'superseded') {
          if (
            typeof item.supersededByVersion !== 'number' ||
            item.supersededByVersion <= item.version
          ) {
            issues.push({
              path: `${label}[${index}].supersededByVersion`,
              message: `Superseded ${label.slice(0, -1)} "${item.id}" must specify supersededByVersion > ${item.version}.`,
            });
          } else {
            const replacement = versions.get(item.supersededByVersion);
            if (!replacement) {
              issues.push({
                path: `${label}[${index}].supersededByVersion`,
                message: `Superseded ${label.slice(0, -1)} "${item.id}" points to missing version ${item.supersededByVersion} for slug "${slug}".`,
              });
            } else if (
              replacement.status === 'draft' ||
              replacement.status === 'source_checked' ||
              replacement.status === 'scholarly_review'
            ) {
              issues.push({
                path: `${label}[${index}].supersededByVersion`,
                message: `Superseded ${label.slice(0, -1)} "${item.id}" cannot point to unapproved status "${replacement.status}".`,
              });
            } else if (
              replacement.schoolScope !== item.schoolScope &&
              (!item.correctionNote || !item.correctionNote.toLowerCase().includes('scope'))
            ) {
              issues.push({
                path: `${label}[${index}].supersededByVersion`,
                message: `Superseded ${label.slice(0, -1)} "${item.id}" changed schoolScope ("${item.schoolScope}" -> "${replacement.schoolScope}") without documenting the scope change in correctionNote.`,
              });
            }
          }
        }

        if (item.status === 'withdrawn') {
          if (item.review.decision !== 'withdrawn') {
            issues.push({
              path: `${label}[${index}].review.decision`,
              message: `Withdrawn ${label.slice(0, -1)} "${item.id}" must record review.decision = "withdrawn".`,
            });
          }
          if (!item.withdrawnAt) {
            issues.push({
              path: `${label}[${index}].withdrawnAt`,
              message: `Withdrawn ${label.slice(0, -1)} "${item.id}" must record withdrawnAt timestamp.`,
            });
          }
        }
      }
    }
  };

  checkGroup(catalog.lessons, 'lessons');
  checkGroup(catalog.guides, 'guides');

  return issues;
}

export interface ReconcileProgressOptions {
  /** Optional offline draft catalog/sandbox to identify non-authoritative draft progress without network calls. */
  draftCatalog?: ContentCatalog | CatalogIndex;
}

export const RECONCILED_PROGRESS_UI_GUIDANCE: Record<
  ReconciledProgressState,
  {
    badgeLabel: string;
    preserveRecord: boolean;
    countsTowardApprovedCompletion: boolean;
    recommendedUiAction: string;
  }
> = {
  active: {
    badgeLabel: 'Reviewed',
    preserveRecord: true,
    countsTowardApprovedCompletion: true,
    recommendedUiAction: 'Display normal resume/completed status and open active published lesson.',
  },
  superseded: {
    badgeLabel: 'Updated version available',
    preserveRecord: true,
    countsTowardApprovedCompletion: true,
    recommendedUiAction:
      'Preserve learner completion note and offer optional navigation to latestLessonId without showing old claims.',
  },
  withdrawn: {
    badgeLabel: 'Removed for correction',
    preserveRecord: true,
    countsTowardApprovedCompletion: false,
    recommendedUiAction:
      'Keep saved completion history intact and show non-claim correctionNote without repeating withdrawn steps.',
  },
  draft_sandbox: {
    badgeLabel: 'Unreviewed draft sandbox',
    preserveRecord: true,
    countsTowardApprovedCompletion: false,
    recommendedUiAction:
      'Explain clearly that sandbox practice does not count as reviewed guidance completion.',
  },
  unavailable: {
    badgeLabel: 'Unavailable offline or pending',
    preserveRecord: true,
    countsTowardApprovedCompletion: false,
    recommendedUiAction:
      'Preserve saved record locally until an updated catalog is fetched or the draft sandbox is opened.',
  },
};

/**
 * Reconciles saved learner progress offline against the authoritative published catalog
 * (and optional non-authoritative draft catalog) after revisions, withdrawals, or offline use—
 * never deleting saved progress and never showing withdrawn religious claims.
 */
export function reconcileProgressWithCatalog(
  records: LessonProgressRecord[],
  publishedCatalog: PublishedCatalogResponse,
  options: ReconcileProgressOptions = {},
): ReconciledProgressEntry[] {
  const activeByKey = new Map<string, (typeof publishedCatalog.lessons)[number]>();
  for (const lesson of publishedCatalog.lessons) {
    activeByKey.set(`${lesson.id}::v${lesson.version}`, lesson);
  }

  const noticeByKey = new Map<string, WithdrawnContentNotice>();
  for (const notice of publishedCatalog.withdrawnNotices ?? []) {
    if (notice.contentType === 'lesson') {
      noticeByKey.set(`${notice.id}::v${notice.version}`, notice);
    }
  }

  const publishedBySlug = new Map<string, (typeof publishedCatalog.lessons)[number]>();
  for (const lesson of publishedCatalog.lessons) {
    publishedBySlug.set(lesson.slug, lesson);
  }

  const draftByKey = new Map<string, (typeof publishedCatalog.lessons)[number]>();
  if (options.draftCatalog) {
    for (const lesson of options.draftCatalog.lessons) {
      if (lesson.status !== 'published') {
        draftByKey.set(`${lesson.id}::v${lesson.version}`, lesson);
      }
    }
  }

  return records.map((record) => {
    const key = `${record.lessonId}::v${record.lessonVersion}`;
    if (activeByKey.has(key)) {
      return { record, state: 'active', countsTowardApprovedCompletion: true };
    }

    const notice = noticeByKey.get(key);
    if (notice) {
      if (notice.status === 'superseded') {
        const replacement = publishedBySlug.get(notice.slug);
        if (replacement) {
          return {
            record,
            state: 'superseded',
            countsTowardApprovedCompletion: true,
            latestLessonId: replacement.id,
            latestVersionAvailable: replacement.version,
            notice:
              notice.correctionNote ??
              `A reviewed update (v${replacement.version}) is available. Your v${record.lessonVersion} progress is preserved.`,
          };
        }
        return {
          record,
          state: 'withdrawn',
          countsTowardApprovedCompletion: false,
          notice:
            notice.correctionNote ??
            'The earlier version was superseded and no active replacement is currently published.',
        };
      }

      return {
        record,
        state: 'withdrawn',
        countsTowardApprovedCompletion: false,
        notice:
          notice.correctionNote ??
          'This lesson was withdrawn for scholarly correction and is temporarily unavailable.',
      };
    }

    const draftMatch = draftByKey.get(key);
    if (draftMatch) {
      const publishedForDraftSlug = publishedBySlug.get(draftMatch.slug);
      return {
        record,
        state: 'draft_sandbox',
        countsTowardApprovedCompletion: false,
        ...(publishedForDraftSlug
          ? {
              latestLessonId: publishedForDraftSlug.id,
              latestVersionAvailable: publishedForDraftSlug.version,
            }
          : {}),
        notice: publishedForDraftSlug
          ? `Recorded in the non-authoritative draft sandbox; does not count as completing reviewed v${publishedForDraftSlug.version}.`
          : 'Recorded in the non-authoritative draft sandbox (not approved public guidance).',
      };
    }

    // Handle id-matched newer version if the old lesson row kept the same id across versions
    const newerSameId = publishedCatalog.lessons.find(
      (l) => l.id === record.lessonId && l.version > record.lessonVersion,
    );
    if (newerSameId) {
      return {
        record,
        state: 'superseded',
        countsTowardApprovedCompletion: true,
        latestLessonId: newerSameId.id,
        latestVersionAvailable: newerSameId.version,
        notice: `A reviewed update (v${newerSameId.version}) is available. Your v${record.lessonVersion} progress is preserved.`,
      };
    }

    return {
      record,
      state: 'unavailable',
      countsTowardApprovedCompletion: false,
      notice:
        'This saved progress could not be matched to the currently cached catalog; your saved record remains intact.',
    };
  });
}
