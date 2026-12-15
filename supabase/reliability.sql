-- One Click supplier reliability points (brief §06).
-- Run once after messages.sql (safe to run again). Run it again after re-running schema.sql or
-- talent_crew.sql, because it adds the suspension rule to the public marketplace views.
--
-- Every supplier starts with 10 points. Points are never stored as a number: each deduction or
-- correction is an event with its reason, the job and the evidence, and the score is 10 plus the
-- sum of the events. At 6 points or fewer a supplier is suspended: their listings leave the
-- marketplace and they can't be offered jobs. An admin reinstates them with a recorded event.
-- Nothing is edited or deleted, so the history explains every score.
--
-- Fair-use rules (checked below):
--   · "inaccurate availability" only for a job the supplier declined on days their calendar showed
--     free (offers on blocked days are refused anyway, and tentative holds are never penalised);
--   · "failed after confirming" only for a job they had accepted;
--   · one deduction per job and reason; only admins add points back.

create table if not exists public.reliability_events (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  line_id text references public.project_lines (id) on delete set null,
  reason text not null check (reason in ('inaccurate_availability', 'failed_after_confirming', 'reinstated', 'correction')),
  points integer not null check (points between -10 and 10 and points <> 0),
  evidence text not null check (char_length(evidence) between 5 and 1000),
  created_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((reason in ('inaccurate_availability', 'failed_after_confirming')) = (points < 0)),
  check (reason in ('reinstated', 'correction') or line_id is not null)
);
create index if not exists reliability_events_vendor_idx on public.reliability_events (vendor_id, created_at);
create unique index if not exists reliability_events_once on public.reliability_events (line_id, reason) where line_id is not null and points < 0;

create or replace function public.reliability_points(p_vendor text) returns integer
language sql stable security definer set search_path = public as $$
  select 10 + coalesce((select sum(points)::int from public.reliability_events where vendor_id = p_vendor), 0);
$$;
create or replace function public.is_suspended(p_vendor text) returns boolean
language sql stable security definer set search_path = public as $$ select public.reliability_points(p_vendor) <= 6 $$;

create or replace function public.guard_reliability() returns trigger
language plpgsql security definer set search_path = public as $$
declare l public.project_lines;
begin
  new.created_at := now();
  new.created_by := coalesce(public.my_staff_id(), new.created_by);
  if new.points > 0 then
    if not public.is_admin() then raise exception 'Only an admin can add points back.'; end if;
    if public.reliability_points(new.vendor_id) + new.points > 10 then raise exception 'A supplier can''t have more than 10 points.'; end if;
    return new;
  end if;
  select * into l from public.project_lines where id = new.line_id;
  if l.id is null or public.line_vendor(l) is distinct from new.vendor_id then raise exception 'Pick one of this supplier''s jobs.'; end if;
  if new.reason = 'inaccurate_availability' then
    if l.status <> 'declined' then raise exception 'Only a declined job can count as inaccurate availability.'; end if;
    if exists (select 1 from public.availability_blocks b where b.item_id = l.item_id
               and b.starts_on <= public.riyadh_day(l.ends_at) and b.ends_on >= public.riyadh_day(l.starts_at)) then
      raise exception 'Those dates were blocked or held on the supplier''s calendar, so this isn''t inaccurate availability.';
    end if;
  elsif new.reason = 'failed_after_confirming' then
    if l.responded_at is null or l.status not in ('accepted', 'completed', 'cancelled') then
      raise exception 'Only a job the supplier accepted can count as a failure after confirming.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists reliability_events_guard on public.reliability_events;
create trigger reliability_events_guard before insert on public.reliability_events for each row execute function public.guard_reliability();

-- A suspended supplier can't be offered a job.
create or replace function public.guard_suspended_offer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'offered' and old.status is distinct from 'offered' and public.is_suspended(public.line_vendor(new)) then
    raise exception 'This supplier is suspended (6 reliability points or fewer). An admin can reinstate them.';
  end if;
  return new;
end $$;
drop trigger if exists project_lines_suspended on public.project_lines;
create trigger project_lines_suspended before update on public.project_lines for each row execute function public.guard_suspended_offer();

-- Scores for everyone: the marketplace lists lower-scoring suppliers lower.
drop view if exists public.vendor_reliability;
create view public.vendor_reliability as
select v.id as vendor_id, public.reliability_points(v.id) as points
from public.vendors v where v.status = 'Active';
grant select on public.vendor_reliability to anon, authenticated;

-- Suspended suppliers leave the public marketplace (same views as schema.sql, plus that rule).
create or replace view public.market_items as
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
where i.status = 'live' and v.status = 'Active' and not public.is_suspended(v.id);

create or replace view public.public_vendors as
select id, cat, company, status, verified, created_at,
       jsonb_build_object('about', data ->> 'about', 'city', data ->> 'city', 'website', data ->> 'website',
                          'individual', coalesce((data ->> 'individual')::boolean, false)) as data
from public.vendors
where status = 'Active' and not public.is_suspended(id);
grant select on public.market_items, public.public_vendors to anon, authenticated;
grant execute on function public.reliability_points(text), public.is_suspended(text) to anon, authenticated;

revoke execute on function public.guard_reliability() from public, anon, authenticated;
revoke execute on function public.guard_suspended_offer() from public, anon, authenticated;

-- ---------- Row level security: staff record, suppliers see their own history; nobody edits ----------
alter table public.reliability_events enable row level security;
drop policy if exists "staff read" on public.reliability_events;
create policy "staff read" on public.reliability_events for select using (public.is_staff());
drop policy if exists "staff record" on public.reliability_events;
create policy "staff record" on public.reliability_events for insert with check (public.is_staff());
drop policy if exists "supplier read own" on public.reliability_events;
create policy "supplier read own" on public.reliability_events for select using (vendor_id = public.my_vendor_id());
