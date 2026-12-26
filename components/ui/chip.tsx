// Small pill used for filters and mode toggles (category row, Campus /
// Neighborhood). Selection state is carried by aria-pressed or aria-current,
// not colour alone.
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const BASE =
  'shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition-colors';
const ON = 'bg-brand text-white';
const OFF = 'bg-surface-muted text-muted hover:bg-hairline';

export function Chip({
  active = false,
  className,
  ...props
}: ComponentProps<'button'> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(BASE, active ? ON : OFF, className)}
      {...props}
    />
  );
}

export function ChipLink({
  active = false,
  className,
  ...props
}: ComponentProps<typeof Link> & { active?: boolean }) {
  return (
    <Link
      aria-current={active ? 'page' : undefined}
      className={cn(BASE, active ? ON : OFF, className)}
      {...props}
    />
  );
}
