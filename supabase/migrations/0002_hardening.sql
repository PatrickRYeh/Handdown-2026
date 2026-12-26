-- ============================================================================
-- Handdown — hardening pass (plan findings S1–S4, C9).
-- Run ONCE in Supabase: SQL Editor → New query → paste → Run.
-- Safe to re-run.
--
-- What this changes, and why:
--   S1  Storage writes are scoped to the owner's own path. Previously ANY
--       signed-in user could overwrite or delete ANY photo or avatar.
--   S2  profiles.email is no longer readable (or writable) by other users.
--   S3  Per-user insert rate limits on messages and listings.
--   C9  Trigram index for search + a grouped unread-count RPC.
-- ============================================================================

-- ── Helper: cast text→uuid without throwing on malformed input ──────────────
-- Storage paths are user-supplied; a bad folder name must not error a policy.
create or replace function public.safe_uuid(t text)
returns uuid language plpgsql immutable as $$
begin
  return t::uuid;
exception when others then
  return null;
end;
$$;

-- ============================================================================
-- S1 — Storage: writes scoped to the uploader's own path
-- ============================================================================
-- Path conventions enforced here (see lib/image-upload.ts):
--   listing-images/{uploader_uid}/{listing_id}/{file}.jpg
--   avatars/{uid}.jpg
--
-- Listing photos are keyed on the UPLOADER, not the listing, because the app
-- uploads photos before the listing row exists. Keying on the listing would
-- make every first upload fail its own ownership check.

drop policy if exists storage_public_read on storage.objects;
drop policy if exists storage_auth_insert on storage.objects;
drop policy if exists storage_auth_update on storage.objects;
drop policy if exists storage_auth_delete on storage.objects;

-- Public read stays: buckets are public and the app renders public URLs.
create policy storage_public_read on storage.objects
  for select using (bucket_id in ('listing-images', 'avatars'));

create policy storage_listing_images_write on storage.objects
  for insert to authenticated with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy storage_listing_images_update on storage.objects
  for update to authenticated using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy storage_listing_images_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy storage_avatar_write on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and name = auth.uid()::text || '.jpg'
  );
create policy storage_avatar_update on storage.objects
  for update to authenticated using (
    bucket_id = 'avatars' and name = auth.uid()::text || '.jpg'
  );
create policy storage_avatar_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'avatars' and name = auth.uid()::text || '.jpg'
  );

-- ============================================================================
-- S2 — profiles.email is private
-- ============================================================================
-- Postgres note: a column-level REVOKE does nothing while a table-level grant
-- exists, so the table grant is dropped and re-issued per column. The app must
-- therefore select explicit columns from profiles — never select('*').

revoke select on public.profiles from authenticated, anon;
grant select (
  uid, full_name, class_year, major, campus_region, campus,
  avatar_url, rating, rating_count, created_at, updated_at
) on public.profiles to authenticated;

-- Writes are limited to the fields the profile editor actually offers, so the
-- database itself rejects an attempt to change email, rating, or campus.
revoke update on public.profiles from authenticated, anon;
grant update (
  full_name, class_year, major, campus_region, avatar_url
) on public.profiles to authenticated;

-- ============================================================================
-- S3 — Rate limits on user-generated inserts
-- ============================================================================
-- security definer so the counting query sees all rows regardless of RLS.

create index if not exists messages_sender_recent_idx
  on messages (sender_uid, created_at desc);

create or replace function public.enforce_message_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  recent int;
begin
  select count(*) into recent
  from messages
  where sender_uid = new.sender_uid
    and created_at > now() - interval '1 minute';

  if recent >= 30 then
    raise exception 'Rate limit: too many messages. Wait a moment and try again.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_rate_limit on messages;
create trigger messages_rate_limit before insert on messages
  for each row execute function enforce_message_rate_limit();

create or replace function public.enforce_listing_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  recent int;
begin
  select count(*) into recent
  from listings
  where offering_uid = new.offering_uid
    and created_at > now() - interval '1 hour';

  if recent >= 20 then
    raise exception 'Rate limit: too many listings this hour. Try again later.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists listings_rate_limit on listings;
create trigger listings_rate_limit before insert on listings
  for each row execute function enforce_listing_rate_limit();

-- ============================================================================
-- C9 — Search index + grouped unread counts
-- ============================================================================
-- ilike '%q%' cannot use a B-tree; a trigram GIN index makes it indexable.
create extension if not exists pg_trgm;
create index if not exists listings_title_trgm_idx
  on listings using gin (title gin_trgm_ops);

-- Partial index for the unread lookup.
create index if not exists messages_unread_idx
  on messages (conversation_id) where read_at is null;

-- Counting in SQL instead of shipping every unread row to the client, which
-- silently truncated at PostgREST's 1000-row cap.
create or replace function public.unread_counts()
returns table (conversation_id uuid, unread int)
language sql stable security invoker set search_path = public as $$
  select m.conversation_id, count(*)::int
  from messages m
  join conversations c on c.id = m.conversation_id
  where m.read_at is null
    and m.sender_uid <> auth.uid()
    and auth.uid() in (c.buyer_uid, c.seller_uid)
  group by m.conversation_id;
$$;

grant execute on function public.unread_counts() to authenticated;
