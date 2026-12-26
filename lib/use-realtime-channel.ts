'use client';

// Supabase Realtime subscription with connection state and recovery
// (plan finding C2).
//
// Both chat surfaces previously called `.subscribe()` and threw away the status
// argument. A CHANNEL_ERROR, a TIMED_OUT handshake, or a phone leaving wifi
// therefore left the UI looking fine while silently receiving nothing — the
// exact failure that showed up once as a 15-second timeout during testing. This
// hook surfaces the state, retries with exponential backoff, and tells the
// caller when a connection came back so it can fetch whatever it missed while
// it was down.
import { useEffect, useRef, useState } from 'react';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { createRealtimeClient } from '@/lib/supabase/client';

export type RealtimeStatus = 'connecting' | 'live' | 'reconnecting';

const MAX_BACKOFF_MS = 30_000;

export function useRealtimeChannel(
  /** Channel name. Changing it tears down and re-subscribes. */
  name: string,
  /** Attach handlers to the channel. Called again on every reconnect. */
  setup: (channel: RealtimeChannel) => RealtimeChannel,
  /** Fired after a *re*connection (never the first), to catch up on the gap. */
  onReconnect?: () => void,
): RealtimeStatus {
  const [status, setStatus] = useState<RealtimeStatus>('connecting');

  // Handlers are re-read through refs so a caller doesn't have to memoize them
  // to avoid thrashing the socket on every render. They are assigned in an
  // effect rather than during render — writing a ref while rendering is unsafe
  // under concurrent rendering, and the socket callbacks only ever fire later.
  const setupRef = useRef(setup);
  const reconnectRef = useRef(onReconnect);
  useEffect(() => {
    setupRef.current = setup;
    reconnectRef.current = onReconnect;
  });

  useEffect(() => {
    let cancelled = false;
    let supabase: SupabaseClient | null = null;
    let channel: RealtimeChannel | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let hasConnectedOnce = false;

    function teardown() {
      if (supabase && channel) supabase.removeChannel(channel);
      channel = null;
    }

    function scheduleRetry() {
      if (cancelled || retryTimer) return;
      const delay = Math.min(1000 * 2 ** attempt, MAX_BACKOFF_MS);
      attempt += 1;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        if (cancelled) return;
        teardown();
        void connect();
      }, delay);
    }

    async function connect() {
      if (cancelled) return;
      try {
        // The socket must carry the user JWT or RLS drops every event.
        supabase = await createRealtimeClient();
      } catch {
        setStatus('reconnecting');
        scheduleRetry();
        return;
      }
      if (cancelled) return;

      channel = setupRef.current(supabase.channel(name)).subscribe((state) => {
        if (cancelled) return;
        if (state === 'SUBSCRIBED') {
          attempt = 0;
          setStatus('live');
          if (hasConnectedOnce) reconnectRef.current?.();
          hasConnectedOnce = true;
        } else if (
          state === 'CHANNEL_ERROR' ||
          state === 'TIMED_OUT' ||
          state === 'CLOSED'
        ) {
          setStatus('reconnecting');
          scheduleRetry();
        }
      });
    }

    // Coming back from a locked screen or a dead tunnel should retry now
    // rather than waiting out the current backoff.
    function nudge() {
      if (cancelled || document.visibilityState !== 'visible') return;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
        attempt = 0;
        teardown();
        void connect();
      }
    }

    void connect();
    window.addEventListener('online', nudge);
    document.addEventListener('visibilitychange', nudge);

    return () => {
      cancelled = true;
      window.removeEventListener('online', nudge);
      document.removeEventListener('visibilitychange', nudge);
      if (retryTimer) clearTimeout(retryTimer);
      teardown();
    };
  }, [name]);

  return status;
}
