import { z } from 'zod';

export const PROGRESS_STORAGE_KEY = 'sabilo.guest_progress.v1';
export const PROGRESS_CORRUPT_BACKUP_KEY = 'sabilo.guest_progress.corrupt_backup';

export const LessonProgressRecordSchema = z.object({
  lessonId: z.string().min(1),
  lessonVersion: z.number().int().positive(),
  status: z.enum(['in_progress', 'completed']),
  currentStepIndex: z.number().int().nonnegative(),
  selectedOptionId: z.string().min(1).optional(),
  updatedAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
  reviewDueAt: z.string().datetime().optional(),
});

export type LessonProgressRecord = z.infer<typeof LessonProgressRecordSchema>;

export const GuestProgressStoreSchema = z.object({
  schemaVersion: z.literal(1),
  anonymousId: z.string().min(1),
  records: z.array(LessonProgressRecordSchema),
  rehearsedGuideSteps: z.record(z.string(), z.array(z.string())).default({}),
});

export type GuestProgressStore = z.infer<typeof GuestProgressStoreSchema>;

export interface LoadProgressResult {
  store: GuestProgressStore;
  recoveryNotice: string | null;
}

function generateAnonymousId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `guest-${crypto.randomUUID()}`;
  }
  return `guest-${Math.random().toString(36).slice(2, 12)}`;
}

export function createEmptyProgressStore(): GuestProgressStore {
  return {
    schemaVersion: 1,
    anonymousId: generateAnonymousId(),
    records: [],
    rehearsedGuideSteps: {},
  };
}

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Loads guest progress safely. Malformed JSON, wrong schema versions, or corrupt items
 * are quarantined and replaced cleanly without crashing or losing valid records when salvageable.
 */
export function loadGuestProgress(storage?: Storage): LoadProgressResult {
  const target = getSafeStorage(storage);
  if (!target) {
    return { store: createEmptyProgressStore(), recoveryNotice: null };
  }

  const raw = target.getItem(PROGRESS_STORAGE_KEY);
  if (!raw) {
    return { store: createEmptyProgressStore(), recoveryNotice: null };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const fullResult = GuestProgressStoreSchema.safeParse(parsed);
    if (fullResult.success) {
      return { store: fullResult.data, recoveryNotice: null };
    }

    // Attempt partial salvage if top-level version & anonymousId are intact
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as Record<string, unknown>).schemaVersion === 1 &&
      typeof (parsed as Record<string, unknown>).anonymousId === 'string' &&
      Array.isArray((parsed as Record<string, unknown>).records)
    ) {
      const obj = parsed as Record<string, unknown>;
      const validRecords: LessonProgressRecord[] = [];
      let droppedCount = 0;

      for (const item of obj.records as unknown[]) {
        const rec = LessonProgressRecordSchema.safeParse(item);
        if (rec.success) {
          validRecords.push(rec.data);
        } else {
          droppedCount += 1;
        }
      }

      const guidesRaw = obj.rehearsedGuideSteps;
      const guidesParsed = z.record(z.string(), z.array(z.string())).safeParse(guidesRaw);

      const salvaged: GuestProgressStore = {
        schemaVersion: 1,
        anonymousId: obj.anonymousId as string,
        records: deduplicateRecords(validRecords),
        rehearsedGuideSteps: guidesParsed.success ? guidesParsed.data : {},
      };

      target.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
      target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(salvaged));

      return {
        store: salvaged,
        recoveryNotice:
          droppedCount > 0
            ? 'Some malformed progress entries were safely skipped while keeping your valid progress.'
            : 'Saved progress format was repaired safely.',
      };
    }

    // Unrecoverable format: quarantine and reset cleanly
    target.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
    const fresh = createEmptyProgressStore();
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
    return {
      store: fresh,
      recoveryNotice:
        'Saved device progress was unreadable and has been safely reset so you can continue.',
    };
  } catch {
    target.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
    const fresh = createEmptyProgressStore();
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
    return {
      store: fresh,
      recoveryNotice:
        'Saved device progress was unreadable and has been safely reset so you can continue.',
    };
  }
}

export function saveGuestProgressStore(store: GuestProgressStore, storage?: Storage): void {
  const target = getSafeStorage(storage);
  if (!target) return;
  const validated = GuestProgressStoreSchema.parse(store);
  target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(validated));
}

export function clearGuestProgress(storage?: Storage): GuestProgressStore {
  const target = getSafeStorage(storage);
  const fresh = createEmptyProgressStore();
  if (target) {
    target.removeItem(PROGRESS_CORRUPT_BACKUP_KEY);
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
  }
  return fresh;
}

function recordKey(lessonId: string, lessonVersion: number): string {
  return `${lessonId}::v${lessonVersion}`;
}

function pickPreferredRecord(
  a: LessonProgressRecord,
  b: LessonProgressRecord,
): LessonProgressRecord {
  if (a.status === 'completed' && b.status !== 'completed') return a;
  if (b.status === 'completed' && a.status !== 'completed') return b;

  if (a.status === 'completed' && b.status === 'completed') {
    const aTime = Date.parse(a.completedAt ?? a.updatedAt);
    const bTime = Date.parse(b.completedAt ?? b.updatedAt);
    return bTime > aTime ? b : a;
  }

  return Date.parse(b.updatedAt) > Date.parse(a.updatedAt) ? b : a;
}

function deduplicateRecords(records: LessonProgressRecord[]): LessonProgressRecord[] {
  const map = new Map<string, LessonProgressRecord>();
  for (const record of records) {
    const key = recordKey(record.lessonId, record.lessonVersion);
    const existing = map.get(key);
    map.set(key, existing ? pickPreferredRecord(existing, record) : record);
  }
  return Array.from(map.values());
}

/**
 * Idempotent merge for guest-to-account sync (P1): merges by (lessonId, lessonVersion),
 * preserves completions, and retains the latest completion timestamp without duplicates.
 */
export function mergeProgressRecords(
  localRecords: LessonProgressRecord[],
  remoteRecords: LessonProgressRecord[],
): LessonProgressRecord[] {
  return deduplicateRecords([...localRecords, ...remoteRecords]);
}

export function upsertLessonProgress(
  store: GuestProgressStore,
  nextRecord: LessonProgressRecord,
  storage?: Storage,
): GuestProgressStore {
  const merged = mergeProgressRecords(store.records, [nextRecord]);
  const updated: GuestProgressStore = {
    ...store,
    records: merged,
  };
  saveGuestProgressStore(updated, storage);
  return updated;
}

export function toggleGuideStepProgress(
  store: GuestProgressStore,
  guideId: string,
  stepId: string,
  storage?: Storage,
): GuestProgressStore {
  const current = store.rehearsedGuideSteps[guideId] ?? [];
  const nextSteps = current.includes(stepId)
    ? current.filter((id) => id !== stepId)
    : [...current, stepId];

  const updated: GuestProgressStore = {
    ...store,
    rehearsedGuideSteps: {
      ...store.rehearsedGuideSteps,
      [guideId]: nextSteps,
    },
  };
  saveGuestProgressStore(updated, storage);
  return updated;
}

export function getLessonProgress(
  store: GuestProgressStore,
  lessonId: string,
  lessonVersion: number,
): LessonProgressRecord | undefined {
  return store.records.find((r) => r.lessonId === lessonId && r.lessonVersion === lessonVersion);
}
