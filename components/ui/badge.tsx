import { cn } from '@/lib/cn';

const TONES = {
  brand: 'bg-brand text-white',
  neutral: 'bg-foreground text-white',
  muted: 'bg-surface-muted text-muted',
  danger: 'bg-danger text-white',
} as const;

/** Unread counts, "Sold", "Cover" — one shape, four tones. */
export function Badge({
  tone = 'brand',
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof TONES }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold',
        TONES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

/** Circular count badge that stays round at one digit and grows past two. */
export function CountBadge({ count, label }: { count: number; label: string }) {
  return (
    <span
      aria-label={label}
      className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white"
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
