-- Photos are stored as storage paths instead of full URLs, so the database can
-- check that a listing only uses photos its owner uploaded for it.
alter table public.listing_images rename column image_url to image_path;
alter table public.listings rename column thumbnail_url to thumbnail_path;
alter table public.listing_images add unique (listing_id, image_path);

drop policy listing_images_insert on public.listing_images;
create policy listing_images_insert on public.listing_images
  for insert to authenticated
  with check (
    image_path like (select auth.uid())::text || '/' || listing_id::text || '/%'
    and exists (select 1 from public.listings l
      where l.id = listing_id and l.offering_uid = (select auth.uid()))
  );
-- Photos can be reordered but not repointed at another file.
revoke update (image_path) on public.listing_images from authenticated;

-- The thumbnail always follows the first photo, so users can't set it directly.
revoke insert (thumbnail_path), update (thumbnail_path) on public.listings from authenticated;

create function private.sync_thumbnail()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  target uuid := coalesce(new.listing_id, old.listing_id);
  first_path text;
begin
  select image_path into first_path from public.listing_images
  where listing_id = target order by position limit 1;
  update public.listings set thumbnail_path = first_path
  where id = target and thumbnail_path is distinct from first_path;
  return null;
end;
$$;
revoke execute on function private.sync_thumbnail() from public;
create trigger listing_images_sync_thumbnail after insert or update or delete on public.listing_images
  for each row execute function private.sync_thumbnail();

-- Both functions run with the caller's own permissions, so every rule above
-- still applies. Being functions makes each save all-or-nothing.
create function public.create_listing(
  p_id uuid, p_title text, p_description text, p_price_cents int,
  p_condition public.condition, p_category public.category, p_region_id text, p_image_paths text[]
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce(cardinality(p_image_paths), 0) not between 1 and 10 then
    raise exception 'A listing needs 1 to 10 photos.' using errcode = 'check_violation';
  end if;
  insert into public.listings (id, offering_uid, title, description, price_cents, condition, category, region_id)
  values (p_id, auth.uid(), p_title, p_description, p_price_cents, p_condition, p_category, p_region_id);
  insert into public.listing_images (listing_id, image_path, position)
  select p_id, path, n - 1 from unnest(p_image_paths) with ordinality as t (path, n);
end;
$$;

-- Null means "leave unchanged". Returns the photos that are no longer used.
create function public.update_listing(
  p_id uuid, p_title text default null, p_description text default null, p_price_cents int default null,
  p_condition public.condition default null, p_category public.category default null,
  p_region_id text default null, p_image_paths text[] default null
) returns text[] language plpgsql security invoker set search_path = '' as $$
declare
  removed text[];
begin
  update public.listings set
    title = coalesce(p_title, title),
    description = coalesce(p_description, description),
    price_cents = coalesce(p_price_cents, price_cents),
    condition = coalesce(p_condition, condition),
    category = coalesce(p_category, category),
    region_id = coalesce(p_region_id, region_id)
  where id = p_id and offering_uid = auth.uid() and status <> 'deleted';
  if not found then
    raise exception 'Listing not found.' using errcode = 'no_data_found';
  end if;

  if p_image_paths is not null then
    if cardinality(p_image_paths) not between 1 and 10 then
      raise exception 'A listing needs 1 to 10 photos.' using errcode = 'check_violation';
    end if;
    with gone as (
      delete from public.listing_images
      where listing_id = p_id and image_path <> all (p_image_paths) returning image_path
    ) select array_agg(image_path) into removed from gone;
    update public.listing_images i set position = t.n - 1
    from unnest(p_image_paths) with ordinality as t (path, n)
    where i.listing_id = p_id and i.image_path = t.path;
    insert into public.listing_images (listing_id, image_path, position)
    select p_id, t.path, t.n - 1 from unnest(p_image_paths) with ordinality as t (path, n)
    where not exists (select 1 from public.listing_images i where i.listing_id = p_id and i.image_path = t.path);
  end if;
  return coalesce(removed, '{}');
end;
$$;

revoke execute on function public.create_listing, public.update_listing from public, anon;
grant execute on function public.create_listing, public.update_listing to authenticated, service_role;
