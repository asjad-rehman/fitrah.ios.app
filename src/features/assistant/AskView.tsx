import { Compass, HandHeart, ShieldAlert } from 'lucide-react';
import { Button, Card, Notice } from '../../design/components';

export interface AskViewProps {
  onOpenJourney: () => void;
  onOpenPractice: () => void;
}

/**
 * Honest Ask destination when Qaf retrieval and server credentials are not configured (P0).
 */
export function AskView({ onOpenJourney, onOpenPractice }: AskViewProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--color-forest)] sm:text-3xl">Ask Sabilo</h1>
        <p className="sabilo-measure text-base text-[var(--color-muted)]">
          Source-grounded Q&amp;A is planned for P1 once Qaf retrieval, citation verification, and
          rate-limited server routes are verified and configured.
        </p>
      </div>

      <Notice tone="warning" title="Assistant currently unavailable">
        Sabilo does not guess or manufacture religious answers when verified retrieval is offline.
        Your lessons and practical guides remain completely usable without the assistant.
      </Notice>

      <Card padding="lg" className="sabilo-measure space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-forest)]"
            aria-hidden="true"
          />
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-[var(--color-forest)]">
              What Ask will and will not do
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--color-ink)]">
              <li>
                Every future answer must resolve to verified source citations—otherwise Sabilo
                abstains honestly.
              </li>
              <li>
                Sabilo will never issue personal fatwas on health, family, legal, or individual
                circumstances; please consult a qualified scholar or appropriate professional.
              </li>
              <li>Guest questions are never logged or stored by default.</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <Button icon={<Compass className="h-4 w-4" aria-hidden="true" />} onClick={onOpenJourney}>
            Continue Journey
          </Button>
          <Button
            variant="secondary"
            icon={<HandHeart className="h-4 w-4" aria-hidden="true" />}
            onClick={onOpenPractice}
          >
            Open Practice Guides
          </Button>
        </div>
      </Card>
    </div>
  );
}
