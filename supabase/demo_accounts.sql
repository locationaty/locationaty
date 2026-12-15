-- LOCATIONATY demo logins (the ones listed on /#/access).
-- Run once, after schema.sql: Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again: existing accounts are kept as they are (passwords are not changed).
--
-- Creates:
--   admin     locationatysa@gmail.com          (made an admin if that login already exists; create it in Supabase first)
--   supplier  najdcamera@demo.locationaty.com  → Najd Camera House (V-101)
--   supplier  unitbase@demo.locationaty.com    → Riyadh Unit Base Services (V-102)
--   supplier  wajeh@demo.locationaty.com       → Wajeh Casting Agency (V-103)
--   supplier  desertline@demo.locationaty.com  → Desert Line Vehicles (V-104)
--   crew      faisaldop@demo.locationaty.com   → Faisal Al-Mutairi, freelance DOP (V-105)
--   talent    noura@demo.locationaty.com       → Noura Al-Saud, self-listed actor (V-106)
-- The demo suppliers are linked to their logins as soon as an admin clicks
-- "Load demo data" in Ops → Marketplace (or straight away if already loaded).

-- Which login belongs to which demo supplier. No policies = not readable through the API.
create table if not exists public.demo_logins (vendor_id text primary key, email text not null);
alter table public.demo_logins enable row level security;
insert into public.demo_logins (vendor_id, email) values
  ('V-101', 'najdcamera@demo.locationaty.com'),
  ('V-102', 'unitbase@demo.locationaty.com'),
  ('V-103', 'wajeh@demo.locationaty.com'),
  ('V-104', 'desertline@demo.locationaty.com'),
  ('V-105', 'faisaldop@demo.locationaty.com'),
  ('V-106', 'noura@demo.locationaty.com')
on conflict (vendor_id) do update set email = excluded.email;

-- Link a demo supplier to its login when it is created.
create or replace function public.link_demo_login() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is null then
    select u.id into new.user_id
    from public.demo_logins d join auth.users u on lower(u.email) = lower(d.email)
    where d.vendor_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists vendors_link on public.vendors;
create trigger vendors_link before insert or update on public.vendors for each row execute function public.link_demo_login();

-- Temporary helper: create a confirmed email/password user if the email is new.
create or replace function public._demo_user(p_email text, p_pw text) returns uuid
language plpgsql security definer set search_path = public, extensions, auth as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is not null then return uid; end if;
  uid := gen_random_uuid();
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', lower(p_email),
          extensions.crypt(p_pw, extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
          jsonb_build_object('sub', uid::text, 'email', lower(p_email), 'email_verified', true),
          'email', now(), now(), now());
  return uid;
end $$;
revoke all on function public._demo_user(text, text) from public, anon, authenticated;

-- The admin login is NOT created here (no password in a file). Create it in Supabase (Authentication >
-- Users > Add user, with a strong password), then this line makes that account an admin.
insert into public.admins (user_id) select id from auth.users where lower(email) = 'locationatysa@gmail.com' on conflict do nothing;
select public._demo_user(email, 'demo1234') from public.demo_logins;

-- The helper is not needed any more.
drop function public._demo_user(text, text);

-- Link demo suppliers that were loaded before this script ran.
update public.vendors v set user_id = u.id
from public.demo_logins d join auth.users u on lower(u.email) = lower(d.email)
where d.vendor_id = v.id and v.user_id is null;

select d.email, u.id is not null as login_created, v.id is not null as supplier_loaded, v.user_id = u.id as linked
from public.demo_logins d left join auth.users u on lower(u.email) = lower(d.email) left join public.vendors v on v.id = d.vendor_id;
