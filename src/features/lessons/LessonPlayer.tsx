import { useEffect, useRef } from 'react';
import { Link, useParams } from 'wouter';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Button, Card, LessonStep, LinkButton, Notice, StatusBadge, StepDots } from '@/components/sabilo';
import { getExercise, getLessonBySlug, stages } from '@/content/fixtures';
import { isPubliclyPublished } from '@/content/schema';
import { useProgress } from '@/features/progress/ProgressContext';
import { ExerciseView } from './ExerciseView';
import { CompletionSummary } from './CompletionSummary';

export function LessonPlayer() {
  const { slug = '' } = useParams<{ slug: string }>();
  const lesson = getLessonBySlug(slug);
  const { state, setStep, completeLesson, getCompletion } = useProgress();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const stored = lesson ? state.inProgressStep[lesson.id] : undefined;
  const completion = lesson ? getCompletion(lesson.id, lesson.version) : undefined;
  const totalPositions = lesson ? lesson.steps.length + 1 : 0;
  const position = stored !== undefined ? Math.min(stored, totalPositions - 1) : completion ? 'complete' : 0;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0 });
    headingRef.current?.focus();
  }, [position]);

  if (!lesson) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-2xl text-forest">We couldn’t find that lesson</h1>
        <p className="mt-2 text-ink">The link may be outdated, or the lesson may have been withdrawn.</p>
        <LinkButton href="/" className="mt-6" data-testid="button-back-journey">Back to Journey</LinkButton>
      </Card>
    );
  }

  const canShow = isPubliclyPublished(lesson) || lesson.isDevelopmentFixture;
  const stage = stages.find((s) => s.id === lesson.stageId);

  if (!canShow) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold text-forest" data-testid="link-back-journey"><ArrowLeft aria-hidden className="size-4" /> Journey</Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Stage {stage?.order} · {stage?.title}</p>
          <h1 className="mt-2 font-display text-[2.2rem] leading-tight text-forest">{lesson.title}</h1>
          <div className="mt-3"><StatusBadge status="pending" /></div>
        </div>
        <Notice tone="review" title="Pending scholarly review" data-testid="notice-pending-review">
          This lesson is drafted but has not yet been checked by a qualified reviewer. Sabilo will not show its religious content until that review is recorded.
        </Notice>
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/" data-testid="button-back-journey">Back to Journey</LinkButton>
          <LinkButton href="/practice" variant="secondary" data-testid="button-open-practice">Open Practice</LinkButton>
        </div>
      </div>
    );
  }

  const exercise = lesson.exerciseIds[0] ? getExercise(lesson.exerciseIds[0]) : undefined;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link href="/" aria-label="Leave lesson and return to Journey" className="inline-flex size-11 items-center justify-center rounded-control text-forest hover:bg-sage" data-testid="button-exit-lesson">
          <X aria-hidden className="size-5" />
        </Link>
        {position !== 'complete' && <StepDots current={position} total={totalPositions} />}
        <span className="w-11" aria-hidden />
      </div>

      {lesson.isDevelopmentFixture && position !== 'complete' && (
        <Notice tone="preview" title="Development preview fixture" className="measure mb-8" data-testid="notice-lesson-fixture">
          A draft lesson awaiting qualified scholarly review. It explains how Sabilo works and is not religious guidance.
        </Notice>
      )}

      {position === 'complete' && completion ? (
        <CompletionSummary lesson={lesson} completion={completion} onReview={() => setStep(lesson.id, 0)} />
      ) : position === 'complete' ? null : position < lesson.steps.length ? (
        <>
          <LessonStep key={lesson.steps[position].id} ref={headingRef} step={lesson.steps[position]} index={position} total={lesson.steps.length} showTransliteration={state.preferences.showTransliteration} />
          <div className="measure mt-10 flex items-center justify-between gap-3 border-t border-border pt-6">
            <Button variant="secondary" disabled={position === 0} onClick={() => setStep(lesson.id, position - 1)} data-testid="button-prev-step">
              <ArrowLeft aria-hidden className="size-4" /> Back
            </Button>
            <Button onClick={() => setStep(lesson.id, position + 1)} data-testid="button-next-step">
              {position === lesson.steps.length - 1 ? 'Check understanding' : 'Continue'} <ArrowRight aria-hidden className="size-4" />
            </Button>
          </div>
        </>
      ) : exercise ? (
        <>
          <ExerciseView key={exercise.id} exercise={exercise} onComplete={() => completeLesson(lesson.id, lesson.version)} />
          <div className="measure mt-4">
            <Button variant="text" onClick={() => setStep(lesson.id, position - 1)} data-testid="button-back-to-reading"><ArrowLeft aria-hidden className="size-4" /> Back to reading</Button>
          </div>
        </>
      ) : (
        <Notice tone="error" title="Exercise unavailable" action={<Button onClick={() => completeLesson(lesson.id, lesson.version)}>Finish without check</Button>}>
          The check for this lesson could not be loaded.
        </Notice>
      )}
    </div>
  );
}
