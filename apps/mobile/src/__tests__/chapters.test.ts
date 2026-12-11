import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activityProblems, shuffled } from '../content/activities.ts';
import { mobileContentAdapter } from '../content/adapter.ts';
import { beliefBeats, beliefLessons } from '../content/chapters/belief.ts';
import { BUKHARI } from '../content/chapters/bukhariText.ts';
import { everydayBeats, everydayLessons } from '../content/chapters/everyday.ts';
import { moralsBeats, moralsLessons } from '../content/chapters/morals.ts';
import { obligationsBeats, obligationsLessons } from '../content/chapters/obligations.ts';
import { MUSLIM } from '../content/chapters/muslimText.ts';
import { prophetBeats, prophetLessons } from '../content/chapters/prophet.ts';
import { quranBeats, quranLessons } from '../content/chapters/quran.ts';
import { QURAN, SCHOLARS } from '../content/chapters/quranText.ts';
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

  it('can be won in full: every outfit is in exactly one chest', () => {
    const prizes = CHAPTERS.flatMap((c) =>
      c.units.flatMap((u) => (u.chest?.outfitId ? [u.chest.outfitId] : [])),
    );
    assert.deepEqual([...prizes].sort(), OUTFITS.map((o) => o.id).sort());
  });

  it('give every written unit a chest, its own words and something new in its place', () => {
    const units = CHAPTERS.flatMap((c) => c.units).filter((u) => u.lessonIds.length);
    for (const u of units) assert.ok(u.chest && u.mastery, u.id);
    const adds = units.map((u) => u.chest!.adds);
    assert.equal(new Set(adds).size, adds.length);
  });

  it('never reuse an exercise id', () => {
    const ids = WRITTEN.flatMap(({ beats }) =>
      Object.values(beats).flatMap((play) =>
        play.flatMap((b) => (b.type === 'do' ? [b.activity.id] : [])),
      ),
    );
    assert.equal(ids.length, new Set(ids).size);
  });
});

const BOOK = 'src-nawawi-riyad';
const QUOTED: [source: string, texts: Record<string, { arabic: string }>][] = [
  ['src-tahawi-text', TAHAWI],
  [BOOK, RIYAD],
  ['src-bukhari', BUKHARI],
  ['src-muslim', MUSLIM],
  ['src-quran-text', QURAN],
];
const WRITTEN = [
  { name: 'Belief', lessons: beliefLessons, beats: beliefBeats },
  { name: 'Obligations', lessons: obligationsLessons, beats: obligationsBeats },
  { name: 'Morals', lessons: moralsLessons, beats: moralsBeats },
  { name: "The Prophet's life", lessons: prophetLessons, beats: prophetBeats },
  { name: 'The Quran', lessons: quranLessons, beats: quranBeats },
  { name: 'Everyday life', lessons: everydayLessons, beats: everydayBeats },
];

for (const { name, lessons, beats } of WRITTEN) {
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
      const scholars = Object.values(SCHOLARS).map((p) => p.arabic as string);
      for (const lesson of lessons) {
        const quoted = lesson.steps.flatMap((s) => (s.excerpt ? [s.excerpt.arabic] : []));
        assert.ok(quoted.length > 0, lesson.id);
        for (const text of quoted) {
          const from = QUOTED.find(([, texts]) =>
            Object.values(texts).some((p) => p.arabic === text),
          );
          // Anything not cut from a known source file would be a typed quotation.
          assert.ok(from || scholars.includes(text), `${lesson.id}: ${text}`);
          if (from) assert.ok(lesson.sourceIds.includes(from[0]), `${lesson.id} cites ${from[0]}`);
          else
            assert.ok(
              lesson.sourceIds.some((id) => /qurtubi|ghazali/.test(id)),
              lesson.id,
            );
        }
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
