-- One Click field board alerts: approaching, late and absent suppliers (brief §07, §08).
-- Run once after checkins.sql (safe to run again).
--
-- Ops → Field shows every job today as on time, approaching, late, absent or completed (worked
-- out live from check-ins, see arrival_status() in checkins.sql). This file adds the alerts:
--   · 30 minutes before the start with no check-in: the supplier is asked to check in on arrival;
--   · 10 minutes late: the supplier gets a "you're late" notification and the project's
--     coordinator (its owner in Ops) gets an alert;
--   · 60 minutes late (still no check-in): the alert is escalated to all of Ops.
-- An alert is cleared when someone in Ops marks it handled. public.queue_field_alerts() creates
-- what is due; it runs with the reminders (pg_cron every 5 minutes, if switched on, and whenever
-- someone opens the site). Email, push and SMS need a sending provider and are not built here.

-- ---------- Supplier notifications get the new kinds ----------
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('job_offer', 'reminder', 'availability_check', 'addon', 'message', 'checkin_due', 'late', 'agreement', 'payout', 'job_change', 'job_update', 'review'));   -- job_change: bookings.sql (section 03); job_update, review: section04.sql
create unique index if not exists notifications_field_once on public.notifications (line_id, kind) where kind in ('checkin_due', 'late');

-- ---------- Alerts for One Click staff ----------
create table if not exists public.ops_alerts (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete cascade,
  kind text not null check (kind in ('late', 'absent', 'damage')),
  staff_id text references public.staff (id) on delete set null,   -- who it is for; empty = all of Ops
  body text not null check (char_length(body) <= 500),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by text references public.staff (id) on delete set null,
  check ((handled_at is null) = (handled_by is null) or handled_by is null)
);
create unique index if not exists ops_alerts_field_once on public.ops_alerts (line_id, kind) where kind in ('late', 'absent');
create index if not exists ops_alerts_open_idx on public.ops_alerts (created_at desc) where handled_at is null;
create index if not exists ops_alerts_line_idx on public.ops_alerts (line_id);

-- Only "handled" can change, and only once.
create or replace function public.guard_ops_alert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.line_id is distinct from old.line_id or new.kind is distinct from old.kind or new.body is distinct from old.body
       or new.staff_id is distinct from old.staff_id or new.created_at is distinct from old.created_at then
      raise exception 'Alerts can only be marked handled.';
    end if;
    if old.handled_at is not null then return old; end if;
    if new.handled_at is not null then new.handled_at := now(); new.handled_by := public.my_staff_id(); end if;
  else
    new.created_at := now(); new.handled_at := null; new.handled_by := null;
  end if;
  return new;
end $$;
drop trigger if exists ops_alerts_guard on public.ops_alerts;
create trigger ops_alerts_guard before insert or update on public.ops_alerts for each row execute function public.guard_ops_alert();

-- ---------- What is due now. Safe to call any number of times. ----------
create or replace function public.queue_field_alerts() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer := 0; k integer;
begin
  -- Today's supplier jobs only: started up to 12 hours ago or starting within the next hour.
  create temporary table if not exists pg_temp.field_due (id text, vendor text, owner text, what text, status text, starts timestamptz) on commit drop;
  truncate pg_temp.field_due;
  insert into pg_temp.field_due
  select l.id, public.line_vendor(l), p.owner,
         coalesce((select data ->> 'title' from public.items where id = l.item_id), l.description, 'job'),
         public.arrival_status(l), l.starts_at
  from public.project_lines l join public.projects p on p.id = l.project_id
  where l.status = 'accepted' and l.starts_at between now() - interval '12 hours' and now() + interval '1 hour';

  insert into public.notifications (vendor_id, line_id, kind, body)
  select vendor, id, 'checkin_due', left('Starting soon: ' || what || ' at ' || to_char(starts at time zone 'Asia/Riyadh', 'HH24:MI') || '. Check in with an arrival photo as soon as you get there.', 500)
  from pg_temp.field_due where status in ('approaching', 'late', 'absent')
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into public.notifications (vendor_id, line_id, kind, body)
  select vendor, id, 'late', left('You are late for ' || what || ' (start ' || to_char(starts at time zone 'Asia/Riyadh', 'HH24:MI') || '). Check in when you arrive, or message One Click now if something is wrong.', 500)
  from pg_temp.field_due where status in ('late', 'absent')
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into public.ops_alerts (line_id, kind, staff_id, body)
  select id, 'late', owner, left('Late: ' || what || ' — no check-in 10 minutes after the ' || to_char(starts at time zone 'Asia/Riyadh', 'HH24:MI') || ' start.', 500)
  from pg_temp.field_due where status in ('late', 'absent')
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into public.ops_alerts (line_id, kind, staff_id, body)
  select id, 'absent', null, left('Absent: ' || what || ' — still no check-in an hour after the ' || to_char(starts at time zone 'Asia/Riyadh', 'HH24:MI') || ' start. Call the supplier and find a replacement.', 500)
  from pg_temp.field_due where status = 'absent'
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;
grant execute on function public.queue_field_alerts() to authenticated;

-- Run with the reminders: queue_due_notifications() (notifications.sql) also queues field alerts.
create or replace function public.queue_all_due() returns integer
language sql security definer set search_path = public as $$
  select public.queue_due_notifications() + public.queue_field_alerts();
$$;
grant execute on function public.queue_all_due() to authenticated;
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('one-click-reminders', 'one-click-field-alerts');
    perform cron.schedule('one-click-reminders', '*/5 * * * *', 'select public.queue_all_due()');
  end if;
end $$;

revoke execute on function public.guard_ops_alert() from public, anon, authenticated;
revoke execute on function public.queue_field_alerts(), public.queue_all_due() from public, anon;

-- ---------- Row level security: One Click staff only ----------
alter table public.ops_alerts enable row level security;
drop policy if exists "staff read" on public.ops_alerts;
create policy "staff read" on public.ops_alerts for select using ((select public.is_staff()));
drop policy if exists "staff add" on public.ops_alerts;
create policy "staff add" on public.ops_alerts for insert with check ((select public.is_staff()));
drop policy if exists "staff handle" on public.ops_alerts;
create policy "staff handle" on public.ops_alerts for update using ((select public.is_staff())) with check ((select public.is_staff()));
