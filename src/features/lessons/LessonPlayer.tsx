import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import type { Exercise, Lesson, SourceRecord } from '../../content';
import {
  Button,
  Card,
  Choice,
  Feedback,
  LessonStep,
  Notice,
  Progress,
  SourceCitation,
  type ChoiceState,
} from '../../design/components';
import type { LessonProgressRecord } from '../progress';

export interface LessonPlayerProps {
  lesson: Lesson;
  exercises: Exercise[];
  sources: SourceRecord[];
  initialProgress?: LessonProgressRecord;
  onSaveProgress: (record: LessonProgressRecord) => void;
  onBack: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

/**
 * Interactive micro-lesson player with step-level persistence, comprehension exercise,
 * gentle corrective feedback, and source attribution display.
 */
export function LessonPlayer({
  lesson,
  exercises,
  sources,
  initialProgress,
  onSaveProgress,
  onBack,
}: LessonPlayerProps) {
  const exercise = exercises[0];
  const exerciseStepIndex = lesson.steps.length;
  const totalPhases = lesson.steps.length + (exercise ? 1 : 0);

  const clampedInitialStep = Math.min(
    Math.max(initialProgress?.currentStepIndex ?? 0, 0),
    Math.max(totalPhases - 1, 0),
  );

  const [stepIndex, setStepIndex] = useState<number>(clampedInitialStep);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    initialProgress?.selectedOptionId ?? null,
  );
  const [checkedAnswer, setCheckedAnswer] = useState<boolean>(
    initialProgress?.status === 'completed' && Boolean(initialProgress?.selectedOptionId),
  );
  const [isCompleted, setIsCompleted] = useState<boolean>(initialProgress?.status === 'completed');

  const isOnExercise = Boolean(exercise && stepIndex === exerciseStepIndex);
  const currentLessonStep = !isOnExercise ? lesson.steps[stepIndex] : undefined;

  const persistProgress = (
    nextStepIndex: number,
    nextStatus: 'in_progress' | 'completed',
    nextSelectedOptionId?: string | null,
  ) => {
    const now = new Date();
    const reviewDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    onSaveProgress({
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      status: nextStatus,
      currentStepIndex: nextStepIndex,
      selectedOptionId: nextSelectedOptionId ?? selectedOptionId ?? undefined,
      updatedAt: now.toISOString(),
      completedAt:
        nextStatus === 'completed'
          ? (initialProgress?.completedAt ?? now.toISOString())
          : initialProgress?.completedAt,
      reviewDueAt:
        nextStatus === 'completed'
          ? (initialProgress?.reviewDueAt ?? reviewDate.toISOString())
          : initialProgress?.reviewDueAt,
    });
  };

  const handleGoToStep = (nextIndex: number) => {
    setStepIndex(nextIndex);
    persistProgress(nextIndex, isCompleted ? 'completed' : 'in_progress');
  };

  const handleSelectOption = (optionId: string) => {
    setSelectedOptionId(optionId);
    setCheckedAnswer(false);
    persistProgress(stepIndex, isCompleted ? 'completed' : 'in_progress', optionId);
  };

  const handleCheckAnswer = () => {
    if (!selectedOptionId || !exercise) return;
    setCheckedAnswer(true);
    const isCorrect = selectedOptionId === exercise.correctOptionId;
    if (isCorrect) {
      setIsCompleted(true);
      persistProgress(stepIndex, 'completed', selectedOptionId);
    } else {
      persistProgress(stepIndex, isCompleted ? 'completed' : 'in_progress', selectedOptionId);
    }
  };

  const handleCompleteWithoutExercise = () => {
    setIsCompleted(true);
    persistProgress(stepIndex, 'completed');
  };

  const handleReviewFromStart = () => {
    setStepIndex(0);
    setCheckedAnswer(false);
    persistProgress(0, isCompleted ? 'completed' : 'in_progress');
  };

  const selectedOption = exercise?.options.find((opt) => opt.id === selectedOptionId);
  const isSelectedCorrect = Boolean(
    checkedAnswer && exercise && selectedOptionId === exercise.correctOptionId,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          onClick={onBack}
        >
          Back to Journey
        </Button>

        {isCompleted ? (
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-success-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-forest)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Lesson completed
          </span>
        ) : null}
      </div>

      {lesson.status !== 'published' ? (
        <Notice tone="draft" title="Unreviewed Draft Fixture — Not Published Guidance">
          This lesson is a product-testing fixture (status: <code>{lesson.status}</code>). Its
          claims, translations, and citations have not yet received qualified human scholarly
          approval.
        </Notice>
      ) : null}

      <div className="sabilo-measure space-y-2">
        <h1 className="text-2xl font-bold text-[var(--color-forest)] sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="text-sm text-[var(--color-muted)] sm:text-base">
          Objective: {lesson.objective}
        </p>
        <Progress
          value={isCompleted && isOnExercise ? totalPhases : stepIndex + 1}
          max={totalPhases}
          label="Lesson progress"
          valueText={
            isOnExercise ? 'Check understanding' : `Step ${stepIndex + 1} of ${totalPhases}`
          }
          className="pt-2"
        />
      </div>

      {currentLessonStep ? (
        <LessonStep
          stepNumber={stepIndex + 1}
          totalSteps={lesson.steps.length}
          title={currentLessonStep.title}
          body={currentLessonStep.body}
          excerpt={currentLessonStep.excerpt}
          schoolNote={currentLessonStep.schoolNote}
        />
      ) : null}

      {isOnExercise && exercise ? (
        <Card padding="lg" className="sabilo-measure space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Check understanding
            </p>
            <h2 className="text-xl font-semibold text-[var(--color-forest)]">{exercise.prompt}</h2>
          </div>

          <div className="space-y-3" role="group" aria-label="Answer choices">
            {exercise.options.map((option, idx) => {
              let state: ChoiceState = 'default';
              if (checkedAnswer && selectedOptionId === option.id) {
                state = option.id === exercise.correctOptionId ? 'correct' : 'incorrect';
              } else if (selectedOptionId === option.id) {
                state = 'selected';
              }
              return (
                <Choice
                  key={option.id}
                  id={option.id}
                  indexLabel={OPTION_LETTERS[idx] ?? String(idx + 1)}
                  label={option.label}
                  hint={option.hint}
                  state={state}
                  onSelect={handleSelectOption}
                />
              );
            })}
          </div>

          {!checkedAnswer ? (
            <div className="flex flex-wrap gap-3">
              <Button disabled={!selectedOptionId} onClick={handleCheckAnswer}>
                Check understanding
              </Button>
            </div>
          ) : null}

          {checkedAnswer && selectedOption ? (
            <Feedback
              outcome={isSelectedCorrect ? 'correct' : 'needs_review'}
              title={isSelectedCorrect ? 'Clear understanding' : 'Let’s revisit that together'}
              explanation={selectedOption.feedback}
              takeaway={isSelectedCorrect ? exercise.takeaway : undefined}
            />
          ) : null}

          {checkedAnswer && !isSelectedCorrect ? (
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setCheckedAnswer(false);
                }}
              >
                Try another answer
              </Button>
              <Button variant="ghost" onClick={() => handleGoToStep(0)}>
                Re-read lesson steps
              </Button>
            </div>
          ) : null}

          {isCompleted ? (
            <Notice tone="success" title="Lesson saved to this device">
              You can refresh, return anytime to review, or continue exploring Sabilo.
              <div className="mt-3 flex flex-wrap gap-3">
                <Button onClick={onBack}>Return to Journey</Button>
                <Button
                  variant="secondary"
                  icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                  onClick={handleReviewFromStart}
                >
                  Review from step 1
                </Button>
              </div>
            </Notice>
          ) : null}
        </Card>
      ) : null}

      <div className="sabilo-measure flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="secondary"
          disabled={stepIndex === 0}
          icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          onClick={() => handleGoToStep(Math.max(0, stepIndex - 1))}
        >
          Previous
        </Button>

        {stepIndex < totalPhases - 1 ? (
          <Button
            onClick={() => handleGoToStep(stepIndex + 1)}
            icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            {stepIndex === lesson.steps.length - 1 && exercise ? 'Continue to check' : 'Next step'}
          </Button>
        ) : !exercise && !isCompleted ? (
          <Button onClick={handleCompleteWithoutExercise}>Mark complete</Button>
        ) : null}
      </div>

      <section aria-labelledby="sources-heading" className="sabilo-measure space-y-3 pt-2">
        <h2 id="sources-heading" className="text-lg font-semibold text-[var(--color-forest)]">
          Source records &amp; attribution
        </h2>
        <div className="space-y-3">
          {sources.map((src) => (
            <SourceCitation
              key={src.id}
              work={src.work}
              locator={src.locator}
              sourceType={src.type}
              translationAttribution={src.translationAttribution}
              license={src.license}
              url={src.url}
              verificationStatus={src.verificationStatus}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
