import { Spinner } from '@/components/ui/spinner';
import type { RealtimeStatus } from '@/lib/use-realtime-channel';

/**
 * Shown only while a Realtime channel is down. Silent when live, and silent on
 * the very first connect, so a normal page load never flashes a warning.
 */
export function RealtimeStatusBar({ status }: { status: RealtimeStatus }) {
  if (status !== 'reconnecting') return null;
  return (
    <p
      role="status"
      className="flex items-center justify-center gap-2 bg-surface-muted px-4 py-1.5 text-xs text-muted"
    >
      <Spinner className="h-3 w-3 animate-spin" />
      Reconnecting — new messages may be delayed
    </p>
  );
}
