import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  clearProgress, completionKey, createDefaultState, loadProgress, saveProgress,
  type Completion, type Preferences, type ProgressState, type StartingPoint,
} from './storage';

type Ctx = {
  state: ProgressState;
  recoveredFromCorruption: boolean;
  dismissRecovery: () => void;
  setStartingPoint: (p: StartingPoint) => void;
  setStep: (lessonId: string, step: number) => void;
  completeLesson: (lessonId: string, version: number) => void;
  getCompletion: (lessonId: string, version: number) => Completion | undefined;
  updatePreferences: (p: Partial<Preferences>) => void;
  resetAll: () => void;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => loadProgress());
  const [state, setState] = useState<ProgressState>(initial.state);
  const [recovered, setRecovered] = useState(initial.recoveredFromCorruption);

  useEffect(() => { saveProgress(state); }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textSize = state.preferences.textSize;
    root.dataset.reduceMotion = String(state.preferences.reduceMotion);
  }, [state.preferences.textSize, state.preferences.reduceMotion]);

  const setStartingPoint = useCallback((p: StartingPoint) => setState((s) => ({ ...s, startingPoint: p })), []);
  const setStep = useCallback((lessonId: string, step: number) =>
    setState((s) => ({ ...s, inProgressStep: { ...s.inProgressStep, [lessonId]: step } })), []);
  const completeLesson = useCallback((lessonId: string, version: number) =>
    setState((s) => {
      const now = new Date();
      const due = new Date(now.getTime() + 7 * 86400000);
      const rest = { ...s.inProgressStep };
      delete rest[lessonId];
      return {
        ...s,
        inProgressStep: rest,
        completions: { ...s.completions, [completionKey(lessonId, version)]: { lessonId, lessonVersion: version, completedAt: now.toISOString(), reviewDueAt: due.toISOString() } },
      };
    }), []);
  const updatePreferences = useCallback((p: Partial<Preferences>) =>
    setState((s) => ({ ...s, preferences: { ...s.preferences, ...p } })), []);
  const resetAll = useCallback(() => {
    clearProgress();
    setState((s) => ({ ...createDefaultState(), preferences: s.preferences }));
    setRecovered(false);
  }, []);
  const getCompletion = useCallback((id: string, v: number) => state.completions[completionKey(id, v)], [state.completions]);

  const value = useMemo<Ctx>(() => ({
    state, recoveredFromCorruption: recovered, dismissRecovery: () => setRecovered(false),
    setStartingPoint, setStep, completeLesson, getCompletion, updatePreferences, resetAll,
  }), [state, recovered, setStartingPoint, setStep, completeLesson, getCompletion, updatePreferences, resetAll]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within ProgressProvider');
  return ctx;
}
