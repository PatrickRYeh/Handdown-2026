-- Who wants to hear when each moving service opens. People only see their own.
create type public.moving_tier as enum ('door_to_door', 'full_extraction', 'heavy_duty');

create table public.moving_interest (
  uid        uuid not null references public.profiles (uid) on delete cascade,
  tier       public.moving_tier not null,
  created_at timestamptz not null default now(),
  primary key (uid, tier)
);

revoke all on public.moving_interest from anon, authenticated;
grant all on public.moving_interest to service_role;
grant select, insert (uid, tier), delete on public.moving_interest to authenticated;

alter table public.moving_interest enable row level security;
create policy moving_interest_select on public.moving_interest
  for select to authenticated using (uid = (select auth.uid()));
create policy moving_interest_insert on public.moving_interest
  for insert to authenticated with check (uid = (select auth.uid()));
create policy moving_interest_delete on public.moving_interest
  for delete to authenticated using (uid = (select auth.uid()));
