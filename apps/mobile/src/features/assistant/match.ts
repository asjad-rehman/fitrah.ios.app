/**
 * Finds which written questions fit what someone typed. Runs on the phone only: nothing
 * typed is sent anywhere or stored. It suggests questions for the person to choose from and
 * never picks an answer for them.
 */
import { DRAFT_ANSWERS, type DraftAnswer } from '../../content/ask/answers';

/** Spellings and words that mean the same thing here, mapped to one form. */
const SAME: Record<string, string> = {
  salah: 'pray',
  salat: 'pray',
  salaat: 'pray',
  salaah: 'pray',
  namaz: 'pray',
  namaaz: 'pray',
  prayer: 'pray',
  prayers: 'pray',
  praying: 'pray',
  prays: 'pray',
  prayed: 'pray',
  wudu: 'wudu',
  wudhu: 'wudu',
  wuzu: 'wudu',
  wudoo: 'wudu',
  wuduu: 'wudu',
  ablution: 'wudu',
  ablutions: 'wudu',
  abolution: 'wudu',
  zakah: 'zakah',
  zakat: 'zakah',
  zakaat: 'zakah',
  zakaah: 'zakah',
  zakath: 'zakah',
  koran: 'quran',
  quran: 'quran',
  "qur'an": 'quran',
  kuran: 'quran',
  allah: 'allah',
  god: 'allah',
  allaah: 'allah',
  ramadan: 'ramadan',
  ramzan: 'ramadan',
  ramadhan: 'ramadan',
  ramazan: 'ramadan',
  fast: 'fast',
  fasting: 'fast',
  fasts: 'fast',
  fasted: 'fast',
  roza: 'fast',
  rozah: 'fast',
  sawm: 'fast',
  siyam: 'fast',
  shahada: 'shahadah',
  shahadah: 'shahadah',
  shahadatain: 'shahadah',
  period: 'period',
  periods: 'period',
  menstruation: 'period',
  menstruating: 'period',
  menses: 'period',
  haid: 'period',
  hayd: 'period',
  haidh: 'period',
  menstrual: 'period',
  ill: 'ill',
  sick: 'ill',
  illness: 'ill',
  sickness: 'ill',
  unwell: 'ill',
  poorly: 'ill',
  blood: 'bleed',
  bleed: 'bleed',
  bleeding: 'bleed',
  bleeds: 'bleed',
  bled: 'bleed',
  nosebleed: 'bleed',
  forgot: 'forget',
  forget: 'forget',
  forgetting: 'forget',
  forgotten: 'forget',
  mistake: 'forget',
  accident: 'forget',
  accidentally: 'forget',
  mistakenly: 'forget',
  miss: 'miss',
  missed: 'miss',
  missing: 'miss',
  skipped: 'miss',
  convert: 'convert',
  converted: 'convert',
  converting: 'convert',
  revert: 'convert',
  reverted: 'convert',
  reverting: 'convert',
  converts: 'convert',
  reverts: 'convert',
  muslim: 'muslim',
  muslims: 'muslim',
  moslem: 'muslim',
  break: 'break',
  breaks: 'break',
  broken: 'break',
  breaking: 'break',
  invalidate: 'break',
  invalidates: 'break',
  nullify: 'break',
  nullifies: 'break',
  spoil: 'break',
  spoils: 'break',
  eat: 'eat',
  eating: 'eat',
  ate: 'eat',
  eaten: 'eat',
  drink: 'eat',
  drank: 'eat',
  drinking: 'eat',
  mum: 'parent',
  mom: 'parent',
  mother: 'parent',
  father: 'parent',
  dad: 'parent',
  parents: 'parent',
  parent: 'parent',
  family: 'parent',
  relatives: 'parent',
  relative: 'parent',
  believe: 'believe',
  belief: 'believe',
  beliefs: 'believe',
  faith: 'believe',
  iman: 'believe',
  eman: 'believe',
  creed: 'believe',
  aqidah: 'believe',
  aqeedah: 'believe',
  doubt: 'doubt',
  doubts: 'doubt',
  doubting: 'doubt',
  unsure: 'doubt',
  waswas: 'doubt',
  waswasa: 'doubt',
  whispers: 'doubt',
  sin: 'sin',
  sins: 'sin',
  sinned: 'sin',
  forgive: 'forgive',
  forgiven: 'forgive',
  forgiveness: 'forgive',
  food: 'food',
  foods: 'food',
  meat: 'food',
  pork: 'food',
  pig: 'food',
  bacon: 'food',
  ham: 'food',
  diet: 'food',
  name: 'name',
  names: 'name',
  rename: 'name',
};

const STOP = new Set(
  (
    "a an the i im i'm me my we our you your is are am was were be been do does did doing " +
    'to of in on at for if it its this that these those and or but so with about as by from ' +
    'can could should would will shall must have has had what which who whom when where why ' +
    'how there then than not no yes ok okay please tell know want need get just still also ' +
    'some any all very really much many after while during into out up down over under'
  ).split(' '),
);

const strip = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function stem(word: string) {
  if (SAME[word]) return SAME[word]!;
  let w = word;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return SAME[w] ?? w;
}

/** Words that carry meaning, in one spelling each. */
export function words(text: string): string[] {
  return strip(text)
    .replace(/[’`]/g, "'")
    .split(/[^a-z']+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem)
    .filter((w) => !STOP.has(w));
}

function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  // One letter added, dropped or changed, or two letters swapped.
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return true;
  const rest = (x: string, y: string) => x === y;
  return (
    rest(a.slice(i + 1), b.slice(i + 1)) ||
    rest(a.slice(i), b.slice(i + 1)) ||
    rest(a.slice(i + 1), b.slice(i)) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a.slice(i + 2), b.slice(i + 2)))
  );
}

interface Entry {
  answer: DraftAnswer;
  /** How strongly each word points here: the question and keywords count more than the
   * other phrasings. */
  terms: Map<string, number>;
}

const ENTRIES: Entry[] = DRAFT_ANSWERS.map((answer) => {
  const terms = new Map<string, number>();
  for (const w of answer.phrasings.flatMap((t) => words(t))) terms.set(w, 0.7);
  for (const w of [answer.question, ...answer.keywords].flatMap((t) => words(t))) terms.set(w, 1);
  return { answer, terms };
});

const VOCABULARY = [...new Set(ENTRIES.flatMap((e) => [...e.terms.keys()]))];

/** Rarer words say more about which question is meant. */
const WEIGHT = new Map(
  VOCABULARY.map((term) => {
    const holders = ENTRIES.filter((e) => e.terms.has(term)).length;
    return [term, Math.log(1 + ENTRIES.length / holders)];
  }),
);

/** A misspelt word is read as the known word one letter away, if there is just one. */
function known(word: string) {
  // Short words are too easily one letter from another word: bread is not break.
  if (WEIGHT.has(word) || word.length < 6) return word;
  const close = VOCABULARY.filter((v) => v.length >= 5 && near(word, v));
  return close.length === 1 ? close[0]! : word;
}

export interface Suggestion {
  answer: DraftAnswer;
  score: number;
}

/** At most three questions that fit, best first, or none when nothing fits well. */
export function suggest(typed: string, limit = 3): Suggestion[] {
  const asked = [...new Set(words(typed).map(known))];
  if (asked.length === 0) return [];
  const scored = ENTRIES.map(({ answer, terms }) => {
    const hits = asked.filter((w) => terms.has(w));
    const score = hits.reduce((sum, w) => sum + (WEIGHT.get(w) ?? 0) * terms.get(w)!, 0);
    return { answer, score, hits: hits.length };
  }).filter((s) => s.score >= 1.6 || (s.hits >= 2 && s.score >= 1.2));
  if (scored.length === 0) return [];
  scored.sort((a, b) => b.score - a.score);
  const best = scored[0]!.score;
  return scored
    .filter((s) => s.score >= best * 0.6)
    .slice(0, limit)
    .map(({ answer, score }) => ({ answer, score }));
}

/** Words that may mean someone is in danger now. Checked before anything else is shown. */
const DANGER = [
  /\b(kill|hurt|harm|cut)(ing)? (my ?self|myself)\b/,
  /\bsuicid/,
  /\bself[- ]?harm/,
  /\bend (my|it all)\b|\bend my life\b/,
  /\b(want|wanna|going) to die\b/,
  /\bdon'?t want to (live|be alive)\b/,
  /\boverdos/,
  /\b(being|been|getting|get) (beaten|abused|hit)\b/,
  /\b(he|she|they|someone|my \w+) (hits|beats|abuses|threatens|threatened|hurts) me\b/,
  /\b(threaten|threatening|threatened) to (kill|hurt)\b/,
  /\bnot safe\b|\bunsafe\b|\bin danger\b/,
];

export function soundsUnsafe(typed: string) {
  const text = strip(typed).replace(/[’`]/g, "'").replace(/\s+/g, ' ');
  return DANGER.some((pattern) => pattern.test(text));
}
