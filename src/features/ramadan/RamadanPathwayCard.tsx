import { ArrowRight, MoonStar } from 'lucide-react';
import { Button, Card } from '../../design/components';

export interface RamadanPathwayCardProps {
  onOpenRamadan: () => void;
}

/**
 * Direct entry card for the First Ramadan pathway (no stage unlock prerequisites).
 */
export function RamadanPathwayCard({ onOpenRamadan }: RamadanPathwayCardProps) {
  return (
    <Card tone="accent" padding="md" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-gold-soft)] text-[var(--color-gold-ink)]">
            <MoonStar className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--color-forest)]">
              First Ramadan pathway
            </h2>
            <p className="sabilo-measure text-sm leading-relaxed text-[var(--color-muted)]">
              Learn the rhythm of Suhoor, fasting, Iftar, and health exemptions directly—without
              needing to complete earlier stages first.
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          onClick={onOpenRamadan}
        >
          Open First Ramadan
        </Button>
      </div>
    </Card>
  );
}
