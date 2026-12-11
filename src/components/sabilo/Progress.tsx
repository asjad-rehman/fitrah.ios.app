import { cn } from './cn';

export function Progress({ value, max, label, valueText, className, tone = 'light' }: { value: number; max: number; label: string; valueText?: string; className?: string; tone?: 'light' | 'dark' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const text = valueText ?? value + ' of ' + max;
  return (
    <div className={cn('w-full', className)}>
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className={cn('font-medium', tone === 'dark' ? 'text-canvas' : 'text-ink')}>{label}</span>
        <span className={tone === 'dark' ? 'text-canvas/85' : 'text-muted'} data-testid="text-progress-value">{text}</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={text}
        className={cn('h-2 w-full overflow-hidden rounded-full', tone === 'dark' ? 'bg-canvas/20' : 'bg-sage')}>
        <div className={cn('h-full w-full origin-left rounded-full transition-transform duration-700 ease-out', tone === 'dark' ? 'bg-gold' : 'bg-forest')}
          style={{ transform: 'scaleX(' + pct / 100 + ')' }} />
      </div>
    </div>
  );
}

/** Discrete step markers for the lesson player. */
export function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label={'Step ' + (current + 1) + ' of ' + total}>
      {Array.from({ length: total }, (_, i) => (
        <li key={i} aria-hidden className={cn('h-1.5 rounded-full transition-all duration-300', i < current ? 'w-6 bg-forest' : i === current ? 'w-10 bg-gold' : 'w-6 bg-border')} />
      ))}
    </ol>
  );
}
