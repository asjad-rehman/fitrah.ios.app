import { SHA256_HEX_RE } from './integrity';
import { checkHumanApproval } from './publicationGate';
import { validateCatalogRevisions } from './revisions';
import {
  ALLOWED_LESSON_ID_RE,
  API_ERROR_CODES,
  AUDIENCE_GROUPS,
  CONTENT_STATUSES,
  GUIDE_CATEGORIES,
  MAX_PROGRESS_SYNC_RECORDS,
  PROGRESS_SYNC_SCHEMA_VERSION,
  REVIEW_DECISIONS,
  SOURCE_TYPES,
  STARTING_POINTS,
  SUPPORTED_CONTRACT_VERSIONS,
  type ApiErrorResponse,
  type AskCitation,
  type AskRequest,
  type AskSuccessResponse,
  type ContentCatalog,
  type Exercise,
  type GuestPreferences,
  type GuestProgressStore,
  type Guide,
  type Lesson,
  type LessonProgressRecord,
  type ProgressSyncRequest,
  type ProgressSyncResponse,
  type PublishedCatalogResponse,
  type ReviewMetadata,
  type SourceRecord,
  type Stage,
} from './types';

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; issues: ValidationIssue[] };

export class ContractValidationError extends Error {
  readonly issues: ValidationIssue[];

  constructor(message: string, issues: ValidationIssue[]) {
    super(message);
    this.name = 'ContractValidationError';
    this.issues = issues;
  }
}

const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const LOCALE_TAG_RE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
export const SUPPORTED_CATALOG_LOCALES = ['en', 'en-US', 'en-GB', 'ar'] as const;

export interface ValidateContentCatalogOptions {
  /** Reject unknown fields, unsupported locales, orphan exercises, and unsupported schemaVersion (default false). */
  strictSchema?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isIsoDatetime(value: unknown): value is string {
  return (
    typeof value === 'string' && ISO_DATETIME_RE.test(value) && !Number.isNaN(Date.parse(value))
  );
}

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isInEnum<T extends readonly string[]>(value: unknown, list: T): value is T[number] {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

function checkUnknownKeys(
  obj: Record<string, unknown>,
  allowed: readonly string[],
  path: string,
  issues: ValidationIssue[],
): void {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(obj)) {
    if (!allowedSet.has(key)) {
      issues.push({ path: `${path}.${key}`, message: `Unknown field "${key}" is not allowed.` });
    }
  }
}

function validateSourceRecord(
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
  strictSchema: boolean = false,
): SourceRecord | null {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'Source record must be an object.' });
    return null;
  }
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      [
        'id',
        'type',
        'work',
        'locator',
        'translationAttribution',
        'license',
        'url',
        'verificationStatus',
        'verifiedBy',
        'verifiedAt',
      ],
      path,
      issues,
    );
  }
  if (!isNonEmptyString(raw.id)) issues.push({ path: `${path}.id`, message: 'id is required.' });
  if (!isInEnum(raw.type, SOURCE_TYPES)) {
    issues.push({ path: `${path}.type`, message: 'Invalid source type.' });
  }
  if (!isNonEmptyString(raw.work)) {
    issues.push({ path: `${path}.work`, message: 'work is required.' });
  }
  if (!isNonEmptyString(raw.locator)) {
    issues.push({ path: `${path}.locator`, message: 'locator is required.' });
  }
  if (raw.translationAttribution !== undefined && !isNonEmptyString(raw.translationAttribution)) {
    issues.push({
      path: `${path}.translationAttribution`,
      message: 'translationAttribution must be a non-empty string when provided.',
    });
  }
  if (!isNonEmptyString(raw.license)) {
    issues.push({ path: `${path}.license`, message: 'license is required.' });
  }
  if (raw.url !== undefined && !isHttpUrl(raw.url)) {
    issues.push({ path: `${path}.url`, message: 'url must be a valid http(s) URL.' });
  }
  if (raw.verificationStatus !== 'verified' && raw.verificationStatus !== 'pending_verification') {
    issues.push({
      path: `${path}.verificationStatus`,
      message: 'verificationStatus must be "verified" or "pending_verification".',
    });
  }
  if (raw.verifiedBy !== undefined && !isNonEmptyString(raw.verifiedBy)) {
    issues.push({ path: `${path}.verifiedBy`, message: 'verifiedBy must be non-empty.' });
  }
  if (raw.verifiedAt !== undefined && !isIsoDatetime(raw.verifiedAt)) {
    issues.push({ path: `${path}.verifiedAt`, message: 'verifiedAt must be an ISO-8601 date.' });
  }
  if (raw.verificationStatus === 'verified') {
    if (raw.type === 'editorial_placeholder') {
      issues.push({
        path: `${path}.type`,
        message:
          'editorial_placeholder sources are not human-verified and cannot be marked verified.',
      });
    }
    if (!isNonEmptyString(raw.verifiedBy)) {
      issues.push({
        path: `${path}.verifiedBy`,
        message: 'verified sources require verifiedBy human attribution.',
      });
    }
    if (!isIsoDatetime(raw.verifiedAt)) {
      issues.push({
        path: `${path}.verifiedAt`,
        message: 'verified sources require verifiedAt ISO-8601 timestamp.',
      });
    }
    if (
      (raw.type === 'quran' || raw.type === 'hadith') &&
      !isNonEmptyString(raw.translationAttribution)
    ) {
      issues.push({
        path: `${path}.translationAttribution`,
        message: `verified ${raw.type} sources require translationAttribution.`,
      });
    }
  }
  return raw as unknown as SourceRecord;
}

function validateReviewMetadata(
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
  strictSchema: boolean = false,
): ReviewMetadata | null {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'review metadata must be an object.' });
    return null;
  }
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      [
        'decision',
        'reviewerName',
        'reviewerRole',
        'reviewedAt',
        'approvedVersion',
        'approvedContentHash',
        'notes',
      ],
      path,
      issues,
    );
  }
  if (!isInEnum(raw.decision, REVIEW_DECISIONS)) {
    issues.push({ path: `${path}.decision`, message: 'Invalid review decision.' });
  }
  if (raw.reviewerName !== undefined && !isNonEmptyString(raw.reviewerName)) {
    issues.push({ path: `${path}.reviewerName`, message: 'reviewerName must be non-empty.' });
  }
  if (raw.reviewerRole !== undefined && !isNonEmptyString(raw.reviewerRole)) {
    issues.push({ path: `${path}.reviewerRole`, message: 'reviewerRole must be non-empty.' });
  }
  if (raw.reviewedAt !== undefined && !isIsoDatetime(raw.reviewedAt)) {
    issues.push({ path: `${path}.reviewedAt`, message: 'reviewedAt must be an ISO-8601 date.' });
  }
  if (raw.approvedVersion !== undefined && !isPositiveInt(raw.approvedVersion)) {
    issues.push({
      path: `${path}.approvedVersion`,
      message: 'approvedVersion must be a positive integer.',
    });
  }
  if (raw.approvedContentHash !== undefined) {
    if (
      typeof raw.approvedContentHash !== 'string' ||
      !SHA256_HEX_RE.test(raw.approvedContentHash)
    ) {
      issues.push({
        path: `${path}.approvedContentHash`,
        message: 'approvedContentHash must be a 64-character lowercase hex SHA-256 digest.',
      });
    }
  }
  if (raw.notes !== undefined && typeof raw.notes !== 'string') {
    issues.push({ path: `${path}.notes`, message: 'notes must be a string.' });
  }
  return raw as unknown as ReviewMetadata;
}

function validateStage(
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
  strictSchema: boolean = false,
): Stage | null {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'Stage must be an object.' });
    return null;
  }
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      ['id', 'slug', 'order', 'title', 'summary', 'moduleTitles'],
      path,
      issues,
    );
  }
  if (!isNonEmptyString(raw.id)) issues.push({ path: `${path}.id`, message: 'id is required.' });
  if (!isNonEmptyString(raw.slug))
    issues.push({ path: `${path}.slug`, message: 'slug is required.' });
  if (!isPositiveInt(raw.order))
    issues.push({ path: `${path}.order`, message: 'order must be a positive integer.' });
  if (!isNonEmptyString(raw.title))
    issues.push({ path: `${path}.title`, message: 'title is required.' });
  if (!isNonEmptyString(raw.summary))
    issues.push({ path: `${path}.summary`, message: 'summary is required.' });
  if (
    !Array.isArray(raw.moduleTitles) ||
    raw.moduleTitles.length === 0 ||
    !raw.moduleTitles.every(isNonEmptyString)
  ) {
    issues.push({
      path: `${path}.moduleTitles`,
      message: 'moduleTitles must be a non-empty array of strings.',
    });
  }
  return raw as unknown as Stage;
}

function validateExercise(
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
  strictSchema: boolean = false,
): Exercise | null {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'Exercise must be an object.' });
    return null;
  }
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      ['id', 'lessonId', 'type', 'prompt', 'options', 'correctOptionId', 'takeaway', 'sourceIds'],
      path,
      issues,
    );
  }
  if (!isNonEmptyString(raw.id)) issues.push({ path: `${path}.id`, message: 'id is required.' });
  if (!isNonEmptyString(raw.lessonId))
    issues.push({ path: `${path}.lessonId`, message: 'lessonId is required.' });
  if (raw.type !== 'single_choice')
    issues.push({ path: `${path}.type`, message: 'type must be "single_choice".' });
  if (!isNonEmptyString(raw.prompt))
    issues.push({ path: `${path}.prompt`, message: 'prompt is required.' });

  if (!Array.isArray(raw.options) || raw.options.length < 2) {
    issues.push({ path: `${path}.options`, message: 'options must contain at least 2 entries.' });
  } else {
    const optionIds = new Set<string>();
    raw.options.forEach((opt, idx) => {
      const optPath = `${path}.options[${idx}]`;
      if (!isRecord(opt)) {
        issues.push({ path: optPath, message: 'option must be an object.' });
        return;
      }
      if (strictSchema) {
        checkUnknownKeys(opt, ['id', 'label', 'hint', 'feedback'], optPath, issues);
      }
      if (!isNonEmptyString(opt.id)) {
        issues.push({ path: `${optPath}.id`, message: 'id is required.' });
      } else if (optionIds.has(opt.id)) {
        issues.push({ path: `${optPath}.id`, message: `Duplicate option id "${opt.id}".` });
      } else {
        optionIds.add(opt.id);
      }
      if (!isNonEmptyString(opt.label))
        issues.push({ path: `${optPath}.label`, message: 'label is required.' });
      if (opt.hint !== undefined && !isNonEmptyString(opt.hint)) {
        issues.push({ path: `${optPath}.hint`, message: 'hint must be non-empty when set.' });
      }
      if (!isNonEmptyString(opt.feedback))
        issues.push({ path: `${optPath}.feedback`, message: 'feedback is required.' });
    });
    if (isNonEmptyString(raw.correctOptionId) && !optionIds.has(raw.correctOptionId)) {
      issues.push({
        path: `${path}.correctOptionId`,
        message: 'correctOptionId must match one of the options.',
      });
    }
  }

  if (!isNonEmptyString(raw.correctOptionId)) {
    issues.push({ path: `${path}.correctOptionId`, message: 'correctOptionId is required.' });
  }
  if (!isNonEmptyString(raw.takeaway)) {
    issues.push({ path: `${path}.takeaway`, message: 'takeaway is required.' });
  }
  if (
    !Array.isArray(raw.sourceIds) ||
    raw.sourceIds.length === 0 ||
    !raw.sourceIds.every(isNonEmptyString)
  ) {
    issues.push({
      path: `${path}.sourceIds`,
      message: 'sourceIds must be a non-empty array of source IDs.',
    });
  }
  return raw as unknown as Exercise;
}

function validateLesson(
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
  strictSchema: boolean = false,
): Lesson | null {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'Lesson must be an object.' });
    return null;
  }
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      [
        'id',
        'stageId',
        'slug',
        'version',
        'status',
        'title',
        'objective',
        'audience',
        'locale',
        'author',
        'durationMinutes',
        'schoolScope',
        'steps',
        'exerciseIds',
        'sourceIds',
        'review',
        'supersededByVersion',
        'withdrawnAt',
        'withdrawalReason',
        'correctionNote',
      ],
      path,
      issues,
    );
  }
  if (!isNonEmptyString(raw.id)) issues.push({ path: `${path}.id`, message: 'id is required.' });
  if (!isNonEmptyString(raw.stageId))
    issues.push({ path: `${path}.stageId`, message: 'stageId is required.' });
  if (!isNonEmptyString(raw.slug))
    issues.push({ path: `${path}.slug`, message: 'slug is required.' });
  if (!isPositiveInt(raw.version))
    issues.push({ path: `${path}.version`, message: 'version must be a positive integer.' });
  if (!isInEnum(raw.status, CONTENT_STATUSES))
    issues.push({ path: `${path}.status`, message: 'Invalid lesson status.' });
  if (!isNonEmptyString(raw.title))
    issues.push({ path: `${path}.title`, message: 'title is required.' });
  if (!isNonEmptyString(raw.objective))
    issues.push({ path: `${path}.objective`, message: 'objective is required.' });
  if (
    !Array.isArray(raw.audience) ||
    raw.audience.length === 0 ||
    !raw.audience.every((a) => isInEnum(a, AUDIENCE_GROUPS))
  ) {
    issues.push({ path: `${path}.audience`, message: 'Invalid audience list.' });
  }
  if (typeof raw.locale !== 'string' || !LOCALE_TAG_RE.test(raw.locale)) {
    issues.push({
      path: `${path}.locale`,
      message: 'locale must be a valid language tag (e.g. "en").',
    });
  } else if (strictSchema && !isInEnum(raw.locale, SUPPORTED_CATALOG_LOCALES)) {
    issues.push({
      path: `${path}.locale`,
      message: `Unsupported locale "${raw.locale}". Supported locales: ${SUPPORTED_CATALOG_LOCALES.join(', ')}.`,
    });
  }
  if (!isNonEmptyString(raw.author))
    issues.push({ path: `${path}.author`, message: 'author is required.' });
  if (!isPositiveInt(raw.durationMinutes) || raw.durationMinutes > 15) {
    issues.push({
      path: `${path}.durationMinutes`,
      message: 'durationMinutes must be an integer between 1 and 15.',
    });
  }
  if (!isNonEmptyString(raw.schoolScope)) {
    issues.push({ path: `${path}.schoolScope`, message: 'schoolScope is required.' });
  }

  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    issues.push({ path: `${path}.steps`, message: 'steps must be a non-empty array.' });
  } else {
    const stepIds = new Set<string>();
    raw.steps.forEach((step, idx) => {
      const sp = `${path}.steps[${idx}]`;
      if (!isRecord(step)) {
        issues.push({ path: sp, message: 'step must be an object.' });
        return;
      }
      if (strictSchema) {
        checkUnknownKeys(step, ['id', 'title', 'body', 'excerpt', 'schoolNote'], sp, issues);
      }
      if (!isNonEmptyString(step.id)) {
        issues.push({ path: `${sp}.id`, message: 'id is required.' });
      } else if (stepIds.has(step.id)) {
        issues.push({ path: `${sp}.id`, message: `Duplicate step id "${step.id}".` });
      } else {
        stepIds.add(step.id);
      }
      if (!isNonEmptyString(step.title))
        issues.push({ path: `${sp}.title`, message: 'title is required.' });
      if (
        !Array.isArray(step.body) ||
        step.body.length === 0 ||
        !step.body.every(isNonEmptyString)
      ) {
        issues.push({ path: `${sp}.body`, message: 'body must be a non-empty array of strings.' });
      }
      if (step.excerpt !== undefined) {
        if (!isRecord(step.excerpt)) {
          issues.push({ path: `${sp}.excerpt`, message: 'excerpt must be an object.' });
        } else {
          if (strictSchema) {
            checkUnknownKeys(
              step.excerpt,
              ['label', 'arabic', 'transliteration', 'translation'],
              `${sp}.excerpt`,
              issues,
            );
          }
          if (!isNonEmptyString(step.excerpt.label))
            issues.push({ path: `${sp}.excerpt.label`, message: 'label is required.' });
          if (!isNonEmptyString(step.excerpt.arabic))
            issues.push({ path: `${sp}.excerpt.arabic`, message: 'arabic is required.' });
          if (
            step.excerpt.transliteration !== undefined &&
            !isNonEmptyString(step.excerpt.transliteration)
          ) {
            issues.push({
              path: `${sp}.excerpt.transliteration`,
              message: 'transliteration must be non-empty when set.',
            });
          }
          if (!isNonEmptyString(step.excerpt.translation))
            issues.push({ path: `${sp}.excerpt.translation`, message: 'translation is required.' });
        }
      }
      if (step.schoolNote !== undefined && !isNonEmptyString(step.schoolNote)) {
        issues.push({ path: `${sp}.schoolNote`, message: 'schoolNote must be non-empty.' });
      }
    });
  }

  if (
    !Array.isArray(raw.exerciseIds) ||
    raw.exerciseIds.length === 0 ||
    !raw.exerciseIds.every(isNonEmptyString)
  ) {
    issues.push({ path: `${path}.exerciseIds`, message: 'exerciseIds must be non-empty.' });
  }
  if (
    !Array.isArray(raw.sourceIds) ||
    raw.sourceIds.length === 0 ||
    !raw.sourceIds.every(isNonEmptyString)
  ) {
    issues.push({ path: `${path}.sourceIds`, message: 'sourceIds must be non-empty.' });
  }
  validateReviewMetadata(raw.review, `${path}.review`, issues, strictSchema);
  if (raw.supersededByVersion !== undefined && !isPositiveInt(raw.supersededByVersion)) {
    issues.push({
      path: `${path}.supersededByVersion`,
      message: 'supersededByVersion must be a positive integer.',
    });
  }
  if (raw.withdrawnAt !== undefined && !isIsoDatetime(raw.withdrawnAt)) {
    issues.push({ path: `${path}.withdrawnAt`, message: 'withdrawnAt must be an ISO-8601 date.' });
  }
  if (raw.withdrawalReason !== undefined && !isNonEmptyString(raw.withdrawalReason)) {
    issues.push({
      path: `${path}.withdrawalReason`,
      message: 'withdrawalReason must be a non-empty string when set.',
    });
  }
  if (raw.correctionNote !== undefined && !isNonEmptyString(raw.correctionNote)) {
    issues.push({
      path: `${path}.correctionNote`,
      message: 'correctionNote must be a non-empty string when set.',
    });
  }
  return raw as unknown as Lesson;
}

function validateGuide(
  raw: unknown,
  path: string,
  issues: ValidationIssue[],
  strictSchema: boolean = false,
): Guide | null {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'Guide must be an object.' });
    return null;
  }
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      [
        'id',
        'slug',
        'category',
        'version',
        'status',
        'title',
        'objective',
        'directAccess',
        'schoolScope',
        'steps',
        'sourceIds',
        'review',
        'supersededByVersion',
        'withdrawnAt',
        'withdrawalReason',
        'correctionNote',
      ],
      path,
      issues,
    );
  }
  if (!isNonEmptyString(raw.id)) issues.push({ path: `${path}.id`, message: 'id is required.' });
  if (!isNonEmptyString(raw.slug))
    issues.push({ path: `${path}.slug`, message: 'slug is required.' });
  if (!isInEnum(raw.category, GUIDE_CATEGORIES))
    issues.push({ path: `${path}.category`, message: 'Invalid guide category.' });
  if (!isPositiveInt(raw.version))
    issues.push({ path: `${path}.version`, message: 'version must be a positive integer.' });
  if (!isInEnum(raw.status, CONTENT_STATUSES))
    issues.push({ path: `${path}.status`, message: 'Invalid guide status.' });
  if (!isNonEmptyString(raw.title))
    issues.push({ path: `${path}.title`, message: 'title is required.' });
  if (!isNonEmptyString(raw.objective))
    issues.push({ path: `${path}.objective`, message: 'objective is required.' });
  if (raw.directAccess !== true)
    issues.push({ path: `${path}.directAccess`, message: 'directAccess must be true.' });
  if (!isNonEmptyString(raw.schoolScope))
    issues.push({ path: `${path}.schoolScope`, message: 'schoolScope is required.' });

  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    issues.push({ path: `${path}.steps`, message: 'steps must be a non-empty array.' });
  } else {
    const stepIds = new Set<string>();
    raw.steps.forEach((step, idx) => {
      const sp = `${path}.steps[${idx}]`;
      if (!isRecord(step)) {
        issues.push({ path: sp, message: 'step must be an object.' });
        return;
      }
      if (strictSchema) {
        checkUnknownKeys(
          step,
          ['id', 'title', 'instruction', 'arabic', 'transliteration', 'translation', 'schoolScope'],
          sp,
          issues,
        );
      }
      if (!isNonEmptyString(step.id)) {
        issues.push({ path: `${sp}.id`, message: 'id is required.' });
      } else if (stepIds.has(step.id)) {
        issues.push({ path: `${sp}.id`, message: `Duplicate step id "${step.id}".` });
      } else {
        stepIds.add(step.id);
      }
      if (!isNonEmptyString(step.title))
        issues.push({ path: `${sp}.title`, message: 'title is required.' });
      if (!isNonEmptyString(step.instruction))
        issues.push({ path: `${sp}.instruction`, message: 'instruction is required.' });
      if (step.arabic !== undefined && !isNonEmptyString(step.arabic))
        issues.push({ path: `${sp}.arabic`, message: 'arabic must be non-empty when set.' });
      if (step.transliteration !== undefined && !isNonEmptyString(step.transliteration))
        issues.push({
          path: `${sp}.transliteration`,
          message: 'transliteration must be non-empty when set.',
        });
      if (step.translation !== undefined && !isNonEmptyString(step.translation))
        issues.push({
          path: `${sp}.translation`,
          message: 'translation must be non-empty when set.',
        });
      if (step.schoolScope !== undefined && !isNonEmptyString(step.schoolScope))
        issues.push({
          path: `${sp}.schoolScope`,
          message: 'schoolScope must be non-empty when set.',
        });
    });
  }

  if (
    !Array.isArray(raw.sourceIds) ||
    raw.sourceIds.length === 0 ||
    !raw.sourceIds.every(isNonEmptyString)
  ) {
    issues.push({ path: `${path}.sourceIds`, message: 'sourceIds must be non-empty.' });
  }
  validateReviewMetadata(raw.review, `${path}.review`, issues, strictSchema);
  if (raw.supersededByVersion !== undefined && !isPositiveInt(raw.supersededByVersion)) {
    issues.push({
      path: `${path}.supersededByVersion`,
      message: 'supersededByVersion must be a positive integer.',
    });
  }
  if (raw.withdrawnAt !== undefined && !isIsoDatetime(raw.withdrawnAt)) {
    issues.push({ path: `${path}.withdrawnAt`, message: 'withdrawnAt must be an ISO-8601 date.' });
  }
  if (raw.withdrawalReason !== undefined && !isNonEmptyString(raw.withdrawalReason)) {
    issues.push({
      path: `${path}.withdrawalReason`,
      message: 'withdrawalReason must be a non-empty string when set.',
    });
  }
  if (raw.correctionNote !== undefined && !isNonEmptyString(raw.correctionNote)) {
    issues.push({
      path: `${path}.correctionNote`,
      message: 'correctionNote must be a non-empty string when set.',
    });
  }
  return raw as unknown as Guide;
}

function collectUniqueIds<T extends { id: string }>(
  items: T[],
  label: string,
  issues: ValidationIssue[],
): Set<string> {
  const ids = new Set<string>();
  items.forEach((item, idx) => {
    if (ids.has(item.id)) {
      issues.push({
        path: `${label}[${idx}].id`,
        message: `Duplicate ${label} id "${item.id}".`,
      });
    } else {
      ids.add(item.id);
    }
  });
  return ids;
}

/**
 * Validates an entire ContentCatalog at runtime: shapes, duplicate IDs/versions,
 * referential integrity, and the strict human-review publication gate.
 */
export function validateContentCatalog(
  raw: unknown,
  options: ValidateContentCatalogOptions = {},
): ValidationResult<ContentCatalog> {
  if (!isRecord(raw)) {
    return { ok: false, issues: [{ path: 'catalog', message: 'Catalog must be an object.' }] };
  }

  const strictSchema = options.strictSchema ?? false;
  const issues: ValidationIssue[] = [];
  if (strictSchema) {
    checkUnknownKeys(
      raw,
      ['schemaVersion', 'stages', 'sources', 'lessons', 'exercises', 'guides'],
      'catalog',
      issues,
    );
    if (
      raw.schemaVersion !== undefined &&
      !isInEnum(raw.schemaVersion, SUPPORTED_CONTRACT_VERSIONS)
    ) {
      issues.push({
        path: 'schemaVersion',
        message: `Unsupported schemaVersion "${String(raw.schemaVersion)}". Supported: ${SUPPORTED_CONTRACT_VERSIONS.join(', ')}.`,
      });
    }
  }

  const stages: Stage[] = [];
  const sources: SourceRecord[] = [];
  const lessons: Lesson[] = [];
  const exercises: Exercise[] = [];
  const guides: Guide[] = [];

  if (!Array.isArray(raw.stages) || raw.stages.length === 0) {
    issues.push({ path: 'stages', message: 'stages must be a non-empty array.' });
  } else {
    raw.stages.forEach((s, idx) => {
      const item = validateStage(s, `stages[${idx}]`, issues, strictSchema);
      if (item) stages.push(item);
    });
  }

  if (!Array.isArray(raw.sources)) {
    issues.push({ path: 'sources', message: 'sources must be an array.' });
  } else {
    raw.sources.forEach((s, idx) => {
      const item = validateSourceRecord(s, `sources[${idx}]`, issues, strictSchema);
      if (item) sources.push(item);
    });
  }

  if (!Array.isArray(raw.lessons)) {
    issues.push({ path: 'lessons', message: 'lessons must be an array.' });
  } else {
    raw.lessons.forEach((l, idx) => {
      const item = validateLesson(l, `lessons[${idx}]`, issues, strictSchema);
      if (item) lessons.push(item);
    });
  }

  if (!Array.isArray(raw.exercises)) {
    issues.push({ path: 'exercises', message: 'exercises must be an array.' });
  } else {
    raw.exercises.forEach((e, idx) => {
      const item = validateExercise(e, `exercises[${idx}]`, issues, strictSchema);
      if (item) exercises.push(item);
    });
  }

  if (!Array.isArray(raw.guides)) {
    issues.push({ path: 'guides', message: 'guides must be an array.' });
  } else {
    raw.guides.forEach((g, idx) => {
      const item = validateGuide(g, `guides[${idx}]`, issues, strictSchema);
      if (item) guides.push(item);
    });
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  // Uniqueness checks
  const stageIds = collectUniqueIds(stages, 'stages', issues);
  const stageOrders = new Set<number>();
  const stageSlugs = new Set<string>();
  stages.forEach((s, idx) => {
    if (stageOrders.has(s.order)) {
      issues.push({ path: `stages[${idx}].order`, message: `Duplicate stage order ${s.order}.` });
    }
    stageOrders.add(s.order);
    if (stageSlugs.has(s.slug)) {
      issues.push({ path: `stages[${idx}].slug`, message: `Duplicate stage slug "${s.slug}".` });
    }
    stageSlugs.add(s.slug);
  });

  collectUniqueIds(sources, 'sources', issues);
  collectUniqueIds(lessons, 'lessons', issues);
  collectUniqueIds(exercises, 'exercises', issues);
  collectUniqueIds(guides, 'guides', issues);

  const lessonVersionKeys = new Set<string>();
  lessons.forEach((l, idx) => {
    const key = `${l.slug}::v${l.version}`;
    if (lessonVersionKeys.has(key)) {
      issues.push({
        path: `lessons[${idx}]`,
        message: `Duplicate lesson slug+version "${key}".`,
      });
    }
    lessonVersionKeys.add(key);
  });

  const guideVersionKeys = new Set<string>();
  guides.forEach((g, idx) => {
    const key = `${g.slug}::v${g.version}`;
    if (guideVersionKeys.has(key)) {
      issues.push({
        path: `guides[${idx}]`,
        message: `Duplicate guide slug+version "${key}".`,
      });
    }
    guideVersionKeys.add(key);
  });

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  // Referential integrity + strict publication gate
  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
  const lessonMap = new Map(lessons.map((l) => [l.id, l]));
  const referencedExerciseIds = new Set<string>();

  lessons.forEach((lesson, idx) => {
    if (!stageIds.has(lesson.stageId)) {
      issues.push({
        path: `lessons[${idx}].stageId`,
        message: `Lesson "${lesson.id}" references unknown stage "${lesson.stageId}".`,
      });
    }

    for (const exId of lesson.exerciseIds) {
      const ex = exerciseMap.get(exId);
      if (!ex) {
        issues.push({
          path: `lessons[${idx}].exerciseIds`,
          message: `Lesson "${lesson.id}" references missing exercise "${exId}".`,
        });
      } else if (ex.lessonId !== lesson.id) {
        issues.push({
          path: `lessons[${idx}].exerciseIds`,
          message: `Exercise "${exId}" lessonId mismatch for "${lesson.id}".`,
        });
      } else {
        referencedExerciseIds.add(exId);
      }
    }

    for (const srcId of lesson.sourceIds) {
      if (!sourceMap.has(srcId)) {
        issues.push({
          path: `lessons[${idx}].sourceIds`,
          message: `Lesson "${lesson.id}" references missing source "${srcId}".`,
        });
      }
    }

    if (lesson.status === 'published') {
      const check = checkHumanApproval(
        lesson.version,
        lesson.status,
        lesson.review,
        [
          ...lesson.sourceIds,
          ...lesson.exerciseIds.flatMap((id) => exerciseMap.get(id)?.sourceIds ?? []),
        ],
        sourceMap,
      );
      if (!check.allowed) {
        issues.push({
          path: `lessons[${idx}]`,
          message: `Published lesson "${lesson.id}" failed publication gate: ${check.reasons.join('; ')}`,
        });
      }
    }
  });

  exercises.forEach((ex, idx) => {
    if (!lessonMap.has(ex.lessonId)) {
      issues.push({
        path: `exercises[${idx}].lessonId`,
        message: `Exercise "${ex.id}" references missing lesson "${ex.lessonId}".`,
      });
    } else if (strictSchema && !referencedExerciseIds.has(ex.id)) {
      issues.push({
        path: `exercises[${idx}]`,
        message: `Exercise "${ex.id}" is orphaned (not listed in lesson "${ex.lessonId}" exerciseIds).`,
      });
    }
    for (const srcId of ex.sourceIds) {
      if (!sourceMap.has(srcId)) {
        issues.push({
          path: `exercises[${idx}].sourceIds`,
          message: `Exercise "${ex.id}" references missing source "${srcId}".`,
        });
      }
    }
  });

  guides.forEach((guide, idx) => {
    for (const srcId of guide.sourceIds) {
      if (!sourceMap.has(srcId)) {
        issues.push({
          path: `guides[${idx}].sourceIds`,
          message: `Guide "${guide.id}" references missing source "${srcId}".`,
        });
      }
    }
    if (guide.status === 'published') {
      const check = checkHumanApproval(
        guide.version,
        guide.status,
        guide.review,
        guide.sourceIds,
        sourceMap,
      );
      if (!check.allowed) {
        issues.push({
          path: `guides[${idx}]`,
          message: `Published guide "${guide.id}" failed publication gate: ${check.reasons.join('; ')}`,
        });
      }
    }
  });

  const revisionIssues = validateCatalogRevisions({ stages, sources, lessons, exercises, guides });
  issues.push(...revisionIssues);

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    data: { stages, sources, lessons, exercises, guides },
  };
}

export function parseContentCatalog(raw: unknown): ContentCatalog {
  const result = validateContentCatalog(raw);
  if (!result.ok) {
    throw new ContractValidationError(
      result.issues.map((i) => `${i.path}: ${i.message}`).join(' | '),
      result.issues,
    );
  }
  return result.data;
}

export function validatePublishedCatalogResponse(
  raw: unknown,
): ValidationResult<PublishedCatalogResponse> {
  if (!isRecord(raw)) {
    return { ok: false, issues: [{ path: 'response', message: 'Response must be an object.' }] };
  }
  const issues: ValidationIssue[] = [];
  if (!isInEnum(raw.contractVersion, SUPPORTED_CONTRACT_VERSIONS)) {
    issues.push({
      path: 'contractVersion',
      message: `contractVersion must be one of ${SUPPORTED_CONTRACT_VERSIONS.join(', ')}.`,
    });
  }
  if (!isIsoDatetime(raw.generatedAt)) {
    issues.push({ path: 'generatedAt', message: 'generatedAt must be an ISO-8601 date.' });
  }
  if (
    raw.publicationGateStatus !== 'active_empty' &&
    raw.publicationGateStatus !== 'published_available'
  ) {
    issues.push({
      path: 'publicationGateStatus',
      message: 'publicationGateStatus must be "active_empty" or "published_available".',
    });
  }

  const catalogResult = validateContentCatalog({
    stages: raw.stages,
    sources: raw.sources,
    lessons: raw.lessons,
    exercises: raw.exercises,
    guides: raw.guides,
  });

  if (!catalogResult.ok) {
    issues.push(...catalogResult.issues);
    return { ok: false, issues };
  }

  // Authoritative response must NEVER include non-published lessons or guides.
  catalogResult.data.lessons.forEach((lesson, idx) => {
    if (lesson.status !== 'published') {
      issues.push({
        path: `lessons[${idx}].status`,
        message: `Published catalog response cannot contain "${lesson.status}" lesson "${lesson.id}".`,
      });
    }
  });
  catalogResult.data.guides.forEach((guide, idx) => {
    if (guide.status !== 'published') {
      issues.push({
        path: `guides[${idx}].status`,
        message: `Published catalog response cannot contain "${guide.status}" guide "${guide.id}".`,
      });
    }
  });

  if (raw.withdrawnNotices !== undefined) {
    if (!Array.isArray(raw.withdrawnNotices)) {
      issues.push({ path: 'withdrawnNotices', message: 'withdrawnNotices must be an array.' });
    } else {
      raw.withdrawnNotices.forEach((notice, idx) => {
        const np = `withdrawnNotices[${idx}]`;
        if (!isRecord(notice)) {
          issues.push({ path: np, message: 'notice must be an object.' });
          return;
        }
        checkUnknownKeys(
          notice,
          [
            'contentType',
            'id',
            'slug',
            'version',
            'status',
            'supersededByVersion',
            'withdrawnAt',
            'reason',
            'correctionNote',
          ],
          np,
          issues,
        );
        if (notice.contentType !== 'lesson' && notice.contentType !== 'guide') {
          issues.push({
            path: `${np}.contentType`,
            message: 'contentType must be "lesson" or "guide".',
          });
        }
        if (!isNonEmptyString(notice.id))
          issues.push({ path: `${np}.id`, message: 'id is required.' });
        if (!isNonEmptyString(notice.slug))
          issues.push({ path: `${np}.slug`, message: 'slug is required.' });
        if (!isPositiveInt(notice.version))
          issues.push({ path: `${np}.version`, message: 'version must be a positive integer.' });
        if (notice.status !== 'withdrawn' && notice.status !== 'superseded') {
          issues.push({
            path: `${np}.status`,
            message: 'status must be "withdrawn" or "superseded".',
          });
        }
      });
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true, data: raw as unknown as PublishedCatalogResponse };
}

export type ContractCompatibilityStatus =
  | 'exact'
  | 'backward_compatible'
  | 'forward_minor_compatible'
  | 'unsupported_major'
  | 'invalid_version';

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * Classifies a contractVersion string against the current client major/minor contract ("1.1.0").
 * Supports same-major minor evolution while clearly flagging incompatible major versions.
 */
export function checkContractCompatibility(version: unknown): ContractCompatibilityStatus {
  if (typeof version !== 'string') return 'invalid_version';
  const match = SEMVER_RE.exec(version.trim());
  if (!match) return 'invalid_version';
  const major = Number(match[1]);
  const minor = Number(match[2]);
  if (major !== 1) return 'unsupported_major';
  if (version.trim() === '1.1.0') return 'exact';
  if (minor < 1) return 'backward_compatible';
  return 'forward_minor_compatible';
}

/**
 * Client-side compatibility parser: accepts exact (1.1.0), older (1.0.0), and forward
 * same-major minor payloads (1.2.x) ignoring unknown additive fields, while rejecting
 * unsupported major versions (e.g. 2.0.0) without misrendering guidance.
 */
export function parseCompatibleCatalogResponse(
  raw: unknown,
): ValidationResult<PublishedCatalogResponse> & { compatibility: ContractCompatibilityStatus } {
  if (!isRecord(raw)) {
    return {
      ok: false,
      compatibility: 'invalid_version',
      issues: [{ path: 'response', message: 'Response must be an object.' }],
    };
  }
  const compat = checkContractCompatibility(raw.contractVersion);
  if (compat === 'unsupported_major' || compat === 'invalid_version') {
    return {
      ok: false,
      compatibility: compat,
      issues: [
        {
          path: 'contractVersion',
          message: `Incompatible contractVersion "${String(raw.contractVersion)}" (${compat}). Update app before rendering guidance.`,
        },
      ],
    };
  }

  // Forward minor payloads within major 1.x validate structurally using non-strict catalog rules
  const normalized =
    compat === 'forward_minor_compatible' ? { ...raw, contractVersion: '1.1.0' as const } : raw;
  const validated = validatePublishedCatalogResponse(normalized);
  if (!validated.ok) {
    return { ok: false, compatibility: compat, issues: validated.issues };
  }
  return {
    ok: true,
    compatibility: compat,
    data: {
      ...validated.data,
      contractVersion: raw.contractVersion as PublishedCatalogResponse['contractVersion'],
    },
  };
}

export function validateLessonProgressRecord(raw: unknown): ValidationResult<LessonProgressRecord> {
  if (!isRecord(raw)) {
    return { ok: false, issues: [{ path: 'record', message: 'Record must be an object.' }] };
  }
  const issues: ValidationIssue[] = [];
  checkUnknownKeys(
    raw,
    [
      'lessonId',
      'lessonVersion',
      'status',
      'currentStepIndex',
      'selectedOptionId',
      'updatedAt',
      'completedAt',
      'reviewDueAt',
    ],
    'record',
    issues,
  );
  if (!isNonEmptyString(raw.lessonId))
    issues.push({ path: 'lessonId', message: 'lessonId is required.' });
  if (!isPositiveInt(raw.lessonVersion))
    issues.push({ path: 'lessonVersion', message: 'lessonVersion must be a positive integer.' });
  if (raw.status !== 'in_progress' && raw.status !== 'completed')
    issues.push({ path: 'status', message: 'status must be "in_progress" or "completed".' });
  if (!isNonNegativeInt(raw.currentStepIndex))
    issues.push({
      path: 'currentStepIndex',
      message: 'currentStepIndex must be a non-negative integer.',
    });
  if (raw.selectedOptionId !== undefined && !isNonEmptyString(raw.selectedOptionId))
    issues.push({ path: 'selectedOptionId', message: 'selectedOptionId must be non-empty.' });
  if (!isIsoDatetime(raw.updatedAt))
    issues.push({ path: 'updatedAt', message: 'updatedAt must be an ISO-8601 date.' });
  if (raw.completedAt !== undefined && !isIsoDatetime(raw.completedAt))
    issues.push({ path: 'completedAt', message: 'completedAt must be an ISO-8601 date.' });
  if (raw.reviewDueAt !== undefined && !isIsoDatetime(raw.reviewDueAt))
    issues.push({ path: 'reviewDueAt', message: 'reviewDueAt must be an ISO-8601 date.' });

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: raw as unknown as LessonProgressRecord };
}

export function validateGuestProgressStore(raw: unknown): ValidationResult<GuestProgressStore> {
  if (!isRecord(raw)) {
    return { ok: false, issues: [{ path: 'store', message: 'Store must be an object.' }] };
  }
  const issues: ValidationIssue[] = [];
  if (raw.schemaVersion !== 1)
    issues.push({ path: 'schemaVersion', message: 'schemaVersion must be 1.' });
  if (!isNonEmptyString(raw.anonymousId))
    issues.push({ path: 'anonymousId', message: 'anonymousId is required.' });
  if (!Array.isArray(raw.records)) {
    issues.push({ path: 'records', message: 'records must be an array.' });
  } else {
    raw.records.forEach((rec, idx) => {
      const res = validateLessonProgressRecord(rec);
      if (!res.ok) {
        res.issues.forEach((i) =>
          issues.push({ path: `records[${idx}].${i.path}`, message: i.message }),
        );
      }
    });
  }
  if (raw.rehearsedGuideSteps !== undefined) {
    if (!isRecord(raw.rehearsedGuideSteps)) {
      issues.push({
        path: 'rehearsedGuideSteps',
        message: 'rehearsedGuideSteps must be an object.',
      });
    } else {
      for (const [k, v] of Object.entries(raw.rehearsedGuideSteps)) {
        if (!Array.isArray(v) || !v.every(isNonEmptyString)) {
          issues.push({
            path: `rehearsedGuideSteps.${k}`,
            message: 'Guide step list must contain non-empty strings.',
          });
        }
      }
    }
  }
  if (issues.length > 0) return { ok: false, issues };
  const store = raw as unknown as GuestProgressStore;
  return {
    ok: true,
    data: {
      ...store,
      rehearsedGuideSteps: store.rehearsedGuideSteps ?? {},
    },
  };
}

export function validateGuestPreferences(raw: unknown): ValidationResult<GuestPreferences> {
  if (!isRecord(raw)) {
    return {
      ok: false,
      issues: [{ path: 'preferences', message: 'Preferences must be an object.' }],
    };
  }
  const issues: ValidationIssue[] = [];
  if (raw.schemaVersion !== 1)
    issues.push({ path: 'schemaVersion', message: 'schemaVersion must be 1.' });
  if (raw.startingPoint !== null && !isInEnum(raw.startingPoint, STARTING_POINTS)) {
    issues.push({ path: 'startingPoint', message: 'Invalid startingPoint.' });
  }
  if (typeof raw.onboardingCompleted !== 'boolean') {
    issues.push({ path: 'onboardingCompleted', message: 'onboardingCompleted must be boolean.' });
  }
  if (typeof raw.draftSandboxEnabled !== 'boolean') {
    issues.push({ path: 'draftSandboxEnabled', message: 'draftSandboxEnabled must be boolean.' });
  }
  if (!isIsoDatetime(raw.updatedAt)) {
    issues.push({ path: 'updatedAt', message: 'updatedAt must be an ISO-8601 date.' });
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: raw as unknown as GuestPreferences };
}

export function validateAskRequest(
  raw: unknown,
  publishedLessonIds: Set<string>,
): { ok: true; data: AskRequest } | { ok: false; status: 400; error: ApiErrorResponse } {
  if (!isRecord(raw)) {
    return {
      ok: false,
      status: 400,
      error: {
        error: {
          code: 'invalid_request',
          message: 'Request body must be a JSON object.',
        },
      },
    };
  }

  const issues: ValidationIssue[] = [];
  checkUnknownKeys(raw, ['question', 'lessonId'], 'request', issues);
  if (issues.length > 0) {
    return {
      ok: false,
      status: 400,
      error: {
        error: {
          code: 'invalid_request',
          message: issues[0]!.message,
        },
      },
    };
  }

  if (typeof raw.question !== 'string') {
    return {
      ok: false,
      status: 400,
      error: {
        error: {
          code: 'invalid_request',
          message: 'question must be a string.',
        },
      },
    };
  }

  const trimmedQuestion = raw.question.trim();
  if (trimmedQuestion.length < 1 || trimmedQuestion.length > 1000) {
    return {
      ok: false,
      status: 400,
      error: {
        error: {
          code: 'invalid_request',
          message: 'Question must be between 1 and 1000 characters.',
        },
      },
    };
  }

  if (raw.lessonId !== undefined) {
    if (!isNonEmptyString(raw.lessonId)) {
      return {
        ok: false,
        status: 400,
        error: {
          error: {
            code: 'invalid_request',
            message: 'lessonId must be a non-empty string when provided.',
          },
        },
      };
    }
    if (!publishedLessonIds.has(raw.lessonId)) {
      return {
        ok: false,
        status: 400,
        error: {
          error: {
            code: 'invalid_request',
            message: 'lessonId must reference a published lesson.',
          },
        },
      };
    }
  }

  return {
    ok: true,
    data: {
      question: trimmedQuestion,
      ...(raw.lessonId !== undefined ? { lessonId: raw.lessonId as string } : {}),
    },
  };
}

export function validateAskSuccessResponse(
  raw: unknown,
  verifiedSourcesById?: ReadonlyMap<string, SourceRecord>,
): ValidationResult<AskSuccessResponse> {
  if (!isRecord(raw)) {
    return { ok: false, issues: [{ path: 'response', message: 'Response must be an object.' }] };
  }
  const issues: ValidationIssue[] = [];
  if (!isNonEmptyString(raw.answer)) {
    issues.push({ path: 'answer', message: 'answer must be a non-empty string.' });
  }
  if (!Array.isArray(raw.citations)) {
    issues.push({ path: 'citations', message: 'citations must be an array.' });
  } else {
    raw.citations.forEach((cit, idx) => {
      const cp = `citations[${idx}]`;
      if (!isRecord(cit)) {
        issues.push({ path: cp, message: 'citation must be an object.' });
        return;
      }
      if (!isNonEmptyString(cit.sourceId))
        issues.push({ path: `${cp}.sourceId`, message: 'sourceId is required.' });
      if (!isNonEmptyString(cit.locator))
        issues.push({ path: `${cp}.locator`, message: 'locator is required.' });
      if (!isNonEmptyString(cit.title))
        issues.push({ path: `${cp}.title`, message: 'title is required.' });
      if (cit.url !== undefined && !isHttpUrl(cit.url))
        issues.push({ path: `${cp}.url`, message: 'url must be a valid http(s) URL.' });

      if (verifiedSourcesById && isNonEmptyString(cit.sourceId)) {
        const source = verifiedSourcesById.get(cit.sourceId);
        if (!source) {
          issues.push({
            path: `${cp}.sourceId`,
            message: `Citation sourceId "${cit.sourceId}" is not in verified published sources.`,
          });
        } else if (
          source.verificationStatus !== 'verified' ||
          source.type === 'editorial_placeholder'
        ) {
          issues.push({
            path: `${cp}.sourceId`,
            message: `Citation sourceId "${cit.sourceId}" is not human-verified.`,
          });
        } else {
          if (isNonEmptyString(cit.title) && cit.title.trim() !== source.work.trim()) {
            issues.push({
              path: `${cp}.title`,
              message: `Citation title does not match verified source work for "${cit.sourceId}".`,
            });
          }
          if (isNonEmptyString(cit.locator) && cit.locator.trim() !== source.locator.trim()) {
            issues.push({
              path: `${cp}.locator`,
              message: `Citation locator does not match verified source locator for "${cit.sourceId}".`,
            });
          }
          if (cit.url !== undefined && cit.url !== source.url) {
            issues.push({
              path: `${cp}.url`,
              message: `Citation url does not match verified source url for "${cit.sourceId}".`,
            });
          }
        }
      }
    });
  }

  if (raw.uncertainty !== null && !isNonEmptyString(raw.uncertainty)) {
    issues.push({
      path: 'uncertainty',
      message: 'uncertainty must be null or a non-empty string.',
    });
  }

  if (
    Array.isArray(raw.citations) &&
    raw.citations.length === 0 &&
    !isNonEmptyString(raw.uncertainty)
  ) {
    issues.push({
      path: 'uncertainty',
      message: 'Uncited answers must abstain with a non-null uncertainty message.',
    });
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: raw as unknown as AskSuccessResponse };
}

export function validateApiErrorResponse(raw: unknown): ValidationResult<ApiErrorResponse> {
  if (!isRecord(raw) || !isRecord(raw.error)) {
    return {
      ok: false,
      issues: [{ path: 'error', message: 'Error payload must have an error object.' }],
    };
  }
  const issues: ValidationIssue[] = [];
  if (!isInEnum(raw.error.code, API_ERROR_CODES)) {
    issues.push({ path: 'error.code', message: 'Invalid error code.' });
  }
  if (!isNonEmptyString(raw.error.message)) {
    issues.push({ path: 'error.message', message: 'error.message is required.' });
  }
  if (raw.error.requestId !== undefined && !isNonEmptyString(raw.error.requestId)) {
    issues.push({ path: 'error.requestId', message: 'requestId must be non-empty when set.' });
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: raw as unknown as ApiErrorResponse };
}

export function buildGroundedCitation(source: SourceRecord): AskCitation {
  return {
    sourceId: source.id,
    locator: source.locator,
    title: source.work,
    ...(source.url ? { url: source.url } : {}),
  };
}

export function buildAskAbstentionResponse(reason: string): AskSuccessResponse {
  return {
    answer:
      'I cannot provide a verified source-grounded answer for this question right now. Please consult the reviewed lessons or a qualified scholar for personal rulings.',
    citations: [],
    uncertainty: reason,
  };
}

export function verifyAskCitations(
  response: AskSuccessResponse,
  verifiedSourcesById: ReadonlyMap<string, SourceRecord>,
): { verified: boolean; response: AskSuccessResponse } {
  if (response.citations.length === 0) {
    return {
      verified: false,
      response: buildAskAbstentionResponse(
        response.uncertainty ?? 'Retrieval returned no verified citations for this question.',
      ),
    };
  }

  for (const cit of response.citations) {
    const source = verifiedSourcesById.get(cit.sourceId);
    if (
      !source ||
      source.verificationStatus !== 'verified' ||
      source.type === 'editorial_placeholder' ||
      cit.title.trim() !== source.work.trim() ||
      cit.locator.trim() !== source.locator.trim() ||
      (cit.url !== undefined && cit.url !== source.url)
    ) {
      return {
        verified: false,
        response: buildAskAbstentionResponse(
          'Retrieval citation did not match a verified published source record.',
        ),
      };
    }
  }

  return { verified: true, response };
}

export function validateProgressSyncRequest(raw: unknown): ValidationResult<ProgressSyncRequest> {
  if (!isRecord(raw)) {
    return {
      ok: false,
      issues: [{ path: 'request', message: 'Progress sync payload must be a JSON object.' }],
    };
  }
  const issues: ValidationIssue[] = [];
  checkUnknownKeys(
    raw,
    ['schemaVersion', 'clientSyncId', 'resetPolicy', 'records'],
    'request',
    issues,
  );

  if (raw.schemaVersion !== PROGRESS_SYNC_SCHEMA_VERSION) {
    issues.push({
      path: 'schemaVersion',
      message: `schemaVersion must be ${PROGRESS_SYNC_SCHEMA_VERSION}.`,
    });
  }
  if (raw.clientSyncId !== undefined && !isNonEmptyString(raw.clientSyncId)) {
    issues.push({ path: 'clientSyncId', message: 'clientSyncId must be non-empty when set.' });
  }
  if (
    raw.resetPolicy !== undefined &&
    raw.resetPolicy !== 'none' &&
    raw.resetPolicy !== 'local_only'
  ) {
    issues.push({
      path: 'resetPolicy',
      message: 'resetPolicy must be "none" or "local_only".',
    });
  }

  if (!Array.isArray(raw.records)) {
    issues.push({ path: 'records', message: 'records must be an array.' });
  } else {
    if (raw.records.length > MAX_PROGRESS_SYNC_RECORDS) {
      issues.push({
        path: 'records',
        message: `records batch exceeds maximum of ${MAX_PROGRESS_SYNC_RECORDS} entries.`,
      });
    }
    raw.records.forEach((rec, idx) => {
      const recCheck = validateLessonProgressRecord(rec);
      if (!recCheck.ok) {
        recCheck.issues.forEach((issue) => {
          issues.push({ path: `records[${idx}].${issue.path}`, message: issue.message });
        });
      } else if (!ALLOWED_LESSON_ID_RE.test(recCheck.data.lessonId)) {
        issues.push({
          path: `records[${idx}].lessonId`,
          message:
            'lessonId must match safe slug/identifier format (/^[a-z0-9][a-z0-9-]{1,127}$/).',
        });
      }
    });
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: raw as unknown as ProgressSyncRequest };
}

export function validateProgressSyncResponse(raw: unknown): ValidationResult<ProgressSyncResponse> {
  if (!isRecord(raw)) {
    return {
      ok: false,
      issues: [{ path: 'response', message: 'Progress sync response must be an object.' }],
    };
  }
  const issues: ValidationIssue[] = [];
  if (raw.schemaVersion !== PROGRESS_SYNC_SCHEMA_VERSION) {
    issues.push({
      path: 'schemaVersion',
      message: `schemaVersion must be ${PROGRESS_SYNC_SCHEMA_VERSION}.`,
    });
  }
  if (!isInEnum(raw.contractVersion, SUPPORTED_CONTRACT_VERSIONS)) {
    issues.push({ path: 'contractVersion', message: 'Unsupported contractVersion.' });
  }
  if (!isIsoDatetime(raw.syncedAt)) {
    issues.push({ path: 'syncedAt', message: 'syncedAt must be an ISO-8601 date.' });
  }
  if (raw.atomicBatch !== true) {
    issues.push({ path: 'atomicBatch', message: 'atomicBatch must be true.' });
  }
  if (raw.resetBehavior !== 'local_only_no_remote_delete') {
    issues.push({
      path: 'resetBehavior',
      message: 'resetBehavior must be "local_only_no_remote_delete".',
    });
  }
  if (!isNonNegativeInt(raw.deduplicatedInputCount)) {
    issues.push({
      path: 'deduplicatedInputCount',
      message: 'deduplicatedInputCount must be non-negative int.',
    });
  }
  if (!isNonNegativeInt(raw.acceptedCount)) {
    issues.push({ path: 'acceptedCount', message: 'acceptedCount must be non-negative int.' });
  }
  if (!Array.isArray(raw.records)) {
    issues.push({ path: 'records', message: 'records must be an array.' });
  } else {
    raw.records.forEach((rec, idx) => {
      const check = validateLessonProgressRecord(rec);
      if (!check.ok) {
        check.issues.forEach((i) =>
          issues.push({ path: `records[${idx}].${i.path}`, message: i.message }),
        );
      }
    });
  }
  if (!Array.isArray(raw.reconciliation)) {
    issues.push({ path: 'reconciliation', message: 'reconciliation must be an array.' });
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: raw as unknown as ProgressSyncResponse };
}
