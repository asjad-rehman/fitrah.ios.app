import { Card } from './Card';

export interface ArabicExcerpt {
  arabic: string;
  transliteration?: string;
  translation: string;
  label: string;
}

export interface LessonStepProps {
  stepNumber: number;
  totalSteps: number;
  title: string;
  body: string[];
  excerpt?: ArabicExcerpt;
  schoolNote?: string;
}

/**
 * Structured micro-lesson step separating primary quotations (with RTL Arabic) from explanation.
 */
export function LessonStep({
  stepNumber,
  totalSteps,
  title,
  body,
  excerpt,
  schoolNote,
}: LessonStepProps) {
  return (
    <Card padding="lg" className="sabilo-measure">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
          Step {stepNumber} of {totalSteps}
        </p>
        <h2 className="text-xl font-semibold text-[var(--color-forest)] sm:text-2xl">{title}</h2>

        {excerpt ? (
          <figure className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4 sm:p-5">
            <figcaption className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              {excerpt.label}
            </figcaption>
            <p className="sabilo-arabic text-right text-[var(--color-forest)]" dir="rtl" lang="ar">
              {excerpt.arabic}
            </p>
            {excerpt.transliteration ? (
              <p className="mt-2 text-sm italic text-[var(--color-muted)]">
                {excerpt.transliteration}
              </p>
            ) : null}
            <p className="mt-2 text-base text-[var(--color-ink)]">{excerpt.translation}</p>
          </figure>
        ) : null}

        <div className="space-y-3 text-base leading-relaxed text-[var(--color-ink)]">
          {body.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {schoolNote ? (
          <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3 text-sm text-[var(--color-ink)]">
            <span className="font-semibold text-[var(--color-forest)]">Scope & differences: </span>
            {schoolNote}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
