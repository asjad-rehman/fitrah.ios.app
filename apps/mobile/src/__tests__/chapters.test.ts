import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activityProblems, shuffled } from '../content/activities.ts';
import { mobileContentAdapter } from '../content/adapter.ts';
import { beliefBeats, beliefLessons } from '../content/chapters/belief.ts';
import { moralsBeats, moralsLessons } from '../content/chapters/morals.ts';
import { obligationsBeats, obligationsLessons } from '../content/chapters/obligations.ts';
import { RIYAD } from '../content/chapters/riyadText.ts';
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

const WRITTEN = [
  {
    name: 'Belief',
    lessons: beliefLessons,
    beats: beliefBeats,
    quotes: TAHAWI,
    sources: ['src-tahawi-text', 'src-maydani-commentary'],
  },
  {
    name: 'Morals',
    lessons: moralsLessons,
    beats: moralsBeats,
    quotes: RIYAD,
    sources: ['src-nawawi-riyad'],
  },
  {
    name: 'Obligations',
    lessons: obligationsLessons,
    beats: obligationsBeats,
    quotes: RIYAD,
    sources: ['src-nawawi-riyad'],
  },
];

for (const { name, lessons, beats, quotes, sources } of WRITTEN) {
  describe(`${name} lessons`, () => {
    it('stay hidden until the Sandbox is on', () => {
      for (const lesson of lessons) {
        assert.equal(lesson.status, 'draft');
        const hidden = { includeDraftSandbox: false };
        assert.equal(mobileContentAdapter.getLessonBySlug(lesson.slug, hidden), undefined);
        assert.deepEqual(mobileContentAdapter.getBeats(lesson, hidden), []);
      }
    });

    it('quote their source, cite it and await review', () => {
      const passages = Object.values(quotes).map((p) => p.arabic as string);
      for (const lesson of lessons) {
        const quoted = lesson.steps.flatMap((s) => (s.excerpt ? [s.excerpt.arabic] : []));
        assert.ok(quoted.length > 0, lesson.id);
        assert.ok(
          quoted.every((q) => passages.includes(q)),
          lesson.id,
        );
        assert.deepEqual(lesson.sourceIds, sources);
        assert.equal(lesson.review.decision, 'pending');
      }
    });

    it('are playable: every exercise is sound and every card is shown once, in order', () => {
      for (const lesson of lessons) {
        const play = beats[lesson.id]!;
        const cards = play.flatMap((b) => (b.type === 'read' ? [b.step] : []));
        assert.deepEqual(
          cards,
          lesson.steps.map((_, i) => i),
          lesson.id,
        );
        const exercises = play.flatMap((b) => (b.type === 'do' ? [b.activity] : []));
        assert.ok(exercises.length >= 3, lesson.id);
        for (const a of exercises) assert.deepEqual(activityProblems(a), [], a.id);
      }
    });
  });
}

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
