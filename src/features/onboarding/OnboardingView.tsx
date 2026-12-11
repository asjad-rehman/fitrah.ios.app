import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { Button, Emblem, cn } from '@/components/sabilo';
import { useProgress } from '@/features/progress/ProgressContext';
import type { StartingPoint } from '@/features/progress/storage';

export const startingOptions: { id: Exclude<StartingPoint, 'skipped'>; title: string; body: string }[] = [
  { id: 'exploring', title: 'Just exploring', body: 'Curious about Islam. No commitments, no assumptions.' },
  { id: 'fresh', title: 'Starting fresh', body: 'New to practice and want the foundations, in order.' },
  { id: 'returning', title: 'Returning learner', body: 'Picking things back up after time away.' },
  { id: 'practice', title: 'Go straight to Practice', body: 'Head to wudu, prayer, and Ramadan guides now.' },
];

export function OnboardingView() {
  const { setStartingPoint } = useProgress();
  const [, navigate] = useLocation();
  const [choice, setChoice] = useState<Exclude<StartingPoint, 'skipped'> | null>(null);

  const confirm = () => {
    if (!choice) return;
    setStartingPoint(choice);
    if (choice === 'practice') navigate('/practice');
  };

  return (
    <div className="mx-auto max-w-2xl py-4 sm:py-10">
      <div className="rise flex flex-col items-start">
        <Emblem size={56} />
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] text-muted">Welcome to Sabilo</p>
        <h1 className="mt-3 font-display text-[2.4rem] leading-[1.08] text-forest sm:text-[3.4rem]">
          Learn Islam,<br /><em className="font-normal">one step at a time.</em>
        </h1>
        <p className="measure mt-5 text-lg leading-relaxed text-ink">
          Short, careful lessons for anyone who is curious, new, or coming back. No account, and nothing to declare. Your choices stay on this device.
        </p>
      </div>

      <div className="rule-ornament my-10 text-xs" aria-hidden><Emblem size={14} /></div>

      <fieldset className="rise delay-2">
        <legend className="font-display text-2xl text-forest">Where would you like to begin?</legend>
        <p className="mt-1 text-muted">You can change this any time in Profile.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {startingOptions.map((o) => {
            const selected = choice === o.id;
            return (
              <label key={o.id} data-testid={'option-start-' + o.id}
                className={cn('relative flex min-h-24 cursor-pointer flex-col rounded-card border-2 bg-surface p-5 transition-colors',
                  'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                  selected ? 'border-forest bg-sage/70' : 'border-border hover:border-forest/40')}>
                <input type="radio" name="starting-point" value={o.id} checked={selected} onChange={() => setChoice(o.id)} className="sr-only" />
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-forest">{o.title}</span>
                  <span aria-hidden className={cn('size-5 rounded-full border-2', selected ? 'border-forest bg-forest shadow-[inset_0_0_0_3px_var(--color-sage)]' : 'border-border')} />
                </span>
                <span className="mt-1.5 text-[0.95rem] text-ink">{o.body}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="rise delay-3 mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="text" onClick={() => setStartingPoint('skipped')} data-testid="button-skip-onboarding">Skip for now</Button>
        <Button onClick={confirm} disabled={!choice} data-testid="button-confirm-start">
          Continue <ArrowRight aria-hidden className="size-4" />
        </Button>
      </div>
    </div>
  );
}
