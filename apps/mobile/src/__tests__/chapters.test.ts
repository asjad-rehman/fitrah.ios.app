import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activityProblems, shuffled } from '../content/activities.ts';
import { mobileContentAdapter } from '../content/adapter.ts';
import { beliefBeats, beliefLessons } from '../content/chapters/belief.ts';
import { TAHAWI } from '../content/chapters/tahawiText.ts';
import { CHAPTERS } from '../content/world.ts';
import { OUTFITS } from '../state/game.ts';

describe('chapters', () => {
  it('only point at lessons that exist, and place every lesson once', () => {
    const placed = CHAPTERS.flatMap((c) => c.units.flatMap((u) => u.lessonIds));
    const written = mobileContentAdapter
      .getCatalog({ includeDraftSandbox: true })
      .lessons.map((l) => l.id);
    assert.deepEqual([...placed].sort(), [...written].sort());
  });

  it('give every chest a real, different outfit', () => {
    const prizes = CHAPTERS.flatMap((c) =>
      c.units.flatMap((u) => (u.chest ? [u.chest.outfitId] : [])),
    );
    assert.equal(new Set(prizes).size, prizes.length);
    assert.ok(prizes.every((id) => OUTFITS.some((o) => o.id === id)));
  });
});

describe('Belief lessons', () => {
  it('stay hidden until the Sandbox is on', () => {
    for (const lesson of beliefLessons) {
      assert.equal(lesson.status, 'draft');
      assert.equal(
        mobileContentAdapter.getLessonBySlug(lesson.slug, { includeDraftSandbox: false }),
        undefined,
      );
      assert.deepEqual(mobileContentAdapter.getBeats(lesson, { includeDraftSandbox: false }), []);
    }
  });

  it('each quote the creed, cite both sources and await review', () => {
    const passages = Object.values(TAHAWI).map((p) => p.arabic as string);
    for (const lesson of beliefLessons) {
      assert.ok(
        lesson.steps.some((s) => s.excerpt && passages.includes(s.excerpt.arabic)),
        lesson.id,
      );
      assert.deepEqual(lesson.sourceIds, ['src-tahawi-text', 'src-maydani-commentary']);
      assert.equal(lesson.review.decision, 'pending');
    }
  });

  it('are playable: every exercise is sound and every card is shown once, in order', () => {
    for (const lesson of beliefLessons) {
      const beats = beliefBeats[lesson.id]!;
      const cards = beats.flatMap((b) => (b.type === 'read' ? [b.step] : []));
      assert.deepEqual(
        cards,
        lesson.steps.map((_, i) => i),
        lesson.id,
      );
      const exercises = beats.flatMap((b) => (b.type === 'do' ? [b.activity] : []));
      assert.ok(exercises.length >= 3, lesson.id);
      for (const a of exercises) assert.deepEqual(activityProblems(a), [], a.id);
    }
  });
});

describe('shuffling', () => {
  it('is stable, keeps every item, and never opens already solved', () => {
    for (const seed of ['a', 'b', 'c', 'one-match', 'eternal-order']) {
      const items = ['1', '2', '3', '4'];
      const once = shuffled(items, seed);
      assert.deepEqual(once, shuffled(items, seed));
      assert.deepEqual([...once].sort(), items);
      assert.notDeepEqual(once, items);
    }
  });
});
