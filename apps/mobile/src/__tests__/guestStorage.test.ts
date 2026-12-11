import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateGuestPreferences, validateGuestProgressStore } from '../content/contracts.ts';
import {
  LEGACY_GUEST_KEY,
  PROGRESS_CORRUPT_BACKUP_KEY,
  PROGRESS_STORAGE_KEY,
  createEmptyGuestStore,
  createSerializedProgressWriter,
  getLessonRecord,
  loadGuestProgress,
  mergeProgressRecords,
  resetGuestProgress,
  saveGuestProgress,
  toSharedGuestPreferences,
  toSharedGuestProgressStore,
  toggleGuideStep,
  upsertLessonRecord,
  type AsyncStorageLike,
} from '../state/storage.ts';

function createMemoryStorage(): AsyncStorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      data.set(key, value);
    },
    async removeItem(key) {
      data.delete(key);
    },
  };
}

describe('mobile versioned guest progress storage', () => {
  it('saves lesson step progress and resumes cleanly after relaunch', async () => {
    const storage = createMemoryStorage();
    let store = createEmptyGuestStore();
    store.startingPoint = 'exploring';
    store = upsertLessonRecord(store, {
      lessonId: 'lesson-believe-who-is-allah',
      lessonVersion: 1,
      status: 'in_progress',
      currentStepIndex: 2,
      updatedAt: '2026-12-10T12:00:00.000Z',
    });
    store = toggleGuideStep(store, 'guide-wudu-basics', 'wudu-1-intention');

    const ok = await saveGuestProgress(store, storage);
    assert.equal(ok, true);

    const reloaded = await loadGuestProgress(storage);
    assert.equal(reloaded.recoveryNotice, null);
    assert.equal(reloaded.store.startingPoint, 'exploring');
    const rec = getLessonRecord(reloaded.store, 'lesson-believe-who-is-allah', 1);
    assert.equal(rec?.currentStepIndex, 2);
    assert.deepEqual(reloaded.store.rehearsedGuideSteps['guide-wudu-basics'], ['wudu-1-intention']);
  });

  it('migrates legacy starting point "practice" to canonical "direct_practice" without data loss', async () => {
    // Case 1: legacy scaffold key (sabilo.mobile.guest.v1)
    const legacyStorage = createMemoryStorage();
    await legacyStorage.setItem(
      LEGACY_GUEST_KEY,
      JSON.stringify({ schemaVersion: 1, startingPoint: 'practice' }),
    );
    const fromLegacy = await loadGuestProgress(legacyStorage);
    assert.equal(fromLegacy.recoveryNotice, null);
    assert.equal(fromLegacy.migratedStartingPoint, true);
    assert.equal(fromLegacy.store.startingPoint, 'direct_practice');

    // Case 2: existing v1 progress store containing old 'practice' value
    const v1Storage = createMemoryStorage();
    await v1Storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        anonymousId: 'guest-existing-practice',
        startingPoint: 'practice',
        records: [],
        rehearsedGuideSteps: { 'guide-wudu-basics': ['wudu-1-intention'] },
        preferences: {
          textScale: 'default',
          showTransliteration: true,
          reduceMotion: false,
          reviewSandboxEnabled: false,
        },
      }),
    );
    const fromV1 = await loadGuestProgress(v1Storage);
    assert.equal(fromV1.recoveryNotice, null);
    assert.equal(fromV1.migratedStartingPoint, true);
    assert.equal(fromV1.store.startingPoint, 'direct_practice');
    assert.equal(fromV1.store.anonymousId, 'guest-existing-practice');
    assert.deepEqual(fromV1.store.rehearsedGuideSteps['guide-wudu-basics'], ['wudu-1-intention']);

    // Verify persisted value on disk is now 'direct_practice'
    const reloaded = await loadGuestProgress(v1Storage);
    assert.equal(reloaded.migratedStartingPoint, false);
    assert.equal(reloaded.store.startingPoint, 'direct_practice');
  });

  it('converts mobile state to exact packages/contracts GuestProgressStore and GuestPreferences shapes', () => {
    let store = createEmptyGuestStore();
    store.startingPoint = 'direct_practice';
    store.preferences.reviewSandboxEnabled = true;
    store = upsertLessonRecord(store, {
      lessonId: 'lesson-1',
      lessonVersion: 1,
      status: 'completed',
      currentStepIndex: 3,
      updatedAt: '2026-12-10T14:00:00.000Z',
      completedAt: '2026-12-10T14:00:00.000Z',
    });

    const sharedProgress = toSharedGuestProgressStore(store);
    assert.equal(validateGuestProgressStore(sharedProgress).ok, true);
    assert.deepEqual(Object.keys(sharedProgress).sort(), [
      'anonymousId',
      'records',
      'rehearsedGuideSteps',
      'schemaVersion',
    ]);
    assert.equal(sharedProgress.records.length, 1);

    const sharedPrefs = toSharedGuestPreferences(store);
    assert.equal(validateGuestPreferences(sharedPrefs).ok, true);
    assert.deepEqual(Object.keys(sharedPrefs).sort(), [
      'draftSandboxEnabled',
      'onboardingCompleted',
      'schemaVersion',
      'startingPoint',
      'updatedAt',
    ]);
    assert.equal(sharedPrefs.startingPoint, 'direct_practice');
    assert.equal(sharedPrefs.onboardingCompleted, true);
    assert.equal(sharedPrefs.draftSandboxEnabled, true);
  });

  it('serializes rapid delayed AsyncStorage writes so the latest state always survives relaunch', async () => {
    const data = new Map<string, string>();
    let activeWrites = 0;
    let maxConcurrentWrites = 0;
    let writeCount = 0;

    // First write intentionally takes much longer than subsequent writes
    const delayedStorage: AsyncStorageLike = {
      async getItem(key) {
        return data.get(key) ?? null;
      },
      async setItem(key, value) {
        writeCount += 1;
        const currentCall = writeCount;
        activeWrites += 1;
        maxConcurrentWrites = Math.max(maxConcurrentWrites, activeWrites);
        const delayMs = currentCall === 1 ? 45 : 5;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        data.set(key, value);
        activeWrites -= 1;
      },
      async removeItem(key) {
        data.delete(key);
      },
    };

    const writer = createSerializedProgressWriter(delayedStorage);
    const base = createEmptyGuestStore();

    const snap1 = upsertLessonRecord(
      { ...base, startingPoint: 'exploring' },
      {
        lessonId: 'lesson-believe-who-is-allah',
        lessonVersion: 1,
        status: 'in_progress',
        currentStepIndex: 0,
        updatedAt: '2026-12-10T12:00:00.000Z',
      },
    );
    const snap2 = upsertLessonRecord(snap1, {
      lessonId: 'lesson-believe-who-is-allah',
      lessonVersion: 1,
      status: 'in_progress',
      currentStepIndex: 1,
      updatedAt: '2026-12-10T12:00:01.000Z',
    });
    const snap3 = upsertLessonRecord(
      { ...snap2, preferences: { ...snap2.preferences, textScale: 'large' } },
      {
        lessonId: 'lesson-believe-who-is-allah',
        lessonVersion: 1,
        status: 'in_progress',
        currentStepIndex: 2,
        updatedAt: '2026-12-10T12:00:02.000Z',
      },
    );

    // Fire rapid updates back-to-back without awaiting each one
    const p1 = writer.enqueue(snap1);
    const p2 = writer.enqueue(snap2);
    const p3 = writer.enqueue(snap3);
    await Promise.all([p1, p2, p3]);
    await writer.flush();

    assert.equal(maxConcurrentWrites, 1, 'AsyncStorage writes must never overlap');

    // Simulate app relaunch
    const relaunched = await loadGuestProgress(delayedStorage);
    assert.equal(relaunched.recoveryNotice, null);
    assert.equal(relaunched.store.preferences.textScale, 'large');
    assert.equal(
      getLessonRecord(relaunched.store, 'lesson-believe-who-is-allah', 1)?.currentStepIndex,
      2,
    );
  });

  it('quarantines corrupt JSON and recovers cleanly without crashing', async () => {
    const storage = createMemoryStorage();
    await storage.setItem(PROGRESS_STORAGE_KEY, '{corrupt-json!!!');

    const loaded = await loadGuestProgress(storage);
    assert.ok(loaded.recoveryNotice);
    assert.equal(loaded.store.schemaVersion, 1);
    assert.deepEqual(loaded.store.records, []);
    assert.equal(storage.data.get(PROGRESS_CORRUPT_BACKUP_KEY), '{corrupt-json!!!');
  });

  it('salvages valid records while skipping malformed entries', async () => {
    const storage = createMemoryStorage();
    await storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        anonymousId: 'guest-abc',
        startingPoint: 'returning',
        records: [
          {
            lessonId: 'lesson-1',
            lessonVersion: 1,
            status: 'completed',
            currentStepIndex: 3,
            updatedAt: '2026-12-10T10:00:00.000Z',
            completedAt: '2026-12-10T10:00:00.000Z',
          },
          { lessonId: '', lessonVersion: -1, status: 'bad' },
        ],
        rehearsedGuideSteps: { 'guide-wudu-basics': ['wudu-1-intention'] },
        preferences: {
          textScale: 'large',
          showTransliteration: false,
          reduceMotion: true,
          reviewSandboxEnabled: false,
        },
      }),
    );

    const loaded = await loadGuestProgress(storage);
    assert.ok(loaded.recoveryNotice);
    assert.equal(loaded.store.anonymousId, 'guest-abc');
    assert.equal(loaded.store.records.length, 1);
    assert.equal(loaded.store.records[0].lessonId, 'lesson-1');
    assert.equal(loaded.store.preferences.textScale, 'large');
  });

  it('merges progress records idempotently and prefers completions / latest timestamps', () => {
    const local = [
      {
        lessonId: 'lesson-1',
        lessonVersion: 1,
        status: 'completed' as const,
        currentStepIndex: 3,
        updatedAt: '2026-12-10T14:00:00.000Z',
        completedAt: '2026-12-10T14:00:00.000Z',
      },
    ];
    const remote = [
      {
        lessonId: 'lesson-1',
        lessonVersion: 1,
        status: 'in_progress' as const,
        currentStepIndex: 1,
        updatedAt: '2026-12-10T15:00:00.000Z',
      },
      {
        lessonId: 'lesson-2',
        lessonVersion: 1,
        status: 'completed' as const,
        currentStepIndex: 3,
        updatedAt: '2026-12-09T12:00:00.000Z',
        completedAt: '2026-12-09T12:00:00.000Z',
      },
    ];

    const once = mergeProgressRecords(local, remote);
    const twice = mergeProgressRecords(once, remote);
    assert.deepEqual(twice, once);
    assert.equal(once.length, 2);
    assert.equal(once.find((r) => r.lessonId === 'lesson-1')?.status, 'completed');
  });

  it('resets local progress while preserving reading preferences when requested', async () => {
    const storage = createMemoryStorage();
    const store = createEmptyGuestStore();
    store.startingPoint = 'new_muslim';
    store.preferences.textScale = 'large';
    await saveGuestProgress(store, storage);

    const next = await resetGuestProgress(storage, store.preferences);
    assert.equal(next.startingPoint, null);
    assert.equal(next.records.length, 0);
    assert.equal(next.preferences.textScale, 'large');
  });
});
