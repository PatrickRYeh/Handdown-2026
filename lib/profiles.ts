// Profile column lists (plan finding S2).
//
// Migration 0002 revokes the table-level SELECT grant on `profiles` and
// re-grants every column EXCEPT `email`, so a signed-in student can no longer
// read the campus's email list. The consequence for the app is that
// `select('*')` on profiles now fails with "permission denied for column
// email" — every query must name its columns.
//
// These are `as const` string literals rather than composed templates on
// purpose: supabase-js parses the select string at the type level to infer the
// row shape, and it can only do that for a literal it can see.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile } from '@/lib/types';

/** Every profile column the app is allowed to read. */
export const PROFILE_COLUMNS =
  'uid, full_name, class_year, major, campus_region, campus, avatar_url, rating, rating_count' as const;

/** The subset needed to render an avatar + name (chat rows, message bubbles). */
export const PROFILE_MINI_COLUMNS = 'uid, full_name, avatar_url' as const;

/** Listing detail: the listing, its ordered photos, and the seller card. */
export const LISTING_WITH_SELLER_SELECT =
  '*, listing_images(*), seller:profiles!offering_uid(uid, full_name, class_year, major, campus_region, campus, avatar_url, rating, rating_count)' as const;

/** Conversations list: both participants plus the listing context. */
export const CONVERSATION_LIST_SELECT =
  'id, listing_id, buyer_uid, seller_uid, last_message, last_message_at, created_at, listing:listings(id, title, thumbnail_url), buyer:profiles!buyer_uid(uid, full_name, avatar_url), seller:profiles!seller_uid(uid, full_name, avatar_url)' as const;

/** One conversation's header: participants plus the listing it is about. */
export const CONVERSATION_DETAIL_SELECT =
  'id, buyer_uid, seller_uid, listing:listings(id, title, thumbnail_url), buyer:profiles!buyer_uid(uid, full_name, avatar_url), seller:profiles!seller_uid(uid, full_name, avatar_url)' as const;

export async function fetchProfile(
  supabase: SupabaseClient,
  uid: string,
): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('uid', uid)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}
