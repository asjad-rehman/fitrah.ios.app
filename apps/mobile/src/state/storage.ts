/**
 * Versioned on-device guest progress & preference persistence for iOS and Android.
 *
 * - Never stores religious identity or chat history.
 * - Uses canonical StartingPoint 'direct_practice' matching packages/contracts v1.0.0
 *   and migrates any legacy stored 'practice' value cleanly on load.
 * - Exposes explicit conversion to shared contract shapes (SharedGuestProgressStore &
 *   SharedGuestPreferences) at the persistence boundary.
 * - Serializes AsyncStorage writes via a latest-state coalescing queue so rapid lesson
 *   navigation or preference toggles cannot leave a stale snapshot on disk.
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
  'direct_practice',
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

/** Shared contract shape from packages/contracts (GuestProgressStore). */
export interface SharedGuestProgressStore {
  schemaVersion: 1;
  anonymousId: string;
  records: LessonProgressRecord[];
  rehearsedGuideSteps: Record<string, string[]>;
}

/** Shared contract shape from packages/contracts (GuestPreferences). */
export interface SharedGuestPreferences {
  schemaVersion: 1;
  startingPoint: StartingPoint | null;
  onboardingCompleted: boolean;
  draftSandboxEnabled: boolean;
  updatedAt: string;
}

/** Device-local mobile accessibility & reading preferences. */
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
  updatedAt?: string;
}

export interface AsyncStorageLike {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface LoadGuestProgressResult {
  store: GuestProgressStore;
  recoveryNotice: string | null;
  migratedStartingPoint: boolean;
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
    updatedAt: new Date().toISOString(),
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Reconciles canonical starting points and migrates legacy 'practice' -> 'direct_practice'.
 */
export function normalizeStartingPoint(v: unknown): {
  value: StartingPoint | null;
  valid: boolean;
  migrated: boolean;
} {
  if (v === null || v === undefined) {
    return { value: null, valid: v === null, migrated: false };
  }
  if (v === 'practice') {
    return { value: 'direct_practice', valid: true, migrated: true };
  }
  if (typeof v === 'string' && (STARTING_POINTS as readonly string[]).includes(v)) {
    return { value: v as StartingPoint, valid: true, migrated: false };
  }
  return { value: null, valid: false, migrated: false };
}

function isValidIso(v: unknown): v is string {
  return typeof v === 'string' && !Number.isNaN(Date.parse(v));
}

export function isValidLessonProgressRecord(v: unknown): v is LessonProgressRecord {
  if (!isObject(v)) return false;
  if (typeof v.lessonId !== 'string' || !v.lessonId.trim()) return false;
  if (
    typeof v.lessonVersion !== 'number' ||
    !Number.isInteger(v.lessonVersion) ||
    v.lessonVersion < 1
  ) {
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
  if (
    v.selectedOptionId !== undefined &&
    (typeof v.selectedOptionId !== 'string' || !v.selectedOptionId)
  ) {
    return false;
  }
  if (!isValidIso(v.updatedAt)) return false;
  if (v.completedAt !== undefined && !isValidIso(v.completedAt)) return false;
  if (v.reviewDueAt !== undefined && !isValidIso(v.reviewDueAt)) return false;
  return true;
}

function parsePreferences(v: unknown): { prefs: GuestPreferences; valid: boolean } {
  if (!isObject(v)) return { prefs: { ...defaultPreferences }, valid: false };
  const textScale =
    v.textScale === 'large' ? 'large' : v.textScale === 'default' ? 'default' : null;
  const showTransliteration =
    typeof v.showTransliteration === 'boolean' ? v.showTransliteration : null;
  const reduceMotion = typeof v.reduceMotion === 'boolean' ? v.reduceMotion : null;
  const reviewSandboxEnabled =
    typeof v.reviewSandboxEnabled === 'boolean'
      ? v.reviewSandboxEnabled
      : typeof v.draftSandboxEnabled === 'boolean'
        ? v.draftSandboxEnabled
        : null;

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

/**
 * Explicit boundary converters matching packages/contracts (GuestProgressStore & GuestPreferences).
 */
export function toSharedGuestProgressStore(
  store: GuestProgressStore,
): SharedGuestProgressStore {
  return {
    schemaVersion: SCHEMA_VERSION,
    anonymousId: store.anonymousId,
    records: deduplicateRecords(store.records),
    rehearsedGuideSteps: { ...store.rehearsedGuideSteps },
  };
}

export function toSharedGuestPreferences(
  store: GuestProgressStore,
): SharedGuestPreferences {
  return {
    schemaVersion: SCHEMA_VERSION,
    startingPoint: store.startingPoint,
    onboardingCompleted: store.startingPoint !== null,
    draftSandboxEnabled: store.preferences.reviewSandboxEnabled,
    updatedAt: store.updatedAt ?? new Date().toISOString(),
  };
}

export async function loadGuestProgress(
  storage: AsyncStorageLike,
): Promise<LoadGuestProgressResult> {
  try {
    const raw = await storage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      // Check legacy scaffold key (sabilo.mobile.guest.v1) for seamless upgrade & 'practice' migration
      const legacyRaw = await storage.getItem(LEGACY_GUEST_KEY);
      const fresh = createEmptyGuestStore();
      let migrated = false;
      if (legacyRaw) {
        try {
          const legacy: unknown = JSON.parse(legacyRaw);
          if (isObject(legacy) && legacy.schemaVersion === 1) {
            const sp = normalizeStartingPoint(legacy.startingPoint);
            if (sp.valid && sp.value) {
              fresh.startingPoint = sp.value;
              migrated = sp.migrated;
              await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
            }
          }
        } catch {
          // Ignore malformed legacy entry cleanly
        }
      }
      return { store: fresh, recoveryNotice: null, migratedStartingPoint: migrated };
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
        migratedStartingPoint: false,
      };
    }

    if (isObject(parsed) && parsed.schemaVersion === SCHEMA_VERSION) {
      const hasValidId =
        typeof parsed.anonymousId === 'string' && parsed.anonymousId.trim().length > 0;
      const sp = normalizeStartingPoint(parsed.startingPoint);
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
        hasValidId && sp.valid && recordsIsArray && droppedCount === 0 && prefsValid && guidesValid;

      const normalized: GuestProgressStore = {
        schemaVersion: SCHEMA_VERSION,
        anonymousId: hasValidId ? (parsed.anonymousId as string) : generateAnonymousId(),
        startingPoint: sp.value,
        records: deduplicateRecords(validRecords),
        rehearsedGuideSteps: guidesMap,
        preferences: prefs,
        updatedAt: isValidIso(parsed.updatedAt) ? parsed.updatedAt : new Date().toISOString(),
      };

      if (fullyValid) {
        if (sp.migrated) {
          // Persist migrated 'practice' -> 'direct_practice' without surfacing an error notice
          await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(normalized));
        }
        return {
          store: normalized,
          recoveryNotice: null,
          migratedStartingPoint: sp.migrated,
        };
      }

      await storage.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
      await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(normalized));
      return {
        store: normalized,
        recoveryNotice:
          droppedCount > 0
            ? 'Some malformed progress entries were safely skipped while keeping your valid progress.'
            : 'Saved progress format was repaired safely on this device.',
        migratedStartingPoint: sp.migrated,
      };
    }

    await storage.setItem(PROGRESS_CORRUPT_BACKUP_KEY, raw);
    const fresh = createEmptyGuestStore();
    await storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fresh));
    return {
      store: fresh,
      recoveryNotice:
        'Saved device progress used an unsupported format and has been safely reset so you can continue.',
      migratedStartingPoint: false,
    };
  } catch {
    return {
      store: createEmptyGuestStore(),
      recoveryNotice:
        'Device storage could not be read. You can continue learning, and progress will retry saving.',
      migratedStartingPoint: false,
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

export interface SerializedProgressWriter {
  enqueue(store: GuestProgressStore): Promise<void>;
  reset(preservePreferences?: GuestPreferences): Promise<GuestProgressStore>;
  flush(): Promise<void>;
}

/**
 * Latest-state coalescing AsyncStorage write queue.
 * Guarantees at most one storage write is in flight at a time so rapid lesson steps
 * or preference changes can never commit an older snapshot after a newer one.
 */
export function createSerializedProgressWriter(
  storage: AsyncStorageLike,
): SerializedProgressWriter {
  let pending: GuestProgressStore | null = null;
  let drainPromise: Promise<void> | null = null;

  const drain = async () => {
    while (pending !== null) {
      const next = pending;
      pending = null;
      await saveGuestProgress(next, storage);
    }
  };

  const ensureDraining = (): Promise<void> => {
    if (!drainPromise) {
      drainPromise = drain().finally(() => {
        drainPromise = null;
        if (pending !== null) {
          void ensureDraining();
        }
      });
    }
    return drainPromise;
  };

  return {
    enqueue(store: GuestProgressStore): Promise<void> {
      pending = store;
      return ensureDraining();
    },

    async reset(preservePreferences?: GuestPreferences): Promise<GuestProgressStore> {
      // Drop any queued pre-reset snapshot and wait for any in-flight write to finish first
      pending = null;
      if (drainPromise) {
        await drainPromise;
      }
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
    },

    async flush(): Promise<void> {
      while (drainPromise || pending !== null) {
        if (drainPromise) {
          await drainPromise;
        } else if (pending !== null) {
          await ensureDraining();
        }
      }
    },
  };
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
    updatedAt: nextRecord.updatedAt,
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
    updatedAt: new Date().toISOString(),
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
