import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  CAUTIONS,
  ILL_STEPS,
  NO_WATER_STEPS,
  SOCK_STEPS,
  TRAVEL_STEPS,
  hardshipGuides,
} from '../content/guides/hardship.ts';
import {
  PRAYER_STEPS,
  SCHOOL_ORDER,
  WUDU_STEPS,
  practiceGuides,
  practiceSources,
} from '../content/guides/practice.ts';

const rulings: { step: string; school: string; who: string; arabic: string; url: string }[] =
  JSON.parse(readFileSync(new URL('../../../../tools/rulings.json', import.meta.url), 'utf8'));

const HARDSHIP = [...NO_WATER_STEPS, ...ILL_STEPS, ...TRAVEL_STEPS, ...SOCK_STEPS];

describe('wudu and prayer guides', () => {
  it('state no rule for a school without its words and page in print', () => {
    for (const step of [...WUDU_STEPS, ...PRAYER_STEPS, ...HARDSHIP])
      for (const school of Object.keys(step.schools ?? {})) {
        const found = rulings.find((r) => r.step === step.id && r.school === school && !r.who);
        assert.ok(found?.arabic && found.url, `${step.id}, ${school}`);
      }
  });

  it('state nothing different for women without its words in print', () => {
    for (const step of [...WUDU_STEPS, ...PRAYER_STEPS])
      for (const school of Object.keys(step.womenInstead ?? {}))
        assert.ok(
          rulings.some((r) => r.step === step.id && r.school === school && r.who === 'women'),
          `${step.id}, ${school}`,
        );
  });

  it('cover all four schools wherever the positions differ', () => {
    for (const id of [
      'opening',
      'standing',
      'bowing',
      'rising',
      'prostrating',
      'final',
      'greeting',
    ])
      assert.deepEqual(
        Object.keys(PRAYER_STEPS.find((s) => s.id === `prayer-${id}`)!.schools!).sort(),
        [...SCHOOL_ORDER].sort(),
        id,
      );
  });

  it('never give a rule for illness, travel or socks to some schools and not others', () => {
    for (const step of HARDSHIP)
      if (step.schools)
        assert.deepEqual(Object.keys(step.schools).sort(), [...SCHOOL_ORDER].sort(), step.id);
  });

  it('send people to a doctor and a scholar about their own case', () => {
    for (const guide of hardshipGuides) {
      assert.match(CAUTIONS[guide.id]!, /Ask a scholar|and a scholar/);
      if (!['guide-prayer-travel', 'guide-socks'].includes(guide.id))
        assert.match(CAUTIONS[guide.id]!, /doctor/);
    }
  });

  it('give every school its own testimony, and a Maliki praying alone one greeting', () => {
    const final = PRAYER_STEPS.find((s) => s.id === 'prayer-final')!;
    for (const school of SCHOOL_ORDER) assert.ok(final.sayBySchool?.[school]?.arabic, school);
    const greeting = PRAYER_STEPS.find((s) => s.id === 'prayer-greeting')!;
    assert.match(greeting.schools!.maliki!, /say it once/);
    assert.notEqual(greeting.sayBySchool!.maliki!.arabic, greeting.say!.arabic);
  });

  it('stay drafts and cite only sources that exist', () => {
    const known = new Set(practiceSources.map((s) => s.id));
    for (const guide of [...practiceGuides, ...hardshipGuides]) {
      assert.equal(guide.status, 'draft');
      assert.equal(guide.review.decision, 'pending');
      for (const id of guide.sourceIds)
        assert.ok(known.has(id) || /bukhari|riyad|quran/.test(id), `${guide.id} cites ${id}`);
    }
    assert.equal(new Set(practiceSources.map((s) => s.url)).size, practiceSources.length);
  });
});
