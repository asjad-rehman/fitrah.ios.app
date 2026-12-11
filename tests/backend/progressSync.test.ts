import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  MAX_PROGRESS_SYNC_RECORDS,
  RECONCILED_PROGRESS_UI_GUIDANCE,
  SAMPLE_DRAFT_CATALOG,
  createSealedSyntheticRevisionTestCatalog,
  mergeProgressRecords,
  projectPublishedCatalog,
  reconcileProgressWithCatalog,
  salvageGuestProgressPayload,
  validateApiErrorResponse,
  validateProgressSyncRequest,
  validateProgressSyncResponse,
  type LessonProgressRecord,
} from '../../packages/contracts/src';
import { createWorkerApp } from '../../worker/src/app';
import {
  createInMemoryProgressSyncRepository,
  createSyntheticPrincipalResolver,
} from '../../worker/src/progressSync';

const BASE_RECORD: LessonProgressRecord = {
  lessonId: 'lesson-believe-who-is-allah',
  lessonVersion: 1,
  status: 'completed',
  currentStepIndex: 2,
  selectedOptionId: 'opt-creator-mercy',
  updatedAt: '2026-12-10T18:10:00Z',
  completedAt: '2026-12-10T18:10:00Z',
};

describe('Progress Sync Contracts, Reconciliation & Local Harness (Sections 6 & 7)', () => {
  it('validates ProgressSyncRequest boundaries and blocks client user_id spoofing or oversized batches', () => {
    const valid = validateProgressSyncRequest({
      schemaVersion: 1,
      clientSyncId: 'retry-001',
      resetPolicy: 'local_only',
      records: [BASE_RECORD],
    });
    expect(valid.ok).toBe(true);

    // Client attempting to supply arbitrary user_id / religiousIdentity must fail strict validation
    const spoofedUser = validateProgressSyncRequest({
      schemaVersion: 1,
      user_id: '00000000-0000-0000-0000-000000000999',
      records: [BASE_RECORD],
    });
    expect(spoofedUser.ok).toBe(false);

    const sensitiveExtra = validateProgressSyncRequest({
      schemaVersion: 1,
      religiousIdentity: 'should-never-collect',
      records: [BASE_RECORD],
    });
    expect(sensitiveExtra.ok).toBe(false);

    const tooMany = validateProgressSyncRequest({
      schemaVersion: 1,
      records: Array.from({ length: MAX_PROGRESS_SYNC_RECORDS + 1 }, (_, i) => ({
        ...BASE_RECORD,
        lessonId: `lesson-item-${i}`,
      })),
    });
    expect(tooMany.ok).toBe(false);
  });

  it('merges idempotently, preserves completed state, and breaks ties deterministically regardless of array order', () => {
    const inProgressNewer: LessonProgressRecord = {
      ...BASE_RECORD,
      status: 'in_progress',
      currentStepIndex: 1,
      completedAt: undefined,
      updatedAt: '2026-12-10T19:00:00Z',
    };
    const merged = mergeProgressRecords([BASE_RECORD], [inProgressNewer]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.status).toBe('completed');

    const tieA: LessonProgressRecord = {
      ...BASE_RECORD,
      currentStepIndex: 1,
      selectedOptionId: 'opt-a',
      completedAt: '2026-12-10T18:10:00Z',
    };
    const tieB: LessonProgressRecord = {
      ...BASE_RECORD,
      currentStepIndex: 2,
      selectedOptionId: 'opt-b',
      completedAt: '2026-12-10T18:10:00Z',
    };
    expect(mergeProgressRecords([tieA], [tieB])).toEqual(mergeProgressRecords([tieB], [tieA]));
    expect(mergeProgressRecords([tieA], [tieB])[0]?.currentStepIndex).toBe(2);
  });

  it('reconciles all 5 states offline (active, superseded, withdrawn, draft_sandbox, unavailable) without deleting records', async () => {
    const revCatalog = await createSealedSyntheticRevisionTestCatalog();
    const publishedCatalog = projectPublishedCatalog(revCatalog, '2026-12-10T20:00:00Z');

    // Add a withdrawn notice directly to test the withdrawn state cleanly
    publishedCatalog.withdrawnNotices = [
      ...(publishedCatalog.withdrawnNotices ?? []),
      {
        contentType: 'lesson',
        id: 'lesson-withdrawn-legacy',
        slug: 'withdrawn-legacy',
        version: 1,
        status: 'withdrawn',
        withdrawnAt: '2026-12-10T16:00:00Z',
        correctionNote: 'Removed for scholarly wording correction.',
      },
    ];

    const draftOnlyCatalog = structuredClone(SAMPLE_DRAFT_CATALOG);
    draftOnlyCatalog.lessons[0] = {
      ...draftOnlyCatalog.lessons[0]!,
      id: 'lesson-draft-sandbox-only',
      slug: 'draft-sandbox-slug',
      version: 1,
      status: 'draft',
    };

    const records: LessonProgressRecord[] = [
      { ...BASE_RECORD, lessonId: 'lesson-believe-who-is-allah-v2', lessonVersion: 2 },
      { ...BASE_RECORD, lessonId: 'lesson-believe-who-is-allah', lessonVersion: 1 },
      { ...BASE_RECORD, lessonId: 'lesson-withdrawn-legacy', lessonVersion: 1 },
      { ...BASE_RECORD, lessonId: 'lesson-draft-sandbox-only', lessonVersion: 1 },
      { ...BASE_RECORD, lessonId: 'lesson-offline-unknown', lessonVersion: 3 },
    ];

    const reconciled = reconcileProgressWithCatalog(records, publishedCatalog, {
      draftCatalog: draftOnlyCatalog,
    });

    expect(reconciled).toHaveLength(5);
    expect(reconciled[0]).toMatchObject({ state: 'active', countsTowardApprovedCompletion: true });
    expect(reconciled[1]).toMatchObject({
      state: 'superseded',
      latestLessonId: 'lesson-believe-who-is-allah-v2',
      latestVersionAvailable: 2,
    });
    expect(reconciled[2]).toMatchObject({
      state: 'withdrawn',
      countsTowardApprovedCompletion: false,
      notice: 'Removed for scholarly wording correction.',
    });
    expect(reconciled[3]).toMatchObject({
      state: 'draft_sandbox',
      countsTowardApprovedCompletion: false,
    });
    expect(reconciled[4]).toMatchObject({
      state: 'unavailable',
      countsTowardApprovedCompletion: false,
    });

    // Verify Replit guidance map covers all 5 states
    expect(Object.keys(RECONCILED_PROGRESS_UI_GUIDANCE).sort()).toEqual([
      'active',
      'draft_sandbox',
      'superseded',
      'unavailable',
      'withdrawn',
    ]);
  });

  it('returns 503 unavailable when unconfigured, 401 when unauthenticated, and executes atomic idempotent retries when configured', async () => {
    // 1. Default production-like Worker returns 503 unavailable
    const defaultApp = createWorkerApp({ catalog: SAMPLE_DRAFT_CATALOG });
    const unconfiguredRes = await defaultApp.fetch(
      new Request('http://localhost/api/progress/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schemaVersion: 1, records: [BASE_RECORD] }),
      }),
    );
    expect(unconfiguredRes.status).toBe(503);

    // 2. Configured local test harness with synthetic principal + transactional in-memory store
    let failAttempt = true;
    const repo = createInMemoryProgressSyncRepository({
      shouldFailWrite: (_userId, _rec, idx) => failAttempt && idx === 1,
    });
    const app = createWorkerApp({
      catalog: SAMPLE_DRAFT_CATALOG,
      progressSyncRepository: repo,
      principalResolver: createSyntheticPrincipalResolver({
        'test-token-alice': '11111111-1111-4111-8111-111111111111',
        'test-token-bob': '22222222-2222-4222-8222-222222222222',
      }),
    });

    // Unauthenticated rejected with 401
    const noAuth = await app.fetch(
      new Request('http://localhost/api/progress/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schemaVersion: 1, records: [BASE_RECORD] }),
      }),
    );
    expect(noAuth.status).toBe(401);
    const noAuthErr = (await noAuth.json()) as unknown;
    expect(validateApiErrorResponse(noAuthErr).ok).toBe(true);

    // Client-supplied userId in body rejected with 400
    const badBody = await app.fetch(
      new Request('http://localhost/api/progress/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token-alice',
        },
        body: JSON.stringify({
          schemaVersion: 1,
          userId: '22222222-2222-4222-8222-222222222222',
          records: [BASE_RECORD],
        }),
      }),
    );
    expect(badBody.status).toBe(400);

    // Mid-batch failure rolls back atomically so zero partial rows save for Alice
    const batchRecords: LessonProgressRecord[] = [
      BASE_RECORD,
      { ...BASE_RECORD, lessonId: 'lesson-second-part' },
    ];
    const failedRes = await app.fetch(
      new Request('http://localhost/api/progress/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token-alice',
        },
        body: JSON.stringify({ schemaVersion: 1, records: batchRecords }),
      }),
    );
    expect(failedRes.status).toBe(502);
    expect(await repo.fetchUserProgress('11111111-1111-4111-8111-111111111111')).toEqual([]);

    // Safe retry succeeds once transient failure clears, even with duplicate input entries
    failAttempt = false;
    const retryRes = await app.fetch(
      new Request('http://localhost/api/progress/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token-alice',
        },
        body: JSON.stringify({
          schemaVersion: 1,
          clientSyncId: 'sync-retry-1',
          resetPolicy: 'local_only',
          records: [
            batchRecords[0]!,
            { ...batchRecords[0]!, status: 'in_progress', completedAt: undefined },
            batchRecords[1]!,
          ],
        }),
      }),
    );
    expect(retryRes.status).toBe(200);
    const retryJson = (await retryRes.json()) as unknown;
    const validatedOut = validateProgressSyncResponse(retryJson);
    expect(validatedOut.ok).toBe(true);
    if (validatedOut.ok) {
      expect(validatedOut.data.contractVersion).toBe(CONTRACT_VERSION);
      expect(validatedOut.data.deduplicatedInputCount).toBe(2);
      expect(validatedOut.data.acceptedCount).toBe(2);
      expect(validatedOut.data.resetBehavior).toBe('local_only_no_remote_delete');
    }

    // Bob's account remains strictly isolated from Alice's sync
    expect(await repo.fetchUserProgress('22222222-2222-4222-8222-222222222222')).toEqual([]);

    // Partially corrupt local payload can still be salvaged before calling /api/progress/sync
    const salvaged = salvageGuestProgressPayload(
      JSON.stringify({
        schemaVersion: 1,
        anonymousId: 'guest-abc',
        records: [BASE_RECORD, { lessonId: '', broken: true }],
      }),
      'guest-fallback',
    );
    expect(salvaged.recovered).toBe(true);
    expect(salvaged.store.records).toHaveLength(1);
  });
});
