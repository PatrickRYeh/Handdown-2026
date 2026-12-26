"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import { CHATS_KEY, MESSAGES_KEY, putMessage, UNREAD_KEY, type Message } from "@/lib/chats";
import { createClient } from "@/lib/supabase/client";

const LiveContext = createContext(true);

/** Shown in chats while the live connection is down. */
export function ConnectionNotice() {
  if (useContext(LiveContext)) return null;
  return (
    <p role="status" className="bg-muted px-4 py-2 text-center text-sm text-muted-foreground">
      Reconnecting. New messages may take a moment.
    </p>
  );
}

const MAX_WAIT = 30_000;
const AWAY = 10_000;
let closing: Promise<unknown> = Promise.resolve();

/** Drops the connection itself, not just the subscription: after a phone sleeps it can look open but be dead. */
async function close(channel: RealtimeChannel) {
  const supabase = createClient();
  await supabase.realtime.disconnect();
  await supabase.removeChannel(channel);
}

/**
 * Keeps chats and unread counts live, with one connection for the whole app.
 * The database only sends people messages from their own chats.
 */
export function LiveUpdates({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  // Assumed fine until it fails, so the notice doesn't flash on every visit.
  const [live, setLive] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let channel: RealtimeChannel | undefined;
    let attempt = 0; // Goes up with every new connection, so late news from an old one is ignored.
    let failures = 0;
    let hiddenAt = 0;
    let retryTimer: ReturnType<typeof setTimeout>;
    let listTimer: ReturnType<typeof setTimeout>;

    const invalidate = (...keys: (readonly string[])[]) =>
      keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
    const catchUp = () => invalidate(CHATS_KEY, UNREAD_KEY, MESSAGES_KEY);

    function receive({ new: message }: { new: Message }) {
      putMessage(queryClient, message);
      // Reading a chat updates many messages at once, so wait and reload the lists just once.
      clearTimeout(listTimer);
      listTimer = setTimeout(() => invalidate(CHATS_KEY, UNREAD_KEY), 300);
    }

    async function connect() {
      const mine = ++attempt;
      clearTimeout(retryTimer);
      if (channel) closing = close(channel);
      channel = undefined;
      await closing.catch(() => {});
      // Without the person's sign-in, the database would hide every message.
      await supabase.realtime.setAuth().catch(() => {});
      if (mine !== attempt) return;

      const table = { schema: "public", table: "messages" } as const;
      channel = supabase
        // "wait" holds back SUBSCRIBED until messages are really flowing.
        .channel(`messages-${crypto.randomUUID()}`, { config: { postgres_changes_options: { wait: true } } })
        .on<Message>("postgres_changes", { event: "INSERT", ...table }, receive)
        .on<Message>("postgres_changes", { event: "UPDATE", ...table }, receive)
        .subscribe((status) => {
          if (mine !== attempt) return;
          if (status === "SUBSCRIBED") {
            failures = 0;
            setLive(true);
            catchUp(); // Fetches whatever arrived while we weren't connected.
          } else {
            setLive(false);
            clearTimeout(retryTimer);
            retryTimer = setTimeout(connect, Math.min(1000 * 2 ** failures++, MAX_WAIT));
          }
        });
    }

    function onVisibility() {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else if (Date.now() - hiddenAt > AWAY) {
        catchUp();
        void connect();
      }
    }
    const onOnline = () => void connect();
    const onOffline = () => setLive(false);

    void connect();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      attempt++;
      clearTimeout(retryTimer);
      clearTimeout(listTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if (channel) closing = close(channel);
    };
  }, [queryClient]);

  // Some networks block live connections. Check for messages the ordinary way until it's back.
  useEffect(() => {
    if (live) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      for (const queryKey of [CHATS_KEY, UNREAD_KEY, MESSAGES_KEY]) void queryClient.invalidateQueries({ queryKey });
    }, 15_000);
    return () => clearInterval(timer);
  }, [live, queryClient]);

  return <LiveContext value={live}>{children}</LiveContext>;
}
