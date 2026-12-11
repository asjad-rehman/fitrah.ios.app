import { type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { DesktopHeader, LinkButton, MobileNav, Notice, Button } from '@/components/sabilo';
import { ProgressProvider, useProgress } from '@/features/progress/ProgressContext';
import { OnboardingView } from '@/features/onboarding/OnboardingView';
import { JourneyView } from '@/features/journey/JourneyView';
import { LessonPlayer } from '@/features/lessons/LessonPlayer';
import { PracticeHub } from '@/features/practice/PracticeHub';
import { PracticeGuideView } from '@/features/practice/PracticeGuideView';
import { RamadanView } from '@/features/ramadan/RamadanView';
import { AskView } from '@/features/assistant/AskView';
import { ProfileView } from '@/features/progress/ProfileView';

function Home() {
  const { state } = useProgress();
  return state.startingPoint ? <JourneyView /> : <OnboardingView />;
}

function NotFoundView() {
  return (
    <div className="mx-auto max-w-xl py-10 text-center">
      <h1 className="font-display text-3xl text-forest">This path doesn’t lead anywhere</h1>
      <p className="mt-2 text-ink">The page you were looking for isn’t here.</p>
      <LinkButton href="/" className="mt-6">Back to Journey</LinkButton>
    </div>
  );
}

function RecoveryNotice() {
  const { recoveredFromCorruption, dismissRecovery } = useProgress();
  return (
    <div aria-live="polite">
      {recoveredFromCorruption && (
        <Notice tone="info" title="We restored your saved progress" className="mb-6" data-testid="notice-recovered"
          action={<Button variant="secondary" onClick={dismissRecovery} data-testid="button-dismiss-recovery">Dismiss</Button>}>
          Some saved data on this device was unreadable, so we kept what we could and started the rest fresh.
        </Notice>
      )}
    </div>
  );
}

function Shell() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <DesktopHeader />
      <main id="main" tabIndex={-1} className="mx-auto min-h-[100dvh] w-full max-w-5xl px-4 pb-32 pt-8 focus:outline-none sm:px-8 md:pb-20">
        <RecoveryNotice />
        <RoutedErrorBoundary>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/lesson/:slug" component={LessonPlayer} />
            <Route path="/practice" component={PracticeHub} />
            <Route path="/practice/:slug" component={PracticeGuideView} />
            <Route path="/ramadan" component={RamadanView} />
            <Route path="/ask" component={AskView} />
            <Route path="/profile" component={ProfileView} />
            <Route component={NotFoundView} />
          </Switch>
        </RoutedErrorBoundary>
      </main>
      <MobileNav />
    </>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <ProgressProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Shell />
      </WouterRouter>
    </ProgressProvider>
  );
}

export default App;
