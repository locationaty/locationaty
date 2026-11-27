-- One Click availability calendars (brief §06).
-- Run once after schema.sql, staff.sql and sourcing.sql (safe to run again).
--
-- Every listing (a person, an asset, a vehicle…) and every One Click location has a calendar.
-- Only facts are stored: the date ranges a supplier blocked, and each time a supplier said
-- "my calendar is up to date". Confirmed bookings are not copied here; they come from the
-- accepted jobs in projects.sql. "Available" is simply a day with nothing on it.

create table if not exists public.availability_blocks (
  id text primary key default gen_random_uuid()::text,
  item_id text references public.items (id) on delete cascade,          -- a supplier listing…
  location_id text references public.locations (id) on delete cascade,  -- …or a One Click location
  starts_on date not null,
  ends_on date not null,
  kind text not null check (kind in ('unavailable', 'tentative')),     -- tentative = held, not yet confirmed
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  check ((item_id is null) <> (location_id is null)),
  check (ends_on >= starts_on and ends_on - starts_on <= 366)
);
create index if not exists availability_blocks_item_idx on public.availability_blocks (item_id, starts_on);
create index if not exists availability_blocks_loc_idx on public.availability_blocks (location_id, starts_on);

-- "My calendar is current." The latest row per supplier is their last confirmation.
create table if not exists public.availability_confirmations (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  confirmed_at timestamptz not null default now()
);
create index if not exists availability_confirmations_vendor_idx on public.availability_confirmations (vendor_id, confirmed_at desc);

-- Suppliers can't backdate a confirmation.
create or replace function public.guard_confirmation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then
    new.confirmed_at := now();
    new.vendor_id := public.my_vendor_id();
  end if;
  return new;
end $$;
drop trigger if exists availability_confirmations_guard on public.availability_confirmations;
create trigger availability_confirmations_guard before insert on public.availability_confirmations for each row execute function public.guard_confirmation();
revoke execute on function public.guard_confirmation() from public, anon, authenticated;

-- What visitors see: busy ranges only (no notes, no reason). projects.sql adds confirmed bookings.
-- (Created here only the first time: projects.sql replaces it to add confirmed bookings.)
do $$ begin
  if not exists (select 1 from pg_views where schemaname = 'public' and viewname = 'public_item_busy') then
    create view public.public_item_busy as
    select b.id, b.item_id, b.location_id, b.starts_on, b.ends_on
    from public.availability_blocks b
    left join public.items i on i.id = b.item_id
    left join public.locations l on l.id = b.location_id
    where i.status = 'live' or (l.stage = 'published' and l.duplicate_of is null);
  end if;
end $$;
grant select on public.public_item_busy to anon, authenticated;

-- ---------- Row level security ----------
alter table public.availability_blocks enable row level security;
alter table public.availability_confirmations enable row level security;

drop policy if exists "blocks staff all" on public.availability_blocks;
create policy "blocks staff all" on public.availability_blocks for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "blocks supplier own" on public.availability_blocks;
create policy "blocks supplier own" on public.availability_blocks for all
  using (item_id in (select id from public.items where vendor_id = public.my_vendor_id()))
  with check (location_id is null and item_id in (select id from public.items where vendor_id = public.my_vendor_id()));

drop policy if exists "confirmations staff read" on public.availability_confirmations;
create policy "confirmations staff read" on public.availability_confirmations for select using (public.is_staff());
drop policy if exists "confirmations supplier own" on public.availability_confirmations;
create policy "confirmations supplier own" on public.availability_confirmations for select using (vendor_id = public.my_vendor_id());
drop policy if exists "confirmations supplier add" on public.availability_confirmations;
create policy "confirmations supplier add" on public.availability_confirmations for insert with check (vendor_id = public.my_vendor_id() or public.is_staff());
