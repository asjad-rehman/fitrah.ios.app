import {
  assertValidContentBundle,
  filterPublishedLessons,
  filterPublishedPracticeGuides,
  type ContentBundle,
  type Lesson,
  type Stage,
} from './schema';

/**
 * Draft curriculum blueprint (docs/CURRICULUM.md). NOT approved religious teaching.
 * Module titles are structure only; no religious instruction is included.
 */
export const stages: Stage[] = [
  { id: 'stage-believe', slug: 'believe', order: 1, title: 'Believe', summary: 'Foundations of faith, introduced gently.', modules: ['Who is Allah', 'Purpose of life', 'Tawheed', 'Prophets and revelation', 'Six articles of faith', 'Shahadah'] },
  { id: 'stage-understand', slug: 'understand', order: 2, title: 'Understand', summary: 'The Quran, the Prophet, and the shape of a Muslim life.', modules: ['The Quran', 'Prophet Muhammad', 'Sunnah', 'Five pillars', 'Mercy and repentance', 'Life as a Muslim'] },
  { id: 'stage-prepare', slug: 'prepare', order: 3, title: 'Prepare', summary: 'Cleanliness and readiness for prayer.', modules: ['Cleanliness', 'Wudu concepts', 'Guided wudu', 'Ghusl', 'Prayer clothing', 'Qiblah and prayer times'] },
  { id: 'stage-pray', slug: 'pray', order: 4, title: 'Pray', summary: 'Learning and rehearsing the daily prayers.', modules: ['Five daily prayers', 'Movements', 'Al-Fatihah', 'Pronunciation', 'Guided two-rakah practice', 'Independent prayer rehearsal'] },
  { id: 'stage-practice', slug: 'practice', order: 5, title: 'Practice', summary: 'Ramadan, charity, and everyday practice.', modules: ['First Ramadan', 'Fasting', 'Suhoor and iftar', 'Zakat and charity', 'Halal and haram', 'Daily duas'] },
  { id: 'stage-live', slug: 'live', order: 6, title: 'Live', summary: 'Character, community, and lasting habits.', modules: ['Character', 'Relationships', 'Finding a mosque', 'Community', 'Sustainable habits', 'Continuing education'] },
];

export const PREVIEW_LESSON_ID = 'lesson-welcome-guided-learning';

const fixtureLesson: Lesson = {
  id: PREVIEW_LESSON_ID,
  stageId: 'stage-believe',
  slug: 'welcome-to-sabilo',
  version: 1,
  status: 'draft',
  title: 'Welcome to Sabilo: How Guided Learning Works',
  objective: 'Understand how Sabilo lessons are paced, how review status is shown, and how Arabic text appears.',
  audience: 'Anyone curious, new Muslims, and returning learners',
  locale: 'en',
  estimatedMinutes: 4,
  isDevelopmentFixture: true,
  reviewMetadata: null,
  sourceIds: ['src-greeting-example'],
  exerciseIds: ['ex-welcome-review-status'],
  steps: [
    {
      id: 'step-pace',
      title: 'Small steps, at your own pace',
      paragraphs: [
        'Sabilo breaks learning into short lessons of a few minutes each. Every lesson has one clear objective, a few readable steps, and a short check of understanding at the end.',
        'There is no account to create and nothing to declare. You can explore out of curiosity, start fresh, or return to things you once knew. Your progress stays on this device.',
        'Pause whenever you like. If you close the app, Sabilo returns you to the exact step where you stopped.',
      ],
    },
    {
      id: 'step-review',
      title: 'How content is checked',
      paragraphs: [
        'Religious teaching deserves care. Before a lesson is presented as guidance, a qualified human reviewer with relevant Islamic knowledge must check its claims, sources, translations, and exercises.',
        'Until that review is recorded, Sabilo labels the lesson "Pending scholarly review" and does not show its religious instructions. You will see that label across most of the journey today. It is honest, not decorative.',
        'When a lesson cites a source, a citation card shows the work, the locator, the translation attribution, and the review status, so you always know where words come from.',
      ],
    },
    {
      id: 'step-arabic',
      title: 'Reading Arabic in Sabilo',
      paragraphs: [
        'Arabic is written right to left. Sabilo shows Arabic text in its own direction, followed by a transliteration (Arabic sounds in Latin letters) and an English meaning.',
        'Here is an everyday greeting, used only to show the layout. It is a linguistic example, not a scripture citation.',
      ],
      arabic: {
        label: 'Everyday greeting — linguistic example',
        text: 'السَّلَامُ عَلَيْكُمْ',
        transliteration: 'As-salamu alaykum',
        translation: 'Peace be upon you',
        sourceId: 'src-greeting-example',
      },
    },
  ],
};

/** Every remaining module is a draft placeholder with no instructional content. */
const draftLessons: Lesson[] = stages.flatMap((stage) =>
  stage.modules.map((title, i) => ({
    id: 'lesson-' + stage.slug + '-' + (i + 1),
    stageId: stage.id,
    slug: stage.slug + '-' + (i + 1),
    version: 1,
    status: 'draft' as const,
    title,
    objective: 'Objective to be finalised during scholarly review.',
    audience: 'Learners at stage ' + stage.order,
    locale: 'en',
    estimatedMinutes: 4,
    steps: [],
    exerciseIds: [],
    sourceIds: [],
    reviewMetadata: null,
    isDevelopmentFixture: false,
  })),
);

export const contentBundle: ContentBundle = assertValidContentBundle({
  stages,
  lessons: [fixtureLesson, ...draftLessons],
  exercises: [
    {
      id: 'ex-welcome-review-status',
      lessonId: PREVIEW_LESSON_ID,
      type: 'single_choice',
      prompt: 'A lesson in Sabilo is labelled "Pending scholarly review". What does that tell you?',
      correctOptionId: 'opt-not-yet-reviewed',
      options: [
        {
          id: 'opt-not-yet-reviewed',
          label: 'A qualified reviewer has not yet checked it, so its religious content is not shown as guidance.',
          feedback: 'Exactly. The label means the review has not happened yet, so Sabilo keeps that content back rather than guessing.',
        },
        {
          id: 'opt-decorative',
          label: 'The lesson is approved; the label is just a style choice.',
          feedback: 'Not quite. The label reflects a real status. Approved lessons carry a recorded reviewer, role, and date. Have another look at step two, then try again.',
        },
        {
          id: 'opt-account',
          label: 'You need to create an account to unlock it.',
          feedback: 'Not quite. Sabilo never asks for an account to learn. The label is about review, not access. Try another answer.',
        },
      ],
    },
  ],
  sources: [
    {
      id: 'src-greeting-example',
      type: 'linguistic_example',
      work: 'Everyday Arabic greeting',
      locator: 'Common spoken usage — linguistic example, not a scripture citation',
      translationAttribution: 'Sabilo working translation (draft)',
      license: 'Original Sabilo text',
      verificationStatus: 'pending_review',
    },
  ],
  practiceGuides: [
    {
      id: 'guide-wudu', slug: 'wudu', kind: 'wudu', title: 'Wudu', version: 1, status: 'draft',
      summary: 'The washing before prayer, step by step.',
      steps: [], reviewMetadata: null, isDevelopmentFixture: false,
      plannedSections: ['Intention and readiness', 'Order of washing', 'What to do if unsure', 'Common questions'],
    },
    {
      id: 'guide-salah', slug: 'salah', kind: 'salah', title: 'Salah', version: 1, status: 'draft',
      summary: 'A guided rehearsal of prayer movements and words.',
      steps: [], reviewMetadata: null, isDevelopmentFixture: false,
      plannedSections: ['Before you begin', 'Movements and positions', 'Words of the prayer', 'Two-rakah rehearsal', 'School-specific differences'],
    },
    {
      id: 'guide-ramadan', slug: 'ramadan', kind: 'ramadan', title: 'First Ramadan', version: 1, status: 'draft',
      summary: 'Fasting, suhoor and iftar, and pacing yourself kindly.',
      steps: [], reviewMetadata: null, isDevelopmentFixture: false,
      plannedSections: ['What Ramadan is', 'The fast, day by day', 'Suhoor and iftar', 'Exemptions and health', 'Community and the last nights'],
    },
  ],
});

export const allLessons = contentBundle.lessons;
export const publishedLessons = filterPublishedLessons(contentBundle.lessons);
export const publishedPracticeGuides = filterPublishedPracticeGuides(contentBundle.practiceGuides);
/** Development preview lane — explicitly labelled in the UI, never treated as published. */
export const previewLessons = contentBundle.lessons.filter((l) => l.isDevelopmentFixture);

export function getLessonBySlug(slug: string) { return allLessons.find((l) => l.slug === slug); }
export function getExercise(id: string) { return contentBundle.exercises.find((e) => e.id === id); }
export function getSource(id: string) { return contentBundle.sources.find((s) => s.id === id); }
export function getPracticeGuide(slug: string) { return contentBundle.practiceGuides.find((g) => g.slug === slug); }
export function lessonsForStage(stageId: string) { return draftLessons.filter((l) => l.stageId === stageId); }
export const TOTAL_CURRICULUM_LESSONS = draftLessons.length;
