-- One Click QA section 01 (access, dashboard, records, safe errors): database hardening.
-- Run this LAST, after every other file in SETUP_LIVE.md. Safe to run again.
--
--   1. Public views are read-only for visitors and signed-in users. Views run as their owner, so a
--      write through one skipped row level security on the table underneath (anyone could rename
--      or delete a supplier through public_vendors).
--   2. Logged-out visitors can only call the database functions the site uses. Every other
--      "security definer" function is closed to anon (signed-in access is unchanged).
--   3. An audit log for the core records (suppliers, listings, booking requests, settings, admins,
--      staff): who changed what and when. The audit_log table and audit() are the same as in
--      finance_audit.sql (section 06), so the two files can run in either order.

-- ---------- 1. Views are read-only ----------
do $$
declare v record;
begin
  for v in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('v', 'm') loop
    execute format('revoke insert, update, delete, truncate on public.%I from public, anon, authenticated', v.relname);
  end loop;
end $$;

-- ---------- 2. Logged-out visitors: only the functions the site calls ----------
do $$
declare
  f record;
  -- Called from the browser (rpc / DB.call) on any branch, plus the role checks.
  keep text[] := array['is_admin', 'is_staff', 'review_flags', 'bump_views', 'submit_request', 'record_quote_approval',
                       'send_quote', 'respond_job', 'propose_addon', 'answer_addon', 'check_in', 'accept_agreement',
                       'issue_invoice', 'mark_notifications_read', 'queue_due_notifications', 'queue_field_alerts',
                       'queue_all_due', 'reassign_job', 'review_job_file', 'review_supplier', 'submit_for_review',
                       'submit_job_file', 'finance_report', 'run_job', 'market_price'];
  auth_had boolean; svc_had boolean;
begin
  for f in
    select p.oid, p.proname, pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and p.prokind = 'f'
      and p.prorettype <> 'trigger'::regtype and p.prorettype <> 'event_trigger'::regtype
      and not (p.proname = any (keep))
      and has_function_privilege('anon', p.oid, 'execute')
      -- used inside a row level security policy (policies run as the visitor)
      and not exists (select 1 from pg_policies pol where pol.schemaname = 'public'
                      and (coalesce(pol.qual, '') || ' ' || coalesce(pol.with_check, '')) ~ ('\m' || p.proname || '\M'))
      -- used by a view that visitors can read (functions in a view run as the visitor)
      and not exists (select 1 from pg_class vc join pg_namespace vn on vn.oid = vc.relnamespace
                      where vn.nspname = 'public' and vc.relkind in ('v', 'm')
                      and has_table_privilege('anon', vc.oid, 'select')
                      and pg_get_viewdef(vc.oid) ~ ('\m' || p.proname || '\M'))
      -- used in a column default (defaults run as the visitor too)
      and not exists (select 1 from pg_attrdef d join pg_class c on c.oid = d.adrelid join pg_namespace cn on cn.oid = c.relnamespace
                      where cn.nspname = 'public' and pg_get_expr(d.adbin, d.adrelid) ~ ('\m' || p.proname || '\M'))
  loop
    auth_had := has_function_privilege('authenticated', f.oid, 'execute');
    svc_had := exists (select 1 from pg_roles where rolname = 'service_role') and has_function_privilege('service_role', f.oid, 'execute');
    execute format('revoke execute on function public.%I(%s) from public, anon', f.proname, f.args);
    if auth_had then execute format('grant execute on function public.%I(%s) to authenticated', f.proname, f.args); end if;
    if svc_had then execute format('grant execute on function public.%I(%s) to service_role', f.proname, f.args); end if;
  end loop;
end $$;

-- ---------- 3. Audit log (same definitions as finance_audit.sql) ----------
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_user uuid,                -- the signed-in account (null = the database itself, e.g. a scheduled job)
  actor_staff text,               -- their staff id, if staff
  action text not null check (char_length(action) between 3 and 60),
  entity text not null check (char_length(entity) between 1 and 40),
  entity_id text check (char_length(entity_id) <= 120),
  detail jsonb not null default '{}'::jsonb
);
create index if not exists audit_log_at_idx on public.audit_log (at desc);
create index if not exists audit_log_entity_idx on public.audit_log (entity, entity_id);

create or replace function public.audit(p_action text, p_entity text, p_entity_id text, p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_log (actor_user, actor_staff, action, entity, entity_id, detail)
  values (auth.uid(), public.my_staff_id(), p_action, p_entity, p_entity_id, coalesce(p_detail, '{}'::jsonb));
$$;

create or replace function public.guard_audit_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  raise exception 'The audit log can''t be changed or deleted.';
end $$;
drop trigger if exists audit_log_guard on public.audit_log;
create trigger audit_log_guard before update or delete on public.audit_log for each row execute function public.guard_audit_log();
drop trigger if exists audit_log_no_truncate on public.audit_log;
create trigger audit_log_no_truncate before truncate on public.audit_log for each statement execute function public.guard_audit_log();

alter table public.audit_log enable row level security;
drop policy if exists "staff read" on public.audit_log;
create policy "staff read" on public.audit_log for select using ((select public.is_staff()));
revoke insert, update, delete, truncate on public.audit_log from public, anon, authenticated;

-- One trigger for the core records. It keeps which fields changed, and the old and new value only for
-- plain status fields; contact details, notes and free text are never copied into the log.
create or replace function public.audit_core() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}'::jsonb end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}'::jsonb end;
  changed text[]; data_keys text[]; detail jsonb := '{}'::jsonb; k text;
  plain text[] := array['status', 'stage', 'verified', 'markup', 'cat', 'price', 'role', 'active', 'vendor_id', 'item_id'];
begin
  -- A visitor's view count (bump_views) is not an edit.
  if current_setting('locationaty.bump', true) = 'on' then return null; end if;
  select array_agg(key order by key) into changed
  from (select key from jsonb_object_keys(o || n) key
        where (o -> key) is distinct from (n -> key) and key not in ('updated_at')) s;
  if tg_op = 'UPDATE' and changed is null then return null; end if;
  if tg_op = 'UPDATE' then
    if 'data' = any (changed) and jsonb_typeof(o -> 'data') = 'object' and jsonb_typeof(n -> 'data') = 'object' then
      select array_agg(key order by key) into data_keys
      from (select key from jsonb_object_keys((o -> 'data') || (n -> 'data')) key
            where (o -> 'data' -> key) is distinct from (n -> 'data' -> key)) s;
    end if;
    detail := jsonb_build_object('fields', to_jsonb(changed));
    if data_keys is not null then detail := detail || jsonb_build_object('data_fields', to_jsonb(data_keys)); end if;
    foreach k in array plain loop
      if k = any (changed) then
        detail := detail || jsonb_build_object(k, jsonb_build_object('old', o -> k, 'new', n -> k));
      end if;
    end loop;
  else
    foreach k in array plain loop
      if (o || n) ? k then detail := detail || jsonb_build_object(k, (o || n) -> k); end if;
    end loop;
  end if;
  perform public.audit(tg_table_name || '.' || lower(tg_op), tg_table_name,
                       coalesce((o || n) ->> 'id', (o || n) ->> 'user_id', (o || n) ->> 'ref'), detail);
  return null;
end $$;
revoke execute on function public.audit(text, text, text, jsonb), public.guard_audit_log(), public.audit_core() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['vendors', 'items', 'requests', 'settings', 'admins', 'staff'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists %I on public.%I', t || '_audit_core', t);
      execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_core()', t || '_audit_core', t);
    end if;
  end loop;
end $$;
