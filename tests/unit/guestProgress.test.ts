import { beforeEach, describe, expect, it } from 'vitest';
import {
  PROGRESS_CORRUPT_BACKUP_KEY,
  PROGRESS_STORAGE_KEY,
  clearGuestProgress,
  loadGuestProgress,
  mergeProgressRecords,
  upsertLessonProgress,
  type LessonProgressRecord,
} from '../../src/features/progress';

describe('Guest progress storage & idempotent merge', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists progress and resumes across reloads', () => {
    const initial = loadGuestProgress();
    expect(initial.recoveryNotice).toBeNull();
    expect(initial.store.schemaVersion).toBe(1);

    upsertLessonProgress(initial.store, {
      lessonId: 'lesson-1',
      lessonVersion: 1,
      status: 'in_progress',
      currentStepIndex: 2,
      updatedAt: '2026-12-10T10:00:00.000Z',
    });

    const reloaded = loadGuestProgress();
    expect(reloaded.recoveryNotice).toBeNull();
    expect(reloaded.store.records).toHaveLength(1);
    expect(reloaded.store.records[0]?.currentStepIndex).toBe(2);
    expect(reloaded.store.anonymousId).toBe(initial.store.anonymousId);
  });

  it('recovers safely from invalid JSON without throwing', () => {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, '{corrupt-json');

    const recovered = loadGuestProgress();
    expect(recovered.recoveryNotice).toMatch(/safely reset/i);
    expect(recovered.store.schemaVersion).toBe(1);
    expect(recovered.store.records).toEqual([]);
    expect(window.localStorage.getItem(PROGRESS_CORRUPT_BACKUP_KEY)).toBe('{corrupt-json');
  });

  it('salvages valid records when individual items in records array are malformed', () => {
    const partialCorrupt = {
      schemaVersion: 1,
      anonymousId: 'guest-abc',
      records: [
        {
          lessonId: 'lesson-valid',
          lessonVersion: 1,
          status: 'completed',
          currentStepIndex: 3,
          updatedAt: '2026-12-10T11:00:00.000Z',
          completedAt: '2026-12-10T11:00:00.000Z',
        },
        {
          lessonId: '',
          lessonVersion: -5,
          status: 'unknown',
        },
      ],
      rehearsedGuideSteps: {},
    };

    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(partialCorrupt));

    const recovered = loadGuestProgress();
    expect(recovered.recoveryNotice).toMatch(/malformed progress entries were safely skipped/i);
    expect(recovered.store.anonymousId).toBe('guest-abc');
    expect(recovered.store.records).toHaveLength(1);
    expect(recovered.store.records[0]?.lessonId).toBe('lesson-valid');
  });

  it('merges local and remote records idempotently without duplicating rows or losing completions', () => {
    const local: LessonProgressRecord[] = [
      {
        lessonId: 'lesson-1',
        lessonVersion: 1,
        status: 'in_progress',
        currentStepIndex: 1,
        updatedAt: '2026-12-10T12:00:00.000Z',
      },
      {
        lessonId: 'lesson-2',
        lessonVersion: 1,
        status: 'completed',
        currentStepIndex: 3,
        updatedAt: '2026-12-10T12:00:00.000Z',
        completedAt: '2026-12-10T12:00:00.000Z',
      },
    ];

    const remote: LessonProgressRecord[] = [
      {
        lessonId: 'lesson-1',
        lessonVersion: 1,
        status: 'completed',
        currentStepIndex: 3,
        updatedAt: '2026-12-10T13:00:00.000Z',
        completedAt: '2026-12-10T13:00:00.000Z',
      },
      {
        lessonId: 'lesson-2',
        lessonVersion: 1,
        status: 'completed',
        currentStepIndex: 3,
        updatedAt: '2026-12-10T11:00:00.000Z',
        completedAt: '2026-12-10T11:00:00.000Z',
      },
    ];

    const firstMerge = mergeProgressRecords(local, remote);
    const secondMerge = mergeProgressRecords(firstMerge, remote);

    expect(firstMerge).toHaveLength(2);
    expect(secondMerge).toEqual(firstMerge);

    const l1 = firstMerge.find((r) => r.lessonId === 'lesson-1');
    const l2 = firstMerge.find((r) => r.lessonId === 'lesson-2');
    expect(l1?.status).toBe('completed');
    expect(l2?.completedAt).toBe('2026-12-10T12:00:00.000Z');
  });

  it('resets local storage cleanly on clearGuestProgress', () => {
    const store = loadGuestProgress().store;
    upsertLessonProgress(store, {
      lessonId: 'lesson-1',
      lessonVersion: 1,
      status: 'completed',
      currentStepIndex: 2,
      updatedAt: '2026-12-10T10:00:00.000Z',
      completedAt: '2026-12-10T10:00:00.000Z',
    });

    const cleared = clearGuestProgress();
    expect(cleared.records).toEqual([]);
    expect(loadGuestProgress().store.records).toEqual([]);
  });
});
