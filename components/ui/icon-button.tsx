// A round tap target holding a single icon. `label` is required and becomes the
// aria-label — an icon-only control with no accessible name is a bug, so the
// type system makes it impossible to write one.
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const BASE =
  'inline-flex items-center justify-center rounded-full p-2 transition-colors';
const TONES = {
  default: 'text-foreground hover:bg-surface-muted',
  muted: 'text-muted hover:bg-surface-muted hover:text-foreground',
  danger: 'text-muted hover:bg-danger-soft hover:text-danger',
  brand: 'bg-brand text-white hover:bg-brand-light disabled:opacity-40',
} as const;

type Tone = keyof typeof TONES;

export function IconButton({
  label,
  tone = 'default',
  className,
  ...props
}: Omit<ComponentProps<'button'>, 'aria-label'> & { label: string; tone?: Tone }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(BASE, TONES[tone], className)}
      {...props}
    />
  );
}

export function LinkIconButton({
  label,
  tone = 'default',
  className,
  ...props
}: Omit<ComponentProps<typeof Link>, 'aria-label'> & {
  label: string;
  tone?: Tone;
}) {
  return (
    <Link
      aria-label={label}
      className={cn(BASE, TONES[tone], className)}
      {...props}
    />
  );
}
