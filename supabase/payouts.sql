-- One Click supplier settlement: payouts, holds, supplier invoices and statements (brief §09).
-- Run once after invoices.sql (safe to run again).
--
-- What a supplier is owed for a job = the agreed supplier cost + approved extras (worked out, never
-- stored). Default rule: pay promptly once the client has paid and the supplier has completed the
-- job — no monthly batch. Exception: where the handover matters (a One Click location, set
-- construction, cleaning/restoration, or any job Ops marks "hold until handover accepted") the
-- payout waits until Ops accepts the handover and every documented damage or dispute on that job
-- is resolved. public.payout_block() says why a job can't be paid yet; an admin can still pay
-- with a written reason, which is kept. Payouts are never edited or deleted.
-- Money is sent outside this system (bank transfer or a licensed payout provider); a payout row
-- records that it was sent, with the reference.

alter table public.project_lines add column if not exists payout_hold boolean;            -- empty = the default rule above
alter table public.project_lines add column if not exists handover_accepted_at timestamptz;
alter table public.project_lines add column if not exists handover_accepted_by text references public.staff (id) on delete set null;

create table if not exists public.supplier_invoices (
  id text primary key default gen_random_uuid()::text,
  line_id text not null unique references public.project_lines (id) on delete cascade,
  invoice_no text not null check (char_length(invoice_no) between 1 and 60),
  amount numeric not null check (amount > 0 and amount < 100000000),          -- total on their invoice, incl. VAT
  vat_amount numeric check (vat_amount >= 0 and vat_amount < 100000000),
  file_path text check (char_length(file_path) <= 300),                         -- PDF or photo in the field-evidence bucket
  submitted_at timestamptz not null default now()
);

-- Supplier invoices may be PDFs: allow them in the private field-evidence bucket (see checkins.sql).
update storage.buckets set allowed_mime_types = array_append(allowed_mime_types, 'application/pdf')
where id = 'field-evidence' and not ('application/pdf' = any (allowed_mime_types));

create table if not exists public.payouts (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete restrict,
  amount numeric not null check (amount > 0 and amount < 100000000),
  method text not null check (method in ('bank_transfer', 'payout_provider', 'cash', 'other')),
  reference text check (char_length(reference) <= 120),
  paid_on date not null,
  override_reason text check (char_length(override_reason) <= 300),   -- an admin paid before the rules allowed it
  recorded_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists payouts_line_idx on public.payouts (line_id);

-- ---------- Worked-out amounts and rules ----------
create or replace function public.supplier_due(p_line text) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(l.supplier_cost, 0)
       + coalesce((select sum(supplier_price) from public.addon_requests where line_id = l.id and status = 'approved'), 0)
  from public.project_lines l where l.id = p_line;
$$;
create or replace function public.supplier_paid(p_line text) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0) from public.payouts where line_id = p_line;
$$;
create or replace function public.holds_for_handover(l public.project_lines) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(l.payout_hold, l.location_id is not null
    or coalesce((select data ->> 'subtype' in ('Set construction', 'Cleaning & waste') from public.items where id = l.item_id), false));
$$;
-- Why a job can't be paid yet, or null when it can.
create or replace function public.payout_block(p_line text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when l.id is null then 'Job not found.'
    when l.status <> 'completed' then 'The job isn''t marked done yet.'
    when not public.project_paid(l.project_id) then 'The client hasn''t paid everything invoiced yet.'
    when public.holds_for_handover(l) and l.handover_accepted_at is null then 'Held until Ops accepts the handover.'
    when exists (select 1 from public.damage_reports d where d.line_id = l.id and d.status in ('open', 'disputed')) then 'Held: a damage report or dispute on this job is still open.'
    when public.supplier_paid(l.id) >= public.supplier_due(l.id) then 'Already paid in full.'
    else null end
  from (select 1) one left join public.project_lines l on l.id = p_line;
$$;
grant execute on function public.supplier_due(text), public.supplier_paid(text), public.payout_block(text), public.holds_for_handover(public.project_lines) to authenticated;

create or replace function public.guard_payout() returns trigger
language plpgsql security definer set search_path = public as $$
declare why text;
begin
  if tg_op <> 'INSERT' then raise exception 'Payouts can''t be changed or deleted.'; end if;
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
drop trigger if exists payouts_guard on public.payouts;
create trigger payouts_guard before insert or update or delete on public.payouts for each row execute function public.guard_payout();

-- Accepting the handover is recorded with who and when.
create or replace function public.guard_handover() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.handover_accepted_at is distinct from old.handover_accepted_at then
    if new.handover_accepted_at is not null then
      if new.status <> 'completed' then raise exception 'Mark the job done before accepting the handover.'; end if;
      new.handover_accepted_at := now(); new.handover_accepted_by := public.my_staff_id();
    else new.handover_accepted_by := null;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_handover on public.project_lines;
create trigger project_lines_handover before update on public.project_lines for each row execute function public.guard_handover();

-- The supplier hears when they're paid.
create or replace function public.notify_payout() returns trigger
language plpgsql security definer set search_path = public as $$
declare l public.project_lines; v text;
begin
  select * into l from public.project_lines where id = new.line_id;
  v := public.line_vendor(l);
  if v is not null then
    insert into public.notifications (vendor_id, line_id, kind, body)
    values (v, l.id, 'payout', left('Payment sent: SAR ' || to_char(new.amount, 'FM999,999,990.00') || coalesce(' (ref ' || new.reference || ')', '') || '. See Earnings for your statement.', 500));
  end if;
  return new;
end $$;
drop trigger if exists payouts_notify on public.payouts;
create trigger payouts_notify after insert on public.payouts for each row execute function public.notify_payout();

create or replace function public.guard_supplier_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.submitted_at := now();
  if new.file_path is not null and split_part(new.file_path, '/', 1) <> new.line_id then raise exception 'That file belongs to another job.'; end if;
  return new;
end $$;
drop trigger if exists supplier_invoices_guard on public.supplier_invoices;
create trigger supplier_invoices_guard before insert or update on public.supplier_invoices for each row execute function public.guard_supplier_invoice();

-- ---------- What a supplier sees about their earnings (no client prices) ----------
drop view if exists public.supplier_earnings;
create view public.supplier_earnings with (security_invoker = false) as
select l.id as line_id, public.supplier_due(l.id) as due, public.supplier_paid(l.id) as paid,
       public.holds_for_handover(l) as holds, l.handover_accepted_at,
       public.project_paid(l.project_id) as client_paid,
       exists (select 1 from public.damage_reports d where d.line_id = l.id and d.status in ('open', 'disputed')) as open_dispute
from public.project_lines l
where l.status in ('accepted', 'completed') and public.line_vendor(l) = public.my_vendor_id();
grant select on public.supplier_earnings to authenticated;

revoke execute on function public.guard_payout(), public.guard_handover(), public.notify_payout(), public.guard_supplier_invoice() from public, anon, authenticated;

-- ---------- Row level security ----------
alter table public.supplier_invoices enable row level security;
alter table public.payouts enable row level security;
drop policy if exists "staff all" on public.supplier_invoices;
create policy "staff all" on public.supplier_invoices for all using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "supplier own" on public.supplier_invoices;
create policy "supplier own" on public.supplier_invoices for select using (public.is_my_job(line_id));
drop policy if exists "supplier send" on public.supplier_invoices;
create policy "supplier send" on public.supplier_invoices for insert with check (public.is_my_job(line_id));
drop policy if exists "staff read" on public.payouts;
create policy "staff read" on public.payouts for select using ((select public.is_staff()));
drop policy if exists "staff record" on public.payouts;
create policy "staff record" on public.payouts for insert with check ((select public.is_staff()));
drop policy if exists "supplier read own" on public.payouts;
create policy "supplier read own" on public.payouts for select using (public.is_my_job(line_id));
