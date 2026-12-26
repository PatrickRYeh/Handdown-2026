import { infiniteQueryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Enums } from "@/lib/database.types";

export type Category = Enums<"category">;
export type Condition = Enums<"condition">;
export type FeedFilter = { search?: string; category?: Category | null };
export type FeedCursor = { createdAt: string; id: string };
export type FeedPage = Awaited<ReturnType<typeof fetchFeedPage>>;
export type FeedListing = FeedPage["items"][number];

export const PAGE_SIZE = 20;
const CAMPUS = process.env.NEXT_PUBLIC_DEFAULT_CAMPUS || "ucberkeley";

/** Every feed's cache key starts with this. Invalidate it after changing a listing. */
export const FEED_KEY = ["feed"] as const;

/**
 * One page of the feed, newest first. The cursor is the last listing shown, not
 * a page number, so new listings arriving mid-scroll can't cause repeats or gaps.
 */
export async function fetchFeedPage(
  supabase: SupabaseClient<Database>,
  { search = "", category = null }: FeedFilter = {},
  cursor: FeedCursor | null = null,
) {
  let query = supabase
    .from("listings")
    .select("id, title, price_cents, condition, thumbnail_path, created_at")
    .eq("status", "active")
    .eq("campus", CAMPUS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    // One extra row tells us whether there's another page.
    .limit(PAGE_SIZE + 1);

  if (cursor) {
    const { createdAt, id } = cursor;
    query = query.or(`created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`);
  }
  // Escaped so that "%" and "_" are searched for literally, not as wildcards.
  if (search) query = query.ilike("title", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) throw error;

  const items = data.slice(0, PAGE_SIZE);
  const last = items.at(-1);
  return {
    items,
    nextCursor: data.length > PAGE_SIZE && last ? { createdAt: last.created_at, id: last.id } : null,
  };
}

/** Shared by the server (first page) and the browser (the rest). */
export const feedQuery = (getClient: () => SupabaseClient<Database>, filter: FeedFilter = {}) =>
  infiniteQueryOptions({
    queryKey: [...FEED_KEY, { search: filter.search ?? "", category: filter.category ?? null }],
    queryFn: ({ pageParam }) => fetchFeedPage(getClient(), filter, pageParam),
    initialPageParam: null as FeedCursor | null,
    getNextPageParam: (page) => page.nextCursor,
  });
