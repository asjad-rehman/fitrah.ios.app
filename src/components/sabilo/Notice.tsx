import type { ReactNode } from 'react';
import { AlertCircle, FlaskConical, Info, ShieldCheck } from 'lucide-react';
import { cn } from './cn';

type Tone = 'info' | 'preview' | 'review' | 'error';
const icons = { info: Info, preview: FlaskConical, review: ShieldCheck, error: AlertCircle };

export function Notice({ tone = 'info', title, children, className, live = false, action, ...rest }: {
  tone?: Tone; title: string; children?: ReactNode; className?: string; live?: boolean; action?: ReactNode; 'data-testid'?: string;
}) {
  const Icon = icons[tone];
  return (
    <div role={live ? 'status' : undefined} aria-live={live ? 'polite' : undefined}
      className={cn('flex gap-3 rounded-control border p-4 text-[0.95rem] leading-relaxed',
        tone === 'info' && 'border-border bg-surface',
        tone === 'preview' && 'border-gold/50 bg-parchment',
        tone === 'review' && 'border-forest/25 bg-sage',
        tone === 'error' && 'border-error/40 bg-surface',
        className)} {...rest}>
      <Icon aria-hidden className={cn('mt-0.5 size-5 shrink-0', tone === 'error' ? 'text-error' : 'text-forest')} />
      <div className="min-w-0 flex-1">
        <p className={cn('font-semibold', tone === 'error' ? 'text-error' : 'text-forest')}>{title}</p>
        {children && <div className="mt-1 text-ink">{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: 'pending' | 'preview' | 'complete' | 'published' }) {
  const map = {
    pending: { label: 'Pending scholarly review', cls: 'border-border bg-canvas text-muted' },
    preview: { label: 'Development preview', cls: 'border-gold/60 bg-parchment text-ink' },
    complete: { label: 'Completed', cls: 'border-forest/30 bg-sage text-forest' },
    published: { label: 'Reviewed', cls: 'border-forest/30 bg-sage text-forest' },
  }[status];
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', map.cls)}>
    <span aria-hidden className={cn('size-1.5 rounded-full', status === 'pending' ? 'bg-muted' : status === 'preview' ? 'bg-gold' : 'bg-forest')} />
    {map.label}
  </span>;
}
