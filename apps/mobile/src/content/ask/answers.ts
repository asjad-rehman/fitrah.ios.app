import { BUKHARI } from '../chapters/bukhariText';
import { MUSLIM } from '../chapters/muslimText';
import { QURAN } from '../chapters/quranText';
import { RIYAD } from '../chapters/riyadText';
import { TAHAWI } from '../chapters/tahawiText';
import type { School } from '../guides/practice';
import { SAID } from '../guides/saidText';

/**
 * Answers written in advance for Ask. Nothing here is generated when someone asks: the
 * phone only finds which of these questions fit. Every answer is a draft until a qualified
 * scholar approves it, and shows only in the Draft Review Sandbox until then.
 *
 * Quotes come from the passage files, which are cut by script from print. Where the schools
 * differ, each school's rule is given on its own, and tools/rulings.json holds its words and
 * page under the answer's id. The English is Sabilo's own draft.
 */

export type AskTopic = 'starting' | 'belief' | 'prayer' | 'wudu' | 'fasting' | 'other';

export const ASK_TOPICS: { id: AskTopic; title: string }[] = [
  { id: 'starting', title: 'Starting out' },
  { id: 'belief', title: 'Belief' },
  { id: 'prayer', title: 'Prayer' },
  { id: 'wudu', title: 'Wudu' },
  { id: 'fasting', title: 'Fasting' },
  { id: 'other', title: 'Other' },
];

export interface AnswerPassage {
  label: string;
  arabic: string;
  english: string;
}

export interface DraftAnswer {
  id: string;
  version: number;
  topic: AskTopic;
  question: string;
  /** Other ways people ask it, used only to find the question. */
  phrasings: string[];
  /** Words that point to this question. */
  keywords: string[];
  /** One or two sentences that answer it. */
  short: string;
  more: string[];
  passages: AnswerPassage[];
  sourceIds: string[];
  /** All four schools or none. */
  schools?: Record<School, string>;
  caution?: string;
  lessonIds?: string[];
  guideSlugs?: string[];
  status: 'draft';
  review: { decision: 'pending'; notes: string };
}

const pending = (notes: string) => ({ decision: 'pending' as const, notes });

const SHAHADAH: AnswerPassage = {
  label: 'The testimony of faith, in the words given in Riyad al-Salihin',
  arabic: SAID.shahadah.arabic,
  english: SAID.shahadah.translation,
};

const tahawi = (key: 'one' | 'faith'): AnswerPassage => ({
  label: 'Al-Aqidah al-Tahawiyyah',
  ...TAHAWI[key],
});

const ALL_SAME = 'All four schools agree here. Each school is still shown, from its own books.';

export const DRAFT_ANSWERS: DraftAnswer[] = [
  {
    id: 'ask-become-muslim',
    version: 1,
    topic: 'starting',
    question: 'How do I become a Muslim?',
    phrasings: [
      'How do I convert to Islam?',
      'How do I revert?',
      'What do I say to become Muslim?',
      'How do I take the shahadah?',
      'I want to join Islam',
    ],
    keywords: ['become', 'convert', 'shahadah', 'join', 'enter', 'testify', 'testimony'],
    short:
      'You become Muslim by believing, and saying, that there is no god but God and that Muhammad is His messenger. These words are called the shahadah, the testimony of faith.',
    more: [
      'Islam is built on five things, and this testimony is the first. Prayer, zakah, fasting and the pilgrimage are learned step by step.',
      'If you would like someone with you when you say it, a local mosque or a scholar you trust can help.',
    ],
    passages: [SHAHADAH, RIYAD.pillars],
    sourceIds: ['src-nawawi-riyad'],
    caution:
      'For some people, becoming Muslim affects family, work or legal matters. If you are worried about your safety, talk to someone you trust first.',
    lessonIds: ['duty-pillars', 'tahawi-faith'],
    status: 'draft',
    review: pending('Check that the plain wording of the shahadah matches the quoted words.'),
  },
  {
    id: 'ask-past-sins',
    version: 1,
    topic: 'starting',
    question: 'Are my past sins forgiven when I become Muslim?',
    phrasings: [
      'Will God forgive what I did before Islam?',
      'Does Islam wipe out my past?',
      'I did bad things before converting',
    ],
    keywords: ['sin', 'forgive', 'forgiven', 'past', 'before', 'wipe', 'mistakes'],
    short:
      'The Quran says that when people stop and turn to God, what is past is forgiven. The Prophet told a man who asked for this that Islam wipes away what came before it.',
    more: [
      "Amr ibn al-As wanted to make a condition before becoming Muslim: that he would be forgiven. The Prophet's answer is quoted below.",
    ],
    passages: [QURAN.pastSins, MUSLIM.wipes],
    sourceIds: ['src-quran-text', 'src-muslim'],
    caution: 'If you owe something to someone, such as a debt, ask a scholar what to do about it.',
    lessonIds: ['tahawi-hope'],
    status: 'draft',
    review: pending('The hadith is cut from the middle of the story; check the context line.'),
  },
  {
    id: 'ask-change-name',
    version: 1,
    topic: 'starting',
    question: 'Do I have to change my name?',
    phrasings: [
      'Should I take a Muslim name?',
      'Do converts need a new name?',
      'Can I keep my name after becoming Muslim?',
    ],
    keywords: ['name', 'rename', 'names'],
    short:
      'The Prophet changed a name because of what it meant: Asiyah, "disobedient", became Jamilah, "beautiful". Many Muslims keep their own name when its meaning is good or ordinary.',
    more: ['If you are unsure about the meaning of your name, ask a scholar.'],
    passages: [MUSLIM.name],
    sourceIds: ['src-muslim'],
    caution: 'Changing a legal name has its own legal steps where you live.',
    status: 'draft',
    review: pending(
      'The second sentence describes common practice and is not quoted from a source. Approve or reword.',
    ),
  },
  {
    id: 'ask-family',
    version: 1,
    topic: 'starting',
    question: 'How should I treat my family who are not Muslim?',
    phrasings: [
      'My parents are not Muslim',
      'Can I still visit my non-Muslim family?',
      'How do I tell my family I became Muslim?',
      'My mother is Christian',
    ],
    keywords: ['family', 'parent', 'mother', 'father', 'mum', 'mom', 'dad', 'relative'],
    short:
      'With kindness, and by keeping in touch. The Prophet told Asma to keep ties with her mother, who was not Muslim.',
    more: [
      'The Quran asks you to keep your parents company with kindness in this world, even when they disagree with your faith. It also says not to obey anyone in setting up partners with God.',
    ],
    passages: [BUKHARI.mother, QURAN.parentsFaith],
    sourceIds: ['src-bukhari', 'src-quran-text'],
    caution:
      'If you are not safe at home, or someone threatens you, your safety comes first. Contact local emergency services or someone you trust.',
    lessonIds: ['morals-parents'],
    status: 'draft',
    review: pending('Check that the summary of Quran 31:15 keeps both halves of the verse.'),
  },
  {
    id: 'ask-believe',
    version: 1,
    topic: 'belief',
    question: 'What do Muslims believe?',
    phrasings: [
      'What are the pillars of faith?',
      'What is iman?',
      'What does a Muslim have to believe?',
      'What is the Islamic creed?',
    ],
    keywords: ['believe', 'belief', 'faith', 'iman', 'creed', 'aqidah', 'angel'],
    short:
      'Muslims believe in God, His angels, His books, His messengers, the Last Day, and His decree, the good of it and the bad.',
    more: [
      'These six come from a well-known hadith, quoted below. The Belief chapter explains them one lesson at a time.',
    ],
    passages: [MUSLIM.believe, tahawi('faith')],
    sourceIds: ['src-muslim', 'src-tahawi-text'],
    lessonIds: ['tahawi-faith'],
    status: 'draft',
    review: pending(''),
  },
  {
    id: 'ask-who-allah',
    version: 1,
    topic: 'belief',
    question: 'Who is Allah?',
    phrasings: [
      'Is Allah the same as God?',
      'What do Muslims believe about God?',
      'Who do Muslims worship?',
    ],
    keywords: ['allah', 'worship', 'lord', 'creator', 'one'],
    short:
      'Allah is the Arabic word for God, the One who created everything. He is One, with no partner, no parent and no child, and nothing is like Him.',
    more: [
      'The short chapter of the Quran below, Surah al-Ikhlas, is often called a summary of this.',
    ],
    passages: [QURAN.ikhlas, tahawi('one')],
    sourceIds: ['src-quran-text', 'src-tahawi-text'],
    lessonIds: ['tahawi-one'],
    status: 'draft',
    review: pending('"Often called a summary" is description, not a quotation. Approve or reword.'),
  },
  {
    id: 'ask-doubts',
    version: 1,
    topic: 'belief',
    question: 'What if I have doubts?',
    phrasings: [
      'I have bad thoughts about my faith',
      'Is it wrong to question Islam?',
      'I am not sure I believe',
      'Whispers and doubts about God',
    ],
    keywords: ['doubt', 'unsure', 'question', 'questioning', 'thoughts', 'whisper', 'waswas'],
    short:
      'Troubling thoughts do not mean your faith is gone. When some companions told the Prophet about thoughts too terrible to speak of, he said, "That is clear faith."',
    more: [
      'Questions are welcome. Keep learning, and talk them through with a scholar or a teacher you trust.',
    ],
    passages: [MUSLIM.doubts],
    sourceIds: ['src-muslim'],
    caution:
      'If doubts come with distress, low mood or thoughts of harming yourself, please talk to a doctor or someone you trust now.',
    status: 'draft',
    review: pending(
      'Check the explanation of "clear faith": scholars explain it as the dislike of such thoughts.',
    ),
  },
  {
    id: 'ask-five-prayers',
    version: 1,
    topic: 'prayer',
    question: 'What are the five daily prayers?',
    phrasings: [
      'How many times do Muslims pray?',
      'What are the prayer times?',
      'Names of the five prayers',
      'When do I pray?',
    ],
    keywords: ['five', 'daily', 'time', 'times', 'fajr', 'zuhr', 'dhuhr', 'asr', 'maghrib', 'isha'],
    short:
      'Muslims pray five times a day: Fajr at dawn, Zuhr after midday, Asr in the afternoon, Maghrib after sunset and Isha at night.',
    more: [
      'Each prayer has its own window of time. Exact times depend on where you are, so most people use a local timetable.',
      'Practice shows a two-unit prayer, step by step.',
    ],
    passages: [BUKHARI.five, RIYAD.river],
    sourceIds: ['src-bukhari', 'src-nawawi-riyad'],
    lessonIds: ['duty-prayer'],
    guideSlugs: ['two-rakah-rehearsal'],
    status: 'draft',
    review: pending('The prayer names and rough times are description, not quotation.'),
  },
  {
    id: 'ask-how-wudu',
    version: 1,
    topic: 'wudu',
    question: 'How do I do wudu?',
    phrasings: [
      'How do I wash before prayer?',
      'Steps of ablution',
      'What is wudu?',
      'Teach me wudu',
    ],
    keywords: ['how', 'steps', 'wash', 'washing', 'ablution', 'before'],
    short:
      'Wudu is the washing before prayer: the hands, mouth, nose, face, arms, head, ears and feet. The Practice guide shows each step, for your school.',
    more: [
      'The schools differ on a few details, such as how much of the head to wipe. The guide shows one school at a time.',
    ],
    passages: [RIYAD.purity, BUKHARI.untilWudu],
    sourceIds: ['src-nawawi-riyad', 'src-bukhari'],
    lessonIds: ['duty-purity'],
    guideSlugs: ['guided-wudu'],
    status: 'draft',
    review: pending(
      'Replaces "praying before knowing the Arabic", which could not yet be sourced in two manuals for every school. The steps themselves are in the wudu guide.',
    ),
  },
  {
    id: 'ask-missed-prayer',
    version: 1,
    topic: 'prayer',
    question: 'What do I do if I miss a prayer?',
    phrasings: [
      'I slept through Fajr',
      'How do I make up a prayer?',
      'I forgot to pray',
      'What is qada?',
    ],
    keywords: ['miss', 'missed', 'forgot', 'slept', 'late', 'make', 'qada', 'qadha'],
    short:
      'Pray it as soon as you remember. The Prophet said there is no other way to make up for it.',
    more: ['The schools differ on whether missed prayers must be made up in order.'],
    passages: [BUKHARI.forgotPrayer],
    sourceIds: ['src-bukhari'],
    schools: {
      hanafi:
        'Make it up. Keep missed prayers in order, and before the prayer whose time it is now.',
      maliki:
        'Pray it whenever you remember, the way it was missed. Then repeat any prayer of the current time that you had already prayed after it.',
      shafii:
        'You must make it up, and it is best to do it straight away. Making up several prayers in order is not required.',
      hanbali:
        'Make missed prayers up straight away and in order. Forgetting the order excuses it.',
    },
    caution: 'If you have missed many prayers, a scholar can help you plan how to make them up.',
    lessonIds: ['duty-prayer'],
    status: 'draft',
    review: pending(''),
  },
  {
    id: 'ask-before-islam',
    version: 1,
    topic: 'prayer',
    question: 'Do I make up prayers from before I became Muslim?',
    phrasings: [
      'Do converts make up old prayers?',
      'Do I owe prayers from my life before Islam?',
      'Do I need to make up years of prayers?',
    ],
    keywords: ['before', 'convert', 'revert', 'became', 'old', 'years', 'make'],
    short:
      'No. Your prayers begin from when you became Muslim. Nothing from before needs to be made up.',
    more: [ALL_SAME],
    passages: [QURAN.pastSins],
    sourceIds: ['src-quran-text'],
    schools: {
      hanafi:
        'No. Acts of worship were not required of you before Islam, so there is nothing to make up.',
      maliki: 'No. Like anyone who becomes Muslim, you start afresh.',
      shafii: 'No. Prayer was not owed before you became Muslim.',
      hanbali: 'No. You do not make them up when you become Muslim.',
    },
    caution:
      'If you became Muslim during the time of a prayer, ask a scholar whether that prayer is due.',
    status: 'draft',
    review: pending(
      "The Shafi'i rule is from al-Majmu' only; a second Shafi'i manual is still to be found. The Maliki rule is from al-Mudawwanah, said of a returning apostate by comparison with a new Muslim.",
    ),
  },
  {
    id: 'ask-pray-anywhere',
    version: 1,
    topic: 'prayer',
    question: 'Can I pray anywhere?',
    phrasings: [
      'Do I have to pray in a mosque?',
      'Can I pray at work or school?',
      'Can I pray outside?',
      'Where am I allowed to pray?',
    ],
    keywords: ['anywhere', 'where', 'place', 'mosque', 'work', 'outside', 'home', 'office'],
    short:
      'Almost anywhere clean. The Prophet said the earth has been made a place of prayer, so when the time comes you can pray where you are.',
    more: [
      'The place should be clean, and you face the qiblah, the direction of the Kaaba in Makkah. Some places are not suitable, and the schools discuss them in detail.',
    ],
    passages: [BUKHARI.earth],
    sourceIds: ['src-bukhari'],
    caution: 'If you are unsure about a particular place, ask a scholar.',
    guideSlugs: ['two-rakah-rehearsal'],
    status: 'draft',
    review: pending('"Clean" and "facing the qiblah" are stated without a quoted source here.'),
  },
  {
    id: 'ask-pray-ill',
    version: 1,
    topic: 'prayer',
    question: 'How do I pray when I am ill?',
    phrasings: [
      'Can I pray sitting down?',
      'I cannot stand for prayer',
      'Praying in a hospital bed',
      'Praying with a bad back',
    ],
    keywords: ['ill', 'sick', 'pain', 'sitting', 'sit', 'chair', 'bed', 'hospital', 'stand'],
    short:
      'Pray as you are able: standing if you can, sitting if you cannot, and on your side if you cannot sit.',
    more: ['The Practice guide shows each position, for your school.'],
    passages: [BUKHARI.sitting, RIYAD.excused],
    sourceIds: ['src-bukhari', 'src-nawawi-riyad'],
    schools: {
      hanafi:
        'If standing is impossible or very hard, from severe pain or fear of getting worse, sit in any way you like. If you cannot even move your head, the prayer is put off.',
      maliki: 'If you cannot stand, sit, cross-legged if you can, otherwise however you are able.',
      shafii:
        'If you cannot stand, or it would bring severe hardship or make your illness worse, sit, in any position.',
      hanbali:
        'Stand if you can. If not, sit. If you cannot sit, lie on your side. If standing makes your illness worse, sit.',
    },
    caution: 'Ask a doctor what is safe for your body, and a scholar about your own case.',
    lessonIds: ['duty-ill'],
    guideSlugs: ['praying-when-ill'],
    status: 'draft',
    review: pending(''),
  },
  {
    id: 'ask-period',
    version: 1,
    topic: 'prayer',
    question: 'Do I pray during my period?',
    phrasings: [
      'Can I pray while menstruating?',
      'Do I make up prayers after my period?',
      'Fasting and prayer on my period',
    ],
    keywords: ['period', 'menstruation', 'menstruating', 'bleeding', 'haid', 'hayd', 'cycle'],
    short:
      'No. Prayer is not done during a period, and the prayers of that time are not made up. Fasts missed in Ramadan are made up later.',
    more: [ALL_SAME],
    passages: [MUSLIM.period],
    sourceIds: ['src-muslim'],
    schools: {
      hanafi:
        'Prayer and fasting are not done during a period. Fasts are made up, and prayers are not.',
      maliki:
        'A period stops prayer, both at the time and afterwards. It stops fasting only at the time, so fasts are made up.',
      shafii: 'Prayers are not made up, and fasts are. The scholars agree on this.',
      hanbali: 'A period lifts the duty of prayer, though not of fasting. Prayers are not made up.',
    },
    caution:
      'If bleeding is irregular, very long or worries you, ask a doctor, and a scholar about how the rules apply to you.',
    status: 'draft',
    review: pending(''),
  },
  {
    id: 'ask-breaks-wudu',
    version: 1,
    topic: 'wudu',
    question: 'What breaks wudu?',
    phrasings: [
      'Does passing wind break wudu?',
      'Does sleeping break wudu?',
      'When do I need to redo wudu?',
      'What invalidates ablution?',
      'Does touching a woman break wudu?',
    ],
    keywords: [
      'break',
      'breaks',
      'broken',
      'invalidate',
      'nullify',
      'redo',
      'wind',
      'sleep',
      'toilet',
      'touch',
    ],
    short:
      'Wudu ends when something leaves the body by the usual way, such as urine, stool or wind, and when deep sleep or fainting takes away awareness. Each school adds more, shown below.',
    more: [],
    passages: [BUKHARI.untilWudu],
    sourceIds: ['src-bukhari'],
    schools: {
      hanafi:
        'Also, among others: blood or pus that flows from where it appears, vomit that fills the mouth, and fainting. Sleep breaks it unless you are seated firmly on the ground. Touching a woman does not.',
      maliki:
        'Also: deep sleep, fainting, touching or kissing someone for pleasure, and touching your private part. Bleeding does not.',
      shafii:
        'Also: skin-to-skin touch between a man and a woman, though not close family, and touching a private part. Sleep breaks it unless you are seated firmly. Bleeding and vomiting do not.',
      hanbali:
        'Also: a large amount of blood or other impurity from the body, touching a private part, a man and a woman touching with desire, washing a dead body, and eating camel meat. A little sleep while sitting or standing does not.',
    },
    caution:
      'If something keeps coming out, as with some illnesses, there are special rules. Ask a scholar.',
    lessonIds: ['duty-purity'],
    guideSlugs: ['guided-wudu'],
    status: 'draft',
    review: pending(
      'The lists are shortened for beginners. Check that nothing left out changes the meaning.',
    ),
  },
  {
    id: 'ask-bleeding',
    version: 1,
    topic: 'wudu',
    question: 'Does bleeding break wudu?',
    phrasings: [
      'I cut myself, do I need wudu again?',
      'Does a nosebleed break wudu?',
      'Does blood break ablution?',
    ],
    keywords: ['blood', 'bleed', 'bleeding', 'cut', 'nosebleed', 'wound'],
    short:
      'The schools differ. For some, blood flowing from a cut breaks wudu, and for others it does not. Each school is shown below.',
    more: ['Bleeding from a period has its own rules.'],
    passages: [BUKHARI.untilWudu],
    sourceIds: ['src-bukhari'],
    schools: {
      hanafi: 'Yes, if the blood flows from where it appears. A spot that stays in place does not.',
      maliki: 'No. Only what leaves the body by the usual way breaks wudu.',
      shafii: 'No, whether it is a little or a lot.',
      hanbali: 'A large amount does. A small amount does not.',
    },
    caution: 'If the bleeding is heavy or will not stop, get medical help first.',
    guideSlugs: ['guided-wudu'],
    status: 'draft',
    review: pending(''),
  },
  {
    id: 'ask-fast-ill',
    version: 1,
    topic: 'fasting',
    question: 'Do I have to fast if I am ill?',
    phrasings: [
      'Can I skip Ramadan when sick?',
      'Fasting with an illness',
      'Can I break my fast if I feel unwell?',
      'Fasting and medicine',
    ],
    keywords: ['ill', 'sick', 'unwell', 'illness', 'medicine', 'medication', 'doctor', 'health'],
    short:
      'If fasting would harm you or make your illness worse, you may leave the fast and make up the days later. The Quran says so directly.',
    more: [],
    passages: [QURAN.fastIll],
    sourceIds: ['src-quran-text'],
    schools: {
      hanafi:
        'If you fear fasting will make your illness worse or slow your recovery, do not fast, and make the days up later.',
      maliki:
        'If fasting may make your illness worse or delay recovery, you may break it, and you must if you fear serious harm. Make the days up later.',
      shafii:
        'If fasting brings clear hardship that is hard to bear, you need not fast now. Make the days up later.',
      hanbali: 'If fasting harms you, it is sunnah to break it. Make the days up later.',
    },
    caution:
      'Ask a doctor whether fasting is safe for you. If you may never be able to fast again, ask a scholar what to do instead.',
    lessonIds: ['duty-fasting'],
    guideSlugs: ['first-ramadan'],
    status: 'draft',
    review: pending(
      "The Shafi'i rule is from al-Majmu'. Al-Hidayah reports al-Shafi'i differently, so the Shafi'i book is followed.",
    ),
  },
  {
    id: 'ask-fast-forgot',
    version: 1,
    topic: 'fasting',
    question: 'What if I eat by mistake while fasting?',
    phrasings: [
      'I forgot I was fasting and drank water',
      'Is my fast broken if I ate by accident?',
      'I accidentally ate during Ramadan',
    ],
    keywords: [
      'mistake',
      'forgot',
      'forget',
      'accident',
      'accidentally',
      'ate',
      'eat',
      'drank',
      'drink',
    ],
    short:
      'Stop as soon as you remember. The Prophet said to complete the fast, for it was God who fed you. The schools differ on whether the day must be made up.',
    more: [],
    passages: [BUKHARI.forgotFast],
    sourceIds: ['src-bukhari'],
    schools: {
      hanafi: 'Your fast is not broken.',
      maliki: 'In Ramadan, you make up that day later, and nothing more.',
      shafii: 'Your fast is not broken.',
      hanbali: 'You are still fasting, and there is nothing to make up.',
    },
    lessonIds: ['duty-fasting'],
    status: 'draft',
    review: pending("The second Shafi'i source is a Maliki book reporting al-Shafi'i."),
  },
  {
    id: 'ask-zakah-who',
    version: 1,
    topic: 'other',
    question: 'Who receives zakah?',
    phrasings: ['Who can I give zakat to?', 'Who is zakah for?', 'Can I give zakah to my family?'],
    keywords: ['zakah', 'receive', 'give', 'charity', 'poor', 'needy'],
    short:
      'The Quran names eight kinds of people who may receive zakah, starting with the poor and the needy.',
    more: [
      'The schools explain each kind in detail, and some differ. Sabilo does not calculate or collect zakah.',
    ],
    passages: [QURAN.zakahWho],
    sourceIds: ['src-quran-text'],
    caution:
      'Before giving or receiving zakah, ask a scholar or a trusted organisation about your own case.',
    lessonIds: ['duty-zakah'],
    status: 'draft',
    review: pending(''),
  },
  {
    id: 'ask-food',
    version: 1,
    topic: 'other',
    question: 'Which foods are not allowed?',
    phrasings: [
      'What food is haram?',
      'Can Muslims eat pork?',
      'What can Muslims not eat?',
      'Is all meat allowed?',
    ],
    keywords: ['food', 'eat', 'eating', 'meat', 'pork', 'pig', 'haram', 'forbidden', 'diet'],
    short:
      'The Quran names what is forbidden to eat: an animal that died by itself, blood, pork, and what was dedicated to other than God.',
    more: [
      'The schools also discuss how an animal must be slaughtered, and some animals on which they differ, such as some sea creatures.',
    ],
    passages: [QURAN.food],
    sourceIds: ['src-quran-text'],
    caution:
      'If you have a medical need, such as a medicine with a forbidden ingredient, ask a doctor and a scholar.',
    lessonIds: ['everyday-table'],
    status: 'draft',
    review: pending('Drink is not covered here.'),
  },
];

export const answerById = (id: string) => DRAFT_ANSWERS.find((a) => a.id === id);
