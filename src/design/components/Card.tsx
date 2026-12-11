import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tone?: 'default' | 'subtle' | 'accent';
  padding?: 'sm' | 'md' | 'lg';
}

const toneClasses: Record<NonNullable<CardProps['tone']>, string> = {
  default: 'bg-[var(--color-surface)] border border-[var(--color-border)]',
  subtle: 'bg-[var(--color-surface-subtle)] border border-[var(--color-border)]',
  accent:
    'bg-[var(--color-surface)] border border-[var(--color-border)] border-l-4 border-l-[var(--color-gold)]',
};

const paddingClasses: Record<NonNullable<CardProps['padding']>, string> = {
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

/**
 * Surface container using Sabilo card radius, soft border, and generous whitespace.
 */
export function Card({
  children,
  tone = 'default',
  padding = 'md',
  className = '',
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rounded-[var(--radius-card)] shadow-[var(--shadow-card)]',
        toneClasses[tone],
        paddingClasses[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
