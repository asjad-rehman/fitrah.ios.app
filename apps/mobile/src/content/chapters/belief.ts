import type { SourceRecord } from '../contracts';
import { buildChapter, choose, type Draft, type Passage } from './build';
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

const quote = (key: keyof typeof TAHAWI): Passage => ({
  label: "From al-Tahawi's creed",
  ...TAHAWI[key],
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
        passage: quote('one'),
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
        passage: quote('eternal'),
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
        passage: quote('creator'),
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
        passage: quote('knows'),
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
        passage: quote('will'),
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
        passage: quote('guides'),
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
    objective: 'Explain the titles the creed gives the Prophet Muhammad (peace be upon him).',
    play: [
      {
        title: 'Seven titles',
        body: ['The creed turns to the Prophet Muhammad (peace be upon him).'],
        passage: quote('prophet'),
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
        passage: quote('quran'),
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
        passage: quote('unlike'),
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
        passage: quote('beyond'),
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
  {
    id: 'tahawi-seeing',
    title: 'Seeing God in Paradise',
    objective: 'Explain how the creed affirms this without likening God to anything.',
    play: [
      {
        title: 'A promise',
        body: ['The creed affirms this in one short line.'],
        passage: quote('seeing'),
      },
      {
        kind: 'gap',
        id: 'seeing-gap',
        prompt: 'Who will see Him?',
        before: 'The people of',
        after: 'will truly see Him.',
        options: ['Paradise', 'Makkah', 'the past'],
        answer: 'Paradise',
        takeaway: 'This is spoken of for the next life.',
      },
      {
        title: 'Seeing, but not as we see',
        body: [
          'What we see is in a place, in front of us, at some distance.',
          'Al-Maydani explains that God is not a body, and is not in a place or a direction. So seeing Him is not like that.',
        ],
      },
      {
        kind: 'sort',
        id: 'seeing-sort',
        prompt: 'Which kind of seeing is this?',
        bins: ['Seeing God', 'How we see now'],
        items: [
          { label: 'Without encompassing', bin: 0, why: 'The creed says this directly.' },
          { label: 'From a distance', bin: 1, why: 'Distance belongs to bodies.' },
          { label: 'Without how', bin: 0, why: 'The creed says this directly.' },
          { label: 'Facing one direction', bin: 1, why: 'Direction belongs to bodies.' },
        ],
        takeaway: 'The seeing is affirmed. The likeness is not.',
      },
      choose(
        'seeing-choose',
        'Why does the creed add "without encompassing Him"?',
        'God has no limits or edges to take in.',
        [
          [
            'He has no limits or edges',
            'Yes. Al-Maydani says God is far above having sides and boundaries.',
          ],
          ['Because it will be dark', 'No. The line has nothing to do with light.'],
          ['Because it lasts a short time', 'No. The line does not speak about how long.'],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-ascent',
    title: 'The night journey',
    objective: 'Explain what "in person" and "while awake" are answering.',
    play: [
      {
        title: 'Two journeys in one night',
        body: ['The creed picks its words with care here.'],
        passage: quote('ascent'),
      },
      {
        kind: 'order',
        id: 'ascent-order',
        prompt: 'Put the journey in order.',
        items: ['The Sacred Mosque', 'The Furthest Mosque', 'The heavens', 'Wherever God willed'],
        takeaway:
          'Al-Maydani says the Quran itself mentions the first part, between the two mosques.',
      },
      {
        title: 'Every phrase is an answer',
        body: [
          'Some said only his soul went. Some said it was a dream. Some said it stopped at Jerusalem. Al-Maydani shows how the line answers each of them.',
        ],
      },
      {
        kind: 'match',
        id: 'ascent-match',
        prompt: 'Match each phrase to the view it answers.',
        pairs: [
          { left: 'In person', right: 'Only his soul went' },
          { left: 'While awake', right: 'It was a dream' },
          { left: 'To the heavens', right: 'It stopped at Jerusalem' },
        ],
        takeaway: 'Short lines in this creed often answer a debate.',
      },
      choose(
        'ascent-choose',
        'Why does the creed say "in person"?',
        'It says body and soul went together.',
        [
          [
            'To say it was not only his soul',
            'Yes. Al-Maydani says it was with body and soul together.',
          ],
          ['To say no one else saw it', 'No. The phrase is about how he went.'],
          ['To say he went alone', 'No. The line does not speak about company.'],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-basin',
    title: 'The Basin and intercession',
    objective: 'Explain two gifts the creed affirms for the Day of Judgement.',
    play: [
      {
        title: 'Relief',
        body: ['The first gift is for a day of great thirst.'],
        passage: quote('basin'),
      },
      {
        title: 'What it is like',
        body: [
          'Al-Maydani quotes a hadith from al-Bukhari and Muslim. Its water is whiter than milk, its scent is finer than musk, and whoever drinks from it never thirsts again.',
        ],
      },
      {
        kind: 'gap',
        id: 'basin-gap',
        prompt: 'Finish the description.',
        before: 'Whoever drinks from it never',
        after: 'again.',
        options: ['thirsts', 'speaks', 'travels'],
        answer: 'thirsts',
        takeaway: 'That is why the creed calls it relief.',
      },
      {
        title: 'Speaking up for others',
        body: [
          'Intercession means asking on behalf of someone else. Al-Maydani says the Prophet (peace be upon him) will intercede for all creation, to relieve them from the long standing.',
        ],
        passage: quote('intercession'),
      },
      {
        kind: 'match',
        id: 'basin-match',
        prompt: 'Match each one to its meaning.',
        pairs: [
          { left: 'The Basin', right: 'Water that ends thirst' },
          { left: 'Intercession', right: 'Asking on behalf of others' },
          { left: 'The long standing', right: 'The wait he asks relief from' },
        ],
        takeaway: 'Both gifts are about relief for other people.',
      },
      choose(
        'basin-choose',
        'Who is the great intercession for, in this explanation?',
        'It is for all creation.',
        [
          [
            'All creation',
            'Yes. Al-Maydani says it is for everyone, to relieve them from the standing.',
          ],
          ['Only the prophets', 'No. He says it is for all creation.'],
          ['Only those who ask for it', 'No. He does not set that condition here.'],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-pen',
    title: 'The Tablet and the Pen',
    objective: 'Explain what was written, and what that does not mean.',
    play: [
      {
        title: 'Already written',
        body: ['The creed names two created things we have not seen.'],
        passage: quote('pen'),
      },
      {
        title: 'Who wrote what',
        body: [
          "Al-Maydani explains that the Pen wrote on the Tablet, by God's permission, what will be until the Day of Resurrection. Both are created, and both are real.",
        ],
      },
      {
        kind: 'spot',
        id: 'pen-spot',
        prompt: 'Which one matches the explanation?',
        statements: [
          {
            text: 'The Tablet and the Pen are created.',
            right: true,
            why: 'Al-Maydani says both were created by God.',
          },
          {
            text: 'The Tablet and the Pen have always existed.',
            right: false,
            why: 'Only God has no beginning.',
          },
        ],
        takeaway: 'You met this rule in "No beginning, no end".',
      },
      {
        title: 'What missed you, what met you',
        body: [
          "Al-Maydani adds a hadith from al-Nawawi's Forty. If everyone gathered to harm you, they could harm you only with what God had already written for you.",
        ],
        passage: quote('missed'),
        note: 'This does not make effort pointless. The same creed says people are commanded to act.',
      },
      {
        kind: 'gap',
        id: 'pen-gap',
        prompt: 'Finish the second half.',
        before: 'What reached him was never going to',
        after: 'him.',
        options: ['miss', 'help', 'follow'],
        answer: 'miss',
        takeaway: 'It can ease the "if only" we carry about the past.',
      },
      choose(
        'pen-choose',
        '"It is all written, so I will not try." What does the creed answer?',
        'We are commanded to act, and the decree does not cancel that.',
        [
          ['People are still commanded to act', 'Yes. It says He commanded them to obey Him.'],
          ['Then trying is useless', 'No. The creed keeps the command and the decree together.'],
          ['Then nothing was written', 'No. The creed affirms that it was.'],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-faith',
    title: 'What faith is',
    objective: 'Explain the two parts of faith in this definition.',
    play: [
      {
        title: 'One sentence',
        body: ['Al-Tahawi defines faith with two parts of a person.'],
        passage: quote('faith'),
      },
      {
        kind: 'gap',
        id: 'faith-gap',
        prompt: 'Finish the definition.',
        before: 'and accepting as true with the',
        after: '.',
        options: ['heart', 'hands', 'eyes'],
        answer: 'heart',
        takeaway: 'Tongue and heart: what is said, and what is held true.',
      },
      {
        title: 'One can be excused',
        body: [
          'Al-Maydani says acceptance in the heart can never be missing. Saying it aloud can be excused, for someone who is forced or is not able to speak.',
        ],
      },
      {
        kind: 'sort',
        id: 'faith-sort',
        prompt: 'Can this part ever be excused?',
        bins: ['Never', 'Sometimes'],
        items: [
          { label: 'Holding it true in the heart', bin: 0, why: 'This part can never be missing.' },
          {
            label: 'Saying it, for someone who cannot speak',
            bin: 1,
            why: 'Being unable is an excuse.',
          },
          {
            label: 'Saying it, for someone under threat',
            bin: 1,
            why: 'Being forced is an excuse.',
          },
        ],
        takeaway: 'The heart is the part that always remains.',
      },
      {
        title: 'Where scholars differ',
        body: [
          "Al-Maydani notes that most Ash'aris define faith as acceptance in the heart alone. The two-part definition is reported from Abu Hanifa.",
        ],
      },
      choose(
        'faith-choose',
        'Someone cannot speak. What does this explanation say about saying it aloud?',
        'It is excused for them.',
        [
          ['It is excused for them', 'Yes. What matters is that they hold it true in the heart.'],
          ['They cannot have faith', 'No. Inability is named as an excuse.'],
          ['Someone else must say it for them', 'No. He does not say that.'],
        ],
      ),
    ],
    reviewerNote:
      'Schools differ on the definition of faith. Check that the difference is stated fairly.',
  },
  {
    id: 'tahawi-hope',
    title: 'Between safety and despair',
    objective: 'Explain how to speak about other people and about yourself.',
    play: [
      {
        title: 'Hope for others',
        body: ['This passage is about how we talk about people, good and bad.'],
        passage: quote('hope'),
      },
      {
        kind: 'sort',
        id: 'hope-sort',
        prompt: 'Does it keep to this passage?',
        bins: ['Keeps to it', 'Goes too far'],
        items: [
          { label: "Hoping for someone's pardon", bin: 0, why: '"We hope that He pardons them."' },
          {
            label: 'Declaring someone is in Paradise',
            bin: 1,
            why: '"We do not testify that they are in Paradise."',
          },
          {
            label: 'Praying for someone who did wrong',
            bin: 0,
            why: '"We ask forgiveness for those who do wrong."',
          },
          {
            label: 'Telling someone to give up hope',
            bin: 1,
            why: '"We do not make them despair."',
          },
        ],
        takeaway: 'We can hope and pray. The verdict is not ours.',
      },
      {
        title: 'Two edges',
        body: ['Then the creed turns to how we see ourselves.'],
        passage: quote('between'),
      },
      {
        title: 'What each one needs',
        body: [
          'Al-Maydani explains: someone who does wrong should not lose hope that God will help them repent. Someone who does well should not feel sure they will never slip.',
        ],
      },
      {
        kind: 'match',
        id: 'hope-match',
        prompt: 'What does each person need to remember?',
        pairs: [
          { left: 'Someone who slipped', right: 'Hope, and a way back' },
          { left: 'Someone doing well', right: 'Care, because anyone can slip' },
          { left: 'Someone judging others', right: 'The verdict is not theirs' },
        ],
        takeaway: 'Hope and care belong together.',
      },
      choose(
        'hope-choose',
        'You did something you regret. What does this explanation point you to?',
        'Hope that God will help you repent.',
        [
          ['Hope that God helps you turn back', 'Yes. Losing hope is one of the two edges.'],
          ['Deciding it is too late', 'No. That is the despair the creed warns about.'],
          ['Deciding it does not matter', 'No. That is feeling too safe, the other edge.'],
        ],
      ),
    ],
    reviewerNote: 'Pastorally sensitive. Check the tone for someone in distress.',
  },
  {
    id: 'tahawi-companions',
    title: 'The Companions',
    objective: 'Explain who counts as a Companion, and how the creed speaks of them.',
    play: [
      {
        title: 'Love without extremes',
        body: ['The creed sets a limit on both sides.'],
        passage: quote('companions'),
      },
      {
        kind: 'sort',
        id: 'companions-sort',
        prompt: 'Is this the way the creed describes?',
        bins: ['Yes', 'No'],
        items: [
          { label: 'Loving all of them', bin: 0, why: '"We love the Companions."' },
          { label: 'Disowning one of them', bin: 1, why: '"We do not disown any one of them."' },
          {
            label: 'Going to extremes over one',
            bin: 1,
            why: '"We do not go too far in loving any one of them."',
          },
        ],
        takeaway: 'It rules out too little and too much.',
      },
      {
        title: 'Who is a Companion?',
        body: [
          "Al-Maydani gives Ibn Hajar's definition: someone who met the Prophet (peace be upon him), believing in him, and died as a Muslim.",
          'Others said "saw" in place of "met". He prefers "met", because some Companions were blind, such as Ibn Umm Maktum.',
        ],
      },
      {
        kind: 'gap',
        id: 'companions-gap',
        prompt: 'Which word does he prefer?',
        before: 'Someone who',
        after: 'the Prophet (peace be upon him), believing in him.',
        options: ['met', 'saw', 'heard of'],
        answer: 'met',
        takeaway: 'One careful word keeps a blind Companion in the definition.',
      },
      choose(
        'companions-choose',
        'Why is "met" better than "saw"?',
        'It includes Companions who were blind.',
        [
          ['It includes blind Companions', 'Yes. Ibn Umm Maktum is the example he gives.'],
          ['It sounds more polite', 'No. The reason is who would be left out.'],
          [
            'It includes everyone who lived then',
            'No. They also had to believe in him and die as Muslims.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'tahawi-balance',
    title: 'The middle way',
    objective: 'Use the last line as a summary of the whole chapter.',
    play: [
      {
        title: 'Between, between, between',
        body: ['Near the end, the creed describes Islam by what lies on each side of it.'],
        passage: quote('balance'),
      },
      {
        kind: 'match',
        id: 'balance-match',
        prompt: 'Match each extreme to its opposite.',
        pairs: [
          { left: 'Excess', right: 'Neglect' },
          { left: 'Likening God to creation', right: 'Denying His attributes' },
          { left: 'Saying we are forced', right: 'Denying the decree' },
          { left: 'Feeling safe', right: 'Giving up hope' },
        ],
        takeaway: 'The truth stands between each pair.',
      },
      {
        title: 'Below and above',
        body: [
          "Al-Maydani quotes al-Hasan: God's religion was set below excess and above neglect.",
        ],
      },
      {
        kind: 'spot',
        id: 'balance-spot',
        prompt: 'Which one stands in the middle?',
        statements: [
          {
            text: 'God has attributes, and they are not like ours.',
            right: true,
            why: 'It avoids both likening and denying.',
          },
          {
            text: 'To keep God unlike us, say He has no attributes.',
            right: false,
            why: 'That runs from one extreme into the other.',
          },
        ],
        takeaway: 'You have been walking this line since the first lesson.',
      },
      choose(
        'balance-choose',
        'What ties the four pairs together?',
        'Each names two ways of leaving the middle.',
        [
          ['Each pair has too much and too little', 'Yes. The middle avoids both.'],
          [
            'Each pair has a right side and a wrong side',
            'No. Both sides of each pair are extremes.',
          ],
          ['Each pair is about prayer', 'No. They cover belief, effort and hope.'],
        ],
      ),
    ],
  },
];

const built = buildChapter(DRAFTS, {
  stageId: 'stage-believe',
  sourceIds: [TEXT, COMMENTARY],
  schoolScope: "Sunni creed, explained in the Maturidi and Ash'ari tradition",
  check: 'Check the Arabic, the draft English and every point taken from the commentary.',
});
export const beliefLessons = built.lessons;
export const beliefExercises = built.exercises;
export const beliefBeats = built.beats;
