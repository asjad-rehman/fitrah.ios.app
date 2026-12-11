import { z } from 'zod';

/**
 * Versioned local guest progress. Never stores religious identity or chat history.
 * startingPoint is a learning focus, not a statement of belief.
 */
export const STORAGE_KEY = 'sabilo.progress';
export const SCHEMA_VERSION = 1 as const;

export const startingPointSchema = z.enum(['exploring', 'fresh', 'returning', 'practice', 'skipped']);
export type StartingPoint = z.infer<typeof startingPointSchema>;

const completionSchema = z.object({
  lessonId: z.string().min(1),
  lessonVersion: z.number().int().positive(),
  completedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'invalid date'),
  reviewDueAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'invalid date').optional(),
});
export type Completion = z.infer<typeof completionSchema>;

const preferencesSchema = z.object({
  textSize: z.enum(['default', 'large']),
  showTransliteration: z.boolean(),
  reduceMotion: z.boolean(),
});
export type Preferences = z.infer<typeof preferencesSchema>;

export const progressStateSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  anonymousId: z.string().min(1),
  startingPoint: startingPointSchema.nullable(),
  completions: z.record(z.string(), completionSchema),
  inProgressStep: z.record(z.string(), z.number().int().min(0)),
  preferences: preferencesSchema,
});
export type ProgressState = z.infer<typeof progressStateSchema>;

export const defaultPreferences: Preferences = { textSize: 'default', showTransliteration: true, reduceMotion: false };

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'guest-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function createDefaultState(): ProgressState {
  return { schemaVersion: SCHEMA_VERSION, anonymousId: newId(), startingPoint: null, completions: {}, inProgressStep: {}, preferences: { ...defaultPreferences } };
}

export function completionKey(lessonId: string, lessonVersion: number) { return lessonId + '@' + lessonVersion; }

export type LoadResult = { state: ProgressState; recoveredFromCorruption: boolean };

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
function getStorage(): StorageLike | null {
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}

/** Parses a raw string. Missing → fresh state; malformed/outdated → fresh state flagged as recovered. */
export function parseProgress(raw: string | null): LoadResult {
  if (raw === null || raw === '') return { state: createDefaultState(), recoveredFromCorruption: false };
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return { state: createDefaultState(), recoveredFromCorruption: true }; }
  const parsed = progressStateSchema.safeParse(json);
  if (parsed.success) return { state: parsed.data, recoveredFromCorruption: false };
  // Salvage valid parts where possible (e.g., one bad completion should not erase everything).
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>;
    const base = createDefaultState();
    if (typeof o.anonymousId === 'string' && o.anonymousId) base.anonymousId = o.anonymousId;
    const sp = startingPointSchema.nullable().safeParse(o.startingPoint);
    if (sp.success) base.startingPoint = sp.data;
    const pr = preferencesSchema.safeParse(o.preferences);
    if (pr.success) base.preferences = pr.data;
    if (o.completions && typeof o.completions === 'object') {
      for (const [k, v] of Object.entries(o.completions as Record<string, unknown>)) {
        const c = completionSchema.safeParse(v);
        if (c.success && k === completionKey(c.data.lessonId, c.data.lessonVersion)) base.completions[k] = c.data;
      }
    }
    if (o.inProgressStep && typeof o.inProgressStep === 'object') {
      for (const [k, v] of Object.entries(o.inProgressStep as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isInteger(v) && v >= 0) base.inProgressStep[k] = v;
      }
    }
    return { state: base, recoveredFromCorruption: true };
  }
  return { state: createDefaultState(), recoveredFromCorruption: true };
}

export function loadProgress(storage: StorageLike | null = getStorage()): LoadResult {
  if (!storage) return { state: createDefaultState(), recoveredFromCorruption: false };
  let raw: string | null = null;
  try { raw = storage.getItem(STORAGE_KEY); } catch { return { state: createDefaultState(), recoveredFromCorruption: true }; }
  return parseProgress(raw);
}

export function saveProgress(state: ProgressState, storage: StorageLike | null = getStorage()): boolean {
  if (!storage) return false;
  try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function clearProgress(storage: StorageLike | null = getStorage()) {
  try { storage?.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

/**
 * Idempotent merge for future account sync: union by lessonId+version,
 * keeping the latest completion. merge(merge(a,b),b) === merge(a,b).
 */
export function mergeGuestProgress(local: ProgressState, remote: ProgressState): ProgressState {
  const completions: Record<string, Completion> = { ...remote.completions };
  for (const [k, c] of Object.entries(local.completions)) {
    const r = completions[k];
    if (!r || Date.parse(c.completedAt) > Date.parse(r.completedAt)) completions[k] = c;
  }
  const inProgressStep: Record<string, number> = { ...remote.inProgressStep };
  for (const [k, v] of Object.entries(local.inProgressStep)) {
    inProgressStep[k] = Math.max(v, inProgressStep[k] ?? 0);
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    anonymousId: remote.anonymousId,
    startingPoint: local.startingPoint ?? remote.startingPoint,
    completions,
    inProgressStep,
    preferences: local.preferences,
  };
}
