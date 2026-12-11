import { Link, useParams } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { Card, GuideStep, LinkButton, Notice, StatusBadge } from '@/components/sabilo';
import { getPracticeGuide } from '@/content/fixtures';
import { isPubliclyPublished, type PracticeGuide } from '@/content/schema';

export function GuideBody({ guide }: { guide: PracticeGuide }) {
  const published = isPubliclyPublished(guide);
  return (
    <>
      {!published && (
        <Notice tone="review" title="Pending qualified scholarly review" data-testid={'notice-guide-unavailable-' + guide.slug}>
          The steps for this guide have not yet been approved by a qualified reviewer, so Sabilo does not show them. For now, a local mosque or a knowledgeable teacher is the best place to learn this in person.
        </Notice>
      )}
      <Card>
        <h2 className="font-display text-xl text-forest">How this guide is structured</h2>
        <p className="mt-1 text-sm text-muted">Each step will show its instruction, sources, and any school-specific differences.</p>
        <ol className="mt-6">
          {published && guide.steps.length
            ? guide.steps.map((s) => <GuideStep key={s.id} order={s.order} title={s.title} step={s} />)
            : guide.plannedSections.map((t, i) => <GuideStep key={t} order={i + 1} title={t} pending />)}
        </ol>
      </Card>
    </>
  );
}

export function PracticeGuideView() {
  const { slug = '' } = useParams<{ slug: string }>();
  const guide = getPracticeGuide(slug);
  if (!guide || guide.kind === 'ramadan') {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-2xl text-forest">{guide ? 'First Ramadan has its own page' : 'Guide not found'}</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {guide && <LinkButton href="/ramadan">Open First Ramadan</LinkButton>}
          <LinkButton href="/practice" variant="secondary">All guides</LinkButton>
        </div>
      </Card>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/practice" className="inline-flex min-h-11 items-center gap-2 font-semibold text-forest" data-testid="link-back-practice"><ArrowLeft aria-hidden className="size-4" /> Practice</Link>
      <header className="rise">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Practice guide</p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-tight text-forest">{guide.title}</h1>
        <p className="mt-2 text-lg text-ink">{guide.summary}</p>
        <div className="mt-3"><StatusBadge status={isPubliclyPublished(guide) ? 'published' : 'pending'} /></div>
      </header>
      <GuideBody guide={guide} />
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/practice" variant="secondary" data-testid="button-all-guides">All guides</LinkButton>
        <LinkButton href="/" variant="text" data-testid="button-journey">Back to Journey</LinkButton>
      </div>
    </div>
  );
}
