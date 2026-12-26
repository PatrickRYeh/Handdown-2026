"use client";

import { useSyncExternalStore } from "react";
import { formatRelativeTime } from "@/lib/format";

const MINUTE = 60_000;
const everyMinute = (update: () => void) => {
  const timer = setInterval(update, MINUTE / 2);
  return () => clearInterval(timer);
};

/** "5m ago", kept up to date. Blank until the browser takes over, because the server doesn't know your time zone. */
export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  const minute = useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / MINUTE), () => null);
  return (
    <time dateTime={iso} className={className}>
      {minute === null ? "\u00a0" : formatRelativeTime(iso, new Date(minute * MINUTE))}
    </time>
  );
}
