import { CheckCircle2, HelpCircle } from 'lucide-react';

export interface FeedbackProps {
  outcome: 'correct' | 'needs_review';
  title: string;
  explanation: string;
  takeaway?: string;
}

/**
 * Calm, non-shaming exercise feedback panel.
 */
export function Feedback({ outcome, title, explanation, takeaway }: FeedbackProps) {
  const isCorrect = outcome === 'correct';

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'rounded-[var(--radius-card)] border p-4 sm:p-5',
        isCorrect
          ? 'border-[var(--color-forest)] bg-[var(--color-success-soft)]'
          : 'border-[var(--color-gold)] bg-[var(--color-gold-soft)]',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        {isCorrect ? (
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-forest)]"
            aria-hidden="true"
          />
        ) : (
          <HelpCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-gold-ink)]"
            aria-hidden="true"
          />
        )}
        <div className="space-y-1.5">
          <p
            className={[
              'text-base font-semibold',
              isCorrect ? 'text-[var(--color-forest)]' : 'text-[var(--color-gold-ink)]',
            ].join(' ')}
          >
            {title}
          </p>
          <p className="text-sm leading-relaxed text-[var(--color-ink)] sm:text-base">
            {explanation}
          </p>
          {takeaway ? (
            <p className="text-sm font-medium text-[var(--color-forest)]">Takeaway: {takeaway}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
