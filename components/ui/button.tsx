// The one button in the app. Before this, 32 distinct hand-written pill and
// button class strings were spread across app/ and components/ — same intent,
// drifting padding, radius, and hover colour. Anything that looks like a button
// now comes from here.
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from '@/components/ui/spinner';

export type ButtonVariant = 'primary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-light',
  outline:
    'border border-hairline-strong text-foreground hover:bg-surface-hover',
  danger: 'bg-danger text-white hover:bg-danger-strong',
  ghost: 'text-brand hover:bg-brand-soft',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-4 py-3 text-base',
};

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Fully rounded pill (headers, chips-as-actions) instead of a rounded rect. */
  pill?: boolean;
  fullWidth?: boolean;
}

export function buttonClass({
  variant = 'primary',
  size = 'md',
  pill = false,
  fullWidth = false,
}: ButtonStyleProps = {}) {
  return cn(
    'inline-flex items-center justify-center gap-1.5 font-semibold transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-60',
    pill ? 'rounded-full' : 'rounded-lg',
    fullWidth && 'w-full',
    SIZES[size],
    VARIANTS[variant],
  );
}

export function Button({
  variant,
  size,
  pill,
  fullWidth,
  loading = false,
  disabled,
  children,
  className,
  ...props
}: ComponentProps<'button'> & ButtonStyleProps & { loading?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(buttonClass({ variant, size, pill, fullWidth }), className)}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Same surface as Button, but navigates. Use for anything that changes route. */
export function LinkButton({
  variant,
  size,
  pill,
  fullWidth,
  className,
  ...props
}: ComponentProps<typeof Link> & ButtonStyleProps) {
  return (
    <Link
      className={cn(buttonClass({ variant, size, pill, fullWidth }), className)}
      {...props}
    />
  );
}
