-- One Click arrival check-ins with photo proof (brief §07 "Execute", §08).
-- Run once after performance.sql (safe to run again).
--
-- Every field supplier checks in when they arrive on a job and uploads an arrival photo: the
-- parked caravan, the delivered camera kit, the finished setup. The time is the server's, never
-- the phone's. The phone's position is saved only if the supplier ticks "share my location".
-- Directors don't have to check in (brief §08); every other rule still applies to them.
-- Whether someone was on time is worked out from the check-in and the job's start, never stored.
--
-- Photos and videos are kept in a private storage bucket ("field-evidence"): only One Click staff
-- and the supplier on that job can open them, through links that expire after an hour.
-- File names start with the job's id: <line id>/<what>/<random>.jpg

-- ---------- Private bucket for field evidence (arrival photos, inspection photos and videos) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('field-evidence', 'field-evidence', false, 26214400,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "field evidence staff" on storage.objects;
create policy "field evidence staff" on storage.objects for all to authenticated
  using (bucket_id = 'field-evidence' and (select public.is_staff()))
  with check (bucket_id = 'field-evidence' and (select public.is_staff()));
drop policy if exists "field evidence supplier read" on storage.objects;
create policy "field evidence supplier read" on storage.objects for select to authenticated
  using (bucket_id = 'field-evidence' and public.is_my_job((storage.foldername(name))[1]));
drop policy if exists "field evidence supplier upload" on storage.objects;
create policy "field evidence supplier upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'field-evidence' and public.is_my_job((storage.foldername(name))[1]));

-- ---------- Who must check in ----------
-- Everyone delivering a supplier job, except a director (a crew listing of type "Director").
create or replace function public.checkin_exempt(l public.project_lines) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select data ->> 'subtype' = 'Director' from public.items where id = l.item_id), false);
$$;

-- ---------- Arrivals ----------
create table if not exists public.job_checkins (
  id text primary key default gen_random_uuid()::text,
  line_id text not null unique references public.project_lines (id) on delete cascade,  -- one arrival per job
  photo_path text check (char_length(photo_path) <= 300),       -- in the field-evidence bucket
  note text check (char_length(note) <= 500),
  location_shared boolean not null default false,                -- the supplier agreed to share the phone's position
  lat numeric check (lat between -90 and 90),
  lng numeric check (lng between -180 and 180),
  accuracy_m numeric check (accuracy_m >= 0 and accuracy_m < 100000),
  staff_id text references public.staff (id) on delete set null, -- set when One Click checked them in by phone
  created_at timestamptz not null default now(),                 -- server time of arrival
  check (location_shared or (lat is null and lng is null and accuracy_m is null)),
  check ((lat is null) = (lng is null))
);

create or replace function public.guard_checkin() returns trigger
language plpgsql security definer set search_path = public as $$
declare l public.project_lines;
begin
  new.created_at := now();                                   -- never the phone's clock
  new.staff_id := public.my_staff_id();
  select * into l from public.project_lines where id = new.line_id;
  if l.id is null or public.line_vendor(l) is null then raise exception 'Check-ins are for supplier jobs.'; end if;
  if l.status not in ('accepted', 'completed') then raise exception 'Only an accepted job can be checked in.'; end if;
  if now() < l.starts_at - interval '12 hours' then raise exception 'Check in when you arrive (from 12 hours before the job).'; end if;
  if now() > l.ends_at + interval '12 hours' then raise exception 'This job has ended.'; end if;
  if new.photo_path is null and not public.checkin_exempt(l) and not public.is_staff() then
    raise exception 'Add an arrival photo, e.g. the parked caravan or the delivered kit.';
  end if;
  if new.photo_path is not null and split_part(new.photo_path, '/', 1) <> l.id then raise exception 'That photo belongs to another job.'; end if;
  return new;
end $$;
drop trigger if exists job_checkins_guard on public.job_checkins;
create trigger job_checkins_guard before insert on public.job_checkins for each row execute function public.guard_checkin();

-- A supplier checks in on their own job.
create or replace function public.check_in(p_line text, p_photo text, p_note text default null,
  p_lat numeric default null, p_lng numeric default null, p_accuracy numeric default null) returns text
language plpgsql security definer set search_path = public as $$
declare new_id text;
begin
  if not public.is_my_job(p_line) then raise exception 'Job not found.'; end if;
  if exists (select 1 from public.job_checkins where line_id = p_line) then raise exception 'You have already checked in for this job.'; end if;
  insert into public.job_checkins (line_id, photo_path, note, location_shared, lat, lng, accuracy_m)
  values (p_line, nullif(trim(p_photo), ''), left(nullif(trim(p_note), ''), 500), p_lat is not null,
          p_lat, p_lng, case when p_lat is null then null else p_accuracy end)
  returning id into new_id;
  return new_id;
end $$;
grant execute on function public.check_in(text, text, text, numeric, numeric, numeric) to authenticated;

-- On time / late / absent, from the job's start and the check-in (same rule as js/field.js).
--   arrived within 10 minutes of the start → on time; later → arrived late
--   no check-in: from 30 minutes before → approaching; from 10 minutes after → late; from 60 minutes after → absent
create or replace function public.arrival_status(l public.project_lines, at timestamptz default now()) returns text
language sql stable security definer set search_path = public as $$
  select case
    when public.line_vendor(l) is null or l.status not in ('accepted', 'completed') then null
    when public.checkin_exempt(l) then 'exempt'
    when c.created_at is not null then case when c.created_at <= l.starts_at + interval '10 minutes' then 'on_time' else 'arrived_late' end
    when l.status = 'completed' or at >= l.ends_at then 'no_checkin'
    when at >= l.starts_at + interval '60 minutes' then 'absent'
    when at >= l.starts_at + interval '10 minutes' then 'late'
    when at >= l.starts_at - interval '30 minutes' then 'approaching'
    else 'upcoming' end
  from (select 1) one left join public.job_checkins c on c.line_id = l.id;
$$;
grant execute on function public.arrival_status(public.project_lines, timestamptz) to authenticated;

revoke execute on function public.guard_checkin() from public, anon, authenticated;
revoke execute on function public.checkin_exempt(public.project_lines) from public, anon;
grant execute on function public.checkin_exempt(public.project_lines) to authenticated;

-- ---------- Row level security: staff see and add all; suppliers see their own and use check_in() ----------
alter table public.job_checkins enable row level security;
drop policy if exists "staff read" on public.job_checkins;
create policy "staff read" on public.job_checkins for select using ((select public.is_staff()));
drop policy if exists "staff add" on public.job_checkins;
create policy "staff add" on public.job_checkins for insert with check ((select public.is_staff()));
drop policy if exists "supplier read own" on public.job_checkins;
create policy "supplier read own" on public.job_checkins for select using (public.is_my_job(line_id));
-- Nobody edits or deletes an arrival: it is the record of when someone got there.
