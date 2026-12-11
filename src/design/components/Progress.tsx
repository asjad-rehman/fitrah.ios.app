export interface ProgressProps {
  value: number;
  max: number;
  label: string;
  valueText?: string;
  className?: string;
}

/**
 * Accessible progress bar with visible percentage/step label (never color-only).
 */
export function Progress({ value, max, label, valueText, className = '' }: ProgressProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = Math.round((clamped / safeMax) * 100);
  const displayText = valueText ?? `${clamped} of ${safeMax} (${percent}%)`;

  return (
    <div className={['w-full', className].filter(Boolean).join(' ')}>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-[var(--color-ink)]">{label}</span>
        <span className="text-[var(--color-muted)]">{displayText}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        aria-valuetext={displayText}
        className="h-2.5 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-border)]"
      >
        <div
          className="h-full rounded-[var(--radius-pill)] bg-[var(--color-forest)] transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
