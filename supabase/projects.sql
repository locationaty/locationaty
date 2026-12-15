-- One Click projects, quotes and supplier jobs (brief §07).
-- Run once after schema.sql, staff.sql, sourcing.sql and calendar.sql (safe to run again).
--
-- A project is one client brief. Each line is one service in it: a supplier listing, a One Click
-- location, or a custom service from a named supplier. One Click sets every price the client sees;
-- the supplier's cost stays internal. The quote total, margin and "who still has to answer" are
-- worked out from the lines, never stored.
--
-- Flow: draft → quoted (sent to the client) → confirmed (client approved) → completed.
-- Once a project is confirmed, each supplier line is offered to its supplier, who accepts or
-- declines in Supplier studio → Jobs. Accepted lines show as booked on the calendars.

create sequence if not exists public.project_no start 101;

create table if not exists public.projects (
  id text primary key default 'PRJ-' || nextval('public.project_no'),
  title text not null check (char_length(title) between 2 and 140),
  client_name text not null check (char_length(client_name) between 1 and 120),
  client_company text check (char_length(client_company) <= 120),
  client_contact text check (char_length(client_contact) <= 160),   -- never shown to suppliers
  request_ref text references public.requests (ref) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'quoted', 'confirmed', 'completed', 'cancelled')),
  owner text references public.staff (id) on delete set null,
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_lines (
  id text primary key default gen_random_uuid()::text,
  project_id text not null references public.projects (id) on delete cascade,
  item_id text references public.items (id) on delete restrict,          -- a supplier listing
  location_id text references public.locations (id) on delete restrict,  -- a One Click location
  vendor_id text references public.vendors (id) on delete restrict,      -- a custom service from this supplier
  description text check (char_length(description) <= 500),             -- what the custom service is
  qty integer not null default 1 check (qty between 1 and 1000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  address text check (char_length(address) <= 300),
  map_url text check (char_length(map_url) <= 500),
  instructions text check (char_length(instructions) <= 2000),
  supplier_cost numeric check (supplier_cost >= 0 and supplier_cost < 100000000),  -- agreed with the supplier, for this line
  sell_price numeric check (sell_price >= 0 and sell_price < 100000000),          -- One Click's price to the client, for this line
  status text not null default 'draft' check (status in ('draft', 'offered', 'accepted', 'declined', 'cancelled', 'completed')),
  offered_at timestamptz,
  responded_at timestamptz,
  decline_reason text check (char_length(decline_reason) <= 300),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (num_nonnulls(item_id, location_id, vendor_id) = 1),
  check (vendor_id is null or description is not null)
);
create index if not exists project_lines_project_idx on public.project_lines (project_id);
create index if not exists project_lines_item_idx on public.project_lines (item_id, starts_at);
create index if not exists project_lines_vendor_idx on public.project_lines (vendor_id);

-- The supplier who delivers a line (none for a location: One Click deals with the owner).
-- Runs with the caller's rights: a signed-in user only learns the supplier of listings they can already see.
create or replace function public.line_vendor(l public.project_lines) returns text
language sql stable security invoker set search_path = public as $$
  select coalesce(l.vendor_id, (select vendor_id from public.items where id = l.item_id));
$$;

-- Days are counted in Riyadh time.
create or replace function public.riyadh_day(t timestamptz) returns date
language sql immutable as $$ select (t at time zone 'Asia/Riyadh')::date $$;

-- ---------- Rules ----------
create or replace function public.guard_project_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.projects; clash text;
begin
  select * into p from public.projects where id = new.project_id;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if new.status = 'offered' then
      if old.status not in ('draft', 'declined') then raise exception 'Only a draft or declined line can be offered.'; end if;
      if p.status <> 'confirmed' then raise exception 'Offer suppliers the job after the client confirms the quote.'; end if;
      if public.line_vendor(new) is null then raise exception 'A location has no supplier to offer it to. Mark it accepted once the owner agrees.'; end if;
      new.offered_at := now(); new.responded_at := null; new.decline_reason := null;
    elsif new.status in ('accepted', 'declined') then
      if new.status = 'accepted' and public.line_vendor(new) is null and old.status = 'draft' and p.status = 'confirmed' then
        new.responded_at := now();                     -- a location, confirmed by staff with the owner
      elsif old.status <> 'offered' then raise exception 'Only an offered job can be accepted or declined.';
      else new.responded_at := now();
      end if;
    elsif new.status = 'completed' then
      if old.status <> 'accepted' then raise exception 'Only an accepted job can be completed.'; end if;
    end if;
  end if;
  -- Never book something on days it is blocked or already booked.
  if new.status in ('offered', 'accepted') and (tg_op = 'INSERT' or new.status is distinct from old.status
       or new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at) then
    select 'blocked as unavailable ' || to_char(b.starts_on, 'DD Mon') into clash from public.availability_blocks b
    where b.kind = 'unavailable'
      and ((b.item_id is not null and b.item_id = new.item_id) or (b.location_id is not null and b.location_id = new.location_id))
      and b.starts_on <= public.riyadh_day(new.ends_at - interval '1 second') and b.ends_on >= public.riyadh_day(new.starts_at)
    limit 1;
    if clash is null and new.item_id is not null then
      select 'already booked for ' || o.project_id into clash from public.project_lines o
      where o.id <> new.id and o.status = 'accepted' and o.item_id = new.item_id
        and o.starts_at < new.ends_at and o.ends_at > new.starts_at
        and (select coalesce(nullif(data ->> 'qty', '')::int, 1) from public.items where id = new.item_id) = 1   -- one of a kind
      limit 1;
    end if;
    if clash is not null then raise exception 'Not available on those dates (%).', clash; end if;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_guard on public.project_lines;
create trigger project_lines_guard before insert or update on public.project_lines for each row execute function public.guard_project_line();

drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();

-- ---------- What a supplier sees: their own jobs, without client details or One Click's price ----------
drop view if exists public.supplier_jobs;
create view public.supplier_jobs as
select l.id, l.project_id, p.title as project_title, l.item_id, l.vendor_id, l.description, l.qty,
       l.starts_at, l.ends_at, l.address, l.map_url, l.instructions, l.supplier_cost,
       l.status, l.offered_at, l.responded_at, l.decline_reason, l.created_at
from public.project_lines l
join public.projects p on p.id = l.project_id
where l.status <> 'draft' and public.line_vendor(l) = public.my_vendor_id();
grant select on public.supplier_jobs to authenticated;

-- A supplier answers an offer.
create or replace function public.respond_job(p_line text, p_accept boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare l public.project_lines;
begin
  select * into l from public.project_lines where id = p_line;
  if l.id is null or public.line_vendor(l) is distinct from public.my_vendor_id() then raise exception 'Job not found.'; end if;
  if l.status <> 'offered' then raise exception 'This job is no longer waiting for your answer.'; end if;
  update public.project_lines
  set status = case when p_accept then 'accepted' else 'declined' end,
      decline_reason = case when p_accept then null else left(nullif(trim(p_reason), ''), 300) end
  where id = p_line;
end $$;
grant execute on function public.respond_job(text, boolean, text) to authenticated;

-- Calendars: confirmed bookings are busy too (replaces the view from calendar.sql).
drop view if exists public.public_item_busy;
create view public.public_item_busy as
select b.id, b.item_id, b.location_id, b.starts_on, b.ends_on
from public.availability_blocks b
left join public.items i on i.id = b.item_id
left join public.locations l on l.id = b.location_id
where i.status = 'live' or (l.stage = 'published' and l.duplicate_of is null)
union all
select pl.id, pl.item_id, pl.location_id, public.riyadh_day(pl.starts_at), public.riyadh_day(pl.ends_at - interval '1 second')
from public.project_lines pl
left join public.items i on i.id = pl.item_id
left join public.locations l on l.id = pl.location_id
where pl.status in ('accepted', 'completed')
  and (i.status = 'live' or (l.stage = 'published' and l.duplicate_of is null));   -- nothing about drafts or unpublished places
grant select on public.public_item_busy to anon, authenticated;

revoke execute on function public.guard_project_line() from public, anon, authenticated;
revoke execute on function public.line_vendor(public.project_lines) from public, anon;
grant execute on function public.line_vendor(public.project_lines) to authenticated;   -- used by the supplier_jobs view

-- ---------- Row level security: One Click staff only (suppliers use supplier_jobs and respond_job) ----------
alter table public.projects enable row level security;
alter table public.project_lines enable row level security;
drop policy if exists "staff all" on public.projects;
create policy "staff all" on public.projects for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "staff all" on public.project_lines;
create policy "staff all" on public.project_lines for all using (public.is_staff()) with check (public.is_staff());
