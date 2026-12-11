import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeLearningSummary } from '../state/milestones.ts';
import { createEmptyGuestStore, toggleGuideStep, upsertLessonRecord } from '../state/storage.ts';

describe('learning-only milestones and knowledge badges', () => {
  it('starts with zero earned badges and unlocks them strictly from learning activities', () => {
    let store = createEmptyGuestStore();
    const initial = computeLearningSummary(store);
    assert.equal(initial.earnedBadgesCount, 0);
    assert.equal(initial.completedLessons, 0);
    assert.equal(initial.rehearsedStepsTotal, 0);

    // 1. Choosing a starting point earns First Step
    store = { ...store, startingPoint: 'exploring' };
    assert.equal(
      computeLearningSummary(store).badges.find((b) => b.id === 'badge-first-step')?.earned,
      true,
    );

    // 2. Starting a lesson earns Careful Reader (not Lesson Milestone yet)
    store = upsertLessonRecord(store, {
      lessonId: 'lesson-believe-who-is-allah',
      lessonVersion: 1,
      status: 'in_progress',
      currentStepIndex: 1,
      updatedAt: '2026-12-10T12:00:00.000Z',
    });
    let summary = computeLearningSummary(store);
    assert.equal(summary.badges.find((b) => b.id === 'badge-careful-reader')?.earned, true);
    assert.equal(summary.badges.find((b) => b.id === 'badge-first-lesson')?.earned, false);

    // 3. Completing the lesson earns Lesson Milestone and records a refresher
    store = upsertLessonRecord(store, {
      lessonId: 'lesson-believe-who-is-allah',
      lessonVersion: 1,
      status: 'completed',
      currentStepIndex: 3,
      updatedAt: '2026-12-10T12:05:00.000Z',
      completedAt: '2026-12-10T12:05:00.000Z',
      reviewDueAt: '2026-12-17T12:05:00.000Z',
    });
    summary = computeLearningSummary(store);
    assert.equal(summary.completedLessons, 1);
    assert.equal(summary.refreshersCount, 1);
    assert.equal(summary.badges.find((b) => b.id === 'badge-first-lesson')?.earned, true);

    // 4. Rehearsing Practice & First Ramadan steps unlocks Hands-On Rehearsal & Ramadan Orientation
    store = toggleGuideStep(store, 'guide-wudu-basics', 'wudu-1-intention');
    store = toggleGuideStep(store, 'guide-first-ramadan', 'ramadan-1-rhythm');
    summary = computeLearningSummary(store);
    assert.equal(summary.rehearsedGuides, 2);
    assert.equal(summary.rehearsedStepsTotal, 2);
    assert.equal(summary.earnedBadgesCount, summary.badges.length);
  });
});

describe('sparks', () => {
  const lesson = (patch: object) => ({
    lessonId: 'lesson-a',
    lessonVersion: 1,
    status: 'completed' as const,
    currentStepIndex: 3,
    updatedAt: '2026-12-10T00:00:00.000Z',
    ...patch,
  });
  const sparks = (patch: object) =>
    computeLearningSummary({ ...createEmptyGuestStore(), ...patch }).sparks;

  it('come only from finished lessons', () => {
    assert.equal(sparks({ records: [lesson({})] }), 30);
    assert.equal(sparks({ records: [lesson({ status: 'in_progress' })] }), 0);
  });

  it('count a lesson once across versions', () => {
    assert.equal(sparks({ records: [lesson({}), lesson({ lessonVersion: 2 })] }), 30);
  });

  it('are never earned by rehearsing Wudu, prayer or Ramadan steps', () => {
    assert.equal(
      sparks({
        rehearsedGuideSteps: { 'guide-wudu-basics': ['a', 'b'], 'guide-first-ramadan': ['c'] },
      }),
      0,
    );
  });
});
