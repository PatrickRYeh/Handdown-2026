'use client';

// Relative timestamps that don't trip hydration (plan finding C4).
//
// formatRelativeTime() is time-dependent, so a client component that computes
// it during SSR and again at hydration can disagree across a minute boundary —
// React then logs a mismatch and repaints. useSyncExternalStore is the built-in
// answer for exactly this: the server snapshot is what hydration matches
// against, and the subscription re-reads the clock afterwards. The interval
// also keeps "2m ago" honest in a chat left open, which the old static string
// never did.
import { useCallback, useSyncExternalStore } from 'react';
import { formatRelativeTime } from '@/lib/format';

const TICK_MS = 30_000;

export function RelativeTime({
  iso,
  className,
}: {
  iso: string;
  className?: string;
}) {
  const subscribe = useCallback((onChange: () => void) => {
    const id = setInterval(onChange, TICK_MS);
    return () => clearInterval(id);
  }, []);

  const read = useCallback(() => formatRelativeTime(iso), [iso]);
  const label = useSyncExternalStore(subscribe, read, read);

  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {label}
    </time>
  );
}
