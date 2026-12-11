import { Check, X } from 'lucide-react';
import { cn } from './cn';

export type ChoiceState = 'idle' | 'selected' | 'correct' | 'incorrect';

export function Choice({ name, value, label, checked, state, disabled, onSelect, index }: {
  name: string; value: string; label: string; checked: boolean; state: ChoiceState; disabled?: boolean; onSelect: (v: string) => void; index: number;
}) {
  const letter = String.fromCharCode(65 + index);
  return (
    <label data-testid={'choice-' + value}
      className={cn('group relative flex min-h-14 cursor-pointer items-start gap-4 rounded-control border-2 bg-surface p-4 transition-colors duration-200',
        'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
        state === 'idle' && 'border-border hover:border-forest/40',
        state === 'selected' && 'border-forest bg-sage/60',
        state === 'correct' && 'border-forest bg-sage',
        state === 'incorrect' && 'border-error/60 bg-surface',
        disabled && 'cursor-not-allowed opacity-70')}>
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onSelect(value)} className="sr-only" />
      <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold',
        state === 'idle' && 'border-border text-muted',
        (state === 'selected' || state === 'correct') && 'border-forest bg-forest text-canvas',
        state === 'incorrect' && 'border-error text-error')}>
        {state === 'correct' ? <Check className="size-4" /> : state === 'incorrect' ? <X className="size-4" /> : letter}
      </span>
      <span className="pt-0.5 text-ink">
        {label}
        {state === 'correct' && <span className="mt-1 block text-sm font-semibold text-forest">Correct answer</span>}
        {state === 'incorrect' && <span className="mt-1 block text-sm font-semibold text-error">Not this one</span>}
      </span>
    </label>
  );
}
