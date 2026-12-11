import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

export type NoticeTone = 'info' | 'warning' | 'error' | 'success' | 'draft';

export interface NoticeProps {
  tone?: NoticeTone;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  role?: 'status' | 'alert' | 'region';
  className?: string;
}

const toneConfig: Record<
  NoticeTone,
  { container: string; heading: string; badge: string; Icon: typeof Info }
> = {
  info: {
    container: 'bg-[var(--color-info-soft)] border-[var(--color-focus)] text-[var(--color-ink)]',
    heading: 'text-[var(--color-info-ink)]',
    badge: 'Info',
    Icon: Info,
  },
  warning: {
    container: 'bg-[var(--color-gold-soft)] border-[var(--color-gold)] text-[var(--color-ink)]',
    heading: 'text-[var(--color-gold-ink)]',
    badge: 'Notice',
    Icon: AlertTriangle,
  },
  error: {
    container: 'bg-[var(--color-error-soft)] border-[var(--color-error)] text-[var(--color-ink)]',
    heading: 'text-[var(--color-error)]',
    badge: 'Error',
    Icon: AlertCircle,
  },
  success: {
    container:
      'bg-[var(--color-success-soft)] border-[var(--color-forest)] text-[var(--color-ink)]',
    heading: 'text-[var(--color-forest)]',
    badge: 'Completed',
    Icon: CheckCircle2,
  },
  draft: {
    container: 'bg-[var(--color-gold-soft)] border-[var(--color-gold)] text-[var(--color-ink)]',
    heading: 'text-[var(--color-gold-ink)]',
    badge: 'Unreviewed Draft',
    Icon: ShieldAlert,
  },
};

/**
 * Status/alert notice with paired icon, clear heading, and optional action.
 */
export function Notice({
  tone = 'info',
  title,
  children,
  action,
  role,
  className = '',
}: NoticeProps) {
  const { container, heading, Icon } = toneConfig[tone];
  const resolvedRole = role ?? (tone === 'error' ? 'alert' : 'status');

  return (
    <div
      role={resolvedRole}
      aria-label={title}
      className={['rounded-[var(--radius-card)] border p-4 sm:p-5', container, className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start gap-3">
        <Icon className={['mt-0.5 h-5 w-5 shrink-0', heading].join(' ')} aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className={['text-sm font-semibold sm:text-base', heading].join(' ')}>{title}</p>
          <div className="text-sm leading-relaxed text-[var(--color-ink)]">{children}</div>
          {action ? <div className="pt-2">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}
