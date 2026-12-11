import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'wouter';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'text';

export function buttonClasses(variant: ButtonVariant = 'primary', className?: string) {
  return cn(
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-5 py-2.5 text-base font-semibold transition-colors duration-200 select-none',
    'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed',
    variant === 'primary' && 'bg-forest text-canvas hover:bg-forest-hover disabled:bg-border disabled:text-muted aria-disabled:bg-border aria-disabled:text-muted',
    variant === 'secondary' && 'border border-forest/30 bg-surface text-forest hover:border-forest hover:bg-sage disabled:border-border disabled:text-muted disabled:bg-surface',
    variant === 'text' && 'px-3 text-forest underline-offset-4 hover:underline disabled:text-muted disabled:no-underline',
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', loading = false, className, children, disabled, type = 'button', ...rest }, ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClasses(variant, className)} {...rest}>
      {loading && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
});

export function LinkButton({ href, variant = 'primary', className, children, ...rest }: { href: string; variant?: ButtonVariant; className?: string; children: ReactNode; 'data-testid'?: string }) {
  return <Link href={href} className={buttonClasses(variant, className)} {...rest}>{children}</Link>;
}
