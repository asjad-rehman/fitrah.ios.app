import type { Guide } from '../contracts';
import type { PracticeStep } from './practice';

/** Wudu and prayer when you are ill, travelling or without water. General rules only. */
export const NO_WATER_STEPS: PracticeStep[] = [
  {
    id: 'nw-when',
    title: 'When this is for you',
    instruction:
      'There is no water, or using it would harm you. A doctor can tell you what is safe for you. This is called tayammum, and it stands in for wudu.',
    scene: 'nw-when',
  },
  {
    id: 'nw-bandage',
    title: 'If you have a cast or bandage',
    instruction:
      'If you can use water on the rest of your body, do wudu as usual. When you reach the cast or bandage, wipe over it with a wet hand. Leave it on if taking it off could harm you.',
    scene: 'nw-bandage',
    schools: {
      hanafi: 'Wiping over most of it is enough. There is no time limit.',
      maliki: 'Malik said to wipe over it.',
      shafii:
        'Wipe over all of it and do tayammum as well. Repeat the tayammum for each prayer. If it was put on when you did not have wudu, ask a scholar.',
      hanbali:
        'Wipe over all of it, until it comes off. It should be no bigger than needed. If it was put on when you did not have wudu, ask a scholar.',
    },
  },
  {
    id: 'nw-strike',
    title: 'Touch clean earth',
    instruction:
      'Intend it in your heart and say Bismillah. Spread your fingers, press both palms on clean earth, then shake off the extra.',
    scene: 'nw-strike',
    schools: {
      hanafi: 'Anything from the ground will do, such as soil, sand or stone.',
      maliki: 'Anything on the surface of the ground: soil, sand or stones.',
      shafii: 'It must be clean soil with dust in it. The dust has to reach your face and arms.',
      hanbali: 'It must be clean soil with dust in it.',
    },
  },
  {
    id: 'nw-face',
    title: 'Wipe your face',
    instruction: 'Wipe your whole face once with your palms. It is a light wipe, not a scrub.',
    scene: 'nw-face',
  },
  {
    id: 'nw-hands',
    title: 'Wipe your hands',
    instruction: 'Wipe the right with the left, then the left with the right.',
    scene: 'nw-hands',
    schools: {
      hanafi:
        'Touch the earth a second time first. Wipe your arms up to the elbows. Take off any ring.',
      maliki:
        'Wiping your hands, and between the fingers, is required. Take off any ring. Touching the earth again first, and going on to the elbows, are sunnah.',
      shafii: 'Touch the earth a second time first. Wipe your arms up to the elbows.',
      hanbali: 'Use the same dust. Wipe your hands up to the wrists, and between the fingers.',
    },
  },
  {
    id: 'nw-after',
    title: 'You are ready to pray',
    instruction:
      'If water comes back, or it becomes safe for you to use, go back to wudu. What breaks wudu breaks this too.',
    scene: 'nw-after',
    schools: {
      hanafi: 'You can pray several required prayers with one tayammum.',
      maliki: 'Make a new one for each required prayer.',
      shafii: 'Make a new one for each required prayer.',
      hanbali: 'It lasts until the time of that prayer ends.',
    },
  },
];

export const ILL_STEPS: PracticeStep[] = [
  {
    id: 'ill-choose',
    title: 'Do what you can',
    instruction:
      'A man who was ill asked the Prophet (peace be upon him) how to pray. He was told: stand. If you cannot, sit. If you cannot, lie on your side. He also taught people to do as much as they are able.',
    scene: 'ill-choose',
  },
  {
    id: 'ill-sit',
    title: 'Sit if you cannot stand',
    instruction:
      'Sit facing the qiblah and recite as usual. If standing would make you worse or slow your healing, that counts too. Ask your doctor if you are unsure.',
    scene: 'ill-sit',
    schools: {
      hanafi: 'Sit in whatever way is easiest for you.',
      maliki: 'Sit cross-legged if you can. If not, however you are able.',
      shafii: 'Any way of sitting is valid.',
      hanbali:
        'If you can stand but cannot bow, bow your head while standing, and sit for the prostration.',
    },
  },
  {
    id: 'ill-bow',
    title: 'Bow with your head',
    instruction:
      'If you cannot bow fully, lean forward as far as is comfortable and say the words.',
    scene: 'ill-bow',
  },
  {
    id: 'ill-prostrate',
    title: 'Go lower for prostration',
    instruction:
      'If you cannot reach the floor, lean forward again, a little lower than you did for bowing. That difference is what matters.',
    scene: 'ill-prostrate',
    schools: {
      hanafi: 'Make it lower than the bow. Do not lift anything up to your forehead.',
      maliki: 'Make it lower than the bow.',
      shafii: 'Make it lower than the bow, as near to the floor as you are able.',
      hanbali: 'Make it lower than the bow.',
    },
  },
  {
    id: 'ill-lie',
    title: 'Lie down if you cannot sit',
    instruction:
      'Face the qiblah as you lie. Move your head a little for bowing, and a little more for prostration.',
    scene: 'ill-lie',
    schools: {
      hanafi:
        'On your back is preferred, with a cushion so your face is towards the qiblah, and your knees raised if you can. Your side is also valid.',
      maliki: 'On your right side. If you cannot, on your back.',
      shafii: 'On your right side, with your whole front facing the qiblah.',
      hanbali: 'On your side. On your back with your feet towards the qiblah is also valid.',
    },
  },
  {
    id: 'ill-least',
    title: 'If you can barely move',
    instruction:
      'You have not failed. Do the little you can, and ask someone to help you reach a scholar.',
    scene: 'ill-least',
    schools: {
      hanafi: 'If you cannot move your head, the prayer is put off until you can.',
      maliki: 'While your mind is clear, pray in whatever way you are able.',
      shafii: 'Move your eyelids. If you cannot, go through the prayer in your heart.',
      hanbali: 'Make the movements with your eyes.',
    },
  },
];

const TIME =
  'The books measure this in days of travel and old miles. Ask at your mosque what it comes to today.';
export const TRAVEL_STEPS: PracticeStep[] = [
  {
    id: 'trip-leave',
    title: 'Once you have left town',
    instruction: `On a long journey, some prayers become shorter. It starts when you have passed the last houses of your town. ${TIME}`,
    scene: 'trip-leave',
    schools: {
      hanafi: 'A journey of three days at an ordinary pace.',
      maliki: 'Four burud, which is 48 of the old miles.',
      shafii: 'Two days of travel, or 48 of the old miles.',
      hanbali: 'Four burud, the same distance the Malikis use.',
    },
  },
  {
    id: 'trip-four-two',
    title: 'Four units become two',
    instruction:
      'Zuhr, Asr and Isha go from four units to two. Fajr stays at two, and Maghrib stays at three.',
    scene: 'trip-four-two',
    schools: {
      hanafi: 'Shortening is required.',
      maliki: 'Shortening is a sunnah, in the best-known report from Malik.',
      shafii: 'Shortening is a permission you may take.',
      hanbali: 'Shortening is a sunnah.',
    },
  },
  {
    id: 'trip-behind',
    title: 'Behind a local imam',
    instruction:
      'If you pray behind someone who is not travelling, stay with them and pray all four units.',
    scene: 'trip-behind',
    schools: {
      hanafi: 'If you lead people who are not travelling, tell them to complete their prayer.',
      maliki: 'Complete it with him if you caught at least one unit.',
      shafii: 'Complete it even if you joined for only part of the prayer.',
      hanbali: 'Complete it.',
    },
  },
  {
    id: 'trip-stay',
    title: 'When you stay somewhere',
    instruction:
      'If you plan to stay long enough in one place, you go back to full prayers while you are there.',
    scene: 'trip-stay',
    schools: {
      hanafi: 'From fifteen days. If you do not know when you will leave, keep shortening.',
      maliki: 'From four days.',
      shafii: 'From four days, not counting the day you arrive and the day you leave.',
      hanbali: 'More than four days.',
    },
  },
  {
    id: 'trip-combine',
    title: 'Praying two together',
    instruction:
      'In some schools a traveller may pray Zuhr with Asr, and Maghrib with Isha, at one time. Fajr always stays on its own.',
    scene: 'trip-combine',
    schools: {
      hanafi: 'Not for travel. Only at Arafah and Muzdalifah during Hajj.',
      maliki: 'When you are pressing on with the journey.',
      shafii: 'Allowed in the time of either prayer.',
      hanbali: 'Allowed in the time of either prayer, and also for someone ill who needs it.',
    },
  },
];

/** Shown on every step of these guides, because someone's own case may differ. */
const HEALTH =
  'These are general rules. Ask your doctor what is safe for you, and a scholar about your own case.';
export const CAUTIONS: Record<string, string> = {
  'guide-no-water': HEALTH,
  'guide-prayer-ill': HEALTH,
  'guide-prayer-travel':
    'These are general rules. Ask a scholar or your local mosque about your own journey.',
};

/** Where to go from a lesson on what something means to the guide on how it is done. */
export const GUIDES_FOR_LESSON: Record<string, string[]> = {
  'duty-purity': ['guided-wudu'],
  'duty-prayer': ['two-rakah-rehearsal'],
  'duty-ill': ['praying-when-ill', 'when-you-cannot-use-water'],
  'duty-travel': ['praying-when-travelling'],
};

const draft = (
  id: string,
  slug: string,
  category: Guide['category'],
  title: string,
  objective: string,
  steps: PracticeStep[],
  sourceIds: string[],
  notes: string,
): Guide => ({
  id,
  slug,
  category,
  version: 1,
  status: 'draft',
  title,
  objective,
  directAccess: true,
  schoolScope: `Shown for one school at a time. ${CAUTIONS[id]}`,
  steps: steps.map((s) => ({
    id: s.id,
    title: s.title,
    instruction: s.instruction,
    ...(s.schools
      ? {
          schoolScope: Object.entries(s.schools)
            .map(([school, text]) => `${school}: ${text}`)
            .join(' '),
        }
      : {}),
  })),
  sourceIds,
  review: {
    decision: 'pending',
    notes: `Needs a qualified scholar from each school shown, and a check that nothing reads as medical advice. Check every drawing as well as the words. ${notes}`,
  },
});

const HANAFI = 'src-shurunbulali-nur';
const MALIKI = 'src-qayrawani-risalah';
const SHAFII = 'src-ghazali-wasit';
const HANBALI = 'src-hajjawi-zad';
const COMPARED = 'src-ibn-rushd-bidayah';
const HIDAYAH = 'src-marghinani-hidayah';
const THAMAR = 'src-azhari-thamar';
const KHIRAQI = 'src-khiraqi';
const SARAKHSI = 'src-sarakhsi-mabsut';
const MAJMU = 'src-nawawi-majmu';
const FAWAKIH = 'src-nafrawi-fawakih';
const MUDAWWANAH = 'src-malik-mudawwanah';

export const hardshipGuides: Guide[] = [
  draft(
    'guide-no-water',
    'when-you-cannot-use-water',
    'wudu',
    'When You Cannot Use Water',
    'Get ready for prayer with clean earth, or wipe over a cast.',
    NO_WATER_STEPS,
    [HANAFI, HIDAYAH, MALIKI, FAWAKIH, MUDAWWANAH, SHAFII, MAJMU, HANBALI, KHIRAQI, COMPARED],
    'Not covered: wiping over socks, a full bath (ghusl) replaced by tayammum, and having neither water nor earth. Ibn Rushd says the best-known Maliki view requires wiping to the elbows; the guide follows al-Nafrawi, who makes it a sunnah. Al-Ghazali keeps the fingers together for the first strike; the guide follows al-Nawawi, who spreads them.',
  ),
  draft(
    'guide-prayer-ill',
    'praying-when-ill',
    'salah',
    'Praying When You Are Ill',
    'Sit, lean or lie down, and still complete your prayer.',
    ILL_STEPS,
    [HANAFI, HIDAYAH, MALIKI, THAMAR, SHAFII, MAJMU, HANBALI, KHIRAQI, 'src-bukhari'],
    'Step 1 paraphrases the hadith of Imran ibn Husayn in al-Bukhari, vol. 2, p. 48, and "do of it what you are able", as quoted in al-Wasit, vol. 2, pp. 104 to 106. Not covered: praying on a chair, pain that comes and goes during the prayer, incontinence and catheters, making up missed prayers, and combining prayers because of illness outside the Hanbali school.',
  ),
  draft(
    'guide-prayer-travel',
    'praying-when-travelling',
    'salah',
    'Praying When You Travel',
    'Know which prayers get shorter, and for how long.',
    TRAVEL_STEPS,
    [HANAFI, HIDAYAH, SARAKHSI, MALIKI, THAMAR, SHAFII, MAJMU, HANBALI, KHIRAQI, COMPARED],
    'No modern distance is given, because none of the books opened gives one. Not covered: praying on a plane or in a car, finding the qiblah, and prayers missed on a journey.',
  ),
];
