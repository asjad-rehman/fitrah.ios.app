import { Lock } from 'lucide-react';
import type { GuideStepContent } from '@/content/schema';
import { cn } from './cn';

/** Reviewed guide steps render instruction; pending sections render structure only. */
export function GuideStep({ order, title, step, pending }: { order: number; title: string; step?: GuideStepContent; pending?: boolean }) {
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0" data-testid={'guide-step-' + order}>
      <div className="flex flex-col items-center">
        <span aria-hidden className={cn('flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-display text-lg',
          pending ? 'border-border bg-canvas text-muted' : 'border-forest bg-forest text-canvas')}>{order}</span>
        <span aria-hidden className="mt-2 w-px flex-1 bg-border" />
      </div>
      <div className="min-w-0 flex-1 pt-1.5">
        <p className="font-semibold text-ink">{title}</p>
        {step && !pending ? <p className="mt-1 text-ink">{step.instruction}</p> : (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Lock aria-hidden className="size-3.5" /> Pending qualified scholarly review — no instructions shown yet.</p>
        )}
      </div>
    </li>
  );
}
