import type { SourceRecord } from '../contracts';
import { buildChapter, choose, cited, type Draft } from './build';
import { BUKHARI } from './bukhariText';
import { BOOK } from './morals';
import { MUSLIM } from './muslimText';
import { QURAN } from './quranText';
import { RIYAD } from './riyadText';

export const muslimSources: SourceRecord[] = [
  {
    id: 'src-muslim',
    type: 'hadith',
    work: 'Sahih Muslim, by Muslim ibn al-Hajjaj (d. 261 AH)',
    locator:
      'Hadith number shown on each quote. Printed edition read through Qaf, 11 December 2026.',
    translationAttribution: 'Sabilo draft English. Not reviewed.',
    license: 'Classical text, public domain',
    url: 'https://app.turath.io/book/711',
    verificationStatus: 'pending_verification',
  },
];

const bukhari = cited('src-bukhari', BUKHARI);
const muslim = cited('src-muslim', MUSLIM);
const quran = cited('src-quran-text', QURAN);
const riyad = cited(BOOK, RIYAD);

/**
 * What the pillars mean, not how to perform them. Procedures differ between schools
 * and belong in Practice, after a scholar's review.
 */
const DRAFTS: Draft[] = [
  {
    id: 'duty-pillars',
    title: 'Built on five',
    objective: 'Name the five things this hadith says Islam is built on.',
    play: [
      {
        title: 'A building',
        body: [
          'The Prophet (peace be upon him) describes Islam as something built, with five things holding it up.',
        ],
        passage: RIYAD.pillars,
      },
      {
        kind: 'match',
        id: 'pillars-match',
        prompt: 'Match each pillar to what it is.',
        pairs: [
          { left: 'Shahadah', right: 'Testifying to belief' },
          { left: 'Salah', right: 'Prayer' },
          { left: 'Zakah', right: 'Giving from wealth' },
          { left: 'Sawm', right: 'Fasting Ramadan' },
          { left: 'Hajj', right: 'Pilgrimage to the House' },
        ],
        takeaway: 'You will hear these five words wherever Muslims learn.',
      },
      {
        title: 'What each one uses',
        body: [
          'Look at what they ask for: your words, your body, your wealth, your appetite and your travel. Each pillar reaches a different part of a life.',
        ],
      },
      {
        kind: 'sort',
        id: 'pillars-sort',
        prompt: 'Is it one of the five in this hadith?',
        bins: ['One of the five', 'Not listed here'],
        items: [
          { label: 'Prayer', bin: 0, why: '"Establishing prayer."' },
          { label: 'Reading history', bin: 1, why: 'It may be good, but it is not in this list.' },
          { label: 'Fasting Ramadan', bin: 0, why: '"Fasting Ramadan."' },
          {
            label: 'Kindness to neighbours',
            bin: 1,
            why: 'It matters greatly, as you saw in Morals, but it is not in this list.',
          },
        ],
        takeaway: 'The five hold the building up. They are not everything inside it.',
      },
      choose(
        'pillars-choose',
        'Which one comes first in the hadith?',
        'The testimony of faith is named first.',
        [
          ['Testifying to belief', 'Yes. The other four follow it.'],
          ['Fasting', 'No. In this wording it is named last.'],
          ['Pilgrimage', 'No. In this wording it is the fourth.'],
        ],
      ),
    ],
  },
  {
    id: 'duty-purity',
    title: 'Half of faith',
    objective: 'Explain why this chapter starts with being clean.',
    play: [
      {
        title: 'Three words in Arabic',
        body: ['Al-Nawawi places this short line in his chapter on the merit of wudu.'],
        passage: RIYAD.purity,
        note: 'For the steps of wudu, open Practice. They are waiting for a scholar to review them.',
      },
      {
        kind: 'gap',
        id: 'purity-gap',
        prompt: 'Finish the line.',
        before: 'Purity is',
        after: 'of faith.',
        options: ['half', 'the end', 'a small part'],
        answer: 'half',
        takeaway: 'A very large claim for something so ordinary.',
      },
      {
        title: 'Before you stand',
        body: [
          'Wudu is the washing that comes before prayer. It turns water and a few minutes into getting ready.',
        ],
      },
      {
        kind: 'spot',
        id: 'purity-spot',
        prompt: 'Which one fits this line?',
        statements: [
          {
            text: 'Getting ready for worship matters in itself.',
            right: true,
            why: 'The line gives purity a place of its own in faith.',
          },
          {
            text: 'Washing is a formality before the real thing.',
            right: false,
            why: '"Half of faith" is not how you describe a formality.',
          },
        ],
        takeaway: 'Preparation is part of it.',
      },
      choose(
        'purity-choose',
        'Where does al-Nawawi put this hadith?',
        'He puts it with the merit of wudu.',
        [
          ['In the chapter on the merit of wudu', 'Yes. That tells you how he read it.'],
          ['In the chapter on travel', 'No. It is with wudu.'],
          ['In the chapter on food', 'No. It is with wudu.'],
        ],
      ),
    ],
    reviewerNote:
      'Scholars explain "half of faith" in several ways. Add a sourced explanation before approval.',
  },
  {
    id: 'duty-prayer',
    title: 'A river at your door',
    objective: 'Explain the picture the Prophet (peace be upon him) gives for the five prayers.',
    play: [
      {
        title: 'Picture this',
        body: ['He begins with a question, and lets people answer it themselves.'],
        passage: RIYAD.river,
      },
      {
        kind: 'match',
        id: 'prayer-match',
        prompt: 'Match the picture to its meaning.',
        pairs: [
          { left: 'The river', right: 'The five prayers' },
          { left: 'Washing five times a day', right: 'Praying five times a day' },
          { left: 'The dirt', right: 'The wrongs wiped away' },
        ],
        takeaway: 'Nobody who washes five times a day stays dirty for long.',
      },
      {
        title: 'Why at your door?',
        body: [
          'The river is not far away. It is at the door, every day. That is how near the picture makes prayer.',
        ],
      },
      {
        kind: 'order',
        id: 'prayer-order',
        prompt: 'Put the conversation in order.',
        items: [
          'He asks about a river at the door',
          'They say no dirt would be left',
          'He says it is like the five prayers',
        ],
        takeaway: 'They worked out the answer before he told them what it meant.',
      },
      choose(
        'prayer-choose',
        'You feel you have made a mess of the day. What does this picture offer?',
        'There is another chance to wash, and soon.',
        [
          [
            'The next prayer is another wash',
            'Yes. In the picture, the river is there five times a day.',
          ],
          ['It is too late for today', 'No. The river is there again before the day ends.'],
          [
            'Only perfect people should come',
            'No. People come to a river because they need to wash.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'duty-zakah',
    title: 'From the rich, to the poor',
    objective: 'Explain where zakah comes from and where it goes.',
    play: [
      {
        title: 'Sent to Yemen',
        body: [
          "The Prophet (peace be upon him) sent Mu'adh to Yemen and told him what to teach, one step at a time. This is the step about wealth.",
        ],
        passage: RIYAD.zakah,
        note: 'How much is due, and who may receive it, has detailed rules. Ask a qualified person about your own case.',
      },
      {
        kind: 'gap',
        id: 'zakah-gap',
        prompt: 'Where does it go?',
        before: 'Taken from their rich and given to their',
        after: '.',
        options: ['poor', 'leaders', 'guests'],
        answer: 'poor',
        takeaway: 'It moves inside the community, from those who have to those who need.',
      },
      {
        title: 'A duty, with a limit',
        body: [
          "Straight after, he warns Mu'adh not to take the best of what people own, and to fear wronging them.",
        ],
        passage: RIYAD.wronged,
      },
      {
        kind: 'sort',
        id: 'zakah-sort',
        prompt: "What was Mu'adh told to do?",
        bins: ['Told to do', 'Told to avoid'],
        items: [
          {
            label: 'Teach one step at a time',
            bin: 0,
            why: 'Each step begins "if they accept that".',
          },
          {
            label: "Take the best of people's property",
            bin: 1,
            why: 'He is warned against this.',
          },
          { label: 'Give it to their poor', bin: 0, why: 'That is where it goes.' },
          {
            label: 'Wrong someone while collecting',
            bin: 1,
            why: 'He is told to beware their prayer.',
          },
        ],
        takeaway: 'Even a duty has to be carried out fairly.',
      },
      choose(
        'zakah-choose',
        'Why is the prayer of someone wronged mentioned here?',
        'Collecting a duty does not excuse injustice.',
        [
          [
            'Because a duty can be collected unfairly',
            'Yes. The warning is to the one doing the collecting.',
          ],
          ['Because the poor should not complain', 'No. The warning is not aimed at them.'],
          ['Because prayer replaces zakah', 'No. The hadith asks for both.'],
        ],
      ),
    ],
  },
  {
    id: 'duty-fasting',
    title: 'A shield and two joys',
    objective: 'Explain how fasting is described beyond food and drink.',
    play: [
      {
        title: 'A shield',
        body: ['Notice that this part says nothing about food.'],
        passage: RIYAD.shield,
        note: 'If fasting could harm your health, speak to a doctor and a qualified scholar. Some people are excused.',
      },
      {
        kind: 'sort',
        id: 'fasting-sort',
        prompt: 'You are fasting and someone insults you.',
        bins: ['Fits the hadith', 'Does not'],
        items: [
          { label: 'Say "I am fasting"', bin: 0, why: 'These are the words it gives you.' },
          { label: 'Shout back', bin: 1, why: '"Let him not shout."' },
          { label: 'Let it pass', bin: 0, why: 'You keep the shield up.' },
          { label: 'Answer with something crude', bin: 1, why: '"Let him not speak obscenely."' },
        ],
        takeaway: 'The fast covers the tongue as well as the stomach.',
      },
      {
        title: 'Two joys',
        body: ['The same hadith ends with something lighter.'],
        passage: RIYAD.joys,
      },
      {
        kind: 'match',
        id: 'fasting-match',
        prompt: 'Match each phrase to its meaning.',
        pairs: [
          { left: 'A shield', right: 'It protects you' },
          { left: 'The first joy', right: 'Breaking the fast' },
          { left: 'The second joy', right: 'Meeting your Lord' },
        ],
        takeaway: 'One joy comes every evening. The other is still ahead.',
      },
      choose(
        'fasting-choose',
        'Why call fasting a shield?',
        'It guards how you act, not only what you eat.',
        [
          [
            'It holds back harm, including your own words',
            'Yes. The very next words are about speech and shouting.',
          ],
          ['It stops you feeling hungry', 'No. Hunger is part of a fast.'],
          ['It is only for soldiers', 'No. It is said about anyone who fasts.'],
        ],
      ),
    ],
    reviewerNote: 'Check the health note.',
  },
  {
    id: 'duty-hajj',
    title: 'Like the day you were born',
    objective: 'Explain what this hadith asks of a pilgrim, and what it promises.',
    play: [
      {
        title: 'A journey that clears',
        body: ['One sentence, with a condition and a promise.'],
        passage: RIYAD.hajj,
      },
      {
        kind: 'gap',
        id: 'hajj-gap',
        prompt: 'Finish the promise.',
        before: 'returns as he was on the day',
        after: '.',
        options: ['his mother bore him', 'he set out', 'he first prayed'],
        answer: 'his mother bore him',
        takeaway: 'It is a picture of a completely clean start.',
      },
      {
        title: 'The condition',
        body: [
          'The promise is tied to how you travel: without obscene speech and without wrongdoing. Crowds and heat are exactly where that becomes hard.',
        ],
      },
      {
        kind: 'spot',
        id: 'hajj-spot',
        prompt: 'Which pilgrim is this hadith describing?',
        statements: [
          {
            text: 'One who keeps their tongue and conduct clean.',
            right: true,
            why: 'Those are the two conditions it names.',
          },
          { text: 'One who reaches Makkah fastest.', right: false, why: 'Speed is not mentioned.' },
        ],
        takeaway: 'How you go matters as much as arriving.',
      },
      choose(
        'hajj-choose',
        'What do fasting and Hajj ask for in common?',
        'Both ask you to guard what you say and do.',
        [
          ['Guarding your speech and conduct', 'Yes. Both hadith name obscene speech.'],
          ['Staying silent all day', 'No. Neither one asks for silence.'],
          ['Travelling to Makkah', 'No. Only Hajj does.'],
        ],
      ),
    ],
  },
  {
    id: 'duty-ill',
    title: 'When you are ill',
    objective: 'Explain what the Prophet (peace be upon him) told someone who could not stand.',
    play: [
      {
        title: 'He asked',
        body: [
          'Imran ibn Husayn had a painful condition, and an awkward one. He went and asked how to pray with it.',
        ],
        passage: bukhari.sitting,
        note: 'If you are ill, ask a doctor what is safe for you, and a scholar about your own prayer.',
      },
      {
        kind: 'order',
        id: 'ill-order',
        prompt: 'Put the three ways in the order he was given them.',
        items: ['Standing', 'Sitting', 'Lying on your side'],
        takeaway: 'Each one is there for someone who cannot do the one before it.',
      },
      {
        title: 'One short line',
        body: ['The last verse of the longest chapter in the Quran opens with this.'],
        passage: quran.capacity,
      },
      {
        kind: 'gap',
        id: 'ill-gap',
        prompt: 'Finish the meaning.',
        before: 'God does not ask of any soul more than it is',
        after: '.',
        options: ['able to do', 'used to doing', 'praised for doing'],
        answer: 'able to do',
        takeaway: 'What you are asked for is measured by what you can do.',
      },
      {
        title: 'What you had to stop',
        body: ['Illness can also take away good things you did every day. This is about those.'],
        passage: riyad.excused,
      },
      {
        kind: 'sort',
        id: 'ill-sort',
        prompt: 'Sami is too ill to stand this week. Does it fit what you have read?',
        bins: ['Fits', 'Does not fit'],
        items: [
          { label: 'He prays sitting down', bin: 0, why: '"If you cannot, then sitting."' },
          {
            label: 'He thinks his usual good deeds are lost',
            bin: 1,
            why: 'What he used to do is written for him just the same.',
          },
          {
            label: 'He forces himself up until he falls',
            bin: 1,
            why: 'No soul is asked for more than it is able to do.',
          },
          {
            label: 'He stands again once he can',
            bin: 0,
            why: 'Standing comes first in the answer. Sitting is for when you cannot.',
          },
        ],
        takeaway: 'The way he prays has changed. That he prays has not.',
      },
      choose(
        'ill-choose',
        'A friend is ill, prays sitting down and feels ashamed. What could you tell them?',
        'Sitting is the answer the Prophet (peace be upon him) gave.',
        [
          [
            'Someone asked about this, and was told to sit',
            'Yes. The question was asked long ago, and answered kindly.',
          ],
          [
            'It would be better not to pray',
            'No. He was given a way to pray, not a reason to stop.',
          ],
          ['Only people who stand are heard', 'No. Nothing here says that.'],
        ],
      ),
    ],
    reviewerNote:
      'Check which deeds the hadith on reward covers, and that nothing reads as medical advice. Fasting while ill is not covered.',
  },
  {
    id: 'duty-travel',
    title: 'When you are travelling',
    objective: 'Explain why the prayer is shorter on a journey.',
    play: [
      {
        title: 'A good question',
        body: [
          'On a long journey Zuhr, Asr and Isha go from four units to two. Fajr stays at two and Maghrib at three.',
          "Ya'la ibn Umayyah noticed something. The verse about it speaks of fear, and by then people were safe.",
        ],
        passage: muslim.asked,
      },
      {
        kind: 'spot',
        id: 'travel-spot',
        prompt: "What puzzled Ya'la?",
        statements: [
          {
            text: 'The verse speaks of fear, but people were safe.',
            right: true,
            why: '"But people are safe now!"',
          },
          {
            text: 'The journey was too short to count.',
            right: false,
            why: 'He says nothing about distance.',
          },
        ],
        takeaway: 'He read closely, noticed a gap, and asked.',
      },
      {
        title: 'Umar had wondered too',
        body: ['Umar does not brush him off. He had once taken the same question further.'],
        passage: muslim.gift,
      },
      {
        kind: 'order',
        id: 'travel-order',
        prompt: 'Put it in the order it happened.',
        items: [
          'Umar wonders about the verse',
          'Umar asks the Prophet (peace be upon him)',
          "Ya'la brings Umar the same question",
          "Umar passes the answer on to Ya'la",
        ],
        takeaway: 'One person asked, and the answer reached everyone after him.',
      },
      {
        title: 'Which one changed?',
        body: [
          'Aisha remembers how it began, and it may be the other way round from what you expect.',
        ],
        passage: muslim.began,
        note: 'The schools differ on whether you must shorten, how far you have to be going, and how long you can stay. Practice shows each school on its own.',
      },
      {
        kind: 'match',
        id: 'travel-match',
        prompt: 'Match each prayer to its length on a long journey.',
        pairs: [
          { left: 'Zuhr', right: 'Four become two' },
          { left: 'Maghrib', right: 'Stays at three' },
          { left: 'Fajr', right: 'Stays at two' },
        ],
        takeaway: 'Only the prayers of four units get shorter.',
      },
      choose(
        'travel-choose',
        'Someone says a shorter prayer is for lazy travellers. What does the hadith call it?',
        'You can take a gift with thanks.',
        [
          ['A gift to accept', 'Yes. "So accept His gift."'],
          ['A punishment for leaving home', 'No. It is called a gift.'],
          [
            'A rule only for dangerous roads',
            "No. That is exactly what Ya'la asked, and the answer was still a gift.",
          ],
        ],
      ),
    ],
    cites: ['src-ibn-rushd-bidayah', 'src-qayrawani-risalah'],
    reviewerNote:
      'The Arabic word translated as "gift" is sadaqah, usually "charity". The hadith quotes Quran 4:101 without its opening words. Check that the translation of the verse is fair to its context. That Maghrib is not shortened is from the Risalah, vol. 1, pp. 45 to 46.',
  },
];

const built = buildChapter(DRAFTS, {
  stageId: 'stage-understand',
  sourceIds: [BOOK],
  schoolScope: 'Meaning only. Details differ between the Sunni schools',
  check: 'Check the Arabic against a printed edition, the draft English, and each explanation.',
});
export const obligationsLessons = built.lessons;
export const obligationsExercises = built.exercises;
export const obligationsBeats = built.beats;
