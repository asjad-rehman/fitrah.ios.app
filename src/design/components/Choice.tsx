import { CheckCircle2, Circle, XCircle } from 'lucide-react';

export type ChoiceState = 'default' | 'selected' | 'correct' | 'incorrect';

export interface ChoiceProps {
  id: string;
  label: string;
  hint?: string;
  indexLabel?: string;
  state?: ChoiceState;
  disabled?: boolean;
  onSelect: (id: string) => void;
}

const stateClasses: Record<ChoiceState, string> = {
  default:
    'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-forest)] hover:bg-[var(--color-forest-soft)]',
  selected: 'bg-[var(--color-forest-soft)] border-[var(--color-forest)] text-[var(--color-forest)]',
  correct: 'bg-[var(--color-success-soft)] border-[var(--color-forest)] text-[var(--color-forest)]',
  incorrect: 'bg-[var(--color-error-soft)] border-[var(--color-error)] text-[var(--color-error)]',
};

/**
 * Exercise option button with clear icon + text state, >= 44px height, and keyboard focus.
 */
export function Choice({
  id,
  label,
  hint,
  indexLabel,
  state = 'default',
  disabled = false,
  onSelect,
}: ChoiceProps) {
  const isSelected = state === 'selected' || state === 'correct';

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={isSelected}
      onClick={() => onSelect(id)}
      className={[
        'flex min-h-[48px] w-full items-start gap-3 rounded-[var(--radius-control)] border-2 px-4 py-3 text-left transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-70',
        stateClasses[state],
      ].join(' ')}
    >
      <span className="mt-0.5 flex shrink-0 items-center gap-2">
        {state === 'correct' ? (
          <CheckCircle2 className="h-5 w-5 text-[var(--color-forest)]" aria-hidden="true" />
        ) : state === 'incorrect' ? (
          <XCircle className="h-5 w-5 text-[var(--color-error)]" aria-hidden="true" />
        ) : state === 'selected' ? (
          <CheckCircle2 className="h-5 w-5 text-[var(--color-forest)]" aria-hidden="true" />
        ) : (
          <Circle className="h-5 w-5 text-[var(--color-muted)]" aria-hidden="true" />
        )}
        {indexLabel ? (
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[var(--color-surface-subtle)] px-1.5 text-xs font-semibold text-[var(--color-forest)]">
            {indexLabel}
          </span>
        ) : null}
      </span>

      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-base font-medium leading-snug text-[var(--color-ink)]">
          {label}
        </span>
        {hint ? <span className="block text-sm text-[var(--color-muted)]">{hint}</span> : null}
      </span>
    </button>
  );
}
