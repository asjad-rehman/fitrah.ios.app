import type { Guide } from '../contracts';
import type { PracticeStep } from './practice';

/** Wudu and prayer when you are ill, travelling or without water, and wiping over socks. General rules only. */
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

/** Wiping over leather socks (khuffs) instead of washing the feet. */
export const SOCK_STEPS: PracticeStep[] = [
  {
    id: 'sock-on',
    title: 'Put them on after wudu',
    instruction:
      'Do wudu, washing your feet, then put on leather socks, called khuffs. After that, when your wudu breaks, you can wipe over them instead of washing your feet. It is a concession that makes wudu lighter.',
    scene: 'sock-on',
    schools: {
      hanafi:
        'Your feet must be washed before they go in. You can finish the rest of the wudu afterwards, as long as it is complete before anything breaks it.',
      maliki: 'Put them on after washing your feet in a complete wudu.',
      shafii:
        'Finish the whole wudu first. Putting the right foot in before the left is washed does not count.',
      hanbali: 'Finish the whole wudu first.',
    },
  },
  {
    id: 'sock-which',
    title: 'Which socks count',
    instruction:
      'Leather socks that cover your ankles count. Ordinary cloth socks are where the schools differ, so check yours before relying on them.',
    scene: 'sock-which',
    schools: {
      hanafi:
        'Thick socks that are not leather count too, if they cover the ankles, you can walk in them, and they stay up without being tied.',
      maliki:
        'Only leather socks. Malik once allowed cloth socks with leather sewn on top and underneath, then changed his view.',
      shafii: 'Cloth socks do not count. They must be strong enough to walk around in on errands.',
      hanbali: 'Thick socks count too, if they cover the whole foot and stay up on their own.',
    },
  },
  {
    id: 'sock-wipe',
    title: 'Wipe over the top',
    instruction:
      'Wet your hand and wipe over the top of each sock, from the toes towards the shin. Do not wash the socks.',
    scene: 'sock-wipe',
    schools: {
      hanafi:
        "Wipe at least three fingers' width on the front of each foot. Spread your fingers and draw them from the toes to the shin.",
      maliki:
        'Put one hand on top at the toes and the other underneath, and draw both to the ankle.',
      shafii: 'Any wipe over the top is enough. Wiping only the underside is not.',
      hanbali: 'Wipe the top, from the toes to the shin. Not the underside or the heel.',
    },
  },
  {
    id: 'sock-time',
    title: 'How long it lasts',
    instruction:
      'Three of the four schools set a time limit, counted from the first time your wudu breaks after you put the socks on.',
    scene: 'sock-time',
    schools: {
      hanafi: 'A day and a night at home. Three days and nights when travelling.',
      maliki: 'No time limit. You can wipe until you take them off, or until you need a full bath.',
      shafii: 'A day and a night at home. Three days and nights when travelling.',
      hanbali: 'A day and a night at home. Three days and nights when travelling.',
    },
  },
  {
    id: 'sock-off',
    title: 'When it ends',
    instruction:
      'Anything that breaks wudu breaks the wipe too. A full bath (ghusl) always means taking them off.',
    scene: 'sock-off',
    schools: {
      hanafi:
        'If you take one off, water soaks most of a foot inside it, or the time runs out, wash just your feet.',
      maliki:
        'If you take them off, wash your feet straight away. If you wait, do the whole wudu again.',
      shafii: 'If you take them off, wash your feet.',
      hanbali: 'If part of your foot shows, or the time runs out, do the whole wudu again.',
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
  'guide-socks':
    'These are general rules. Ask a scholar or your local mosque about your own socks.',
};

/** Where to go from a lesson on what something means to the guide on how it is done. */
export const GUIDES_FOR_LESSON: Record<string, string[]> = {
  'duty-purity': ['guided-wudu', 'wiping-over-socks'],
  'duty-prayer': ['two-rakah-rehearsal'],
  'duty-ill': ['praying-when-ill', 'when-you-cannot-use-water'],
  'duty-travel': ['praying-when-travelling', 'wiping-over-socks'],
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
    'Not covered: a full bath (ghusl) replaced by tayammum, and having neither water nor earth. Wiping over socks has its own guide. Ibn Rushd says the best-known Maliki view requires wiping to the elbows; the guide follows al-Nafrawi, who makes it a sunnah. Al-Ghazali keeps the fingers together for the first strike; the guide follows al-Nawawi, who spreads them.',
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
  draft(
    'guide-socks',
    'wiping-over-socks',
    'wudu',
    'Wiping Over Socks',
    'Wipe over leather socks instead of washing your feet, and know when it ends.',
    SOCK_STEPS,
    [HANAFI, MALIKI, MUDAWWANAH, SHAFII, HANBALI, COMPARED],
    "Al-Shurunbulali (Nur al-Idah, vol. 1, pp. 35 to 36), Ibn Abi Zayd (al-Risalah, vol. 1, pp. 22 to 23), al-Mudawwanah (vol. 1, p. 143), al-Ghazali (al-Wasit, vol. 1, pp. 396 to 406), al-Hajjawi (Zad al-Mustaqni, vol. 1, pp. 30 to 31) and Ibn Rushd (Bidayat al-Mujtahid, vol. 1, pp. 27 and 29). The Maliki time limit and the Maliki and Shafi'i rule on taking the socks off come from Ibn Rushd, who compares the schools; a Maliki and a Shafi'i manual should confirm them. Not covered: socks worn over socks, torn socks, and someone who starts or ends a journey part way through.",
  ),
];
