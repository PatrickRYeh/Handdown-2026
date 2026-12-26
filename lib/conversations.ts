// Conversations list query (PRD §5.3). RLS already restricts rows to
// conversations the user participates in; this maps them to the Conversation
// view-model (other participant + listing context + unread count).
import type { SupabaseClient } from '@supabase/supabase-js';
import { CONVERSATION_LIST_SELECT } from '@/lib/profiles';
import type { Conversation } from '@/lib/types';

interface ParticipantRow {
  uid: string;
  full_name: string;
  avatar_url: string | null;
}

interface ConversationRow {
  id: string;
  listing_id: string | null;
  buyer_uid: string;
  seller_uid: string;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
  listing: { id: string; title: string; thumbnail_url: string | null } | null;
  buyer: ParticipantRow;
  seller: ParticipantRow;
}

export async function fetchConversations(
  supabase: SupabaseClient,
  uid: string,
): Promise<Conversation[]> {
  const [{ data: rows, error }, { data: unreadRows }] = await Promise.all([
    supabase
      .from('conversations')
      .select(CONVERSATION_LIST_SELECT)
      .order('last_message_at', { ascending: false, nullsFirst: false }),
    // Counts are aggregated in SQL (migration 0002). Fetching one row per
    // unread message silently truncated at PostgREST's 1000-row cap, which
    // undercounted badges for anyone with a busy inbox (plan finding C9).
    supabase.rpc('unread_counts'),
  ]);
  if (error) throw new Error(error.message);

  const unreadByConversation = new Map<string, number>(
    ((unreadRows ?? []) as { conversation_id: string; unread: number }[]).map(
      (r) => [r.conversation_id, r.unread],
    ),
  );

  return ((rows ?? []) as unknown as ConversationRow[]).map((row) => {
    const other = row.buyer_uid === uid ? row.seller : row.buyer;
    return {
      id: row.id,
      listing_id: row.listing?.id ?? null,
      listing_title: row.listing?.title ?? null,
      listing_thumbnail_url: row.listing?.thumbnail_url ?? null,
      other_participant_uid: other.uid,
      other_participant_name: other.full_name,
      other_participant_avatar_url: other.avatar_url,
      last_message: row.last_message,
      last_message_at: row.last_message_at,
      unread_count: unreadByConversation.get(row.id) ?? 0,
      created_at: row.created_at,
    };
  });
}
