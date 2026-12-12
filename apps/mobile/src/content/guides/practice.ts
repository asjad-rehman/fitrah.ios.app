import type { Guide, SourceRecord } from '../contracts';
import { SAMPLE_DRAFT_CATALOG } from '../contracts';
import { QURAN } from '../chapters/quranText';
import { ILL_STEPS, NO_WATER_STEPS, SOCK_STEPS, TRAVEL_STEPS } from './hardship';
import { SAID } from './saidText';

export type School = 'hanafi' | 'maliki' | 'shafii' | 'hanbali';
export interface Words {
  arabic: string;
  transliteration?: string;
  translation: string;
}
export interface PracticeStep {
  id: string;
  title: string;
  instruction: string;
  /** A drawing in features/demo. */
  scene: string;
  say?: Words;
  sayBySchool?: Partial<Record<School, Words>>;
  /** What each school's book says. Shown one school at a time, never blended. */
  schools?: Partial<Record<School, string>>;
  /** Added when a woman is shown, where a book describes something more for women. */
  women?: Partial<Record<School, string>>;
  /** Shown in place of the rule when a woman is shown, where women do it differently. */
  womenInstead?: Partial<Record<School, string>>;
}

const IBN_RUSHD = 'src-ibn-rushd-bidayah';
const SARAKHSI = 'src-sarakhsi-mabsut';
const WASIT = 'src-ghazali-wasit';
const MUGHNI = 'src-ibn-qudamah-mughni';
const ZAD = 'src-hajjawi-zad';
const KHIRAQI = 'src-khiraqi';
const NUR = 'src-shurunbulali-nur';
const HIDAYAH = 'src-marghinani-hidayah';
const RISALAH = 'src-qayrawani-risalah';
const THAMAR = 'src-azhari-thamar';

const classical = (id: string, work: string, locator: string, page: string): SourceRecord => ({
  id,
  type: 'scholarly',
  work,
  locator: `${locator} Arabic Wikisource, opened 11 December 2026. Not yet compared with a printed edition.`,
  translationAttribution: 'Sabilo draft English. Not reviewed.',
  license: 'Classical text, public domain',
  url: `https://ar.wikisource.org/wiki/${page}`,
  verificationStatus: 'pending_verification',
});

export const practiceSources: SourceRecord[] = [
  classical(
    IBN_RUSHD,
    'Bidayat al-Mujtahid, by Ibn Rushd (d. 595 AH), comparing the schools',
    'The books of purification and prayer.',
    'بداية_المجتهد_ونهاية_المقتصد',
  ),
  classical(
    SARAKHSI,
    'Al-Mabsut, by al-Sarakhsi, Hanafi',
    'Volume one, how to enter the prayer and wudu.',
    'مبسوط_السرخسي_-_الجزء_الأول',
  ),
  classical(
    WASIT,
    "Al-Wasit, by al-Ghazali (d. 505 AH), Shafi'i",
    'Volume one, wudu and the description of prayer.',
    'الوسيط_في_المذهب/الجزء_الأول',
  ),
  classical(
    MUGHNI,
    'Al-Mughni, by Ibn Qudamah (d. 620 AH), Hanbali',
    'The first book of purification.',
    'المغني_-_كتاب_الطهارة_1',
  ),
];

/** Read in print through Qaf. The page for each rule is in tools/rulings.json. */
const inPrint = (id: string, work: string, url: string): SourceRecord => ({
  id,
  type: 'scholarly',
  work,
  locator: 'Purification and prayer. Printed edition read through Qaf, 11 December 2026.',
  translationAttribution: 'Sabilo draft English. Not reviewed.',
  license: 'Classical text, public domain',
  url,
  verificationStatus: 'pending_verification',
});
practiceSources.push(
  inPrint(
    ZAD,
    "Zad al-Mustaqni', by al-Hajjawi (d. 968 AH), Hanbali",
    'https://app.turath.io/book/11230',
  ),
  inPrint(
    KHIRAQI,
    'The Mukhtasar of al-Khiraqi (d. 334 AH), Hanbali',
    'https://app.turath.io/book/2977',
  ),
  inPrint(
    NUR,
    'Nur al-Idah, by al-Shurunbulali (d. 1069 AH), Hanafi',
    'https://app.turath.io/book/12117',
  ),
  inPrint(
    HIDAYAH,
    'Al-Hidayah, by al-Marghinani (d. 593 AH), Hanafi',
    'https://app.turath.io/book/11820',
  ),
  inPrint(
    RISALAH,
    'The Risalah of Ibn Abi Zayd al-Qayrawani (d. 386 AH), Maliki',
    'https://app.turath.io/book/11373',
  ),
  inPrint(
    THAMAR,
    'Al-Thamar al-Dani, on the Risalah, by Salih al-Azhari, Maliki',
    'https://app.turath.io/book/7441',
  ),
  inPrint(
    'src-nafrawi-fawakih',
    'Al-Fawakih al-Dawani, on the Risalah, by al-Nafrawi (d. 1126 AH), Maliki',
    'https://app.turath.io/book/21589',
  ),
  inPrint(
    'src-malik-mudawwanah',
    'Al-Mudawwanah, the answers of Malik (d. 179 AH), Maliki',
    'https://app.turath.io/book/587',
  ),
  inPrint(
    'src-nawawi-majmu',
    "Al-Majmu', by al-Nawawi (d. 676 AH), Shafi'i",
    'https://app.turath.io/book/2186',
  ),
);

const fixture = (guide: string, step: string): Words => {
  const found = SAMPLE_DRAFT_CATALOG.guides
    .find((g) => g.id === guide)!
    .steps.find((s) => s.id === step)!;
  return {
    arabic: found.arabic!,
    transliteration: found.transliteration,
    translation: found.translation!,
  };
};
const BISMILLAH = fixture('guide-wudu-basics', 'wudu-1-intention');
const TAKBIR = fixture('guide-salah-two-rakah', 'salah-1-stand-takbir');
const SALAM = fixture('guide-salah-two-rakah', 'salah-4-tashahhud-salam');

export const WUDU_STEPS: PracticeStep[] = [
  {
    id: 'wudu-1-intention',
    title: 'Intend, and begin',
    instruction:
      'Decide in your heart that you are washing for prayer. You do not have to say it aloud. Then begin with the name of God.',
    scene: 'wudu-begin',
    say: BISMILLAH,
    schools: {
      hanafi: 'Wudu counts without the intention, according to Abu Hanifah.',
      maliki: 'Wudu does not count without the intention.',
      shafii: 'Wudu does not count without the intention.',
      hanbali: 'Wudu does not count without the intention.',
    },
  },
  {
    id: 'wudu-hands',
    title: 'Wash your hands',
    instruction:
      'Wash both hands up to the wrists, three times. Rub one over the other, and pass your fingers between each other.',
    scene: 'wudu-hands',
  },
  {
    id: 'wudu-mouth',
    title: 'Rinse your mouth',
    instruction:
      'Take water in your right hand. Swirl it round your mouth and let it out. Three times.',
    scene: 'wudu-mouth',
    schools: {
      hanafi: 'A sunnah: recommended, not a condition of wudu.',
      maliki: 'A sunnah: recommended, not a condition of wudu.',
      shafii: 'A sunnah: recommended, not a condition of wudu.',
      hanbali: 'Required. The mouth counts as part of the face.',
    },
  },
  {
    id: 'wudu-nose',
    title: 'Rinse your nose',
    instruction:
      'Draw a little water into your nose, gently, then blow it out. Three times. Go easy if you are fasting.',
    scene: 'wudu-nose',
    schools: {
      hanafi: 'A sunnah: recommended, not a condition of wudu.',
      maliki: 'A sunnah: recommended, not a condition of wudu.',
      shafii: 'A sunnah: recommended, not a condition of wudu.',
      hanbali: 'Required. The nose counts as part of the face.',
    },
  },
  {
    id: 'wudu-face',
    title: 'Wash your face',
    instruction:
      'Wash the whole face: from where the hair begins down to the chin, and from ear to ear. Three times. Once is enough if it reaches everywhere.',
    scene: 'wudu-face',
  },
  {
    id: 'wudu-arms',
    title: 'Wash your arms',
    instruction:
      'Start with the right. Wash from the fingertips up to the elbow, and wash the elbow too. Three times, then the left arm the same way.',
    scene: 'wudu-arms',
  },
  {
    id: 'wudu-head',
    title: 'Wipe your head',
    instruction:
      'Wet your hands and shake off the extra. Start at the front of your hair, pass both hands to the back of your neck, then bring them forward again. This is wiping, not washing.',
    scene: 'wudu-head',
    schools: {
      hanafi: 'At least a quarter of the head must be wiped.',
      maliki: 'The whole head must be wiped.',
      shafii: 'Any part is enough to count. Wiping all of it is better.',
      hanbali: 'The whole head must be wiped, in the stronger report from Ahmad.',
    },
    womenInstead: {
      hanbali:
        'For a woman, wiping the front of the head is enough, in the report followed in the school. For a man, the whole head.',
    },
  },
  {
    id: 'wudu-ears',
    title: 'Wipe your ears',
    instruction:
      'Put your first finger inside the ear and your thumb behind it. Turn them so the inside and the back are both wiped.',
    scene: 'wudu-ears',
    schools: {
      hanafi: 'Use the water still on your hands from wiping your head.',
      shafii: 'Take fresh water for the ears.',
    },
  },
  {
    id: 'wudu-feet',
    title: 'Wash your feet',
    instruction:
      'Start with the right. Wash the foot up to the ankle, and wash the ankle bones too. Use your little finger between the toes. Three times, then the left foot.',
    scene: 'wudu-feet',
  },
  {
    id: 'wudu-finish',
    title: 'Finish with these words',
    instruction:
      'You are ready to pray. Say the testimony of faith. A hadith in Muslim promises that the gates of Paradise are opened for whoever does wudu well and says this.',
    scene: 'wudu-done',
    say: SAID.shahadah,
    schools: {
      hanafi: 'Doing the steps in this order is a sunnah.',
      maliki:
        'Doing the steps in this order is a sunnah, as the later scholars of the school report it.',
      shafii: 'Doing the steps in this order is required.',
      hanbali: 'Doing the steps in this order is required.',
    },
  },
];

const CLOSE_BOW = 'Keep your elbows close to your sides.';
const CLOSE =
  'Keep your body close together as you bow your head to the floor: belly near the thighs, arms near your sides.';

export const PRAYER_STEPS: PracticeStep[] = [
  {
    id: 'prayer-intend',
    title: 'Face the qiblah',
    instruction:
      'Stand facing the Kaaba in Makkah. Know in your heart which prayer you are about to pray. Look at the place where your forehead will rest.',
    scene: 'prayer-intend',
  },
  {
    id: 'prayer-opening',
    title: 'Raise your hands and begin',
    instruction:
      'Raise both hands with the palms forward and say the opening words. From here on, you are in prayer.',
    scene: 'prayer-opening',
    say: TAKBIR,
    schools: {
      hanafi: 'Raise them until the thumbs are level with the earlobes.',
      maliki: 'Raise them level with the shoulders, or a little lower.',
      shafii:
        "Raise them level with the shoulders. Al-Shafi'i liked the fingertips to reach the ears as the palms reach the shoulders.",
      hanbali: 'Raise them level with the shoulders, fingers together.',
    },
    womenInstead: { hanafi: 'Raise them level with the shoulders.' },
  },
  {
    id: 'prayer-standing',
    title: 'Stand and recite',
    instruction: 'Recite al-Fatihah, then some more of the Quran. Take your time.',
    scene: 'prayer-standing',
    say: { arabic: QURAN.fatihah.arabic, translation: QURAN.fatihah.english },
    schools: {
      hanafi:
        'Right hand over left, below the navel. The thumb and little finger circle the wrist.',
      maliki:
        'Arms at your sides. Malik disliked folding the hands in the required prayers and allowed it in the voluntary ones.',
      shafii: 'Right hand over the left wrist, below the chest.',
      hanbali: 'Right hand holding the left wrist, below the navel.',
    },
    womenInstead: {
      hanafi: 'Right hand over left on the chest, without circling the wrist.',
    },
  },
  {
    id: 'prayer-bowing',
    title: 'Bow',
    instruction:
      'Say "Allahu Akbar" and bow. Hold your knees with your hands, fingers apart. Keep your legs straight, and your back and neck level. Be still.',
    scene: 'prayer-bowing',
    say: SAID.bow,
    schools: {
      hanafi: 'Do not raise your hands again here. Say the words three times.',
      maliki:
        'You may say these words. Malik set no fixed words and no number. In one report he raises the hands here, in another he does not.',
      shafii: 'Raise your hands to your shoulders before you bow. Say the words three times.',
      hanbali: 'Raise your hands to your shoulders as you bow. Say the words three times.',
    },
    women: {
      maliki: CLOSE_BOW,
      shafii: CLOSE_BOW,
      hanbali: CLOSE_BOW,
    },
  },
  {
    id: 'prayer-rising',
    title: 'Stand up straight',
    instruction: 'Rise until your back is fully straight, and pause there.',
    scene: 'prayer-rising',
    say: SAID.rise,
    schools: {
      hanafi: 'Do not raise your hands. Behind an imam, say only the second sentence.',
      maliki: 'Behind an imam, say only the second sentence.',
      shafii: 'Raise your hands to your shoulders as you rise. Everyone says both sentences.',
      hanbali:
        'Raise your hands to your shoulders as you rise. Behind an imam, say only the second sentence.',
    },
    sayBySchool: { maliki: SAID.riseMaliki },
  },
  {
    id: 'prayer-prostrating',
    title: 'Go down to the floor',
    instruction:
      'Say "Allahu Akbar" and go down. Seven parts rest on the floor: forehead with the nose, both hands, both knees and the toes of both feet. Lift your elbows. Be still.',
    scene: 'prayer-prostrating',
    say: SAID.prostrate,
    schools: {
      hanafi:
        'Knees first, then hands, then face. Hands beside the ears. Say the words three times.',
      maliki:
        'Hands first, then knees. Hands level with the ears or lower. You may say these words: Malik set no fixed ones.',
      shafii:
        'Knees first, then hands, then face. Hands level with the shoulders. Say the words three times.',
      hanbali:
        'Knees first, then hands, then face. Keep your arms away from your sides. Say the words three times.',
    },
    women: { hanafi: CLOSE, maliki: CLOSE, shafii: CLOSE, hanbali: CLOSE },
  },
  {
    id: 'prayer-between',
    title: 'Sit up',
    instruction:
      'Say "Allahu Akbar" and sit. Rest your hands near your knees. Wait until you are fully still.',
    scene: 'prayer-between',
    schools: {
      shafii: 'Sit on the left foot with the right foot upright, and say the words below.',
      hanbali:
        'Sit on the left foot with the right foot upright, and say the words below three times.',
    },
    sayBySchool: { shafii: SAID.between, hanbali: SAID.forgive },
  },
  {
    id: 'prayer-second',
    title: 'Prostrate again',
    instruction:
      'Go down a second time, exactly like the first. That completes one unit of the prayer, called a rakah.',
    scene: 'prayer-second',
    say: SAID.prostrate,
  },
  {
    id: 'prayer-again',
    title: 'Stand for the second unit',
    instruction:
      'Say "Allahu Akbar" and stand up. Then repeat everything from reciting to the second prostration.',
    scene: 'prayer-again',
    schools: {
      hanafi: 'Go straight up, without sitting first.',
      maliki: 'Go straight up, without sitting first. Lean on your hands and lift them last.',
      shafii: 'Sit for a moment first, then stand.',
      hanbali: 'Go straight up, without sitting first, leaning on your knees if you can.',
    },
  },
  {
    id: 'prayer-final',
    title: 'Sit and give the testimony',
    instruction:
      'After the second unit, stay sitting. Rest your hands on your thighs, and point with the first finger of your right hand. Then ask for blessings on the Prophet.',
    scene: 'prayer-final',
    sayBySchool: {
      hanafi: SAID.tashahhudMasud,
      maliki: SAID.tashahhudUmar,
      shafii: SAID.tashahhudAbbas,
      hanbali: SAID.tashahhudMasud,
    },
    schools: {
      hanafi:
        'Sit on your left foot, with the right foot upright. Raise the finger at "la ilaha" and lower it at "illa Allah".',
      maliki: 'Sit on the floor, with the left foot out to the right and the right foot upright.',
      shafii:
        'Sit on the floor, with the left foot out to the right. Raise the finger at the words "illa Allah".',
      hanbali:
        'In a two-unit prayer, sit on your left foot with the right foot upright. Fold the last two fingers, circle the thumb and middle finger, and point with the first.',
    },
    women: { maliki: 'Keep yourself drawn in.' },
    womenInstead: {
      hanafi:
        'Sit on the floor, with the left foot out to the right. Raise the finger at "la ilaha" and lower it at "illa Allah".',
      hanbali:
        'Sit on the floor, with both feet out to the right. Fold the last two fingers, circle the thumb and middle finger, and point with the first.',
    },
  },
  {
    id: 'prayer-greeting',
    title: 'End with peace',
    instruction: 'Finish with the greeting of peace, turning your head as you say it.',
    scene: 'prayer-greeting',
    say: SALAM,
    schools: {
      hanafi:
        'Say it to the right, then to the left. Turn far enough that your cheek could be seen.',
      maliki:
        'Praying alone or as imam, say it once: start facing forward and turn your head slightly to the right. Behind an imam there is more to say. Ask your teacher.',
      shafii:
        'Say it to the right, then to the left. Turn far enough that your cheek could be seen.',
      hanbali: 'Say it to the right, then the same to the left.',
    },
    sayBySchool: { maliki: SAID.salamMaliki },
  },
];

const review = (note: string): Guide['review'] => ({
  decision: 'pending',
  notes: `Needs a qualified scholar from each school shown. Check every drawing as well as the words. ${note}`,
});

const guideSteps = (steps: PracticeStep[]): Guide['steps'] =>
  steps.map((s) => ({
    id: s.id,
    title: s.title,
    instruction: s.instruction,
    ...(s.say ?? {}),
    ...(s.schools
      ? {
          schoolScope: Object.entries(s.schools)
            .map(([school, text]) => `${school}: ${text}`)
            .join(' '),
        }
      : {}),
  }));

const base = (id: string) => SAMPLE_DRAFT_CATALOG.guides.find((g) => g.id === id)!;

export const practiceGuides: Guide[] = [
  {
    ...base('guide-wudu-basics'),
    version: 2,
    title: 'Guided Wudu',
    objective: 'Wash for prayer, one movement at a time.',
    schoolScope: 'Shown for one school at a time. Choose the one your local mosque follows.',
    steps: guideSteps(WUDU_STEPS),
    sourceIds: [IBN_RUSHD, MUGHNI, WASIT, SARAKHSI, 'src-bukhari', 'src-nawawi-riyad'],
    review: review(
      "The order and the three washes follow Uthman's wudu in al-Bukhari, Book of Wudu, 158. Ibn Rushd reports that Abu Hanifah counts wiping the ears as required, and a note in that text disputes it. Wudu while ill, injured or wearing a cast, socks or a bandage is not covered.",
    ),
  },
  {
    ...base('guide-salah-two-rakah'),
    version: 2,
    title: 'Two-Rakah Prayer Rehearsal',
    objective: 'Rehearse each position of a two-unit prayer.',
    schoolScope: 'Shown for one school at a time. Choose the one your local mosque follows.',
    steps: guideSteps(PRAYER_STEPS),
    sourceIds: [
      ZAD,
      KHIRAQI,
      MUGHNI,
      NUR,
      HIDAYAH,
      SARAKHSI,
      RISALAH,
      THAMAR,
      WASIT,
      IBN_RUSHD,
      'src-bukhari',
      'src-nawawi-riyad',
      'src-quran-text',
    ],
    review: review(
      'Two points where books differ. Ibn Rushd reports that Malikis go down knees first, but two Maliki manuals say hands first, citing Khalil, and the guide follows them. Al-Kasani mentions a report that Hanafi women raise their hands to the ears; the guide follows al-Hidayah, which calls the shoulders the sound view. The opening prayer, saying amin, the qunut, the words that ask for blessings on the Prophet, and what a Maliki says when praying behind an imam are not shown. Praying while ill, seated or travelling is not covered.',
    ),
  },
];

export const PRACTICE_STEPS = new Map(
  [
    ...WUDU_STEPS,
    ...PRAYER_STEPS,
    ...NO_WATER_STEPS,
    ...ILL_STEPS,
    ...TRAVEL_STEPS,
    ...SOCK_STEPS,
  ].map((s) => [s.id, s]),
);

export const SCHOOL_ORDER: School[] = ['hanafi', 'maliki', 'shafii', 'hanbali'];
