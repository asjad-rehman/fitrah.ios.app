export const CONTRACT_VERSION = '1.1.0' as const;
export const SUPPORTED_CONTRACT_VERSIONS = ['1.0.0', '1.1.0'] as const;
export type SupportedContractVersion = (typeof SUPPORTED_CONTRACT_VERSIONS)[number];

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

export const REVIEW_DECISIONS = ['pending', 'approved', 'changes_requested', 'withdrawn'] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const AUDIENCE_GROUPS = ['explorer', 'new_muslim', 'returning'] as const;
export type AudienceGroup = (typeof AUDIENCE_GROUPS)[number];

export const GUIDE_CATEGORIES = ['wudu', 'salah', 'ramadan'] as const;
export type GuideCategory = (typeof GUIDE_CATEGORIES)[number];

export const STARTING_POINTS = [
  'exploring',
  'new_muslim',
  'returning',
  'ramadan',
  'direct_practice',
] as const;
export type StartingPoint = (typeof STARTING_POINTS)[number];

export interface SourceRecord {
  id: string;
  type: SourceType;
  work: string;
  locator: string;
  translationAttribution?: string;
  license: string;
  url?: string;
  verificationStatus: 'verified' | 'pending_verification';
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface ReviewMetadata {
  decision: ReviewDecision;
  reviewerName?: string;
  reviewerRole?: string;
  reviewedAt?: string;
  approvedVersion?: number;
  /**
   * Lowercase 64-hex SHA-256 integrity seal computed over canonical claim-bearing fields
   * of the reviewed item (steps, Arabic/translations, school scope, exercises, verified sources).
   */
  approvedContentHash?: string;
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
  audience: AudienceGroup[];
  locale: string;
  author: string;
  durationMinutes: number;
  schoolScope: string;
  steps: LessonStepItem[];
  exerciseIds: string[];
  sourceIds: string[];
  review: ReviewMetadata;
  supersededByVersion?: number;
  withdrawnAt?: string;
  withdrawalReason?: string;
  correctionNote?: string;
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
  supersededByVersion?: number;
  withdrawnAt?: string;
  withdrawalReason?: string;
  correctionNote?: string;
}

export interface ContentCatalog {
  stages: Stage[];
  sources: SourceRecord[];
  lessons: Lesson[];
  exercises: Exercise[];
  guides: Guide[];
}

export interface WithdrawnContentNotice {
  contentType: 'lesson' | 'guide';
  id: string;
  slug: string;
  version: number;
  status: 'withdrawn' | 'superseded';
  supersededByVersion?: number;
  withdrawnAt?: string;
  reason?: string;
  correctionNote?: string;
}

export interface PublishedCatalogResponse {
  contractVersion: SupportedContractVersion;
  generatedAt: string;
  publicationGateStatus: 'active_empty' | 'published_available';
  stages: Stage[];
  lessons: Lesson[];
  guides: Guide[];
  exercises: Exercise[];
  sources: SourceRecord[];
  withdrawnNotices?: WithdrawnContentNotice[];
}

export interface GuestPreferences {
  schemaVersion: 1;
  startingPoint: StartingPoint | null;
  onboardingCompleted: boolean;
  draftSandboxEnabled: boolean;
  updatedAt: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  lessonVersion: number;
  status: 'in_progress' | 'completed';
  currentStepIndex: number;
  selectedOptionId?: string;
  updatedAt: string;
  completedAt?: string;
  reviewDueAt?: string;
}

export interface GuestProgressStore {
  schemaVersion: 1;
  anonymousId: string;
  records: LessonProgressRecord[];
  rehearsedGuideSteps: Record<string, string[]>;
}

export interface AskRequest {
  question: string;
  lessonId?: string;
}

export interface AskCitation {
  sourceId: string;
  locator: string;
  title: string;
  url?: string;
}

export interface AskSuccessResponse {
  answer: string;
  citations: AskCitation[];
  uncertainty: string | null;
}

export const API_ERROR_CODES = [
  'invalid_request',
  'unauthorized',
  'payload_too_large',
  'unsupported_media_type',
  'method_not_allowed',
  'rate_limited',
  'unavailable',
  'upstream_failure',
] as const;

export const PROGRESS_SYNC_SCHEMA_VERSION = 1 as const;
export const MAX_PROGRESS_SYNC_RECORDS = 100 as const;
export const MAX_PROGRESS_SYNC_BODY_BYTES = 32 * 1024;
export const ALLOWED_LESSON_ID_RE = /^[a-z0-9][a-z0-9-]{1,127}$/;

export type ProgressSyncResetPolicy = 'none' | 'local_only';

export interface ProgressSyncRequest {
  schemaVersion: typeof PROGRESS_SYNC_SCHEMA_VERSION;
  clientSyncId?: string;
  resetPolicy?: ProgressSyncResetPolicy;
  records: LessonProgressRecord[];
}

export type ReconciledProgressState =
  'active' | 'superseded' | 'withdrawn' | 'unavailable' | 'draft_sandbox';

export interface ReconciledProgressEntry {
  record: LessonProgressRecord;
  state: ReconciledProgressState;
  countsTowardApprovedCompletion: boolean;
  latestLessonId?: string;
  latestVersionAvailable?: number;
  notice?: string;
}

export interface ProgressSyncResponse {
  schemaVersion: typeof PROGRESS_SYNC_SCHEMA_VERSION;
  contractVersion: SupportedContractVersion;
  syncedAt: string;
  atomicBatch: true;
  resetBehavior: 'local_only_no_remote_delete';
  deduplicatedInputCount: number;
  acceptedCount: number;
  records: LessonProgressRecord[];
  reconciliation: ReconciledProgressEntry[];
}

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    requestId?: string;
  };
}
