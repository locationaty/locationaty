-- One Click finance safeguards, audit log and the revenue/cost/margin report (QA section 06:
-- OC-601, OC-602, OC-603, OC-607). Run once after payouts.sql (safe to run again).
--
--   · Payments: one invoice is locked while a payment is checked, so two people (or a future
--     provider callback and a person) can't both record the last payment; the same reference
--     can't be recorded twice on one invoice; card and payment-link payments need the provider's
--     reference so they can be matched to the provider's statement.
--   · Payouts: the job is locked while a payout is checked; the same reference can't be used twice.
--   · audit_log: who did what in finance (invoices issued and voided, payments and refunds,
--     payouts, handovers accepted, finance settings changed with old and new values, report
--     exports). Written only by the database; nobody can edit or delete it. Staff can read it.
--   · finance_report(from, to): per project, invoiced net, VAT, collected, refunded, supplier
--     cost, paid to suppliers and margin, for projects whose first job falls in the dates.
--     Staff can view it; only admins can export it, and every export is logged.
-- There is one market (Riyadh, SAR) and no partner revenue split in this build, so the report has
-- no market or partner columns; add them when those are agreed.

-- ---------- Payments: duplicates, references and races ----------
-- The checks are in the triggers below (with a row lock), not unique indexes, so this file still
-- runs on a database that already holds an old duplicate.
create index if not exists payments_reference_idx on public.payments (invoice_id, lower(reference)) where reference is not null;
create index if not exists payouts_reference_idx on public.payouts (line_id, lower(reference)) where reference is not null;

create or replace function public.guard_payment() returns trigger
language plpgsql security definer set search_path = public as $$
declare i public.invoices; total numeric; paid numeric;
begin
  if tg_op <> 'INSERT' then raise exception 'Payments can''t be changed or deleted. Record a reversing entry instead.'; end if;
  -- Lock the invoice so payments on it are checked one at a time.
  select * into i from public.invoices where id = new.invoice_id for update;
  if i.id is null then raise exception 'Invoice not found.'; end if;
  if i.voided_at is not null then raise exception 'This invoice is void.'; end if;
  new.reference := nullif(trim(new.reference), '');
  if new.method in ('card', 'payment_link') and new.reference is null then
    raise exception 'Add the provider''s payment reference so this can be matched to their statement.';
  end if;
  if new.reference is not null and exists (select 1 from public.payments p where p.invoice_id = new.invoice_id and lower(p.reference) = lower(new.reference)) then
    raise exception 'Payment % is already recorded on this invoice.', new.reference;
  end if;
  total := public.invoice_total(i.id); paid := public.invoice_paid(i.id);
  -- A payment can't take the balance past the total; a refund can't give back more than was paid.
  if total >= 0 and (paid + new.amount > total + 0.005 or paid + new.amount < -0.005) then
    raise exception 'That is more than the balance of this invoice (paid % of %).', paid, total;
  end if;
  if total < 0 and (paid + new.amount < total - 0.005 or paid + new.amount > 0.005) then
    raise exception 'A credit note is settled by refunding up to its total (% so far of %).', paid, total;
  end if;
  new.created_at := now(); new.recorded_by := public.my_staff_id();
  return new;
end $$;

create or replace function public.guard_payout() returns trigger
language plpgsql security definer set search_path = public as $$
declare why text;
begin
  if tg_op <> 'INSERT' then raise exception 'Payouts can''t be changed or deleted.'; end if;
  -- Lock the job so payouts on it are checked one at a time.
  perform 1 from public.project_lines where id = new.line_id for update;
  new.reference := nullif(trim(new.reference), '');
  if new.reference is not null and exists (select 1 from public.payouts p where p.line_id = new.line_id and lower(p.reference) = lower(new.reference)) then
    raise exception 'Payout % is already recorded for this job.', new.reference;
  end if;
  why := public.payout_block(new.line_id);
  if why is not null then
    if why = 'Already paid in full.' or why = 'Job not found.' then raise exception '%', why; end if;
    if not public.is_admin() or char_length(coalesce(trim(new.override_reason), '')) < 5 then
      raise exception '% (An admin can pay anyway with a written reason.)', why;
    end if;
  else
    new.override_reason := null;
  end if;
  if public.supplier_paid(new.line_id) + new.amount > public.supplier_due(new.line_id) + 0.005 then
    raise exception 'That is more than the supplier is owed for this job.';
  end if;
  new.created_at := now(); new.recorded_by := public.my_staff_id();
  return new;
end $$;

-- ---------- Audit log ----------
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

create or replace function public.audit_finance() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'invoices' then
    if tg_op = 'INSERT' then
      perform public.audit('invoice.issue', 'invoice', new.id, jsonb_build_object('project_id', new.project_id, 'kind', new.kind, 'credit_for', new.credit_for, 'vat_rate', new.vat_rate));
    elsif new.voided_at is not null and old.voided_at is null then
      perform public.audit('invoice.void', 'invoice', new.id, jsonb_build_object('reason', new.void_reason));
    end if;
  elsif tg_table_name = 'payments' then
    perform public.audit('payment.record', 'payment', new.id, jsonb_build_object('invoice_id', new.invoice_id, 'amount', new.amount, 'method', new.method, 'reference', new.reference, 'received_on', new.received_on));
  elsif tg_table_name = 'payouts' then
    perform public.audit('payout.record', 'payout', new.id, jsonb_build_object('line_id', new.line_id, 'amount', new.amount, 'method', new.method, 'reference', new.reference, 'override_reason', new.override_reason));
  elsif tg_table_name = 'finance_settings' then
    if to_jsonb(new) is distinct from to_jsonb(old) then
      perform public.audit('settings.change', 'finance_settings', '1', jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new)));
    end if;
  elsif tg_table_name = 'project_lines' then
    if new.handover_accepted_at is distinct from old.handover_accepted_at then
      perform public.audit(case when new.handover_accepted_at is null then 'handover.reopen' else 'handover.accept' end, 'project_line', new.id, '{}'::jsonb);
    end if;
    if new.payout_hold is distinct from old.payout_hold then
      perform public.audit('payout_hold.change', 'project_line', new.id, jsonb_build_object('old', old.payout_hold, 'new', new.payout_hold));
    end if;
  end if;
  return null;
end $$;
drop trigger if exists invoices_audit on public.invoices;
create trigger invoices_audit after insert or update on public.invoices for each row execute function public.audit_finance();
drop trigger if exists payments_audit on public.payments;
create trigger payments_audit after insert on public.payments for each row execute function public.audit_finance();
drop trigger if exists payouts_audit on public.payouts;
create trigger payouts_audit after insert on public.payouts for each row execute function public.audit_finance();
drop trigger if exists finance_settings_audit on public.finance_settings;
create trigger finance_settings_audit after update on public.finance_settings for each row execute function public.audit_finance();
drop trigger if exists project_lines_audit on public.project_lines;
create trigger project_lines_audit after update of handover_accepted_at, payout_hold on public.project_lines for each row execute function public.audit_finance();

-- ---------- Revenue, cost and margin report ----------
-- Projects whose first job (Riyadh day) falls between p_from and p_to. All amounts in SAR.
-- invoiced_net: non-void invoices less credit notes, before VAT. collected/refunded: payments in
-- and out. supplier_cost: what suppliers are owed for accepted and completed jobs (agreed cost +
-- approved extras). margin = invoiced_net − supplier_cost.
-- p_export = true is for downloading: admins only, and logged.
create or replace function public.finance_report(p_from date, p_to date, p_export boolean default false)
returns table (project_id text, title text, client text, first_day date, invoiced_net numeric, vat numeric,
               invoiced_total numeric, collected numeric, refunded numeric, supplier_cost numeric,
               paid_to_suppliers numeric, margin numeric, margin_pct numeric)
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Only One Click staff can see finance reports.'; end if;
  if p_from is null or p_to is null or p_to < p_from then raise exception 'Pick a start date and an end date after it.'; end if;
  if p_to - p_from > 3700 then raise exception 'Pick at most ten years.'; end if;
  if p_export and not public.is_admin() then raise exception 'Only an admin can export finance reports.'; end if;
  return query
  with firsts as (
    select l.project_id, min(l.starts_at) as first_at from public.project_lines l where l.status <> 'cancelled' group by l.project_id
  ), prj as (
    select p.id, p.title, coalesce(p.client_company, p.client_name) as client, public.riyadh_day(f.first_at) as first_day
    from public.projects p join firsts f on f.project_id = p.id
    where p.status <> 'cancelled' and public.riyadh_day(f.first_at) between p_from and p_to
  ), inv as (
    select i.project_id, coalesce(sum(il.amount), 0) as net,
           coalesce(sum(round(il.amount * (1 + i.vat_rate / 100), 2)), 0) as gross
    from public.invoices i join prj on prj.id = i.project_id join public.invoice_lines il on il.invoice_id = i.id
    where i.voided_at is null group by i.project_id
  ), pay as (
    select i.project_id, coalesce(sum(pm.amount) filter (where pm.amount > 0), 0) as inn,
           coalesce(-sum(pm.amount) filter (where pm.amount < 0), 0) as outt
    from public.payments pm join public.invoices i on i.id = pm.invoice_id join prj on prj.id = i.project_id group by i.project_id
  ), cost as (   -- same as supplier_due() and supplier_paid(), worked out for all jobs at once
    select l.project_id,
           sum(coalesce(l.supplier_cost, 0) + coalesce(ad.extra, 0)) as due, sum(coalesce(po.paid, 0)) as paid
    from public.project_lines l join prj on prj.id = l.project_id
    left join (select line_id, sum(supplier_price) as extra from public.addon_requests where status = 'approved' group by line_id) ad on ad.line_id = l.id
    left join (select line_id, sum(amount) as paid from public.payouts group by line_id) po on po.line_id = l.id
    where l.status in ('accepted', 'completed') group by l.project_id
  )
  select prj.id, prj.title, prj.client, prj.first_day,
         round(coalesce(inv.net, 0), 2), round(coalesce(inv.gross, 0) - coalesce(inv.net, 0), 2), round(coalesce(inv.gross, 0), 2),
         round(coalesce(pay.inn, 0), 2), round(coalesce(pay.outt, 0), 2),
         round(coalesce(cost.due, 0), 2), round(coalesce(cost.paid, 0), 2),
         round(coalesce(inv.net, 0) - coalesce(cost.due, 0), 2),
         case when coalesce(inv.net, 0) > 0 then round(100 * (inv.net - coalesce(cost.due, 0)) / inv.net, 1) end
  from prj left join inv on inv.project_id = prj.id left join pay on pay.project_id = prj.id left join cost on cost.project_id = prj.id
  order by prj.first_day, prj.id;
  if p_export then
    perform public.audit('report.export', 'finance_report', null, jsonb_build_object('from', p_from, 'to', p_to));
  end if;
end $$;
grant execute on function public.finance_report(date, date, boolean) to authenticated;

revoke execute on function public.audit(text, text, text, jsonb), public.guard_audit_log(), public.audit_finance() from public, anon, authenticated;

-- ---------- Row level security: staff read; nobody writes directly ----------
alter table public.audit_log enable row level security;
drop policy if exists "staff read" on public.audit_log;
create policy "staff read" on public.audit_log for select using ((select public.is_staff()));
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;
