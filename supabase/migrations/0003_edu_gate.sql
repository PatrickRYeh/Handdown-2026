-- ============================================================================
-- Handdown — campus gate (PRD §8, plan Phase 7d).
-- Run in Supabase SQL Editor AFTER 0002. Safe to re-run.
--
-- The signup form already refuses non-.edu addresses. This is the backstop:
-- the same rule at the database, so it holds even if someone calls the Supabase
-- auth API directly instead of going through our form.
-- ============================================================================

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Campus gate. Raising here aborts the auth.users insert as well, so a
  -- rejected signup leaves no half-created account behind.
  if new.email is null or new.email !~* '^[^@[:space:]]+@([^@[:space:]]+\.)?edu$' then
    raise exception 'Handdown is for university students — sign up with a .edu email address.'
      using errcode = 'check_violation';
  end if;

  insert into public.profiles (uid, full_name, email, campus)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    'ucberkeley'
  )
  on conflict (uid) do nothing;
  return new;
end;
$$;

-- The trigger itself is unchanged (created in 0001); this only swaps the body.
