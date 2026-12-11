import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LEGACY_GUEST_KEY,
  PROGRESS_CORRUPT_BACKUP_KEY,
  PROGRESS_STORAGE_KEY,
  createEmptyGuestStore,
  getLessonRecord,
  loadGuestProgress,
  mergeProgressRecords,
  resetGuestProgress,
  saveGuestProgress,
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
    assert.deepEqual(reloaded.store.rehearsedGuideSteps['guide-wudu-basics'], [
      'wudu-1-intention',
    ]);
  });

  it('migrates startingPoint seamlessly from the legacy scaffold key', async () => {
    const storage = createMemoryStorage();
    await storage.setItem(
      LEGACY_GUEST_KEY,
      JSON.stringify({ schemaVersion: 1, startingPoint: 'ramadan' }),
    );

    const loaded = await loadGuestProgress(storage);
    assert.equal(loaded.recoveryNotice, null);
    assert.equal(loaded.store.startingPoint, 'ramadan');
    assert.ok(storage.data.has(PROGRESS_STORAGE_KEY));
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
