-- One Click client invoices, VAT, deposits, payments, refunds and credit notes (brief §09).
-- Run once after agreements.sql (safe to run again).
--
-- An invoice is a legal document, so its lines are copied in when it is issued and never change
-- afterwards (not even if the project changes). Its net, VAT and total are worked out from its
-- lines and its VAT rate, never stored. Kinds:
--   · deposit — part of the quote, to secure the booking;
--   · final — the rest: services and approved extras, less deposits already invoiced;
--   · credit_note — money given back (a cancellation, a partial refund); its lines are negative.
-- Payments are recorded against an invoice; a refund is a negative payment (normally against a
-- credit note). Paid / partly paid / overdue are worked out from the payments, never stored.
-- Nothing is edited or deleted: a mistake is voided (invoice, with a reason) or reversed (payment).
-- Card and payment-link payments need a licensed provider (e.g. Moyasar, HyperPay, Tap) and legal
-- review of how funds are held; until then staff record each payment with its reference.
-- ZATCA e-invoicing (QR code, XML, clearance) is not built and needs an accredited provider.

create table if not exists public.finance_settings (
  id integer primary key default 1 check (id = 1),
  company_name text not null default 'One Click',
  vat_number text check (char_length(vat_number) <= 20),
  cr_number text check (char_length(cr_number) <= 20),
  address text check (char_length(address) <= 300),
  bank_details text check (char_length(bank_details) <= 500),     -- printed on invoices
  vat_rate numeric not null default 15 check (vat_rate between 0 and 100),
  deposit_pct numeric not null default 50 check (deposit_pct between 0 and 100),
  due_days integer not null default 7 check (due_days between 0 and 120)
);
insert into public.finance_settings (id) values (1) on conflict (id) do nothing;

create sequence if not exists public.invoice_no start 1001;
create table if not exists public.invoices (
  id text primary key default 'INV-' || nextval('public.invoice_no'),
  project_id text not null references public.projects (id) on delete restrict,
  kind text not null check (kind in ('deposit', 'final', 'credit_note')),
  credit_for text references public.invoices (id) on delete restrict,   -- the invoice a credit note reduces
  vat_rate numeric not null check (vat_rate between 0 and 100),
  issued_on date not null default (now() at time zone 'Asia/Riyadh')::date,
  due_on date not null,
  note text check (char_length(note) <= 500),
  voided_at timestamptz,
  void_reason text check (char_length(void_reason) <= 300),
  created_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'credit_note') = (credit_for is not null)),
  check ((voided_at is null) = (void_reason is null)),
  check (due_on >= issued_on)
);
create index if not exists invoices_project_idx on public.invoices (project_id);
create index if not exists invoices_due_idx on public.invoices (due_on) where voided_at is null;

create table if not exists public.invoice_lines (
  id text primary key default gen_random_uuid()::text,
  invoice_id text not null references public.invoices (id) on delete cascade,
  description text not null check (char_length(description) between 1 and 300),
  amount numeric not null check (amount > -100000000 and amount < 100000000),   -- net, before VAT
  line_id text references public.project_lines (id) on delete set null,          -- the service it is for, if any
  sort integer not null default 0
);
create index if not exists invoice_lines_invoice_idx on public.invoice_lines (invoice_id, sort);

create table if not exists public.payments (
  id text primary key default gen_random_uuid()::text,
  invoice_id text not null references public.invoices (id) on delete restrict,
  amount numeric not null check (amount <> 0 and amount > -100000000 and amount < 100000000),  -- negative = refund
  method text not null check (method in ('bank_transfer', 'card', 'payment_link', 'cash', 'other')),
  provider text check (char_length(provider) <= 60),
  reference text check (char_length(reference) <= 120),
  received_on date not null,
  note text check (char_length(note) <= 300),
  recorded_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists payments_invoice_idx on public.payments (invoice_id);

-- ---------- Worked-out amounts ----------
create or replace function public.invoice_total(p_invoice text) returns numeric
language sql stable security definer set search_path = public as $$
  select round(coalesce(sum(il.amount), 0) * (1 + i.vat_rate / 100), 2)
  from public.invoices i left join public.invoice_lines il on il.invoice_id = i.id
  where i.id = p_invoice group by i.vat_rate;
$$;
create or replace function public.invoice_paid(p_invoice text) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0) from public.payments where invoice_id = p_invoice;
$$;
-- The client has paid everything invoiced for the project (and something was invoiced).
create or replace function public.project_paid(p_project text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(sum(public.invoice_total(i.id)), 0) > 0
     and coalesce(sum(public.invoice_paid(i.id) - public.invoice_total(i.id)), 0) >= 0
  from public.invoices i where i.project_id = p_project and i.voided_at is null;
$$;
grant execute on function public.invoice_total(text), public.invoice_paid(text), public.project_paid(text) to authenticated;

-- ---------- Issue an invoice with its lines in one go (staff) ----------
-- p_lines: [{"description": "...", "amount": 1000, "line_id": "..."}]
create or replace function public.issue_invoice(p_project text, p_kind text, p_lines jsonb, p_due date default null,
  p_note text default null, p_credit_for text default null) returns text
language plpgsql security definer set search_path = public as $$
declare p public.projects; s public.finance_settings; new_id text; net numeric; i integer := 0; x jsonb;
begin
  if not public.is_staff() then raise exception 'Only One Click staff can issue invoices.'; end if;
  select * into p from public.projects where id = p_project;
  if p.id is null then raise exception 'Project not found.'; end if;
  if p_kind in ('deposit', 'final') and p.status not in ('confirmed', 'completed') then raise exception 'Invoice the client after they confirm the quote.'; end if;
  if p_kind = 'credit_note' and not exists (select 1 from public.invoices where id = p_credit_for and project_id = p_project and kind <> 'credit_note' and voided_at is null) then
    raise exception 'Pick the invoice this credit note is for.';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then raise exception 'Add at least one line.'; end if;
  select coalesce(sum((e ->> 'amount')::numeric), 0) into net from jsonb_array_elements(p_lines) e;
  if p_kind = 'credit_note' and net >= 0 then raise exception 'A credit note gives money back: its total must be below zero.'; end if;
  if p_kind <> 'credit_note' and net <= 0 then raise exception 'An invoice total must be above zero.'; end if;
  if p_kind = 'credit_note' and -net > (select coalesce(sum(amount), 0) from public.invoice_lines where invoice_id = p_credit_for)
       + (select coalesce(sum(il.amount), 0) from public.invoices c join public.invoice_lines il on il.invoice_id = c.id where c.credit_for = p_credit_for and c.voided_at is null) then
    raise exception 'That is more than is left on the invoice.';
  end if;
  select * into s from public.finance_settings where id = 1;
  insert into public.invoices (project_id, kind, credit_for, vat_rate, due_on, note, created_by)
  values (p_project, p_kind, case when p_kind = 'credit_note' then p_credit_for end, s.vat_rate,
          coalesce(p_due, (now() at time zone 'Asia/Riyadh')::date + case when p_kind = 'credit_note' then 0 else s.due_days end),
          left(nullif(trim(p_note), ''), 500), public.my_staff_id())
  returning id into new_id;
  for x in select * from jsonb_array_elements(p_lines) loop
    insert into public.invoice_lines (invoice_id, description, amount, line_id, sort)
    values (new_id, left(trim(x ->> 'description'), 300), round((x ->> 'amount')::numeric, 2), nullif(x ->> 'line_id', ''), i);
    i := i + 1;
  end loop;
  return new_id;
end $$;
grant execute on function public.issue_invoice(text, text, jsonb, date, text, text) to authenticated;

-- ---------- Rules ----------
create or replace function public.guard_invoice() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then raise exception 'Invoices can''t be deleted. Void it with a reason instead.'; end if;
  if tg_op = 'INSERT' then new.created_at := now(); new.voided_at := null; new.void_reason := null; return new; end if;
  if (to_jsonb(new) - 'voided_at' - 'void_reason') is distinct from (to_jsonb(old) - 'voided_at' - 'void_reason') then
    raise exception 'An issued invoice can''t be changed. Void it and issue a new one, or issue a credit note.';
  end if;
  if old.voided_at is not null then raise exception 'This invoice is already void.'; end if;
  if new.voided_at is not null then
    if public.invoice_paid(new.id) <> 0 then raise exception 'This invoice has payments. Issue a credit note instead.'; end if;
    if exists (select 1 from public.invoices where credit_for = new.id and voided_at is null) then raise exception 'Void its credit notes first.'; end if;
    new.voided_at := now();
  end if;
  return new;
end $$;
drop trigger if exists invoices_guard on public.invoices;
create trigger invoices_guard before insert or update or delete on public.invoices for each row execute function public.guard_invoice();

create or replace function public.guard_invoice_line() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Lines are written only inside issue_invoice() (a new invoice made in the same transaction).
  if tg_op <> 'INSERT' or exists (select 1 from public.invoices where id = new.invoice_id and created_at < now()) then
    raise exception 'Invoice lines can''t be changed after the invoice is issued.';
  end if;
  return new;
end $$;
drop trigger if exists invoice_lines_guard on public.invoice_lines;
create trigger invoice_lines_guard before insert or update or delete on public.invoice_lines for each row execute function public.guard_invoice_line();

create or replace function public.guard_payment() returns trigger
language plpgsql security definer set search_path = public as $$
declare i public.invoices; total numeric; paid numeric;
begin
  if tg_op <> 'INSERT' then raise exception 'Payments can''t be changed or deleted. Record a reversing entry instead.'; end if;
  select * into i from public.invoices where id = new.invoice_id;
  if i.voided_at is not null then raise exception 'This invoice is void.'; end if;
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
drop trigger if exists payments_guard on public.payments;
create trigger payments_guard before insert or update or delete on public.payments for each row execute function public.guard_payment();

create or replace function public.guard_finance_settings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'Only an admin can change finance settings.'; end if;
  return new;
end $$;
drop trigger if exists finance_settings_guard on public.finance_settings;
create trigger finance_settings_guard before update on public.finance_settings for each row execute function public.guard_finance_settings();

revoke execute on function public.guard_invoice(), public.guard_invoice_line(), public.guard_payment(), public.guard_finance_settings() from public, anon, authenticated;

-- ---------- Row level security: One Click staff only (clients get printed or PDF copies) ----------
alter table public.finance_settings enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
alter table public.payments enable row level security;
drop policy if exists "staff read" on public.finance_settings;
create policy "staff read" on public.finance_settings for select using ((select public.is_staff()));
drop policy if exists "admin write" on public.finance_settings;
create policy "admin write" on public.finance_settings for update using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "staff read" on public.invoices;
create policy "staff read" on public.invoices for select using ((select public.is_staff()));
drop policy if exists "staff void" on public.invoices;
create policy "staff void" on public.invoices for update using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "staff read" on public.invoice_lines;
create policy "staff read" on public.invoice_lines for select using ((select public.is_staff()));
drop policy if exists "staff read" on public.payments;
create policy "staff read" on public.payments for select using ((select public.is_staff()));
drop policy if exists "staff record" on public.payments;
create policy "staff record" on public.payments for insert with check ((select public.is_staff()));
