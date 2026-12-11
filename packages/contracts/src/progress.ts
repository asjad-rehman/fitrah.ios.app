import type { GuestProgressStore, LessonProgressRecord } from './types';
import { validateGuestProgressStore, validateLessonProgressRecord } from './validation';

function recordKey(lessonId: string, lessonVersion: number): string {
  return `${lessonId}::v${lessonVersion}`;
}

// PostgreSQL's C collation compares UTF-8 in Unicode code point order.
function compareOptionIds(a: string, b: string): number {
  const left = Array.from(a);
  const right = Array.from(b);
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const difference = left[index]!.codePointAt(0)! - right[index]!.codePointAt(0)!;
    if (difference !== 0) return difference;
  }
  return left.length - right.length;
}

function pickPreferredRecord(
  a: LessonProgressRecord,
  b: LessonProgressRecord,
): LessonProgressRecord {
  if (a.status === 'completed' && b.status !== 'completed') return a;
  if (b.status === 'completed' && a.status !== 'completed') return b;

  const aTime =
    a.status === 'completed' ? Date.parse(a.completedAt ?? a.updatedAt) : Date.parse(a.updatedAt);
  const bTime =
    b.status === 'completed' ? Date.parse(b.completedAt ?? b.updatedAt) : Date.parse(b.updatedAt);

  if (bTime !== aTime) {
    return bTime > aTime ? b : a;
  }

  // Deterministic tie-breakers so merge(local, remote) === merge(remote, local)
  if (b.currentStepIndex !== a.currentStepIndex) {
    return b.currentStepIndex > a.currentStepIndex ? b : a;
  }
  const optA = a.selectedOptionId ?? '';
  const optB = b.selectedOptionId ?? '';
  const optionOrder = compareOptionIds(optB, optA);
  if (optionOrder !== 0) return optionOrder > 0 ? b : a;

  const optionalTime = (value?: string) => (value ? Date.parse(value) : -Infinity);
  const reviewA = optionalTime(a.reviewDueAt);
  const reviewB = optionalTime(b.reviewDueAt);
  if (reviewA !== reviewB) return reviewB > reviewA ? b : a;
  const updatedA = Date.parse(a.updatedAt);
  const updatedB = Date.parse(b.updatedAt);
  if (updatedA !== updatedB) return updatedB > updatedA ? b : a;
  return optionalTime(b.completedAt) > optionalTime(a.completedAt) ? b : a;
}

export function deduplicateProgressRecords(
  records: LessonProgressRecord[],
): LessonProgressRecord[] {
  const map = new Map<string, LessonProgressRecord>();
  for (const record of records) {
    const key = recordKey(record.lessonId, record.lessonVersion);
    const existing = map.get(key);
    map.set(key, existing ? pickPreferredRecord(existing, record) : record);
  }
  return Array.from(map.values());
}

/**
 * Idempotent merge for guest-to-account sync and cross-device merges:
 * deduplicates by (lessonId, lessonVersion), preserves completions, and
 * keeps the latest completion timestamp.
 */
export function mergeProgressRecords(
  localRecords: LessonProgressRecord[],
  remoteRecords: LessonProgressRecord[],
): LessonProgressRecord[] {
  return deduplicateProgressRecords([...localRecords, ...remoteRecords]);
}

export interface SalvageProgressResult {
  store: GuestProgressStore;
  recovered: boolean;
  recoveryNotice: string | null;
}

export function createEmptyGuestProgressStore(anonymousId: string): GuestProgressStore {
  return {
    schemaVersion: 1,
    anonymousId,
    records: [],
    rehearsedGuideSteps: {},
  };
}

/**
 * Platform-neutral corrupt-data recovery for on-device storage JSON payloads.
 */
export function salvageGuestProgressPayload(
  rawJson: string | null,
  fallbackAnonymousId: string,
): SalvageProgressResult {
  if (!rawJson) {
    return {
      store: createEmptyGuestProgressStore(fallbackAnonymousId),
      recovered: false,
      recoveryNotice: null,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      store: createEmptyGuestProgressStore(fallbackAnonymousId),
      recovered: true,
      recoveryNotice:
        'Saved device progress was unreadable and has been safely reset so you can continue.',
    };
  }

  const full = validateGuestProgressStore(parsed);
  if (full.ok) {
    return { store: full.data, recovered: false, recoveryNotice: null };
  }

  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    !Array.isArray(parsed) &&
    (parsed as Record<string, unknown>).schemaVersion === 1 &&
    typeof (parsed as Record<string, unknown>).anonymousId === 'string' &&
    ((parsed as Record<string, unknown>).anonymousId as string).trim().length > 0 &&
    Array.isArray((parsed as Record<string, unknown>).records)
  ) {
    const obj = parsed as Record<string, unknown>;
    const validRecords: LessonProgressRecord[] = [];
    let droppedCount = 0;

    for (const entry of obj.records as unknown[]) {
      const item = validateLessonProgressRecord(entry);
      if (item.ok) {
        validRecords.push(item.data);
      } else {
        droppedCount += 1;
      }
    }

    const salvagedGuides: Record<string, string[]> = {};
    if (
      typeof obj.rehearsedGuideSteps === 'object' &&
      obj.rehearsedGuideSteps !== null &&
      !Array.isArray(obj.rehearsedGuideSteps)
    ) {
      for (const [guideId, stepIds] of Object.entries(
        obj.rehearsedGuideSteps as Record<string, unknown>,
      )) {
        if (Array.isArray(stepIds)) {
          salvagedGuides[guideId] = stepIds.filter(
            (id): id is string => typeof id === 'string' && id.trim().length > 0,
          );
        }
      }
    }

    return {
      store: {
        schemaVersion: 1,
        anonymousId: obj.anonymousId as string,
        records: deduplicateProgressRecords(validRecords),
        rehearsedGuideSteps: salvagedGuides,
      },
      recovered: true,
      recoveryNotice:
        droppedCount > 0
          ? 'Some malformed progress entries were safely skipped while keeping your valid progress.'
          : 'Saved progress format was repaired safely.',
    };
  }

  return {
    store: createEmptyGuestProgressStore(fallbackAnonymousId),
    recovered: true,
    recoveryNotice:
      'Saved device progress was unreadable and has been safely reset so you can continue.',
  };
}
