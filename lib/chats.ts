import { infiniteQueryOptions, queryOptions, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/database.types";
import { olderThan, toPage, type Cursor } from "@/lib/pagination";

type Client = SupabaseClient<Database>;
export type Message = Tables<"messages">;
export type Chat = ReturnType<typeof toChat>;
type MessagePage = { items: Message[]; nextCursor: Cursor | null };

const PAGE_SIZE = 50;
export const MAX_MESSAGE = 2000;

export const CHATS_KEY = ["chats"] as const;
export const UNREAD_KEY = ["unread"] as const;
export const MESSAGES_KEY = ["messages"] as const;

// ── Conversations ──────────────────────────────────────────────────────────

const CHAT_COLUMNS = `id, buyer_uid, last_message, last_message_at,
  buyer:profiles!conversations_buyer_uid_fkey(uid, full_name, avatar_path),
  seller:profiles!conversations_seller_uid_fkey(uid, full_name, avatar_path),
  listing:listings(id, title, price_cents, status, thumbnail_path)` as const;

const selectChats = (supabase: Client) => supabase.from("conversations").select(CHAT_COLUMNS);
type ChatRow = NonNullable<Awaited<ReturnType<typeof selectChats>>["data"]>[number];

function toChat({ id, buyer_uid, buyer, seller, listing, last_message, last_message_at }: ChatRow, uid: string) {
  return {
    id,
    lastMessage: last_message ?? "",
    lastMessageAt: last_message_at,
    other: buyer_uid === uid ? seller : buyer,
    // Buyers can't read a deleted listing at all, but its owner still can.
    listing: listing?.status === "deleted" ? null : listing,
  };
}

/** One chat, or null if it doesn't exist or isn't yours. */
export async function fetchChat(supabase: Client, uid: string, id: string): Promise<Chat | null> {
  const { data, error } = await selectChats(supabase).eq("id", id).maybeSingle();
  if (error) throw error;
  return data && toChat(data, uid);
}

/** Your chats, most recent first. */
export const chatsQuery = (getClient: () => Client, uid: string) =>
  infiniteQueryOptions({
    queryKey: CHATS_KEY,
    queryFn: async ({ pageParam }) => {
      let query = selectChats(getClient())
        .not("last_message_at", "is", null)
        .order("last_message_at", { ascending: false })
        .limit(PAGE_SIZE);
      if (pageParam) query = query.lt("last_message_at", pageParam);
      const { data, error } = await query;
      if (error) throw error;
      return data.map((row) => toChat(row, uid));
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => (page.length === PAGE_SIZE ? page[page.length - 1].lastMessageAt : null),
    refetchOnMount: "always",
  });

/** How many unread messages each chat has. Chats with none are left out. */
export const unreadQuery = (getClient: () => Client) =>
  queryOptions({
    queryKey: UNREAD_KEY,
    queryFn: async () => {
      const { data, error } = await getClient().rpc("unread_counts");
      if (error) throw error;
      return Object.fromEntries(data.map((row) => [row.conversation_id, row.unread])) as Record<string, number>;
    },
  });

// ── Messages ───────────────────────────────────────────────────────────────

/** A chat's messages, newest first, 50 at a time. */
export const messagesQuery = (getClient: () => Client, chatId: string) =>
  infiniteQueryOptions({
    queryKey: [...MESSAGES_KEY, chatId],
    queryFn: async ({ pageParam }): Promise<MessagePage> => {
      let query = getClient()
        .from("messages")
        .select("*")
        .eq("conversation_id", chatId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(PAGE_SIZE + 1);
      if (pageParam) query = query.or(olderThan(pageParam));
      const { data, error } = await query;
      if (error) throw error;
      return toPage(data, PAGE_SIZE);
    },
    initialPageParam: null as Cursor | null,
    getNextPageParam: (page) => page.nextCursor,
    // A message can arrive after the server drew the page but before live updates know about it.
    refetchOnMount: "always",
  });

/** Adds or updates one message in an open chat, without loading the chat again. */
export function putMessage(queryClient: QueryClient, message: Message) {
  const queryKey = [...MESSAGES_KEY, message.conversation_id];
  // A load that's already running may have missed this message and would then
  // wipe it out, so start that load again.
  if (queryClient.isFetching({ queryKey }) > 0) void queryClient.invalidateQueries({ queryKey });

  queryClient.setQueryData<InfiniteData<MessagePage, Cursor | null>>(queryKey, (old) => {
    if (!old) return old;
    const known = old.pages.some((page) => page.items.some(({ id }) => id === message.id));
    const pages = old.pages.map((page, index) => {
      if (known) return { ...page, items: page.items.map((item) => (item.id === message.id ? message : item)) };
      if (index > 0) return page;
      const items = [message, ...page.items].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      return { ...page, items };
    });
    return { ...old, pages };
  });
}

/** Marks everything you've received in this chat as read. */
export async function markRead(supabase: Client, queryClient: QueryClient, chatId: string, uid: string) {
  const { data, error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", chatId)
    .neq("sender_uid", uid)
    .is("read_at", null)
    .select("*");
  // Not worth interrupting anyone. It runs again when the chat is next opened.
  if (error) return console.error("Couldn't mark messages read", error.message);
  for (const message of data) putMessage(queryClient, message);
  await queryClient.invalidateQueries({ queryKey: UNREAD_KEY });
}

// ── Sending ────────────────────────────────────────────────────────────────

const giveUp = () => AbortSignal.timeout(15_000);

function explain(error: { message: string }): Error {
  if (error.message.startsWith("Rate limit")) return new Error("You're sending messages too quickly. Wait a moment, then try again.");
  if (error.message === "Listing unavailable") return new Error("This listing is no longer available.");
  return new Error("Couldn't send your message. Check your connection and try again.");
}

type Draft = { id: string; content: string };

/** Safe to repeat with the same draft: the id stops it being saved twice. */
export async function sendMessage(supabase: Client, chatId: string, uid: string, { id, content }: Draft): Promise<Message> {
  const table = supabase.from("messages");
  const { error } = await table
    .upsert({ id, conversation_id: chatId, sender_uid: uid, content }, { onConflict: "id", ignoreDuplicates: true })
    .abortSignal(giveUp());
  if (error) throw explain(error);
  const saved = await supabase.from("messages").select("*").eq("id", id).abortSignal(giveUp()).single();
  if (saved.error) throw explain(saved.error);
  return saved.data;
}

/** Messages the seller of a listing and returns the chat's id. Also safe to repeat. */
export async function startChat(supabase: Client, listingId: string, { id, content }: Draft): Promise<string> {
  const { data, error } = await supabase
    .rpc("start_conversation", { p_listing_id: listingId, p_message_id: id, p_message: content })
    .abortSignal(giveUp());
  if (error) throw explain(error);
  return data;
}
