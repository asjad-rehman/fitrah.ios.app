/**
 * Versioned on-device guest progress & preference persistence for iOS and Android.
 *
 * - Never stores religious identity or chat history.
 * - Migrates seamlessly from the initial scaffold key (sabilo.mobile.guest.v1).
 * - Quarantines corrupt JSON / invalid records without crashing and salvages valid data.
 * - Exposes idempotent mergeProgressRecords() for future P1 account sync.
 */

export const LEGACY_GUEST_KEY = 'sabilo.mobile.guest.v1';
export const PROGRESS_STORAGE_KEY = 'sabilo.mobile.guest_progress.v1';
export const PROGRESS_CORRUPT_BACKUP_KEY = 'sabilo.mobile.guest_progress.corrupt_backup';
export const SCHEMA_VERSION = 1 as const;

export const STARTING_POINTS = [
  'exploring',
  'new_muslim',
  'returning',
  'ramadan',
  'practice',
] as const;
export type StartingPoint = (typeof STARTING_POINTS)[number];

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

export interface GuestPreferences {
  textScale: 'default' | 'large';
  showTransliteration: boolean;
  reduceMotion: boolean;
  reviewSandboxEnabled: boolean;
}

export interface GuestProgressStore {
  schemaVersion: 1;
  anonymousId: string;
  startingPoint: StartingPoint | null;
  records: LessonProgressRecord[];
  rehearsedGuideSteps: Record<string, string[]>;
  preferences: GuestPreferences;
}

export interface AsyncStorageLike {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface LoadGuestProgressResult {
  store: GuestProgressStore;
  recoveryNotice: string | null;
}

export const defaultPreferences: GuestPreferences = {
  textScale: 'default',
  showTransliteration: true,
  reduceMotion: false,
  reviewSandboxEnabled: false,
};

function generateAnonymousId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `guest-${crypto.randomUUID()}`;
  }
  return `guest-${Math.random().toString(36).slice(2, 12)}-${Date.now().toString(36)}`;
}

export function createEmptyGuestStore(): GuestProgressStore {
  return {
    schemaVersion: SCHEMA_VERSION,
    anonymousId: generateAnonymousId(),
    startingPoint: null,
    records: [],
    rehearsedGuideSteps: {},
    preferences: { ...defaultPreferences },
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isStartingPoint(v: unknown): v is StartingPoint {
  return typeof v === 'string' && (STARTING_POINTS as readonly string[]).includes(v);
}

function isValidIso(v: unknown): v is string {
  return typeof v === 'string' && !Number.isNaN(Date.parse(v));
}

export function isValidLessonProgressRecord(v: unknown): v is LessonProgressRecord {
  if (!isObject(v)) return false;
  if (typeof v.lessonId !== 'string' || !v.lessonId.trim()) return false;
  if (typeof v.lessonVersion !== 'number' || !Number.isInteger(v.lessonVersion) || v.lessonVersion < 1) {
    return false;
  }
  if (v.status !== 'in_progress' && v.status !== 'completed') return false;
  if (
    typeof v.currentStepIndex !== 'number' ||
    !Number.isInteger(v.currentStepIndex) ||
    v.currentStepIndex < 0
  ) {
    return false;
  }
  if (v.selectedOptionId !== undefined && (typeof v.selectedOptionId !== 'string' || !v.selectedOptionId)) {
    return false;
  }
  if (!isValidIso(v.updatedAt)) return false;
  if (v.completedAt !== undefined && !isValidIso(v.completedAt)) return false;
  if (v.reviewDueAt !== undefined && !isValidIso(v.reviewDueAt)) return false;
  return true;
}

function parsePreferences(v: unknown): { prefs: GuestPreferences; valid: boolean } {
  if (!isObject(v)) return { prefs: { ...defaultPreferences }, valid: false };
  const textScale = v.textScale === 'large' ? 'large' : v.textScale === 'default' ? 'default' : null;
  const showTransliteration = typeof v.showTransliteration === 'boolean' ? v.showTransliteration : null;
  const reduceMotion = typeof v.reduceMotion === 'boolean' ? v.reduceMotion : null;
  const reviewSandboxEnabled =
    typeof v.reviewSandboxEnabled === 'boolean' ? v.reviewSandboxEnabled : null;

  const valid =
    textScale !== null &&
    showTransliteration !== null &&
    reduceMotion !== null &&
    reviewSandboxEnabled !== null;

  return {
    valid,
    prefs: {
      textScale: textScale ?? defaultPreferences.textScale,
      showTransliteration: showTransliteration ?? defaultPreferences.showTransliteration,
      reduceMotion: reduceMotion ?? defaultPreferences.reduceMotion,
      reviewSandboxEnabled: reviewSandboxEnabled ?? defaultPreferences.reviewSandboxEnabled,
    },
  };
}

function parseGuideSteps(v: unknown): { map: Record<string, string[]>; valid: boolean } {
  if (!isObject(v)) return { map: {}, valid: false };
  const out: Record<string, string[]> = {};
  let valid = true;
  for (const [guideId, stepList] of Object.entries(v)) {
    if (Array.isArray(stepList) && stepList.every((s) => typeof s === 'string' && s.length > 0)) {
      out[guideId] = Array.from(new Set(stepList));
    } else {
      valid = false;
    }
  }
  return { map: out, valid };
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

export function deduplicateRecords(records: LessonProgressRecord[]): LessonProgressRecord[] {
  const map = new Map<string, LessonProgressRecord>();
  for (const rec of records) {
    const key = recordKey(rec.lessonId, rec.lessonVersion);
    const existing = map.get(key);
    map.set(key, existing ? pickPreferredRecord(existing, rec) : rec);
  }
  return Array.from(map.values());
}

/**
 * Idempotent merge for future P1 account sync:
 * merge(merge(a, b), b) === merge(a, b) with no duplicate (lessonId, lessonVersion) rows.
 */
export function mergeProgressRecords(
  localRecords: LessonProgressRecord[],
  remoteRecords: LessonProgressRecord[],
): LessonProgressRecord[] {
  return deduplicateRecords([...localRecords, ...remoteRecords]);
}

export async function loadGuestProgress(
  storage: AsyncStorageLike,
): Promise<LoadGuestProgressResult> {
  try {
    const raw = await storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      // Check legacy scaffold key (sabilo.mobile.guest.v1) for seamless upgrade
      const legacyRaw = await storage.getItem(LEGACY_GUEST_KEY);
      const fresh = createEmptyGuestStore();
      if (legacyRaw) {
        try {
          const legacy: unknown = JSON.parse(legacyRaw);
          if (isObject(legacy) && legacy.schemaVersion === 1 && isStartingPoint(legacy.startingPoint)) {
            fresh.startingPoint = legacy.startingPoint;
            await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
          }
        } catch {
          // Ignore malformed legacy entry cleanly
        }
      }
      return { store: fresh, recoveryNotice: null };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      await storage.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
      const fresh = createEmptyGuestStore();
      await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
      return {
        store: fresh,
        recoveryNotice:
          'Saved device progress was unreadable and has been safely reset so you can continue.',
      };
    }

    if (isObject(parsed) && parsed.schemaVersion === SCHEMA_VERSION) {
      const hasValidId = typeof parsed.anonymousId === 'string' && parsed.anonymousId.trim().length > 0;
      const startingPointValid = parsed.startingPoint === null || isStartingPoint(parsed.startingPoint);
      const recordsIsArray = Array.isArray(parsed.records);
      const validRecords: LessonProgressRecord[] = [];
      let droppedCount = 0;

      if (recordsIsArray) {
        for (const item of parsed.records as unknown[]) {
          if (isValidLessonProgressRecord(item)) {
            validRecords.push(item);
          } else {
            droppedCount += 1;
          }
        }
      }

      const { prefs, valid: prefsValid } = parsePreferences(parsed.preferences);
      const { map: guidesMap, valid: guidesValid } = parseGuideSteps(parsed.rehearsedGuideSteps);

      const fullyValid =
        hasValidId && startingPointValid && recordsIsArray && droppedCount === 0 && prefsValid && guidesValid;

      const normalized: GuestProgressStore = {
        schemaVersion: SCHEMA_VERSION,
        anonymousId: hasValidId ? (parsed.anonymousId as string) : generateAnonymousId(),
        startingPoint: isStartingPoint(parsed.startingPoint) ? parsed.startingPoint : null,
        records: deduplicateRecords(validRecords),
        rehearsedGuideSteps: guidesMap,
        preferences: prefs,
      };

      if (fullyValid) {
        return { store: normalized, recoveryNotice: null };
      }

      await storage.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
      await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(normalized));
      return {
        store: normalized,
        recoveryNotice:
          droppedCount > 0
            ? 'Some malformed progress entries were safely skipped while keeping your valid progress.'
            : 'Saved progress format was repaired safely on this device.',
      };
    }

    // Wrong schemaVersion or non-object payload: quarantine and reset cleanly
    await storage.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
    const fresh = createEmptyGuestStore();
    await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
    return {
      store: fresh,
      recoveryNotice:
        'Saved device progress used an unsupported format and has been safely reset so you can continue.',
    };
  } catch {
    return {
      store: createEmptyGuestStore(),
      recoveryNotice:
        'Device storage could not be read. You can continue learning, and progress will retry saving.',
    };
  }
}

export async function saveGuestProgress(
  store: GuestProgressStore,
  storage: AsyncStorageLike,
): Promise<boolean> {
  try {
    await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export async function resetGuestProgress(
  storage: AsyncStorageLike,
  preservePreferences?: GuestPreferences,
): Promise<GuestProgressStore> {
  const fresh = createEmptyGuestStore();
  if (preservePreferences) {
    fresh.preferences = { ...preservePreferences };
  }
  try {
    await storage.removeItem(LEGACY_GUEST_KEY);
    await storage.removeItem(PROGRESS_CORRUPT_BACKUP_KEY);
    await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Continue with in-memory reset even if storage fails
  }
  return fresh;
}

export function upsertLessonRecord(
  store: GuestProgressStore,
  nextRecord: LessonProgressRecord,
): GuestProgressStore {
  return {
    ...store,
    records: mergeProgressRecords(store.records, [nextRecord]),
  };
}

export function toggleGuideStep(
  store: GuestProgressStore,
  guideId: string,
  stepId: string,
): GuestProgressStore {
  const current = store.rehearsedGuideSteps[guideId] ?? [];
  const next = current.includes(stepId)
    ? current.filter((id) => id !== stepId)
    : [...current, stepId];
  return {
    ...store,
    rehearsedGuideSteps: {
      ...store.rehearsedGuideSteps,
      [guideId]: next,
    },
  };
}

export function getLessonRecord(
  store: GuestProgressStore,
  lessonId: string,
  lessonVersion: number,
): LessonProgressRecord | undefined {
  return store.records.find(
    (r) => r.lessonId === lessonId && r.lessonVersion === lessonVersion,
  );
}
