import { z } from 'zod';

/** Lifecycle states. Only "published" + approved review metadata may be shown as guidance. */
export const contentStatusSchema = z.enum(['draft', 'approved', 'published', 'withdrawn']);
export type ContentStatus = z.infer<typeof contentStatusSchema>;

export const reviewMetadataSchema = z.object({
  reviewerName: z.string().trim().min(1),
  reviewerRole: z.string().trim().min(1),
  reviewedAt: z.string().trim().min(1),
  decision: z.enum(['approved', 'changes_requested', 'rejected']),
  reviewedVersion: z.number().int().positive(),
});
export type ReviewMetadata = z.infer<typeof reviewMetadataSchema>;

export const sourceSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['quran', 'hadith', 'scholarly', 'linguistic_example']),
  work: z.string().min(1),
  locator: z.string().min(1),
  translationAttribution: z.string().min(1),
  license: z.string().min(1),
  url: z.string().url().optional(),
  verificationStatus: z.enum(['unverified', 'pending_review', 'verified']),
});
export type Source = z.infer<typeof sourceSchema>;

export const arabicPassageSchema = z.object({
  text: z.string().min(1),
  transliteration: z.string().min(1),
  translation: z.string().min(1),
  sourceId: z.string().min(1),
  label: z.string().min(1),
});
export type ArabicPassage = z.infer<typeof arabicPassageSchema>;

export const lessonStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  arabic: arabicPassageSchema.optional(),
});
export type LessonStepContent = z.infer<typeof lessonStepSchema>;

export const exerciseOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  feedback: z.string().min(1),
});

export const exerciseSchema = z
  .object({
    id: z.string().min(1),
    lessonId: z.string().min(1),
    type: z.literal('single_choice'),
    prompt: z.string().min(1),
    options: z.array(exerciseOptionSchema).min(2),
    correctOptionId: z.string().min(1),
  })
  .refine((e) => e.options.some((o) => o.id === e.correctOptionId), {
    message: 'correctOptionId must match one of the options',
    path: ['correctOptionId'],
  });
export type Exercise = z.infer<typeof exerciseSchema>;

export const stageSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  modules: z.array(z.string().min(1)),
});
export type Stage = z.infer<typeof stageSchema>;

export const lessonSchema = z.object({
  id: z.string().min(1),
  stageId: z.string().min(1),
  slug: z.string().min(1),
  version: z.number().int().positive(),
  status: contentStatusSchema,
  title: z.string().min(1),
  objective: z.string().min(1),
  audience: z.string().min(1),
  locale: z.string().min(2),
  estimatedMinutes: z.number().positive(),
  steps: z.array(lessonStepSchema),
  exerciseIds: z.array(z.string()),
  sourceIds: z.array(z.string()),
  reviewMetadata: reviewMetadataSchema.nullable(),
  isDevelopmentFixture: z.boolean(),
});
export type Lesson = z.infer<typeof lessonSchema>;

export const guideStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  instruction: z.string().min(1),
  sourceIds: z.array(z.string()),
});
export type GuideStepContent = z.infer<typeof guideStepSchema>;

export const practiceGuideSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  kind: z.enum(['wudu', 'salah', 'ramadan']),
  title: z.string().min(1),
  summary: z.string().min(1),
  version: z.number().int().positive(),
  status: contentStatusSchema,
  steps: z.array(guideStepSchema),
  plannedSections: z.array(z.string().min(1)),
  reviewMetadata: reviewMetadataSchema.nullable(),
  isDevelopmentFixture: z.boolean(),
});
export type PracticeGuide = z.infer<typeof practiceGuideSchema>;

export const contentBundleSchema = z.object({
  stages: z.array(stageSchema),
  lessons: z.array(lessonSchema),
  exercises: z.array(exerciseSchema),
  sources: z.array(sourceSchema),
  practiceGuides: z.array(practiceGuideSchema),
});
export type ContentBundle = z.infer<typeof contentBundleSchema>;

type Reviewable = {
  status: ContentStatus;
  version: number;
  reviewMetadata: ReviewMetadata | null;
  isDevelopmentFixture: boolean;
};

/** Strict publication gate shared by lessons and practice guides. */
export function isPubliclyPublished(item: Reviewable): boolean {
  if (item.isDevelopmentFixture) return false;
  if (item.status !== 'published') return false;
  const parsed = reviewMetadataSchema.safeParse(item.reviewMetadata);
  if (!parsed.success) return false;
  return parsed.data.decision === 'approved' && parsed.data.reviewedVersion === item.version;
}

export function filterPublishedLessons<T extends Reviewable>(lessons: readonly T[]): T[] {
  return lessons.filter(isPubliclyPublished);
}

export function filterPublishedPracticeGuides<T extends Reviewable>(guides: readonly T[]): T[] {
  return guides.filter(isPubliclyPublished);
}

export type ContentValidationError = { path: string; message: string };
export type ContentValidationResult =
  | { ok: true; bundle: ContentBundle }
  | { ok: false; errors: ContentValidationError[] };

export class ContentValidationException extends Error {
  readonly errors: ContentValidationError[];
  constructor(errors: ContentValidationError[]) {
    super('Invalid content bundle: ' + errors.map((e) => e.path + ' ' + e.message).join('; '));
    this.errors = errors;
  }
}

/** Validates shape with Zod, then checks cross-references. Never throws. */
export function validateContentBundle(bundle: unknown): ContentValidationResult {
  const parsed = contentBundleSchema.safeParse(bundle);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  }
  const b = parsed.data;
  const errors: ContentValidationError[] = [];
  const stageIds = new Set(b.stages.map((s) => s.id));
  const sourceIds = new Set(b.sources.map((s) => s.id));
  const exerciseIds = new Set(b.exercises.map((e) => e.id));
  const lessonIds = new Set<string>();
  const slugs = new Set<string>();
  b.lessons.forEach((l, i) => {
    if (lessonIds.has(l.id)) errors.push({ path: 'lessons.' + i + '.id', message: 'duplicate id ' + l.id });
    if (slugs.has(l.slug)) errors.push({ path: 'lessons.' + i + '.slug', message: 'duplicate slug ' + l.slug });
    lessonIds.add(l.id);
    slugs.add(l.slug);
    if (!stageIds.has(l.stageId)) errors.push({ path: 'lessons.' + i + '.stageId', message: 'unknown stage ' + l.stageId });
    l.sourceIds.forEach((s) => { if (!sourceIds.has(s)) errors.push({ path: 'lessons.' + i + '.sourceIds', message: 'unknown source ' + s }); });
    l.exerciseIds.forEach((x) => { if (!exerciseIds.has(x)) errors.push({ path: 'lessons.' + i + '.exerciseIds', message: 'unknown exercise ' + x }); });
    l.steps.forEach((st, j) => {
      if (st.arabic && !sourceIds.has(st.arabic.sourceId)) errors.push({ path: 'lessons.' + i + '.steps.' + j + '.arabic.sourceId', message: 'unknown source ' + st.arabic.sourceId });
    });
  });
  b.exercises.forEach((e, i) => {
    if (!lessonIds.has(e.lessonId)) errors.push({ path: 'exercises.' + i + '.lessonId', message: 'unknown lesson ' + e.lessonId });
  });
  return errors.length ? { ok: false, errors } : { ok: true, bundle: b };
}

export function assertValidContentBundle(bundle: unknown): ContentBundle {
  const r = validateContentBundle(bundle);
  if (!r.ok) throw new ContentValidationException(r.errors);
  return r.bundle;
}
