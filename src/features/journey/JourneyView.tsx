import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Clock, FlaskConical } from 'lucide-react';
import type { ContentCatalog, Lesson } from '../../content';
import { getDraftSandboxCatalog, getPublishedCatalog } from '../../content';
import { Button, Card, Notice, Progress } from '../../design/components';
import {
  OnboardingCard,
  STARTING_POINT_OPTIONS,
  type GuestPreferences,
  type StartingPointOption,
} from '../onboarding';
import { getLessonProgress, type GuestProgressStore } from '../progress';
import { RamadanPathwayCard } from '../ramadan';

export interface JourneyViewProps {
  catalog: ContentCatalog;
  preferences: GuestPreferences;
  progress: GuestProgressStore;
  onChooseStartingPoint: (option: StartingPointOption) => void;
  onToggleSandbox: (enabled: boolean) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onOpenPractice: () => void;
  onOpenRamadan: () => void;
}

/**
 * Learning journey view enforcing the publication gate on authoritative public views
 * while supporting an explicitly labeled Draft Review Sandbox for testing and scholarly review.
 */
export function JourneyView({
  catalog,
  preferences,
  progress,
  onChooseStartingPoint,
  onToggleSandbox,
  onOpenLesson,
  onOpenPractice,
  onOpenRamadan,
}: JourneyViewProps) {
  const publicCatalog = getPublishedCatalog(catalog);
  const sandboxCatalog = getDraftSandboxCatalog(catalog);
  const activeView = preferences.draftSandboxEnabled ? sandboxCatalog : publicCatalog;
  const selectedStartLabel = STARTING_POINT_OPTIONS.find(
    (o) => o.id === preferences.startingPoint,
  )?.title;
  const featuredLesson = activeView.lessons[0];
  const featuredProgress = featuredLesson
    ? getLessonProgress(progress, featuredLesson.id, featuredLesson.version)
    : undefined;
  const completedCount = activeView.lessons.filter(
    (lesson) => getLessonProgress(progress, lesson.id, lesson.version)?.status === 'completed',
  ).length;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="sabilo-display text-3xl text-[var(--color-forest)] sm:text-4xl">
          Your learning journey
        </h1>
        <p className="sabilo-measure text-base text-[var(--color-muted)]">
          Six calm stages from core foundations to everyday life. Move at your own pace—no account,
          religious declaration, or stage lockouts for urgent practice.
        </p>
      </div>

      {!preferences.onboardingCompleted ? (
        <OnboardingCard selected={preferences.startingPoint} onChoose={onChooseStartingPoint} />
      ) : (
        <Card
          tone="subtle"
          padding="sm"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-[var(--color-ink)]">
            <span className="font-semibold text-[var(--color-forest)]">Current focus: </span>
            {selectedStartLabel ?? 'Exploring & curious'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={onOpenPractice}>
              Direct Practice Guides
            </Button>
          </div>
        </Card>
      )}

      {!preferences.draftSandboxEnabled && publicCatalog.lessons.length === 0 ? (
        <Notice
          tone="warning"
          title="Authoritative lessons awaiting qualified human review"
          action={
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                icon={<FlaskConical className="h-4 w-4" aria-hidden="true" />}
                onClick={() => onToggleSandbox(true)}
              >
                Open Draft Review Sandbox
              </Button>
              <Button variant="ghost" onClick={onOpenPractice}>
                View Practice Status
              </Button>
            </div>
          }
        >
          Sabilo excludes unreviewed drafts from public religious guidance. The curriculum roadmap
          below shows the six planned stages; open the non-authoritative Draft Review Sandbox to
          test the interactive lesson flow, progress resume, and rehearsal UI.
        </Notice>
      ) : null}

      {preferences.draftSandboxEnabled ? (
        <Notice
          tone="draft"
          title="Draft Review Sandbox active — unreviewed fixtures only"
          action={
            <Button size="sm" variant="secondary" onClick={() => onToggleSandbox(false)}>
              Exit Draft Sandbox
            </Button>
          }
        >
          Draft lessons below are for product testing and scholarly review. They are excluded from
          published public guidance until qualified human approval is recorded.
        </Notice>
      ) : null}

      <section aria-label="Your next step" className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card
          padding="lg"
          style={{ backgroundColor: 'var(--color-forest)', color: 'var(--color-surface)' }}
          className="relative overflow-hidden border-[var(--color-forest)]"
        >
          <svg
            viewBox="0 0 64 64"
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 opacity-10"
          >
            <rect x="12" y="12" width="40" height="40" fill="none" stroke="currentColor" />
            <rect
              x="12"
              y="12"
              width="40"
              height="40"
              fill="none"
              stroke="currentColor"
              transform="rotate(45 32 32)"
            />
          </svg>
          <div className="relative space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-surface)]/80">
              {featuredLesson ? 'Development preview' : 'Your next step'}
            </p>
            <h2 className="sabilo-display text-2xl text-[var(--color-surface)] sm:text-3xl">
              {featuredLesson ? featuredLesson.title : 'Begin at your own pace'}
            </h2>
            <p className="max-w-[55ch] text-sm leading-relaxed text-[var(--color-surface)]/90 sm:text-base">
              {featuredLesson
                ? 'Try the lesson flow in the clearly labeled Draft Review Sandbox. This content has not passed scholarly review.'
                : 'Explore the six-stage roadmap, or see which practice guides are awaiting review.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {featuredLesson ? (
                <Button variant="secondary" onClick={() => onOpenLesson(featuredLesson)}>
                  {featuredProgress?.status === 'completed'
                    ? 'Revisit preview'
                    : featuredProgress
                      ? 'Continue preview'
                      : 'Open preview'}
                </Button>
              ) : (
                <Button variant="secondary" onClick={onOpenPractice}>
                  View Practice status
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between gap-5">
          <div>
            <h2 className="sabilo-display text-xl text-[var(--color-forest)]">Learning progress</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">Saved on this device only.</p>
          </div>
          <Progress
            value={completedCount}
            max={Math.max(activeView.lessons.length, 1)}
            label={preferences.draftSandboxEnabled ? 'Draft preview lessons' : 'Published lessons'}
            valueText={`${completedCount} of ${activeView.lessons.length} completed`}
          />
          <p className="text-sm text-[var(--color-muted)]">
            {publicCatalog.lessons.length} reviewed lessons available
          </p>
        </Card>
      </section>

      <div className="sabilo-ornament" aria-hidden="true">
        <span className="text-xs">✦</span>
      </div>

      <RamadanPathwayCard onOpenRamadan={onOpenRamadan} />

      <div className="space-y-4">
        <div>
          <h2 className="sabilo-display text-2xl text-[var(--color-forest)]">The six stages</h2>
          <p className="text-sm text-[var(--color-muted)]">
            Explore the roadmap. Lessons appear as guidance only after qualified review.
          </p>
        </div>
        {activeView.stages.map((stage) => {
          const stageLessons = activeView.lessons.filter((l) => l.stageId === stage.id);

          return (
            <details
              key={stage.id}
              open={stage.order === 1 && preferences.draftSandboxEnabled}
              className="group rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
            >
              <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-4 p-5 marker:hidden sm:p-6 [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden="true"
                  className="sabilo-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--color-gold)] text-lg text-[var(--color-forest)]"
                >
                  {stage.order}
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                    Stage {stage.order} of {activeView.stages.length}
                  </span>
                  <span className="sabilo-display block text-xl text-[var(--color-forest)]">
                    {stage.title}
                  </span>
                  <span className="sabilo-measure block text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
                    {stage.summary}
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-[var(--color-forest)] transition-transform group-open:rotate-180"
                />
              </summary>

              <div className="space-y-4 border-t border-[var(--color-border)] p-5 sm:p-6">
                {stageLessons.length > 0 ? (
                  <div className="space-y-3">
                    {stageLessons.map((lesson) => {
                      const record = getLessonProgress(progress, lesson.id, lesson.version);
                      const isDone = record?.status === 'completed';
                      const isInProgress = record?.status === 'in_progress';

                      return (
                        <div
                          key={lesson.id}
                          className="flex flex-col justify-between gap-4 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 sm:flex-row sm:items-center"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-forest)]">
                                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                Lesson v{lesson.version}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs text-[var(--color-muted)]">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {lesson.durationMinutes} min
                              </span>
                              {lesson.status !== 'published' ? (
                                <span className="rounded-[var(--radius-pill)] bg-[var(--color-gold-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-gold-ink)]">
                                  Draft Fixture
                                </span>
                              ) : null}
                              {isDone ? (
                                <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--color-success-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-forest)]">
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  Completed
                                </span>
                              ) : isInProgress && record ? (
                                <span className="rounded-[var(--radius-pill)] bg-[var(--color-info-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-info-ink)]">
                                  Step {record.currentStepIndex + 1} saved
                                </span>
                              ) : null}
                            </div>
                            <h3 className="text-lg font-semibold text-[var(--color-forest)]">
                              {lesson.title}
                            </h3>
                            <p className="text-sm text-[var(--color-muted)]">{lesson.objective}</p>
                          </div>

                          <Button
                            onClick={() => onOpenLesson(lesson)}
                            icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                            className="shrink-0"
                          >
                            {isDone
                              ? 'Review lesson'
                              : isInProgress
                                ? 'Resume lesson'
                                : 'Start lesson'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--color-border)] bg-[var(--color-canvas)]/70 p-3.5 text-sm text-[var(--color-muted)]">
                    <span className="font-medium text-[var(--color-ink)]">Planned modules: </span>
                    {stage.moduleTitles.join(' • ')}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
