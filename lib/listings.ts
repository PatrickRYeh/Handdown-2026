import { infiniteQueryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Enums } from "@/lib/database.types";
import { olderThan, toPage, type Cursor } from "@/lib/pagination";

export type Category = Enums<"category">;
export type Condition = Enums<"condition">;
export type FeedFilter = { search?: string; category?: Category | null; region?: string | null };
export type FeedCursor = Cursor;
export type FeedPage = Awaited<ReturnType<typeof fetchFeedPage>>;
export type FeedListing = FeedPage["items"][number];

export const PAGE_SIZE = 20;
const CAMPUS = process.env.NEXT_PUBLIC_DEFAULT_CAMPUS || "ucberkeley";

/** Every feed's cache key starts with this. Invalidate it after changing a listing. */
export const FEED_KEY = ["feed"] as const;

/** One page of the feed, newest first. */
export async function fetchFeedPage(
  supabase: SupabaseClient<Database>,
  { search = "", category = null, region = null }: FeedFilter = {},
  cursor: FeedCursor | null = null,
) {
  let query = supabase
    .from("listings")
    .select("id, title, price_cents, condition, thumbnail_path, created_at")
    .eq("status", "active")
    .eq("campus", CAMPUS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);

  if (cursor) query = query.or(olderThan(cursor));
  // Escaped so that "%" and "_" are searched for literally, not as wildcards.
  if (search) query = query.ilike("title", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  if (category) query = query.eq("category", category);
  if (region) query = query.eq("region_id", region);

  const { data, error } = await query;
  if (error) throw error;
  return toPage(data, PAGE_SIZE);
}

/** Shared by the server (first page) and the browser (the rest). */
export const feedQuery = (getClient: () => SupabaseClient<Database>, filter: FeedFilter = {}) =>
  infiniteQueryOptions({
    queryKey: [...FEED_KEY, { search: filter.search ?? "", category: filter.category ?? null, region: filter.region ?? null }],
    queryFn: ({ pageParam }) => fetchFeedPage(getClient(), filter, pageParam),
    initialPageParam: null as FeedCursor | null,
    getNextPageParam: (page) => page.nextCursor,
  });
