-- One Click location manager inspections: before/after condition reports and damage (brief §08).
-- Run once after field.sql (safe to run again).
--
-- Each One Click location on a project gets an assigned location manager (project_lines.site_manager).
-- At first entry they record a "before" condition report: every area (rooms, walls, floors,
-- furniture, existing damage) with a photo or video, its condition and a note. At wrap they repeat
-- the same areas in an "after" report. New damage, missing objects and cleaning or restoration
-- needs become damage reports with who is responsible and their status, so the evidence and the
-- decision are attached to the project's closeout. A submitted report can't be changed.
-- Comparisons (what got worse) are worked out from the two reports, never stored.

alter table public.project_lines add column if not exists site_manager text references public.staff (id) on delete set null;
create index if not exists project_lines_site_manager_idx on public.project_lines (site_manager) where site_manager is not null;

create table if not exists public.inspections (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete cascade,
  phase text not null check (phase in ('before', 'after')),
  staff_id text references public.staff (id) on delete set null,     -- who walked the location
  notes text check (char_length(notes) <= 2000),
  signoff_name text check (char_length(signoff_name) between 2 and 120),  -- owner's or client's representative who agreed it
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (line_id, phase)
);

create table if not exists public.inspection_items (
  id text primary key default gen_random_uuid()::text,
  inspection_id text not null references public.inspections (id) on delete cascade,
  area text not null check (char_length(area) between 1 and 120),    -- e.g. "Main hall — floor"
  condition text not null check (condition in ('good', 'worn', 'damaged', 'missing', 'dirty')),
  note text check (char_length(note) <= 500),
  media_path text check (char_length(media_path) <= 300),           -- photo or video in the field-evidence bucket
  created_at timestamptz not null default now()
);
create index if not exists inspection_items_inspection_idx on public.inspection_items (inspection_id, area);

create table if not exists public.damage_reports (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete cascade,
  area text not null check (char_length(area) between 1 and 120),
  kind text not null check (kind in ('new_damage', 'missing_item', 'cleaning', 'restoration')),
  description text not null check (char_length(description) between 3 and 1000),
  before_item_id text references public.inspection_items (id) on delete set null,
  after_item_id text references public.inspection_items (id) on delete set null,
  responsible text not null default 'undetermined' check (responsible in ('undetermined', 'client', 'supplier', 'one_click', 'owner')),
  responsible_vendor_id text references public.vendors (id) on delete set null,
  estimate numeric check (estimate >= 0 and estimate < 100000000),   -- SAR to repair, clean or replace
  status text not null default 'open' check (status in ('open', 'agreed', 'disputed', 'resolved')),
  resolution text check (char_length(resolution) <= 1000),
  created_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_by text references public.staff (id) on delete set null,
  resolved_at timestamptz,
  check (responsible = 'supplier' or responsible_vendor_id is null),
  check ((status = 'resolved') = (resolved_at is not null))
);
create index if not exists damage_reports_line_idx on public.damage_reports (line_id);
create index if not exists damage_reports_open_idx on public.damage_reports (status) where status in ('open', 'disputed');

-- ---------- Rules ----------
create or replace function public.guard_inspection() returns trigger
language plpgsql security definer set search_path = public as $$
declare l public.project_lines; missing text;
begin
  if tg_op = 'UPDATE' and old.submitted_at is not null then raise exception 'This report was submitted and can''t be changed.'; end if;
  if tg_op = 'INSERT' then
    select * into l from public.project_lines where id = new.line_id;
    if l.location_id is null then raise exception 'Condition reports are for One Click locations.'; end if;
    if l.status not in ('accepted', 'completed') then raise exception 'The location isn''t confirmed for this project.'; end if;
    if new.phase = 'after' and not exists (select 1 from public.inspections where line_id = new.line_id and phase = 'before' and submitted_at is not null) then
      raise exception 'Submit the "before" report first.';
    end if;
    new.started_at := now(); new.submitted_at := null;
    new.staff_id := coalesce(public.my_staff_id(), new.staff_id);
  elsif new.submitted_at is not null then
    new.submitted_at := now();
    if not exists (select 1 from public.inspection_items where inspection_id = new.id) then raise exception 'Add at least one area.'; end if;
    if exists (select 1 from public.inspection_items where inspection_id = new.id and media_path is null) then raise exception 'Every area needs a photo or video.'; end if;
    if new.phase = 'after' then
      select string_agg(distinct b.area, ', ') into missing
      from public.inspections bi join public.inspection_items b on b.inspection_id = bi.id
      where bi.line_id = new.line_id and bi.phase = 'before'
        and not exists (select 1 from public.inspection_items a where a.inspection_id = new.id and a.area = b.area);
      if missing is not null then raise exception 'Photograph the same areas as before: %', missing; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists inspections_guard on public.inspections;
create trigger inspections_guard before insert or update on public.inspections for each row execute function public.guard_inspection();

create or replace function public.guard_inspection_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.inspections where id = coalesce(new.inspection_id, old.inspection_id) and submitted_at is not null) then
    raise exception 'This report was submitted and can''t be changed.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if tg_op = 'INSERT' then new.created_at := now(); end if;
  return new;
end $$;
drop trigger if exists inspection_items_guard on public.inspection_items;
create trigger inspection_items_guard before insert or update or delete on public.inspection_items for each row execute function public.guard_inspection_item();

create or replace function public.guard_damage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now(); new.created_by := coalesce(public.my_staff_id(), new.created_by);
  elsif old.status = 'resolved' and new.status = 'resolved' then
    raise exception 'This damage report is resolved. Reopen it first.';
  end if;
  if new.status = 'resolved' then
    if new.resolution is null or char_length(trim(new.resolution)) < 3 then raise exception 'Say how it was resolved.'; end if;
    if tg_op = 'INSERT' or old.status <> 'resolved' then new.resolved_at := now(); new.resolved_by := public.my_staff_id(); end if;
  else
    new.resolved_at := null; new.resolved_by := null;
  end if;
  return new;
end $$;
drop trigger if exists damage_reports_guard on public.damage_reports;
create trigger damage_reports_guard before insert or update on public.damage_reports for each row execute function public.guard_damage();

-- New damage alerts the project's coordinator.
alter table public.ops_alerts drop constraint if exists ops_alerts_kind_check;
alter table public.ops_alerts add constraint ops_alerts_kind_check check (kind in ('late', 'absent', 'damage'));
create or replace function public.alert_damage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.ops_alerts (line_id, kind, staff_id, body)
  select new.line_id, 'damage', p.owner, left('Damage reported: ' || new.area || ' — ' || new.description, 500)
  from public.project_lines l join public.projects p on p.id = l.project_id where l.id = new.line_id;
  return new;
end $$;
drop trigger if exists damage_reports_alert on public.damage_reports;
create trigger damage_reports_alert after insert on public.damage_reports for each row execute function public.alert_damage();

revoke execute on function public.guard_inspection(), public.guard_inspection_item(), public.guard_damage(), public.alert_damage() from public, anon, authenticated;

-- ---------- Row level security: One Click staff only ----------
alter table public.inspections enable row level security;
alter table public.inspection_items enable row level security;
alter table public.damage_reports enable row level security;
drop policy if exists "staff all" on public.inspections;
create policy "staff all" on public.inspections for all using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "staff all" on public.inspection_items;
create policy "staff all" on public.inspection_items for all using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "staff all" on public.damage_reports;
create policy "staff all" on public.damage_reports for all using ((select public.is_staff())) with check ((select public.is_staff()));
