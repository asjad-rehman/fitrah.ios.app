/**
 * Platform-neutral Sabilo content contract types and runtime validators.
 * Mirrors the repository reference contract (src/content/schema.ts) without DOM or Node APIs
 * so it runs identically on React Native (Hermes) and Node test runners.
 *
 * When Antigravity's audited shared contract package merges, src/content/adapter.ts
 * can swap to consume it directly without rewriting screens.
 */

export const CONTENT_STATUSES = [
  'draft',
  'source_checked',
  'scholarly_review',
  'approved',
  'published',
  'withdrawn',
  'superseded',
] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const SOURCE_TYPES = ['quran', 'hadith', 'scholarly', 'editorial_placeholder'] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const VERIFICATION_STATUSES = ['verified', 'pending_verification'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const REVIEW_DECISIONS = ['pending', 'approved', 'changes_requested', 'withdrawn'] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const AUDIENCE_TYPES = ['explorer', 'new_muslim', 'returning'] as const;
export type AudienceType = (typeof AUDIENCE_TYPES)[number];

export const GUIDE_CATEGORIES = ['wudu', 'salah', 'ramadan'] as const;
export type GuideCategory = (typeof GUIDE_CATEGORIES)[number];

export interface SourceRecord {
  id: string;
  type: SourceType;
  work: string;
  locator: string;
  translationAttribution?: string;
  license: string;
  url?: string;
  verificationStatus: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface ReviewMetadata {
  decision: ReviewDecision;
  reviewerName?: string;
  reviewerRole?: string;
  reviewedAt?: string;
  approvedVersion?: number;
  notes?: string;
}

export interface ArabicExcerpt {
  label: string;
  arabic: string;
  transliteration?: string;
  translation: string;
}

export interface LessonStepItem {
  id: string;
  title: string;
  body: string[];
  excerpt?: ArabicExcerpt;
  schoolNote?: string;
}

export interface ExerciseOption {
  id: string;
  label: string;
  hint?: string;
  feedback: string;
}

export interface Exercise {
  id: string;
  lessonId: string;
  type: 'single_choice';
  prompt: string;
  options: ExerciseOption[];
  correctOptionId: string;
  takeaway: string;
  sourceIds: string[];
}

export interface Stage {
  id: string;
  slug: string;
  order: number;
  title: string;
  summary: string;
  moduleTitles: string[];
}

export interface Lesson {
  id: string;
  stageId: string;
  slug: string;
  version: number;
  status: ContentStatus;
  title: string;
  objective: string;
  audience: AudienceType[];
  locale: string;
  author: string;
  durationMinutes: number;
  schoolScope: string;
  steps: LessonStepItem[];
  exerciseIds: string[];
  sourceIds: string[];
  review: ReviewMetadata;
}

export interface GuideStepItem {
  id: string;
  title: string;
  instruction: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  schoolScope?: string;
}

export interface Guide {
  id: string;
  slug: string;
  category: GuideCategory;
  version: number;
  status: ContentStatus;
  title: string;
  objective: string;
  directAccess: true;
  schoolScope: string;
  steps: GuideStepItem[];
  sourceIds: string[];
  review: ReviewMetadata;
}

export interface ContentCatalog {
  stages: Stage[];
  sources: SourceRecord[];
  lessons: Lesson[];
  exercises: Exercise[];
  guides: Guide[];
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isPositiveInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v > 0;
}

function isIsoDateString(v: unknown): v is string {
  return typeof v === 'string' && !Number.isNaN(Date.parse(v));
}

function isOneOf<T extends readonly string[]>(v: unknown, allowed: T): v is T[number] {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v);
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function validateReview(raw: unknown, ctx: string): ReviewMetadata {
  assert(isObject(raw), `${ctx}.review must be an object`);
  const r = raw as Record<string, unknown>;
  assert(isOneOf(r.decision, REVIEW_DECISIONS), `${ctx}.review.decision is invalid`);
  if (r.reviewerName !== undefined) assert(isNonEmptyString(r.reviewerName), `${ctx}.review.reviewerName must be non-empty`);
  if (r.reviewerRole !== undefined) assert(isNonEmptyString(r.reviewerRole), `${ctx}.review.reviewerRole must be non-empty`);
  if (r.reviewedAt !== undefined) assert(isIsoDateString(r.reviewedAt), `${ctx}.review.reviewedAt must be an ISO timestamp`);
  if (r.approvedVersion !== undefined) assert(isPositiveInt(r.approvedVersion), `${ctx}.review.approvedVersion must be positive int`);
  return r as unknown as ReviewMetadata;
}

function validateStringArray(raw: unknown, ctx: string, minLen: number): string[] {
  assert(Array.isArray(raw) && raw.length >= minLen, `${ctx} must be an array with at least ${minLen} item(s)`);
  for (const item of raw as unknown[]) {
    assert(isNonEmptyString(item), `${ctx} entries must be non-empty strings`);
  }
  return raw as string[];
}

export function validateContentCatalogShape(raw: unknown): ContentCatalog {
  assert(isObject(raw), 'Catalog must be an object');
  const obj = raw as Record<string, unknown>;
  assert(Array.isArray(obj.stages) && obj.stages.length >= 1, 'Catalog must contain at least one stage');
  assert(Array.isArray(obj.sources), 'Catalog.sources must be an array');
  assert(Array.isArray(obj.lessons), 'Catalog.lessons must be an array');
  assert(Array.isArray(obj.exercises), 'Catalog.exercises must be an array');
  assert(Array.isArray(obj.guides), 'Catalog.guides must be an array');

  for (const [i, s] of (obj.stages as unknown[]).entries()) {
    assert(isObject(s), `stages[${i}] must be an object`);
    const st = s as Record<string, unknown>;
    assert(isNonEmptyString(st.id), `stages[${i}].id required`);
    assert(isNonEmptyString(st.slug), `stages[${i}].slug required`);
    assert(isPositiveInt(st.order), `stages[${i}].order must be positive int`);
    assert(isNonEmptyString(st.title), `stages[${i}].title required`);
    assert(isNonEmptyString(st.summary), `stages[${i}].summary required`);
    validateStringArray(st.moduleTitles, `stages[${i}].moduleTitles`, 1);
  }

  for (const [i, src] of (obj.sources as unknown[]).entries()) {
    assert(isObject(src), `sources[${i}] must be an object`);
    const r = src as Record<string, unknown>;
    assert(isNonEmptyString(r.id), `sources[${i}].id required`);
    assert(isOneOf(r.type, SOURCE_TYPES), `sources[${i}].type invalid`);
    assert(isNonEmptyString(r.work), `sources[${i}].work required`);
    assert(isNonEmptyString(r.locator), `sources[${i}].locator required`);
    assert(isNonEmptyString(r.license), `sources[${i}].license required`);
    assert(isOneOf(r.verificationStatus, VERIFICATION_STATUSES), `sources[${i}].verificationStatus invalid`);
    if (r.verifiedAt !== undefined) assert(isIsoDateString(r.verifiedAt), `sources[${i}].verifiedAt invalid`);
  }

  for (const [i, l] of (obj.lessons as unknown[]).entries()) {
    assert(isObject(l), `lessons[${i}] must be an object`);
    const ls = l as Record<string, unknown>;
    assert(isNonEmptyString(ls.id), `lessons[${i}].id required`);
    assert(isNonEmptyString(ls.stageId), `lessons[${i}].stageId required`);
    assert(isNonEmptyString(ls.slug), `lessons[${i}].slug required`);
    assert(isPositiveInt(ls.version), `lessons[${i}].version must be positive int`);
    assert(isOneOf(ls.status, CONTENT_STATUSES), `lessons[${i}].status invalid`);
    assert(isNonEmptyString(ls.title), `lessons[${i}].title required`);
    assert(isNonEmptyString(ls.objective), `lessons[${i}].objective required`);
    assert(Array.isArray(ls.audience) && ls.audience.length >= 1, `lessons[${i}].audience required`);
    for (const a of ls.audience as unknown[]) {
      assert(isOneOf(a, AUDIENCE_TYPES), `lessons[${i}].audience entry invalid`);
    }
    assert(isNonEmptyString(ls.locale) && ls.locale.length >= 2, `lessons[${i}].locale invalid`);
    assert(isNonEmptyString(ls.author), `lessons[${i}].author required`);
    assert(
      isPositiveInt(ls.durationMinutes) && ls.durationMinutes <= 15,
      `lessons[${i}].durationMinutes must be 1..15`,
    );
    assert(isNonEmptyString(ls.schoolScope), `lessons[${i}].schoolScope required`);
    assert(Array.isArray(ls.steps) && ls.steps.length >= 1, `lessons[${i}].steps must have >= 1 step`);
    for (const [j, step] of (ls.steps as unknown[]).entries()) {
      assert(isObject(step), `lessons[${i}].steps[${j}] must be an object`);
      const st = step as Record<string, unknown>;
      assert(isNonEmptyString(st.id), `lessons[${i}].steps[${j}].id required`);
      assert(isNonEmptyString(st.title), `lessons[${i}].steps[${j}].title required`);
      validateStringArray(st.body, `lessons[${i}].steps[${j}].body`, 1);
      if (st.excerpt !== undefined) {
        assert(isObject(st.excerpt), `lessons[${i}].steps[${j}].excerpt must be an object`);
        const ex = st.excerpt as Record<string, unknown>;
        assert(isNonEmptyString(ex.label), `lessons[${i}].steps[${j}].excerpt.label required`);
        assert(isNonEmptyString(ex.arabic), `lessons[${i}].steps[${j}].excerpt.arabic required`);
        assert(isNonEmptyString(ex.translation), `lessons[${i}].steps[${j}].excerpt.translation required`);
      }
    }
    validateStringArray(ls.exerciseIds, `lessons[${i}].exerciseIds`, 1);
    validateStringArray(ls.sourceIds, `lessons[${i}].sourceIds`, 1);
    validateReview(ls.review, `lessons[${i}]`);
  }

  for (const [i, ex] of (obj.exercises as unknown[]).entries()) {
    assert(isObject(ex), `exercises[${i}] must be an object`);
    const e = ex as Record<string, unknown>;
    assert(isNonEmptyString(e.id), `exercises[${i}].id required`);
    assert(isNonEmptyString(e.lessonId), `exercises[${i}].lessonId required`);
    assert(e.type === 'single_choice', `exercises[${i}].type must be single_choice`);
    assert(isNonEmptyString(e.prompt), `exercises[${i}].prompt required`);
    assert(Array.isArray(e.options) && e.options.length >= 2, `exercises[${i}].options must have >= 2 options`);
    for (const [j, opt] of (e.options as unknown[]).entries()) {
      assert(isObject(opt), `exercises[${i}].options[${j}] must be an object`);
      const o = opt as Record<string, unknown>;
      assert(isNonEmptyString(o.id), `exercises[${i}].options[${j}].id required`);
      assert(isNonEmptyString(o.label), `exercises[${i}].options[${j}].label required`);
      assert(isNonEmptyString(o.feedback), `exercises[${i}].options[${j}].feedback required`);
    }
    assert(isNonEmptyString(e.correctOptionId), `exercises[${i}].correctOptionId required`);
    assert(isNonEmptyString(e.takeaway), `exercises[${i}].takeaway required`);
    validateStringArray(e.sourceIds, `exercises[${i}].sourceIds`, 1);
  }

  for (const [i, g] of (obj.guides as unknown[]).entries()) {
    assert(isObject(g), `guides[${i}] must be an object`);
    const gd = g as Record<string, unknown>;
    assert(isNonEmptyString(gd.id), `guides[${i}].id required`);
    assert(isNonEmptyString(gd.slug), `guides[${i}].slug required`);
    assert(isOneOf(gd.category, GUIDE_CATEGORIES), `guides[${i}].category invalid`);
    assert(isPositiveInt(gd.version), `guides[${i}].version must be positive int`);
    assert(isOneOf(gd.status, CONTENT_STATUSES), `guides[${i}].status invalid`);
    assert(isNonEmptyString(gd.title), `guides[${i}].title required`);
    assert(isNonEmptyString(gd.objective), `guides[${i}].objective required`);
    assert(gd.directAccess === true, `guides[${i}].directAccess must be true`);
    assert(isNonEmptyString(gd.schoolScope), `guides[${i}].schoolScope required`);
    assert(Array.isArray(gd.steps) && gd.steps.length >= 1, `guides[${i}].steps must have >= 1 step`);
    for (const [j, step] of (gd.steps as unknown[]).entries()) {
      assert(isObject(step), `guides[${i}].steps[${j}] must be an object`);
      const st = step as Record<string, unknown>;
      assert(isNonEmptyString(st.id), `guides[${i}].steps[${j}].id required`);
      assert(isNonEmptyString(st.title), `guides[${i}].steps[${j}].title required`);
      assert(isNonEmptyString(st.instruction), `guides[${i}].steps[${j}].instruction required`);
    }
    validateStringArray(gd.sourceIds, `guides[${i}].sourceIds`, 1);
    validateReview(gd.review, `guides[${i}]`);
  }

  return obj as unknown as ContentCatalog;
}
