'use client';

// Conversations list rows (PRD §7.2): avatar, name, listing thumbnail, last
// message preview, relative time, unread badge + tint. Realtime keeps it fresh;
// if the socket drops, the status bar says so instead of the list quietly going
// stale.
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { useRealtimeChannel } from '@/lib/use-realtime-channel';
import type { Conversation } from '@/lib/types';
import { ChatsIcon } from '@/components/icons';
import {
  CountBadge,
  EmptyState,
  LinkButton,
  RealtimeStatusBar,
  RelativeTime,
} from '@/components/ui';
import { cn } from '@/lib/cn';

export function ConversationList({
  conversations,
}: {
  conversations: Conversation[];
}) {
  const router = useRouter();

  // RLS scopes these events to conversations I participate in, so a blanket
  // subscription is safe. router.refresh() re-runs the server query, which is
  // also exactly what we want after a reconnect.
  const status = useRealtimeChannel(
    'conversations-list',
    (channel) =>
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => router.refresh(),
      ),
    () => router.refresh(),
  );

  if (conversations.length === 0) {
    return (
      <>
        <RealtimeStatusBar status={status} />
        <EmptyState
          icon={<ChatsIcon className="h-10 w-10" />}
          title="No conversations yet"
          description="Start messaging sellers from listing pages and your chats appear here."
          action={
            <LinkButton href="/campus" pill>
              Browse listings
            </LinkButton>
          }
        />
      </>
    );
  }

  return (
    <>
      <RealtimeStatusBar status={status} />
      <ul className="flex flex-col">
        {conversations.map((c) => {
          const unread = c.unread_count > 0;
          return (
            <li key={c.id}>
              <Link
                href={`/chats/${c.id}`}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-hover',
                  unread && 'bg-brand-soft',
                )}
              >
                <Avatar
                  name={c.other_participant_name}
                  url={c.other_participant_avatar_url}
                  size={48}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p
                      className={cn(
                        'truncate text-sm',
                        unread ? 'font-semibold' : 'font-medium',
                      )}
                    >
                      {c.other_participant_name}
                    </p>
                    {c.last_message_at && (
                      <RelativeTime
                        iso={c.last_message_at}
                        className="shrink-0 text-xs text-muted"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={cn(
                        'truncate text-sm',
                        unread ? 'text-foreground' : 'text-muted',
                      )}
                    >
                      {truncatePreview(c.last_message)}
                    </p>
                    {unread && (
                      <CountBadge
                        count={c.unread_count}
                        label={`${c.unread_count} unread`}
                      />
                    )}
                  </div>
                </div>
                {c.listing_thumbnail_url && (
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                    <Image
                      src={c.listing_thumbnail_url}
                      alt=""
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ≤50 chars with ellipsis (PRD §7.2).
function truncatePreview(text: string | null): string {
  if (!text) return 'No messages yet';
  return text.length > 50 ? `${text.slice(0, 50)}…` : text;
}
