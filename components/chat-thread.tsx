"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { ConnectionNotice } from "@/components/live-updates";
import { MessageBox } from "@/components/message-box";
import { displayName } from "@/components/profile-details";
import { SoldBadge } from "@/components/sold-badge";
import { TimeAgo } from "@/components/time-ago";
import { Button } from "@/components/ui/button";
import { CHATS_KEY, markRead, messagesQuery, putMessage, sendMessage, type Chat } from "@/lib/chats";
import { formatPrice } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/** A message on its way. `problem` is set if it didn't get there. */
type Outgoing = { id: string; content: string; problem?: string };

export function ChatThread({ chat, uid }: { chat: Chat; uid: string }) {
  const queryClient = useQueryClient();
  const { data, isPending, isError, isFetching, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } = useInfiniteQuery(
    messagesQuery(createClient, chat.id),
  );
  const [text, setText] = useState("");
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const pageRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const messages = data?.pages.flatMap((page) => page.items).reverse() ?? [];
  const saved = new Set(messages.map((message) => message.id));
  // Live updates can deliver a message before our own request finishes.
  const waiting = outgoing.filter((message) => !saved.has(message.id));
  const lastRead = messages.findLast((message) => message.sender_uid === uid && message.read_at)?.id;
  const newest = waiting.at(-1)?.id ?? messages.at(-1)?.id;
  const hasUnread = messages.some((message) => message.sender_uid !== uid && !message.read_at);
  const name = displayName(chat.other.full_name);

  useEffect(() => {
    // The list is drawn from the bottom up, so 0 is the newest message.
    scrollRef.current?.scrollTo({ top: 0 });
  }, [newest]);

  // Load older messages when the top comes into view. After a failure, wait for "Try again".
  const canLoadMore = hasNextPage && !isFetching && !isFetchNextPageError;
  useEffect(() => {
    if (!canLoadMore || !topRef.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && fetchNextPage(), {
      root: scrollRef.current,
      rootMargin: "300px",
    });
    observer.observe(topRef.current);
    return () => observer.disconnect();
  }, [canLoadMore, fetchNextPage]);

  // Mark messages read, but only while someone is actually looking at them.
  useEffect(() => {
    if (!hasUnread) return;
    let timer: ReturnType<typeof setTimeout>;
    const mark = () => {
      clearTimeout(timer);
      if (document.visibilityState === "hidden") return;
      timer = setTimeout(() => markRead(createClient(), queryClient, chat.id, uid), 400);
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [hasUnread, newest, chat.id, uid, queryClient]);

  // iPhones slide the keyboard over the page. Fit the chat to what's left, so the box stays above it.
  useEffect(() => {
    const screen = window.visualViewport;
    const page = pageRef.current;
    if (!screen || !page) return;
    const fit = () => {
      if (screen.scale > 1.01) return; // Zoomed in, not a keyboard.
      page.style.height = `${screen.height}px`;
      page.style.transform = `translateY(${screen.offsetTop}px)`;
    };
    fit();
    screen.addEventListener("resize", fit);
    screen.addEventListener("scroll", fit);
    return () => {
      screen.removeEventListener("resize", fit);
      screen.removeEventListener("scroll", fit);
    };
  }, []);

  const discard = (id: string) => setOutgoing((current) => current.filter((message) => message.id !== id));

  /** Shows the message at once and sends it. One at a time, so they arrive in order. */
  function send(message: Outgoing) {
    const { id, content } = message;
    setOutgoing((current) => [...current.filter((item) => item.id !== id), { id, content }]);
    queueRef.current = queueRef.current.then(async () => {
      try {
        putMessage(queryClient, await sendMessage(createClient(), chat.id, uid, { id, content }));
        discard(id);
        void queryClient.invalidateQueries({ queryKey: CHATS_KEY });
      } catch (error) {
        const problem = (error as Error).message;
        setOutgoing((current) => current.map((item) => (item.id === id ? { ...item, problem } : item)));
      }
    });
  }

  return (
    <main ref={pageRef} className="fixed inset-x-0 top-0 mx-auto flex h-dvh max-w-2xl flex-col bg-background sm:border-x">
      <header className="flex flex-col border-b">
        <div className="flex items-center gap-2 px-2 py-2">
          <Button asChild variant="ghost" size="icon" className="size-11">
            <Link href="/chats" aria-label="Back to chats">
              <ChevronLeft aria-hidden className="size-6" />
            </Link>
          </Button>
          <Link href={`/profile/${chat.other.uid}`} className="flex min-w-0 items-center gap-3 rounded-lg py-1 pr-2">
            <Avatar name={name} path={chat.other.avatar_path} className="size-9 text-sm" />
            <h1 className="truncate text-lg font-semibold">{name}</h1>
          </Link>
        </div>
        {chat.listing ? (
          <Link href={`/listings/${chat.listing.id}`} className="flex items-center gap-3 border-t px-4 py-2">
            <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
              <ListingThumbnail id={chat.listing.id} title={chat.listing.title} path={chat.listing.thumbnail_path} sizes="40px" />
            </div>
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">{chat.listing.title}</p>
              <p className="text-muted-foreground">
                {formatPrice(chat.listing.price_cents)}
                {chat.listing.status === "sold" && <SoldBadge />}
              </p>
            </div>
          </Link>
        ) : (
          <p className="border-t px-4 py-2 text-sm text-muted-foreground">This listing was removed.</p>
        )}
        <ConnectionNotice />
      </header>

      {/* Reversed, so it starts at the newest message and stays put when older ones load above.
          The browser's own version of that (overflow-anchor) would fight it and jump. */}
      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-4 [overflow-anchor:none]">
        <div className="mb-auto flex flex-col gap-3 py-4">
          <div ref={topRef} />
          {(isPending || hasNextPage) && !isError && (
            <p role="status" className="text-center text-sm text-muted-foreground">Loading messages…</p>
          )}
          {isError && !isFetching && (
            <div role="alert" className="text-center text-sm">
              <p>Couldn&apos;t load {data ? "all the" : "your"} messages.</p>
              <Button variant="link" onClick={() => (isFetchNextPageError ? fetchNextPage() : refetch())}>
                Try again
              </Button>
            </div>
          )}
          {data && !hasNextPage && (
            <p className="flex items-start gap-2 rounded-xl bg-brand-soft p-3 text-sm">
              <ShieldCheck aria-hidden className="size-5 shrink-0 text-brand" />
              Meet in a public place on campus, and check the item before you pay.
            </p>
          )}
          <ol role="log" aria-label={`Messages with ${name}`} className="flex flex-col gap-3">
            {messages.map((message) => {
              const mine = message.sender_uid === uid;
              return (
                <Bubble key={message.id} mine={mine} name={name} avatar={chat.other.avatar_path} content={message.content}>
                  <TimeAgo iso={message.created_at} />
                  {message.id === lastRead && " · Read"}
                </Bubble>
              );
            })}
            {waiting.map((message) => (
              <Bubble key={message.id} mine name={name} avatar={null} content={message.content} faded={!message.problem}>
                {message.problem ? (
                  <span role="alert" className="flex flex-col items-end text-destructive">
                    {message.problem}
                    <span className="flex gap-1">
                      <Button variant="ghost" className="h-9 px-2" onClick={() => send(message)}>
                        Try again
                      </Button>
                      <Button variant="ghost" className="h-9 px-2" onClick={() => discard(message.id)}>
                        Remove
                      </Button>
                    </span>
                  </span>
                ) : (
                  "Sending…"
                )}
              </Bubble>
            ))}
          </ol>
        </div>
      </div>

      <div className="border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <MessageBox
          label={`Message ${name}`}
          text={text}
          onText={setText}
          onSend={() => {
            send({ id: crypto.randomUUID(), content: text.trim() });
            setText("");
          }}
        />
      </div>
    </main>
  );
}

type BubbleProps = { mine: boolean; name: string; avatar: string | null; content: string; faded?: boolean; children: React.ReactNode };

function Bubble({ mine, name, avatar, content, faded, children }: BubbleProps) {
  return (
    <li className={cn("flex gap-2", mine && "justify-end")}>
      {!mine && <Avatar name={name} path={avatar} className="size-8 text-xs" />}
      <div className={cn("flex max-w-[80%] flex-col gap-1", mine && "items-end")}>
        <p
          className={cn(
            "w-fit rounded-2xl px-4 py-2 wrap-anywhere whitespace-pre-wrap",
            mine ? "rounded-br-md bg-brand text-white" : "rounded-tl-md bg-muted",
            faded && "opacity-60",
          )}
        >
          <span className="sr-only">{mine ? "You: " : `${name}: `}</span>
          {content}
        </p>
        <div className="px-1 text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}
