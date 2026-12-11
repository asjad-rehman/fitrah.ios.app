import { Moon } from 'lucide-react';
import { LinkButton, StatusBadge } from '@/components/sabilo';
import { getPracticeGuide } from '@/content/fixtures';
import { isPubliclyPublished } from '@/content/schema';
import { GuideBody } from '@/features/practice/PracticeGuideView';

export function RamadanView() {
  const guide = getPracticeGuide('ramadan');
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="rise relative overflow-hidden rounded-card bg-forest p-6 text-canvas sm:p-9">
        <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute -right-6 -top-6 size-40 opacity-25">
          <circle cx="50" cy="50" r="34" fill="#B17B32" /><circle cx="64" cy="42" r="30" fill="#173D32" />
        </svg>
        <Moon aria-hidden className="size-7 text-gold" />
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.16em] text-canvas/80">Pathway</p>
        <h1 className="mt-1 font-display text-[2.4rem] leading-tight">Your first Ramadan</h1>
        <p className="measure mt-2 text-canvas/90">A gentle pathway through the month, open without prerequisites. Go at the pace your body and life allow.</p>
      </header>
      {guide ? (
        <>
          <StatusBadge status={isPubliclyPublished(guide) ? 'published' : 'pending'} />
          <GuideBody guide={guide} />
        </>
      ) : <p className="text-ink">The Ramadan pathway record could not be loaded.</p>}
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/practice" data-testid="button-ramadan-practice">Practice guides</LinkButton>
        <LinkButton href="/" variant="secondary" data-testid="button-ramadan-journey">Back to Journey</LinkButton>
      </div>
    </div>
  );
}
