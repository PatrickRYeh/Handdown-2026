-- LOCAL ONLY demo data. Runs on `supabase db reset`, never on staging or production.
-- Sign in as jamie@berkeley.edu or sam@berkeley.edu, password "local-demo-only".
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('local-demo-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.name), now(), now(),
  '', '', '', ''
from (values
  ('11111111-1111-4111-8111-111111111111'::uuid, 'jamie@berkeley.edu', 'Jamie Demo'),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'sam@berkeley.edu', 'Sam Demo')
) as u (id, email, name);

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now(), now()
from auth.users;

update public.profiles set class_year = 2027, major = 'Economics', campus_region = 'Southside'
where uid = '11111111-1111-4111-8111-111111111111';
update public.profiles set class_year = 2028, major = 'Architecture', campus_region = 'Northside'
where uid = '22222222-2222-4222-8222-222222222222';

-- 45 listings, three pages of the feed, spaced two hours apart.
insert into public.listings (offering_uid, title, description, price_cents, condition, category, region_id, created_at)
select
  case when n % 2 = 0 then '11111111-1111-4111-8111-111111111111'::uuid else '22222222-2222-4222-8222-222222222222'::uuid end,
  (array['Desk lamp', 'IKEA desk', 'Mini fridge', 'Calculus textbook', 'Cal hoodie', 'Bike helmet', 'Monitor', 'Bookshelf', 'Rice cooker'])[1 + n % 9] || ' #' || n,
  'Demo listing for local development.',
  500 + n * 250,
  (enum_range(null::public.condition))[1 + n % 5],
  (enum_range(null::public.category))[1 + n % 5],
  case when n % 2 = 0 then 'Southside' else 'Northside' end,
  now() - n * interval '2 hours'
from generate_series(1, 45) as n;
