import { useState } from 'react';
import { Button, Card, Navigation, Notice, type NavDestination } from '../design/components';

/**
 * Root Sabilo PWA shell (Milestone 1 foundation).
 * Feature modules for Journey, Practice, Ask, and Profile plug into these routes.
 */
export function App() {
  const [destination, setDestination] = useState<NavDestination>('journey');

  return (
    <div className="min-h-dvh bg-[var(--color-canvas)] pb-24 text-[var(--color-ink)] md:pb-12">
      <a href="#main-content" className="sabilo-skip-link">
        Skip to main content
      </a>

      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/icons/sabilo-mark.svg"
              alt=""
              aria-hidden="true"
              className="h-10 w-10 rounded-[10px]"
            />
            <div>
              <p className="text-lg font-bold tracking-tight text-[var(--color-forest)]">Sabilo</p>
              <p className="text-xs text-[var(--color-muted)]">Learn Islam, one step at a time</p>
            </div>
          </div>

          <Navigation active={destination} onNavigate={setDestination} askAvailable={false} />
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-4xl space-y-6 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
      >
        {destination === 'journey' ? (
          <section aria-labelledby="journey-heading" className="space-y-4">
            <h1 id="journey-heading" className="text-2xl font-bold sm:text-3xl">
              Your learning journey
            </h1>
            <Card padding="lg" tone="accent" className="sabilo-measure space-y-3">
              <p className="text-base leading-relaxed">
                Sabilo welcomes people exploring Islam, new Muslims, and returning learners at a
                calm, respectful pace—without requiring an account or declaration of religion.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button onClick={() => setDestination('practice')}>Open Practice Guides</Button>
                <Button variant="secondary" onClick={() => setDestination('profile')}>
                  Guest Settings
                </Button>
              </div>
            </Card>
            <Notice tone="draft" title="Content publication gate active">
              Authoritative lessons require qualified human scholarly review before publication.
              Guest lesson flows and draft preview tools are scheduled in the next milestone.
            </Notice>
          </section>
        ) : null}

        {destination === 'practice' ? (
          <section aria-labelledby="practice-heading" className="space-y-4">
            <h1 id="practice-heading" className="text-2xl font-bold sm:text-3xl">
              Practice & direct guides
            </h1>
            <Card padding="lg" className="sabilo-measure space-y-3">
              <p className="text-base leading-relaxed">
                Wudu, prayer rehearsal, and first Ramadan essentials are always directly reachable
                from here without unlocking earlier stages.
              </p>
              <Notice tone="info" title="Guides pending scholarly review">
                Step-by-step rehearsal guides are being wired to the validated content gate so
                school-specific differences and verified sources are always explicit.
              </Notice>
            </Card>
          </section>
        ) : null}

        {destination === 'ask' ? (
          <section aria-labelledby="ask-heading" className="space-y-4">
            <h1 id="ask-heading" className="text-2xl font-bold sm:text-3xl">
              Ask Sabilo
            </h1>
            <Notice tone="warning" title="Assistant currently unavailable">
              Source-grounded Q&amp;A requires verified retrieval and server-side configuration. All
              core lessons and practice guides remain usable without the assistant.
            </Notice>
          </section>
        ) : null}

        {destination === 'profile' ? (
          <section aria-labelledby="profile-heading" className="space-y-4">
            <h1 id="profile-heading" className="text-2xl font-bold sm:text-3xl">
              Guest profile &amp; preferences
            </h1>
            <Card padding="lg" className="sabilo-measure space-y-3">
              <p className="text-base leading-relaxed">
                You are browsing as a guest. Progress stays on this device with no account or
                personal disclosure required.
              </p>
            </Card>
          </section>
        ) : null}
      </main>
    </div>
  );
}
