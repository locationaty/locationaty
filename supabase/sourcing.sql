-- One Click location sourcing database (brief §02 and §13).
-- Run once after schema.sql and staff.sql (safe to run again).
--
-- One row per fact: a location row holds only what belongs to that place; people,
-- photos, spaces, sources and history live in their own tables and point back to it.
-- Readiness (verified / legally cleared / priced / ready to book) is not stored:
-- it is worked out from the facts by public.location_readiness(), so it can never
-- disagree with them.

-- ---------- Lookups ----------
create table if not exists public.location_categories (
  code text primary key,                       -- e.g. restaurant
  name text not null,
  grp text not null check (grp in ('commercial', 'institution', 'outdoor', 'additional'))
);
insert into public.location_categories (code, name, grp) values
  ('office', 'Office / corporate space', 'commercial'), ('restaurant', 'Restaurant', 'commercial'), ('cafe', 'Café', 'commercial'),
  ('hotel', 'Hotel', 'commercial'), ('retail', 'Retail store', 'commercial'), ('fashion', 'Fashion shop', 'commercial'),
  ('toy_store', 'Toy store', 'commercial'), ('grocery', 'Grocery', 'commercial'), ('supermarket', 'Supermarket', 'commercial'),
  ('mall', 'Shopping centre', 'commercial'), ('showroom', 'Showroom', 'commercial'), ('clinic', 'Clinic', 'commercial'),
  ('hospital', 'Hospital', 'commercial'),
  ('theater', 'Theatre', 'institution'), ('school', 'School', 'institution'), ('university', 'University', 'institution'),
  ('event_hall', 'Event hall', 'institution'), ('sports', 'Sports facility', 'institution'), ('venue', 'Other controlled-access venue', 'institution'),
  ('park', 'Park / garden', 'outdoor'), ('promenade', 'Promenade', 'outdoor'), ('landscape', 'Natural landscape', 'outdoor'),
  ('desert', 'Desert', 'outdoor'), ('farm', 'Farm', 'outdoor'), ('street', 'Scenic street / city area', 'outdoor'),
  ('villa', 'Villa', 'additional'), ('apartment', 'Apartment', 'additional'), ('rooftop', 'Rooftop', 'additional'),
  ('studio', 'Studio', 'additional'), ('warehouse', 'Warehouse', 'additional'), ('factory', 'Factory', 'additional'),
  ('workshop', 'Workshop', 'additional'), ('parking', 'Parking structure', 'additional'), ('compound', 'Compound', 'additional'),
  ('heritage', 'Heritage site', 'additional'), ('industrial', 'Industrial / construction site', 'additional')
on conflict (code) do nothing;

-- Where leads come from. Any source can be switched off; nothing is collected from a disabled source.
create table if not exists public.sources (
  id text primary key default gen_random_uuid()::text,
  name text not null unique,
  kind text not null check (kind in ('api', 'directory', 'website', 'social', 'listing', 'manual')),
  url text,
  access_basis text not null default 'needs_review'
    check (access_basis in ('official_api', 'approved_export', 'public_page', 'manual', 'needs_review')),
  enabled boolean not null default true,
  throttle_per_min integer not null default 30 check (throttle_per_min between 1 and 600),
  refresh_days integer check (refresh_days is null or refresh_days between 1 and 365),
  last_run_at timestamptz,
  last_error text,
  notes text
);

-- ---------- Locations ----------
create sequence if not exists public.location_no start 5001;

create table if not exists public.locations (
  id text primary key default 'LOC-' || nextval('public.location_no'),
  name text not null check (char_length(name) between 2 and 140),
  category_code text not null references public.location_categories (code),
  city text not null default 'Riyadh',
  neighborhood text,
  address text,
  private_address boolean not null default false,  -- homes: exact address never shown publicly
  lat numeric(9, 6) check (lat between -90 and 90),
  lng numeric(9, 6) check (lng between -180 and 180),
  pin_verified boolean not null default false,     -- staff checked the pin on site / against the map
  description text,                               -- short visual description
  access_rules text,
  filming_suitability text,
  availability text,
  parking_spaces integer check (parking_spaces >= 0),
  power text,
  ac text,
  toilets integer check (toilets >= 0),
  noise text,
  loading_access text,
  owner_ask numeric check (owner_ask >= 0),         -- what the owner first asked for (per day)
  cost_limit numeric check (cost_limit >= 0),       -- the most One Click will pay (set by management)
  supplier_cost numeric check (supplier_cost >= 0), -- agreed cost per day (internal)
  sell_price numeric check (sell_price >= 0),       -- One Click's price to clients per day
  consent text not null default 'none' check (consent in ('none', 'requested', 'granted', 'refused')),
  contract_signed_on date,                          -- owner agreement on file
  usage_rights text,                                -- what photos/filming the owner allowed
  last_verified_on date,
  stage text not null default 'discovered' check (stage in
    ('discovered', 'deduplicated', 'reviewed', 'contacted', 'interested', 'negotiation', 'contracted', 'data_complete', 'published', 'inactive', 'declined')),
  assigned_to text references public.staff (id) on delete set null,
  next_action text,
  next_action_due date,
  duplicate_of text references public.locations (id) on delete set null,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists locations_stage_idx on public.locations (stage);
create index if not exists locations_assigned_idx on public.locations (assigned_to);

-- Where each location was found (provenance). The same external record can only be imported once.
create table if not exists public.location_sources (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  source_id text not null references public.sources (id) on delete restrict,
  external_ref text,                                 -- e.g. Google place_id
  url text,
  found_at timestamptz not null default now(),
  unique (source_id, external_ref)
);
create index if not exists location_sources_loc_idx on public.location_sources (location_id);

-- People who own or manage places. One person can be linked to several locations.
create table if not exists public.contacts (
  id text primary key default gen_random_uuid()::text,
  name text not null check (char_length(name) between 1 and 120),
  phone text,
  email text,
  preferred_lang text not null default 'ar' check (preferred_lang in ('ar', 'en')),
  created_at timestamptz not null default now()
);
create table if not exists public.location_contacts (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  contact_id text not null references public.contacts (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'manager', 'agent', 'staff')),
  authority text not null default 'unknown' check (authority in ('unknown', 'claimed', 'verified')),
  decision_maker boolean not null default false,
  unique (location_id, contact_id)
);
create unique index if not exists location_one_decision_maker on public.location_contacts (location_id) where decision_maker;

-- Photos: source photos are for internal scouting only; only approved photos can be published.
create table if not exists public.location_photos (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  url text not null,
  origin text not null check (origin in ('source', 'owner', 'one_click')),
  approved boolean not null default false,
  sort integer not null default 0,
  caption text,
  created_at timestamptz not null default now(),
  check (not approved or origin <> 'source')        -- third-party photos are never published
);
create index if not exists location_photos_loc_idx on public.location_photos (location_id, sort);

-- Spaces and their measurements, each labelled with how it was measured.
create table if not exists public.location_spaces (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  name text not null,
  length_m numeric check (length_m > 0),
  width_m numeric check (width_m > 0),
  height_m numeric check (height_m > 0),
  basis text not null default 'unverified' check (basis in ('unverified', 'supplier_reported', 'measured_on_site')),
  features text,                                     -- e.g. "large windows, double doors 1.6 m"
  sort integer not null default 0
);
create index if not exists location_spaces_loc_idx on public.location_spaces (location_id, sort);

-- Finding a missing map pin: clues in, a suggested pin out, staff verify before it is used.
create table if not exists public.pin_tasks (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  clues text not null,                               -- captions, landmarks, source cross-checks
  suggested_lat numeric(9, 6),
  suggested_lng numeric(9, 6),
  status text not null default 'open' check (status in ('open', 'suggested', 'verified', 'rejected')),
  resolved_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index if not exists pin_tasks_one_open on public.pin_tasks (location_id) where status in ('open', 'suggested');

-- Everything that happened to a location, who did it and when (stage moves, publishing, pins, notes).
create table if not exists public.location_events (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  at timestamptz not null default now(),
  staff_id text references public.staff (id) on delete set null,
  kind text not null check (kind in ('created', 'stage', 'pin', 'price', 'note', 'import', 'merge')),
  detail text not null
);
create index if not exists location_events_loc_idx on public.location_events (location_id, at);

-- ---------- Rules ----------
-- What is true about a location right now. Used by the publish guard and the public view.
create or replace function public.location_readiness(l public.locations) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'pin', l.lat is not null and l.pin_verified,
    'decision_maker', exists (select 1 from public.location_contacts c where c.location_id = l.id and c.decision_maker and c.authority = 'verified'),
    'verified', l.last_verified_on is not null,
    'legally_cleared', l.consent = 'granted' and l.contract_signed_on is not null,
    'priced', l.supplier_cost is not null and l.sell_price is not null,
    'photos', (select count(*) from public.location_photos p where p.location_id = l.id and p.approved) >= 3
  );
$$;

create or replace function public.guard_location() returns trigger
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  new.updated_at := now();
  -- A pin that moves has to be checked again (OC-201/204). Only a verified pin research task
  -- (apply_pin_task below) may move a pin and mark it verified in one step.
  if new.lat is null or new.lng is null then
    new.pin_verified := false;
  elsif tg_op = 'UPDATE' and (new.lat is distinct from old.lat or new.lng is distinct from old.lng)
        and old.pin_verified and new.pin_verified and coalesce(current_setting('oc.pin_task', true), '') <> 'on' then
    new.pin_verified := false;
  end if;
  if new.stage = 'published' and (tg_op = 'INSERT' or old.stage <> 'published') then
    r := public.location_readiness(new);
    if exists (select 1 from jsonb_each(r) where value = 'false'::jsonb) then
      raise exception 'Not ready to publish: %', (select string_agg(key, ', ') from jsonb_each(r) where value = 'false'::jsonb);
    end if;
  end if;
  -- Paying more than the limit management set needs an admin.
  if new.supplier_cost is not null and new.cost_limit is not null and new.supplier_cost > new.cost_limit and not public.is_admin()
     and (tg_op = 'INSERT' or new.supplier_cost is distinct from old.supplier_cost) then
    raise exception 'Agreed cost is above the negotiation limit. An admin has to approve it.';
  end if;
  if tg_op = 'UPDATE' and new.cost_limit is distinct from old.cost_limit and not public.is_admin() then
    raise exception 'Only an admin can change the negotiation limit.';
  end if;
  return new;
end $$;
drop trigger if exists locations_guard on public.locations;
create trigger locations_guard before insert or update on public.locations for each row execute function public.guard_location();

-- A verified pin task moves its pin onto the location.
create or replace function public.apply_pin_task() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'verified' and old.status <> 'verified' then
    if new.suggested_lat is null or new.suggested_lng is null then raise exception 'No suggested pin to verify'; end if;
    perform set_config('oc.pin_task', 'on', true);
    update public.locations set lat = new.suggested_lat, lng = new.suggested_lng, pin_verified = true where id = new.location_id;
    perform set_config('oc.pin_task', 'off', true);
    new.resolved_at := now();
  elsif new.status = 'rejected' and old.status <> 'rejected' then
    new.resolved_at := now();
  end if;
  return new;
end $$;
drop trigger if exists pin_tasks_apply on public.pin_tasks;
create trigger pin_tasks_apply before update on public.pin_tasks for each row execute function public.apply_pin_task();

-- Price history is kept by the database (OC-206): every change to what the owner asked, the
-- negotiation limit, the agreed cost or the sell price leaves a line in location_events,
-- whoever made it and however (the site, the API or the SQL editor).
create or replace function public.log_location_price() returns trigger
language plpgsql security definer set search_path = public as $$
declare parts text[] := '{}';
  fmt constant text := 'FM999G999G990';
begin
  if tg_op = 'INSERT' then
    if new.owner_ask is null and new.cost_limit is null and new.supplier_cost is null and new.sell_price is null then return null; end if;
  end if;
  if tg_op = 'INSERT' or new.owner_ask is distinct from old.owner_ask then
    parts := parts || ('Owner ask ' || coalesce('SAR ' || to_char(new.owner_ask, fmt), 'cleared')); end if;
  if tg_op = 'INSERT' or new.cost_limit is distinct from old.cost_limit then
    parts := parts || ('Limit ' || coalesce('SAR ' || to_char(new.cost_limit, fmt), 'cleared')); end if;
  if tg_op = 'INSERT' or new.supplier_cost is distinct from old.supplier_cost then
    parts := parts || ('Agreed cost ' || coalesce('SAR ' || to_char(new.supplier_cost, fmt), 'cleared')); end if;
  if tg_op = 'INSERT' or new.sell_price is distinct from old.sell_price then
    parts := parts || ('Sell price ' || coalesce('SAR ' || to_char(new.sell_price, fmt), 'cleared')); end if;
  if array_length(parts, 1) is null then return null; end if;
  insert into public.location_events (location_id, staff_id, kind, detail)
  values (new.id, public.my_staff_id(), 'price', array_to_string(parts, ' · '));
  return null;
end $$;
drop trigger if exists locations_price_history on public.locations;
create trigger locations_price_history after insert or update of owner_ask, cost_limit, supplier_cost, sell_price on public.locations
  for each row execute function public.log_location_price();

-- Nothing is collected from a switched-off source (OC-203): new provenance rows need an enabled source.
create or replace function public.guard_location_source() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.source_id is distinct from old.source_id then
    if not exists (select 1 from public.sources where id = new.source_id and enabled) then
      raise exception 'This source is switched off. Switch it on in Sources first.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists location_sources_guard on public.location_sources;
create trigger location_sources_guard before insert or update on public.location_sources for each row execute function public.guard_location_source();

revoke execute on function public.guard_location() from public, anon, authenticated;
revoke execute on function public.apply_pin_task() from public, anon, authenticated;
revoke execute on function public.log_location_price() from public, anon, authenticated;
revoke execute on function public.guard_location_source() from public, anon, authenticated;
-- Readiness is read by the public views (which run as their owner) and the publish guard;
-- visitors and suppliers can't call it to probe unpublished locations.
revoke execute on function public.location_readiness(public.locations) from public, anon, authenticated;

-- ---------- Row level security: One Click staff only ----------
do $$
declare t text;
begin
  foreach t in array array['location_categories', 'sources', 'locations', 'location_sources', 'contacts', 'location_contacts',
                           'location_photos', 'location_spaces', 'pin_tasks', 'location_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "staff all" on public.%I', t);
    execute format('create policy "staff all" on public.%I for all using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;
-- Category names are public (the website's filters use them).
drop policy if exists "anyone reads categories" on public.location_categories;
create policy "anyone reads categories" on public.location_categories for select using (true);

-- Photo files for locations (staff upload; public read so approved photos can be shown).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('location-photos', 'location-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "location photos staff upload" on storage.objects;
create policy "location photos staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'location-photos' and public.is_staff());
drop policy if exists "location photos staff delete" on storage.objects;
create policy "location photos staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'location-photos' and public.is_staff());

-- Default sources.
insert into public.sources (id, name, kind, url, access_basis, refresh_days, notes) values
  ('SRC-manual', 'Entered by staff', 'manual', null, 'manual', null, 'Locations a team member adds by hand.'),
  ('SRC-owner-form', 'Owner sign-up form', 'website', null, 'manual', null, 'Owners who list their property on the website.'),
  ('SRC-google-places', 'Google Places API', 'api', 'https://developers.google.com/maps/documentation/places/web-service', 'official_api', 30,
   'scraper/scrape_places.py → venues.csv → Ops → Sourcing → Import. Google photos are for internal scouting only.')
on conflict (id) do nothing;
