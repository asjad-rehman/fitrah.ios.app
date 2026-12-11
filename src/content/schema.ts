import { z } from 'zod';

export const ContentStatusSchema = z.enum([
  'draft',
  'source_checked',
  'scholarly_review',
  'approved',
  'published',
  'withdrawn',
  'superseded',
]);

export type ContentStatus = z.infer<typeof ContentStatusSchema>;

export const SourceTypeSchema = z.enum(['quran', 'hadith', 'scholarly', 'editorial_placeholder']);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const SourceRecordSchema = z.object({
  id: z.string().min(1),
  type: SourceTypeSchema,
  work: z.string().min(1),
  locator: z.string().min(1),
  translationAttribution: z.string().min(1).optional(),
  license: z.string().min(1),
  url: z.string().url().optional(),
  verificationStatus: z.enum(['verified', 'pending_verification']),
  verifiedBy: z.string().min(1).optional(),
  verifiedAt: z.string().datetime().optional(),
});

export type SourceRecord = z.infer<typeof SourceRecordSchema>;

export const ReviewMetadataSchema = z.object({
  decision: z.enum(['pending', 'approved', 'changes_requested', 'withdrawn']),
  reviewerName: z.string().min(1).optional(),
  reviewerRole: z.string().min(1).optional(),
  reviewedAt: z.string().datetime().optional(),
  approvedVersion: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

export type ReviewMetadata = z.infer<typeof ReviewMetadataSchema>;

export const ArabicExcerptSchema = z.object({
  label: z.string().min(1),
  arabic: z.string().min(1),
  transliteration: z.string().min(1).optional(),
  translation: z.string().min(1),
});

export const LessonStepItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  body: z.array(z.string().min(1)).min(1),
  excerpt: ArabicExcerptSchema.optional(),
  schoolNote: z.string().min(1).optional(),
});

export type LessonStepItem = z.infer<typeof LessonStepItemSchema>;

export const ExerciseOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  hint: z.string().min(1).optional(),
  feedback: z.string().min(1),
});

export const ExerciseSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  type: z.literal('single_choice'),
  prompt: z.string().min(1),
  options: z.array(ExerciseOptionSchema).min(2),
  correctOptionId: z.string().min(1),
  takeaway: z.string().min(1),
  sourceIds: z.array(z.string().min(1)).min(1),
});

export type Exercise = z.infer<typeof ExerciseSchema>;

export const StageSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  summary: z.string().min(1),
  moduleTitles: z.array(z.string().min(1)).min(1),
});

export type Stage = z.infer<typeof StageSchema>;

export const LessonSchema = z.object({
  id: z.string().min(1),
  stageId: z.string().min(1),
  slug: z.string().min(1),
  version: z.number().int().positive(),
  status: ContentStatusSchema,
  title: z.string().min(1),
  objective: z.string().min(1),
  audience: z.array(z.enum(['explorer', 'new_muslim', 'returning'])).min(1),
  locale: z.string().min(2),
  author: z.string().min(1),
  durationMinutes: z.number().int().positive().max(15),
  schoolScope: z.string().min(1),
  steps: z.array(LessonStepItemSchema).min(1),
  exerciseIds: z.array(z.string().min(1)).min(1),
  sourceIds: z.array(z.string().min(1)).min(1),
  review: ReviewMetadataSchema,
});

export type Lesson = z.infer<typeof LessonSchema>;

export const GuideStepItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  arabic: z.string().min(1).optional(),
  transliteration: z.string().min(1).optional(),
  translation: z.string().min(1).optional(),
  schoolScope: z.string().min(1).optional(),
});

export type GuideStepItem = z.infer<typeof GuideStepItemSchema>;

export const GuideSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  category: z.enum(['wudu', 'salah', 'ramadan']),
  version: z.number().int().positive(),
  status: ContentStatusSchema,
  title: z.string().min(1),
  objective: z.string().min(1),
  directAccess: z.literal(true),
  schoolScope: z.string().min(1),
  steps: z.array(GuideStepItemSchema).min(1),
  sourceIds: z.array(z.string().min(1)).min(1),
  review: ReviewMetadataSchema,
});

export type Guide = z.infer<typeof GuideSchema>;

export const ContentCatalogSchema = z.object({
  stages: z.array(StageSchema).min(1),
  sources: z.array(SourceRecordSchema),
  lessons: z.array(LessonSchema),
  exercises: z.array(ExerciseSchema),
  guides: z.array(GuideSchema),
});

export type ContentCatalog = z.infer<typeof ContentCatalogSchema>;
