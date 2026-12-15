-- One Click service requests, quote versions and booking changes (QA checklist section 03).
-- Run once after reliability.sql (safe to run again). If you ever run schema.sql again, run this
-- file straight after it: schema.sql puts back the old "anyone can request" policy.
--
-- 1. Service requests (OC-302): visitors send a request only through public.submit_request().
--    The database checks the required fields, makes the reference number itself and returns it,
--    and the same idempotency key never creates a second request. Suppliers can only answer.
-- 2. Quote versions (OC-303): every quote sent to a client is saved as a numbered version with
--    its lines, total and expiry. The client's approval is recorded against one version (who,
--    how, when, recorded by whom). A project is confirmed only by approving the latest version,
--    before it expires, while it still matches the services and prices.
-- 3. Booking changes (OC-304, OC-307): moving an offered or accepted job to new dates sends it
--    back to the supplier to accept again, cancelling one records when and why, and the supplier
--    is told either way. Cancelled and moved jobs stop showing as booked on the calendars.

-- ---------- 1. Service requests ----------
create sequence if not exists public.request_no start 10001;
alter table public.requests add column if not exists idem_key text;
create unique index if not exists requests_idem_key on public.requests (idem_key) where idem_key is not null;

-- Required fields and the reference number. Admins (demo data loads) are left alone.
create or replace function public.validate_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare d jsonb := coalesce(new.data, '{}'::jsonb); it public.items; f date; t date; q integer;
begin
  if public.is_admin() and new.ref is distinct from 'pending' then return new; end if;   -- demo data loads keep their refs
  select * into it from public.items where id = new.item_id;
  if char_length(trim(coalesce(d ->> 'name', ''))) not between 1 and 120 then raise exception 'Add your name.'; end if;
  if char_length(trim(coalesce(d ->> 'contact', ''))) not between 5 and 160 then raise exception 'Add a phone number or email so we can confirm.'; end if;
  if char_length(coalesce(d ->> 'company', '')) > 120 then raise exception 'The company name is too long.'; end if;
  if char_length(coalesce(d ->> 'notes', '')) > 2000 then raise exception 'The notes are too long.'; end if;
  begin
    f := (d ->> 'from')::date; t := coalesce(nullif(d ->> 'to', '')::date, f); q := coalesce(nullif(d ->> 'qty', '')::integer, 1);
  exception when others then raise exception 'Check the dates and quantity.';
  end;
  if f is null then raise exception 'Pick a date.'; end if;
  if f < public.riyadh_day(now()) then raise exception 'The start date has passed.'; end if;
  if t < f then raise exception 'The end date is before the start date.'; end if;
  if t - f > 366 then raise exception 'A request can cover a year at most.'; end if;
  if q < 1 or q > 1000 then raise exception 'Check the quantity.'; end if;
  if coalesce(it.data ->> 'unit', '') <> 'person' and q > coalesce(nullif(it.data ->> 'qty', '')::integer, 1) then
    raise exception 'Only % available.', coalesce(nullif(it.data ->> 'qty', '')::integer, 1);
  end if;
  new.data := jsonb_strip_nulls(jsonb_build_object(
    'from', f::text, 'to', t::text, 'qty', q, 'name', trim(d ->> 'name'), 'contact', trim(d ->> 'contact'),
    'company', coalesce(nullif(trim(d ->> 'company'), ''), 'Independent'), 'notes', coalesce(trim(d ->> 'notes'), '')));
  new.ref := 'MKT-' || to_char(now() at time zone 'Asia/Riyadh', 'YYMM') || '-' || nextval('public.request_no');
  return new;
end $$;
drop trigger if exists requests_validate on public.requests;
create trigger requests_validate before insert on public.requests for each row execute function public.validate_request();

-- Suppliers answer a request (New → Accepted or Declined); they can't change what the client asked.
create or replace function public.guard_request_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  new.ref := old.ref; new.item_id := old.item_id; new.vendor_id := old.vendor_id; new.data := old.data;
  new.created_at := old.created_at; new.idem_key := old.idem_key;
  if new.status is distinct from old.status and not (old.status = 'New' and new.status in ('Accepted', 'Declined')) then
    raise exception 'This request has already been answered.';
  end if;
  return new;
end $$;
drop trigger if exists requests_guard_update on public.requests;
create trigger requests_guard_update before update on public.requests for each row execute function public.guard_request_update();

-- The only way for visitors to send a request. Same key again = the same request, not a new one.
create or replace function public.submit_request(p_item text, p_data jsonb, p_key text default null) returns text
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  if p_key is not null and (char_length(p_key) not between 8 and 80) then raise exception 'Bad request key.'; end if;
  if p_key is not null then
    select ref into r from public.requests where idem_key = p_key;
    if r is not null then return r; end if;
  end if;
  begin
    insert into public.requests (ref, item_id, data, idem_key) values ('pending', p_item, p_data, p_key) returning ref into r;
  exception when unique_violation then
    select ref into r from public.requests where idem_key = p_key;
    if r is null then raise; end if;
  end;
  return r;
end $$;
grant execute on function public.submit_request(text, jsonb, text) to anon, authenticated;

drop policy if exists "anyone can request" on public.requests;
drop policy if exists "admin insert requests" on public.requests;
create policy "admin insert requests" on public.requests for insert with check (public.is_admin());

-- ---------- 2. Quote versions and the client's approval ----------
create table if not exists public.project_quotes (
  id text primary key default gen_random_uuid()::text,
  project_id text not null references public.projects (id) on delete cascade,
  version integer not null check (version >= 1),
  currency text not null default 'SAR',
  total numeric not null check (total >= 0),
  lines jsonb not null,                       -- what the client was quoted: services and extras, with prices
  valid_until timestamptz not null,
  status text not null default 'sent' check (status in ('sent', 'approved', 'superseded', 'expired')),
  sent_by text references public.staff (id) on delete set null,
  sent_at timestamptz not null default now(),
  approved_by_name text check (char_length(approved_by_name) between 1 and 120),   -- the client's person who approved
  approval_method text check (approval_method in ('email', 'whatsapp', 'signed_pdf', 'in_person', 'phone')),
  approval_note text check (char_length(approval_note) <= 500),
  approved_at timestamptz,
  recorded_by text references public.staff (id) on delete set null,                -- the staff member who recorded it
  unique (project_id, version),
  check (status <> 'approved' or (approved_by_name is not null and approval_method is not null and approved_at is not null))
);

-- What the client would be quoted right now, worked out from the live lines and approved extras.
create or replace function public.quote_snapshot(p_project text) returns jsonb
language sql stable security definer set search_path = public as $$
  with ls as (
    select l.id, l.created_at, l.qty, l.starts_at, l.ends_at, l.sell_price,
           coalesce((select data ->> 'title' from public.items where id = l.item_id),
                    (select name from public.locations where id = l.location_id), l.description, 'Service') as name
    from public.project_lines l
    where l.project_id = p_project and l.status not in ('cancelled', 'declined')
  ), xs as (
    select a.id, a.description, a.sell_price, a.line_id
    from public.addon_requests a join ls on ls.id = a.line_id
    where a.status = 'approved'
  )
  select jsonb_build_object(
    'lines', coalesce((select jsonb_agg(jsonb_build_object('line_id', id, 'name', name, 'qty', qty, 'starts_at', starts_at, 'ends_at', ends_at, 'sell_price', sell_price) order by created_at, id) from ls), '[]'::jsonb),
    'extras', coalesce((select jsonb_agg(jsonb_build_object('addon_id', id, 'line_id', line_id, 'name', description, 'sell_price', sell_price) order by id) from xs), '[]'::jsonb),
    'unpriced', (select count(*) from ls where sell_price is null),
    'total', coalesce((select sum(sell_price) from ls), 0) + coalesce((select sum(sell_price) from xs), 0));
$$;

create or replace function public.expire_quotes() returns integer
language sql security definer set search_path = public as $$
  with x as (update public.project_quotes set status = 'expired' where status = 'sent' and valid_until <= now() returning 1)
  select count(*)::integer from x;
$$;

-- Send (or re-send) the quote. Pressing it twice with nothing changed returns the same version.
create or replace function public.send_quote(p_project text, p_valid_days integer default 14) returns text
language plpgsql security definer set search_path = public as $$
declare p public.projects; s jsonb; last public.project_quotes; new_id text;
begin
  if not public.is_staff() then raise exception 'Only One Click staff send quotes.'; end if;
  select * into p from public.projects where id = p_project for update;
  if p.id is null then raise exception 'Project not found.'; end if;
  if p.status not in ('draft', 'quoted', 'confirmed') then raise exception 'A % project can''t be quoted.', p.status; end if;
  if p_valid_days is null or p_valid_days not between 1 and 90 then raise exception 'A quote is valid for 1 to 90 days.'; end if;
  perform public.expire_quotes();
  s := public.quote_snapshot(p_project);
  if jsonb_array_length(s -> 'lines') = 0 then raise exception 'Add at least one service first.'; end if;
  if (s ->> 'unpriced')::int > 0 then raise exception 'Give every service a client price before sending the quote.'; end if;
  select * into last from public.project_quotes where project_id = p_project order by version desc limit 1;
  if last.id is not null and last.status = 'sent' and last.lines = (s - 'unpriced' - 'total') and last.total = (s ->> 'total')::numeric then
    if p.status = 'draft' then update public.projects set status = 'quoted' where id = p_project; end if;
    return last.id;
  end if;
  update public.project_quotes set status = 'superseded' where project_id = p_project and status = 'sent';
  insert into public.project_quotes (project_id, version, total, lines, valid_until, sent_by)
  values (p_project, coalesce(last.version, 0) + 1, (s ->> 'total')::numeric, s - 'unpriced' - 'total', now() + make_interval(days => p_valid_days), public.my_staff_id())
  returning id into new_id;
  if p.status = 'draft' then update public.projects set status = 'quoted' where id = p_project; end if;
  return new_id;
end $$;

-- Record the client's approval of one version. Recording it twice changes nothing.
create or replace function public.record_quote_approval(p_quote text, p_approver text, p_method text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare q public.project_quotes; s jsonb; latest integer;
begin
  if not public.is_staff() then raise exception 'Only One Click staff record approvals.'; end if;
  select * into q from public.project_quotes where id = p_quote for update;
  if q.id is null then raise exception 'Quote not found.'; end if;
  if q.status = 'approved' then return; end if;
  select max(version) into latest from public.project_quotes where project_id = q.project_id;
  if q.version <> latest or q.status = 'superseded' then raise exception 'Version % has been replaced. Record the approval on the latest version.', q.version; end if;
  if q.valid_until <= now() or q.status = 'expired' then   -- public.expire_quotes() marks it; an error here would undo the mark
    raise exception 'Version % expired on %. Send a new version.', q.version, to_char(q.valid_until at time zone 'Asia/Riyadh', 'DD Mon YYYY');
  end if;
  s := public.quote_snapshot(q.project_id);
  if q.lines <> (s - 'unpriced' - 'total') or q.total <> (s ->> 'total')::numeric then
    raise exception 'The services or prices changed after version % was sent. Send a new version first.', q.version;
  end if;
  if char_length(trim(coalesce(p_approver, ''))) not between 1 and 120 then raise exception 'Say who approved the quote.'; end if;
  if p_method is null or p_method not in ('email', 'whatsapp', 'signed_pdf', 'in_person', 'phone') then raise exception 'Say how the client approved it.'; end if;
  update public.project_quotes
  set status = 'approved', approved_by_name = trim(p_approver), approval_method = p_method,
      approval_note = left(nullif(trim(p_note), ''), 500), approved_at = now(), recorded_by = public.my_staff_id()
  where id = q.id;
  update public.projects set status = 'confirmed' where id = q.project_id and status = 'quoted';
end $$;

-- "Quote sent" and "confirmed" come from a quote version, never from a status change alone.
create or replace function public.guard_project_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare last public.project_quotes;
begin
  if new.status is not distinct from old.status then return new; end if;
  select * into last from public.project_quotes where project_id = new.id order by version desc limit 1;
  if new.status = 'quoted' and not coalesce(last.status = 'sent' and last.valid_until > now(), false) then
    raise exception 'Send the quote first: it is saved as a version the client can approve.';
  end if;
  if new.status = 'confirmed' and coalesce(last.status, '') <> 'approved' then
    raise exception 'Record the client''s approval of the latest quote first.';
  end if;
  return new;
end $$;
drop trigger if exists projects_status_guard on public.projects;
create trigger projects_status_guard before update on public.projects for each row execute function public.guard_project_status();

grant execute on function public.send_quote(text, integer) to authenticated;
grant execute on function public.record_quote_approval(text, text, text, text) to authenticated;
grant execute on function public.quote_snapshot(text) to authenticated;
revoke execute on function public.quote_snapshot(text) from public, anon;
revoke execute on function public.expire_quotes() from public, anon;
grant execute on function public.expire_quotes() to authenticated;

alter table public.project_quotes enable row level security;
drop policy if exists "staff read" on public.project_quotes;
create policy "staff read" on public.project_quotes for select using (public.is_staff());
-- No insert/update/delete policy: versions and approvals are written only by the two functions above.

-- ---------- 3. Moving and cancelling booked jobs ----------
alter table public.project_lines add column if not exists cancelled_at timestamptz;
alter table public.project_lines add column if not exists cancel_reason text check (char_length(cancel_reason) <= 300);

-- Runs after project_lines_guard (triggers run in name order), so the new dates are already checked.
create or replace function public.rebook_project_line() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.status in ('offered', 'accepted') and new.status = old.status
     and (new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at) then
    new.status := 'offered'; new.offered_at := now(); new.responded_at := null; new.decline_reason := null;
  end if;
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    new.cancelled_at := now(); new.cancel_reason := left(nullif(trim(new.cancel_reason), ''), 300);
  elsif new.status <> 'cancelled' then
    new.cancelled_at := null; new.cancel_reason := null;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_rebook on public.project_lines;
create trigger project_lines_rebook before update on public.project_lines for each row execute function public.rebook_project_line();

-- Add 'job_change' to the allowed kinds and keep every kind another file already allows
-- (field.sql adds its own), whichever order the files were run in.
do $$
declare d text; k text[];
begin
  select pg_get_constraintdef(oid) into d from pg_constraint
   where conname = 'notifications_kind_check' and conrelid = 'public.notifications'::regclass;
  select coalesce(array_agg(distinct x order by x), '{}') into k
    from (select (regexp_matches(coalesce(d, ''), '''([a-z_]+)''', 'g'))[1] as x
          union select unnest(array['job_offer', 'reminder', 'availability_check', 'addon', 'message', 'job_change'])) v;
  execute 'alter table public.notifications drop constraint if exists notifications_kind_check';
  execute format('alter table public.notifications add constraint notifications_kind_check check (kind = any (%L::text[]))', k);
end $$;

create or replace function public.notify_job_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text; what text; at text;
begin
  if old.status not in ('offered', 'accepted') then return new; end if;
  v := public.line_vendor(new);
  if v is null then return new; end if;
  what := coalesce((select data ->> 'title' from public.items where id = new.item_id), new.description, 'your job');
  at := to_char(new.starts_at at time zone 'Asia/Riyadh', 'Dy DD Mon, HH24:MI');
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    insert into public.notifications (vendor_id, line_id, kind, body)
    values (v, new.id, 'job_change', left('Cancelled: ' || what || ' on ' || at || coalesce('. Reason: ' || new.cancel_reason, '') || '.', 500));
  elsif new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at then
    insert into public.notifications (vendor_id, line_id, kind, body)
    values (v, new.id, 'job_change', left('New dates: ' || what || ' now starts ' || at || '. Please accept or decline again.', 500));
  end if;
  return new;
end $$;
drop trigger if exists project_lines_change_notify on public.project_lines;
create trigger project_lines_change_notify after update on public.project_lines for each row execute function public.notify_job_change();

revoke execute on function public.validate_request() from public, anon, authenticated;
revoke execute on function public.guard_request_update() from public, anon, authenticated;
revoke execute on function public.guard_project_status() from public, anon, authenticated;
revoke execute on function public.rebook_project_line() from public, anon, authenticated;
revoke execute on function public.notify_job_change() from public, anon, authenticated;
