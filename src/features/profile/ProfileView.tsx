import { useState } from 'react';
import { FlaskConical, ShieldCheck, Trash2 } from 'lucide-react';
import { Button, Card, Dialog, Notice } from '../../design/components';
import { OnboardingCard, type GuestPreferences, type StartingPointOption } from '../onboarding';
import type { GuestProgressStore } from '../progress';

export interface ProfileViewProps {
  preferences: GuestPreferences;
  progress: GuestProgressStore;
  onChooseStartingPoint: (option: StartingPointOption) => void;
  onToggleSandbox: (enabled: boolean) => void;
  onResetProgress: () => void;
}

/**
 * Guest profile, local-only privacy transparency, starting-point switcher,
 * Draft Review Sandbox toggle, and safe local reset controls.
 */
export function ProfileView({
  preferences,
  progress,
  onChooseStartingPoint,
  onToggleSandbox,
  onResetProgress,
}: ProfileViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const completedCount = progress.records.filter((r) => r.status === 'completed').length;
  const inProgressCount = progress.records.filter((r) => r.status === 'in_progress').length;
  const rehearsedStepCount = Object.values(progress.rehearsedGuideSteps).reduce(
    (sum, list) => sum + list.length,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--color-forest)] sm:text-3xl">
          Guest profile &amp; preferences
        </h1>
        <p className="sabilo-measure text-base text-[var(--color-muted)]">
          Your learning progress is saved locally on this device. Sabilo does not collect your
          religious identity, worship activity, or chat history.
        </p>
      </div>

      <Card padding="lg" className="sabilo-measure space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-forest)]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--color-forest)]">
              Local guest storage (schema v{progress.schemaVersion})
            </h2>
            <p className="text-sm text-[var(--color-muted)]">
              Guest device ID: <code>{progress.anonymousId.slice(0, 14)}</code>
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              Completed lessons
            </dt>
            <dd className="mt-1 text-2xl font-bold text-[var(--color-forest)]">{completedCount}</dd>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              In progress
            </dt>
            <dd className="mt-1 text-2xl font-bold text-[var(--color-forest)]">
              {inProgressCount}
            </dd>
          </div>
          <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              Guide steps practiced
            </dt>
            <dd className="mt-1 text-2xl font-bold text-[var(--color-forest)]">
              {rehearsedStepCount}
            </dd>
          </div>
        </dl>

        <div className="pt-1">
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setConfirmResetOpen(true)}
          >
            Reset local progress
          </Button>
        </div>
      </Card>

      <Card padding="lg" className="sabilo-measure space-y-3">
        <div className="flex items-start gap-3">
          <FlaskConical
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-gold-ink)]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--color-forest)]">
              Draft Review Sandbox
            </h2>
            <p className="text-sm text-[var(--color-muted)]">
              Published public views exclude unreviewed drafts. Enable the Sandbox to test draft
              lessons and practice guides prior to qualified human approval.
            </p>
          </div>
        </div>

        <Notice
          tone={preferences.draftSandboxEnabled ? 'draft' : 'info'}
          title={
            preferences.draftSandboxEnabled
              ? 'Draft Review Sandbox is currently ON'
              : 'Draft Review Sandbox is currently OFF'
          }
        >
          {preferences.draftSandboxEnabled
            ? 'Unreviewed draft fixtures are visible with clear warning banners.'
            : 'Only human-approved published religious guidance appears in public views.'}
        </Notice>

        <div>
          <Button
            variant={preferences.draftSandboxEnabled ? 'secondary' : 'primary'}
            onClick={() => onToggleSandbox(!preferences.draftSandboxEnabled)}
          >
            {preferences.draftSandboxEnabled ? 'Disable Draft Sandbox' : 'Enable Draft Sandbox'}
          </Button>
        </div>
      </Card>

      <OnboardingCard selected={preferences.startingPoint} onChoose={onChooseStartingPoint} />

      <Dialog
        open={confirmResetOpen}
        title="Reset local progress?"
        onClose={() => setConfirmResetOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[var(--color-ink)]">
            This removes your saved lesson completion and practiced guide checkmarks on this device.
            It cannot be undone.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onResetProgress();
                setConfirmResetOpen(false);
              }}
            >
              Confirm reset
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
