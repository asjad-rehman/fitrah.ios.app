import type { ReactNode } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { cn } from './cn';

/** Polite live region. Always rendered so announcements fire when content appears. */
export function Feedback({ result, children }: { result: 'correct' | 'incorrect' | null; children?: ReactNode }) {
  return (
    <div aria-live="polite" aria-atomic="true" data-testid="status-exercise-feedback">
      {result && (
        <div className={cn('rise flex gap-3 rounded-control border p-4', result === 'correct' ? 'border-forest/30 bg-sage' : 'border-gold/50 bg-parchment')}>
          {result === 'correct' ? <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-forest" /> : <RotateCcw aria-hidden className="mt-0.5 size-5 shrink-0 text-forest" />}
          <div>
            <p className="font-semibold text-forest">{result === 'correct' ? 'That’s right' : 'Not quite yet'}</p>
            <p className="mt-1 text-ink">{children}</p>
          </div>
        </div>
      )}
    </div>
  );
}
