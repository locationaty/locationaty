-- One Click suppliers & production operations: QA checklist section 04 (OC-401 to OC-408).
-- Run once after payouts.sql, then run performance.sql once more (safe to run again).
--
-- What this adds, by checklist item:
--   OC-401  Identity documents are real files in a private bucket ("supplier-documents"), kept as
--           numbered versions that can't be edited or deleted. Each supplier has a review status
--           (submitted → changes requested / approved / rejected / revoked) with who decided, when
--           and why. Approving needs the category's required documents on file. The existing
--           Verify button keeps working and leaves the same record.
--   OC-402  A supplier must be active, verified and not suspended to be offered a job or to accept
--           one (or a booking request), and must have accepted the current supplier terms to
--           accept. Booking requests for paused or suspended suppliers are refused. Suppliers can
--           only answer a request, not rewrite it.
--   OC-403  A job that has been offered can't be quietly moved to another supplier: reassign_job()
--   OC-408  closes the original (kept, with its messages, files and history) and creates a linked
--           replacement. The original supplier is told. Declines and supplier messages are routed
--           to the project's owner as Ops alerts.
--   OC-404  Job states only move forward (draft → offered → accepted → completed, with declined
--           and cancelled), new jobs start as drafts, server timestamps can't be rewritten, a job
--           can't change project, and a job with history can't be deleted. Every state change and
--           every change to a confirmed job's cost, time or place is logged in job_events.
--   OC-405  Job files: suppliers upload deliverables to the job's private folder, each upload is
--           a new version, One Click asks for a revision (with a note) or gives final approval,
--           and nothing can be overwritten or deleted. Only staff and the job's supplier can open
--           them (same private bucket and rules as check-in photos).
--   OC-406  Changes to a confirmed job's cost, schedule or place are logged with old and new
--           values; the supplier is told when the time or place changes.

-- =====================================================================================
-- Shared: new notification and alert kinds
-- =====================================================================================
-- Each kind list keeps whatever kinds other files have added (bookings.sql adds 'job_change', for
-- example), so the files can run in any order and re-running this one never drops a kind.
create or replace function pg_temp.add_kinds(p_table regclass, p_name text, p_add text[]) returns text[]
language plpgsql as $$
declare d text; k text[];
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname = p_name and conrelid = p_table;
  select coalesce(array_agg(distinct x order by x), '{}') into k
    from (select (regexp_matches(coalesce(d, ''), '''([a-z_]+)''', 'g'))[1] as x union select unnest(p_add)) v;
  return k;
end $$;

do $$
declare k text[];
begin
  k := pg_temp.add_kinds('public.notifications', 'notifications_kind_check', array['job_offer', 'reminder', 'availability_check', 'addon', 'message', 'job_update', 'review']);
  execute 'alter table public.notifications drop constraint if exists notifications_kind_check';
  execute format('alter table public.notifications add constraint notifications_kind_check check (kind = any (%L::text[]))', k);
  -- Review results are about the supplier's account, not a job.
  k := pg_temp.add_kinds('public.notifications', 'notifications_job_kinds', array['availability_check', 'review']);
  execute 'alter table public.notifications drop constraint if exists notifications_job_kinds';
  execute format('alter table public.notifications add constraint notifications_job_kinds check (kind = any (%L::text[]) or line_id is not null)', k);
  k := pg_temp.add_kinds('public.ops_alerts', 'ops_alerts_kind_check', array['late', 'absent', 'damage', 'declined', 'message']);
  execute 'alter table public.ops_alerts drop constraint if exists ops_alerts_kind_check';
  execute format('alter table public.ops_alerts add constraint ops_alerts_kind_check check (kind = any (%L::text[]))', k);
end $$;

-- At most one open "declined" and one open "message" alert per job; a new one comes after it is handled.
create unique index if not exists ops_alerts_open_once on public.ops_alerts (line_id, kind) where kind in ('declined', 'message') and handled_at is null;

-- =====================================================================================
-- OC-401  Identity documents and supplier review
-- =====================================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('supplier-documents', 'supplier-documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Files are named <supplier id>/<anything>. Suppliers add to and read their own folder; staff read
-- (and may upload for a supplier). Nobody can overwrite or delete through the site.
drop policy if exists "supplier documents staff read" on storage.objects;
create policy "supplier documents staff read" on storage.objects for select to authenticated
  using (bucket_id = 'supplier-documents' and (select public.is_staff()));
drop policy if exists "supplier documents staff upload" on storage.objects;
create policy "supplier documents staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'supplier-documents' and (select public.is_staff()));
drop policy if exists "supplier documents own read" on storage.objects;
create policy "supplier documents own read" on storage.objects for select to authenticated
  using (bucket_id = 'supplier-documents' and (storage.foldername(name))[1] = (select public.my_vendor_id()));
drop policy if exists "supplier documents own upload" on storage.objects;
create policy "supplier documents own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'supplier-documents' and (storage.foldername(name))[1] = (select public.my_vendor_id()));

create table if not exists public.supplier_documents (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  doc_index integer not null check (doc_index between 0 and 20),       -- position in the category's list (js/market-data.js)
  label text not null check (char_length(label) between 2 and 120),
  version integer not null default 1,
  file_path text check (char_length(file_path) <= 300),                -- in the supplier-documents bucket
  note text check (char_length(note) <= 300),                          -- e.g. "Seen on WhatsApp 15 Dec" when there is no file
  uploaded_by uuid,
  recorded_by text references public.staff (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (vendor_id, doc_index, version),
  check (file_path is not null or note is not null)
);
create index if not exists supplier_documents_vendor_idx on public.supplier_documents (vendor_id, doc_index, version desc);

create table if not exists public.vendor_reviews (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  decision text not null check (decision in ('submitted', 'changes_requested', 'approved', 'rejected', 'revoked')),
  note text check (char_length(note) <= 1000),
  reviewed_by text references public.staff (id) on delete set null,    -- the staff member (null when the supplier submitted)
  reviewer_user uuid,                                                  -- the login that recorded it
  created_at timestamptz not null default now()
);
create index if not exists vendor_reviews_vendor_idx on public.vendor_reviews (vendor_id, created_at desc);

-- Which documents must be on file before a supplier is approved: the "Required" ones in
-- MARKET_ONBOARD (js/market-data.js). Self-listed people need one ID document of any kind.
create or replace function public.supplier_required_docs(p_cat text) returns integer[]
language sql immutable as $$ select case p_cat when 'vehicles' then array[0, 1] else array[0] end $$;

create or replace function public.supplier_missing_docs(p_vendor text) returns text
language plpgsql stable security definer set search_path = public as $$
declare v public.vendors; missing int[];
begin
  select * into v from public.vendors where id = p_vendor;
  if v.id is null then return 'supplier not found'; end if;
  if coalesce((v.data ->> 'individual')::boolean, false) then
    return case when exists (select 1 from public.supplier_documents where vendor_id = p_vendor) then null else 'an ID document' end;
  end if;
  select array_agg(i) into missing from unnest(public.supplier_required_docs(v.cat)) i
  where not exists (select 1 from public.supplier_documents d where d.vendor_id = p_vendor and d.doc_index = i);
  return case when missing is null then null
              else (select string_agg('document ' || (i + 1), ', ' order by i) from unnest(missing) i) end;
end $$;

create or replace function public.guard_supplier_document() returns trigger
language plpgsql security definer set search_path = public as $$
declare staff boolean := public.is_staff();
begin
  if tg_op <> 'INSERT' then raise exception 'Document versions can''t be changed or deleted. Upload a new version instead.'; end if;
  new.created_at := now();
  new.uploaded_by := auth.uid();
  new.recorded_by := public.my_staff_id();
  if not staff and new.vendor_id is distinct from public.my_vendor_id() then raise exception 'You can only add documents to your own account.'; end if;
  if not staff and new.file_path is null then raise exception 'Upload the document file.'; end if;
  if new.file_path is not null then
    if split_part(new.file_path, '/', 1) <> new.vendor_id then raise exception 'That file is in another supplier''s folder.'; end if;
    if not exists (select 1 from storage.objects where bucket_id = 'supplier-documents' and name = new.file_path) then
      raise exception 'Upload the file first.';
    end if;
  end if;
  perform pg_advisory_xact_lock(hashtext('supplier_documents:' || new.vendor_id || ':' || new.doc_index));
  select coalesce(max(version), 0) + 1 into new.version from public.supplier_documents where vendor_id = new.vendor_id and doc_index = new.doc_index;
  return new;
end $$;
drop trigger if exists supplier_documents_guard on public.supplier_documents;
create trigger supplier_documents_guard before insert or update or delete on public.supplier_documents for each row execute function public.guard_supplier_document();

create or replace function public.guard_vendor_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare missing text;
begin
  new.created_at := now();
  new.reviewer_user := auth.uid();
  new.reviewed_by := public.my_staff_id();
  new.note := nullif(trim(new.note), '');
  if new.decision = 'submitted' then
    if new.vendor_id is distinct from public.my_vendor_id() and not public.is_staff() then raise exception 'You can only submit your own account for review.'; end if;
    return new;
  end if;
  if not public.is_admin() then raise exception 'Only an admin can approve, reject or revoke a supplier.'; end if;
  if new.decision in ('changes_requested', 'rejected', 'revoked') and char_length(coalesce(new.note, '')) < 3 then
    raise exception 'Add a note for the supplier saying why.';
  end if;
  if new.decision = 'approved' and current_setting('oc.skip_doc_check', true) is distinct from '1' then
    missing := public.supplier_missing_docs(new.vendor_id);
    if missing is not null then raise exception 'Upload or record the required documents first (missing: %).', missing; end if;
  end if;
  return new;
end $$;
drop trigger if exists vendor_reviews_guard on public.vendor_reviews;
create trigger vendor_reviews_guard before insert on public.vendor_reviews for each row execute function public.guard_vendor_review();

-- A decision sets the supplier's verified mark and tells them.
create or replace function public.apply_vendor_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.decision = 'submitted' then return new; end if;
  perform set_config('oc.review_sync', '1', true);
  update public.vendors set verified = (new.decision = 'approved') where id = new.vendor_id and verified is distinct from (new.decision = 'approved');
  perform set_config('oc.review_sync', '', true);
  insert into public.notifications (vendor_id, kind, body)
  values (new.vendor_id, 'review', left(case new.decision
    when 'approved' then 'Your account is verified. You can now be booked for jobs.'
    when 'changes_requested' then 'One Click asks for changes before verifying your account: ' || coalesce(new.note, '')
    when 'rejected' then 'Your account was not approved: ' || coalesce(new.note, '')
    else 'Your verification was removed: ' || coalesce(new.note, '') end, 500));
  return new;
end $$;
drop trigger if exists vendor_reviews_apply on public.vendor_reviews;
create trigger vendor_reviews_apply after insert on public.vendor_reviews for each row execute function public.apply_vendor_review();

-- The Verify button in Ops → Marketplace (a direct change of "verified") leaves the same record.
create or replace function public.log_vendor_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if current_setting('oc.review_sync', true) = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if new.verified then
      perform set_config('oc.skip_doc_check', '1', true);
      insert into public.vendor_reviews (vendor_id, decision, note) values (new.id, 'approved', 'Added as verified by an admin');
      perform set_config('oc.skip_doc_check', '', true);
    end if;
  elsif new.verified is distinct from old.verified then
    perform set_config('oc.review_sync', '1', true);   -- don't update the supplier again from the review
    insert into public.vendor_reviews (vendor_id, decision, note)
    values (new.id, case when new.verified then 'approved' else 'revoked' end,
            case when new.verified then 'Verified from Ops → Marketplace' else 'Verification removed in Ops → Marketplace' end);
    perform set_config('oc.review_sync', '', true);
  end if;
  return new;
end $$;
drop trigger if exists vendors_review_log on public.vendors;
create trigger vendors_review_log after insert or update of verified on public.vendors for each row execute function public.log_vendor_verified();

-- Where each supplier stands. Reads as the caller: suppliers see their own row, admins all.
drop view if exists public.vendor_review_status;
create view public.vendor_review_status with (security_invoker = true) as
select v.id as vendor_id, v.verified,
       coalesce(r.decision, case when v.verified then 'approved' else 'not_submitted' end) as status,
       r.note, r.reviewed_by, r.created_at as reviewed_at,
       (select count(distinct doc_index) from public.supplier_documents d where d.vendor_id = v.id) as documents,
       public.supplier_missing_docs(v.id) as missing
from public.vendors v
left join lateral (select * from public.vendor_reviews x where x.vendor_id = v.id order by x.created_at desc, x.id desc limit 1) r on true;
grant select on public.vendor_review_status to authenticated;

create or replace function public.submit_for_review(p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_vendor_id() is null then raise exception 'Sign in as a supplier first.'; end if;
  insert into public.vendor_reviews (vendor_id, decision, note) values (public.my_vendor_id(), 'submitted', left(p_note, 1000));
end $$;
create or replace function public.review_supplier(p_vendor text, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_decision = 'submitted' then raise exception 'Pick a decision.'; end if;
  insert into public.vendor_reviews (vendor_id, decision, note) values (p_vendor, p_decision, left(p_note, 1000));
end $$;
grant execute on function public.submit_for_review(text), public.review_supplier(text, text, text), public.supplier_missing_docs(text) to authenticated;

alter table public.supplier_documents enable row level security;
alter table public.vendor_reviews enable row level security;
drop policy if exists "staff read" on public.supplier_documents;
create policy "staff read" on public.supplier_documents for select using ((select public.is_staff()));
drop policy if exists "own read" on public.supplier_documents;
create policy "own read" on public.supplier_documents for select using (vendor_id = (select public.my_vendor_id()));
drop policy if exists "staff or own add" on public.supplier_documents;
create policy "staff or own add" on public.supplier_documents for insert with check ((select public.is_staff()) or vendor_id = (select public.my_vendor_id()));
drop policy if exists "staff read" on public.vendor_reviews;
create policy "staff read" on public.vendor_reviews for select using ((select public.is_staff()));
drop policy if exists "own read" on public.vendor_reviews;
create policy "own read" on public.vendor_reviews for select using (vendor_id = (select public.my_vendor_id()));
drop policy if exists "staff or own add" on public.vendor_reviews;
create policy "staff or own add" on public.vendor_reviews for insert with check ((select public.is_staff()) or vendor_id = (select public.my_vendor_id()));
revoke update, delete on public.supplier_documents, public.vendor_reviews from anon, authenticated;

-- =====================================================================================
-- OC-402  Who can be booked
-- =====================================================================================
-- Null when the supplier may be offered a job (p_for 'offer') or accept one (p_for 'accept'),
-- otherwise the reason, in words Ops and the supplier can act on.
create or replace function public.supplier_ineligible(p_vendor text, p_for text default 'offer') returns text
language plpgsql stable security definer set search_path = public as $$
declare v public.vendors; cur text;
begin
  select * into v from public.vendors where id = p_vendor;
  if v.id is null then return 'Supplier not found.'; end if;
  if v.status <> 'Active' then return 'This supplier is paused (not active), so they can''t be booked.'; end if;
  if public.is_suspended(p_vendor) then return 'This supplier is suspended (6 reliability points or fewer). An admin can reinstate them.'; end if;
  if not v.verified then return 'This supplier isn''t verified yet. Check their documents in Ops → Marketplace first.'; end if;
  -- Agreements are section 05's: once legal.sql (with its own job gate) is loaded, it decides.
  if p_for = 'accept' and to_regprocedure('public.legal_eligibility(text)') is null then
    cur := public.current_agreement('supplier_terms');
    if cur is not null and not exists (select 1 from public.agreement_acceptances where agreement_id = cur and vendor_id = p_vendor) then
      return 'Accept One Click''s current supplier terms (Supplier studio → Agreements) before accepting a job.';
    end if;
  end if;
  return null;
end $$;
grant execute on function public.supplier_ineligible(text, text) to authenticated;

-- Booking requests from the public: only for suppliers who are active and not suspended.
create or replace function public.guard_request_supplier() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  select i.vendor_id into v from public.items i where i.id = new.item_id;
  if v is not null and (exists (select 1 from public.vendors where id = v and status <> 'Active') or public.is_suspended(v)) then
    raise exception 'This listing is not available right now.';
  end if;
  return new;
end $$;
drop trigger if exists requests_eligible on public.requests;
create trigger requests_eligible before insert on public.requests for each row execute function public.guard_request_supplier();

-- Answering a request: suppliers change only its status (anything else they send is quietly kept as
-- the client sent it, the same rule as bookings.sql); accepting needs an eligible supplier.
create or replace function public.guard_request_answer() returns trigger
language plpgsql security definer set search_path = public as $$
declare why text;
begin
  if not public.is_staff() then
    new.ref := old.ref; new.item_id := old.item_id; new.vendor_id := old.vendor_id; new.data := old.data; new.created_at := old.created_at;
  end if;
  if new.status = 'Accepted' and old.status is distinct from 'Accepted' then
    why := public.supplier_ineligible(new.vendor_id, 'accept');
    if why is not null then raise exception '%', why; end if;
  end if;
  return new;
end $$;
drop trigger if exists requests_answer on public.requests;
create trigger requests_answer before update on public.requests for each row execute function public.guard_request_answer();

-- =====================================================================================
-- OC-403 / OC-404 / OC-408  Job states, history and reassignment
-- =====================================================================================
alter table public.project_lines add column if not exists replaces_line text references public.project_lines (id) on delete set null;
alter table public.project_lines add column if not exists reassigned_to text references public.project_lines (id) on delete set null;
alter table public.project_lines add column if not exists cancel_reason text check (char_length(cancel_reason) <= 300);

create table if not exists public.job_events (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete cascade,   -- only never-offered drafts can be deleted
  project_id text not null,
  event text not null check (event in ('created', 'offered', 'accepted', 'declined', 'cancelled', 'completed', 'reassigned', 'changed')),
  from_status text,
  to_status text,
  vendor_id text,          -- the supplier the job was with at that moment (kept even if the job moves)
  item_id text,
  changes jsonb,           -- for "changed": { field: { "from": …, "to": … } }
  reason text,
  actor_staff text,
  actor_vendor text,
  actor_user uuid,
  at timestamptz not null default now()
);
create index if not exists job_events_line_idx on public.job_events (line_id, at);
create index if not exists job_events_vendor_idx on public.job_events (vendor_id, at);

-- States only move forward. Who, which project and the server's timestamps can't be rewritten.
create or replace function public.guard_line_flow() returns trigger
language plpgsql security definer set search_path = public as $$
declare allowed text[]; why text; v text := public.line_vendor(new);
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then raise exception 'A new job starts as a draft; offer it to the supplier from there.'; end if;
    new.offered_at := null; new.responded_at := null; new.created_at := now(); new.reassigned_to := null; new.cancel_reason := null;
    if new.replaces_line is not null and not exists (select 1 from public.project_lines where id = new.replaces_line and project_id = new.project_id) then
      raise exception 'A replacement must be for a job in the same project.';
    end if;
    return new;
  end if;
  new.created_at := old.created_at;
  new.replaces_line := old.replaces_line;
  if current_setting('oc.reassigning', true) is distinct from '1' then new.reassigned_to := old.reassigned_to; end if;
  if new.project_id is distinct from old.project_id then raise exception 'A job can''t be moved to another project. Cancel it and add it there.'; end if;
  if old.status <> 'draft' and (new.item_id is distinct from old.item_id or new.vendor_id is distinct from old.vendor_id or new.location_id is distinct from old.location_id) then
    raise exception 'This job has been offered, so its supplier can''t be changed here. Use Reassign: it keeps the original job on record.';
  end if;
  -- The server sets these on each move (guard_project_line); nobody writes them directly.
  new.offered_at := old.offered_at; new.responded_at := old.responded_at;
  if not (new.status = 'declined' and old.status is distinct from 'declined') then new.decline_reason := old.decline_reason; end if;
  if not (new.status = 'cancelled' and old.status is distinct from 'cancelled') then new.cancel_reason := old.cancel_reason; end if;
  if new.status is distinct from old.status then
    allowed := case old.status
      when 'draft' then array['offered', 'accepted', 'cancelled']
      when 'offered' then array['accepted', 'declined', 'cancelled']
      when 'declined' then array['offered', 'cancelled']
      when 'accepted' then array['completed', 'cancelled']
      else array[]::text[] end;
    if not new.status = any(allowed) then raise exception 'A job can''t go from % to %.', old.status, new.status; end if;
  end if;
  if v is not null and new.status in ('offered', 'accepted') and new.status is distinct from old.status then
    why := public.supplier_ineligible(v, case when new.status = 'offered' then 'offer' else 'accept' end);
    if why is not null then raise exception '%', why; end if;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_flow on public.project_lines;
create trigger project_lines_flow before insert or update on public.project_lines for each row execute function public.guard_line_flow();

create or replace function public.guard_line_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'draft' then
    raise exception 'This job has history (it was offered), so it can''t be deleted. Cancel it instead; it stays on record.';
  end if;
  return old;
end $$;
drop trigger if exists project_lines_keep on public.project_lines;
create trigger project_lines_keep before delete on public.project_lines for each row execute function public.guard_line_delete();

-- Log every move and every change to a confirmed job; tell the supplier what affects them.
create or replace function public.log_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare staff text := public.my_staff_id(); me text; v text := public.line_vendor(new); ch jsonb := '{}'::jsonb; f text;
  what text; owner text; reassigning boolean := current_setting('oc.reassigning', true) = '1';
  -- bookings.sql (section 03) already tells the supplier about cancellations and new dates; don't send twice.
  dated boolean := exists (select 1 from pg_trigger where tgname = 'project_lines_change_notify' and tgrelid = 'public.project_lines'::regclass);
begin
  me := case when public.is_staff() then null else public.my_vendor_id() end;
  if tg_op = 'INSERT' then
    insert into public.job_events (line_id, project_id, event, to_status, vendor_id, item_id, changes, actor_staff, actor_vendor, actor_user)
    values (new.id, new.project_id, 'created', new.status, v, new.item_id,
            case when new.replaces_line is not null then jsonb_build_object('replaces', new.replaces_line) end, staff, me, auth.uid());
    return new;
  end if;
  what := coalesce((select data ->> 'title' from public.items where id = new.item_id), new.description, 'your job');
  if new.status is distinct from old.status then
    insert into public.job_events (line_id, project_id, event, from_status, to_status, vendor_id, item_id, reason, actor_staff, actor_vendor, actor_user)
    values (new.id, new.project_id, case when reassigning and new.status = 'cancelled' then 'reassigned' else new.status end, old.status, new.status,
            public.line_vendor(old), old.item_id,
            case new.status when 'declined' then new.decline_reason when 'cancelled' then new.cancel_reason end, staff, me, auth.uid());
    -- The supplier loses an offered or accepted job: tell them.
    if new.status = 'cancelled' and old.status in ('offered', 'accepted') and public.line_vendor(old) is not null and not dated then
      insert into public.notifications (vendor_id, line_id, kind, body)
      values (public.line_vendor(old), new.id, 'job_update', left('Job cancelled: ' || what || ' on '
              || to_char(old.starts_at at time zone 'Asia/Riyadh', 'Dy DD Mon, HH24:MI') || '.'
              || coalesce(' Reason: ' || new.cancel_reason, ''), 500));
    end if;
    -- A decline needs someone in Ops to find a replacement.
    if new.status = 'declined' then
      select p.owner into owner from public.projects p where p.id = new.project_id;
      insert into public.ops_alerts (line_id, kind, staff_id, body)
      values (new.id, 'declined', owner, left('Declined: ' || what || coalesce(' — ' || new.decline_reason, '') || '. Offer it again or reassign it.', 500))
      on conflict do nothing;
    end if;
  end if;
  if old.status <> 'draft' then
    foreach f in array array['starts_at', 'ends_at', 'qty', 'supplier_cost', 'sell_price', 'address', 'map_url', 'instructions', 'description'] loop
      if to_jsonb(new) -> f is distinct from to_jsonb(old) -> f then
        ch := ch || jsonb_build_object(f, jsonb_build_object('from', to_jsonb(old) -> f, 'to', to_jsonb(new) -> f));
      end if;
    end loop;
    if ch <> '{}'::jsonb then
      insert into public.job_events (line_id, project_id, event, from_status, to_status, vendor_id, item_id, changes, actor_staff, actor_vendor, actor_user)
      values (new.id, new.project_id, 'changed', old.status, new.status, v, new.item_id, ch, staff, me, auth.uid());
      if new.status in ('offered', 'accepted') and v is not null
         and (ch ?| array['address', 'map_url', 'instructions'] or (ch ?| array['starts_at', 'ends_at'] and not dated)) then
        insert into public.notifications (vendor_id, line_id, kind, body)
        values (v, new.id, 'job_update', left('Job changed: ' || what || '. '
          || case when ch ?| array['starts_at', 'ends_at'] and not dated then 'New time: ' || to_char(new.starts_at at time zone 'Asia/Riyadh', 'Dy DD Mon, HH24:MI')
                  || ' to ' || to_char(new.ends_at at time zone 'Asia/Riyadh', 'Dy DD Mon, HH24:MI') || '. ' else '' end
          || case when ch ?| array['address', 'map_url'] then 'New place: ' || coalesce(new.address, 'see the job') || '. ' else '' end
          || case when ch ? 'instructions' then 'Instructions were updated. ' else '' end
          || 'Open the job for details.', 500));
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_log on public.project_lines;
create trigger project_lines_log after insert or update on public.project_lines for each row execute function public.log_line();

-- Move a job to another supplier. The original is cancelled with the reason and kept with its
-- messages, files, check-ins and history; the replacement is a draft, linked both ways, ready to
-- be offered. Returns the replacement's id.
create or replace function public.reassign_job(p_line text, p_item text, p_vendor text, p_reason text, p_description text default null) returns text
language plpgsql security definer set search_path = public as $$
declare l public.project_lines; target text; new_id text;
begin
  if not public.is_staff() then raise exception 'Only One Click staff can reassign a job.'; end if;
  select * into l from public.project_lines where id = p_line for update;
  if l.id is null then raise exception 'Job not found.'; end if;
  if l.status not in ('offered', 'accepted', 'declined') then raise exception 'Only an offered, accepted or declined job can be reassigned.'; end if;
  if char_length(coalesce(trim(p_reason), '')) < 3 then raise exception 'Say why the job is being reassigned; the reason stays on record.'; end if;
  if num_nonnulls(p_item, p_vendor) <> 1 then raise exception 'Pick one listing or one supplier for the replacement.'; end if;
  if p_item is not null then
    select vendor_id into target from public.items where id = p_item and status = 'live';
    if target is null then raise exception 'That listing isn''t live.'; end if;
    if p_item = l.item_id then raise exception 'That is the same listing. Pick another one.'; end if;
  else
    target := p_vendor;
    if not exists (select 1 from public.vendors where id = p_vendor) then raise exception 'Supplier not found.'; end if;
    if p_vendor = l.vendor_id then raise exception 'That is the same supplier. Pick another one.'; end if;
  end if;
  insert into public.project_lines (project_id, item_id, vendor_id, description, qty, starts_at, ends_at, address, map_url, instructions,
                                    supplier_cost, sell_price, status, replaces_line)
  values (l.project_id, p_item, p_vendor,
          case when p_vendor is not null then coalesce(nullif(trim(p_description), ''), l.description,
                  (select data ->> 'title' from public.items where id = l.item_id), 'Replacement service') end,
          l.qty, l.starts_at, l.ends_at, l.address, l.map_url, l.instructions,
          case when target = public.line_vendor(l) then l.supplier_cost end, l.sell_price, 'draft', l.id)
  returning id into new_id;
  perform set_config('oc.reassigning', '1', true);
  update public.project_lines set status = 'cancelled', cancel_reason = left(trim(p_reason), 300), reassigned_to = new_id where id = l.id;
  perform set_config('oc.reassigning', '', true);
  return new_id;
end $$;
grant execute on function public.reassign_job(text, text, text, text, text) to authenticated;

-- Supplier messages go to the project's owner (or all of Ops) as an alert to answer.
create or replace function public.route_job_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner text; who text;
begin
  if new.sender <> 'supplier' then return new; end if;
  select p.owner, (select company from public.vendors where id = public.line_vendor(l)) into owner, who
  from public.project_lines l join public.projects p on p.id = l.project_id where l.id = new.line_id;
  insert into public.ops_alerts (line_id, kind, staff_id, body)
  values (new.line_id, 'message', owner, left('Message from ' || coalesce(who, 'the supplier') || ': ' || new.body, 500))
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists job_messages_route on public.job_messages;
create trigger job_messages_route after insert on public.job_messages for each row execute function public.route_job_message();

alter table public.job_events enable row level security;
drop policy if exists "staff read" on public.job_events;
create policy "staff read" on public.job_events for select using ((select public.is_staff()));
drop policy if exists "supplier read own" on public.job_events;
create policy "supplier read own" on public.job_events for select using (vendor_id = (select public.my_vendor_id()));
revoke insert, update, delete on public.job_events from anon, authenticated;

-- =====================================================================================
-- OC-405  Job files: versions, revision cycle, final approval
-- =====================================================================================
create table if not exists public.job_files (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete restrict,
  title text not null check (char_length(title) between 2 and 120),     -- what the file is, e.g. "Set drawing"
  version integer not null check (version >= 1),
  path text not null unique check (char_length(path) <= 300),           -- <line id>/deliverables/… in the field-evidence bucket
  note text check (char_length(note) <= 500),
  status text not null default 'submitted' check (status in ('submitted', 'changes_requested', 'approved', 'superseded')),
  uploaded_by_vendor text,
  uploaded_by_staff text,
  created_at timestamptz not null default now(),
  reviewed_by text references public.staff (id) on delete set null,
  reviewer_user uuid,
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 1000),
  unique (line_id, title, version)
);
create index if not exists job_files_line_idx on public.job_files (line_id, title, version desc);

create or replace function public.submit_job_file(p_line text, p_title text, p_path text, p_note text default null) returns text
language plpgsql security definer set search_path = public as $$
declare l public.project_lines; staff boolean := public.is_staff(); last public.job_files; new_id text; t text := trim(coalesce(p_title, ''));
begin
  select * into l from public.project_lines where id = p_line;
  if l.id is null or (not staff and not public.is_my_job(p_line)) then raise exception 'Job not found.'; end if;
  if l.status not in ('accepted', 'completed') then raise exception 'Files can be added once the job is accepted.'; end if;
  if char_length(t) < 2 then raise exception 'Say what the file is, e.g. "Set drawing".'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> l.id or split_part(p_path, '/', 2) <> 'deliverables' then
    raise exception 'Store the file in this job''s own folder (%/deliverables/…).', l.id;
  end if;
  perform pg_advisory_xact_lock(hashtext('job_files:' || l.id || ':' || lower(t)));
  select * into last from public.job_files where line_id = l.id and lower(title) = lower(t) order by version desc limit 1;
  if last.status = 'approved' then raise exception 'The final version was approved. Ask One Click if it needs to change.'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'field-evidence' and name = p_path) then raise exception 'Upload the file first.'; end if;
  if last.status = 'submitted' then update public.job_files set status = 'superseded' where id = last.id; end if;
  insert into public.job_files (line_id, title, version, path, note, uploaded_by_vendor, uploaded_by_staff)
  values (l.id, coalesce(last.title, t), coalesce(last.version, 0) + 1, p_path, nullif(trim(p_note), ''),
          case when staff then null else public.my_vendor_id() end, public.my_staff_id())
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.review_job_file(p_id text, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare f public.job_files; v text;
begin
  if not public.is_staff() then raise exception 'Only One Click staff review files.'; end if;
  select * into f from public.job_files where id = p_id for update;
  if f.id is null then raise exception 'File not found.'; end if;
  if exists (select 1 from public.job_files where line_id = f.line_id and lower(title) = lower(f.title) and version > f.version) then
    raise exception 'A newer version exists. Review the latest one.';
  end if;
  if f.status <> 'submitted' then raise exception 'This version has already been reviewed.'; end if;
  if not p_approve and char_length(coalesce(trim(p_note), '')) < 3 then raise exception 'Say what needs to change; the supplier sees this note.'; end if;
  update public.job_files set status = case when p_approve then 'approved' else 'changes_requested' end,
         reviewed_by = public.my_staff_id(), reviewer_user = auth.uid(), reviewed_at = now(), review_note = nullif(trim(p_note), '')
  where id = f.id;
  select public.line_vendor(l) into v from public.project_lines l where l.id = f.line_id;
  if v is not null then
    insert into public.notifications (vendor_id, line_id, kind, body)
    values (v, f.line_id, 'job_update', left(case when p_approve
      then 'Final version approved: ' || f.title || ' (version ' || f.version || ').'
      else 'Revision requested on ' || f.title || ' (version ' || f.version || '): ' || trim(p_note) end, 500));
  end if;
end $$;
grant execute on function public.submit_job_file(text, text, text, text), public.review_job_file(text, boolean, text) to authenticated;

alter table public.job_files enable row level security;
drop policy if exists "staff read" on public.job_files;
create policy "staff read" on public.job_files for select using ((select public.is_staff()));
drop policy if exists "supplier read own" on public.job_files;
create policy "supplier read own" on public.job_files for select using (public.is_my_job(line_id));
revoke insert, update, delete on public.job_files from anon, authenticated;

-- ---------- Internal helpers are not part of the public API ----------
revoke execute on function public.guard_supplier_document(), public.guard_vendor_review(), public.apply_vendor_review(), public.log_vendor_verified(),
  public.guard_request_supplier(), public.guard_request_answer(), public.guard_line_flow(), public.guard_line_delete(), public.log_line(),
  public.route_job_message() from public, anon, authenticated;
