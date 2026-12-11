import type {
  ContentCatalog,
  LessonProgressRecord,
  PublishedCatalogResponse,
  WithdrawnContentNotice,
} from './types';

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

export type ReconciledProgressState = 'active' | 'superseded' | 'withdrawn' | 'unavailable';

export interface ReconciledProgressEntry {
  record: LessonProgressRecord;
  state: ReconciledProgressState;
  latestLessonId?: string;
  latestVersionAvailable?: number;
  notice?: string;
}

/**
 * Reconciles saved learner progress against the authoritative published catalog
 * after content revisions or withdrawals—never deleting a learner's saved record.
 */
export function reconcileProgressWithCatalog(
  records: LessonProgressRecord[],
  publishedCatalog: PublishedCatalogResponse,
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

  return records.map((record) => {
    const key = `${record.lessonId}::v${record.lessonVersion}`;
    if (activeByKey.has(key)) {
      return { record, state: 'active' };
    }

    const notice = noticeByKey.get(key);
    if (notice) {
      if (notice.status === 'superseded') {
        const replacement = publishedBySlug.get(notice.slug);
        if (replacement) {
          return {
            record,
            state: 'superseded',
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
          notice:
            notice.correctionNote ??
            'The earlier version was superseded and no active replacement is currently published.',
        };
      }

      return {
        record,
        state: 'withdrawn',
        notice:
          notice.correctionNote ??
          'This lesson was withdrawn for scholarly correction and is temporarily unavailable.',
      };
    }

    // Also handle id-matched newer version if the old lesson row kept the same slug/id pattern
    const newerSameId = publishedCatalog.lessons.find(
      (l) => l.id === record.lessonId && l.version > record.lessonVersion,
    );
    if (newerSameId) {
      return {
        record,
        state: 'superseded',
        latestLessonId: newerSameId.id,
        latestVersionAvailable: newerSameId.version,
        notice: `A reviewed update (v${newerSameId.version}) is available. Your v${record.lessonVersion} progress is preserved.`,
      };
    }

    return {
      record,
      state: 'unavailable',
      notice:
        'This saved progress belongs to a draft or unpublished version not currently in the public catalog.',
    };
  });
}
