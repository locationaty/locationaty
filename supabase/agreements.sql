-- One Click electronic agreements and acceptance log (brief §09).
-- Run once after inspections.sql (safe to run again).
--
-- Two agreements, each with numbered versions:
--   · supplier_terms — every supplier accepts the current version in Supplier studio before they
--     can accept a job;
--   · client_booking — staff record how the client accepted it (in writing, by email, signed copy)
--     before a project is confirmed.
-- Both cover confidentiality, booking and cancellation, media and property permissions, damage
-- liability and non-circumvention (a client introduced by One Click is served through One Click on
-- that project and for one year after it). The text below is a DRAFT: Saudi counsel must finalise
-- the wording. It is saved unpublished; an admin publishes it from Ops → Agreements. Until a
-- version is published nothing is blocked. A published version can't be edited: publish a new one.
-- Every acceptance is kept with who, when, how and the browser used. Nothing is edited or deleted.

create table if not exists public.agreements (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('supplier_terms', 'client_booking')),
  version integer not null check (version between 1 and 999),
  title text not null check (char_length(title) between 3 and 140),
  body text not null check (char_length(body) between 20 and 30000),
  published_at timestamptz,
  created_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (kind, version)
);

create table if not exists public.agreement_acceptances (
  id text primary key default gen_random_uuid()::text,
  agreement_id text not null references public.agreements (id) on delete restrict,
  vendor_id text references public.vendors (id) on delete cascade,     -- a supplier accepted
  project_id text references public.projects (id) on delete cascade,   -- a client accepted, for this project
  accepted_name text not null check (char_length(accepted_name) between 2 and 120),
  method text not null check (method in ('in_app', 'email', 'signed_document')),
  evidence text check (char_length(evidence) <= 300),                  -- e.g. the email's date and subject
  user_agent text check (char_length(user_agent) <= 300),
  recorded_by text references public.staff (id) on delete set null,
  accepted_at timestamptz not null default now(),
  check (num_nonnulls(vendor_id, project_id) = 1)
);
create index if not exists agreement_acceptances_vendor_idx on public.agreement_acceptances (vendor_id, agreement_id);
create index if not exists agreement_acceptances_project_idx on public.agreement_acceptances (project_id, agreement_id);

-- The version in force: the latest published one.
create or replace function public.current_agreement(p_kind text) returns text
language sql stable security definer set search_path = public as $$
  select id from public.agreements where kind = p_kind and published_at is not null order by version desc limit 1;
$$;
grant execute on function public.current_agreement(text) to authenticated;

create or replace function public.guard_agreement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.published_at is not null then raise exception 'A published agreement can''t be deleted.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.published_at is not null then raise exception 'A published agreement can''t be changed. Publish a new version.'; end if;
  if tg_op = 'INSERT' then new.created_at := now(); new.created_by := coalesce(public.my_staff_id(), new.created_by); end if;
  if new.published_at is not null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists agreements_guard on public.agreements;
create trigger agreements_guard before insert or update or delete on public.agreements for each row execute function public.guard_agreement();

-- New supplier terms: tell every active supplier.
create or replace function public.notify_agreement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'supplier_terms' and new.published_at is not null and (tg_op = 'INSERT' or old.published_at is null) then
    insert into public.notifications (vendor_id, kind, body)
    select v.id, 'agreement', left('One Click''s supplier terms were updated (version ' || new.version || '). Read and accept them in Agreements before your next job.', 500)
    from public.vendors v where v.status = 'Active';
  end if;
  return new;
end $$;
drop trigger if exists agreements_notify on public.agreements;
create trigger agreements_notify after insert or update on public.agreements for each row execute function public.notify_agreement();
-- availability checks and agreement notices are the two kinds without a job
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.notifications'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%availability_check%line_id%' loop
    execute format('alter table public.notifications drop constraint %I', c);
  end loop;
end $$;
alter table public.notifications drop constraint if exists notifications_job_kinds;
alter table public.notifications add constraint notifications_job_kinds check (kind in ('availability_check', 'agreement', 'review') or line_id is not null);   -- review: section04.sql

create or replace function public.guard_acceptance() returns trigger
language plpgsql security definer set search_path = public as $$
declare a public.agreements;
begin
  select * into a from public.agreements where id = new.agreement_id;
  if a.id is null or a.published_at is null then raise exception 'That agreement isn''t published.'; end if;
  if (a.kind = 'supplier_terms') <> (new.vendor_id is not null) then raise exception 'Supplier terms are accepted by a supplier, booking terms for a project.'; end if;
  new.accepted_at := now();
  new.recorded_by := public.my_staff_id();
  if new.recorded_by is null and new.vendor_id is distinct from public.my_vendor_id() then raise exception 'You can only accept for yourself.'; end if;
  return new;
end $$;
drop trigger if exists agreement_acceptances_guard on public.agreement_acceptances;
create trigger agreement_acceptances_guard before insert on public.agreement_acceptances for each row execute function public.guard_acceptance();

-- A supplier accepts the current supplier terms.
create or replace function public.accept_agreement(p_agreement text, p_name text, p_user_agent text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_vendor_id() is null then raise exception 'Sign in as a supplier first.'; end if;
  if p_agreement is distinct from public.current_agreement('supplier_terms') then raise exception 'Those terms have been replaced. Reload and read the current version.'; end if;
  insert into public.agreement_acceptances (agreement_id, vendor_id, accepted_name, method, user_agent)
  values (p_agreement, public.my_vendor_id(), trim(p_name), 'in_app', left(p_user_agent, 300));
end $$;
grant execute on function public.accept_agreement(text, text, text) to authenticated;

-- No job accepted, and no project confirmed, without the current terms.
create or replace function public.guard_terms_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare cur text := public.current_agreement('supplier_terms'); v text := public.line_vendor(new);
begin
  if new.status = 'accepted' and old.status = 'offered' and v is not null and cur is not null
     and not exists (select 1 from public.agreement_acceptances where agreement_id = cur and vendor_id = v) then
    raise exception 'Accept One Click''s current supplier terms (Supplier studio → Agreements) before accepting a job.';
  end if;
  return new;
end $$;
drop trigger if exists project_lines_terms on public.project_lines;
create trigger project_lines_terms before update on public.project_lines for each row execute function public.guard_terms_line();

create or replace function public.guard_terms_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare cur text := public.current_agreement('client_booking');
begin
  if new.status = 'confirmed' and old.status is distinct from 'confirmed' and cur is not null
     and not exists (select 1 from public.agreement_acceptances where agreement_id = cur and project_id = new.id) then
    raise exception 'Record the client''s acceptance of the booking terms before confirming.';
  end if;
  return new;
end $$;
drop trigger if exists projects_terms on public.projects;
create trigger projects_terms before update on public.projects for each row execute function public.guard_terms_project();

revoke execute on function public.guard_agreement(), public.notify_agreement(), public.guard_acceptance(), public.guard_terms_line(), public.guard_terms_project() from public, anon, authenticated;

-- ---------- Row level security ----------
alter table public.agreements enable row level security;
alter table public.agreement_acceptances enable row level security;
drop policy if exists "staff all" on public.agreements;
drop policy if exists "staff read" on public.agreements;
create policy "staff read" on public.agreements for select using ((select public.is_staff()));
drop policy if exists "admin write" on public.agreements;
create policy "admin write" on public.agreements for all using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "suppliers read published terms" on public.agreements;
create policy "suppliers read published terms" on public.agreements for select to authenticated using (kind = 'supplier_terms' and published_at is not null);
drop policy if exists "staff read" on public.agreement_acceptances;
create policy "staff read" on public.agreement_acceptances for select using ((select public.is_staff()));
drop policy if exists "staff record" on public.agreement_acceptances;
create policy "staff record" on public.agreement_acceptances for insert with check ((select public.is_staff()));
drop policy if exists "supplier read own" on public.agreement_acceptances;
create policy "supplier read own" on public.agreement_acceptances for select using (vendor_id = (select public.my_vendor_id()));

-- ---------- Draft wording, version 1 (unpublished). Saudi counsel must finalise before publishing. ----------
insert into public.agreements (id, kind, version, title, body) values
('AG-supplier-1', 'supplier_terms', 1, 'One Click supplier terms',
$t$DRAFT — wording to be finalised by Saudi counsel before publishing.

1. Bookings. One Click offers you jobs through Supplier studio. A job is booked when you accept it there. You deliver what the job describes, at the time and place it gives, and you keep your calendar current so you are only offered days you can work.

2. Prices and payment. You set your base rate, extras and costs. One Click sets the price the client pays. One Click pays you the agreed amount for the job and any approved extras once the client has paid and you have completed the job. For work where the handover matters (carpentry, construction, restoration, location work) payment is made after the work is accepted and any documented dispute is resolved. You send a valid invoice where the law requires one.

3. Arrival and evidence. You check in on arrival with an arrival photo (directors are exempt), and follow One Click's instructions on site. Reliability points apply as shown in Supplier studio.

4. Cancellations. If you cancel after accepting, tell One Click at once through the job's messages. Failing to deliver an accepted job may cost reliability points and the cost of a replacement.

5. Confidentiality. Project details, scripts, locations, client names and anything you see on set are confidential. You do not post photos or details of a project without One Click's written consent.

6. Media and property. You do not photograph or film a client's production or a location except as the job requires. You respect each location's rules.

7. Damage. You are responsible for damage you or your staff cause, and for your own equipment and vehicles. Damage is recorded with photos and agreed or resolved through One Click.

8. Non-circumvention. A client introduced to you by One Click is One Click's client. You will not offer or provide services to that client directly, or through anyone else, on the protected project or for one year after that project ends. Any work with that client in that period goes through One Click.

9. Communication. All contact about a job goes through One Click's messages. You do not share your phone number or email with the client, or ask for theirs.

10. Records. One Click keeps a record of your acceptance of these terms, your jobs, messages, check-ins and payments.$t$),
('AG-client-1', 'client_booking', 1, 'One Click booking terms',
$t$DRAFT — wording to be finalised by Saudi counsel before publishing.

1. The booking. One Click provides the services in the quote you approved, through its own team and its contracted suppliers. One Click is your single point of contact and sets every price.

2. Payment. A deposit is due to confirm the booking; the balance is due as shown on the final invoice. Prices exclude VAT unless stated. Approved extras are added to a revised quote before they are delivered.

3. Cancellations. Cancellations are made in writing to One Click. Charges depend on how close to the shoot you cancel, as shown in the quote. Refunds are made to the original payment method.

4. Locations and property. You follow each location's rules and permissions. A condition report is made before and after the shoot; you are responsible for damage caused by your production beyond normal wear, and for leaving the location as you found it.

5. Media and permissions. You get the permissions agreed in the quote for filming at each location. Use beyond that needs One Click's written consent.

6. Confidentiality. Location owners' details and supplier details are shared only as needed for the booking.

7. Non-circumvention. Suppliers and location owners introduced by One Click are booked through One Click on this project and for one year after it ends.

8. Communication. Changes and requests go through One Click so they are on record.$t$)
on conflict (id) do nothing;
