-- Same rule as listing photos: a profile can only show a picture its owner
-- uploaded. Every upload gets a new name, so browsers never show an old one.
alter table public.profiles rename column avatar_url to avatar_path;
alter table public.profiles add constraint profiles_avatar_path_check
  check (avatar_path ~ ('^' || uid::text || '/[0-9a-f-]{36}\.jpg$'));

drop policy storage_own_files on storage.objects;
create policy storage_own_files on storage.objects
  for all to authenticated
  using (bucket_id in ('listing-images', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('listing-images', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
