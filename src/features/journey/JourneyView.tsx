import { Link } from 'wouter';
import { ArrowRight, ChevronDown, FlaskConical } from 'lucide-react';
import { Card, LinkButton, Notice, Progress, StatusBadge } from '@/components/sabilo';
import { useProgress } from '@/features/progress/ProgressContext';
import { lessonsForStage, previewLessons, publishedLessons, stages, TOTAL_CURRICULUM_LESSONS } from '@/content/fixtures';

const greetings: Record<string, string> = {
  exploring: 'Take your time. Look around.',
  fresh: 'A good place to begin is the beginning.',
  returning: 'Welcome back. Pick up where it feels right.',
  practice: 'Practice guides are always one tap away.',
  skipped: 'Your journey, at your own pace.',
};

export function JourneyView() {
  const { state, getCompletion } = useProgress();
  const lesson = previewLessons[0];
  const done = lesson ? getCompletion(lesson.id, lesson.version) : undefined;
  const step = lesson ? state.inProgressStep[lesson.id] : undefined;
  const totalSteps = lesson ? lesson.steps.length + 1 : 0;
  const previewDone = previewLessons.filter((l) => getCompletion(l.id, l.version)).length;

  return (
    <div className="space-y-12">
      <header className="rise">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Your journey</p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-tight text-forest sm:text-[2.8rem]">{greetings[state.startingPoint ?? 'skipped']}</h1>
      </header>

      {lesson && (
        <section aria-labelledby="next-step" className="rise delay-1 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card tone="forest" className="relative overflow-hidden">
            <svg aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-48 opacity-[0.12]" viewBox="0 0 64 64">
              <rect x="12" y="12" width="40" height="40" fill="none" stroke="#F8F5ED" strokeWidth="1" />
              <rect x="12" y="12" width="40" height="40" fill="none" stroke="#F8F5ED" strokeWidth="1" transform="rotate(45 32 32)" />
            </svg>
            <p id="next-step" className="text-sm font-semibold uppercase tracking-[0.16em] text-canvas/80">
              {done ? 'Next step' : step !== undefined ? 'Continue' : 'Start here'}
            </p>
            {done ? (
              <>
                <h2 className="mt-2 font-display text-2xl leading-snug">Explore the practice guides</h2>
                <p className="mt-2 text-canvas/90">You finished the preview lesson. Wudu, Salah, and First Ramadan are open to you any time.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <LinkButton href="/practice" variant="secondary" className="border-canvas bg-canvas" data-testid="button-next-practice">Open Practice <ArrowRight aria-hidden className="size-4" /></LinkButton>
                  <LinkButton href={'/lesson/' + lesson.slug} variant="text" className="text-canvas" data-testid="button-review-lesson">Review lesson</LinkButton>
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-2 font-display text-2xl leading-snug">{lesson.title}</h2>
                <p className="mt-2 text-canvas/90">{lesson.objective}</p>
                {step !== undefined && <Progress tone="dark" className="mt-5" label="Lesson position" value={step} max={totalSteps} valueText={'Step ' + (step + 1) + ' of ' + totalSteps} />}
                <div className="mt-6">
                  <LinkButton href={'/lesson/' + lesson.slug} variant="secondary" className="border-canvas bg-canvas" data-testid="button-continue-lesson">
                    {step !== undefined ? 'Resume lesson' : 'Begin lesson'} <ArrowRight aria-hidden className="size-4" />
                  </LinkButton>
                </div>
              </>
            )}
          </Card>
          <Card className="flex flex-col justify-between gap-6">
            <div>
              <h2 className="font-display text-xl text-forest">Learning progress</h2>
              <p className="mt-1 text-sm text-muted">Saved on this device only.</p>
            </div>
            <Progress label="Preview lessons" value={previewDone} max={previewLessons.length} />
            <Progress label="Reviewed curriculum" value={publishedLessons.length} max={TOTAL_CURRICULUM_LESSONS} valueText={publishedLessons.length + ' of ' + TOTAL_CURRICULUM_LESSONS + ' published'} />
            <Link href="/profile" className="text-sm font-semibold text-forest underline underline-offset-4" data-testid="link-change-focus">Change starting focus</Link>
          </Card>
        </section>
      )}

      <section aria-labelledby="preview-lane" className="rise delay-2 space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical aria-hidden className="size-5 text-gold" />
          <h2 id="preview-lane" className="font-display text-2xl text-forest">Development preview</h2>
        </div>
        <Notice tone="preview" title="This lesson is a development fixture" data-testid="notice-dev-fixture">
          It shows how Sabilo lessons work. It is a draft awaiting qualified scholarly review and is not presented as religious guidance.
        </Notice>
        {previewLessons.map((l) => {
          const c = getCompletion(l.id, l.version);
          return (
            <Link key={l.id} href={'/lesson/' + l.slug} data-testid={'card-preview-lesson-' + l.slug}
              className="group flex items-center justify-between gap-4 rounded-card border border-border bg-surface p-5 transition-colors hover:border-forest/40">
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2"><StatusBadge status="preview" />{c && <StatusBadge status="complete" />}</div>
                <p className="mt-2 font-semibold text-forest">{l.title}</p>
                <p className="text-sm text-muted">{l.steps.length} steps, 1 check · about {l.estimatedMinutes} minutes</p>
              </div>
              <ArrowRight aria-hidden className="size-5 shrink-0 text-forest transition-transform group-hover:translate-x-1" />
            </Link>
          );
        })}
      </section>

      <section aria-labelledby="curriculum" className="space-y-4">
        <div>
          <h2 id="curriculum" className="font-display text-2xl text-forest">The six stages</h2>
          <p className="measure mt-1 text-muted">The full curriculum is drafted. Each lesson opens once a qualified reviewer approves it, and not before.</p>
        </div>
        <ol className="space-y-3">
          {stages.map((s) => {
            const lessons = lessonsForStage(s.id);
            return (
              <li key={s.id}>
                <details className="group rounded-card border border-border bg-surface" data-testid={'stage-' + s.slug}>
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 rounded-card p-5 [&::-webkit-details-marker]:hidden">
                    <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/60 font-display text-lg text-forest">{s.order}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl text-forest">{s.title}</span>
                      <span className="block text-sm text-muted">{s.summary}</span>
                    </span>
                    <ChevronDown aria-hidden className="size-5 shrink-0 text-forest transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="border-t border-border px-5 py-2">
                    {lessons.map((l) => (
                      <li key={l.id} className="border-b border-border/70 last:border-0">
                        <Link href={'/lesson/' + l.slug} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2 hover:text-forest" data-testid={'link-lesson-' + l.slug}>
                          <span className="text-ink">{l.title}</span>
                          <StatusBadge status="pending" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
