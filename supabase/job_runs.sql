-- One Click scheduled-job monitoring (QA section 06: OC-605, OC-606). Run once after field.sql
-- and payouts.sql (safe to run again).
--
-- Reminders and field alerts (public.queue_all_due) run every 5 minutes with pg_cron and whenever
-- someone opens the site. This file runs them through public.run_job(), which:
--   · logs every real run in job_runs (when, how it was started, rows sent, error if it failed);
--   · never runs the same job twice at once (an advisory lock), and skips a site-triggered run if
--     the job already ran in the last minute (so busy pages don't pile up runs or log noise);
--   · catches a failure, logs it and returns, so a broken job never breaks the page that called it;
--     the next scheduled run (5 minutes later) is the retry, and every job here is safe to repeat
--     because its inserts are de-duplicated by unique indexes;
--   · lets One Click staff rerun a job by hand (Ops → Finance → Scheduled jobs).
-- job_health shows each job's last success, last failure and whether it is failing now (the last
-- run failed, or no successful run for 30 minutes while pg_cron is on). Ops sees a warning banner.
-- Runs older than 30 days are removed.

create table if not exists public.job_runs (
  id bigint generated always as identity primary key,
  job text not null check (job in ('reminders')),
  trigger text not null check (trigger in ('cron', 'site', 'manual')),
  run_by text references public.staff (id) on delete set null,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  ok boolean,
  rows_sent integer,
  error text check (char_length(error) <= 1000)
);
create index if not exists job_runs_job_idx on public.job_runs (job, started_at desc);

create or replace function public.run_job(p_job text default 'reminders', p_trigger text default 'site') returns integer
language plpgsql security definer set search_path = public as $$
declare run_id bigint; n integer; msg text;
begin
  if p_job not in ('reminders') then raise exception 'Unknown job %.', p_job; end if;
  if p_trigger not in ('cron', 'site', 'manual') then raise exception 'Unknown trigger %.', p_trigger; end if;
  if p_trigger = 'manual' and not public.is_staff() then raise exception 'Only One Click staff can rerun a job.'; end if;
  if p_trigger = 'cron' and auth.uid() is not null then raise exception 'Only the scheduler starts cron runs.'; end if;
  -- One run of a job at a time; a run that finds the job busy does nothing.
  if not pg_try_advisory_xact_lock(hashtext('one-click-job:' || p_job)) then return 0; end if;
  if p_trigger = 'site' and exists (select 1 from public.job_runs where job = p_job and ok and started_at > now() - interval '1 minute') then
    return 0;
  end if;
  insert into public.job_runs (job, trigger, run_by) values (p_job, p_trigger, case when p_trigger = 'manual' then public.my_staff_id() end)
  returning id into run_id;
  begin
    n := public.queue_all_due();
    update public.job_runs set finished_at = clock_timestamp(), ok = true, rows_sent = n where id = run_id;
  exception when others then
    get stacked diagnostics msg = message_text;
    update public.job_runs set finished_at = clock_timestamp(), ok = false, error = left(msg, 1000) where id = run_id;
    n := -1;
  end;
  if random() < 0.02 then delete from public.job_runs where started_at < now() - interval '30 days'; end if;
  return n;
end $$;
revoke execute on function public.run_job(text, text) from public, anon;
grant execute on function public.run_job(text, text) to authenticated;

create or replace view public.job_health with (security_invoker = true) as
select j.job,
       (select max(started_at) from public.job_runs r where r.job = j.job and r.ok) as last_success,
       (select max(started_at) from public.job_runs r where r.job = j.job and r.ok = false) as last_failure,
       (select error from public.job_runs r where r.job = j.job and r.ok = false order by started_at desc limit 1) as last_error,
       (select count(*) from public.job_runs r where r.job = j.job and r.ok = false
          and r.started_at > coalesce((select max(started_at) from public.job_runs s where s.job = j.job and s.ok), '-infinity'))::integer as consecutive_failures,
       coalesce((select not ok from public.job_runs r where r.job = j.job and r.ok is not null order by started_at desc limit 1), false)
         or (exists (select 1 from pg_extension where extname = 'pg_cron')
             and coalesce((select max(started_at) from public.job_runs r where r.job = j.job and r.ok), '-infinity') < now() - interval '30 minutes') as failing
from (values ('reminders')) as j (job)
where public.is_staff();
grant select on public.job_health to authenticated;

-- The scheduler goes through the monitored runner.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('one-click-notifications', 'one-click-reminders', 'one-click-field-alerts');
    perform cron.schedule('one-click-reminders', '*/5 * * * *', $c$select public.run_job('reminders', 'cron')$c$);
  end if;
end $$;

-- ---------- Row level security: staff read the log; only run_job() writes it ----------
alter table public.job_runs enable row level security;
drop policy if exists "staff read" on public.job_runs;
create policy "staff read" on public.job_runs for select using ((select public.is_staff()));
revoke insert, update, delete, truncate on public.job_runs from anon, authenticated;
