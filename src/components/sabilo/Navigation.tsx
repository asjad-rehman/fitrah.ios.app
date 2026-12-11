import { Link, useLocation } from 'wouter';
import { BookOpen, CircleUserRound, MessageCircleQuestion, Route as RouteIcon } from 'lucide-react';
import { Emblem } from './Emblem';
import { cn } from './cn';

const items = [
  { href: '/', label: 'Journey', icon: RouteIcon, match: (p: string) => p === '/' || p.startsWith('/lesson') },
  { href: '/practice', label: 'Practice', icon: BookOpen, match: (p: string) => p.startsWith('/practice') || p.startsWith('/ramadan') },
  { href: '/ask', label: 'Ask', icon: MessageCircleQuestion, match: (p: string) => p.startsWith('/ask') },
  { href: '/profile', label: 'Profile', icon: CircleUserRound, match: (p: string) => p.startsWith('/profile') },
];

export function DesktopHeader() {
  const [loc] = useLocation();
  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-control" data-testid="link-home">
          <Emblem size={32} />
          <span className="font-display text-xl text-forest">Sabilo</span>
        </Link>
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((it) => {
              const active = it.match(loc);
              return (
                <li key={it.href}>
                  <Link href={it.href} aria-current={active ? 'page' : undefined} data-testid={'nav-desktop-' + it.label.toLowerCase()}
                    className={cn('inline-flex min-h-11 items-center gap-2 rounded-control px-4 font-medium transition-colors',
                      active ? 'bg-forest text-canvas' : 'text-ink hover:bg-sage hover:text-forest')}>
                    <it.icon aria-hidden className="size-4" />{it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function MobileNav() {
  const [loc] = useLocation();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {items.map((it) => {
          const active = it.match(loc);
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? 'page' : undefined} data-testid={'nav-mobile-' + it.label.toLowerCase()}
                className={cn('flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors',
                  active ? 'text-forest' : 'text-muted hover:text-forest')}>
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', active && 'bg-sage')}>
                  <it.icon aria-hidden className="size-5" />
                </span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
