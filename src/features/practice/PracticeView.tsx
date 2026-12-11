import { useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, HandHeart, ListChecks, Play } from 'lucide-react';
import type { ContentCatalog, Guide } from '../../content';
import { getDraftSandboxCatalog, getPublishedCatalog } from '../../content';
import { Button, Card, GuideStep, Notice, Progress, SourceCitation } from '../../design/components';
import type { GuestPreferences } from '../onboarding';
import type { GuestProgressStore } from '../progress';

export interface PracticeViewProps {
  catalog: ContentCatalog;
  preferences: GuestPreferences;
  progress: GuestProgressStore;
  selectedGuideId: string;
  onSelectGuide: (guideId: string) => void;
  onToggleStepRehearsed: (guideId: string, stepId: string) => void;
  onToggleSandbox: (enabled: boolean) => void;
}

const categoryLabels: Record<Guide['category'], string> = {
  wudu: 'Wudu',
  salah: 'Prayer Rehearsal',
  ramadan: 'First Ramadan',
};

/**
 * Direct Practice destination: Wudu, Two-Rakah Salah rehearsal, and First Ramadan
 * are immediately accessible without completing prior Journey stages.
 */
export function PracticeView({
  catalog,
  preferences,
  progress,
  selectedGuideId,
  onSelectGuide,
  onToggleStepRehearsed,
  onToggleSandbox,
}: PracticeViewProps) {
  const [focusedMode, setFocusedMode] = useState(false);
  const [focusedStepIndex, setFocusedStepIndex] = useState(0);

  const publicCatalog = getPublishedCatalog(catalog);
  const sandboxCatalog = getDraftSandboxCatalog(catalog);
  const activeGuides = preferences.draftSandboxEnabled
    ? sandboxCatalog.guides
    : publicCatalog.guides;
  const sourcesMap = preferences.draftSandboxEnabled
    ? sandboxCatalog.sourcesById
    : publicCatalog.sourcesById;

  const activeGuide = activeGuides.find((g) => g.id === selectedGuideId) ?? activeGuides[0] ?? null;

  const rehearsedSet = new Set(
    activeGuide ? (progress.rehearsedGuideSteps[activeGuide.id] ?? []) : [],
  );

  const handleChooseGuide = (guideId: string) => {
    onSelectGuide(guideId);
    setFocusedStepIndex(0);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--color-forest)] sm:text-3xl">
          Practice &amp; direct guides
        </h1>
        <p className="sabilo-measure text-base text-[var(--color-muted)]">
          Wudu, two-rakah prayer rehearsal, and First Ramadan essentials are always directly
          reachable here—no stage unlocks required.
        </p>
      </div>

      {!preferences.draftSandboxEnabled && publicCatalog.guides.length === 0 ? (
        <Notice
          tone="warning"
          title="Practice guides awaiting qualified scholarly review"
          action={
            <Button
              variant="secondary"
              icon={<FlaskConical className="h-4 w-4" aria-hidden="true" />}
              onClick={() => onToggleSandbox(true)}
            >
              Open Draft Review Sandbox
            </Button>
          }
        >
          Sabilo holds back unreviewed wudu, prayer, and Ramadan guides from authoritative public
          guidance until a qualified human reviewer verifies every step, citation, and
          school-specific note. Open the Draft Review Sandbox to test the direct rehearsal flows.
        </Notice>
      ) : null}

      {preferences.draftSandboxEnabled ? (
        <Notice
          tone="draft"
          title="Draft Review Sandbox active — unreviewed practice fixtures"
          action={
            <Button size="sm" variant="secondary" onClick={() => onToggleSandbox(false)}>
              Exit Draft Sandbox
            </Button>
          }
        >
          These rehearsal steps are non-authoritative test fixtures with explicit school-of-thought
          notes. They are excluded from published guidance until scholarly review is recorded.
        </Notice>
      ) : null}

      {activeGuides.length > 0 && activeGuide ? (
        <>
          <div role="tablist" aria-label="Practice guides" className="flex flex-wrap gap-2">
            {activeGuides.map((guide) => {
              const isSelected = guide.id === activeGuide.id;
              return (
                <button
                  key={guide.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleChooseGuide(guide.id)}
                  className={[
                    'inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] border px-4 py-2 text-sm font-semibold transition-colors',
                    isSelected
                      ? 'border-[var(--color-forest)] bg-[var(--color-forest)] text-[var(--color-surface)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-forest)] hover:bg-[var(--color-forest-soft)]',
                  ].join(' ')}
                >
                  <HandHeart className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{categoryLabels[guide.category]}</span>
                </button>
              );
            })}
          </div>

          <Card padding="lg" className="sabilo-measure space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                {activeGuide.status !== 'published' ? (
                  <span className="inline-flex rounded-[var(--radius-pill)] bg-[var(--color-gold-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-gold-ink)]">
                    Draft Fixture v{activeGuide.version}
                  </span>
                ) : null}
                <h2 className="text-xl font-semibold text-[var(--color-forest)] sm:text-2xl">
                  {activeGuide.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
                  {activeGuide.objective}
                </p>
              </div>

              <Button
                size="sm"
                variant="secondary"
                icon={
                  focusedMode ? (
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  )
                }
                onClick={() => {
                  setFocusedMode((prev) => !prev);
                  setFocusedStepIndex(0);
                }}
              >
                {focusedMode ? 'Show all steps' : 'One step at a time'}
              </Button>
            </div>

            <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5 text-sm text-[var(--color-ink)]">
              <strong className="text-[var(--color-forest)]">School scope: </strong>
              {activeGuide.schoolScope}
            </div>

            <Progress
              value={rehearsedSet.size}
              max={activeGuide.steps.length}
              label="Steps practiced"
              valueText={`${rehearsedSet.size} of ${activeGuide.steps.length} practiced`}
            />
          </Card>

          {focusedMode ? (
            <div className="space-y-4">
              {(() => {
                const clamped = Math.min(focusedStepIndex, activeGuide.steps.length - 1);
                const step = activeGuide.steps[clamped];
                if (!step) return null;
                return (
                  <GuideStep
                    stepNumber={clamped + 1}
                    title={step.title}
                    instruction={step.instruction}
                    arabic={step.arabic}
                    transliteration={step.transliteration}
                    translation={step.translation}
                    schoolScope={step.schoolScope}
                    rehearsed={rehearsedSet.has(step.id)}
                    onToggleRehearsed={() => onToggleStepRehearsed(activeGuide.id, step.id)}
                  />
                );
              })()}

              <div className="sabilo-measure flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="secondary"
                  disabled={focusedStepIndex === 0}
                  icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setFocusedStepIndex((i) => Math.max(0, i - 1))}
                >
                  Previous step
                </Button>
                <Button
                  disabled={focusedStepIndex >= activeGuide.steps.length - 1}
                  icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  onClick={() =>
                    setFocusedStepIndex((i) => Math.min(activeGuide.steps.length - 1, i + 1))
                  }
                >
                  Next step
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {activeGuide.steps.map((step, idx) => (
                <GuideStep
                  key={step.id}
                  stepNumber={idx + 1}
                  title={step.title}
                  instruction={step.instruction}
                  arabic={step.arabic}
                  transliteration={step.transliteration}
                  translation={step.translation}
                  schoolScope={step.schoolScope}
                  rehearsed={rehearsedSet.has(step.id)}
                  onToggleRehearsed={() => onToggleStepRehearsed(activeGuide.id, step.id)}
                />
              ))}
            </div>
          )}

          <section aria-labelledby="practice-sources-heading" className="sabilo-measure space-y-3">
            <h3
              id="practice-sources-heading"
              className="text-lg font-semibold text-[var(--color-forest)]"
            >
              Source records &amp; attribution
            </h3>
            <div className="space-y-3">
              {activeGuide.sourceIds.map((id) => {
                const src = sourcesMap.get(id);
                if (!src) return null;
                return (
                  <SourceCitation
                    key={src.id}
                    work={src.work}
                    locator={src.locator}
                    sourceType={src.type}
                    translationAttribution={src.translationAttribution}
                    license={src.license}
                    url={src.url}
                    verificationStatus={src.verificationStatus}
                  />
                );
              })}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
