import { createContext, useContext } from 'react';
import type { School } from '../content/guides/practice';
import type {
  GuestPreferences,
  GuestProgressStore,
  LessonProgressRecord,
  StartingPoint,
} from './storage';

export type { GuestPreferences, GuestProgressStore, LessonProgressRecord, StartingPoint };

export interface GuestContextValue {
  state: GuestProgressStore;
  /** Practice view choice for this app session; never written with guest progress. */
  school: School;
  chooseSchool: (school: School) => void;
  ready: boolean;
  recoveryNotice: string | null;
  effectiveReduceMotion: boolean;
  textMultiplier: number;
  dismissRecovery: () => void;
  choose: (point: StartingPoint, preferences?: Partial<GuestPreferences>) => Promise<void>;
  updatePreferences: (patch: Partial<GuestPreferences>) => Promise<void>;
  recordLessonStep: (
    lessonId: string,
    lessonVersion: number,
    stepIndex: number,
    selectedOptionId?: string,
  ) => Promise<void>;
  completeLesson: (
    lessonId: string,
    lessonVersion: number,
    finalStepIndex: number,
    selectedOptionId?: string,
  ) => Promise<void>;
  toggleRehearsedStep: (guideId: string, stepId: string) => Promise<void>;
  getLessonProgress: (lessonId: string, lessonVersion: number) => LessonProgressRecord | undefined;
  reset: (preservePreferences?: boolean) => Promise<void>;
}

export const GuestContext = createContext<GuestContextValue | null>(null);

export function useGuest(): GuestContextValue {
  const value = useContext(GuestContext);
  if (!value) throw new Error('useGuest must be inside GuestProvider');
  return value;
}
