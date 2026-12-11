import type { ComponentType } from 'react';
import { Compass, HandHeart, MessageCircleQuestion, User } from 'lucide-react';

export type NavDestination = 'journey' | 'practice' | 'ask' | 'profile';

export interface NavigationProps {
  active: NavDestination;
  onNavigate: (destination: NavDestination) => void;
  askAvailable?: boolean;
}

const navItems: Array<{
  id: NavDestination;
  label: string;
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'journey', label: 'Journey', Icon: Compass },
  { id: 'practice', label: 'Practice', Icon: HandHeart },
  { id: 'ask', label: 'Ask', Icon: MessageCircleQuestion },
  { id: 'profile', label: 'Profile', Icon: User },
];

/**
 * Responsive primary navigation: bottom bar on mobile, header rail on desktop.
 */
export function Navigation({ active, onNavigate, askAvailable = false }: NavigationProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-sm md:static md:border-t-0 md:bg-transparent"
    >
      <ul className="mx-auto flex max-w-4xl items-center justify-around gap-1 px-2 py-1.5 md:justify-end md:gap-2 md:px-0 md:py-0">
        {navItems.map(({ id, label, Icon }) => {
          const isCurrent = active === id;
          return (
            <li key={id} className="flex-1 md:flex-initial">
              <button
                type="button"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => onNavigate(id)}
                className={[
                  'flex min-h-[44px] w-full flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] px-2 py-1.5 text-xs font-semibold transition-colors md:flex-row md:gap-2 md:px-3.5 md:text-sm',
                  isCurrent
                    ? 'bg-[var(--color-forest)] text-[var(--color-surface)]'
                    : 'text-[var(--color-muted)] hover:bg-[var(--color-forest-soft)] hover:text-[var(--color-forest)]',
                ].join(' ')}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden={true} />
                <span>{label}</span>
                {id === 'ask' && !askAvailable ? (
                  <span className="sr-only">(currently unavailable)</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
