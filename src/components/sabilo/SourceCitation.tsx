import { BookMarked } from 'lucide-react';
import type { Source } from '@/content/schema';

const typeLabel: Record<Source['type'], string> = {
  quran: 'Quran', hadith: 'Hadith', scholarly: 'Scholarly source', linguistic_example: 'Linguistic example',
};
const statusLabel: Record<Source['verificationStatus'], string> = {
  unverified: 'Unverified', pending_review: 'Pending scholarly review', verified: 'Verified by reviewer',
};

export function SourceCitation({ source }: { source: Source | undefined }) {
  if (!source) {
    return <p className="rounded-control border border-error/40 bg-surface p-3 text-sm text-error">Source record missing. This passage cannot be attributed.</p>;
  }
  return (
    <figure className="rounded-control border border-border bg-canvas/70 p-4 text-sm" data-testid={'citation-' + source.id}>
      <figcaption className="mb-3 flex items-center gap-2 font-semibold text-forest">
        <BookMarked aria-hidden className="size-4" /> Source
      </figcaption>
      <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted">Type</dt><dd className="text-ink">{typeLabel[source.type]}</dd>
        <dt className="text-muted">Work</dt><dd className="text-ink">{source.work}</dd>
        <dt className="text-muted">Locator</dt><dd className="text-ink">{source.locator}</dd>
        <dt className="text-muted">Translation</dt><dd className="text-ink">{source.translationAttribution}</dd>
        <dt className="text-muted">Licence</dt><dd className="text-ink">{source.license}</dd>
        <dt className="text-muted">Review</dt>
        <dd className="font-semibold text-ink" data-testid="text-citation-status">{statusLabel[source.verificationStatus]}</dd>
      </dl>
      {source.type === 'linguistic_example' && (
        <p className="mt-3 border-t border-border pt-3 text-muted">
          Shown to demonstrate layout only. Scripture citations in Sabilo will appear here once verified by a qualified reviewer.
        </p>
      )}
    </figure>
  );
}
