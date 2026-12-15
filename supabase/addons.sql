-- One Click add-ons and special setup requests (brief §04, §07).
-- Run once after notifications.sql (safe to run again).
--
-- An add-on is an extra on one job, for example a canopy fitted to a production truck.
-- Either the supplier proposes it with their price, or One Click asks for it and the supplier
-- answers with a price. One Click approves it and sets the client price before it goes on the
-- client's revised quote. Totals with add-ons are worked out, not stored.
--
--   awaiting_price (One Click asked) → proposed (supplier priced it) → approved / declined

create table if not exists public.addon_requests (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete cascade,
  origin text not null check (origin in ('supplier', 'one_click')),
  description text not null check (char_length(description) between 3 and 500),
  supplier_price numeric check (supplier_price >= 0 and supplier_price < 10000000),  -- the supplier's extra cost
  sell_price numeric check (sell_price >= 0 and sell_price < 10000000),              -- One Click's extra price to the client
  status text not null default 'awaiting_price' check (status in ('awaiting_price', 'proposed', 'approved', 'declined')),
  decided_by text references public.staff (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (status = 'awaiting_price' or supplier_price is not null or status = 'declined'),
  check (status <> 'approved' or sell_price is not null)
);
create index if not exists addon_requests_line_idx on public.addon_requests (line_id);

-- Only One Click approves. A supplier may say no to a request (that isn't a One Click decision).
create or replace function public.guard_addon() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    if not public.is_staff() then raise exception 'Only One Click approves add-ons.'; end if;
    new.decided_by := public.my_staff_id(); new.decided_at := now();
  elsif new.status = 'declined' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    if public.is_staff() then new.decided_by := public.my_staff_id(); end if;
    new.decided_at := now();
  end if;
  return new;
end $$;

drop trigger if exists addon_requests_guard on public.addon_requests;
create trigger addon_requests_guard before insert or update on public.addon_requests for each row execute function public.guard_addon();

-- Tell the supplier when One Click asks for something, and when their add-on is decided.
create or replace function public.notify_addon() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  select public.line_vendor(l) into v from public.project_lines l where l.id = new.line_id;
  if v is null then return new; end if;
  if tg_op = 'INSERT' and new.origin = 'one_click' then
    insert into public.notifications (vendor_id, line_id, kind, body)
    values (v, new.line_id, 'addon', left('One Click asks: ' || new.description || '. Can you do it, and for how much?', 500));
  elsif tg_op = 'UPDATE' and new.status in ('approved', 'declined') and old.status is distinct from new.status then
    insert into public.notifications (vendor_id, line_id, kind, body)
    values (v, new.line_id, 'addon', left('Extra ' || new.status || ': ' || new.description, 500));
  end if;
  return new;
end $$;
drop trigger if exists addon_requests_notify on public.addon_requests;
create trigger addon_requests_notify after insert or update on public.addon_requests for each row execute function public.notify_addon();

-- What a supplier sees: add-ons on their own jobs, without One Click's price.
drop view if exists public.supplier_addons;
create view public.supplier_addons as
select a.id, a.line_id, a.origin, a.description, a.supplier_price, a.status, a.decided_at, a.created_at
from public.addon_requests a
join public.project_lines l on l.id = a.line_id
where public.line_vendor(l) = public.my_vendor_id();
grant select on public.supplier_addons to authenticated;

-- A supplier proposes an extra on one of their jobs.
create or replace function public.propose_addon(p_line text, p_description text, p_price numeric) returns text
language plpgsql security definer set search_path = public as $$
declare l public.project_lines; new_id text;
begin
  select * into l from public.project_lines where id = p_line;
  if l.id is null or public.my_vendor_id() is null or public.line_vendor(l) is distinct from public.my_vendor_id() then raise exception 'Job not found.'; end if;
  if l.status not in ('offered', 'accepted') then raise exception 'Extras can only be added to an open job.'; end if;
  if p_price is null or p_price < 0 then raise exception 'Add your price for the extra.'; end if;
  insert into public.addon_requests (line_id, origin, description, supplier_price, status)
  values (p_line, 'supplier', trim(p_description), p_price, 'proposed') returning id into new_id;
  return new_id;
end $$;

-- A supplier answers One Click's request: a price, or no.
create or replace function public.answer_addon(p_id text, p_price numeric) returns void
language plpgsql security definer set search_path = public as $$
declare a public.addon_requests; l public.project_lines;
begin
  select * into a from public.addon_requests where id = p_id;
  select * into l from public.project_lines where id = a.line_id;
  if a.id is null or public.my_vendor_id() is null or public.line_vendor(l) is distinct from public.my_vendor_id() then raise exception 'Request not found.'; end if;
  if a.status <> 'awaiting_price' then raise exception 'This request has already been answered.'; end if;
  if p_price is null then
    update public.addon_requests set status = 'declined', decided_at = now() where id = p_id;
  elsif p_price < 0 then raise exception 'The price can''t be negative.';
  else
    update public.addon_requests set status = 'proposed', supplier_price = p_price where id = p_id;
  end if;
end $$;
grant execute on function public.propose_addon(text, text, numeric) to authenticated;
grant execute on function public.answer_addon(text, numeric) to authenticated;
revoke execute on function public.guard_addon() from public, anon, authenticated;
revoke execute on function public.notify_addon() from public, anon, authenticated;

-- ---------- Row level security: staff only (suppliers use supplier_addons and the two functions) ----------
alter table public.addon_requests enable row level security;
drop policy if exists "staff all" on public.addon_requests;
create policy "staff all" on public.addon_requests for all using (public.is_staff()) with check (public.is_staff());
