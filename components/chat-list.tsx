"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ChatListSkeleton } from "@/components/chat-list-skeleton";
import { ListingThumbnail } from "@/components/listing-thumbnail";
import { Notice } from "@/components/notice";
import { displayName } from "@/components/profile-details";
import { TimeAgo } from "@/components/time-ago";
import { Button } from "@/components/ui/button";
import { UnreadBadge } from "@/components/unread-badge";
import { chatsQuery, unreadQuery, type Chat } from "@/lib/chats";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function ChatList({ uid }: { uid: string }) {
  const { data, isPending, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(
    chatsQuery(createClient, uid),
  );
  const { data: unread = {} } = useQuery(unreadQuery(createClient));
  const chats = data?.pages.flat() ?? [];

  if (isPending) return <ChatListSkeleton />;
  if (chats.length === 0) {
    return isError ? (
      <Notice title="Couldn't load your chats" action="Try again" onAction={() => refetch()}>
        Check your connection and try again.
      </Notice>
    ) : (
      <Notice title="No conversations yet">Start messaging sellers from listing pages!</Notice>
    );
  }
  return (
    <>
      <ul className="divide-y">
        {chats.map((chat) => (
          <li key={chat.id}>
            <ChatRow chat={chat} unread={unread[chat.id] ?? 0} />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <Button variant="outline" className="mx-auto my-4 h-11 px-5" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          {isFetchingNextPage ? "Loading…" : "Show older chats"}
        </Button>
      )}
    </>
  );
}

function ChatRow({ chat: { id, other, listing, lastMessage, lastMessageAt }, unread }: { chat: Chat; unread: number }) {
  const name = displayName(other.full_name);
  const letters = [...lastMessage.replace(/\s+/g, " ")];
  return (
    <Link href={`/chats/${id}`} className={cn("flex items-center gap-3 px-4 py-3", unread > 0 && "bg-brand-soft")}>
      <Avatar name={name} path={other.avatar_path} className={unread > 0 ? "bg-background" : undefined} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className={cn("truncate", unread > 0 ? "font-semibold" : "font-medium")}>{name}</p>
          {lastMessageAt && <TimeAgo iso={lastMessageAt} className="ml-auto shrink-0 text-xs text-muted-foreground" />}
        </div>
        <p className="truncate text-xs text-muted-foreground">{listing?.title ?? "Listing removed"}</p>
        <div className="flex items-center gap-2">
          <p className={cn("min-w-0 flex-1 truncate text-sm", unread > 0 ? "font-medium" : "text-muted-foreground")}>
            {letters.length > 50 ? `${letters.slice(0, 50).join("")}…` : letters.join("")}
          </p>
          <UnreadBadge count={unread} />
        </div>
      </div>
      {listing && (
        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted text-base">
          <ListingThumbnail id={listing.id} title={listing.title} path={listing.thumbnail_path} sizes="40px" />
        </div>
      )}
    </Link>
  );
}
