import { ArrowRight, RotateCcw } from 'lucide-react';
import { Button, Card, Emblem, LinkButton, Progress } from '@/components/sabilo';
import type { Lesson } from '@/content/schema';
import type { Completion } from '@/features/progress/storage';
import { previewLessons, publishedLessons, TOTAL_CURRICULUM_LESSONS } from '@/content/fixtures';
import { useProgress } from '@/features/progress/ProgressContext';

const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

export function CompletionSummary({ lesson, completion, onReview }: { lesson: Lesson; completion: Completion; onReview: () => void }) {
  const { getCompletion } = useProgress();
  const done = previewLessons.filter((l) => getCompletion(l.id, l.version)).length;
  return (
    <div className="measure mx-auto space-y-6 text-center sm:text-left">
      <div className="rise flex flex-col items-center gap-4 sm:items-start">
        <Emblem size={52} />
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Lesson complete</p>
        <h2 className="font-display text-[2.2rem] leading-tight text-forest" tabIndex={-1} data-testid="text-lesson-complete">Well done. That’s one step.</h2>
        <p className="text-lg text-ink">You finished “{lesson.title}” on {fmt(completion.completedAt)}.</p>
      </div>
      <Card className="rise delay-1 space-y-5 text-left">
        <Progress label="Preview lessons completed" value={done} max={previewLessons.length} />
        <Progress label="Reviewed curriculum available" value={publishedLessons.length} max={TOTAL_CURRICULUM_LESSONS} valueText={publishedLessons.length + ' of ' + TOTAL_CURRICULUM_LESSONS + ' published'} />
        {completion.reviewDueAt && <p className="text-sm text-muted">Optional refresher suggested around {fmt(completion.reviewDueAt)}. No pressure, and no streaks.</p>}
      </Card>
      <Card tone="parchment" className="rise delay-2 text-left">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Next step</p>
        <p className="mt-1 font-display text-xl text-forest">Visit the practice guides</p>
        <p className="mt-1 text-ink">See how Wudu, Salah, and First Ramadan will be laid out, and what is waiting on review.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <LinkButton href="/practice" data-testid="button-goto-practice">Open Practice <ArrowRight aria-hidden className="size-4" /></LinkButton>
          <LinkButton href="/" variant="secondary" data-testid="button-goto-journey">Back to Journey</LinkButton>
          <Button variant="text" onClick={onReview} data-testid="button-review-again"><RotateCcw aria-hidden className="size-4" /> Read again</Button>
        </div>
      </Card>
    </div>
  );
}
