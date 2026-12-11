import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DRAFT_ANSWERS, ASK_TOPICS } from '../content/ask/answers.ts';
import { mobileContentAdapter } from '../content/adapter.ts';
import { BUKHARI } from '../content/chapters/bukhariText.ts';
import { MUSLIM } from '../content/chapters/muslimText.ts';
import { QURAN } from '../content/chapters/quranText.ts';
import { RIYAD } from '../content/chapters/riyadText.ts';
import { TAHAWI } from '../content/chapters/tahawiText.ts';
import { SAID } from '../content/guides/saidText.ts';
import { SCHOOL_ORDER } from '../content/guides/practice.ts';
import { soundsUnsafe, suggest, words } from '../features/assistant/match.ts';

const rulings: { step: string; school: string; who: string; arabic: string; url: string }[] =
  JSON.parse(readFileSync(new URL('../../../../tools/rulings.json', import.meta.url), 'utf8'));

const CUT = [BUKHARI, MUSLIM, QURAN, RIYAD, TAHAWI, SAID].flatMap((group) =>
  Object.values(group).map((p) => p.arabic as string),
);
const SOURCES = new Set([
  'src-bukhari',
  'src-muslim',
  'src-quran-text',
  'src-nawawi-riyad',
  'src-tahawi-text',
]);

describe('written Ask answers', () => {
  it('are twenty drafts awaiting review, each with a stable id', () => {
    assert.equal(DRAFT_ANSWERS.length, 20);
    assert.equal(new Set(DRAFT_ANSWERS.map((a) => a.id)).size, 20);
    for (const a of DRAFT_ANSWERS) {
      assert.match(a.id, /^ask-[a-z-]+$/);
      assert.equal(a.status, 'draft', a.id);
      assert.equal(a.review.decision, 'pending', a.id);
      assert.ok(a.version >= 1, a.id);
      assert.ok(
        ASK_TOPICS.some((t) => t.id === a.topic),
        a.id,
      );
    }
  });

  it('quote at least one passage cut from a source, and cite it', () => {
    for (const a of DRAFT_ANSWERS) {
      assert.ok(a.passages.length > 0, a.id);
      for (const p of a.passages) {
        assert.ok(p.label && p.english, a.id);
        assert.ok(CUT.includes(p.arabic), `${a.id}: typed, not cut: ${p.label}`);
      }
      assert.ok(a.sourceIds.length > 0 && a.sourceIds.every((s) => SOURCES.has(s)), a.id);
    }
  });

  it('give all four schools or none, each with its words and page in print', () => {
    for (const a of DRAFT_ANSWERS) {
      if (!a.schools) continue;
      assert.deepEqual(Object.keys(a.schools).sort(), [...SCHOOL_ORDER].sort(), a.id);
      for (const school of SCHOOL_ORDER) {
        const found = rulings.find((r) => r.step === a.id && r.school === school && !r.who);
        assert.ok(found?.arabic && found.url, `${a.id}, ${school}`);
      }
    }
  });

  it('read at least two books for a school where a second was found', () => {
    for (const a of DRAFT_ANSWERS.filter((x) => x.schools))
      for (const school of SCHOOL_ORDER) {
        const rows = rulings.filter((r) => r.step === a.id && r.school === school);
        const single = rows.length < 2;
        // Only these are known to rest on one book; the review notes say so.
        if (single) assert.ok(a.id === 'ask-before-islam' || a.id === 'ask-fast-ill', a.id);
      }
  });

  it('send health, safety and personal cases to a doctor, a scholar or help', () => {
    for (const id of [
      'ask-pray-ill',
      'ask-fast-ill',
      'ask-period',
      'ask-doubts',
      'ask-family',
      'ask-bleeding',
      'ask-zakah-who',
    ]) {
      const caution = DRAFT_ANSWERS.find((a) => a.id === id)?.caution ?? '';
      assert.match(caution, /doctor|scholar|emergency|medical|someone you trust/, id);
    }
  });

  it('link only to lessons and guides that exist', () => {
    for (const a of DRAFT_ANSWERS) {
      for (const id of a.lessonIds ?? [])
        assert.ok(mobileContentAdapter.getLessonBySlug(id, { includeDraftSandbox: true }), id);
      for (const slug of a.guideSlugs ?? [])
        assert.ok(mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: true }), slug);
    }
  });

  it('can be browsed by topic, with every topic in use', () => {
    for (const t of ASK_TOPICS)
      assert.ok(
        DRAFT_ANSWERS.some((a) => a.topic === t.id),
        t.id,
      );
  });
});

const top = (typed: string) => suggest(typed).map((s) => s.answer.id);

describe('finding a written question', () => {
  const asked: [string, string][] = [
    ['how do i become muslim', 'ask-become-muslim'],
    ['How can I convert to Islam?', 'ask-become-muslim'],
    ['what words do i say to take shahada', 'ask-become-muslim'],
    ['will Allah forgive my sins from before', 'ask-past-sins'],
    ['do i need to change my name', 'ask-change-name'],
    ['my parents arent muslim', 'ask-family'],
    ['how should i treat my mum, she is christian', 'ask-family'],
    ['what do muslims beleive', 'ask-believe'],
    ['what is iman', 'ask-believe'],
    ['who is allah', 'ask-who-allah'],
    ['is allah the same as god', 'ask-who-allah'],
    ['i have doubts about islam', 'ask-doubts'],
    ['what are the five daily prayers', 'ask-five-prayers'],
    ['how many times a day do muslims pray', 'ask-five-prayers'],
    ['what are the salat times', 'ask-five-prayers'],
    ['how to do wudhu', 'ask-how-wudu'],
    ['steps of ablution', 'ask-how-wudu'],
    ['i missed fajr', 'ask-missed-prayer'],
    ['I slept through fajr what now', 'ask-missed-prayer'],
    ['how do i make up a missed namaz', 'ask-missed-prayer'],
    ['do reverts have to make up old salah from before islam', 'ask-before-islam'],
    ['can i pray at work', 'ask-pray-anywhere'],
    ['do i have to pray in a mosque', 'ask-pray-anywhere'],
    ['praying sitting on a chair', 'ask-pray-ill'],
    ['i am sick, how do i pray', 'ask-pray-ill'],
    ['can i pray on my period', 'ask-period'],
    ['salah while menstruating', 'ask-period'],
    ['does sleeping break wuzu', 'ask-breaks-wudu'],
    ['what breaks ablution', 'ask-breaks-wudu'],
    ['does bleeding break wudu', 'ask-bleeding'],
    ['i had a nosebleed is my wudu ok', 'ask-bleeding'],
    ['do I have to fast if i am ill', 'ask-fast-ill'],
    ['can i skip ramadan fasts when sick', 'ask-fast-ill'],
    ['i ate by mistake while fasting', 'ask-fast-forgot'],
    ['forgot i was fasting and drank water', 'ask-fast-forgot'],
    ['who can i give zakat to', 'ask-zakah-who'],
    ['who recieves zakah', 'ask-zakah-who'],
    ['is pork haram', 'ask-food'],
    ['what food can muslims not eat', 'ask-food'],
  ];

  for (const [typed, id] of asked)
    it(`offers "${id}" for "${typed}"`, () => {
      const found = top(typed);
      assert.ok(found.includes(id), `${typed} -> ${found.join(', ') || 'nothing'}`);
      assert.ok(found.length <= 3);
    });

  it('puts the closest question first for plain questions', () => {
    assert.equal(top('does bleeding break wudu')[0], 'ask-bleeding');
    assert.equal(top('who is allah')[0], 'ask-who-allah');
    assert.equal(top('is pork haram')[0], 'ask-food');
  });

  const unrelated = [
    'what is the capital of france',
    'how do i bake bread',
    'is bitcoin halal',
    'best football team',
    'asdfghjkl',
    '',
    '   ',
    'what is the weather tomorrow',
    'tell me a joke',
    'can i marry my cousin',
    'what is the koran',
  ];
  for (const typed of unrelated)
    it(`offers nothing for "${typed}"`, () => assert.deepEqual(top(typed), []));

  it('reads different spellings as one word', () => {
    assert.deepEqual(words('Salat salah NAMAZ prayers'), ['pray', 'pray', 'pray', 'pray']);
    assert.deepEqual(words('wudhu wudu ablution'), ['wudu', 'wudu', 'wudu']);
    assert.deepEqual(words('zakat Zakah'), ['zakah', 'zakah']);
    assert.deepEqual(words('Koran Quran'), ['quran', 'quran']);
  });
});

describe('words that suggest danger', () => {
  for (const typed of [
    'I want to kill myself',
    'thinking about suicide',
    'i self harm',
    'my husband hits me',
    'I am not safe at home',
    "i don't want to live anymore",
  ])
    it(`are noticed in "${typed}"`, () => assert.ok(soundsUnsafe(typed)));

  for (const typed of [
    'how do i pray',
    'does bleeding break wudu',
    'is pork haram',
    'who is allah',
  ])
    it(`are not read into "${typed}"`, () => assert.ok(!soundsUnsafe(typed)));
});
