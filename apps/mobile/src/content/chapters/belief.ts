import type { Activity, Beat } from '../activities';
import type { Exercise, Lesson, LessonStepItem, SourceRecord } from '../contracts';
import { TAHAWI } from './tahawiText';

const TEXT = 'src-tahawi-text';
const COMMENTARY = 'src-maydani-commentary';

export const beliefSources: SourceRecord[] = [
  {
    id: TEXT,
    type: 'scholarly',
    work: "Al-Aqidah al-Tahawiyyah, by Abu Ja'far al-Tahawi (d. 321 AH)",
    locator:
      'Arabic Wikisource text, opened 11 December 2026; compared with the Dar Ibn Hazm edition',
    translationAttribution: 'Sabilo draft English. Not reviewed.',
    license: 'Classical text, public domain',
    url: 'https://ar.wikisource.org/wiki/متن_العقيدة_الطحاوية',
    verificationStatus: 'pending_verification',
  },
  {
    id: COMMENTARY,
    type: 'scholarly',
    work: 'Commentary on the Tahawiyyah, by Abd al-Ghani al-Ghunaymi al-Maydani (d. 1298 AH)',
    locator:
      'Dar al-Fikr, Damascus, 3rd ed., 1995, ed. al-Hafiz and al-Malih; scan opened 11 December 2026, under the passage quoted',
    translationAttribution: "Explained in Sabilo's own words. Not reviewed.",
    license: 'Classical commentary; explained, not reproduced',
    url: 'https://archive.org/details/al-aqidah_al-thahawiyyah_20200214',
    verificationStatus: 'pending_verification',
  },
];

type Passage = keyof typeof TAHAWI;
type Read = { title: string; body: string[]; passage?: Passage; note?: string };
type Choose = Extract<Activity, { kind: 'choose' }>;
interface Draft {
  id: string;
  title: string;
  objective: string;
  /** Cards and exercises in the order they are played. */
  play: (Read | Activity)[];
  reviewerNote?: string;
}

const isRead = (item: Read | Activity): item is Read => !('kind' in item);

const choose = (
  id: string,
  prompt: string,
  takeaway: string,
  options: [label: string, feedback: string][],
): Choose => ({
  kind: 'choose',
  id,
  prompt,
  takeaway,
  // The first option written is the right one; the player shuffles them.
  answer: `${id}-0`,
  options: options.map(([label, feedback], i) => ({ id: `${id}-${i}`, label, feedback })),
});

const DRAFTS: Draft[] = [
  {
    id: 'tahawi-one',
    title: 'One, and not as a number',
    objective: 'Explain what al-Tahawi means when he says God is one.',
    play: [
      {
        title: 'Where the creed begins',
        body: ['Imam al-Tahawi opens with four short statements.'],
        passage: 'one',
      },
      {
        kind: 'gap',
        id: 'one-gap',
        prompt: 'Finish the second statement.',
        before: 'Nothing is',
        after: 'Him.',
        options: ['like', 'near', 'before'],
        answer: 'like',
        takeaway:
          '"Nothing is like Him" supports the first statement: if He had a match, He would not be one.',
      },
      {
        title: 'What "one" means',
        body: [
          'Al-Maydani explains that "one" is not a count here, as though there could have been two. It means God has no partner of any kind.',
          'He names three sides to it: in what God is, in His attributes, and in His actions.',
        ],
      },
      {
        kind: 'match',
        id: 'one-match',
        prompt: 'Match each side of oneness to its meaning.',
        pairs: [
          { left: 'One in what He is', right: 'He is not made of parts' },
          { left: 'One in His attributes', right: 'No one has a quality equal to His' },
          { left: 'One in His actions', right: 'He alone brings things into being' },
        ],
        takeaway: 'These are the three kinds of oneness al-Maydani lists under this line.',
      },
      {
        title: 'Why comparisons fail',
        body: [
          'We explain most things by comparing them. That works for things that have a match.',
          'God has none, so the commentary says comparison has no place here.',
        ],
      },
      choose(
        'one-choose',
        'Someone says, "One means God comes first, then everything else." What would al-Maydani correct?',
        '"One" is about having no partner, not about coming first in a list.',
        [
          [
            '"One" is not a place in a count',
            'Yes. He says God is one "not by way of number", but because He has no partner.',
          ],
          ['God comes second', 'No. Any place in a count is the mistake, whichever number it is.'],
          [
            'Nothing, that is the meaning',
            'Look again at "What one means". He says it is not a count at all.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-eternal',
    title: 'No beginning, no end',
    objective: 'Explain what it means that God did not begin and will not end.',
    play: [
      {
        title: 'Past and future',
        body: ['The next line looks in both directions.'],
        passage: 'eternal',
      },
      {
        kind: 'order',
        id: 'eternal-order',
        prompt: "Put the line back in al-Tahawi's order.",
        items: [
          'Eternal without a beginning',
          'Lasting without an end',
          'Does not perish or pass away',
          'Nothing happens except what He wills',
        ],
        takeaway: 'It moves from no beginning, to no end, to His will over all that happens.',
      },
      {
        title: 'Without a beginning',
        body: [
          'Everything around you started at some point. Before that, it was not there.',
          'Al-Maydani explains that this was never true of God. There was no "before" in which He did not exist.',
        ],
      },
      {
        title: 'Without an end',
        body: [
          'What never began cannot stop, he says. Ending is impossible for Him.',
          '"He does not perish or pass away" repeats the point on purpose, to explain it and make it firm.',
        ],
      },
      {
        kind: 'sort',
        id: 'eternal-sort',
        prompt: 'Who does each one describe?',
        bins: ['God', 'Created things'],
        items: [
          { label: 'Never began', bin: 0, why: 'This is "eternal without a beginning".' },
          { label: 'Started at some point', bin: 1, why: 'Everything created was once not there.' },
          { label: 'Cannot come to an end', bin: 0, why: 'This is "lasting without an end".' },
          { label: 'Can stop existing', bin: 1, why: 'What began can also end.' },
        ],
        takeaway: 'Beginning and ending belong to created things.',
      },
      choose(
        'eternal-choose',
        'Why does the creed say both "without an end" and "does not perish"?',
        'The second phrase explains the first and makes it firm.',
        [
          [
            'To explain the point and make it firm',
            'Yes. Al-Maydani says the second phrase follows as explanation and emphasis.',
          ],
          ['To describe two different beings', 'No. Both describe God.'],
          [
            'To correct the first phrase',
            'No. They say the same thing, and the second strengthens it.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-creator',
    title: 'He creates, and needs nothing',
    objective: 'Explain what each "without" in this line rules out.',
    play: [
      {
        title: 'Four actions',
        body: ['Each action comes with something it does not involve.'],
        passage: 'creator',
      },
      {
        kind: 'match',
        id: 'creator-match',
        prompt: 'Match each action to what it does not involve.',
        pairs: [
          { left: 'Creates', right: 'without needing to' },
          { left: 'Provides', right: 'without it costing Him' },
          { left: 'Causes death', right: 'without fear' },
          { left: 'Raises the dead', right: 'without difficulty' },
        ],
        takeaway:
          'When we act, we often need, spend, fear or struggle. The line says God does none of these.',
      },
      {
        title: 'What is being ruled out',
        body: [
          'Need, cost, fear and difficulty are all signs of lacking something. Al-Maydani says God is far above every one of them.',
        ],
      },
      {
        title: 'Creator before creation',
        body: [
          'Al-Tahawi goes on to say that God did not gain the name "Creator" by creating. Making the world added nothing to Him that He did not already have.',
        ],
        note: "The two schools explain this differently. Al-Maydani reports that the Maturidis hold God's acts, such as creating and giving life, to be eternal attributes. The Ash'aris hold them to be new, because they describe how His power connects to things.",
      },
      {
        kind: 'spot',
        id: 'creator-spot',
        prompt: 'Which one matches the creed?',
        statements: [
          {
            text: 'He was the Creator before anything was created.',
            right: true,
            why: 'Al-Tahawi says He did not gain the name by creating.',
          },
          {
            text: 'He became the Creator when He made the first thing.',
            right: false,
            why: 'That would mean creating gave Him something He lacked.',
          },
        ],
        takeaway: 'Creation depends on God. Nothing about Him depends on creation.',
      },
      choose(
        'creator-choose',
        'What do need, cost, fear and difficulty have in common?',
        'They are signs of lacking something, so none of them applies to God.',
        [
          [
            'They are signs of lacking something',
            'Yes. That is why al-Maydani says God is above all of them.',
          ],
          ['They are punishments', 'No. They are ordinary limits of created beings.'],
          ['They are all forms of mercy', 'No. The line lists them as things God does not have.'],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-knows',
    title: 'Nothing was hidden',
    objective: "Explain how the creed describes God's knowledge of creation.",
    play: [
      {
        title: 'Knowledge first',
        body: ['This line is about what God knew before anyone existed.'],
        passage: 'knows',
      },
      {
        kind: 'gap',
        id: 'knows-gap',
        prompt: 'Finish the first statement.',
        before: 'He created creation with His',
        after: '.',
        options: ['knowledge', 'helpers', 'guess'],
        answer: 'knowledge',
        takeaway: 'Nothing about creation came as news to Him.',
      },
      {
        title: 'Measures and terms',
        body: [
          'Al-Maydani explains the "measures" as what is set for each person, easy or hard.',
          'The "terms" are lifespans. He says no one takes the provision set for another, and no one dies except at their own time.',
        ],
      },
      {
        title: 'Knowing, then commanding',
        body: [
          'The creed says God knew what people would do. Straight after, it says He commanded them to obey Him and forbade them to disobey Him. It holds both together.',
        ],
      },
      {
        kind: 'order',
        id: 'knows-order',
        prompt: 'In what order does the creed mention these?',
        items: [
          'He created with His knowledge',
          'He set measures',
          'He fixed lifespans',
          'He commanded obedience',
        ],
        takeaway: 'Knowledge comes first, and the command still follows.',
      },
      choose(
        'knows-choose',
        'What are the "terms" in this line?',
        'A term is the span set for each life.',
        [
          [
            'The span set for each life',
            'Yes. Al-Maydani says no one dies except at their own time.',
          ],
          ['The rules of prayer', 'No. Commands come later in the passage.'],
          ['The seasons of the year', 'No. The line is speaking about people.'],
        ],
      ),
    ],
    reviewerNote: 'Check the wording on provision and lifespans.',
  },
  {
    id: 'tahawi-will',
    title: 'What He wills, is',
    objective: "Explain how people's will relates to God's will in the creed.",
    play: [
      {
        title: 'Two wills',
        body: ["The creed now speaks about God's will and ours."],
        passage: 'will',
        note: 'Copies differ by one word. The text above says "by His decree and His will". The copy al-Maydani explains says "by His power and His will".',
      },
      {
        title: 'Ours is inside His',
        body: [
          'The line does not say people have no will. It says they will only what God wills for them.',
          'Al-Maydani points to Quran 76:30 for this.',
        ],
      },
      {
        kind: 'gap',
        id: 'will-gap',
        prompt: 'Finish the last statement.',
        before: 'What He does not will',
        after: '.',
        options: ['does not happen', 'happens later', 'happens to others'],
        answer: 'does not happen',
        takeaway: "Nothing takes place outside God's will.",
      },
      {
        title: 'Who he is answering',
        body: [
          "Al-Maydani is answering the Mu'tazila, an early school of theology. They said God wills only people's good deeds, and that wrong deeds happen by a person's will against His.",
          'He rejects this, because it would mean things happen that God did not will.',
        ],
      },
      {
        kind: 'sort',
        id: 'will-sort',
        prompt: 'Who says this?',
        bins: ['The creed', "The Mu'tazila"],
        items: [
          { label: "Everything runs by God's will", bin: 0, why: 'This is how the passage opens.' },
          {
            label: "God wills only people's good deeds",
            bin: 1,
            why: "Al-Maydani reports this as the Mu'tazili view.",
          },
          {
            label: "People's will is within God's will",
            bin: 0,
            why: 'They will only what He wills for them.',
          },
          {
            label: "Wrong deeds happen against God's will",
            bin: 1,
            why: 'This is the view al-Maydani is rejecting.',
          },
        ],
        takeaway: "The disagreement is about whether anything can happen outside God's will.",
      },
      choose(
        'will-choose',
        'Does the creed say people have no will?',
        "It affirms a human will and places it within God's.",
        [
          [
            "No. It places our will within God's",
            'Yes. People do will things, but never outside what God wills.',
          ],
          ['Yes. People choose nothing', 'Read it again: "no will except what He wills for them".'],
          [
            "No. Our will can overrule God's",
            'The line says the opposite: His will is the one carried out.',
          ],
        ],
      ),
    ],
    reviewerNote:
      'Add the distinction between what God wills and what He approves of, with a source, before approval.',
  },
  {
    id: 'tahawi-guides',
    title: 'Generosity and justice',
    objective: 'Explain the two words the creed uses for how God treats people.',
    play: [
      {
        title: 'Two words to hold on to',
        body: ['Look for "generosity" and "justice" in this passage.'],
        passage: 'guides',
      },
      {
        kind: 'sort',
        id: 'guides-sort',
        prompt: 'Which word does the creed use for each?',
        bins: ['Generosity', 'Justice'],
        items: [
          { label: 'Guiding', bin: 0, why: 'A gift from Him.' },
          {
            label: 'Withholding help',
            bin: 1,
            why: 'The creed calls this justice, never unfairness.',
          },
          { label: 'Keeping safe', bin: 0, why: 'A gift from Him.' },
          { label: 'Testing', bin: 1, why: 'Named with justice in this line.' },
        ],
        takeaway: 'Neither list contains the word "unfair".',
      },
      {
        title: 'A gift, and never a wrong',
        body: [
          'Al-Maydani describes guidance and safety as a favour from God. No one can claim them as owed.',
          'He defines "protection" as a lasting quality that keeps someone from doing wrong while they are still able to do it.',
        ],
      },
      {
        kind: 'match',
        id: 'guides-match',
        prompt: 'Match each Arabic word to its meaning.',
        pairs: [
          { left: 'Fadl', right: 'Generosity' },
          { left: 'Adl', right: 'Justice' },
          { left: 'Isma', right: 'Protection from doing wrong' },
        ],
        takeaway: 'You will meet fadl and adl again and again in books of creed.',
      },
      {
        title: 'Always inside one of two circles',
        body: [
          'Al-Maydani quotes Imam Abdullah al-Haddad: no one is ever outside one of two circles, the circle of mercy or the circle of wisdom.',
        ],
      },
      choose(
        'guides-choose',
        'The creed says God guides "out of generosity". What does that rule out?',
        'Guidance is a gift, so no one is owed it.',
        [
          ['That guidance is owed to someone', 'Yes. A favour is given freely.'],
          ['That God guides anyone', 'No. The line says He does guide.'],
          [
            'That people should ask for guidance',
            'No. The line does not say that, and a gift can be asked for.',
          ],
        ],
      ),
    ],
    reviewerNote:
      'Sensitive passage. Check the rendering of "leaves astray" and the tone of the whole lesson.',
  },
  {
    id: 'tahawi-prophet',
    title: 'The last of the prophets',
    objective: 'Explain the titles the creed gives the Prophet Muhammad ﷺ.',
    play: [
      {
        title: 'Seven titles',
        body: ['The creed turns to the Prophet Muhammad ﷺ.'],
        passage: 'prophet',
      },
      {
        kind: 'match',
        id: 'prophet-match',
        prompt: 'Match each title to its meaning.',
        pairs: [
          { left: 'Al-Mustafa', right: 'The chosen' },
          { left: 'Al-Murtada', right: 'The one God is pleased with' },
          { left: 'Khatam al-anbiya', right: 'The last of the prophets' },
          { left: 'Imam al-atqiya', right: 'The leader of the mindful' },
        ],
        takeaway: 'Each title appears in this passage.',
      },
      {
        title: 'Prophet and messenger',
        body: [
          'Al-Maydani explains the difference. A prophet receives revelation. A messenger is also ordered to deliver it.',
          'So every messenger is a prophet, but not every prophet is a messenger.',
        ],
      },
      {
        kind: 'spot',
        id: 'prophet-spot',
        prompt: 'Which one follows from that?',
        statements: [
          {
            text: 'Every messenger is also a prophet.',
            right: true,
            why: 'A messenger receives revelation and is ordered to deliver it.',
          },
          {
            text: 'Every prophet is also a messenger.',
            right: false,
            why: 'A prophet may receive revelation without being ordered to deliver it.',
          },
        ],
        takeaway: '"Messenger" is the narrower word.',
      },
      {
        title: 'Why "the last" matters',
        body: [
          '"The last of the prophets" is a phrase from Quran 33:40. The creed adds that any claim to prophethood after him is false.',
        ],
      },
      choose(
        'prophet-choose',
        'What makes a messenger different from a prophet here?',
        'A messenger is ordered to deliver the revelation.',
        [
          [
            'The order to deliver the message',
            'Yes. Al-Maydani says this is what "messenger" adds.',
          ],
          ['Living in a later time', 'No. Time is not part of the definition.'],
          [
            'Always bringing a new book',
            'No. Al-Maydani says a messenger may come with or without a book.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-quran',
    title: "God's speech",
    objective: "Explain why the creed calls the Quran God's speech.",
    play: [
      {
        title: 'What the Quran is',
        body: ['The creed starts with what it is, before how we use it.'],
        passage: 'quran',
      },
      {
        kind: 'order',
        id: 'quran-order',
        prompt: 'Put the passage in order.',
        items: [
          'It came from God as speech',
          'He sent it to His Messenger as revelation',
          'The believers affirmed it',
          "They were certain it is truly God's speech",
        ],
        takeaway: 'It runs from God, to His Messenger, to those who believed.',
      },
      {
        title: 'Without saying how',
        body: [
          'The creed says it came from Him "without our being able to say how".',
          "Al-Maydani explains that we should not picture God's speech as ours is, made of letters and sounds that start and stop.",
        ],
      },
      {
        title: 'Careful wording',
        body: [
          'He passes on advice from earlier scholars. Say, "The Quran, God\'s speech, is not created."',
          'Adding "God\'s speech" matters. It stops anyone thinking that the sounds and letters of our own recitation have no beginning.',
        ],
        note: "This is how the Maturidi and Ash'ari schools explain it. Other Sunni scholars word it differently.",
      },
      {
        kind: 'spot',
        id: 'quran-spot',
        prompt: 'Which wording would he choose?',
        statements: [
          {
            text: "The Quran, God's speech, is not created.",
            right: true,
            why: 'This is the careful wording he passes on.',
          },
          {
            text: 'The sound of my voice reciting has no beginning.',
            right: false,
            why: 'Our voices are created. The careful wording is there to prevent this mistake.',
          },
        ],
        takeaway: "God's speech is not created. Our voices are.",
      },
      choose(
        'quran-choose',
        'What does "without how" rule out?',
        "It rules out picturing God's speech as being like ours.",
        [
          [
            "Picturing God's speech as being like ours",
            'Yes. Ours is made of letters and sounds that start and stop.',
          ],
          ['Learning to recite', 'No. The line is about God, not about our reciting.'],
          ['Asking what the Quran means', 'No. The line does not speak about that.'],
        ],
      ),
    ],
    reviewerNote:
      "Schools differ here. Check that the scope note is fair and the summary of al-Taftazani's wording is right.",
  },
  {
    id: 'tahawi-unlike',
    title: 'Not like us',
    objective: "Explain the rule the creed gives for speaking about God's attributes.",
    play: [
      {
        title: 'A firm line',
        body: ['This is one of the strongest sentences in the creed.'],
        passage: 'unlike',
        note: 'This sentence is about an idea. Judging a real person is for qualified scholars, never for a lesson or an app.',
      },
      {
        kind: 'gap',
        id: 'unlike-gap',
        prompt: 'Finish the last part.',
        before: 'In His attributes He is not like',
        after: '.',
        options: ['human beings', 'His own names', 'the Quran'],
        answer: 'human beings',
        takeaway: 'This is the rule to keep in mind whenever God is described.',
      },
      {
        title: 'Whatever you picture',
        body: [
          'An earlier line says the same from the other side. Al-Maydani adds: whatever forms in the imagination or the mind, God is other than that.',
        ],
        passage: 'beyond',
      },
      {
        kind: 'spot',
        id: 'unlike-spot',
        prompt: 'Which one keeps to the rule?',
        statements: [
          {
            text: 'God hears, and His hearing is not like ours.',
            right: true,
            why: 'It affirms the attribute and rules out the likeness.',
          },
          {
            text: 'God hears the way we do, only better.',
            right: false,
            why: '"Only better" still makes it the same kind of hearing.',
          },
        ],
        takeaway: 'Affirm what He is described with, and do not liken it to us.',
      },
      choose(
        'unlike-choose',
        'A picture of God comes into your mind. What does al-Maydani say about it?',
        'Whatever the mind pictures, God is other than that.',
        [
          [
            'God is other than that',
            'Yes. Imagination works with created things, and He is not one of them.',
          ],
          ['The picture is a little like Him', 'No. The creed says nothing created resembles Him.'],
          ['Only scholars can picture Him', 'No. The line makes no exception.'],
        ],
      ),
    ],
    reviewerNote: 'Contains a statement on disbelief. Check the framing with particular care.',
  },
];

const steps = (d: Draft): LessonStepItem[] =>
  d.play.filter(isRead).map((card, i) => ({
    id: `${d.id}-card-${i + 1}`,
    title: card.title,
    body: card.body,
    ...(card.passage
      ? {
          excerpt: {
            label: "From al-Tahawi's creed",
            arabic: TAHAWI[card.passage].arabic,
            translation: TAHAWI[card.passage].english,
          },
        }
      : {}),
    ...(card.note ? { schoolNote: card.note } : {}),
  }));

const isChoose = (item: Read | Activity): item is Choose =>
  'kind' in item && item.kind === 'choose';

export const beliefLessons: Lesson[] = DRAFTS.map((d) => ({
  id: d.id,
  stageId: 'stage-believe',
  slug: d.id,
  version: 1,
  status: 'draft',
  title: d.title,
  objective: d.objective,
  audience: ['explorer', 'new_muslim', 'returning'],
  locale: 'en',
  author: 'Sabilo draft, written with AI help',
  durationMinutes: 4,
  schoolScope: "Sunni creed, explained in the Maturidi and Ash'ari tradition",
  steps: steps(d),
  exerciseIds: d.play.filter(isChoose).map((a) => a.id),
  sourceIds: [TEXT, COMMENTARY],
  review: {
    decision: 'pending',
    notes: `Needs a qualified scholar. Check the Arabic, the draft English and every point taken from the commentary.${d.reviewerNote ? ` ${d.reviewerNote}` : ''}`,
  },
}));

export const beliefExercises: Exercise[] = DRAFTS.flatMap((d) =>
  d.play.filter(isChoose).map((a) => ({
    id: a.id,
    lessonId: d.id,
    type: 'single_choice' as const,
    prompt: a.prompt,
    options: a.options,
    correctOptionId: a.answer,
    takeaway: a.takeaway,
    sourceIds: [TEXT, COMMENTARY],
  })),
);

export const beliefBeats: Record<string, Beat[]> = Object.fromEntries(
  DRAFTS.map((d) => {
    let step = -1;
    return [
      d.id,
      d.play.map((item): Beat =>
        isRead(item) ? { type: 'read', step: (step += 1) } : { type: 'do', activity: item },
      ),
    ];
  }),
);
