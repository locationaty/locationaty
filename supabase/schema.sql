-- LOCATIONATY marketplace backend (Supabase / Postgres)
-- Run once: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- Safe to run again: it drops and recreates the views, functions and policies.

-- ---------- Tables ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.vendors (
  id text primary key,                        -- e.g. V-1712345678
  user_id uuid references auth.users (id) on delete set null, -- account owner (null = demo supplier)
  cat text not null check (cat in ('cameras', 'production', 'casting', 'crew', 'vehicles')),
  company text not null,
  status text not null default 'Active' check (status in ('Active', 'Paused')),
  verified boolean not null default false,
  markup numeric,                             -- service-fee override %, null = category default
  data jsonb not null default '{}'::jsonb,     -- contact, phone, email, website, city, about, team, onboard, payout, sync
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists vendors_user_id_key on public.vendors (user_id) where user_id is not null;

create table if not exists public.items (
  id text primary key,                        -- e.g. ITM-1712345678
  vendor_id text not null references public.vendors (id) on delete cascade,
  cat text not null,
  status text not null default 'draft' check (status in ('live', 'review', 'hidden', 'draft', 'rejected')),
  price numeric,                              -- supplier rate (never shown to the public)
  views integer not null default 0,
  data jsonb not null default '{}'::jsonb,     -- title, subtype, unit, qty, desc, photos, f (category fields), source…
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_vendor_idx on public.items (vendor_id);
create index if not exists items_status_idx on public.items (status);

create table if not exists public.requests (
  ref text primary key,                       -- e.g. MKT-2611-1234
  item_id text references public.items (id) on delete set null,
  vendor_id text references public.vendors (id) on delete cascade,
  status text not null default 'New' check (status in ('New', 'Accepted', 'Declined')),
  data jsonb not null default '{}'::jsonb,     -- dates, qty, name, company, contact, notes
  created_at timestamptz not null default now()
);
create index if not exists requests_vendor_idx on public.requests (vendor_id);

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null
);
insert into public.settings (id, data) values (1, '{"markupOn": true, "markup": {"cameras": 10, "production": 10, "casting": 15, "crew": 10, "vehicles": 10}, "round": 10, "review": {"cameras": false, "production": false, "casting": true, "crew": true, "vehicles": false}, "showSupplierClientPrice": false}')
on conflict (id) do nothing;

-- ---------- Helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.my_vendor_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.vendors where user_id = auth.uid() limit 1;
$$;

-- Client price = supplier rate + service fee, rounded. Mirrors the app's clientPrice().
create or replace function public.client_price(p numeric, p_cat text, vendor_markup numeric) returns numeric
language sql stable security definer set search_path = public as $$
  select case
    when p is null or p = 0 then p
    when not coalesce((s.data ->> 'markupOn')::boolean, true) then p
    else (
      with m as (select coalesce(vendor_markup, (s.data -> 'markup' ->> p_cat)::numeric, 0) as pct,
                        greatest(coalesce(nullif((s.data ->> 'round')::numeric, 0), 1), 1) as r)
      select case when m.pct = 0 then p else greatest(m.r, round(p * (1 + m.pct / 100) / m.r) * m.r) end from m
    )
  end
  from public.settings s where s.id = 1;
$$;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  -- A visitor's view count (bump_views) is not an edit, so it keeps the row's version.
  if current_setting('locationaty.bump', true) = 'on' then new.updated_at = old.updated_at; else new.updated_at = now(); end if;
  return new;
end $$;
drop trigger if exists vendors_touch on public.vendors;
create trigger vendors_touch before update on public.vendors for each row execute function public.touch_updated_at();
drop trigger if exists items_touch on public.items;
create trigger items_touch before update on public.items for each row execute function public.touch_updated_at();

-- Suppliers can't approve themselves, verify themselves or change their own fee.
create or replace function public.guard_vendor() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.verified := false; new.markup := null; new.status := 'Active';
  else
    new.verified := old.verified; new.markup := old.markup; new.status := old.status; new.user_id := old.user_id;
  end if;
  return new;
end $$;
drop trigger if exists vendors_guard on public.vendors;
create trigger vendors_guard before insert or update on public.vendors for each row execute function public.guard_vendor();

-- Categories that need review can't be published by the supplier until an admin approves.
create or replace function public.guard_item() returns trigger language plpgsql security definer set search_path = public as $$
declare needs_review boolean; approved boolean;
begin
  -- bump_views: only the view counter moves, nothing else on the row.
  if tg_op = 'UPDATE' and current_setting('locationaty.bump', true) = 'on' then
    new := old; new.views := old.views + 1; return new;
  end if;
  if public.is_admin() then return new; end if;
  -- A listing always sits in its supplier's category, so a supplier can't skip review by picking another one.
  select coalesce(v.cat, new.cat) into new.cat from public.vendors v where v.id = case when tg_op = 'UPDATE' then old.vendor_id else new.vendor_id end;
  select coalesce((data -> 'review' ->> new.cat)::boolean, false) into needs_review from public.settings where id = 1;
  approved := coalesce((new.data ->> 'approved')::boolean, false) and (tg_op = 'UPDATE' and coalesce((old.data ->> 'approved')::boolean, false));
  if new.status = 'live' and needs_review and not approved then new.status := 'review'; end if;
  if new.status = 'rejected' and (tg_op = 'INSERT' or old.status <> 'rejected') then new.status := 'review'; end if;
  if tg_op = 'INSERT' or not coalesce((old.data ->> 'approved')::boolean, false) then
    new.data := new.data - 'approved';
  end if;
  if tg_op = 'UPDATE' then new.views := old.views; new.vendor_id := old.vendor_id; else new.views := 0; end if;
  return new;
end $$;
drop trigger if exists items_guard on public.items;
create trigger items_guard before insert or update on public.items for each row execute function public.guard_item();

-- Public booking requests: vendor comes from the item, status always starts as New.
create or replace function public.prepare_request() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select vendor_id into new.vendor_id from public.items where id = new.item_id and status = 'live';
  if new.vendor_id is null then raise exception 'Item is not available'; end if;
  new.status := 'New';
  new.created_at := now();
  return new;
end $$;
drop trigger if exists requests_prepare on public.requests;
create trigger requests_prepare before insert on public.requests for each row execute function public.prepare_request();

-- Anyone can bump an item's view counter (only that column).
drop function if exists public.bump_views(text);
create function public.bump_views(item text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('locationaty.bump', 'on', true);
  update public.items set views = views + 1 where id = item and status = 'live';
  perform set_config('locationaty.bump', '', true);
end $$;

-- The marketplace price of one live listing. The views use this instead of client_price, so visitors
-- can't feed made-up numbers into client_price to work out the fee settings.
create or replace function public.market_price(p_item text, p_field text default 'price') returns numeric
language sql stable security definer set search_path = public as $$
  select public.client_price(case when p_field in ('week', 'deposit') then nullif(i.data -> 'f' ->> p_field, '')::numeric else i.price end, i.cat, v.markup)
  from public.items i join public.vendors v on v.id = i.vendor_id
  where i.id = p_item and i.status = 'live' and v.status = 'Active';
$$;
revoke execute on function public.client_price(numeric, text, numeric) from public, anon, authenticated;
revoke execute on function public.market_price(text, text) from public;
grant execute on function public.market_price(text, text) to anon, authenticated;

-- ---------- Public views (what visitors see) ----------
drop view if exists public.market_items;
create view public.market_items as
select i.id, i.vendor_id, i.cat, i.status, i.views, i.created_at,
       public.market_price(i.id) as price,
       case when jsonb_typeof(i.data -> 'f') = 'object'
            -- the weekly rate and the deposit are shown with the fee, like the price
            then jsonb_set(i.data, '{f}', (i.data -> 'f') || jsonb_strip_nulls(jsonb_build_object(
                   'week', case when nullif(i.data -> 'f' ->> 'week', '') is not null then public.market_price(i.id, 'week') end,
                   'deposit', case when nullif(i.data -> 'f' ->> 'deposit', '') is not null then public.market_price(i.id, 'deposit') end)))
            else i.data end as data
from public.items i
join public.vendors v on v.id = i.vendor_id
where i.status = 'live' and v.status = 'Active';

drop view if exists public.public_vendors;
create view public.public_vendors as
select id, cat, company, status, verified, created_at,
       jsonb_build_object('about', data ->> 'about', 'city', data ->> 'city', 'website', data ->> 'website',
                          'individual', coalesce((data ->> 'individual')::boolean, false)) as data
from public.vendors
where status = 'Active';

grant select on public.market_items, public.public_vendors to anon, authenticated;
grant execute on function public.bump_views(text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Row level security ----------
alter table public.admins enable row level security;
alter table public.vendors enable row level security;
alter table public.items enable row level security;
alter table public.requests enable row level security;
alter table public.settings enable row level security;

drop policy if exists "admins see themselves" on public.admins;
create policy "admins see themselves" on public.admins for select using (user_id = auth.uid());

drop policy if exists "vendor read own" on public.vendors;
create policy "vendor read own" on public.vendors for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "vendor create own" on public.vendors;
create policy "vendor create own" on public.vendors for insert with check ((user_id = auth.uid() and public.my_vendor_id() is null) or public.is_admin());
drop policy if exists "vendor update own" on public.vendors;
create policy "vendor update own" on public.vendors for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin delete vendor" on public.vendors;
create policy "admin delete vendor" on public.vendors for delete using (public.is_admin());

drop policy if exists "items read own" on public.items;
create policy "items read own" on public.items for select using (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "items write own" on public.items;
create policy "items write own" on public.items for insert with check (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "items update own" on public.items;
create policy "items update own" on public.items for update using (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "items delete own" on public.items;
create policy "items delete own" on public.items for delete using (vendor_id = public.my_vendor_id() or public.is_admin());

drop policy if exists "anyone can request" on public.requests;
create policy "anyone can request" on public.requests for insert with check (true);
drop policy if exists "requests read own" on public.requests;
create policy "requests read own" on public.requests for select using (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "requests answer own" on public.requests;
create policy "requests answer own" on public.requests for update using (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "admin delete requests" on public.requests;
create policy "admin delete requests" on public.requests for delete using (public.is_admin());

drop policy if exists "admin settings read" on public.settings;
create policy "admin settings read" on public.settings for select using (public.is_admin());
drop policy if exists "admin settings write" on public.settings;
create policy "admin settings write" on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- Suppliers may read the review flags (not the fee) so the portal can say "Submit for review".
create or replace function public.review_flags() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('review', data -> 'review', 'showSupplierClientPrice', coalesce((data ->> 'showSupplierClientPrice')::boolean, false)) from public.settings where id = 1;
$$;
grant execute on function public.review_flags() to anon, authenticated;

-- ---------- Photo storage ----------
insert into storage.buckets (id, name, public) values ('listing-photos', 'listing-photos', true)
on conflict (id) do nothing;

drop policy if exists "photos public read" on storage.objects;
create policy "photos public read" on storage.objects for select using (bucket_id = 'listing-photos');
drop policy if exists "photos upload own folder" on storage.objects;
create policy "photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos delete own folder" on storage.objects;
create policy "photos delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Make yourself admin ----------
-- 1. Sign up once on the site (Supplier portal → Create account, or Ops → Marketplace → Admin sign in → Create admin login).
-- 2. Then run this with your email:
--    insert into public.admins (user_id) select id from auth.users where email = 'YOUR_EMAIL' on conflict do nothing;
