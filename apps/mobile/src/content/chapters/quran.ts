import type { SourceRecord } from '../contracts';
import { buildChapter, choose, cited, type Draft } from './build';
import { BUKHARI } from './bukhariText';
import { BOOK } from './morals';
import { QURAN, SCHOLARS } from './quranText';
import { RIYAD } from './riyadText';

const QURTUBI = 'src-qurtubi-commentary';
const GHAZALI = 'src-ghazali-ihya';

export const quranSources: SourceRecord[] = [
  {
    id: 'src-quran-text',
    type: 'quran',
    work: 'The Quran',
    locator:
      'Chapter and verse shown on each quote. Tanzil Project text, compared by script with Quran.com, 11 December 2026.',
    translationAttribution: 'Sabilo draft English of the meaning. Not reviewed.',
    license: 'Arabic text: Tanzil Project, Creative Commons Attribution 3.0',
    url: 'https://tanzil.net',
    verificationStatus: 'pending_verification',
  },
  {
    id: QURTUBI,
    type: 'scholarly',
    work: "Al-Jami' li-Ahkam al-Quran, by al-Qurtubi (d. 671 AH)",
    locator:
      'Introduction on Arabic Wikisource; commentary on each verse on Quran.com. Opened 11 December 2026. The quoted words were found in a printed edition through Qaf the same day.',
    translationAttribution: 'Sabilo draft English. Not reviewed.',
    license: 'Classical text, public domain',
    url: 'https://ar.wikisource.org/wiki/الجامع_لأحكام_القرآن',
    verificationStatus: 'pending_verification',
  },
  {
    id: GHAZALI,
    type: 'scholarly',
    work: "Ihya' 'Ulum al-Din, the book on reciting the Quran, by al-Ghazali (d. 505 AH)",
    locator:
      'Chapters two and three, Arabic Wikisource, opened 11 December 2026. The quoted words were found in a printed edition through Qaf the same day.',
    translationAttribution: 'Sabilo draft English. Not reviewed.',
    license: 'Classical text, public domain',
    url: 'https://ar.wikisource.org/wiki/إحياء_علوم_الدين/كتاب_آداب_تلاوة_القرآن',
    verificationStatus: 'pending_verification',
  },
];

const bukhari = cited('src-bukhari', BUKHARI);
const riyad = cited(BOOK, RIYAD);
const quran = cited('src-quran-text', QURAN);
const { halves, ayah, surah, order } = cited(QURTUBI, SCHOLARS);
const { reflect, slow, reached } = cited(GHAZALI, SCHOLARS);

/** Meanings follow al-Qurtubi. Where he lists several, the lesson says so. */
const DRAFTS: Draft[] = [
  {
    id: 'quran-pieces',
    title: 'Not all at once',
    objective: 'Explain why the Quran came in stages.',
    play: [
      {
        title: 'A visitor asks Aisha',
        body: [
          'A man from Iraq wants to see her copy, so he can put his own in order. She tells him which part came first, and why.',
        ],
        passage: bukhari.pieces,
      },
      {
        kind: 'order',
        id: 'pieces-order',
        prompt: 'What order does she describe?',
        items: [
          'Verses about Paradise and the Fire',
          'People turn to Islam',
          'What is allowed and forbidden',
        ],
        takeaway: 'Belief first. Rules once there was something to hold them up.',
      },
      {
        title: 'She gives an example',
        body: [
          'Imagine the first thing you heard was "Do not drink wine." She says people would have answered, "We will never give it up."',
          'So if you are new and everything feels like a lot at once, notice that the first Muslims were not given everything at once.',
        ],
        note: 'This explains how it was revealed. It does not mean a rule stops applying to someone who is still learning. Ask a scholar you trust where to begin.',
      },
      {
        kind: 'spot',
        id: 'pieces-spot',
        prompt: 'What is her point?',
        statements: [
          {
            text: 'People were prepared before they were told to change.',
            right: true,
            why: 'The rules came after hearts had turned.',
          },
          {
            text: 'The rules matter less than the rest.',
            right: false,
            why: 'She is explaining the timing, not the importance.',
          },
        ],
        takeaway: 'The order was a kindness.',
      },
      choose(
        'pieces-choose',
        'Which part does she say came first?',
        'A short chapter about where life is heading.',
        [
          ['One about Paradise and the Fire', 'Yes. She calls it one of the short chapters.'],
          ['A list of rules', 'No. She says those came later.'],
          ['The longest chapter', 'No. She says al-Baqarah came later, when she was with him.'],
        ],
      ),
    ],
    reviewerNote:
      'Check the note for new Muslims, and how this narration sits with the reports that "Read" came first.',
  },
  {
    id: 'quran-collect',
    title: 'Heavier than a mountain',
    objective: 'Explain how the Quran was gathered into one place.',
    play: [
      {
        title: 'Why it was urgent',
        body: [
          'Many people who knew the Quran by heart had been killed in battle. Umar was afraid more would be lost. At first Abu Bakr said, "How can I do something the Prophet did not do?" Umar kept returning to it until he agreed.',
          'They sent for Zayd.',
        ],
        passage: bukhari.collect,
      },
      {
        kind: 'order',
        id: 'collect-order',
        prompt: 'Put it in order.',
        items: [
          'Umar worries that parts could be lost',
          'Abu Bakr hesitates, then agrees',
          'Zayd is asked to do it',
          'Zayd searches and gathers',
        ],
        takeaway: 'Abu Bakr and Zayd both hesitated first. They knew what they were touching.',
      },
      {
        title: 'Where he looked',
        body: ['It had been written on whatever people had to hand, and learned by heart.'],
        passage: bukhari.gathered,
      },
      {
        kind: 'match',
        id: 'collect-match',
        prompt: 'Why Zayd? Match what Abu Bakr said.',
        pairs: [
          { left: '"A young man"', right: 'He had the strength for it' },
          { left: '"Of sound mind"', right: 'He would think carefully' },
          { left: '"We have no doubts about you"', right: 'He was trusted' },
          { left: '"You used to write it down"', right: 'He had done this work before' },
        ],
        takeaway: 'Four reasons, and none of them is his family or his fame.',
      },
      choose(
        'collect-choose',
        'What did Zayd compare the job to?',
        'He would rather have been given a mountain.',
        [
          ['Moving a mountain', 'Yes. He says the mountain would have been lighter.'],
          ['Crossing a desert', 'No. He talks about moving a mountain.'],
          ['Copying a letter', 'No. He found it heavier than anything.'],
        ],
      ),
    ],
    reviewerNote: '"He had the strength for it" is our reading of "a young man".',
  },
  {
    id: 'quran-parts',
    title: 'Signs and walls',
    objective: 'Explain what "ayah" and "surah" mean.',
    play: [
      {
        title: 'Ayah',
        body: [
          'The Quran is made of verses. The Arabic word for one is ayah. Al-Qurtubi explains it.',
        ],
        passage: ayah,
      },
      {
        title: 'Surah',
        body: [
          'A chapter is called a surah. He lists several explanations for the word. One is that it is like the wall around a building: climb it, and you see further.',
        ],
        passage: surah,
      },
      {
        kind: 'match',
        id: 'parts-match',
        prompt: 'Match the word to its picture.',
        pairs: [
          { left: 'Ayah', right: 'A sign' },
          { left: 'Surah', right: 'A wall you can see out from' },
          { left: 'Juz', right: 'One of thirty parts' },
        ],
        takeaway:
          'The thirty parts help readers pace themselves. They came later than the chapters.',
      },
      {
        kind: 'gap',
        id: 'parts-gap',
        prompt: 'How do you read "Quran 94:5"?',
        before: 'Chapter 94,',
        after: '5.',
        options: ['verse', 'page', 'part'],
        answer: 'verse',
        takeaway: 'Now you can look up any reference in this app.',
      },
      {
        title: 'Counting them',
        body: [
          'Al-Qurtubi gives the totals used in Makkah, Madinah, Kufa, Basra and Syria. They differ slightly. The words are the same. What differs is where one verse is counted as ending.',
        ],
      },
      choose(
        'parts-choose',
        'Two printed copies number a verse differently. What does that tell you?',
        'It is about where verses are counted as ending.',
        [
          ['They follow different ways of counting', 'Yes. The words are the same.'],
          [
            'One of them is missing a verse',
            'No. The total depends on where you mark the endings.',
          ],
          ['One is a translation', 'No. Arabic copies can differ in this too.'],
        ],
      ),
    ],
    cites: [GHAZALI],
    reviewerNote:
      'Check "the words are the same" for precision about the different readings. The thirty parts are described in al-Ghazali, chapter two.',
  },
  {
    id: 'quran-order',
    title: 'Not by date',
    objective: 'Explain why the first chapter in the book was not the first revealed.',
    play: [
      {
        title: 'Open it at the start',
        body: [
          'You might expect the first page to be the first thing revealed. It is not. The second and third chapters came in Madinah, after more than eighty others.',
        ],
        passage: order,
      },
      {
        kind: 'sort',
        id: 'order-sort',
        prompt: 'Who set the order?',
        bins: ['The Prophet', 'Scholars differ'],
        items: [
          {
            label: 'Verses inside a chapter',
            bin: 0,
            why: 'The passage says this came from the Prophet.',
          },
          {
            label: '"In the name of God" at the openings',
            bin: 0,
            why: 'The passage says this came from him too.',
          },
          {
            label: 'The order of the chapters',
            bin: 1,
            why: 'Some say he set this as well. Others say the Companions worked it out.',
          },
        ],
        takeaway: 'Al-Qurtubi reports both views about the chapters and who held them.',
      },
      {
        title: 'Verses had a place',
        body: [
          'He reports that a verse could come in Madinah and be placed in a chapter from Makkah. The place mattered, not the date.',
        ],
      },
      {
        kind: 'spot',
        id: 'order-spot',
        prompt: 'You want to start with the short chapters at the end. Is that allowed?',
        statements: [
          {
            text: 'Yes. You can learn the chapters in any order.',
            right: true,
            why: 'Al-Qurtubi quotes a scholar who knew of no one calling it a duty to learn them in order.',
          },
          {
            text: 'No. You must begin at the first page.',
            right: false,
            why: 'Aisha told her visitor that it would not harm him which he read first.',
          },
        ],
        takeaway: 'Many people begin with the short ones. So will you, in the next unit.',
      },
      choose(
        'order-choose',
        'Why is the book not arranged by date?',
        'Verses were given a place as they came.',
        [
          ['Each verse was given its place', 'Yes. New verses could join an older chapter.'],
          ['Nobody remembered the dates', 'No. Scholars wrote about where and when verses came.'],
          ['It is arranged by subject', 'No. One chapter can hold many subjects.'],
        ],
      ),
    ],
    cites: ['src-bukhari'],
    reviewerNote:
      'The quoted sentence is al-Qurtubi reporting Makki. He says it is the soundest view about the missing opening line of chapter 9. Check the summary of the two views on chapter order.',
  },
  {
    id: 'quran-fatihah',
    title: 'The opening',
    objective: 'Explain how al-Fatihah is shared between praise and asking.',
    play: [
      {
        title: 'Al-Fatihah',
        body: ['Seven short verses. This is the first chapter of the book.'],
        passage: quran.fatihah,
        note: "This copy counts the opening line as verse 1. Al-Shafi'i counted it as part of this chapter and Malik did not, so you may see other numbering.",
      },
      {
        kind: 'sort',
        id: 'fatihah-sort',
        prompt: 'Praise, or asking?',
        bins: ['Praise', 'Asking'],
        items: [
          { label: 'Lord of the worlds', bin: 0, why: 'This says who He is.' },
          { label: 'Guide us along the straight path', bin: 1, why: 'This is a request.' },
          { label: 'The Giver of Mercy', bin: 0, why: 'This says who He is.' },
          { label: 'You alone we ask for help', bin: 1, why: 'Here the asking begins.' },
        ],
        takeaway:
          'Al-Qurtubi reports it this way: one half gathers praise, the other gathers needs.',
      },
      {
        title: 'Divided in two',
        body: ['He also quotes a hadith in which God speaks about this chapter.'],
        passage: halves,
      },
      {
        kind: 'order',
        id: 'fatihah-order',
        prompt: 'Put the chapter in order.',
        items: [
          'Praise belongs to God',
          'Master of the Day of Judgement',
          'You alone we worship',
          'Guide us along the straight path',
        ],
        takeaway: 'It starts by talking about God and then turns to speak to Him.',
      },
      {
        title: 'The turn',
        body: [
          'Look at the middle. First it is "He". Then, suddenly, it is "You". Al-Qurtubi points this out: the chapter moves from speaking about someone to speaking to Him.',
        ],
      },
      choose(
        'fatihah-choose',
        'Where does it turn from "He" to "You"?',
        '"You alone we worship."',
        [
          ['At "You alone we worship"', 'Yes. From here to the end, you are speaking to God.'],
          ['At "Praise belongs to God"', 'No. This still speaks about Him.'],
          ['It never does', 'Read the middle again. The word "You" arrives.'],
        ],
      ),
    ],
    reviewerNote:
      'Check the English of the last verse with particular care, and the note on counting the opening line.',
  },
  {
    id: 'quran-asr',
    title: 'Everyone, except',
    objective: 'Name the four things that keep a person from loss.',
    play: [
      {
        title: 'Al-Asr',
        body: [
          'Three verses. The first is an oath, the second is bad news, and the third is the way out.',
        ],
        passage: quran.asr,
      },
      {
        kind: 'order',
        id: 'asr-order',
        prompt: 'Put the four in order.',
        items: [
          'Believe',
          'Do good',
          'Urge each other to the truth',
          'Urge each other to patience',
        ],
        takeaway: 'The first two you can do alone. The last two need someone else.',
      },
      {
        title: 'By time',
        body: [
          'Al-Qurtubi lists several meanings for the word al-asr. The first is time itself, because it keeps turning and changing. Others say it is the late afternoon.',
        ],
      },
      {
        kind: 'sort',
        id: 'asr-sort',
        prompt: 'Alone, or together?',
        bins: ['On my own', 'Takes two'],
        items: [
          { label: 'Believing', bin: 0, why: 'No one can do it for you.' },
          { label: 'Urging to patience', bin: 1, why: '"Each other." It goes both ways.' },
          { label: 'Doing good', bin: 0, why: 'You can start without anyone.' },
          { label: 'Urging to the truth', bin: 1, why: '"Each other." It goes both ways.' },
        ],
        takeaway: 'Half of the way out is made of company.',
      },
      choose(
        'asr-choose',
        'Who is "in loss"?',
        'Al-Qurtubi prefers the reading that it means people in general.',
        [
          [
            'People in general, apart from those named',
            'Yes. The third verse makes the exception.',
          ],
          ['Only people who are poor', 'No. It is not about money.'],
          ['Everyone, with no way out', 'Read on. The next word is "except".'],
        ],
      ),
    ],
    cites: [QURTUBI],
    reviewerNote: 'Al-Qurtubi gives two readings of "humankind" and calls the general one correct.',
  },
  {
    id: 'quran-ikhlas',
    title: 'Who is He?',
    objective: 'Explain what each line of al-Ikhlas says about God.',
    play: [
      {
        title: 'A question, answered',
        body: [
          'Some people who worshipped idols asked the Prophet (peace be upon him) to describe his Lord. Some asked if He was made of gold, or copper. Al-Qurtubi reports that this was the answer.',
        ],
        passage: quran.ikhlas,
      },
      {
        kind: 'match',
        id: 'ikhlas-match',
        prompt: 'Match each line to what it says.',
        pairs: [
          { left: 'Ahad', right: 'One, with no partner' },
          { left: 'Al-Samad', right: 'Everyone turns to Him in need' },
          { left: 'Lam yalid', right: 'He has no child' },
          { left: 'Wa lam yulad', right: 'He has no parent' },
        ],
        takeaway: 'It answers "What is He like?" mostly by clearing away what He is not.',
      },
      {
        title: 'Al-Samad',
        body: [
          'This word appears nowhere else in the Quran. Al-Qurtubi lists many meanings and prefers one: the One people turn to when they need something.',
        ],
      },
      {
        kind: 'spot',
        id: 'ikhlas-spot',
        prompt: 'Which one fits this chapter?',
        statements: [
          {
            text: 'Nothing is equal to God.',
            right: true,
            why: 'This is the last line.',
          },
          {
            text: 'God is like us, only greater.',
            right: false,
            why: 'The last line says no one is equal to Him, and the creed says nothing is like Him.',
          },
        ],
        takeaway: 'You met the same idea in Belief: "Nothing is like Him."',
      },
      choose(
        'ikhlas-choose',
        'The Prophet (peace be upon him) compared this short chapter to how much of the Quran?',
        'A third, in a hadith al-Qurtubi quotes from al-Bukhari.',
        [
          [
            'A third',
            'Yes. One explanation is that it gathers one of the three great themes: who God is.',
          ],
          ['A tenth', 'No. It is more than that.'],
          ['All of it', 'No. He named a smaller share.'],
        ],
      ),
    ],
    cites: [QURTUBI],
    reviewerNote:
      'Check "appears nowhere else in the Quran" and the transliterations. The story of the question is graded by al-Tirmidhi.',
  },
  {
    id: 'quran-duha',
    title: 'He has not left you',
    objective: 'Retell the moment this chapter answered.',
    play: [
      {
        title: 'A silence',
        body: [
          'For a while, no revelation came. People said his Lord had left him. Then came this.',
        ],
        passage: quran.duha,
      },
      {
        kind: 'gap',
        id: 'duha-gap',
        prompt: 'Finish the third verse.',
        before: 'Your Lord has not',
        after: 'you, and He does not hate you.',
        options: ['left', 'tested', 'heard'],
        answer: 'left',
        takeaway: 'It names the fear and answers it in one line.',
      },
      {
        title: 'Look back, then look round',
        body: [
          'The second half reminds him what he has already been given. Then it asks for three things.',
        ],
        passage: quran.duhaTwo,
      },
      {
        kind: 'match',
        id: 'duha-match',
        prompt: 'Match what he was given to what he is asked.',
        pairs: [
          { left: 'You were an orphan', right: 'Do not crush the orphan' },
          { left: 'You were in need', right: 'Do not push away the one who asks' },
          { left: 'You were guided', right: 'Speak about the blessing' },
        ],
        takeaway: 'What you have lived through is how you know what others need.',
      },
      choose(
        'duha-choose',
        'What does the chapter do with a hard past?',
        'It turns it into care for someone else.',
        [
          ['Uses it as a reason to be gentle', 'Yes. Each memory leads to a kindness.'],
          ['Says to forget it', 'No. It brings it up on purpose.'],
          ['Says it was deserved', 'No. It speaks only of shelter, guidance and enough.'],
        ],
      ),
    ],
    cites: [QURTUBI],
    reviewerNote:
      'Al-Qurtubi makes the first two pairs himself ("remember that you were an orphan", "remember that you were poor"). The third is ours. Verse 7 follows his first explanation, "unaware". Check both.',
  },
  {
    id: 'quran-sharh',
    title: 'Said twice',
    objective: 'Explain what is repeated here, and why.',
    play: [
      {
        title: 'Two verses from al-Sharh',
        body: ['Nearly the same words, one after the other.'],
        passage: quran.sharh,
      },
      {
        kind: 'gap',
        id: 'sharh-gap',
        prompt: 'One small word matters here.',
        before: '',
        after: 'hardship there is ease.',
        options: ['With', 'After', 'Without'],
        answer: 'With',
        takeaway: 'It says "with", not "after".',
      },
      {
        title: 'Why repeat it?',
        body: [
          'Al-Qurtubi gives two explanations. Some say it is for emphasis, the way you might say "go on, go on". Others notice that in Arabic "the hardship" is the same one both times, while "an ease" is a new one each time.',
          'From that comes a saying passed down from Ibn Abbas: one hardship will not defeat two eases.',
        ],
      },
      {
        kind: 'sort',
        id: 'sharh-sort',
        prompt: 'Does the verse promise this?',
        bins: ['It says this', 'It does not'],
        items: [
          { label: 'Ease comes with hardship', bin: 0, why: 'Word for word.' },
          { label: 'Life will not be hard', bin: 1, why: 'It names the hardship first.' },
          { label: 'You should hide how you feel', bin: 1, why: 'Nothing here asks for that.' },
        ],
        takeaway: 'It is honest about the hard part.',
      },
      choose(
        'sharh-choose',
        'In the second explanation, how many hardships and how many eases are there?',
        'One hardship, two eases.',
        [
          ['One hardship and two eases', 'Yes. The same hardship is mentioned twice.'],
          ['Two of each', 'That would be the count if you only read the English.'],
          ['Two hardships and one ease', 'It is the other way round.'],
        ],
      ),
    ],
    cites: [QURTUBI],
    reviewerNote:
      'Al-Qurtubi also reports al-Jurjani, who rejects the second explanation and reads the verses as a promise to the Prophet first. Decide whether the lesson should mention it.',
  },
  {
    id: 'quran-slow',
    title: 'Slower',
    objective: 'Explain why al-Ghazali prefers a little, read well.',
    play: [
      {
        title: 'What reading is for',
        body: [
          'Al-Ghazali lists ten inner habits for someone reading the Quran. This one explains the rest.',
        ],
        passage: reflect,
      },
      {
        kind: 'spot',
        id: 'slow-spot',
        prompt: 'Which reader does he prefer?',
        statements: [
          {
            text: 'One short chapter, with thought.',
            right: true,
            why: 'He says the purpose is to reflect.',
          },
          {
            text: 'Many pages in a hurry.',
            right: false,
            why: 'He quotes Ibn Abbas, who would rather read two short chapters slowly.',
          },
        ],
        takeaway: 'Less can be more here.',
      },
      {
        title: 'Two short, or two long',
        body: ['He quotes Ibn Abbas, weighing two short chapters against two of the longest.'],
        passage: slow,
      },
      {
        kind: 'sort',
        id: 'slow-sort',
        prompt: 'Does it help you reflect?',
        bins: ['Helps', 'Gets in the way'],
        items: [
          {
            label: 'Reading a line again because it struck you',
            bin: 0,
            why: 'He says to repeat a verse if that is what it takes.',
          },
          {
            label: 'Racing to reach the end',
            bin: 1,
            why: 'He quotes Aisha on a man who raced: he neither recited nor kept quiet.',
          },
          {
            label: 'Putting other thoughts aside',
            bin: 0,
            why: 'He lists this as a habit of its own.',
          },
        ],
        takeaway: 'Someone who loses focus can go back. He reports that earlier readers did.',
      },
      choose(
        'slow-choose',
        'You have five minutes. What would al-Ghazali suggest?',
        'A few lines, read slowly.',
        [
          ['A few lines, slowly', 'Yes. Reflection is the purpose.'],
          ['As many pages as possible', 'No. Rushing loses what reading is for.'],
          ['Waiting until you have an hour', 'He never asks for that. A short chapter is enough.'],
        ],
      ),
    ],
  },
  {
    id: 'quran-to-you',
    title: 'As if it were to you',
    objective: "Use one of al-Ghazali's reading habits.",
    play: [
      {
        title: 'Read it as yours',
        body: [
          'Another of his ten habits: suppose that every line is meant for you. A command is to you. A promise is to you. A story is not there to pass the evening, but for you to take something from.',
        ],
        passage: reached,
      },
      {
        kind: 'match',
        id: 'toyou-match',
        prompt: 'You read each of these. What could you ask?',
        pairs: [
          { left: 'A command', right: 'What is it asking me to do?' },
          { left: 'A promise', right: 'What can I hope for?' },
          { left: 'A story', right: 'What can I learn from them?' },
        ],
        takeaway: 'Three questions you can carry into any page.',
      },
      {
        title: 'Like a letter',
        body: [
          'He compares it to reading a letter from the one you serve. You read it to think it over, and then to act on it.',
        ],
        note: 'Reading for yourself is not the same as deciding rules. For those, ask someone qualified.',
      },
      {
        kind: 'spot',
        id: 'toyou-spot',
        prompt: 'Which one is this habit?',
        statements: [
          {
            text: '"What does this ask of me?"',
            right: true,
            why: 'He tells the reader to suppose they are the one addressed.',
          },
          {
            text: '"This reminds me of someone who needs to hear it."',
            right: false,
            why: 'That points the verse at somebody else.',
          },
        ],
        takeaway: 'Start with yourself.',
      },
      choose(
        'toyou-choose',
        'Try it with "Do not push away the one who asks." What would you ask first?',
        'Who asked me for something lately?',
        [
          ['"Who have I pushed away?"', 'Yes. The verse is now speaking to you.'],
          ['"Who should I send this to?"', 'That can wait. This habit starts with you.'],
          ['"How many words is it?"', 'That is counting the letter, not reading it.'],
        ],
      ),
    ],
    cites: ['src-quran-text'],
  },
  {
    id: 'quran-stumble',
    title: 'Two rewards',
    objective: 'Explain what this hadith says to someone who struggles.',
    play: [
      {
        title: 'For slow readers',
        body: ['Two people are reading. One reads beautifully. One keeps getting stuck.'],
        passage: riyad.stumble,
      },
      {
        kind: 'match',
        id: 'stumble-match',
        prompt: 'What is each one promised?',
        pairs: [
          { left: 'Reads with skill', right: 'The company of noble scribes' },
          { left: 'Stumbles and keeps going', right: 'Two rewards' },
          { left: 'Both of them', right: 'A place in the same hadith' },
        ],
        takeaway: 'Nobody in this hadith is told they are not good enough.',
      },
      {
        title: 'Finding it hard is mentioned',
        body: [
          'The hadith does not skip over the difficulty. It says "and finds it hard", and that is the person who is promised two.',
        ],
      },
      {
        kind: 'spot',
        id: 'stumble-spot',
        prompt: 'What would this hadith say to a beginner?',
        statements: [
          {
            text: 'Your effort counts now, not only once you are fluent.',
            right: true,
            why: 'The reward is for the person still stumbling.',
          },
          {
            text: 'Wait until you can do it properly.',
            right: false,
            why: 'It praises someone who is reading while it is still hard.',
          },
        ],
        takeaway: 'You do not have to be good at it to begin.',
      },
      choose(
        'stumble-choose',
        'Why might the one who struggles get two?',
        'The hadith names two things: reading, and finding it hard.',
        [
          ['For reading, and for the effort', 'Yes. Both are there in the wording.'],
          [
            'Because stumbling is better than skill',
            'No. The skilled reader has a high place too.',
          ],
          ['Because they read more', 'It does not say how much either of them read.'],
        ],
      ),
    ],
  },
];

const built = buildChapter(DRAFTS, {
  stageId: 'stage-live',
  sourceIds: ['src-quran-text'],
  schoolScope: 'Sunni, following al-Qurtubi and al-Ghazali; differences are noted',
  check:
    'Check the Quran text in print, every English meaning, and each explanation against the commentary named.',
});
export const quranLessons = built.lessons;
export const quranExercises = built.exercises;
export const quranBeats = built.beats;
