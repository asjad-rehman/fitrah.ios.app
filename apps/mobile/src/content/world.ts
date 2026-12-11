/** The map: chapters are places, units are stretches of path. See docs/GAME_PLAN.md. */
export type HostName = 'fanoos' | 'jamal' | 'mishmish' | 'nahla' | 'nuqta';
export type ChapterId =
  'camp' | 'belief' | 'obligations' | 'morals' | 'prophet' | 'quran' | 'everyday';

export interface Unit {
  id: string;
  title: string;
  /** What someone can explain after this unit. Shown instead of a score. */
  mastery: string;
  lessonIds: string[];
  /** Topics with no written lesson yet. Shown as planned, never as locked. */
  planned: string[];
  /**
   * Opened once every lesson is finished. `adds` is drawn into the place for good, and
   * said in words for people who do not see the picture. See design/additions.tsx.
   */
  chest?: { sparks: number; adds: string; outfitId?: string };
}

export interface Chapter {
  id: ChapterId;
  order: number;
  title: string;
  place: string;
  intro: string;
  host: HostName;
  colors: {
    sky: string;
    skyLow: string;
    land: string;
    landDark: string;
    fill: string;
    edge: string;
    soft: string;
    /** Text on the sky. */
    onSky: string;
  };
  units: Unit[];
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'camp',
    order: 0,
    title: 'Base camp',
    place: 'Where every trip starts',
    intro: 'A short first lesson to see how everything works.',
    host: 'fanoos',
    colors: {
      sky: '#FFB26B',
      skyLow: '#FFE0A3',
      land: '#E9A45B',
      landDark: '#C77C3A',
      fill: '#0B7A63',
      edge: '#075445',
      soft: '#D9F2EB',
      onSky: '#3D2A00',
    },
    units: [
      {
        id: 'camp-1',
        title: 'Set out',
        mastery: 'You can find your way around a lesson and check a source.',
        lessonIds: ['lesson-believe-who-is-allah'],
        planned: [],
        chest: { sparks: 20, adds: 'A campfire by the tent', outfitId: 'fanoos-coral' },
      },
    ],
  },
  {
    id: 'belief',
    order: 1,
    title: 'Belief',
    place: 'The observatory',
    intro: "Imam al-Tahawi's creed, one line at a time, with al-Maydani's explanation.",
    host: 'fanoos',
    colors: {
      sky: '#231A5E',
      skyLow: '#6544C4',
      land: '#3A2C86',
      landDark: '#1B1450',
      fill: '#6544C4',
      edge: '#472D92',
      soft: '#EBE5FC',
      onSky: '#FFFFFF',
    },
    units: [
      {
        id: 'belief-1',
        title: 'One, with nothing like Him',
        mastery: 'You can explain what "one" means here, and why it is not a number.',
        lessonIds: ['tahawi-one', 'tahawi-eternal', 'tahawi-creator'],
        planned: [],
        chest: { sparks: 40, adds: 'A new constellation', outfitId: 'jamal-night' },
      },
      {
        id: 'belief-2',
        title: 'Knowledge, will and choice',
        mastery: "You can explain how God's knowledge and will relate to what happens.",
        lessonIds: ['tahawi-knows', 'tahawi-will', 'tahawi-guides'],
        planned: [],
        chest: { sparks: 40, adds: 'A second telescope on the hill', outfitId: 'mishmish-gold' },
      },
      {
        id: 'belief-3',
        title: 'The Messenger and the message',
        mastery: "You can explain the Prophet's place, and why the Quran is called God's speech.",
        lessonIds: ['tahawi-prophet', 'tahawi-quran', 'tahawi-unlike'],
        planned: [],
        chest: { sparks: 40, adds: 'Lamps along the observatory path', outfitId: 'nahla-water' },
      },
      {
        id: 'belief-4',
        title: 'What we are told of the unseen',
        mastery:
          'You can explain what the creed affirms about the next life, and what it leaves unsaid.',
        lessonIds: ['tahawi-seeing', 'tahawi-ascent', 'tahawi-basin', 'tahawi-pen'],
        planned: [],
        chest: { sparks: 50, adds: 'A shooting star', outfitId: 'jamal-sea' },
      },
      {
        id: 'belief-5',
        title: 'Faith, people and balance',
        mastery: 'You can explain what faith is, and why the middle matters.',
        lessonIds: ['tahawi-faith', 'tahawi-hope', 'tahawi-companions', 'tahawi-balance'],
        planned: [],
        chest: { sparks: 60, adds: 'Flowers that open at night', outfitId: 'nahla-coral' },
      },
    ],
  },
  {
    id: 'obligations',
    order: 2,
    title: 'Obligations',
    place: 'The caravan road',
    intro: 'What each pillar means, one stop at a time.',
    host: 'jamal',
    colors: {
      sky: '#FF8A5C',
      skyLow: '#FFD08A',
      land: '#E7A35A',
      landDark: '#B9682F',
      fill: '#C8442E',
      edge: '#932E1E',
      soft: '#FFE6E0',
      onSky: '#3D1408',
    },
    units: [
      {
        id: 'obligations-1',
        title: 'What it is built on',
        mastery: 'You can name the five pillars and explain why prayer is like a river.',
        lessonIds: ['duty-pillars', 'duty-purity', 'duty-prayer'],
        planned: [],
        chest: { sparks: 40, adds: 'A well beside the road', outfitId: 'jamal-dawn' },
      },
      {
        id: 'obligations-2',
        title: 'Giving, fasting, travelling',
        mastery: 'You can explain what zakah, fasting and Hajj ask of someone.',
        lessonIds: ['duty-zakah', 'duty-fasting', 'duty-hajj'],
        planned: [],
        chest: { sparks: 40, adds: 'A rest house for travellers', outfitId: 'fanoos-sea' },
      },
      {
        id: 'obligations-3',
        title: 'When things change',
        mastery: 'You can explain why prayer gets easier when you are ill or on a journey.',
        lessonIds: ['duty-ill', 'duty-travel'],
        planned: [],
        chest: { sparks: 40, adds: 'A tent with its lamp lit' },
      },
    ],
  },
  {
    id: 'morals',
    order: 3,
    title: 'Morals',
    place: 'The walled garden',
    intro: "Character in small moments, from al-Nawawi's Riyad al-Salihin.",
    host: 'mishmish',
    colors: {
      sky: '#8FDCC2',
      skyLow: '#E2F7D8',
      land: '#4FAE6F',
      landDark: '#2C7F4D',
      fill: '#0B7A63',
      edge: '#075445',
      soft: '#D9F2EB',
      onSky: '#0C3B30',
    },
    units: [
      {
        id: 'morals-1',
        title: 'Your word and yourself',
        mastery: 'You can explain what truth, trust and strength ask of you.',
        lessonIds: ['morals-truth', 'morals-trust', 'morals-anger'],
        planned: [],
        chest: { sparks: 40, adds: 'An orange tree by the wall', outfitId: 'mishmish-rose' },
      },
      {
        id: 'morals-2',
        title: 'The people around you',
        mastery: 'You can explain what parents, neighbours and children are owed.',
        lessonIds: ['morals-parents', 'morals-neighbour', 'morals-mercy', 'morals-brother'],
        planned: [],
        chest: { sparks: 40, adds: 'A bench under the gate', outfitId: 'fanoos-night' },
      },
      {
        id: 'morals-3',
        title: 'Harder moments',
        mastery: 'You can explain what forgiving, patience and guarding your words ask of you.',
        lessonIds: ['morals-pardon', 'morals-patience', 'morals-envy', 'morals-speech'],
        planned: [],
        chest: { sparks: 50, adds: 'Roses that climb the wall' },
      },
    ],
  },
  {
    id: 'prophet',
    order: 4,
    title: "The Prophet's life",
    place: 'The old city',
    intro: 'Makkah, the migration and Madinah.',
    host: 'jamal',
    colors: {
      sky: '#F6C667',
      skyLow: '#FFF0C9',
      land: '#D8A25B',
      landDark: '#A8733A',
      fill: '#8A5A00',
      edge: '#5E3D00',
      soft: '#FFF3D1',
      onSky: '#3D2A00',
    },
    units: [
      {
        id: 'prophet-1',
        title: 'Makkah',
        mastery: 'You can retell how it began, and how he answered being turned away.',
        lessonIds: ['prophet-cave', 'prophet-khadija', 'prophet-safa', 'prophet-mountains'],
        planned: [],
        chest: { sparks: 50, adds: 'Lamps in every window' },
      },
      {
        id: 'prophet-2',
        title: 'The migration',
        mastery: 'You can name who helped on the journey, and what each of them did.',
        lessonIds: ['prophet-asma', 'prophet-two', 'prophet-suraqa'],
        planned: [],
        chest: { sparks: 40, adds: 'Date palms along the road' },
      },
      {
        id: 'prophet-3',
        title: 'Madinah',
        mastery: 'You can explain what people built and shared in their new city.',
        lessonIds: ['prophet-mosque', 'prophet-half', 'prophet-farewell'],
        planned: [],
        chest: { sparks: 40, adds: 'A well in the square' },
      },
      {
        id: 'prophet-4',
        title: 'His character',
        mastery: 'You can describe how he acted at home, when hurt, and when choosing.',
        lessonIds: ['prophet-home', 'prophet-cloak', 'prophet-easier'],
        planned: [],
        chest: { sparks: 50, adds: 'Doves on the rooftops' },
      },
    ],
  },
  {
    id: 'quran',
    order: 5,
    title: 'The Quran',
    place: 'The library',
    intro: 'What it is, how it is arranged and how to approach it.',
    host: 'nahla',
    colors: {
      sky: '#1670B0',
      skyLow: '#8CC8EE',
      land: '#2F6E96',
      landDark: '#174A69',
      fill: '#1670B0',
      edge: '#0E4F7E',
      soft: '#DDF0FC',
      onSky: '#FFFFFF',
    },
    units: [
      {
        id: 'quran-1',
        title: 'What it is',
        mastery: 'You can explain how the Quran came in stages and was gathered.',
        lessonIds: ['quran-pieces', 'quran-collect'],
        planned: [],
        chest: { sparks: 40, adds: 'An open book on a stand' },
      },
      {
        id: 'quran-2',
        title: 'How it is arranged',
        mastery: 'You can look up any verse, and explain why the book is not in date order.',
        lessonIds: ['quran-parts', 'quran-order'],
        planned: [],
        chest: { sparks: 40, adds: 'A ladder for the high shelves' },
      },
      {
        id: 'quran-3',
        title: 'Short chapters',
        mastery: 'You can explain the meaning of five short passages.',
        lessonIds: ['quran-fatihah', 'quran-asr', 'quran-ikhlas', 'quran-duha', 'quran-sharh'],
        planned: [],
        chest: { sparks: 60, adds: 'A brass lamp above the desks' },
      },
      {
        id: 'quran-4',
        title: 'Good manners with it',
        mastery: 'You can explain how to read slowly, and what effort is worth.',
        lessonIds: ['quran-slow', 'quran-to-you', 'quran-stumble'],
        planned: [],
        chest: { sparks: 40, adds: 'A rug and cushions to read on' },
      },
    ],
  },
  {
    id: 'everyday',
    order: 6,
    title: 'Everyday life',
    place: 'The market',
    intro: 'Food, money, family and finding your people.',
    host: 'mishmish',
    colors: {
      sky: '#F27A8A',
      skyLow: '#FFD9CF',
      land: '#B8566A',
      landDark: '#7E3347',
      fill: '#A63A55',
      edge: '#74253A',
      soft: '#FDE7EB',
      onSky: '#3F0E1B',
    },
    units: [
      {
        id: 'everyday-1',
        title: 'Food',
        mastery: 'You can explain what makes someone good company at a table.',
        lessonIds: ['everyday-table', 'everyday-fault'],
        planned: [],
        chest: { sparks: 40, adds: 'Baskets of warm bread' },
      },
      {
        id: 'everyday-2',
        title: 'Money',
        mastery: 'You can explain what honesty and ease look like when money is involved.',
        lessonIds: ['everyday-honest', 'everyday-easy'],
        planned: [],
        chest: { sparks: 40, adds: 'A pair of honest scales' },
      },
      {
        id: 'everyday-3',
        title: 'Family',
        mastery: 'You can explain who is in your care, and why small spending can count.',
        lessonIds: ['everyday-shepherd', 'everyday-bite'],
        planned: [],
        chest: { sparks: 40, adds: 'Flags strung across the street' },
      },
      {
        id: 'everyday-4',
        title: 'The mosque',
        mastery: 'You can explain what to do when you walk in, and what each visit is worth.',
        lessonIds: ['everyday-mosque', 'everyday-trip'],
        planned: [],
        chest: { sparks: 40, adds: 'A minaret behind the stalls' },
      },
      {
        id: 'everyday-5',
        title: 'Community',
        mastery: 'You can explain what people owe each other, strangers included.',
        lessonIds: ['everyday-greet', 'everyday-rights', 'everyday-body'],
        planned: [],
        chest: { sparks: 50, adds: 'A long table with tea for everyone' },
      },
    ],
  },
];

export const chapterOf = (lessonId: string) =>
  CHAPTERS.find((c) => c.units.some((u) => u.lessonIds.includes(lessonId)));
export const unitOf = (lessonId: string) =>
  CHAPTERS.flatMap((c) => c.units).find((u) => u.lessonIds.includes(lessonId));
export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);
