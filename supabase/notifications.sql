-- One Click notifications and job reminders (brief §06, §07).
-- Run once after projects.sql (safe to run again).
--
-- One row per notification actually sent to a supplier, with when they read it. That row is the
-- delivery record and the acknowledgement; nothing else is stored. Notifications are created by:
--   · the database, when a job is offered (trigger below);
--   · public.queue_due_notifications(): reminders 48, 24, 3 and 1 hours before an accepted job,
--     and the monthly "is your calendar up to date?" check (repeated weekly until confirmed).
-- That function runs every 5 minutes with pg_cron when it is switched on (Database → Extensions →
-- pg_cron), and also whenever someone opens the site, so nothing is missed without it.
-- They show in Supplier studio → Notifications. Email, push and SMS need a sending provider and
-- are not part of this file.

create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  line_id text references public.project_lines (id) on delete cascade,
  kind text not null check (kind in ('job_offer', 'reminder', 'availability_check', 'addon', 'message')),
  hours_before integer check (hours_before in (48, 24, 3, 1)),
  body text not null check (char_length(body) <= 500),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check ((kind = 'reminder') = (hours_before is not null)),
  check (kind = 'availability_check' or line_id is not null)
);
create index if not exists notifications_vendor_idx on public.notifications (vendor_id, created_at desc);
create unique index if not exists notifications_reminder_once on public.notifications (line_id, hours_before) where kind = 'reminder';

-- A job offer notifies the supplier straight away.
create or replace function public.notify_job_offer() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; what text;
begin
  -- A job moved back from accepted to offered (new dates) gets bookings.sql's "New dates" message instead.
  if new.status = 'offered' and (tg_op = 'INSERT' or old.status not in ('offered', 'accepted')) then
    v := public.line_vendor(new);
    if v is not null then
      what := coalesce((select data ->> 'title' from public.items where id = new.item_id), new.description, 'a service');
      insert into public.notifications (vendor_id, line_id, kind, body)
      values (v, new.id, 'job_offer', left('New job: ' || what || ' on ' || to_char(new.starts_at at time zone 'Asia/Riyadh', 'Dy DD Mon, HH24:MI') || '. Please accept or decline.', 500));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_notify on public.project_lines;
create trigger project_lines_notify after insert or update on public.project_lines for each row execute function public.notify_job_offer();

-- Reminders and calendar checks that are due now. Safe to call any number of times.
-- Only the latest reminder window that has opened is sent: a job accepted 2 hours before it
-- starts gets the 1-hour reminder later, not three overdue ones at once.
create or replace function public.queue_due_notifications() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer := 0; k integer;
begin
  insert into public.notifications (vendor_id, line_id, kind, hours_before, body)
  select public.line_vendor(l), l.id, 'reminder', h.hours,
         left(case h.hours when 1 then 'In 1 hour: ' else 'In ' || h.hours || ' hours: ' end
              || coalesce((select data ->> 'title' from public.items where id = l.item_id), l.description, 'your job')
              || ' at ' || coalesce(l.address, 'the address in the job') || ', '
              || to_char(l.starts_at at time zone 'Asia/Riyadh', 'Dy DD Mon, HH24:MI') || '.', 500)
  from public.project_lines l
  cross join lateral (
    select min(x) as hours from unnest(array[48, 24, 3, 1]) as x
    where now() >= l.starts_at - make_interval(hours => x)
  ) h
  where l.status = 'accepted' and l.starts_at > now() and h.hours is not null and public.line_vendor(l) is not null
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  -- Monthly calendar check for suppliers with live listings; again every 7 days until they confirm.
  insert into public.notifications (vendor_id, kind, body)
  select v.id, 'availability_check', 'Is your calendar up to date? Open Calendar and confirm, so clients only see days you can really work.'
  from public.vendors v
  where v.status = 'Active'
    and exists (select 1 from public.items i where i.vendor_id = v.id and i.status = 'live')
    and coalesce((select max(confirmed_at) from public.availability_confirmations c where c.vendor_id = v.id), '-infinity') < now() - interval '30 days'
    and not exists (select 1 from public.notifications x where x.vendor_id = v.id and x.kind = 'availability_check' and x.created_at > now() - interval '7 days');
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;
grant execute on function public.queue_due_notifications() to authenticated;

-- A supplier marks their notifications as read (the acknowledgement).
create or replace function public.mark_notifications_read(p_ids text[]) returns void
language sql security definer set search_path = public as $$
  update public.notifications set read_at = now()
  where id = any(p_ids) and read_at is null and (vendor_id = public.my_vendor_id() or public.is_staff());
$$;
grant execute on function public.mark_notifications_read(text[]) to authenticated;

revoke execute on function public.notify_job_offer() from public, anon, authenticated;
revoke execute on function public.queue_due_notifications() from public, anon;

-- Every 5 minutes, if pg_cron is switched on.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'one-click-notifications';
    perform cron.schedule('one-click-notifications', '*/5 * * * *', 'select public.queue_due_notifications()');
  end if;
end $$;

-- ---------- Row level security ----------
alter table public.notifications enable row level security;
drop policy if exists "staff all" on public.notifications;
create policy "staff all" on public.notifications for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "supplier read own" on public.notifications;
create policy "supplier read own" on public.notifications for select using (vendor_id = public.my_vendor_id());
