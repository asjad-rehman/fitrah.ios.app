import { useCallback, useState } from 'react';
import { draftCatalog, type Lesson } from '../content';
import { Navigation, Notice, type NavDestination } from '../design/components';
import { AskView } from '../features/assistant';
import { JourneyView } from '../features/journey';
import { LessonPlayer } from '../features/lessons';
import {
  loadGuestPreferences,
  saveGuestPreferences,
  type GuestPreferences,
  type StartingPointOption,
} from '../features/onboarding';
import { PracticeView } from '../features/practice';
import { ProfileView } from '../features/profile';
import {
  clearGuestProgress,
  getLessonProgress,
  loadGuestProgress,
  toggleGuideStepProgress,
  upsertLessonProgress,
  type GuestProgressStore,
  type LessonProgressRecord,
} from '../features/progress';

/**
 * Root Sabilo PWA shell connecting guest onboarding, content publication gate,
 * lesson player, direct Practice & First Ramadan guides, Ask unavailable state,
 * and versioned local progress.
 */
export function App() {
  const [destination, setDestination] = useState<NavDestination>('journey');
  const [preferences, setPreferences] = useState<GuestPreferences>(() => loadGuestPreferences());
  const [progressResult, setProgressResult] = useState(() => loadGuestProgress());
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [selectedGuideId, setSelectedGuideId] = useState<string>('guide-wudu-basics');

  const progress: GuestProgressStore = progressResult.store;

  const handleChooseStartingPoint = useCallback((option: StartingPointOption) => {
    setPreferences((prev) =>
      saveGuestPreferences({
        ...prev,
        startingPoint: option.id,
        onboardingCompleted: true,
      }),
    );
    if (option.destination === 'practice') {
      if (option.practiceGuideId) {
        setSelectedGuideId(option.practiceGuideId);
      }
      setActiveLesson(null);
      setDestination('practice');
    }
  }, []);

  const handleToggleSandbox = useCallback((enabled: boolean) => {
    setPreferences((prev) =>
      saveGuestPreferences({
        ...prev,
        draftSandboxEnabled: enabled,
      }),
    );
    if (!enabled) {
      setActiveLesson(null);
    }
  }, []);

  const handleSaveLessonProgress = useCallback((record: LessonProgressRecord) => {
    setProgressResult((prev) => ({
      recoveryNotice: prev.recoveryNotice,
      store: upsertLessonProgress(prev.store, record),
    }));
  }, []);

  const handleToggleGuideStep = useCallback((guideId: string, stepId: string) => {
    setProgressResult((prev) => ({
      recoveryNotice: prev.recoveryNotice,
      store: toggleGuideStepProgress(prev.store, guideId, stepId),
    }));
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = clearGuestProgress();
    setProgressResult({ store: fresh, recoveryNotice: null });
    setActiveLesson(null);
  }, []);

  const handleNavigate = useCallback((next: NavDestination) => {
    setActiveLesson(null);
    setDestination(next);
  }, []);

  const handleOpenRamadanDirect = useCallback(() => {
    setSelectedGuideId('guide-first-ramadan');
    setActiveLesson(null);
    setDestination('practice');
  }, []);

  const activeLessonExercises = activeLesson
    ? draftCatalog.exercises.filter((ex) => activeLesson.exerciseIds.includes(ex.id))
    : [];
  const activeLessonSources = activeLesson
    ? draftCatalog.sources.filter((src) => activeLesson.sourceIds.includes(src.id))
    : [];

  return (
    <div className="min-h-dvh bg-[var(--color-canvas)] pb-24 text-[var(--color-ink)] md:pb-12">
      <a href="#main-content" className="sabilo-skip-link">
        Skip to main content
      </a>

      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/icons/sabilo-mark.svg"
              alt=""
              aria-hidden="true"
              className="h-10 w-10 rounded-[10px]"
            />
            <div>
              <p className="text-lg font-bold tracking-tight text-[var(--color-forest)]">Sabilo</p>
              <p className="text-xs text-[var(--color-muted)]">Learn Islam, one step at a time</p>
            </div>
          </div>

          <Navigation active={destination} onNavigate={handleNavigate} askAvailable={false} />
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-4xl space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
      >
        {progressResult.recoveryNotice ? (
          <Notice
            tone="warning"
            title="Local progress recovered"
            action={
              <button
                type="button"
                onClick={() => setProgressResult((prev) => ({ ...prev, recoveryNotice: null }))}
                className="min-h-[44px] text-sm font-semibold text-[var(--color-forest)] underline underline-offset-4"
              >
                Dismiss notice
              </button>
            }
          >
            {progressResult.recoveryNotice}
          </Notice>
        ) : null}

        {destination === 'journey' && activeLesson ? (
          <LessonPlayer
            lesson={activeLesson}
            exercises={activeLessonExercises}
            sources={activeLessonSources}
            initialProgress={getLessonProgress(progress, activeLesson.id, activeLesson.version)}
            onSaveProgress={handleSaveLessonProgress}
            onBack={() => setActiveLesson(null)}
          />
        ) : null}

        {destination === 'journey' && !activeLesson ? (
          <JourneyView
            catalog={draftCatalog}
            preferences={preferences}
            progress={progress}
            onChooseStartingPoint={handleChooseStartingPoint}
            onToggleSandbox={handleToggleSandbox}
            onOpenLesson={(lesson) => setActiveLesson(lesson)}
            onOpenPractice={() => setDestination('practice')}
            onOpenRamadan={handleOpenRamadanDirect}
          />
        ) : null}

        {destination === 'practice' ? (
          <PracticeView
            catalog={draftCatalog}
            preferences={preferences}
            progress={progress}
            selectedGuideId={selectedGuideId}
            onSelectGuide={setSelectedGuideId}
            onToggleStepRehearsed={handleToggleGuideStep}
            onToggleSandbox={handleToggleSandbox}
          />
        ) : null}

        {destination === 'ask' ? (
          <AskView
            onOpenJourney={() => setDestination('journey')}
            onOpenPractice={() => setDestination('practice')}
          />
        ) : null}

        {destination === 'profile' ? (
          <ProfileView
            preferences={preferences}
            progress={progress}
            onChooseStartingPoint={handleChooseStartingPoint}
            onToggleSandbox={handleToggleSandbox}
            onResetProgress={handleResetProgress}
          />
        ) : null}
      </main>
    </div>
  );
}
