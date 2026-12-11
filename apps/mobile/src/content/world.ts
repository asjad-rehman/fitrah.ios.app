/** The map: chapters are places, units are stretches of path. See docs/GAME_PLAN.md. */
export type HostName = 'fanoos' | 'jamal' | 'mishmish' | 'nahla';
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
  chest?: { sparks: number; outfitId: string };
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
        chest: { sparks: 20, outfitId: 'fanoos-coral' },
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
        chest: { sparks: 40, outfitId: 'jamal-night' },
      },
      {
        id: 'belief-2',
        title: 'Knowledge, will and choice',
        mastery: "You can explain how God's knowledge and will relate to what happens.",
        lessonIds: ['tahawi-knows', 'tahawi-will', 'tahawi-guides'],
        planned: [],
        chest: { sparks: 40, outfitId: 'mishmish-gold' },
      },
      {
        id: 'belief-3',
        title: 'The Messenger and the message',
        mastery: "You can explain the Prophet's place, and why the Quran is called God's speech.",
        lessonIds: ['tahawi-prophet', 'tahawi-quran', 'tahawi-unlike'],
        planned: [],
        chest: { sparks: 40, outfitId: 'nahla-water' },
      },
      {
        id: 'belief-4',
        title: 'What we are told of the unseen',
        mastery:
          'You can explain what the creed affirms about the next life, and what it leaves unsaid.',
        lessonIds: ['tahawi-seeing', 'tahawi-ascent', 'tahawi-basin', 'tahawi-pen'],
        planned: [],
        chest: { sparks: 50, outfitId: 'jamal-sea' },
      },
      {
        id: 'belief-5',
        title: 'Faith, people and balance',
        mastery: 'You can explain what faith is, and why the middle matters.',
        lessonIds: ['tahawi-faith', 'tahawi-hope', 'tahawi-companions', 'tahawi-balance'],
        planned: [],
        chest: { sparks: 60, outfitId: 'nahla-coral' },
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
        chest: { sparks: 40, outfitId: 'jamal-dawn' },
      },
      {
        id: 'obligations-2',
        title: 'Giving, fasting, travelling',
        mastery: 'You can explain what zakah, fasting and Hajj ask of someone.',
        lessonIds: ['duty-zakah', 'duty-fasting', 'duty-hajj'],
        planned: [],
        chest: { sparks: 40, outfitId: 'fanoos-sea' },
      },
      {
        id: 'obligations-3',
        title: 'How to do them',
        mastery: '',
        lessonIds: [],
        planned: ['Wudu in detail', 'Prayer in detail', 'When you are ill or travelling'],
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
        chest: { sparks: 40, outfitId: 'mishmish-rose' },
      },
      {
        id: 'morals-2',
        title: 'The people around you',
        mastery: 'You can explain what parents, neighbours and children are owed.',
        lessonIds: ['morals-parents', 'morals-neighbour', 'morals-mercy', 'morals-brother'],
        planned: [],
        chest: { sparks: 40, outfitId: 'fanoos-night' },
      },
      {
        id: 'morals-3',
        title: 'Harder moments',
        mastery: '',
        lessonIds: [],
        planned: ['Forgiving', 'Patience', 'Envy', 'Speaking about others'],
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
    units: ['Makkah', 'The migration', 'Madinah', 'His character'].map((title, i) => ({
      id: `prophet-${i + 1}`,
      title,
      mastery: '',
      lessonIds: [],
      planned: [title],
    })),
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
    units: ['What it is', 'How it is arranged', 'Short chapters', 'Good manners with it'].map(
      (title, i) => ({
        id: `quran-${i + 1}`,
        title,
        mastery: '',
        lessonIds: [],
        planned: [title],
      }),
    ),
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
    units: ['Food', 'Money', 'Family', 'The mosque', 'Community'].map((title, i) => ({
      id: `everyday-${i + 1}`,
      title,
      mastery: '',
      lessonIds: [],
      planned: [title],
    })),
  },
];

export const chapterOf = (lessonId: string) =>
  CHAPTERS.find((c) => c.units.some((u) => u.lessonIds.includes(lessonId)));
export const unitOf = (lessonId: string) =>
  CHAPTERS.flatMap((c) => c.units).find((u) => u.lessonIds.includes(lessonId));
export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);
