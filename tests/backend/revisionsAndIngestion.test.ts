import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
  createSyntheticRevisionTestCatalog,
  projectPublishedCatalog,
  reconcileProgressWithCatalog,
  validateContentCatalog,
  validatePublishedCatalogResponse,
  type LessonProgressRecord,
} from '../../packages/contracts/src';
import { ingestCatalogBundle } from '../../worker/src/ingestCatalog';

describe('Content revisions, withdrawals & progress reconciliation', () => {
  it('rejects multiple simultaneous published versions of the same slug', () => {
    const invalid = createSyntheticRevisionTestCatalog();
    invalid.lessons[0] = {
      ...invalid.lessons[0]!,
      status: 'published',
      supersededByVersion: undefined,
      withdrawnAt: undefined,
      correctionNote: undefined,
      review: {
        decision: 'approved',
        reviewerName: 'Test Scholarly Reviewer',
        reviewerRole: 'Contract Test Reviewer',
        reviewedAt: '2026-12-10T12:00:00Z',
        approvedVersion: 1,
      },
    };

    const res = validateContentCatalog(invalid);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.issues.some((i) => /simultaneous published versions/i.test(i.message))).toBe(true);
    }
  });

  it('rejects invalid supersededByVersion and incomplete withdrawal metadata', () => {
    const badSuperseded = createSyntheticRevisionTestCatalog();
    badSuperseded.lessons[0] = {
      ...badSuperseded.lessons[0]!,
      supersededByVersion: 99,
    };
    const r1 = validateContentCatalog(badSuperseded);
    expect(r1.ok).toBe(false);

    const badWithdrawn = createSyntheticRevisionTestCatalog();
    badWithdrawn.guides[0] = {
      ...badWithdrawn.guides[0]!,
      withdrawnAt: undefined,
    };
    const r2 = validateContentCatalog(badWithdrawn);
    expect(r2.ok).toBe(false);
  });

  it('projects v2 published lesson, omits superseded/withdrawn items, and emits claim-free notices', () => {
    const catalog = createSyntheticRevisionTestCatalog();
    const published = projectPublishedCatalog(catalog, '2026-12-10T16:00:00Z');

    expect(published.contractVersion).toBe(CONTRACT_VERSION);
    expect(published.lessons.map((l) => `${l.id}:v${l.version}`)).toEqual([
      'lesson-believe-who-is-allah-v2:v2',
    ]);
    expect(published.guides).toEqual([]);
    expect(published.withdrawnNotices).toHaveLength(2);
    expect(
      published.withdrawnNotices?.some(
        (n) =>
          n.id === 'lesson-believe-who-is-allah' &&
          n.status === 'superseded' &&
          n.supersededByVersion === 2,
      ),
    ).toBe(true);
    expect(
      published.withdrawnNotices?.some(
        (n) => n.id === 'guide-wudu-basics' && n.status === 'withdrawn',
      ),
    ).toBe(true);
    expect(validatePublishedCatalogResponse(published).ok).toBe(true);

    // Backward-compatible validation for v1.0.0 responses without withdrawnNotices
    const legacyV1Response = {
      ...SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
      contractVersion: '1.0.0',
    };
    delete (legacyV1Response as Record<string, unknown>).withdrawnNotices;
    expect(validatePublishedCatalogResponse(legacyV1Response).ok).toBe(true);
  });

  it('reconciles saved progress safely across revisions and withdrawals without deleting user records', () => {
    const catalog = createSyntheticRevisionTestCatalog();
    const published = projectPublishedCatalog(catalog, '2026-12-10T16:00:00Z');

    const savedRecords: LessonProgressRecord[] = [
      {
        lessonId: 'lesson-believe-who-is-allah',
        lessonVersion: 1,
        status: 'completed',
        currentStepIndex: 3,
        updatedAt: '2026-12-10T12:00:00Z',
        completedAt: '2026-12-10T12:00:00Z',
      },
      {
        lessonId: 'lesson-believe-who-is-allah-v2',
        lessonVersion: 2,
        status: 'in_progress',
        currentStepIndex: 1,
        updatedAt: '2026-12-10T16:00:00Z',
      },
      {
        lessonId: 'lesson-unpublished-draft',
        lessonVersion: 1,
        status: 'in_progress',
        currentStepIndex: 0,
        updatedAt: '2026-12-10T10:00:00Z',
      },
    ];

    const reconciled = reconcileProgressWithCatalog(savedRecords, published);
    expect(reconciled).toHaveLength(3);
    expect(reconciled[0]?.state).toBe('superseded');
    expect(reconciled[0]?.latestLessonId).toBe('lesson-believe-who-is-allah-v2');
    expect(reconciled[0]?.latestVersionAvailable).toBe(2);
    expect(reconciled[0]?.record.status).toBe('completed');
    expect(reconciled[1]?.state).toBe('active');
    expect(reconciled[2]?.state).toBe('unavailable');
  });
});

describe('Editor content ingestion & validation workflow', () => {
  it('ingests SAMPLE_DRAFT_CATALOG into an empty authoritative catalog and isolated draft bundle', async () => {
    const result = await ingestCatalogBundle(SAMPLE_DRAFT_CATALOG, '2026-12-10T19:00:00Z');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.authoritativeCatalog.publicationGateStatus).toBe('active_empty');
    expect(result.authoritativeCatalog.lessons).toEqual([]);
    expect(result.authoritativeCatalog.guides).toEqual([]);
    expect(result.authoritativeCatalog.exercises).toEqual([]);
    expect(result.authoritativeCatalog.sources).toEqual([]);

    expect(result.draftReviewBundle.isNonAuthoritativeDraftBundle).toBe(true);
    expect(result.draftReviewBundle.lessons).toHaveLength(1);
    expect(result.draftReviewBundle.guides).toHaveLength(3);
    expect(result.report.counts.draftLessons).toBe(1);
    expect(result.report.counts.draftGuides).toBe(3);
    expect(result.report.items.every((item) => !item.includedInPublishedCatalog)).toBe(true);
  });

  it('rejects malformed references, duplicate IDs, and unreviewed published attempts', async () => {
    const brokenRef = structuredClone(SAMPLE_DRAFT_CATALOG);
    brokenRef.lessons[0] = { ...brokenRef.lessons[0]!, sourceIds: ['missing-src'] };
    expect((await ingestCatalogBundle(brokenRef)).ok).toBe(false);

    const dupIds = structuredClone(SAMPLE_DRAFT_CATALOG);
    dupIds.sources.push({ ...dupIds.sources[0]! });
    expect((await ingestCatalogBundle(dupIds)).ok).toBe(false);

    const unreviewedPub = structuredClone(SAMPLE_DRAFT_CATALOG);
    unreviewedPub.lessons[0] = { ...unreviewedPub.lessons[0]!, status: 'published' };
    expect((await ingestCatalogBundle(unreviewedPub)).ok).toBe(false);
  });
});
