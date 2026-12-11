import { describe, expect, it } from 'vitest';
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  clearProgress,
  completionKey,
  createDefaultState,
  loadProgress,
  mergeGuestProgress,
  parseProgress,
  saveProgress,
} from '@/features/progress/storage';

describe('guest progress storage, resume, recovery, and idempotent merge', () => {
  it('saves and reloads guest progress cleanly across sessions', () => {
    const state = createDefaultState();
    state.startingPoint = 'exploring';
    state.inProgressStep['lesson-welcome-guided-learning'] = 2;
    state.completions[completionKey('lesson-welcome-guided-learning', 1)] = {
      lessonId: 'lesson-welcome-guided-learning',
      lessonVersion: 1,
      completedAt: '2026-12-10T12:00:00.000Z',
      reviewDueAt: '2026-12-17T12:00:00.000Z',
    };

    expect(saveProgress(state)).toBe(true);
    const loaded = loadProgress();
    expect(loaded.recoveredFromCorruption).toBe(false);
    expect(loaded.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.state.startingPoint).toBe('exploring');
    expect(loaded.state.inProgressStep['lesson-welcome-guided-learning']).toBe(2);
    expect(loaded.state.completions['lesson-welcome-guided-learning@1']?.lessonVersion).toBe(1);

    clearProgress();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('recovers safely from malformed JSON and outdated schema records', () => {
    const badJson = parseProgress('{not-valid-json');
    expect(badJson.recoveredFromCorruption).toBe(true);
    expect(badJson.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(badJson.state.completions).toEqual({});

    const outdated = parseProgress(
      JSON.stringify({
        schemaVersion: 999,
        anonymousId: 'guest-old-123',
        startingPoint: 'returning',
        completions: {
          'lesson-a@1': {
            lessonId: 'lesson-a',
            lessonVersion: 1,
            completedAt: '2026-12-10T10:00:00.000Z',
          },
          'corrupt-entry': { lessonId: '', lessonVersion: -2 },
        },
        inProgressStep: { 'lesson-b': 1, 'bad-step': -5 },
        preferences: { textSize: 'large', showTransliteration: false, reduceMotion: true },
      }),
    );

    expect(outdated.recoveredFromCorruption).toBe(true);
    expect(outdated.state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(outdated.state.anonymousId).toBe('guest-old-123');
    expect(outdated.state.startingPoint).toBe('returning');
    expect(Object.keys(outdated.state.completions)).toEqual(['lesson-a@1']);
    expect(outdated.state.inProgressStep).toEqual({ 'lesson-b': 1 });
    expect(outdated.state.preferences.textSize).toBe('large');
  });

  it('merges local and remote guest progress idempotently keeping latest completions', () => {
    const local = createDefaultState();
    local.startingPoint = 'fresh';
    local.completions['lesson-1@1'] = {
      lessonId: 'lesson-1',
      lessonVersion: 1,
      completedAt: '2026-12-10T15:00:00.000Z',
    };
    local.inProgressStep['lesson-2'] = 2;

    const remote = createDefaultState();
    remote.completions['lesson-1@1'] = {
      lessonId: 'lesson-1',
      lessonVersion: 1,
      completedAt: '2026-12-10T09:00:00.000Z',
    };
    remote.completions['lesson-3@1'] = {
      lessonId: 'lesson-3',
      lessonVersion: 1,
      completedAt: '2026-12-09T09:00:00.000Z',
    };
    remote.inProgressStep['lesson-2'] = 1;

    const mergedOnce = mergeGuestProgress(local, remote);
    const mergedTwice = mergeGuestProgress(mergedOnce, remote);

    expect(mergedOnce.completions['lesson-1@1']?.completedAt).toBe('2026-12-10T15:00:00.000Z');
    expect(mergedOnce.completions['lesson-3@1']?.lessonId).toBe('lesson-3');
    expect(mergedOnce.inProgressStep['lesson-2']).toBe(2);
    expect(mergedTwice).toEqual(mergedOnce);
  });
});
