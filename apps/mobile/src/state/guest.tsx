import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AccessibilityInfo } from 'react-native';
import type { School } from '../content/guides/practice';
import { GuestContext, type GuestContextValue } from './guest-context';
import {
  createEmptyGuestStore,
  createSerializedProgressWriter,
  getLessonRecord,
  loadGuestProgress,
  toggleGuideStep,
  upsertLessonRecord,
  type GuestPreferences,
  type GuestProgressStore,
  type StartingPoint,
} from './storage';

export function GuestProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<GuestProgressStore>(createEmptyGuestStore);
  const [ready, setReady] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);
  const [school, chooseSchool] = useState<School>('hanafi');
  const stateRef = useRef<GuestProgressStore>(state);
  stateRef.current = state;

  const writerRef = useRef(createSerializedProgressWriter(AsyncStorage));

  useEffect(() => {
    let mounted = true;
    loadGuestProgress(AsyncStorage)
      .then((res) => {
        if (!mounted) return;
        stateRef.current = res.store;
        setState(res.store);
        setRecoveryNotice(res.recoveryNotice);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setSystemReduceMotion(enabled);
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (mounted) setSystemReduceMotion(enabled);
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const persist = useCallback(async (next: GuestProgressStore) => {
    const stamped: GuestProgressStore = {
      ...next,
      updatedAt: next.updatedAt ?? new Date().toISOString(),
    };
    stateRef.current = stamped;
    setState(stamped);
    await writerRef.current.enqueue(stamped);
  }, []);

  const choose = useCallback(
    async (point: StartingPoint, preferences?: Partial<GuestPreferences>) => {
      await persist({
        ...stateRef.current,
        startingPoint: point,
        preferences: { ...stateRef.current.preferences, ...preferences },
        updatedAt: new Date().toISOString(),
      });
    },
    [persist],
  );

  const updatePreferences = useCallback(
    async (patch: Partial<GuestPreferences>) => {
      await persist({
        ...stateRef.current,
        preferences: { ...stateRef.current.preferences, ...patch },
        updatedAt: new Date().toISOString(),
      });
    },
    [persist],
  );

  const recordLessonStep = useCallback(
    async (
      lessonId: string,
      lessonVersion: number,
      stepIndex: number,
      selectedOptionId?: string,
    ) => {
      const existing = getLessonRecord(stateRef.current, lessonId, lessonVersion);
      const now = new Date().toISOString();
      const next = upsertLessonRecord(stateRef.current, {
        lessonId,
        lessonVersion,
        status: existing?.status === 'completed' ? 'completed' : 'in_progress',
        currentStepIndex: Math.max(0, stepIndex),
        selectedOptionId: selectedOptionId ?? existing?.selectedOptionId,
        updatedAt: now,
        completedAt: existing?.completedAt,
        reviewDueAt: existing?.reviewDueAt,
      });
      await persist(next);
    },
    [persist],
  );

  const completeLesson = useCallback(
    async (
      lessonId: string,
      lessonVersion: number,
      finalStepIndex: number,
      selectedOptionId?: string,
    ) => {
      const now = new Date();
      const reviewDue = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const next = upsertLessonRecord(stateRef.current, {
        lessonId,
        lessonVersion,
        status: 'completed',
        currentStepIndex: Math.max(0, finalStepIndex),
        selectedOptionId,
        updatedAt: now.toISOString(),
        completedAt: now.toISOString(),
        reviewDueAt: reviewDue.toISOString(),
      });
      await persist(next);
    },
    [persist],
  );

  const toggleRehearsedStep = useCallback(
    async (guideId: string, stepId: string) => {
      const next = toggleGuideStep(stateRef.current, guideId, stepId);
      await persist(next);
    },
    [persist],
  );

  const getLessonProgress = useCallback(
    (lessonId: string, lessonVersion: number) => getLessonRecord(state, lessonId, lessonVersion),
    [state],
  );

  const reset = useCallback(async (preservePreferences = true) => {
    const fresh = await writerRef.current.reset(
      preservePreferences ? stateRef.current.preferences : undefined,
    );
    stateRef.current = fresh;
    setState(fresh);
    setRecoveryNotice(null);
  }, []);

  const dismissRecovery = useCallback(() => setRecoveryNotice(null), []);

  const effectiveReduceMotion = systemReduceMotion || state.preferences.reduceMotion;
  const textMultiplier = state.preferences.textScale === 'large' ? 1.15 : 1;

  const value = useMemo<GuestContextValue>(
    () => ({
      state,
      school,
      chooseSchool,
      ready,
      recoveryNotice,
      effectiveReduceMotion,
      textMultiplier,
      dismissRecovery,
      choose,
      updatePreferences,
      recordLessonStep,
      completeLesson,
      toggleRehearsedStep,
      getLessonProgress,
      reset,
    }),
    [
      state,
      school,
      ready,
      recoveryNotice,
      effectiveReduceMotion,
      textMultiplier,
      dismissRecovery,
      choose,
      updatePreferences,
      recordLessonStep,
      completeLesson,
      toggleRehearsedStep,
      getLessonProgress,
      reset,
    ],
  );

  return <GuestContext.Provider value={value}>{children}</GuestContext.Provider>;
}
