import type { SourceRecord } from '../contracts';
import { buildChapter, choose, type Draft } from './build';
import { RIYAD } from './riyadText';

export const BOOK = 'src-nawawi-riyad';

/** Shared by Morals and Obligations. */
export const riyadSources: SourceRecord[] = [
  {
    id: BOOK,
    type: 'hadith',
    work: 'Riyad al-Salihin, by Yahya ibn Sharaf al-Nawawi (d. 676 AH)',
    locator:
      'Hadith number shown on each quote, marked there as agreed upon by al-Bukhari and Muslim unless it says otherwise; Arabic Wikisource text, opened 11 December 2026. Not yet compared with a printed edition.',
    translationAttribution: 'Sabilo draft English. Not reviewed.',
    license: 'Classical text, public domain',
    url: 'https://ar.wikisource.org/wiki/رياض_الصالحين',
    verificationStatus: 'pending_verification',
  },
];

const DRAFTS: Draft[] = [
  {
    id: 'morals-truth',
    title: 'Where truth leads',
    objective: 'Explain the two roads this hadith describes.',
    play: [
      {
        title: 'Two roads',
        body: ['Al-Nawawi opens his chapter on truthfulness with this.'],
        passage: RIYAD.truth,
      },
      {
        kind: 'order',
        id: 'truth-order',
        prompt: 'Put the first road in order.',
        items: ['Truthfulness', 'Goodness', 'Paradise'],
        takeaway: 'Each one leads on to the next.',
      },
      {
        title: 'Keeps telling',
        body: [
          'Look at the words "keeps telling the truth until". They describe something done again and again.',
          'One true sentence is a step. Many steps make a road.',
        ],
      },
      {
        kind: 'sort',
        id: 'truth-sort',
        prompt: 'Which road is each one on?',
        bins: ['Truth', 'Lying'],
        items: [
          { label: 'Leads to goodness', bin: 0, why: 'The first road begins this way.' },
          {
            label: 'Leads to wrongdoing',
            bin: 1,
            why: 'The hadith says lying leads to wrongdoing.',
          },
          {
            label: 'Written with God as truthful',
            bin: 0,
            why: 'This follows from a habit of truth.',
          },
          {
            label: 'Written with God as a liar',
            bin: 1,
            why: 'This follows from a habit of lying.',
          },
        ],
        takeaway: 'Both roads are built by habit.',
      },
      choose(
        'truth-choose',
        '"One small lie changes nothing." What does the hadith ask us to notice?',
        'It looks at where a habit is heading.',
        [
          [
            'Where repeated lies lead',
            'Yes. "Keeps lying until" is about a direction, not one moment.',
          ],
          ['That small lies do not count', 'No. It makes no exception for small ones.'],
          ['That only promises must be true', 'No. It speaks about truthfulness in general.'],
        ],
      ),
    ],
  },
  {
    id: 'morals-trust',
    title: 'Three signs',
    objective: 'Name the three signs and spot them in everyday choices.',
    play: [
      {
        title: 'Speech, promises, trust',
        body: ['Three ordinary moments, and what can go wrong in each.'],
        passage: RIYAD.trust,
        note: 'Use these to look at your own habits. They are not for labelling someone else.',
      },
      {
        kind: 'match',
        id: 'trust-match',
        prompt: 'Match each moment to its sign.',
        pairs: [
          { left: 'When he speaks', right: 'he lies' },
          { left: 'When he promises', right: 'he breaks it' },
          { left: 'When he is trusted', right: 'he betrays' },
        ],
        takeaway: 'All three break the confidence someone placed in you.',
      },
      {
        title: 'Small and daily',
        body: [
          'Nothing here needs a big occasion. A message you said you would answer is a promise. A borrowed book is a trust.',
        ],
      },
      {
        kind: 'spot',
        id: 'trust-spot',
        prompt: 'Which one stays clear of all three signs?',
        statements: [
          {
            text: '"I can\'t come, but thank you for asking."',
            right: true,
            why: 'It is true, and it makes no promise you will break.',
          },
          {
            text: '"Sure, see you there!" when you know you will not go.',
            right: false,
            why: 'It is untrue, and it is a promise you plan to break.',
          },
        ],
        takeaway: 'An honest no is better than a yes you do not mean.',
      },
      choose(
        'trust-choose',
        'A friend tells you a secret and you pass it on. Which sign is closest?',
        'A secret is something left in your care.',
        [
          ['Betraying a trust', 'Yes. They trusted you with it.'],
          ['Breaking a promise', 'Only if you promised. The trust was there either way.'],
          ['Lying', 'What you said may be true. The harm is in passing it on.'],
        ],
      ),
    ],
  },
  {
    id: 'morals-anger',
    title: 'Real strength',
    objective: 'Explain how this hadith uses the word "strong".',
    play: [
      {
        title: 'A different kind of strong',
        body: ['The hadith takes a word everyone knows and turns it around.'],
        passage: RIYAD.anger,
      },
      {
        kind: 'gap',
        id: 'anger-gap',
        prompt: 'Finish the second sentence.',
        before: 'The strong one controls himself when',
        after: '.',
        options: ['angry', 'winning', 'alone'],
        answer: 'angry',
        takeaway: 'Strength is measured at the moment it is hardest.',
      },
      {
        title: 'It does not say "never"',
        body: [
          'The hadith does not tell you never to feel anger. It speaks about what you do once you are angry.',
        ],
      },
      {
        kind: 'sort',
        id: 'anger-sort',
        prompt: 'Is this the strength the hadith means?',
        bins: ['Yes', 'No'],
        items: [
          { label: 'Waiting before you reply', bin: 0, why: 'You are in control of yourself.' },
          { label: 'Winning the argument', bin: 1, why: 'That is throwing someone else down.' },
          { label: 'Walking away to calm down', bin: 0, why: 'You are in control of yourself.' },
          { label: 'Never feeling anything', bin: 1, why: 'The hadith assumes you do feel angry.' },
        ],
        takeaway: 'The person to overcome is yourself.',
      },
      choose(
        'anger-choose',
        'Who is strong, according to this hadith?',
        'The one who keeps hold of himself.',
        [
          ['Someone furious who stays in control', 'Yes. That is exactly the moment it describes.'],
          ['Someone no one can beat', 'No. It says strength is not about throwing others down.'],
          ['Someone who is never angry', 'No. It speaks about what happens "when angry".'],
        ],
      ),
    ],
  },
  {
    id: 'morals-parents',
    title: 'Your mother, three times',
    objective: 'Explain what the repeated answer stresses.',
    play: [
      {
        title: 'One question, asked again',
        body: ['A man asks who most deserves his good company.'],
        passage: RIYAD.parents,
        note: 'Good company does not mean accepting harm. If home is not safe, talk to someone you trust or a local support service.',
      },
      {
        kind: 'order',
        id: 'parents-order',
        prompt: 'Put the conversation in order.',
        items: [
          'He asks who deserves his best company',
          'Three times, the answer is "your mother"',
          'The fourth answer is "your father"',
        ],
        takeaway: 'The mother is named three times before the father is named once.',
      },
      {
        title: 'Why ask again?',
        body: [
          'He could have stopped at the first answer. Because he kept asking, we can see how strongly it was meant.',
        ],
      },
      {
        kind: 'spot',
        id: 'parents-spot',
        prompt: 'What was he asking about?',
        statements: [
          {
            text: 'Who should get the best of how he treats people.',
            right: true,
            why: 'He asks who most deserves his "good company".',
          },
          {
            text: 'Who should get his money.',
            right: false,
            why: 'The question is about company, not wealth.',
          },
        ],
        takeaway: 'The people closest to us have a claim on our best manners.',
      },
      choose(
        'parents-choose',
        'What does repeating "your mother" do?',
        'It stresses that her claim comes first.',
        [
          [
            'Stresses that her claim comes first',
            'Yes. She is named three times before anyone else.',
          ],
          ['Shows that the father does not matter', 'No. He is named too, as the fourth answer.'],
          ['Shows the man was not listening', 'No. He was asking who comes next.'],
        ],
      ),
    ],
    reviewerNote: 'Check the safeguarding note for tone.',
  },
  {
    id: 'morals-neighbour',
    title: 'Almost family',
    objective: 'Explain how strongly this hadith speaks about neighbours.',
    play: [
      {
        title: 'Again and again',
        body: ['The Prophet (peace be upon him) describes advice he was given about neighbours.'],
        passage: RIYAD.neighbour,
      },
      {
        kind: 'gap',
        id: 'neighbour-gap',
        prompt: 'Finish the sentence.',
        before: 'I thought he would make the neighbour an',
        after: '.',
        options: ['heir', 'enemy', 'exception'],
        answer: 'heir',
        takeaway: 'An heir is someone with a share in what you leave. That is how close it came.',
      },
      {
        title: 'What "kept urging" tells us',
        body: [
          'This was not said once. He was urged so often that he expected the neighbour to be treated like family.',
        ],
      },
      {
        kind: 'spot',
        id: 'neighbour-spot',
        prompt: 'Which one reads it correctly?',
        statements: [
          {
            text: 'It shows how much neighbours matter.',
            right: true,
            why: 'He says he thought it would go that far.',
          },
          {
            text: 'It gives neighbours a share of your inheritance.',
            right: false,
            why: 'He says "I thought he would". It does not say it happened.',
          },
        ],
        takeaway: 'The strength of the advice is the point.',
      },
      choose(
        'neighbour-choose',
        'Which neighbour does the hadith name?',
        'It simply says "the neighbour".',
        [
          ['Just "the neighbour"', 'Yes. The wording does not narrow it down.'],
          ['Only the one you like', 'No. Nothing in the wording says that.'],
          ['Only the one who helps you', 'No. It sets no condition.'],
        ],
      ),
    ],
  },
  {
    id: 'morals-mercy',
    title: 'A kiss for a child',
    objective: 'Retell the story and explain the reply.',
    play: [
      {
        title: 'What al-Aqra saw',
        body: ['A short story with one line at its centre.'],
        passage: RIYAD.mercy,
      },
      {
        kind: 'order',
        id: 'mercy-order',
        prompt: 'Put the story in order.',
        items: [
          'The Prophet (peace be upon him) kisses al-Hasan',
          'Al-Aqra says he never kissed his ten children',
          'The Prophet (peace be upon him) speaks about showing mercy',
        ],
        takeaway: 'The answer turns a family moment into a rule.',
      },
      {
        title: 'Mercy you can see',
        body: [
          'Al-Aqra had ten children. The reply is not about how many he had, but about the tenderness he kept back.',
        ],
      },
      {
        kind: 'gap',
        id: 'mercy-gap',
        prompt: 'Finish the reply.',
        before: 'Whoever does not show mercy',
        after: '.',
        options: ['will not be shown mercy', 'will be forgotten', 'will have no children'],
        answer: 'will not be shown mercy',
        takeaway: 'What you give and what you are given are tied together.',
      },
      choose(
        'mercy-choose',
        'In this story, what does mercy look like?',
        'Here it is as simple as kissing a child.',
        [
          ['A small, gentle act', 'Yes. The whole reply is about a kiss.'],
          ['A large gift', 'No. Nothing is given here but affection.'],
          ['A long speech', 'No. It is one act and one sentence.'],
        ],
      ),
    ],
  },
  {
    id: 'morals-brother',
    title: 'What you would want',
    objective: 'Use this hadith as a question to ask yourself.',
    play: [
      {
        title: 'A question to carry',
        body: ['Al-Nawawi places this in his chapter on sincere advice.'],
        passage: RIYAD.brother,
      },
      {
        kind: 'gap',
        id: 'brother-gap',
        prompt: 'Finish the sentence.',
        before: 'until he loves for his brother what he loves for',
        after: '.',
        options: ['himself', 'his friends', 'his family'],
        answer: 'himself',
        takeaway: 'You are the measure. You already know what you would want.',
      },
      {
        title: 'From a rule to a question',
        body: [
          'You can turn it into something to ask before you act: would I want this, if I were in their place?',
        ],
      },
      {
        kind: 'sort',
        id: 'brother-sort',
        prompt: 'Does it pass the question?',
        bins: ['I would want this', 'I would not'],
        items: [
          {
            label: 'Being told kindly about a mistake',
            bin: 0,
            why: 'You would want to know, and kindly.',
          },
          {
            label: 'Being laughed at for it',
            bin: 1,
            why: 'You would not want it, so do not do it.',
          },
          { label: 'Good news shared with you', bin: 0, why: 'You would want to be included.' },
          {
            label: 'Being left out on purpose',
            bin: 1,
            why: 'You would not want it, so do not do it.',
          },
        ],
        takeaway: 'The question works in almost any situation.',
      },
      choose(
        'brother-choose',
        'A colleague gets the praise you hoped for. What does this hadith point you towards?',
        'Wanting good for them as you want it for yourself.',
        [
          ['Being glad for them', 'Yes. That is wanting for them what you wanted for yourself.'],
          [
            'Pretending not to notice',
            'It asks for more than silence. It asks you to want good for them.',
          ],
          ['Asking for the praise back', 'No. That is wanting it only for yourself.'],
        ],
      ),
    ],
    reviewerNote:
      'The English is literal. Scholars read "does not believe" here as a matter of complete faith; add a sourced note.',
  },
];

const built = buildChapter(DRAFTS, {
  stageId: 'stage-live',
  sourceIds: [BOOK],
  schoolScope: 'Shared across the Sunni schools',
  check: 'Check the Arabic against a printed edition, the draft English, and each explanation.',
});
export const moralsLessons = built.lessons;
export const moralsExercises = built.exercises;
export const moralsBeats = built.beats;
