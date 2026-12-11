import { CheckCircle2, Circle } from 'lucide-react';
import { Card } from './Card';

export interface GuideStepProps {
  stepNumber: number;
  title: string;
  instruction: string;
  arabic?: string;
  transliteration?: string;
  translation?: string;
  schoolScope?: string;
  rehearsed?: boolean;
  onToggleRehearsed?: () => void;
}

/**
 * Step card for direct Wudu, Salah, or Ramadan rehearsal with school-scope transparency.
 */
export function GuideStep({
  stepNumber,
  title,
  instruction,
  arabic,
  transliteration,
  translation,
  schoolScope,
  rehearsed = false,
  onToggleRehearsed,
}: GuideStepProps) {
  return (
    <Card tone={rehearsed ? 'accent' : 'default'} padding="md" className="sabilo-measure">
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-forest-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-forest)]">
              Step {stepNumber}
            </span>
            <h3 className="text-lg font-semibold text-[var(--color-forest)]">{title}</h3>
          </div>

          {onToggleRehearsed ? (
            <button
              type="button"
              aria-pressed={rehearsed}
              onClick={onToggleRehearsed}
              className={[
                'inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border px-3.5 py-2 text-sm font-semibold transition-colors',
                rehearsed
                  ? 'border-[var(--color-forest)] bg-[var(--color-success-soft)] text-[var(--color-forest)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-forest-soft)]',
              ].join(' ')}
            >
              {rehearsed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
              )}
              <span>{rehearsed ? 'Practiced' : 'Mark practiced'}</span>
            </button>
          ) : null}
        </div>

        <p className="text-base leading-relaxed text-[var(--color-ink)]">{instruction}</p>

        {arabic ? (
          <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)] p-4">
            <p className="sabilo-arabic text-right text-[var(--color-forest)]" dir="rtl" lang="ar">
              {arabic}
            </p>
            {transliteration ? (
              <p className="mt-1.5 text-sm italic text-[var(--color-muted)]">{transliteration}</p>
            ) : null}
            {translation ? (
              <p className="mt-1 text-sm text-[var(--color-ink)]">{translation}</p>
            ) : null}
          </div>
        ) : null}

        {schoolScope ? (
          <p className="text-xs leading-relaxed text-[var(--color-muted)]">
            <strong className="text-[var(--color-forest)]">School-specific note: </strong>
            {schoolScope}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
