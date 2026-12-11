import { ArrowRight, Compass } from 'lucide-react';
import { Card } from '../../design/components';
import { STARTING_POINT_OPTIONS, type StartingPointOption } from './preferences';

export interface OnboardingCardProps {
  selected: string | null;
  onChoose: (option: StartingPointOption) => void;
}

/**
 * Welcoming guest starting-point selector. Never asks for religious identity or sign-up.
 */
export function OnboardingCard({ selected, onChoose }: OnboardingCardProps) {
  return (
    <Card padding="lg" tone="accent" className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-forest-soft)] text-[var(--color-forest)]">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[var(--color-forest)]">
            Choose a gentle starting point
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
            No account or religious declaration needed. Pick what fits today—you can switch anytime.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Starting points">
        {STARTING_POINT_OPTIONS.map((option) => {
          const isSelected = selected === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChoose(option)}
              className={[
                'flex min-h-[44px] w-full items-start justify-between gap-3 rounded-[var(--radius-control)] border-2 p-4 text-left transition-colors',
                isSelected
                  ? 'border-[var(--color-forest)] bg-[var(--color-forest-soft)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-forest)] hover:bg-[var(--color-canvas)]',
              ].join(' ')}
            >
              <div className="space-y-1">
                <span className="block text-base font-semibold text-[var(--color-forest)]">
                  {option.title}
                </span>
                <span className="block text-sm leading-snug text-[var(--color-muted)]">
                  {option.description}
                </span>
              </div>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-[var(--color-forest)]"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </Card>
  );
}
