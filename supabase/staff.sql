-- One Click team members (shared by every operations module).
-- Run once after schema.sql (safe to run again). Then add each team member:
--   insert into public.staff (id, user_id, name)
--   select 'ST-' || split_part(email, '@', 1), id, 'Their name' from auth.users where email = 'THEIR_EMAIL'
--   on conflict (id) do nothing;
-- Admins (public.admins) always count as staff.

create table if not exists public.staff (
  id text primary key,                                              -- e.g. ST-noura
  user_id uuid unique references auth.users (id) on delete set null, -- their login (null = not invited yet)
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.staff where user_id = auth.uid());
$$;
grant execute on function public.is_staff() to anon, authenticated;

-- The staff id of whoever is signed in (null for visitors and suppliers).
create or replace function public.my_staff_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.staff where user_id = auth.uid() limit 1;
$$;
grant execute on function public.my_staff_id() to authenticated;

alter table public.staff enable row level security;
drop policy if exists "staff read" on public.staff;
create policy "staff read" on public.staff for select using (public.is_staff());
drop policy if exists "admin manage staff" on public.staff;
create policy "admin manage staff" on public.staff for all using (public.is_admin()) with check (public.is_admin());

-- The demo team, so assignments work straight away. Link logins later with the insert above.
insert into public.staff (id, name) values ('ST-abdullah', 'Abdullah'), ('ST-noura', 'Noura'), ('ST-majed', 'Majed'), ('ST-lina', 'Lina')
on conflict (id) do nothing;
