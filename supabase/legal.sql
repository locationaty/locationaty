-- One Click legal, compliance and account restrictions (QA checklist section 05, OC-501 to OC-508).
-- Run once after agreements.sql, invoices.sql and payouts.sql (safe to run again), then run
-- performance.sql once more.
--
-- RELEASE GATE. Legal must approve the contract wording, the penalty terms, the identity/device
-- signals and the account restriction rules before anything here is enforced. So everything is
-- built and recorded, but nothing blocks, bans or penalises anyone until an admin switches on
-- live enforcement with set_legal_enforcement(true, '<legal approval reference>'). It ships OFF.
-- While it is off every rule still runs and writes what it WOULD have blocked to the restricted
-- audit trail ("shadow" mode), so the effect can be reviewed first. Device and network signals
-- are not collected at all while it is off. All contract and penalty wording seeded here is a
-- PLACEHOLDER, saved unpublished or unapproved, and can't be published or approved as it is.
--
--   OC-501  NDA and non-circumvention agreements next to the supplier terms, each versioned by
--           provider type and jurisdiction; which agreements each provider type must sign; the
--           jurisdictions legal has approved. Publishing needs legal's approval reference.
--   OC-502  The server checks signatures before a supplier accepts a job, and hides a job's
--           address, map link and instructions until they have signed.
--   OC-503  Each signature keeps the version, the document's SHA-256, server time, consent text,
--           signer account, browser and network address; signed PDFs go to a private bucket.
--   OC-504  Non-circumvention incidents: intake, private evidence with an access log, review
--           status and a decision audit.
--   OC-505  Penalty terms that need legal approval; penalty decisions that need a documented
--           decision and a second person's review before they can be enforced.
--   OC-506  Suspension and termination with start and end dates, session revocation (signed out
--           everywhere and banned from signing in until it ends) and blocking of job offers and
--           acceptance.
--   OC-507  Duplicate-account detection on identity (email, phone, CR number, national ID, IBAN),
--           a restricted list only the legal team can read, and device/IP risk signals that can
--           only ever send an account for review. Nothing is blocked on an IP address alone.
--   OC-508  Restricted, append-only audit trail; authorised reinstatement; appeals and
--           corrections decided by someone other than the original decision-maker; a retention
--           job that removes raw signals and old evidence.

-- ===================================================================================== --
-- 0. The legal team and the settings row (the switch itself is in part 11)
-- ===================================================================================== --
create table if not exists public.legal_team (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('reviewer', 'approver')),   -- approvers also approve terms and review decisions
  added_at timestamptz not null default now()
);

create or replace function public.is_legal() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.legal_team where user_id = auth.uid());
$$;
create or replace function public.is_legal_approver() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.legal_team where user_id = auth.uid() and role = 'approver');
$$;

create table if not exists public.legal_settings (
  id integer primary key default 1 check (id = 1),
  enforcement_live boolean not null default false,
  approval_ref text check (char_length(approval_ref) <= 300),      -- legal's written approval (memo and date)
  approved_by uuid,
  approved_at timestamptz,
  raw_signal_days integer not null default 90 check (raw_signal_days between 1 and 3650),             -- device/IP signals
  closed_evidence_days integer not null default 730 check (closed_evidence_days between 30 and 3650), -- evidence of closed incidents
  audit_days integer not null default 2555 check (audit_days between 365 and 7300),                   -- restricted audit trail
  updated_at timestamptz not null default now()
);
insert into public.legal_settings (id) values (1) on conflict (id) do nothing;

create or replace function public.legal_enforced() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select enforcement_live from public.legal_settings where id = 1), false);
$$;

-- ===================================================================================== --
-- 1. Restricted, append-only audit trail (OC-508)
-- ===================================================================================== --
-- Never holds raw identity values: signals are logged by kind and count only.
create table if not exists public.legal_audit (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor uuid,                                   -- the signed-in account (null = the system)
  action text not null check (char_length(action) between 3 and 60),
  subject_type text not null check (char_length(subject_type) between 3 and 40),
  subject_id text,
  vendor_id text,
  detail jsonb not null default '{}'::jsonb check (pg_column_size(detail) < 8000)
);
create index if not exists legal_audit_subject_idx on public.legal_audit (subject_type, subject_id, at);
create index if not exists legal_audit_vendor_idx on public.legal_audit (vendor_id, at);

create or replace function public.guard_legal_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then raise exception 'The legal audit trail can''t be changed.'; end if;
  if old.at > now() - make_interval(days => (select audit_days from public.legal_settings where id = 1)) then
    raise exception 'Audit entries are kept for the retention period.';
  end if;
  return old;
end $$;
drop trigger if exists legal_audit_guard on public.legal_audit;
create trigger legal_audit_guard before update or delete on public.legal_audit for each row execute function public.guard_legal_audit();

create or replace function public.legal_log(p_action text, p_subject_type text, p_subject_id text, p_vendor text, p_detail jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.legal_audit (actor, action, subject_type, subject_id, vendor_id, detail)
  values (auth.uid(), p_action, p_subject_type, p_subject_id, p_vendor, coalesce(p_detail, '{}'::jsonb));
$$;

-- ===================================================================================== --
-- 2. Versioned agreements by provider type and jurisdiction (OC-501)
-- ===================================================================================== --
create table if not exists public.legal_jurisdictions (
  code text primary key check (code ~ '^[A-Z]{2}(-[A-Z0-9]{1,3})?$'),   -- ISO 3166 country or region
  name text not null check (char_length(name) between 2 and 80),
  approved boolean not null default false,                              -- legal approved contracting here
  approval_ref text check (char_length(approval_ref) <= 300),
  approved_at timestamptz
);
-- PLACEHOLDER: not approved until legal says so.
insert into public.legal_jurisdictions (code, name) values ('SA', 'Saudi Arabia') on conflict (code) do nothing;

create or replace function public.guard_jurisdiction() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.approved and (tg_op = 'INSERT' or not old.approved) then
    if char_length(coalesce(trim(new.approval_ref), '')) < 5 then raise exception 'Record legal''s approval (reference and date) for this jurisdiction.'; end if;
    new.approved_at := now();
  elsif not new.approved then new.approved_at := null;
  end if;
  perform public.legal_log('jurisdiction_' || case when new.approved then 'approved' else 'not_approved' end, 'jurisdiction', new.code, null,
                           jsonb_build_object('approval_ref', new.approval_ref));
  return new;
end $$;
drop trigger if exists legal_jurisdictions_guard on public.legal_jurisdictions;
create trigger legal_jurisdictions_guard before insert or update on public.legal_jurisdictions for each row execute function public.guard_jurisdiction();

-- Which jurisdiction a supplier contracts under. Staff set it; suppliers can't pick their own.
create table if not exists public.vendor_legal_profile (
  vendor_id text primary key references public.vendors (id) on delete cascade,
  jurisdiction text not null default 'SA' references public.legal_jurisdictions (code),
  updated_at timestamptz not null default now()
);
create or replace function public.vendor_jurisdiction(p_vendor text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select jurisdiction from public.vendor_legal_profile where vendor_id = p_vendor), 'SA');
$$;
create or replace function public.vendor_provider_type(p_vendor text) returns text
language sql stable security definer set search_path = public as $$ select cat from public.vendors where id = p_vendor $$;

-- agreements (agreements.sql) gains two kinds, a scope, the document hash and legal's approval.
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.agreements'::regclass and contype = 'c'
           and pg_get_constraintdef(oid) like '%kind%supplier_terms%' loop
    execute format('alter table public.agreements drop constraint %I', c);
  end loop;
end $$;
alter table public.agreements add constraint agreements_kind_check
  check (kind in ('supplier_terms', 'client_booking', 'nda', 'non_circumvention'));
alter table public.agreements add column if not exists provider_type text
  check (provider_type is null or provider_type in ('cameras', 'production', 'casting', 'crew', 'vehicles'));   -- null = every type
alter table public.agreements add column if not exists jurisdiction text not null default 'SA' references public.legal_jurisdictions (code);
alter table public.agreements add column if not exists body_sha256 text check (body_sha256 ~ '^[0-9a-f]{64}$');
alter table public.agreements add column if not exists legal_approval_ref text check (char_length(legal_approval_ref) <= 300);
alter table public.agreements drop constraint if exists agreements_kind_version_key;
create unique index if not exists agreements_scope_version_key on public.agreements (kind, jurisdiction, coalesce(provider_type, '*'), version);

-- The SHA-256 of exactly what is signed: the title, a blank line, then the text (UTF-8).
create or replace function public.agreement_hash(p_title text, p_body text) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(convert_to(p_title || E'\n\n' || p_body, 'UTF8'), 'sha256'), 'hex');
$$;

create or replace function public.guard_agreement_legal() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.body_sha256 := public.agreement_hash(new.title, new.body);
  if new.published_at is not null and (tg_op = 'INSERT' or old.published_at is null) then
    if char_length(coalesce(trim(new.legal_approval_ref), '')) < 5 then
      raise exception 'Record legal''s approval of this wording (reference and date) before publishing.';
    end if;
    if not exists (select 1 from public.legal_jurisdictions where code = new.jurisdiction and approved) then
      raise exception 'Legal hasn''t approved % as a jurisdiction yet.', new.jurisdiction;
    end if;
    if new.body ~* '\[PLACEHOLDER' or new.body ~* '^\s*DRAFT' then
      raise exception 'Replace the placeholder or draft wording with legal''s final text before publishing.';
    end if;
    perform public.legal_log('agreement_published', 'agreement', new.id, null,
      jsonb_build_object('kind', new.kind, 'version', new.version, 'jurisdiction', new.jurisdiction, 'provider_type', new.provider_type,
                         'sha256', new.body_sha256, 'approval_ref', new.legal_approval_ref));
  end if;
  return new;
end $$;
drop trigger if exists agreements_legal on public.agreements;      -- runs after agreements_guard (triggers run in name order)
create trigger agreements_legal before insert or update on public.agreements for each row execute function public.guard_agreement_legal();

-- Hash the rows that already exist (published ones can't be updated through the normal rule).
alter table public.agreements disable trigger agreements_guard;
update public.agreements set body_sha256 = public.agreement_hash(title, body) where body_sha256 is null;
alter table public.agreements enable trigger agreements_guard;

-- Which agreements each provider type must sign, per jurisdiction.
create table if not exists public.agreement_requirements (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('supplier_terms', 'nda', 'non_circumvention')),
  provider_type text check (provider_type is null or provider_type in ('cameras', 'production', 'casting', 'crew', 'vehicles')),
  jurisdiction text not null references public.legal_jurisdictions (code),
  created_at timestamptz not null default now()
);
create unique index if not exists agreement_requirements_key on public.agreement_requirements (kind, coalesce(provider_type, '*'), jurisdiction);
-- PLACEHOLDER matrix: every provider type in Saudi Arabia signs all three. Legal confirms or changes it.
insert into public.agreement_requirements (id, kind, provider_type, jurisdiction) values
  ('REQ-SA-terms', 'supplier_terms', null, 'SA'), ('REQ-SA-nda', 'nda', null, 'SA'), ('REQ-SA-nc', 'non_circumvention', null, 'SA')
on conflict (id) do nothing;

-- current_agreement(kind) keeps its meaning from agreements.sql: Saudi Arabia, every type.
create or replace function public.current_agreement(p_kind text) returns text
language sql stable security definer set search_path = public as $$
  select id from public.agreements where kind = p_kind and published_at is not null and jurisdiction = 'SA' and provider_type is null
  order by version desc limit 1;
$$;
-- The version in force for one supplier: published, their jurisdiction, their own provider type
-- before "every type", highest version.
create or replace function public.current_agreement_for(p_kind text, p_vendor text) returns text
language sql stable security definer set search_path = public as $$
  select a.id from public.agreements a
  where a.kind = p_kind and a.published_at is not null and a.jurisdiction = public.vendor_jurisdiction(p_vendor)
    and (a.provider_type is null or a.provider_type = public.vendor_provider_type(p_vendor))
  order by (a.provider_type is not null) desc, a.version desc limit 1;
$$;

create or replace function public.required_agreement_kinds(p_vendor text) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct kind order by kind), '{}') from public.agreement_requirements
  where jurisdiction = public.vendor_jurisdiction(p_vendor)
    and (provider_type is null or provider_type = public.vendor_provider_type(p_vendor));
$$;

-- Required kinds with a version in force that this supplier hasn't signed. A required kind with
-- nothing published can't be signed, so it isn't counted here; legal_readiness() reports it and
-- live enforcement can't be switched on while it exists.
create or replace function public.missing_agreements(p_vendor text) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(k order by k), '{}') from unnest(public.required_agreement_kinds(p_vendor)) k
  where public.current_agreement_for(k, p_vendor) is not null
    and not exists (select 1 from public.agreement_acceptances x
                    where x.vendor_id = p_vendor and x.agreement_id = public.current_agreement_for(k, p_vendor));
$$;

-- PLACEHOLDER agreements, unpublished. Legal supplies the final wording, scope and jurisdiction.
insert into public.agreements (id, kind, version, title, body, jurisdiction) values
('AG-nda-1', 'nda', 1, 'One Click supplier non-disclosure agreement',
 '[PLACEHOLDER — legal wording pending. This NDA is not in force. Legal will supply the final text, the jurisdiction and the provider types it applies to before it is published.]', 'SA'),
('AG-nc-1', 'non_circumvention', 1, 'One Click non-circumvention agreement',
 '[PLACEHOLDER — legal wording pending. This non-circumvention agreement is not in force. Legal will supply the final text, the protected period and any penalty terms before it is published.]', 'SA')
on conflict (id) do nothing;

-- ===================================================================================== --
-- 3. Signature evidence and signed PDFs (OC-503)
-- ===================================================================================== --
alter table public.agreement_acceptances add column if not exists agreement_version integer;
alter table public.agreement_acceptances add column if not exists body_sha256 text check (body_sha256 ~ '^[0-9a-f]{64}$');
alter table public.agreement_acceptances add column if not exists consent_text text check (char_length(consent_text) <= 500);
alter table public.agreement_acceptances add column if not exists signer_user_id uuid;
alter table public.agreement_acceptances add column if not exists ip_address text check (char_length(ip_address) <= 64);
alter table public.agreement_acceptances add column if not exists pdf_path text check (char_length(pdf_path) <= 300);
alter table public.agreement_acceptances add column if not exists pdf_sha256 text check (pdf_sha256 ~ '^[0-9a-f]{64}$');
do $$ begin
  create unique index if not exists agreement_acceptances_once on public.agreement_acceptances (agreement_id, vendor_id) where vendor_id is not null;
exception when unique_violation then
  raise notice 'Some suppliers accepted the same version twice; the one-signature-per-version index was not added.';
end $$;

-- The caller's network address as Supabase's API saw it (first X-Forwarded-For entry).
create or replace function public.request_ip() returns text
language plpgsql stable set search_path = public as $$
declare h text := current_setting('request.headers', true); ip text;
begin
  if h is null or h = '' then return null; end if;
  begin ip := trim(split_part(coalesce(h::json ->> 'x-forwarded-for', h::json ->> 'x-real-ip', ''), ',', 1));
  exception when others then return null; end;
  return nullif(left(ip, 64), '');
end $$;

-- Replaces guard_acceptance from agreements.sql: suppliers sign the NDA and the non-circumvention
-- agreement too, and every signature stamps its own evidence on the server.
create or replace function public.guard_acceptance() returns trigger
language plpgsql security definer set search_path = public as $$
declare a public.agreements;
begin
  select * into a from public.agreements where id = new.agreement_id;
  if a.id is null or a.published_at is null then raise exception 'That agreement isn''t published.'; end if;
  if (a.kind <> 'client_booking') <> (new.vendor_id is not null) then raise exception 'Supplier agreements are signed by a supplier, booking terms for a project.'; end if;
  new.accepted_at := now();
  new.recorded_by := public.my_staff_id();
  if new.recorded_by is null and new.vendor_id is distinct from public.my_vendor_id() then raise exception 'You can only accept for yourself.'; end if;
  if new.recorded_by is null and char_length(coalesce(trim(new.consent_text), '')) < 10 then
    raise exception 'Confirm that you have read and accept the agreement.';
  end if;
  new.agreement_version := a.version;
  new.body_sha256 := a.body_sha256;
  new.signer_user_id := auth.uid();
  new.ip_address := public.request_ip();
  new.pdf_path := null; new.pdf_sha256 := null;                  -- attached afterwards with attach_signed_pdf()
  return new;
end $$;

-- Signatures never change; the only later step is attaching the signed PDF, once.
create or replace function public.guard_acceptance_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.vendors where id = old.vendor_id) or exists (select 1 from public.projects where id = old.project_id) then
      raise exception 'Signature records can''t be deleted.';
    end if;
    return old;                                                    -- the supplier or project itself is being deleted
  end if;
  if old.pdf_path is null and new.pdf_path is not null
     and (new.agreement_id, new.vendor_id, new.project_id, new.accepted_name, new.method, new.accepted_at, new.body_sha256, new.consent_text, new.signer_user_id, new.ip_address)
         is not distinct from (old.agreement_id, old.vendor_id, old.project_id, old.accepted_name, old.method, old.accepted_at, old.body_sha256, old.consent_text, old.signer_user_id, old.ip_address) then
    return new;
  end if;
  raise exception 'Signature records can''t be changed.';
end $$;
drop trigger if exists agreement_acceptances_lock on public.agreement_acceptances;
create trigger agreement_acceptances_lock before update or delete on public.agreement_acceptances for each row execute function public.guard_acceptance_change();

-- A supplier signs a supplier agreement, in the version in force for them, ticking the consent box.
create or replace function public.sign_agreement(p_agreement text, p_name text, p_consent_text text, p_user_agent text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v text := public.my_vendor_id(); a public.agreements; new_id text;
begin
  if v is null then raise exception 'Sign in as a supplier first.'; end if;
  select * into a from public.agreements where id = p_agreement;
  if a.id is null or a.kind = 'client_booking' then raise exception 'Agreement not found.'; end if;
  if p_agreement is distinct from public.current_agreement_for(a.kind, v) then raise exception 'That version has been replaced. Reload and read the current version.'; end if;
  if exists (select 1 from public.agreement_acceptances where agreement_id = p_agreement and vendor_id = v) then raise exception 'You already signed this version.'; end if;
  insert into public.agreement_acceptances (agreement_id, vendor_id, accepted_name, method, user_agent, consent_text)
  values (p_agreement, v, trim(p_name), 'in_app', left(p_user_agent, 300), left(trim(p_consent_text), 500))
  returning id into new_id;
  perform public.legal_log('agreement_signed', 'agreement_acceptance', new_id, v,
                           jsonb_build_object('agreement', p_agreement, 'kind', a.kind, 'version', a.version, 'sha256', a.body_sha256));
  return new_id;
end $$;

-- agreements.sql's accept_agreement() keeps working: Supplier studio's form has this exact tick box.
create or replace function public.accept_agreement(p_agreement text, p_name text, p_user_agent text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.sign_agreement(p_agreement, p_name, 'I have read and accept these terms', p_user_agent);
end $$;

-- Private bucket for signed agreements and incident evidence. The legal team (and admins) open
-- everything; a supplier opens only their own signed copies. Nobody replaces or deletes a file.
-- Paths: signed/<vendor id>/<acceptance id>.pdf   and   incidents/<incident id>/<file>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('legal-docs', 'legal-docs', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "legal docs legal team read" on storage.objects;
create policy "legal docs legal team read" on storage.objects for select to authenticated
  using (bucket_id = 'legal-docs' and (select public.is_legal()));
drop policy if exists "legal docs legal team upload" on storage.objects;
create policy "legal docs legal team upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'legal-docs' and (select public.is_legal()));
drop policy if exists "legal docs supplier read own" on storage.objects;
create policy "legal docs supplier read own" on storage.objects for select to authenticated
  using (bucket_id = 'legal-docs' and (storage.foldername(name))[1] = 'signed' and (storage.foldername(name))[2] = (select public.my_vendor_id()));
drop policy if exists "legal docs supplier upload own" on storage.objects;
create policy "legal docs supplier upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'legal-docs' and (storage.foldername(name))[1] = 'signed' and (storage.foldername(name))[2] = (select public.my_vendor_id()));

create or replace function public.attach_signed_pdf(p_acceptance text, p_path text, p_sha256 text) returns void
language plpgsql security definer set search_path = public as $$
declare x public.agreement_acceptances;
begin
  select * into x from public.agreement_acceptances where id = p_acceptance;
  if x.id is null or not (public.is_legal() or coalesce(x.vendor_id = public.my_vendor_id(), false)) then raise exception 'Signature not found.'; end if;
  if x.pdf_path is not null then raise exception 'A signed copy is already attached.'; end if;
  if x.vendor_id is not null and p_path is distinct from 'signed/' || x.vendor_id || '/' || x.id || '.pdf' then
    raise exception 'Upload the signed copy as signed/%/%.pdf', x.vendor_id, x.id;
  end if;
  if coalesce(p_sha256, '') !~ '^[0-9a-f]{64}$' then raise exception 'Give the file''s SHA-256.'; end if;
  update public.agreement_acceptances set pdf_path = p_path, pdf_sha256 = p_sha256 where id = p_acceptance;
  perform public.legal_log('signed_pdf_attached', 'agreement_acceptance', p_acceptance, x.vendor_id, jsonb_build_object('sha256', p_sha256));
end $$;

-- The signed PDF's storage path, for the signer or the legal team, with each opening on the record.
create or replace function public.open_signed_pdf(p_acceptance text) returns text
language plpgsql security definer set search_path = public as $$
declare x public.agreement_acceptances;
begin
  select * into x from public.agreement_acceptances where id = p_acceptance;
  if x.id is null or x.pdf_path is null or not (public.is_legal() or coalesce(x.vendor_id = public.my_vendor_id(), false)) then
    raise exception 'Signed copy not found.';
  end if;
  perform public.legal_log('signed_pdf_opened', 'agreement_acceptance', p_acceptance, x.vendor_id);
  return x.pdf_path;
end $$;

-- ===================================================================================== --
-- 4. Account restrictions (OC-506)
-- ===================================================================================== --
create table if not exists public.account_restrictions (
  id text primary key default 'RST-' || substr(gen_random_uuid()::text, 1, 8),
  vendor_id text not null references public.vendors (id) on delete cascade,
  kind text not null check (kind in ('suspension', 'termination')),
  reason text not null check (char_length(reason) between 10 and 1000),
  decision_ref text not null check (char_length(decision_ref) between 3 and 300),  -- the documented decision behind it
  penalty_id text,                                                                -- set when a penalty decision created it
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  lifted_at timestamptz,
  lifted_by uuid,
  lift_reason text check (char_length(lift_reason) <= 1000),
  sessions_revoked_at timestamptz,
  check ((kind = 'suspension') = (ends_at is not null)),       -- a suspension ends; a termination doesn't
  check (ends_at is null or ends_at > starts_at),
  check ((lifted_at is null) = (lifted_by is null))
);
create index if not exists account_restrictions_vendor_idx on public.account_restrictions (vendor_id, starts_at);

create or replace function public.active_restriction(p_vendor text) returns public.account_restrictions
language sql stable security definer set search_path = public as $$
  select * from public.account_restrictions
  where vendor_id = p_vendor and lifted_at is null and starts_at <= now() and (ends_at is null or ends_at > now())
  order by (kind = 'termination') desc, starts_at limit 1;
$$;

-- Sign the supplier's account out everywhere and stop new sign-ins until the restriction ends
-- (Supabase Auth refuses sign-in and token refresh while auth.users.banned_until is in the future).
-- Only while live enforcement is on. Also run hourly for restrictions that start later.
create or replace function public.apply_restriction_bans() returns integer
language plpgsql security definer set search_path = public, auth as $$
declare r record; n integer := 0; uid uuid;
begin
  if not public.legal_enforced() then return 0; end if;
  for r in select * from public.account_restrictions
           where lifted_at is null and sessions_revoked_at is null and starts_at <= now() and (ends_at is null or ends_at > now()) loop
    select user_id into uid from public.vendors where id = r.vendor_id;
    if uid is not null then
      delete from auth.sessions where user_id = uid;             -- refresh tokens go with their sessions
      update auth.users set banned_until = coalesce(r.ends_at, 'infinity'::timestamptz) where id = uid;
    end if;
    update public.account_restrictions set sessions_revoked_at = now() where id = r.id;
    perform public.legal_log('sessions_revoked', 'restriction', r.id, r.vendor_id, jsonb_build_object('until', r.ends_at));
    n := n + 1;
  end loop;
  return n;
end $$;

-- After a restriction is lifted: keep a ban only if another restriction is still active.
create or replace function public.clear_restriction_ban(p_vendor text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid; r public.account_restrictions := public.active_restriction(p_vendor);
begin
  select user_id into uid from public.vendors where id = p_vendor;
  if uid is null then return; end if;
  update auth.users set banned_until = case when r.id is null or not public.legal_enforced() then null else coalesce(r.ends_at, 'infinity'::timestamptz) end
  where id = uid;
end $$;

create or replace function public.guard_restriction() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can restrict an account.'; end if;
    new.created_by := auth.uid(); new.created_at := now(); new.lifted_at := null; new.lifted_by := null; new.lift_reason := null; new.sessions_revoked_at := null;
    if new.starts_at < now() then new.starts_at := now(); end if;  -- never backdated
    if new.ends_at is not null and new.ends_at <= new.starts_at then raise exception 'The end must be after the start.'; end if;
    return new;
  end if;
  if tg_op = 'DELETE' then raise exception 'Restrictions are kept. Lift it instead.'; end if;
  -- After that only lifting (reinstate() or an appeal) and the session stamp change.
  if (new.vendor_id, new.kind, new.reason, new.decision_ref, new.penalty_id, new.starts_at, new.ends_at, new.created_by, new.created_at)
     is distinct from (old.vendor_id, old.kind, old.reason, old.decision_ref, old.penalty_id, old.starts_at, old.ends_at, old.created_by, old.created_at) then
    raise exception 'A restriction can''t be edited. Lift it and record a new one.';
  end if;
  if old.lifted_at is not null and new.lifted_at is distinct from old.lifted_at then raise exception 'This restriction was already lifted.'; end if;
  return new;
end $$;
drop trigger if exists account_restrictions_guard on public.account_restrictions;
create trigger account_restrictions_guard before insert or update or delete on public.account_restrictions for each row execute function public.guard_restriction();

create or replace function public.after_restriction() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.legal_log(case when public.legal_enforced() then 'restriction_created' else 'restriction_recorded_not_enforced' end,
                             'restriction', new.id, new.vendor_id,
                             jsonb_build_object('kind', new.kind, 'starts_at', new.starts_at, 'ends_at', new.ends_at, 'decision_ref', new.decision_ref));
    perform public.apply_restriction_bans();
  elsif new.lifted_at is not null and old.lifted_at is null then
    perform public.clear_restriction_ban(new.vendor_id);
  end if;
  return null;
end $$;
drop trigger if exists account_restrictions_after on public.account_restrictions;
create trigger account_restrictions_after after insert or update on public.account_restrictions for each row execute function public.after_restriction();

-- Authorised reinstatement (OC-508): a legal approver or admin, with a reason, on the record.
create or replace function public.reinstate(p_restriction text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.account_restrictions;
begin
  if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can reinstate an account.'; end if;
  if char_length(coalesce(trim(p_reason), '')) < 10 then raise exception 'Give the reason for reinstating (at least 10 characters).'; end if;
  select * into r from public.account_restrictions where id = p_restriction;
  if r.id is null then raise exception 'Restriction not found.'; end if;
  if r.lifted_at is not null then raise exception 'This restriction was already lifted.'; end if;
  update public.account_restrictions set lifted_at = now(), lifted_by = auth.uid(), lift_reason = left(trim(p_reason), 1000) where id = p_restriction;
  perform public.legal_log('reinstated', 'restriction', r.id, r.vendor_id, jsonb_build_object('reason', left(trim(p_reason), 1000)));
end $$;

-- ===================================================================================== --
-- 5. Identity duplicates, restricted list and device/IP risk signals (OC-507)
-- ===================================================================================== --
-- A secret key for keyed hashes, readable by nobody through the API. Raw values are never stored.
create table if not exists public.legal_secrets (
  id integer primary key default 1 check (id = 1),
  pepper bytea not null default extensions.gen_random_bytes(32)
);
insert into public.legal_secrets (id) values (1) on conflict (id) do nothing;

-- Identity kinds can match accounts; risk kinds (device, ip) can only ever ask for a review.
create or replace function public.signal_strength(p_kind text) returns text
language sql immutable as $$ select case when p_kind in ('device', 'ip') then 'risk' else 'identity' end $$;

-- Normalise before hashing so "+966 50 123 4567" and "0501234567" match.
create or replace function public.normalise_signal(p_kind text, p_value text) returns text
language plpgsql immutable as $$
declare v text := trim(coalesce(p_value, ''));
begin
  if v = '' then return null; end if;
  case p_kind
    when 'email' then v := lower(v); if v !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return null; end if;
    when 'phone' then
      v := regexp_replace(v, '\D', '', 'g');
      if v like '00%' then v := substr(v, 3); end if;
      if v ~ '^05\d{8}$' then v := '966' || substr(v, 2); end if;      -- Saudi mobile written locally
      if length(v) < 8 then return null; end if;
    when 'cr_number', 'national_id' then v := regexp_replace(v, '\D', '', 'g'); if length(v) < 6 then return null; end if;
    when 'bank_iban' then v := upper(regexp_replace(v, '\s', '', 'g')); if v !~ '^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$' then return null; end if;
    when 'device' then v := lower(v); if length(v) < 8 then return null; end if;
    when 'ip' then   -- the network prefix only (/24 for IPv4, /48 for IPv6): a weak, less precise signal
      begin v := host(network(set_masklen(v::inet, case when family(v::inet) = 4 then 24 else 48 end)));
      exception when others then return null; end;
    else return null;
  end case;
  return v;
end $$;

create or replace function public.signal_hash(p_kind text, p_value text) returns text
language sql stable security definer set search_path = public, extensions as $$
  select case when public.normalise_signal(p_kind, p_value) is null then null else
    encode(extensions.hmac(convert_to(p_kind || ':' || public.normalise_signal(p_kind, p_value), 'UTF8'),
                           (select pepper from public.legal_secrets where id = 1), 'sha256'), 'hex') end;
$$;

create table if not exists public.identity_signals (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  kind text not null check (kind in ('email', 'phone', 'cr_number', 'national_id', 'bank_iban', 'device', 'ip')),
  value_hash text not null check (value_hash ~ '^[0-9a-f]{64}$'),
  source text not null default 'profile' check (source in ('profile', 'staff', 'sign_in')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create unique index if not exists identity_signals_key on public.identity_signals (vendor_id, kind, value_hash);
create index if not exists identity_signals_hash_idx on public.identity_signals (kind, value_hash);

-- Restricted list: identities of terminated accounts. Identity kinds only: never an IP or a device.
create table if not exists public.restricted_identities (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('email', 'phone', 'cr_number', 'national_id', 'bank_iban')),
  value_hash text not null check (value_hash ~ '^[0-9a-f]{64}$'),
  reason text not null check (char_length(reason) between 10 and 500),
  source_vendor text references public.vendors (id) on delete set null,
  source_restriction text references public.account_restrictions (id) on delete set null,
  added_by uuid,
  added_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (kind, value_hash)
);

-- Review queue: possible duplicates, restricted-list matches and risk signals. People decide.
create table if not exists public.legal_flags (
  id text primary key default 'FLG-' || substr(gen_random_uuid()::text, 1, 8),
  vendor_id text not null references public.vendors (id) on delete cascade,
  kind text not null check (kind in ('duplicate_identity', 'restricted_list', 'risk_signal')),
  matched_vendor text references public.vendors (id) on delete set null,
  matched_kinds text[] not null default '{}',
  status text not null default 'open' check (status in ('open', 'confirmed', 'cleared')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 1000),
  created_at timestamptz not null default now()
);
create unique index if not exists legal_flags_open_once on public.legal_flags (vendor_id, kind, coalesce(matched_vendor, '-')) where status = 'open';

-- Screening. A restricted-list identity, a shared identity with another account, and a device or
-- network shared with a terminated account each open a flag for review. The answer is "block" only
-- for a restricted-list identity with live enforcement on, and even then nothing is blocked until
-- the legal team confirms the flag. A device or network overlap alone can never be "block".
create or replace function public.screen_vendor(p_vendor text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare listed text[]; m record; decision text := 'clear'; reasons jsonb := '[]'::jsonb;
begin
  select coalesce(array_agg(distinct s.kind order by s.kind), '{}') into listed
  from public.identity_signals s join public.restricted_identities r on r.kind = s.kind and r.value_hash = s.value_hash
  where s.vendor_id = p_vendor and (r.expires_at is null or r.expires_at > now())
    and r.source_vendor is distinct from p_vendor;
  if cardinality(listed) > 0 then
    decision := case when public.legal_enforced() then 'block' else 'review' end;
    reasons := reasons || jsonb_build_object('restricted_list', listed);
    insert into public.legal_flags (vendor_id, kind, matched_kinds) values (p_vendor, 'restricted_list', listed) on conflict do nothing;
  end if;
  for m in
    select o.vendor_id, array_agg(distinct o.kind order by o.kind) as kinds,
           bool_or(public.signal_strength(o.kind) = 'identity') as identity
    from public.identity_signals s
    join public.identity_signals o on o.kind = s.kind and o.value_hash = s.value_hash and o.vendor_id <> s.vendor_id
    where s.vendor_id = p_vendor
    group by o.vendor_id loop
    if m.identity then
      if decision = 'clear' then decision := 'review'; end if;
      reasons := reasons || jsonb_build_object('duplicate_identity', m.vendor_id, 'kinds', m.kinds);
      insert into public.legal_flags (vendor_id, kind, matched_vendor, matched_kinds) values (p_vendor, 'duplicate_identity', m.vendor_id, m.kinds) on conflict do nothing;
    elsif exists (select 1 from public.account_restrictions where vendor_id = m.vendor_id and kind = 'termination' and lifted_at is null) then
      if decision = 'clear' then decision := 'review'; end if;
      reasons := reasons || jsonb_build_object('risk_signal', m.vendor_id, 'kinds', m.kinds);
      insert into public.legal_flags (vendor_id, kind, matched_vendor, matched_kinds) values (p_vendor, 'risk_signal', m.vendor_id, m.kinds) on conflict do nothing;
    end if;                                   -- a device or network shared with an account in good standing is nothing
  end loop;
  if decision <> 'clear' then
    perform public.legal_log('screened', 'vendor', p_vendor, p_vendor, jsonb_build_object('decision', decision, 'enforced', public.legal_enforced(), 'reasons', jsonb_array_length(reasons)));
  end if;
  return jsonb_build_object('decision', decision, 'reasons', reasons, 'enforced', public.legal_enforced());
end $$;

-- Stores hashes of the given values and screens the supplier. Internal: no checks.
create or replace function public.store_signals(p_vendor text, p_signals jsonb, p_source text) returns integer
language plpgsql security definer set search_path = public as $$
declare k text; val text; h text; n integer := 0;
begin
  for k, val in select key, value from jsonb_each_text(coalesce(p_signals, '{}'::jsonb)) loop
    if k not in ('email', 'phone', 'cr_number', 'national_id', 'bank_iban', 'device', 'ip') then continue; end if;
    if public.signal_strength(k) = 'risk' and not public.legal_enforced() then continue; end if;   -- not collected before legal approves
    h := public.signal_hash(k, val);
    if h is null then continue; end if;
    insert into public.identity_signals (vendor_id, kind, value_hash, source) values (p_vendor, k, h, p_source)
    on conflict (vendor_id, kind, value_hash) do update set last_seen_at = now();
    n := n + 1;
  end loop;
  if n > 0 then perform public.screen_vendor(p_vendor); end if;
  return n;
end $$;

-- Staff record identity details for a supplier (e.g. a national ID or CR number they checked).
create or replace function public.record_identity_signals(p_vendor text, p_signals jsonb) returns integer
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Only One Click staff can record identity details.'; end if;
  if not exists (select 1 from public.vendors where id = p_vendor) then raise exception 'Supplier not found.'; end if;
  return public.store_signals(p_vendor, p_signals - 'device' - 'ip', 'staff');
end $$;

-- Supplier studio calls this after sign-in with the browser's device id; the network address is
-- taken from the request, never from the page. Does nothing until legal approves these signals.
create or replace function public.record_sign_in_signals(p_device text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare v text := public.my_vendor_id();
begin
  if v is null or not public.legal_enforced() then return 0; end if;
  return public.store_signals(v, jsonb_strip_nulls(jsonb_build_object('device', p_device, 'ip', public.request_ip())), 'sign_in');
end $$;

-- The identity details a supplier already gives on their profile are captured automatically.
create or replace function public.capture_vendor_signals() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.data is distinct from old.data then
    perform public.store_signals(new.id, jsonb_strip_nulls(jsonb_build_object(
      'email', new.data ->> 'email', 'phone', new.data ->> 'phone',
      'cr_number', coalesce(new.data ->> 'cr', new.data ->> 'crNumber'),
      'bank_iban', coalesce(new.data -> 'payout' ->> 'iban', new.data ->> 'iban'))), 'profile');
  end if;
  return null;
end $$;
drop trigger if exists vendors_legal_signals on public.vendors;
create trigger vendors_legal_signals after insert or update on public.vendors for each row execute function public.capture_vendor_signals();

-- Put a terminated supplier's identities on the restricted list (legal approver or admin).
create or replace function public.restrict_identities(p_vendor text, p_restriction text, p_reason text, p_expires_at timestamptz default null) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can add to the restricted list.'; end if;
  if not exists (select 1 from public.account_restrictions where id = p_restriction and vendor_id = p_vendor and kind = 'termination' and lifted_at is null) then
    raise exception 'Only identities of a terminated account go on the restricted list.';
  end if;
  if char_length(coalesce(trim(p_reason), '')) < 10 then raise exception 'Give the reason (at least 10 characters).'; end if;
  insert into public.restricted_identities (kind, value_hash, reason, source_vendor, source_restriction, added_by, expires_at)
  select kind, value_hash, left(trim(p_reason), 500), p_vendor, p_restriction, auth.uid(), p_expires_at
  from public.identity_signals where vendor_id = p_vendor and public.signal_strength(kind) = 'identity'
  on conflict (kind, value_hash) do nothing;
  get diagnostics n = row_count;
  perform public.legal_log('identities_restricted', 'vendor', p_vendor, p_vendor, jsonb_build_object('count', n, 'restriction', p_restriction));
  return n;
end $$;

create or replace function public.review_flag(p_flag text, p_status text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare f public.legal_flags;
begin
  if not public.is_legal() then raise exception 'Only the legal team can review flags.'; end if;
  if p_status not in ('confirmed', 'cleared') then raise exception 'Confirm or clear the flag.'; end if;
  if char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Add a note on what you checked.'; end if;
  select * into f from public.legal_flags where id = p_flag;
  if f.id is null or f.status <> 'open' then raise exception 'Flag not found or already reviewed.'; end if;
  update public.legal_flags set status = p_status, reviewed_by = auth.uid(), reviewed_at = now(), review_note = left(trim(p_note), 1000) where id = p_flag;
  perform public.legal_log('flag_' || p_status, 'flag', p_flag, f.vendor_id, jsonb_build_object('kind', f.kind));
end $$;

-- ===================================================================================== --
-- 6. Eligibility: one answer for jobs and bookings (OC-502, OC-506; section 04 uses it for OC-402)
-- ===================================================================================== --
-- {"eligible", "would_be_eligible", "enforced", "missing_agreements", "restricted", "restriction", "restricted_until"}
-- "eligible" is always true while live enforcement is off; "would_be_eligible" says what it would be.
create or replace function public.legal_eligibility(p_vendor text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare missing text[] := public.missing_agreements(p_vendor); r public.account_restrictions := public.active_restriction(p_vendor);
        listed boolean := exists (select 1 from public.legal_flags where vendor_id = p_vendor and kind = 'restricted_list' and status = 'confirmed');
        enforced boolean := public.legal_enforced(); ok boolean;
begin
  if not (public.is_staff() or public.is_legal() or coalesce(p_vendor = public.my_vendor_id(), false) or auth.uid() is null) then raise exception 'Supplier not found.'; end if;
  ok := cardinality(missing) = 0 and r.id is null and not listed;
  return jsonb_build_object('eligible', ok or not enforced, 'would_be_eligible', ok, 'enforced', enforced,
    'missing_agreements', to_jsonb(missing), 'restricted', r.id is not null or listed,
    'restriction', case when r.id is not null then r.kind when listed then 'restricted_list' end, 'restricted_until', r.ends_at);
end $$;
create or replace function public.legal_eligible(p_vendor text) returns boolean
language sql stable security definer set search_path = public as $$ select (public.legal_eligibility(p_vendor) ->> 'eligible')::boolean $$;

-- Server-side gate on job offers (assignment) and acceptance, whatever page or API asks.
create or replace function public.guard_legal_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text := public.line_vendor(new); e jsonb; problem text;
begin
  if v is null or new.status not in ('offered', 'accepted') or new.status is not distinct from old.status then return new; end if;
  e := public.legal_eligibility(v);
  if (e ->> 'restricted')::boolean then
    problem := case when new.status = 'offered' then 'This supplier''s account is restricted, so they can''t be offered jobs.'
                    else 'Your account is restricted, so you can''t accept jobs. Contact One Click.' end;
  elsif new.status = 'accepted' and jsonb_array_length(e -> 'missing_agreements') > 0 then
    problem := 'Sign One Click''s required agreements (Supplier studio → Agreements) before accepting a job: '
               || array_to_string(array(select jsonb_array_elements_text(e -> 'missing_agreements')), ', ') || '.';
  end if;
  if problem is null then return new; end if;
  if (e ->> 'enforced')::boolean then raise exception '%', problem; end if;
  perform public.legal_log('shadow_block', 'project_line', new.id, v, jsonb_build_object('status', new.status, 'would_block', problem));
  return new;
end $$;
drop trigger if exists project_lines_legal on public.project_lines;
create trigger project_lines_legal before update on public.project_lines for each row execute function public.guard_legal_line();

-- Restricted access: a job's address, map link and instructions stay hidden until the supplier has
-- signed and isn't restricted (with live enforcement on). Otherwise the same view as projects.sql.
create or replace function public.legal_access_ok(p_vendor text) returns boolean
language sql stable security definer set search_path = public as $$
  select not public.legal_enforced() or (
    cardinality(public.missing_agreements(p_vendor)) = 0 and (public.active_restriction(p_vendor)).id is null
    and not exists (select 1 from public.legal_flags where vendor_id = p_vendor and kind = 'restricted_list' and status = 'confirmed'));
$$;
create or replace view public.supplier_jobs as
select l.id, l.project_id, p.title as project_title, l.item_id, l.vendor_id, l.description, l.qty,
       l.starts_at, l.ends_at,
       case when public.legal_access_ok(public.line_vendor(l)) then l.address end as address,
       case when public.legal_access_ok(public.line_vendor(l)) then l.map_url end as map_url,
       case when public.legal_access_ok(public.line_vendor(l)) then l.instructions end as instructions,
       l.supplier_cost, l.status, l.offered_at, l.responded_at, l.decline_reason, l.created_at,
       not public.legal_access_ok(public.line_vendor(l)) as details_locked
from public.project_lines l
join public.projects p on p.id = l.project_id
where l.status <> 'draft' and public.line_vendor(l) = public.my_vendor_id();
grant select on public.supplier_jobs to authenticated;

-- ===================================================================================== --
-- 7. Non-circumvention incidents (OC-504)
-- ===================================================================================== --
create sequence if not exists public.incident_no start 1001;
create table if not exists public.circumvention_incidents (
  id text primary key default 'NCI-' || nextval('public.incident_no'),
  vendor_id text not null references public.vendors (id) on delete cascade,
  project_id text references public.projects (id) on delete set null,
  line_id text references public.project_lines (id) on delete set null,
  summary text not null check (char_length(summary) between 10 and 4000),   -- what happened; no client contact details
  status text not null default 'new' check (status in ('new', 'under_review', 'decided', 'closed')),
  assigned_to uuid,
  decision text check (decision in ('no_breach', 'breach_confirmed', 'insufficient_evidence')),
  decision_rationale text check (char_length(decision_rationale) <= 4000),
  decided_by uuid,
  decided_at timestamptz,
  reported_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status in ('decided', 'closed')) = (decision is not null))
);
create index if not exists circumvention_incidents_vendor_idx on public.circumvention_incidents (vendor_id, created_at);

create table if not exists public.incident_evidence (
  id text primary key default gen_random_uuid()::text,
  incident_id text not null references public.circumvention_incidents (id) on delete cascade,
  kind text not null check (kind in ('file', 'note', 'message_ref')),
  storage_path text check (char_length(storage_path) <= 300),   -- legal-docs bucket: incidents/<incident id>/<file>
  sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  note text check (char_length(note) <= 2000),
  added_by uuid,
  added_at timestamptz not null default now(),
  purged_at timestamptz,                                         -- removed under the retention rule; the hash stays
  check (kind <> 'file' or (storage_path is not null and sha256 is not null)),
  check (kind = 'file' or purged_at is not null or note is not null)
);
create index if not exists incident_evidence_incident_idx on public.incident_evidence (incident_id);

create or replace function public.guard_incident() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_staff() then raise exception 'Only One Click staff can report an incident.'; end if;
    new.status := 'new'; new.decision := null; new.decision_rationale := null; new.decided_by := null; new.decided_at := null;
    new.reported_by := auth.uid(); new.created_at := now(); new.updated_at := now();
    return new;
  end if;
  if tg_op = 'DELETE' then raise exception 'Incidents are kept.'; end if;
  if not public.is_legal() then raise exception 'Only the legal team can review incidents.'; end if;
  if (new.vendor_id, new.project_id, new.line_id, new.summary, new.reported_by, new.created_at)
     is distinct from (old.vendor_id, old.project_id, old.line_id, old.summary, old.reported_by, old.created_at) then
    raise exception 'The original report can''t be changed. Add evidence or a note instead.';
  end if;
  new.updated_at := now();
  if new.status is distinct from old.status then
    if not ((old.status = 'new' and new.status = 'under_review') or (old.status = 'under_review' and new.status = 'decided')
            or (old.status = 'decided' and new.status = 'closed')
            or (old.status in ('decided', 'closed') and new.status = 'under_review' and coalesce(current_setting('legal.reopen', true), '') = new.id)) then
      raise exception 'An incident moves new → under review → decided → closed; only an appeal reopens it.';
    end if;
    if new.status = 'decided' then
      if new.decision is null or char_length(coalesce(trim(new.decision_rationale), '')) < 20 then
        raise exception 'Record the decision and its reasons (at least 20 characters).';
      end if;
      new.decided_by := auth.uid(); new.decided_at := now();
    elsif new.status = 'under_review' and old.status <> 'new' then
      new.decision := null; new.decision_rationale := null; new.decided_by := null; new.decided_at := null;
    elsif new.status = 'closed' then
      new.decision := old.decision; new.decision_rationale := old.decision_rationale; new.decided_by := old.decided_by; new.decided_at := old.decided_at;
    end if;
  elsif (new.decision, new.decision_rationale, new.decided_by, new.decided_at) is distinct from (old.decision, old.decision_rationale, old.decided_by, old.decided_at) then
    raise exception 'A decision is recorded when the incident moves to decided.';
  end if;
  return new;
end $$;
drop trigger if exists circumvention_incidents_guard on public.circumvention_incidents;
create trigger circumvention_incidents_guard before insert or update or delete on public.circumvention_incidents for each row execute function public.guard_incident();

create or replace function public.audit_incident() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.legal_log('incident_reported', 'incident', new.id, new.vendor_id, jsonb_build_object('project', new.project_id, 'line', new.line_id));
  elsif new.status is distinct from old.status or new.assigned_to is distinct from old.assigned_to then
    perform public.legal_log('incident_' || new.status, 'incident', new.id, new.vendor_id,
      jsonb_build_object('from', old.status, 'to', new.status, 'decision', new.decision, 'rationale', new.decision_rationale, 'assigned_to', new.assigned_to));
  end if;
  return null;
end $$;
drop trigger if exists circumvention_incidents_audit on public.circumvention_incidents;
create trigger circumvention_incidents_audit after insert or update on public.circumvention_incidents for each row execute function public.audit_incident();

-- Evidence is added, never changed. The retention job may later mark it purged (keeping the hash).
create or replace function public.guard_evidence() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.circumvention_incidents where id = old.incident_id) then raise exception 'Evidence is kept.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' then
    if current_setting('legal.retention', true) = 'on' and old.purged_at is null and new.purged_at is not null and new.note is null
       and (new.incident_id, new.kind, new.storage_path, new.sha256, new.added_by, new.added_at)
           is not distinct from (old.incident_id, old.kind, old.storage_path, old.sha256, old.added_by, old.added_at) then
      return new;
    end if;
    raise exception 'Evidence can''t be changed. Add a new item.';
  end if;
  if not public.is_legal() then raise exception 'Only the legal team can add evidence.'; end if;
  if new.kind = 'file' and (new.storage_path is null or new.storage_path not like 'incidents/' || new.incident_id || '/%' or new.storage_path like '%..%') then
    raise exception 'Upload evidence files under incidents/%/', new.incident_id;
  end if;
  new.added_by := auth.uid(); new.added_at := now(); new.purged_at := null;
  perform public.legal_log('evidence_added', 'incident', new.incident_id, (select vendor_id from public.circumvention_incidents where id = new.incident_id),
                           jsonb_build_object('evidence', new.id, 'kind', new.kind, 'sha256', new.sha256));
  return new;
end $$;
drop trigger if exists incident_evidence_guard on public.incident_evidence;
create trigger incident_evidence_guard before insert or update or delete on public.incident_evidence for each row execute function public.guard_evidence();

-- Opening evidence goes through here so every access is on the record. It returns the storage path;
-- the page then asks storage for a link that expires (the bucket rule also limits it to legal).
create or replace function public.open_evidence(p_evidence text) returns text
language plpgsql security definer set search_path = public as $$
declare e public.incident_evidence;
begin
  if not public.is_legal() then raise exception 'Evidence not found.'; end if;
  select * into e from public.incident_evidence where id = p_evidence;
  if e.id is null or e.purged_at is not null then raise exception 'Evidence not found.'; end if;
  perform public.legal_log('evidence_opened', 'incident', e.incident_id, (select vendor_id from public.circumvention_incidents where id = e.incident_id),
                           jsonb_build_object('evidence', e.id));
  return coalesce(e.storage_path, e.note);
end $$;

-- ===================================================================================== --
-- 8. Penalty terms and decisions (OC-505)
-- ===================================================================================== --
create table if not exists public.penalty_terms (
  id text primary key default gen_random_uuid()::text,
  code text not null unique check (code ~ '^[A-Z0-9-]{2,20}$'),
  title text not null check (char_length(title) between 3 and 140),
  description text not null check (char_length(description) between 10 and 4000),
  kind text not null check (kind in ('warning', 'fee', 'suspension', 'termination')),
  amount numeric check (amount is null or (amount > 0 and amount < 10000000)),
  currency text not null default 'SAR' check (currency ~ '^[A-Z]{3}$'),
  suspension_days integer check (suspension_days is null or suspension_days between 1 and 3650),
  status text not null default 'draft' check (status in ('draft', 'legal_approved', 'retired')),
  legal_approval_ref text check (char_length(legal_approval_ref) <= 300),
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.guard_penalty_term() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can change penalty terms.'; end if;
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then raise exception 'An approved penalty term can''t be deleted. Retire it.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.status = 'legal_approved' then
    if new.status <> 'retired' or (new.code, new.title, new.description, new.kind, new.amount, new.currency, new.suspension_days, new.legal_approval_ref)
       is distinct from (old.code, old.title, old.description, old.kind, old.amount, old.currency, old.suspension_days, old.legal_approval_ref) then
      raise exception 'An approved penalty term can''t be changed. Retire it and add a new one.';
    end if;
    new.approved_by := old.approved_by; new.approved_at := old.approved_at;
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'retired' then raise exception 'A retired penalty term can''t be changed.'; end if;
  if new.status = 'legal_approved' then
    if char_length(coalesce(trim(new.legal_approval_ref), '')) < 5 then raise exception 'Record legal''s approval (reference and date) for this penalty term.'; end if;
    if new.description ~* '\[PLACEHOLDER' then raise exception 'Replace the placeholder wording with legal''s approved text.'; end if;
    if new.kind = 'fee' and new.amount is null then raise exception 'A fee needs its approved amount.'; end if;
    if new.kind = 'suspension' and new.suspension_days is null then raise exception 'A suspension needs its approved length in days.'; end if;
    new.approved_by := auth.uid(); new.approved_at := now();
  else
    new.approved_by := null; new.approved_at := null;
  end if;
  return new;
end $$;
drop trigger if exists penalty_terms_guard on public.penalty_terms;
create trigger penalty_terms_guard before insert or update or delete on public.penalty_terms for each row execute function public.guard_penalty_term();

create or replace function public.audit_penalty_term() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    perform public.legal_log('penalty_term_' || new.status, 'penalty_term', new.id, null, jsonb_build_object('code', new.code, 'approval_ref', new.legal_approval_ref));
  end if;
  return null;
end $$;
drop trigger if exists penalty_terms_audit on public.penalty_terms;
create trigger penalty_terms_audit after insert or update on public.penalty_terms for each row execute function public.audit_penalty_term();

-- PLACEHOLDER penalty terms (draft). No amounts or lengths: legal sets them when approving.
alter table public.penalty_terms disable trigger penalty_terms_guard;
insert into public.penalty_terms (id, code, title, description, kind) values
  ('PT-warning', 'NC-WARNING', 'Formal warning', '[PLACEHOLDER — legal wording pending for a formal warning after a confirmed non-circumvention breach.]', 'warning'),
  ('PT-fee', 'NC-FEE', 'Contractual fee', '[PLACEHOLDER — legal wording and amount pending. No fee may be charged until legal approves the term and its amount.]', 'fee'),
  ('PT-suspension', 'NC-SUSPEND', 'Temporary suspension', '[PLACEHOLDER — legal wording and length pending for a temporary suspension.]', 'suspension'),
  ('PT-termination', 'NC-TERMINATE', 'Termination', '[PLACEHOLDER — legal wording pending for termination of the supplier agreement.]', 'termination')
on conflict (id) do nothing;
alter table public.penalty_terms enable trigger penalty_terms_guard;

create table if not exists public.penalty_decisions (
  id text primary key default 'PEN-' || substr(gen_random_uuid()::text, 1, 8),
  incident_id text not null references public.circumvention_incidents (id) on delete restrict,
  vendor_id text not null references public.vendors (id) on delete cascade,
  term_id text not null references public.penalty_terms (id),
  rationale text not null check (char_length(rationale) between 20 and 4000),
  decision_doc text not null check (char_length(decision_doc) between 3 and 300),   -- the documented decision (file path or reference)
  status text not null default 'proposed' check (status in ('proposed', 'approved', 'rejected', 'enforced', 'overturned')),
  decided_by uuid,
  decided_at timestamptz not null default now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 2000),
  enforced_by uuid,
  enforced_at timestamptz,
  restriction_id text references public.account_restrictions (id) on delete set null
);
create index if not exists penalty_decisions_vendor_idx on public.penalty_decisions (vendor_id, decided_at);

create or replace function public.guard_penalty_decision() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then raise exception 'Penalty decisions are kept.'; end if;
  if (new.incident_id, new.vendor_id, new.term_id, new.rationale, new.decision_doc, new.decided_by, new.decided_at)
     is distinct from (old.incident_id, old.vendor_id, old.term_id, old.rationale, old.decision_doc, old.decided_by, old.decided_at) then
    raise exception 'A penalty decision can''t be edited.';
  end if;
  return new;
end $$;
drop trigger if exists penalty_decisions_guard on public.penalty_decisions;
create trigger penalty_decisions_guard before update or delete on public.penalty_decisions for each row execute function public.guard_penalty_decision();

create or replace function public.propose_penalty(p_incident text, p_term text, p_rationale text, p_decision_doc text) returns text
language plpgsql security definer set search_path = public as $$
declare i public.circumvention_incidents; t public.penalty_terms; new_id text;
begin
  if not public.is_legal() then raise exception 'Only the legal team can propose a penalty.'; end if;
  select * into i from public.circumvention_incidents where id = p_incident;
  if i.id is null then raise exception 'Incident not found.'; end if;
  if i.status not in ('decided', 'closed') or i.decision is distinct from 'breach_confirmed' then
    raise exception 'A penalty needs an incident decided as a confirmed breach.';
  end if;
  select * into t from public.penalty_terms where id = p_term;
  if t.id is null or t.status <> 'legal_approved' then raise exception 'Use a penalty term legal has approved.'; end if;
  insert into public.penalty_decisions (incident_id, vendor_id, term_id, rationale, decision_doc, decided_by)
  values (p_incident, i.vendor_id, p_term, trim(p_rationale), trim(p_decision_doc), auth.uid()) returning id into new_id;
  perform public.legal_log('penalty_proposed', 'penalty', new_id, i.vendor_id, jsonb_build_object('incident', p_incident, 'term', t.code, 'decision_doc', trim(p_decision_doc)));
  return new_id;
end $$;

-- A second person reviews: a legal approver or admin who didn't propose it.
create or replace function public.review_penalty(p_penalty text, p_approve boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare d public.penalty_decisions;
begin
  if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can review a penalty.'; end if;
  select * into d from public.penalty_decisions where id = p_penalty;
  if d.id is null or d.status <> 'proposed' then raise exception 'This penalty isn''t waiting for review.'; end if;
  if d.decided_by is not distinct from auth.uid() then raise exception 'Someone other than the person who proposed it must review it.'; end if;
  if char_length(coalesce(trim(p_note), '')) < 10 then raise exception 'Add a review note (at least 10 characters).'; end if;
  update public.penalty_decisions set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(), reviewed_at = now(), review_note = left(trim(p_note), 2000) where id = p_penalty;
  perform public.legal_log(case when p_approve then 'penalty_approved' else 'penalty_rejected' end, 'penalty', p_penalty, d.vendor_id, jsonb_build_object('note', left(trim(p_note), 2000)));
end $$;

-- Enforcement: only an approved, reviewed decision, only with live enforcement on. A suspension or
-- termination becomes an account restriction. No money is moved here; a fee is recorded for finance.
create or replace function public.enforce_penalty(p_penalty text) returns void
language plpgsql security definer set search_path = public as $$
declare d public.penalty_decisions; t public.penalty_terms; rid text;
begin
  if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can enforce a penalty.'; end if;
  if not public.legal_enforced() then raise exception 'Live enforcement is off until legal approves it.'; end if;
  select * into d from public.penalty_decisions where id = p_penalty;
  if d.id is null or d.status <> 'approved' or d.reviewed_by is null then raise exception 'Only a reviewed and approved penalty can be enforced.'; end if;
  select * into t from public.penalty_terms where id = d.term_id;
  if t.status <> 'legal_approved' then raise exception 'That penalty term is no longer approved.'; end if;
  if t.kind in ('suspension', 'termination') then
    insert into public.account_restrictions (vendor_id, kind, reason, decision_ref, penalty_id, starts_at, ends_at)
    values (d.vendor_id, t.kind, left('Penalty ' || t.code || ' for incident ' || d.incident_id || ': ' || d.rationale, 1000), d.decision_doc, d.id,
            now(), case when t.kind = 'suspension' then now() + make_interval(days => t.suspension_days) end)
    returning id into rid;
  end if;
  update public.penalty_decisions set status = 'enforced', enforced_by = auth.uid(), enforced_at = now(), restriction_id = rid where id = p_penalty;
  perform public.legal_log('penalty_enforced', 'penalty', p_penalty, d.vendor_id, jsonb_build_object('term', t.code, 'restriction', rid, 'amount', t.amount, 'currency', t.currency));
end $$;

-- ===================================================================================== --
-- 9. Appeals and corrections (OC-508)
-- ===================================================================================== --
create table if not exists public.legal_appeals (
  id text primary key default 'APL-' || substr(gen_random_uuid()::text, 1, 8),
  vendor_id text not null references public.vendors (id) on delete cascade,
  subject_type text not null check (subject_type in ('restriction', 'penalty', 'incident', 'flag')),
  subject_id text not null,
  statement text not null check (char_length(statement) between 20 and 4000),
  status text not null default 'open' check (status in ('open', 'upheld', 'overturned', 'corrected')),
  filed_by uuid,
  filed_at timestamptz not null default now(),
  resolved_by uuid,
  resolved_at timestamptz,
  resolution text check (char_length(resolution) <= 4000)
);
create unique index if not exists legal_appeals_open_once on public.legal_appeals (subject_type, subject_id) where status = 'open';

-- Who made the original decision (they can't decide the appeal).
create or replace function public.original_deciders(p_type text, p_id text) returns uuid[]
language sql stable security definer set search_path = public as $$
  select case p_type
    when 'restriction' then array(select unnest(array[r.created_by, d.decided_by, d.reviewed_by]) from public.account_restrictions r
                                  left join public.penalty_decisions d on d.id = r.penalty_id where r.id = p_id)
    when 'penalty' then (select array[decided_by, reviewed_by] from public.penalty_decisions where id = p_id)
    when 'incident' then (select array[decided_by] from public.circumvention_incidents where id = p_id)
    when 'flag' then (select array[reviewed_by] from public.legal_flags where id = p_id) end;
$$;
create or replace function public.subject_vendor(p_type text, p_id text) returns text
language sql stable security definer set search_path = public as $$
  select case p_type
    when 'restriction' then (select vendor_id from public.account_restrictions where id = p_id)
    when 'penalty' then (select vendor_id from public.penalty_decisions where id = p_id and status in ('approved', 'enforced'))
    when 'incident' then (select vendor_id from public.circumvention_incidents where id = p_id and status in ('decided', 'closed'))
    when 'flag' then (select vendor_id from public.legal_flags where id = p_id) end;
$$;

-- A supplier appeals a decision about them or asks for a correction. A suspended or terminated
-- supplier is signed out, so staff can also file for them (naming the supplier).
create or replace function public.file_appeal(p_type text, p_id text, p_statement text, p_vendor text default null) returns text
language plpgsql security definer set search_path = public as $$
declare v text := public.subject_vendor(p_type, p_id); new_id text;
begin
  if v is null or not (coalesce(v = public.my_vendor_id(), false) or (public.is_staff() and coalesce(p_vendor = v, false))) then raise exception 'Nothing to appeal.'; end if;
  if p_type = 'flag' and not public.is_staff() then raise exception 'Nothing to appeal.'; end if;     -- suppliers never see flags
  insert into public.legal_appeals (vendor_id, subject_type, subject_id, statement, filed_by)
  values (v, p_type, p_id, trim(p_statement), auth.uid()) returning id into new_id;
  perform public.legal_log('appeal_filed', p_type, p_id, v, jsonb_build_object('appeal', new_id));
  return new_id;
end $$;

create or replace function public.resolve_appeal(p_appeal text, p_outcome text, p_resolution text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.legal_appeals; note text;
begin
  if not public.is_legal_approver() then raise exception 'Only a legal approver or an admin can decide an appeal.'; end if;
  select * into a from public.legal_appeals where id = p_appeal;
  if a.id is null or a.status <> 'open' then raise exception 'This appeal isn''t open.'; end if;
  if p_outcome not in ('upheld', 'overturned', 'corrected') then raise exception 'Uphold, overturn or correct.'; end if;
  if auth.uid() = any(public.original_deciders(a.subject_type, a.subject_id)) then
    raise exception 'Someone other than the original decision-makers must decide the appeal.';
  end if;
  if char_length(coalesce(trim(p_resolution), '')) < 20 then raise exception 'Explain the outcome (at least 20 characters).'; end if;
  note := left('Appeal ' || a.id || ': ' || trim(p_resolution), 1000);
  if p_outcome in ('overturned', 'corrected') then
    if a.subject_type = 'restriction' then
      update public.account_restrictions set lifted_at = now(), lifted_by = auth.uid(), lift_reason = note where id = a.subject_id and lifted_at is null;
    elsif a.subject_type = 'penalty' then
      update public.penalty_decisions set status = 'overturned' where id = a.subject_id;
      update public.account_restrictions set lifted_at = now(), lifted_by = auth.uid(), lift_reason = note where penalty_id = a.subject_id and lifted_at is null;
    elsif a.subject_type = 'incident' then
      perform set_config('legal.reopen', a.subject_id, true);
      update public.circumvention_incidents set status = 'under_review' where id = a.subject_id;
      perform set_config('legal.reopen', '', true);
    elsif a.subject_type = 'flag' then
      update public.legal_flags set status = 'cleared', reviewed_by = auth.uid(), reviewed_at = now(), review_note = note where id = a.subject_id;
    end if;
  end if;
  update public.legal_appeals set status = p_outcome, resolved_by = auth.uid(), resolved_at = now(), resolution = left(trim(p_resolution), 4000) where id = p_appeal;
  perform public.legal_log('appeal_' || p_outcome, a.subject_type, a.subject_id, a.vendor_id, jsonb_build_object('appeal', a.id));
end $$;

-- What a supplier may see about themselves: restrictions, penalties, decided incidents and appeals,
-- without evidence, reporters, reviewers or matched accounts.
drop view if exists public.supplier_legal_cases;
create view public.supplier_legal_cases as
select 'restriction'::text as subject_type, r.id as subject_id, r.kind as what, r.reason as detail, r.starts_at as since, r.ends_at as until,
       case when r.lifted_at is not null then 'lifted' when public.legal_enforced() then 'in_force' else 'recorded' end as state
from public.account_restrictions r where r.vendor_id = public.my_vendor_id()
union all
select 'penalty', d.id, t.title, d.rationale, d.decided_at, null, d.status
from public.penalty_decisions d join public.penalty_terms t on t.id = d.term_id
where d.vendor_id = public.my_vendor_id() and d.status in ('approved', 'enforced', 'overturned')
union all
select 'incident', i.id, i.decision, i.decision_rationale, i.decided_at, null, i.status
from public.circumvention_incidents i where i.vendor_id = public.my_vendor_id() and i.status in ('decided', 'closed')
union all
select 'appeal', a.id, a.subject_type || ' ' || a.subject_id, a.resolution, a.filed_at, a.resolved_at, a.status
from public.legal_appeals a where a.vendor_id = public.my_vendor_id();
grant select on public.supplier_legal_cases to authenticated;

-- ===================================================================================== --
-- 10. Privacy-safe retention (OC-508)
-- ===================================================================================== --
-- Removes raw device/IP signals not seen for raw_signal_days, the evidence of incidents closed for
-- longer than closed_evidence_days (the record and the file's hash stay; the files are returned so
-- they can be deleted from storage), expired restricted-list entries, and audit entries older than
-- audit_days. Signature records are contract evidence and are kept with the contract.
create or replace function public.legal_retention_purge() returns jsonb
language plpgsql security definer set search_path = public as $$
declare s public.legal_settings; n_sig integer; n_ev integer; n_list integer; n_audit integer; files text[];
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'Only an admin can run the retention job.'; end if;
  select * into s from public.legal_settings where id = 1;
  delete from public.identity_signals where public.signal_strength(kind) = 'risk' and last_seen_at < now() - make_interval(days => s.raw_signal_days);
  get diagnostics n_sig = row_count;
  perform set_config('legal.retention', 'on', true);
  with gone as (
    update public.incident_evidence e set purged_at = now(), note = null
    where e.purged_at is null and exists (select 1 from public.circumvention_incidents i where i.id = e.incident_id and i.status = 'closed'
                                          and i.updated_at < now() - make_interval(days => s.closed_evidence_days))
    returning storage_path)
  select count(*), coalesce(array_agg(storage_path) filter (where storage_path is not null), '{}') into n_ev, files from gone;
  perform set_config('legal.retention', '', true);
  delete from public.restricted_identities where expires_at is not null and expires_at < now();
  get diagnostics n_list = row_count;
  delete from public.legal_audit where at < now() - make_interval(days => s.audit_days);
  get diagnostics n_audit = row_count;
  perform public.legal_log('retention_purge', 'settings', '1', null,
    jsonb_build_object('risk_signals', n_sig, 'evidence', n_ev, 'restricted_list', n_list, 'audit', n_audit));
  return jsonb_build_object('risk_signals', n_sig, 'evidence', n_ev, 'restricted_list', n_list, 'audit', n_audit, 'storage_files_to_delete', to_jsonb(files));
end $$;

create or replace function public.set_legal_retention(p_raw_signal_days integer, p_closed_evidence_days integer, p_audit_days integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can change retention periods.'; end if;
  update public.legal_settings set raw_signal_days = p_raw_signal_days, closed_evidence_days = p_closed_evidence_days,
         audit_days = p_audit_days, updated_at = now() where id = 1;
  perform public.legal_log('retention_changed', 'settings', '1', null,
    jsonb_build_object('raw_signal_days', p_raw_signal_days, 'closed_evidence_days', p_closed_evidence_days, 'audit_days', p_audit_days));
end $$;

-- Hourly maintenance (restrictions that start later, retention), if pg_cron is switched on.
create or replace function public.legal_maintenance() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.apply_restriction_bans();
  perform public.legal_retention_purge();
end $$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'one-click-legal';
    perform cron.schedule('one-click-legal', '17 * * * *', 'select public.legal_maintenance()');
  end if;
end $$;

-- ===================================================================================== --
-- 11. The live-enforcement switch
-- ===================================================================================== --
create or replace function public.legal_readiness() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'enforcement_live', public.legal_enforced(),
    'approved_jurisdictions', coalesce((select jsonb_agg(code order by code) from public.legal_jurisdictions where approved), '[]'::jsonb),
    'unpublished_required', coalesce((
      select jsonb_agg(distinct r.kind || ' / ' || coalesce(r.provider_type, 'all types') || ' / ' || r.jurisdiction)
      from public.agreement_requirements r
      join public.legal_jurisdictions j on j.code = r.jurisdiction and j.approved
      where not exists (select 1 from public.agreements a where a.kind = r.kind and a.jurisdiction = r.jurisdiction and a.published_at is not null
                          and (a.provider_type is null or a.provider_type is not distinct from r.provider_type))), '[]'::jsonb),
    'approved_penalty_terms', (select count(*) from public.penalty_terms where status = 'legal_approved'),
    'suppliers_missing_agreements', (select count(*) from public.vendors v where v.status = 'Active' and cardinality(public.missing_agreements(v.id)) > 0),
    'shadow_blocks_30_days', (select count(*) from public.legal_audit where action = 'shadow_block' and at > now() - interval '30 days'));
$$;

-- Only an admin, only with legal's written approval reference, and only once a jurisdiction is
-- approved and every required agreement there has a published version (otherwise nobody could work).
create or replace function public.set_legal_enforcement(p_live boolean, p_approval_ref text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'Only an admin can change live enforcement.'; end if;
  if p_live then
    if char_length(coalesce(trim(p_approval_ref), '')) < 5 then
      raise exception 'Record legal''s written approval (reference and date) before switching on live enforcement.';
    end if;
    r := public.legal_readiness();
    if jsonb_array_length(r -> 'approved_jurisdictions') = 0 then raise exception 'Legal hasn''t approved any jurisdiction yet.'; end if;
    if jsonb_array_length(r -> 'unpublished_required') > 0 then
      raise exception 'Publish the required agreements first: %', r -> 'unpublished_required';
    end if;
    update public.legal_settings set enforcement_live = true, approval_ref = left(trim(p_approval_ref), 300),
           approved_by = auth.uid(), approved_at = now(), updated_at = now() where id = 1;
  else
    update public.legal_settings set enforcement_live = false, updated_at = now() where id = 1;
  end if;
  perform public.legal_log(case when p_live then 'enforcement_on' else 'enforcement_off' end, 'settings', '1', null,
                           jsonb_build_object('approval_ref', left(trim(p_approval_ref), 300)));
  if p_live then perform public.apply_restriction_bans(); end if;
end $$;

-- ===================================================================================== --
-- 12. Who can call what
-- ===================================================================================== --
-- Internal helpers: nobody calls them through the API.
revoke execute on function public.legal_log(text, text, text, text, jsonb), public.guard_legal_audit(), public.guard_jurisdiction(),
  public.guard_agreement_legal(), public.guard_acceptance(), public.guard_acceptance_change(), public.request_ip(),
  public.apply_restriction_bans(), public.clear_restriction_ban(text), public.guard_restriction(), public.after_restriction(),
  public.signal_hash(text, text), public.screen_vendor(text), public.store_signals(text, jsonb, text), public.capture_vendor_signals(),
  public.guard_legal_line(), public.guard_incident(), public.audit_incident(), public.guard_evidence(),
  public.guard_penalty_term(), public.audit_penalty_term(), public.guard_penalty_decision(),
  public.legal_maintenance(), public.original_deciders(text, text), public.subject_vendor(text, text),
  public.missing_agreements(text), public.required_agreement_kinds(text), public.active_restriction(text),
  public.vendor_jurisdiction(text), public.vendor_provider_type(text)
from public, anon, authenticated;
-- Signed-in calls; each checks who is asking.
revoke execute on function public.is_legal(), public.is_legal_approver(), public.legal_enforced(), public.agreement_hash(text, text),
  public.current_agreement_for(text, text), public.sign_agreement(text, text, text, text), public.accept_agreement(text, text, text),
  public.attach_signed_pdf(text, text, text), public.open_signed_pdf(text), public.reinstate(text, text),
  public.record_identity_signals(text, jsonb), public.record_sign_in_signals(text), public.restrict_identities(text, text, text, timestamptz),
  public.review_flag(text, text, text), public.legal_eligibility(text), public.legal_eligible(text), public.legal_access_ok(text),
  public.open_evidence(text), public.propose_penalty(text, text, text, text), public.review_penalty(text, boolean, text),
  public.enforce_penalty(text), public.file_appeal(text, text, text, text), public.resolve_appeal(text, text, text),
  public.legal_retention_purge(), public.set_legal_retention(integer, integer, integer), public.legal_readiness(),
  public.set_legal_enforcement(boolean, text)
from public, anon;
grant execute on function public.is_legal(), public.is_legal_approver(), public.legal_enforced(), public.agreement_hash(text, text),
  public.current_agreement_for(text, text), public.sign_agreement(text, text, text, text), public.accept_agreement(text, text, text),
  public.attach_signed_pdf(text, text, text), public.open_signed_pdf(text), public.reinstate(text, text),
  public.record_identity_signals(text, jsonb), public.record_sign_in_signals(text), public.restrict_identities(text, text, text, timestamptz),
  public.review_flag(text, text, text), public.legal_eligibility(text), public.legal_eligible(text), public.legal_access_ok(text),
  public.open_evidence(text), public.propose_penalty(text, text, text, text), public.review_penalty(text, boolean, text),
  public.enforce_penalty(text), public.file_appeal(text, text, text, text), public.resolve_appeal(text, text, text),
  public.legal_retention_purge(), public.set_legal_retention(integer, integer, integer), public.legal_readiness(),
  public.set_legal_enforcement(boolean, text)
to authenticated;
grant execute on function public.current_agreement(text) to authenticated;

-- ===================================================================================== --
-- 13. Row level security: the legal team reads; every change goes through the rules above
-- ===================================================================================== --
alter table public.legal_team enable row level security;
alter table public.legal_settings enable row level security;
alter table public.legal_audit enable row level security;
alter table public.legal_jurisdictions enable row level security;
alter table public.vendor_legal_profile enable row level security;
alter table public.agreement_requirements enable row level security;
alter table public.account_restrictions enable row level security;
alter table public.legal_secrets enable row level security;
alter table public.identity_signals enable row level security;
alter table public.restricted_identities enable row level security;
alter table public.legal_flags enable row level security;
alter table public.circumvention_incidents enable row level security;
alter table public.incident_evidence enable row level security;
alter table public.penalty_terms enable row level security;
alter table public.penalty_decisions enable row level security;
alter table public.legal_appeals enable row level security;
revoke all on public.legal_secrets from anon, authenticated;
revoke update, delete, truncate on public.legal_audit from anon, authenticated;
revoke all on public.legal_audit, public.identity_signals, public.restricted_identities, public.legal_flags,
              public.circumvention_incidents, public.incident_evidence, public.penalty_terms, public.penalty_decisions,
              public.legal_appeals, public.account_restrictions, public.legal_team, public.legal_settings from anon;

drop policy if exists "admin manage" on public.legal_team;
create policy "admin manage" on public.legal_team for all using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "member reads self" on public.legal_team;
create policy "member reads self" on public.legal_team for select using (user_id = (select auth.uid()));

drop policy if exists "staff read" on public.legal_settings;
create policy "staff read" on public.legal_settings for select using ((select public.is_staff()));
-- No update policy: the switch and retention change only through their functions.

drop policy if exists "legal read" on public.legal_audit;
create policy "legal read" on public.legal_audit for select using ((select public.is_legal()));

drop policy if exists "staff read" on public.legal_jurisdictions;
create policy "staff read" on public.legal_jurisdictions for select using ((select public.is_staff()));
drop policy if exists "approver manage" on public.legal_jurisdictions;
create policy "approver manage" on public.legal_jurisdictions for all using ((select public.is_legal_approver())) with check ((select public.is_legal_approver()));

drop policy if exists "staff manage" on public.vendor_legal_profile;
create policy "staff manage" on public.vendor_legal_profile for all using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "supplier read own" on public.vendor_legal_profile;
create policy "supplier read own" on public.vendor_legal_profile for select using (vendor_id = (select public.my_vendor_id()));

drop policy if exists "staff read" on public.agreement_requirements;
create policy "staff read" on public.agreement_requirements for select using ((select public.is_staff()));
drop policy if exists "approver manage" on public.agreement_requirements;
create policy "approver manage" on public.agreement_requirements for all using ((select public.is_legal_approver())) with check ((select public.is_legal_approver()));
drop policy if exists "suppliers read" on public.agreement_requirements;
create policy "suppliers read" on public.agreement_requirements for select to authenticated using ((select public.my_vendor_id()) is not null);

-- Suppliers read the published NDA and non-circumvention agreement as well as the supplier terms.
drop policy if exists "suppliers read published terms" on public.agreements;
create policy "suppliers read published terms" on public.agreements for select to authenticated
  using (kind in ('supplier_terms', 'nda', 'non_circumvention') and published_at is not null);

drop policy if exists "legal read" on public.account_restrictions;
create policy "legal read" on public.account_restrictions for select using ((select public.is_legal()));
drop policy if exists "approver create" on public.account_restrictions;
create policy "approver create" on public.account_restrictions for insert with check ((select public.is_legal_approver()));

drop policy if exists "legal read" on public.identity_signals;
create policy "legal read" on public.identity_signals for select using ((select public.is_legal()));
drop policy if exists "legal read" on public.restricted_identities;
create policy "legal read" on public.restricted_identities for select using ((select public.is_legal()));
drop policy if exists "legal read" on public.legal_flags;
create policy "legal read" on public.legal_flags for select using ((select public.is_legal()));

drop policy if exists "legal read" on public.circumvention_incidents;
create policy "legal read" on public.circumvention_incidents for select using ((select public.is_legal()));
drop policy if exists "reporter reads own" on public.circumvention_incidents;
create policy "reporter reads own" on public.circumvention_incidents for select using (reported_by = (select auth.uid()));
drop policy if exists "staff report" on public.circumvention_incidents;
create policy "staff report" on public.circumvention_incidents for insert with check ((select public.is_staff()));
drop policy if exists "legal review" on public.circumvention_incidents;
create policy "legal review" on public.circumvention_incidents for update using ((select public.is_legal())) with check ((select public.is_legal()));

drop policy if exists "legal read" on public.incident_evidence;
create policy "legal read" on public.incident_evidence for select using ((select public.is_legal()));
drop policy if exists "legal add" on public.incident_evidence;
create policy "legal add" on public.incident_evidence for insert with check ((select public.is_legal()));

drop policy if exists "legal read" on public.penalty_terms;
create policy "legal read" on public.penalty_terms for select using ((select public.is_legal()));
drop policy if exists "approver manage" on public.penalty_terms;
create policy "approver manage" on public.penalty_terms for all using ((select public.is_legal_approver())) with check ((select public.is_legal_approver()));

drop policy if exists "legal read" on public.penalty_decisions;
create policy "legal read" on public.penalty_decisions for select using ((select public.is_legal()));

drop policy if exists "legal read" on public.legal_appeals;
create policy "legal read" on public.legal_appeals for select using ((select public.is_legal()));
drop policy if exists "supplier read own" on public.legal_appeals;
create policy "supplier read own" on public.legal_appeals for select using (vendor_id = (select public.my_vendor_id()));
