import { BookOpen, ExternalLink } from 'lucide-react';

export interface SourceCitationProps {
  work: string;
  locator: string;
  sourceType: 'quran' | 'hadith' | 'scholarly' | 'editorial_placeholder';
  translationAttribution?: string;
  license: string;
  url?: string;
  verificationStatus: 'verified' | 'pending_verification';
}

const typeLabels: Record<SourceCitationProps['sourceType'], string> = {
  quran: 'Quran',
  hadith: 'Hadith',
  scholarly: 'Scholarly Reference',
  editorial_placeholder: 'Draft Source Slot',
};

/**
 * Displays exact source metadata, license attribution, and human verification state.
 */
export function SourceCitation({
  work,
  locator,
  sourceType,
  translationAttribution,
  license,
  url,
  verificationStatus,
}: SourceCitationProps) {
  const isVerified = verificationStatus === 'verified';

  return (
    <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-forest)]">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{typeLabels[sourceType]}</span>
        </div>
        <span
          className={[
            'inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-0.5 text-xs font-semibold',
            isVerified
              ? 'bg-[var(--color-success-soft)] text-[var(--color-forest)]'
              : 'bg-[var(--color-gold-soft)] text-[var(--color-gold-ink)]',
          ].join(' ')}
        >
          {isVerified ? 'Human Source Verified' : 'Pending Source Verification'}
        </span>
      </div>

      <dl className="mt-2.5 space-y-1 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-[var(--color-muted)]">Work:</dt>
          <dd className="text-[var(--color-ink)]">{work}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-[var(--color-muted)]">Locator:</dt>
          <dd className="text-[var(--color-ink)]">{locator}</dd>
        </div>
        {translationAttribution ? (
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-medium text-[var(--color-muted)]">Translation:</dt>
            <dd className="text-[var(--color-ink)]">{translationAttribution}</dd>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-x-2">
          <dt className="font-medium text-[var(--color-muted)]">License:</dt>
          <dd className="text-[var(--color-ink)]">{license}</dd>
        </div>
      </dl>

      {url ? (
        <div className="mt-2.5">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--color-forest)] underline underline-offset-4 hover:text-[var(--color-forest-hover)]"
          >
            <span>Open reference link</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      ) : null}
    </div>
  );
}
