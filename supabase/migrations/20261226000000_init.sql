-- Handdown schema, access rules and triggers (PRD §4).
-- Rule of thumb: RLS decides which ROWS you can touch, column grants decide
-- which FIELDS. Anything not granted below is refused.

create extension if not exists pg_trgm with schema extensions;

-- Privileged functions live here, out of reach of the public API.
create schema private;

-- ── Types ───────────────────────────────────────────────────────────────────
create type public.condition as enum ('new', 'like_new', 'good', 'fair', 'used');
create type public.category as enum ('furniture', 'apparel', 'electronics', 'books', 'other');
create type public.listing_status as enum ('active', 'sold', 'deleted');

-- ── Tables ──────────────────────────────────────────────────────────────────

-- No email column on purpose: it stays in auth.users, so it can't leak here.
create table public.profiles (
  uid           uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null default '' check (char_length(full_name) <= 80),
  class_year    int check (class_year between 1950 and 2100),
  major         text check (char_length(major) <= 100),
  campus_region text check (char_length(campus_region) <= 60),
  campus        text not null default 'ucberkeley',
  avatar_url    text check (char_length(avatar_url) <= 500),
  rating        numeric(2, 1) not null default 0 check (rating between 0 and 5),
  rating_count  int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.listings (
  id            uuid primary key default gen_random_uuid(),
  offering_uid  uuid not null references public.profiles (uid) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 100),
  description   text not null check (char_length(btrim(description)) between 1 and 4000),
  price_cents   int not null check (price_cents between 1 and 10000000),
  condition     public.condition not null,
  category      public.category not null,
  region_id     text check (char_length(region_id) <= 60),
  campus        text not null default 'ucberkeley',
  thumbnail_url text check (char_length(thumbnail_url) <= 500),
  status        public.listing_status not null default 'active',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
-- Matches the feed's filter and its (created_at, id) paging cursor.
create index listings_feed_idx on public.listings (campus, status, created_at desc, id desc);
create index listings_owner_idx on public.listings (offering_uid, created_at desc);
create index listings_title_trgm_idx on public.listings using gin (title extensions.gin_trgm_ops);

create table public.listing_images (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  image_url  text not null check (char_length(image_url) <= 500),
  position   int not null check (position between 0 and 9),
  -- Ten slots means ten photos at most. Deferred so photos can be reordered.
  unique (listing_id, position) deferrable initially deferred
);

create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  listing_id      uuid references public.listings (id) on delete set null,
  buyer_uid       uuid not null references public.profiles (uid) on delete cascade,
  seller_uid      uuid not null references public.profiles (uid) on delete cascade,
  last_message    text,
  last_message_at timestamptz,
  created_at      timestamptz not null default now(),
  check (buyer_uid <> seller_uid)
);
-- Pressing "message seller" twice must reuse the same conversation.
create unique index conversations_unique_idx
  on public.conversations (listing_id, buyer_uid, seller_uid) nulls not distinct;
create index conversations_buyer_idx on public.conversations (buyer_uid, last_message_at desc);
create index conversations_seller_idx on public.conversations (seller_uid, last_message_at desc);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_uid      uuid not null references public.profiles (uid) on delete cascade,
  content         text not null check (char_length(btrim(content)) between 1 and 2000),
  read_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at desc, id desc);
create index messages_sender_recent_idx on public.messages (sender_uid, created_at desc);
create index messages_unread_idx on public.messages (conversation_id) where read_at is null;

create table public.saved_listings (
  uid        uuid not null references public.profiles (uid) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (uid, listing_id)
);
create index saved_listings_listing_idx on public.saved_listings (listing_id);

-- ── Triggers ────────────────────────────────────────────────────────────────

create function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger listings_set_updated_at before update on public.listings
  for each row execute function private.set_updated_at();

-- Campus gate. Raising here cancels the whole signup, so no half-made accounts.
-- It also runs on email changes, or anyone could switch address after joining.
create function private.enforce_campus_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or new.email !~* '^[^@[:space:]]+@berkeley\.edu$' then
    raise exception 'Handdown is for UC Berkeley students. Use a @berkeley.edu email.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger enforce_campus_email_insert before insert on auth.users
  for each row execute function private.enforce_campus_email();
create trigger enforce_campus_email_update before update of email on auth.users
  for each row when (new.email is distinct from old.email)
  execute function private.enforce_campus_email();

create function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (uid, full_name)
  values (new.id, left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Rate limits. The lock makes simultaneous requests from one user queue up, so
-- a burst can't slip through between the count and the insert.
create function private.enforce_message_rate_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('messages:' || new.sender_uid, 0));
  if (select count(*) from public.messages
      where sender_uid = new.sender_uid
        and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Rate limit: too many messages. Wait a moment and try again.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger messages_rate_limit before insert on public.messages
  for each row execute function private.enforce_message_rate_limit();

create function private.enforce_listing_rate_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('listings:' || new.offering_uid, 0));
  if (select count(*) from public.listings
      where offering_uid = new.offering_uid
        and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Rate limit: too many listings this hour. Try again later.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger listings_rate_limit before insert on public.listings
  for each row execute function private.enforce_listing_rate_limit();

-- Keeps the chat list preview in step with the messages, in one transaction.
create function private.touch_conversation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations
  set last_message = left(new.content, 200), last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;
create trigger messages_touch_conversation after insert on public.messages
  for each row execute function private.touch_conversation();

-- ── API functions ───────────────────────────────────────────────────────────

-- Counted in SQL because the API returns at most 1000 rows per request.
create function public.unread_counts()
returns table (conversation_id uuid, unread int)
language sql stable security invoker set search_path = '' as $$
  select m.conversation_id, count(*)::int
  from public.messages m
  where m.read_at is null and m.sender_uid <> (select auth.uid())
  group by m.conversation_id;
$$;

-- ── Grants ──────────────────────────────────────────────────────────────────
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public;
grant all on all tables in schema public to service_role;
grant execute on function public.unread_counts() to authenticated, service_role;

grant select on public.profiles, public.listings, public.listing_images,
  public.conversations, public.messages, public.saved_listings to authenticated;

grant update (full_name, class_year, major, campus_region, avatar_url)
  on public.profiles to authenticated;

-- created_at is never writable: backdating it would dodge the rate limits, and
-- bumping it would push a listing back to the top of the feed.
grant insert (id, offering_uid, title, description, price_cents, condition, category, region_id, thumbnail_url)
  on public.listings to authenticated;
grant update (title, description, price_cents, condition, category, region_id, thumbnail_url, status)
  on public.listings to authenticated;

grant insert (id, listing_id, image_url, position), update (image_url, position), delete
  on public.listing_images to authenticated;

grant insert (listing_id, buyer_uid, seller_uid) on public.conversations to authenticated;

-- id is allowed so the sender can match its optimistic copy to the saved row.
grant insert (id, conversation_id, sender_uid, content) on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

grant insert (uid, listing_id), delete on public.saved_listings to authenticated;

-- ── Row Level Security ──────────────────────────────────────────────────────
alter table public.profiles       enable row level security;
alter table public.listings       enable row level security;
alter table public.listing_images enable row level security;
alter table public.conversations  enable row level security;
alter table public.messages       enable row level security;
alter table public.saved_listings enable row level security;

-- Profiles are created by the signup trigger, so there is no insert policy.
create policy profiles_select on public.profiles
  for select to authenticated using (true);
create policy profiles_update on public.profiles
  for update to authenticated
  using (uid = (select auth.uid())) with check (uid = (select auth.uid()));

-- No delete policy: listings are only ever soft-deleted, so chats keep context.
create policy listings_select on public.listings
  for select to authenticated
  using (status <> 'deleted' or offering_uid = (select auth.uid()));
create policy listings_insert on public.listings
  for insert to authenticated with check (offering_uid = (select auth.uid()));
create policy listings_update on public.listings
  for update to authenticated
  using (offering_uid = (select auth.uid())) with check (offering_uid = (select auth.uid()));

-- The subquery on listings is itself filtered by the listings policies.
create policy listing_images_select on public.listing_images
  for select to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id));
create policy listing_images_insert on public.listing_images
  for insert to authenticated
  with check (exists (select 1 from public.listings l
    where l.id = listing_id and l.offering_uid = (select auth.uid())));
create policy listing_images_update on public.listing_images
  for update to authenticated
  using (exists (select 1 from public.listings l
    where l.id = listing_id and l.offering_uid = (select auth.uid())));
create policy listing_images_delete on public.listing_images
  for delete to authenticated
  using (exists (select 1 from public.listings l
    where l.id = listing_id and l.offering_uid = (select auth.uid())));

-- Only a buyer can open a conversation, and only with the listing's real owner.
-- No update policy: the preview is maintained by a trigger.
create policy conversations_select on public.conversations
  for select to authenticated
  using ((select auth.uid()) in (buyer_uid, seller_uid));
create policy conversations_insert on public.conversations
  for insert to authenticated
  with check (
    buyer_uid = (select auth.uid())
    and exists (select 1 from public.listings l
      where l.id = listing_id and l.offering_uid = seller_uid and l.status = 'active')
  );

-- The subquery on conversations only sees ones the user takes part in.
create policy messages_select on public.messages
  for select to authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id));
create policy messages_insert on public.messages
  for insert to authenticated
  with check (
    sender_uid = (select auth.uid())
    and exists (select 1 from public.conversations c where c.id = conversation_id)
  );
-- Only the recipient can mark a message read.
create policy messages_update on public.messages
  for update to authenticated
  using (
    sender_uid <> (select auth.uid())
    and exists (select 1 from public.conversations c where c.id = conversation_id)
  );

create policy saved_select on public.saved_listings
  for select to authenticated using (uid = (select auth.uid()));
create policy saved_insert on public.saved_listings
  for insert to authenticated with check (uid = (select auth.uid()));
create policy saved_delete on public.saved_listings
  for delete to authenticated using (uid = (select auth.uid()));

-- ── Realtime ────────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.messages, public.conversations;

-- ── Storage ─────────────────────────────────────────────────────────────────
-- Paths: listing-images/{uid}/{listing_id}/{uuid}.jpg and avatars/{uid}.jpg.
-- Photos are filed under the uploader because they upload before the listing exists.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('listing-images', 'listing-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars',        'avatars',        true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

-- Public buckets serve files by URL without a policy. Limiting select to your
-- own files stops anyone from listing everybody's uploads.
create policy storage_own_files on storage.objects
  for all to authenticated
  using (
    (bucket_id = 'listing-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
    or (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg')
  )
  with check (
    (bucket_id = 'listing-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
    or (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg')
  );
