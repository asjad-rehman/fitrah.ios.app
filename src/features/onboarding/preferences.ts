import { z } from 'zod';

export const PREFERENCES_STORAGE_KEY = 'sabilo.guest_preferences.v1';

export const StartingPointSchema = z.enum([
  'exploring',
  'new_muslim',
  'returning',
  'ramadan',
  'direct_practice',
]);

export type StartingPoint = z.infer<typeof StartingPointSchema>;

export const GuestPreferencesSchema = z.object({
  schemaVersion: z.literal(1),
  startingPoint: StartingPointSchema.nullable(),
  onboardingCompleted: z.boolean(),
  draftSandboxEnabled: z.boolean(),
  updatedAt: z.string().datetime(),
});

export type GuestPreferences = z.infer<typeof GuestPreferencesSchema>;

export interface StartingPointOption {
  id: StartingPoint;
  title: string;
  description: string;
  destination: 'journey' | 'practice';
  practiceGuideId?: string;
}

export const STARTING_POINT_OPTIONS: StartingPointOption[] = [
  {
    id: 'exploring',
    title: 'Exploring & curious',
    description: 'Start at the beginning with calm, clear foundations and zero assumptions.',
    destination: 'journey',
  },
  {
    id: 'new_muslim',
    title: 'Newly practicing',
    description: 'Walk through core ideas step by step while keeping prayer guides close.',
    destination: 'journey',
  },
  {
    id: 'returning',
    title: 'Returning at my own pace',
    description: 'Refresh essential concepts calmly or jump straight to practical rehearsal.',
    destination: 'journey',
  },
  {
    id: 'ramadan',
    title: 'Preparing for a first Ramadan',
    description: 'Go directly to the First Ramadan pathway without unlocking earlier stages.',
    destination: 'practice',
    practiceGuideId: 'guide-first-ramadan',
  },
  {
    id: 'direct_practice',
    title: 'Open Wudu or Prayer guide',
    description: 'Jump straight to guided wudu and two-rakah prayer rehearsal right away.',
    destination: 'practice',
    practiceGuideId: 'guide-wudu-basics',
  },
];

export function createDefaultPreferences(): GuestPreferences {
  return {
    schemaVersion: 1,
    startingPoint: null,
    onboardingCompleted: false,
    draftSandboxEnabled: false,
    updatedAt: new Date().toISOString(),
  };
}

export function loadGuestPreferences(storage?: Storage): GuestPreferences {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return createDefaultPreferences();

  const raw = target.getItem(PREFERENCES_STORAGE_KEY);
  if (!raw) return createDefaultPreferences();

  try {
    const parsed = GuestPreferencesSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    // Fall through to clean reset
  }

  const reset = createDefaultPreferences();
  target.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(reset));
  return reset;
}

export function saveGuestPreferences(prefs: GuestPreferences, storage?: Storage): GuestPreferences {
  const validated = GuestPreferencesSchema.parse({
    ...prefs,
    updatedAt: new Date().toISOString(),
  });
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (target) {
    target.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(validated));
  }
  return validated;
}
