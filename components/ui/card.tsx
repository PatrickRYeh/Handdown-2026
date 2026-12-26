// The rounded, hairline-bordered block used on six screens. Border and radius
// are spent here and nowhere else, so a card always reads as one object.
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const BASE = 'rounded-2xl border border-hairline bg-surface';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn(BASE, 'p-5', className)} {...props} />;
}

/** A whole card that navigates — seller card, "Your Listings" row. */
export function CardLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(BASE, 'p-5 transition-colors hover:bg-surface-hover', className)}
      {...props}
    />
  );
}

/** Stacked label/value rows inside one bordered container (profile screens). */
export function RowGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(BASE, 'flex flex-col divide-y divide-hairline px-5', className)}
      {...props}
    />
  );
}

export function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-4">
      <span className="text-sm font-medium">{label}</span>
      <span className="text-sm text-muted">{children}</span>
    </div>
  );
}
