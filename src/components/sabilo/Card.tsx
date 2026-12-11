import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export function Card({ className, tone = 'surface', ...rest }: HTMLAttributes<HTMLDivElement> & { tone?: 'surface' | 'forest' | 'parchment' }) {
  return (
    <div
      className={cn(
        'rounded-card border p-5 sm:p-7',
        tone === 'surface' && 'border-border bg-surface shadow-[0_1px_0_rgba(23,61,50,.04),0_12px_32px_-20px_rgba(23,61,50,.25)]',
        tone === 'forest' && 'border-forest bg-forest text-canvas',
        tone === 'parchment' && 'border-border bg-parchment',
        className,
      )}
      {...rest}
    />
  );
}
