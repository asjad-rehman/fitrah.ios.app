import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHAPTERS } from '../content/world.ts';
import {
  applyEvent,
  chestReady,
  chooseGuide,
  emptyGame,
  guideOf,
  hostFor,
  levelFor,
  openChest,
  ownedOutfits,
  parseGame,
  questsFor,
  sparkTotal,
  wear,
  type GameState,
} from '../state/game.ts';
import { createEmptyGuestStore, toggleGuideStep } from '../state/storage.ts';

const day = (n: number) => new Date(2026, 11, n, 12);
const unit = CHAPTERS.find((c) => c.id === 'belief')!.units[0]!;
const finished = (ids: string[]) => ({
  ...createEmptyGuestStore(),
  records: ids.map((lessonId) => ({
    lessonId,
    lessonVersion: 1,
    status: 'completed' as const,
    currentStepIndex: 5,
    updatedAt: '2026-12-11T00:00:00.000Z',
  })),
});
const bonus = (s: GameState) => Object.values(s.ledger).reduce((a, b) => a + b, 0);

describe('learning days', () => {
  it('count each day once and never reset after a gap', () => {
    let s = emptyGame(day(1));
    s = applyEvent(s, { type: 'lesson', lessonId: 'a' }, day(1));
    s = applyEvent(s, { type: 'lesson', lessonId: 'b' }, day(1));
    assert.equal(s.days.count, 1);
    s = applyEvent(s, { type: 'review', lessonIds: ['a'] }, day(20));
    assert.equal(s.days.count, 2);
  });
});

describe('quests', () => {
  it('offer three different ones each day, always including a lesson', () => {
    for (let n = 1; n <= 28; n += 1) {
      const ids = questsFor(`2026-12-${String(n).padStart(2, '0')}`).map((q) => q.id);
      assert.equal(new Set(ids).size, 3);
      assert.ok(ids.includes('lesson'));
    }
  });

  it('pay once, and missing a day takes nothing away', () => {
    let s = applyEvent(emptyGame(day(1)), { type: 'lesson', lessonId: 'a' }, day(1));
    const earned = bonus(s);
    assert.ok(earned >= 15);
    s = applyEvent(s, { type: 'lesson', lessonId: 'b' }, day(1));
    assert.equal(bonus(s), earned);
    assert.equal(bonus(parseGame(JSON.stringify(s), day(25))), earned);
  });
});

describe('chests', () => {
  it('open only when the unit is finished, and only once', () => {
    const start = emptyGame(day(1));
    const part = finished(unit.lessonIds.slice(0, 1));
    assert.equal(chestReady(unit, part), false);
    assert.equal(openChest(start, unit, part), start);
    const done = finished(unit.lessonIds);
    const opened = openChest(start, unit, done);
    assert.equal(bonus(opened), 40);
    assert.equal(openChest(opened, unit, done), opened);
    assert.deepEqual(
      ownedOutfits(opened).map((o) => o.id),
      ['jamal-night'],
    );
    assert.equal(wear(opened, 'jamal-night').outfits.jamal, 'jamal-night');
    assert.equal(wear(opened, 'nahla-water'), opened);
  });
});

describe('worship and giving', () => {
  it('never earn sparks', () => {
    const guest = toggleGuideStep(createEmptyGuestStore(), 'guide-salah-two-rakah', 'salah-1');
    assert.equal(sparkTotal(emptyGame(day(1)), guest), 0);
  });
});

describe('levels and saved state', () => {
  it('rise with sparks and describe what is next', () => {
    assert.equal(levelFor(0).name, 'Packing');
    assert.equal(levelFor(95).name, 'Oasis');
    assert.equal(levelFor(99999).next, null);
  });

  it('start fresh from damaged data instead of failing', () => {
    for (const raw of [null, '', '{', '[]', '{"schemaVersion":9}']) {
      assert.deepEqual(parseGame(raw, day(1)), emptyGame(day(1)));
    }
    const odd = parseGame(
      '{"schemaVersion":1,"ledger":{"x":-5,"y":"z","ok":5},"days":{"count":-2}}',
      day(1),
    );
    assert.deepEqual(odd.ledger, { ok: 5 });
    assert.equal(odd.days.count, 0);
  });
});

describe('choosing a guide', () => {
  it('starts with Fanoos and lets the learner pick Nuqta the ladybug', () => {
    const fresh = emptyGame(day(1));
    assert.equal(guideOf(fresh), 'fanoos');
    const picked = chooseGuide(fresh, 'nuqta');
    assert.equal(guideOf(picked), 'nuqta');
    assert.equal(chooseGuide(picked, 'nuqta'), picked, 'choosing the same guide changes nothing');
  });

  it('puts the guide where Fanoos hosts and leaves the other hosts alone', () => {
    const picked = chooseGuide(emptyGame(day(1)), 'nuqta');
    assert.equal(hostFor(picked, 'fanoos'), 'nuqta');
    assert.equal(hostFor(picked, 'jamal'), 'jamal');
    assert.equal(hostFor(emptyGame(day(1)), 'fanoos'), 'fanoos');
  });

  it('keeps the guide across a save and ignores a name it does not know', () => {
    const picked = chooseGuide(emptyGame(day(1)), 'nuqta');
    assert.equal(guideOf(parseGame(JSON.stringify(picked), day(2))), 'nuqta');
    const tampered = JSON.stringify({ ...picked, guide: 'dragon' });
    assert.equal(guideOf(parseGame(tampered, day(2))), 'fanoos');
    assert.equal(chooseGuide(emptyGame(day(1)), 'dragon' as never).guide, undefined);
  });
});
