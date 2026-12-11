import { Link } from 'wouter';
import { ArrowRight, Droplets, Moon, PersonStanding } from 'lucide-react';
import { Notice, StatusBadge } from '@/components/sabilo';
import { contentBundle } from '@/content/fixtures';
import { isPubliclyPublished } from '@/content/schema';

const meta = {
  wudu: { href: '/practice/wudu', icon: Droplets },
  salah: { href: '/practice/salah', icon: PersonStanding },
  ramadan: { href: '/ramadan', icon: Moon },
};

export function PracticeHub() {
  return (
    <div className="space-y-10">
      <header className="rise">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted">Practice</p>
        <h1 className="mt-2 font-display text-[2.2rem] leading-tight text-forest sm:text-[2.8rem]">Practical guides, open to everyone.</h1>
        <p className="measure mt-3 text-lg text-ink">No lessons to unlock first. Come here whenever you need to prepare, pray, or plan for Ramadan.</p>
      </header>
      <Notice tone="review" title="Guides are awaiting qualified scholarly review">
        You can see how each guide is structured. Steps appear only after a qualified reviewer approves them, so nothing here is guessed.
      </Notice>
      <ul className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        {contentBundle.practiceGuides.map((g, i) => {
          const m = meta[g.kind];
          return (
            <li key={g.id} className={i === 0 ? 'md:row-span-2' : ''}>
              <Link href={m.href} data-testid={'card-guide-' + g.slug}
                className="rise group flex h-full flex-col justify-between gap-6 rounded-card border border-border bg-surface p-6 transition-colors hover:border-forest/40">
                <div>
                  <span className="lattice flex size-14 items-center justify-center rounded-control border border-border text-forest"><m.icon aria-hidden className="size-6" /></span>
                  <h2 className="mt-5 font-display text-2xl text-forest">{g.title}</h2>
                  <p className="mt-1 text-ink">{g.summary}</p>
                  <p className="mt-3 text-sm text-muted">{g.plannedSections.length} sections planned</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={isPubliclyPublished(g) ? 'published' : 'pending'} />
                  <ArrowRight aria-hidden className="size-5 text-forest transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
