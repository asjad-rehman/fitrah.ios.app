import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-forest)] text-[var(--color-surface)] border border-transparent hover:bg-[var(--color-forest-hover)] active:opacity-95',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-forest)] border border-[var(--color-border)] hover:bg-[var(--color-forest-soft)] hover:border-[var(--color-forest)]',
  ghost:
    'bg-transparent text-[var(--color-forest)] border border-transparent hover:bg-[var(--color-forest-soft)]',
  danger:
    'bg-[var(--color-error-soft)] text-[var(--color-error)] border border-[var(--color-error)] hover:bg-[var(--color-error)] hover:text-[var(--color-surface)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-[44px] min-w-[44px] px-5 py-2.5 text-base',
  sm: 'min-h-[44px] min-w-[44px] px-4 py-2 text-sm',
};

/**
 * Primary accessible button meeting the 44x44 CSS pixel tap target guideline.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  icon,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      <span>{children}</span>
    </button>
  );
}
