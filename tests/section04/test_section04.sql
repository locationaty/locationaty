-- OneClick QA checklist, section 04 (suppliers & production operations), OC-401 to OC-408.
-- Runs on the local test database that tests/section04/run.sh builds. Each check is recorded in
-- t.results and printed; the file fails if any check fails.
set client_min_messages = warning;
\o /dev/null

-- ---------- Tiny test kit ----------
drop schema if exists t cascade;
create schema t;
grant usage on schema t to anon, authenticated;
create table t.results (n serial primary key, ok boolean not null, name text not null, detail text);
create table t.users (name text primary key, uid uuid not null);
create table t.vars (k text primary key, v text);
grant all on all tables in schema t to anon, authenticated;
grant all on all sequences in schema t to anon, authenticated;

create function t.login(who text) returns void language plpgsql as $$
begin
  perform set_config('role', 'none', false);
  perform set_config('request.jwt.claim.sub', coalesce((select uid::text from t.users where name = who), ''), false);
  perform set_config('role', case when who = 'anon' then 'anon' else 'authenticated' end, false);
end $$;
create function t.root(who text default null) returns void language plpgsql as $$
begin
  perform set_config('role', 'none', false);
  perform set_config('request.jwt.claim.sub', coalesce((select uid::text from t.users where name = who), ''), false);
end $$;
create function t.ok(cond boolean, name text, detail text default null) returns void language sql as $$
  insert into t.results (ok, name, detail) values (coalesce(cond, false), name, detail) $$;
create function t.check(q text, name text) returns void language plpgsql as $$
declare r boolean;
begin
  begin
    execute q into r;
  exception when others then
    insert into t.results (ok, name, detail) values (false, name, 'error: ' || sqlerrm);
    return;
  end;
  insert into t.results (ok, name) values (coalesce(r, false), name);
end $$;
create function t.throws(q text, pattern text, name text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    insert into t.results (ok, name, detail) values (sqlerrm ~* pattern, name, case when sqlerrm ~* pattern then null else 'wrong error: ' || sqlerrm end);
    return;
  end;
  insert into t.results (ok, name, detail) values (false, name, 'no error raised');
end $$;
create function t.lives(q text, name text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    insert into t.results (ok, name, detail) values (false, name, 'error: ' || sqlerrm);
    return;
  end;
  insert into t.results (ok, name) values (true, name);
end $$;
create function t.val(q text) returns text language plpgsql as $$
declare r text;
begin
  begin execute q into r; exception when others then return 'ERROR: ' || sqlerrm; end;
  return r;
end $$;
-- Runs a statement that returns nothing (update, delete, insert); gives back the error text if it fails.
create function t.run(q text) returns text language plpgsql as $$
begin
  begin execute q; exception when others then return 'ERROR: ' || sqlerrm; end;
  return 'ok';
end $$;
create function t.set(k text, v text) returns void language sql as $$ insert into t.vars values (k, v) on conflict (k) do update set v = excluded.v $$;
create function t.get(k text) returns text language sql stable as $$ select v from t.vars where t.vars.k = $1 $$;
grant execute on all functions in schema t to anon, authenticated;

-- ---------- Test data (as the database owner; the admin is "signed in" so vendor guards allow it) ----------
insert into t.users values
  ('admin', '00000000-0000-0000-0000-000000000001'), ('staff', '00000000-0000-0000-0000-000000000002'),
  ('supA', '00000000-0000-0000-0000-000000000011'), ('supB', '00000000-0000-0000-0000-000000000012'),
  ('supC', '00000000-0000-0000-0000-000000000013'), ('supD', '00000000-0000-0000-0000-000000000014'),
  ('supE', '00000000-0000-0000-0000-000000000015');
insert into auth.users (id, email) select uid, name || '@test.local' from t.users;
insert into public.admins (user_id) select uid from t.users where name = 'admin';
insert into public.staff (id, user_id, name) select 'ST-test-staff', uid, 'Test staff' from t.users where name = 'staff';
update public.staff set user_id = (select uid from t.users where name = 'admin') where id = 'ST-abdullah';
-- A visitor's booking request: through submit_request() when bookings.sql (section 03) is loaded,
-- which is then the only way in, otherwise a plain insert. Either way the request carries a full form.
create function t.request(p_item text) returns text language plpgsql as $$
declare r text; d jsonb := jsonb_build_object('name', 'Visitor', 'contact', 'visitor@example.com', 'from', (current_date + 5)::text, 'qty', 1);
begin
  if to_regprocedure('public.submit_request(text,jsonb,text)') is not null then
    execute 'select public.submit_request($1, $2)' into r using p_item, d;
  else
    r := 'MKT-T-' || p_item;   -- no "returning": visitors can't read requests back
    insert into public.requests (ref, item_id, data) values (r, p_item, d);
  end if;
  return r;
end $$;
select t.root('admin');
insert into public.vendors (id, user_id, cat, company, status, verified, data)
select v.id, (select uid from t.users where name = v.who), 'cameras', v.company, v.status, v.verified, '{}'::jsonb
from (values ('V-A', 'supA', 'Alpha Cameras', 'Active', true), ('V-B', 'supB', 'Bravo Cameras', 'Active', true),
             ('V-C', 'supC', 'Charlie New', 'Active', false), ('V-D', 'supD', 'Delta Paused', 'Paused', true),
             ('V-E', 'supE', 'Echo Suspended', 'Active', true)) v(id, who, company, status, verified);
insert into public.items (id, vendor_id, cat, status, price, data)
select 'ITM-' || x, 'V-' || x, 'cameras', 'live', 1000, jsonb_build_object('title', 'Camera ' || x, 'qty', 1) from unnest(array['A', 'B', 'C', 'D', 'E']) x;
-- The verified suppliers' papers were seen before this system existed: staff record them as offline receipts.
select t.root('admin');
select t.run($$ insert into public.supplier_documents (vendor_id, doc_index, label, note) select v, 0, 'Commercial registration (CR)', 'Seen before go-live' from unnest(array['V-A', 'V-B', 'V-D', 'V-E']) v $$);
-- Publish the supplier terms; Alpha, Bravo, Charlie and Echo accept them (Delta never does).
-- With legal.sql (section 05) loaded, publishing needs legal's approval reference, final wording and an approved jurisdiction.
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agreements' and column_name = 'legal_approval_ref') then
    execute $q$ update public.legal_jurisdictions set approved = true, approval_ref = 'TEST-LEGAL-REF-1' where code = (select jurisdiction from public.agreements where id = 'AG-supplier-1') $q$;
    execute $q$ update public.agreements set legal_approval_ref = 'TEST-LEGAL-REF-1', body = 'Test supplier terms for the local checks only.' where id = 'AG-supplier-1' $q$;
  end if;
end $$;
update public.agreements set published_at = now() where id = 'AG-supplier-1';
select t.root();
select t.login('supA'); select public.accept_agreement('AG-supplier-1', 'Alpha Owner');
select t.login('supB'); select public.accept_agreement('AG-supplier-1', 'Bravo Owner');
select t.login('supC'); select public.accept_agreement('AG-supplier-1', 'Charlie Owner');
select t.login('supE'); select public.accept_agreement('AG-supplier-1', 'Echo Owner');
-- A confirmed project owned by the test staff member, with one draft line per supplier.
select t.login('staff');
insert into public.projects (id, title, client_name, client_contact, status, owner) values ('PRJ-T1', 'Test shoot', 'Client Co', 'client@example.com', 'confirmed', 'ST-test-staff');
insert into public.project_lines (id, project_id, item_id, starts_at, ends_at, supplier_cost, sell_price, address)
select 'L-' || x, 'PRJ-T1', 'ITM-' || x, now() + interval '3 days', now() + interval '4 days', 800, 1200, 'Riyadh studio' from unnest(array['A', 'C', 'D', 'E']) x;
select t.root();
-- Echo is suspended: four points taken off for a failed job (written straight in, skipping the rules).
set session_replication_role = replica;
insert into public.reliability_events (vendor_id, line_id, reason, points, evidence) values ('V-E', 'L-E', 'failed_after_confirming', -4, 'test: suspended supplier');
set session_replication_role = origin;

-- =====================================================================================
-- OC-401  Provider onboarding, categories, identity verification workflow, review status
-- =====================================================================================
select t.login('supA');
select t.check($q$ select (select count(*) from public.vendors) = 1 $q$, 'OC-401 a supplier reads only their own supplier account');
select t.login('supC');
select t.run($$ update public.vendors set verified = true where id = 'V-C' $$);
select t.root(); select t.ok((select not verified from public.vendors where id = 'V-C'), 'OC-401 a supplier cannot verify themselves');
select t.throws($$ insert into public.vendors (id, cat, company) values ('V-X', 'spaceships', 'Bad cat') $$, 'check', 'OC-401 only the five supplier categories are accepted');
-- Identity documents are real files in a private bucket, versioned, one folder per supplier.
select t.check($q$ select (select not public from storage.buckets where id = 'supplier-documents') $q$, 'OC-401 identity documents go to a private storage bucket');
select t.login('supC');
select t.lives($$ insert into storage.objects (bucket_id, name) values ('supplier-documents', 'V-C/cr-1.pdf') $$, 'OC-401 a supplier can upload a document to their own folder');
select t.throws($$ insert into storage.objects (bucket_id, name) values ('supplier-documents', 'V-A/fake.pdf') $$, 'row-level security', 'OC-401 a supplier cannot upload into another supplier''s folder');
select t.lives($$ insert into public.supplier_documents (vendor_id, doc_index, label, file_path) values ('V-C', 0, 'Commercial registration (CR)', 'V-C/cr-1.pdf') $$, 'OC-401 a supplier records their uploaded document');
select t.throws($$ insert into public.supplier_documents (vendor_id, doc_index, label, file_path) values ('V-A', 0, 'CR', 'V-A/x.pdf') $$, 'row-level security|own', 'OC-401 a supplier cannot add documents to another supplier');
select t.throws($$ insert into public.supplier_documents (vendor_id, doc_index, label, file_path) values ('V-C', 1, 'VAT', 'V-A/stolen.pdf') $$, 'folder', 'OC-401 a document must point at the supplier''s own folder');
select t.run($$ insert into storage.objects (bucket_id, name) values ('supplier-documents', 'V-C/cr-2.pdf') $$);
select t.lives($$ insert into public.supplier_documents (vendor_id, doc_index, label, file_path) values ('V-C', 0, 'Commercial registration (CR)', 'V-C/cr-2.pdf') $$, 'OC-401 a replacement upload is kept as a new version');
select t.check($q$ select (select array_agg(version order by version) = array[1, 2] from public.supplier_documents where vendor_id = 'V-C' and doc_index = 0) $q$, 'OC-401 document versions count up (1, 2)');
select t.throws($$ update public.supplier_documents set file_path = 'V-C/other.pdf' where vendor_id = 'V-C' $$, 'can''t be changed|row-level|permission', 'OC-401 an uploaded document version cannot be edited');
select t.check($q$ select t.val($$ select count(*) from public.supplier_documents where vendor_id = 'V-C' $$) = '2' $q$, 'OC-401 deleting a document version is not possible (still 2)');
select t.run($$ delete from public.supplier_documents where vendor_id = 'V-C' $$);
select t.check($q$ select t.val($$ select count(*) from public.supplier_documents where vendor_id = 'V-C' $$) = '2' $q$, 'OC-401 a supplier delete leaves every version in place');
select t.login('supB');
select t.check($q$ select t.val($$ select count(*) from public.supplier_documents where vendor_id = 'V-C' $$) = '0' $q$, 'OC-401 another supplier cannot see the documents');
select t.check($q$ select t.val($$ select count(*) from storage.objects where bucket_id = 'supplier-documents' $$) = '0' $q$, 'OC-401 another supplier cannot open the files');
select t.login('anon');
select t.check($q$ select t.val($$ select count(*) from storage.objects where bucket_id = 'supplier-documents' $$) in ('0', 'ERROR: permission denied for table objects') $q$, 'OC-401 visitors cannot open identity documents');
-- Review status: submitted → changes requested / approved / rejected / revoked, with who and when.
select t.login('supC');
select t.lives($$ select public.submit_for_review('Ready for review') $$, 'OC-401 a supplier submits their account for review');
select t.check($q$ select (select status = 'submitted' from public.vendor_review_status where vendor_id = 'V-C') $q$, 'OC-401 review status shows submitted');
select t.throws($$ insert into public.vendor_reviews (vendor_id, decision, note) values ('V-C', 'approved', 'self') $$, 'row-level|only|admin', 'OC-401 a supplier cannot approve themselves');
select t.login('staff');
select t.check($q$ select (select count(*) >= 2 from public.supplier_documents where vendor_id = 'V-C') $q$, 'OC-401 One Click staff can see a supplier''s documents to review them');
select t.check($q$ select t.val($$ select count(*) from storage.objects where bucket_id = 'supplier-documents' and name like 'V-C/%' $$) = '2' $q$, 'OC-401 One Click staff can open the uploaded files');
select t.login('admin');
select t.throws($$ select public.review_supplier('V-C', 'changes_requested', '') $$, 'note|reason', 'OC-401 asking for changes needs a note for the supplier');
select t.lives($$ select public.review_supplier('V-C', 'changes_requested', 'The CR is out of date') $$, 'OC-401 an admin asks for changes');
select t.check($q$ select (select s.status = 'changes_requested' and not v.verified from public.vendor_review_status s join public.vendors v on v.id = s.vendor_id where s.vendor_id = 'V-C') $q$, 'OC-401 review status shows changes requested, not verified');
select t.lives($$ select public.review_supplier('V-C', 'approved', 'CR checked against the ministry site') $$, 'OC-401 an admin approves');
select t.check($q$ select (select verified from public.vendors where id = 'V-C') $q$, 'OC-401 approval verifies the supplier');
select t.check($q$ select (select status = 'approved' and reviewed_by is not null and reviewed_at is not null from public.vendor_review_status where vendor_id = 'V-C') $q$, 'OC-401 the approval records who and when');
select t.lives($$ select public.review_supplier('V-C', 'revoked', 'CR expired') $$, 'OC-401 an admin can revoke verification');
select t.check($q$ select (select not verified from public.vendors where id = 'V-C') $q$, 'OC-401 revoking removes the verified mark');
-- The existing Verify button (a direct update) is recorded too, and needs the required documents.
select t.root('admin');
insert into public.vendors (id, user_id, cat, company) values ('V-N', null, 'vehicles', 'No Docs Vehicles');
select t.login('admin');
select t.throws($$ update public.vendors set verified = true where id = 'V-N' $$, 'document', 'OC-401 a supplier cannot be verified without the required documents');
select t.lives($$ insert into public.supplier_documents (vendor_id, doc_index, label, note) values ('V-N', 0, 'Vehicle registration', 'Seen on WhatsApp 15 Dec'), ('V-N', 1, 'Insurance', 'Seen on WhatsApp 15 Dec') $$, 'OC-401 staff record documents received outside the site');
select t.lives($$ update public.vendors set verified = true where id = 'V-N' $$, 'OC-401 the Verify button works once documents are on file');
select t.check($q$ select (select count(*) = 1 from public.vendor_reviews where vendor_id = 'V-N' and decision = 'approved' and reviewed_by is not null) $q$, 'OC-401 the Verify button leaves a review record');
select t.login('supC');
select t.check($q$ select (select count(*) >= 3 from public.vendor_reviews where vendor_id = 'V-C') $q$, 'OC-401 a supplier can read their own review history');
select t.login('supB');
select t.check($q$ select t.val($$ select count(*) from public.vendor_reviews where vendor_id = 'V-C' $$) = '0' $q$, 'OC-401 another supplier cannot read the review history');

-- =====================================================================================
-- OC-402  Provider approval and legal eligibility at assignment and booking APIs
-- =====================================================================================
select t.login('staff');
select t.throws($$ update public.project_lines set status = 'offered' where id = 'L-C' $$, 'verified', 'OC-402 a job cannot be offered to an unverified supplier');
select t.throws($$ update public.project_lines set status = 'offered' where id = 'L-D' $$, 'paused|active', 'OC-402 a job cannot be offered to a paused supplier');
select t.throws($$ update public.project_lines set status = 'offered' where id = 'L-E' $$, 'suspended', 'OC-402 a job cannot be offered to a suspended supplier');
select t.throws($$ insert into public.project_lines (project_id, item_id, starts_at, ends_at, status) values ('PRJ-T1', 'ITM-C', now() + interval '5 days', now() + interval '6 days', 'offered') $$, 'draft|verified', 'OC-402 a job cannot skip the checks by being created as offered');
select t.throws($$ insert into public.project_lines (project_id, item_id, starts_at, ends_at, status) values ('PRJ-T1', 'ITM-D', now() + interval '5 days', now() + interval '6 days', 'accepted') $$, 'draft|terms', 'OC-402 a job cannot skip the terms by being created as accepted');
select t.lives($$ update public.project_lines set status = 'offered' where id = 'L-A' $$, 'OC-402 a verified, active supplier with current terms can be offered a job');
-- Verification revoked after the offer: they can't accept.
select t.root('admin');
update public.vendors set verified = false where id = 'V-A';
select t.login('supA');
select t.throws($$ select public.respond_job('L-A', true) $$, 'verified', 'OC-402 a supplier whose verification was revoked cannot accept');
select t.root('admin');
update public.vendors set verified = true where id = 'V-A';
-- Terms: a newer version must be accepted before accepting a job (existing rule, still holds).
select t.login('supA');
select t.lives($$ select public.respond_job('L-A', true) $$, 'OC-402 an eligible supplier accepts the job');
-- Public booking requests and supplier answers.
select t.login('anon');
select t.lives($$ select t.request('ITM-A') $$, 'OC-402 a visitor can request an active supplier''s listing');
select t.throws($$ select t.request('ITM-D') $$, 'not available|paused', 'OC-402 a booking request for a paused supplier is refused');
select t.throws($$ select t.request('ITM-E') $$, 'not available|suspended', 'OC-402 a booking request for a suspended supplier is refused');
select t.lives($$ select t.request('ITM-C') $$, 'OC-402 an unverified supplier''s live listing can still get an enquiry');
select t.login('supC');
select t.throws($$ update public.requests set status = 'Accepted' where item_id = 'ITM-C' $$, 'verified', 'OC-402 an unverified supplier cannot accept a booking request');
select t.login('supA');
select t.lives($$ update public.requests set status = 'Accepted' where item_id = 'ITM-A' $$, 'OC-402 a verified supplier accepts a booking request');
-- The client's details stay as sent: refused outright (section 04) or quietly kept (section 03's guard).

do $$ begin begin update public.requests set data = '{"name":"Changed"}' where item_id = 'ITM-A'; exception when others then null; end; end $$;
select t.root();
select t.check($$ select status = 'Accepted' and data ->> 'name' = 'Visitor' from public.requests where item_id = 'ITM-A' $$, 'OC-402 a supplier can only answer a request, not rewrite the client''s details');

-- =====================================================================================
-- OC-403  Dispatch, acceptance/rejection, reassignment and role-scoped job data
-- =====================================================================================
select t.login('supA');
select t.check($q$ select t.val($$ select count(*) from public.project_lines $$) = '0' $q$, 'OC-403 a supplier cannot read the internal job table');
select t.check($q$ select t.val($$ select count(*) from public.projects $$) = '0' $q$, 'OC-403 a supplier cannot read projects (client details)');
select t.check($q$ select (select count(*) = 1 from public.supplier_jobs) $q$, 'OC-403 a supplier sees only their own jobs');
select t.check($q$ select not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'supplier_jobs' and column_name in ('sell_price', 'client_name', 'client_contact', 'client_company')) $q$, 'OC-403 the supplier job view leaves out client details and One Click''s price');
select t.login('supB');
select t.throws($$ select public.respond_job('L-A', false, 'not mine') $$, 'not found', 'OC-403 a supplier cannot answer another supplier''s job');
select t.check($q$ select t.val($$ select count(*) from public.supplier_jobs where id = 'L-A' $$) = '0' $q$, 'OC-403 another supplier cannot see the job');
-- Silent swaps are refused; reassignment goes through reassign_job and keeps the original line.
select t.login('staff');
select t.throws($$ update public.project_lines set item_id = 'ITM-B' where id = 'L-A' $$, 'reassign', 'OC-403 an offered or accepted job cannot be quietly moved to another supplier');
select t.login('supA');
select t.throws($$ select public.reassign_job('L-A', 'ITM-B', null, 'trying') $$, 'staff|permission', 'OC-403 a supplier cannot reassign jobs');
select t.login('staff');
select t.throws($$ select public.reassign_job('L-A', 'ITM-B', null, '') $$, 'reason', 'OC-403 a reassignment needs a reason');
select t.set('newline', public.reassign_job('L-A', 'ITM-B', null, 'Camera A failed the pre-shoot check'));
select t.check($q$ select (select status = 'cancelled' and reassigned_to = t.get('newline') from public.project_lines where id = 'L-A') $q$, 'OC-403 reassignment closes the original job and points to the new one');
select t.check($q$ select (select status = 'draft' and item_id = 'ITM-B' and replaces_line = 'L-A' and starts_at = (select starts_at from public.project_lines where id = 'L-A') from public.project_lines where id = t.get('newline')) $q$, 'OC-403 the new job is a draft for the new supplier, same dates, linked to the original');
select t.lives(format($$ update public.project_lines set status = 'offered', supplier_cost = 900 where id = %L $$, t.get('newline')), 'OC-403 the new supplier is offered the job');
select t.login('supA');
select t.check($q$ select (select status = 'cancelled' from public.supplier_jobs where id = 'L-A') $q$, 'OC-403 the original supplier still sees their job, now cancelled');
select t.check($q$ select t.val(format($$ select count(*) from public.supplier_jobs where id = %L $$, t.get('newline'))) = '0' $q$, 'OC-403 the original supplier cannot see the replacement job');
select t.check($q$ select (select count(*) = 1 from public.notifications where line_id = 'L-A' and kind in ('job_update', 'job_change') and body ilike '%cancel%') $q$, 'OC-403 the original supplier is told once that the job was cancelled');
select t.login('supB');
select t.lives(format($$ select public.respond_job(%L, false, 'Booked elsewhere') $$, t.get('newline')), 'OC-403 a supplier can decline');
select t.check($q$ select (select status = 'declined' and decline_reason = 'Booked elsewhere' from public.supplier_jobs where id = t.get('newline')) $q$, 'OC-403 the decline and its reason are recorded');
select t.login('staff');
select t.lives(format($$ update public.project_lines set status = 'offered' where id = %L $$, t.get('newline')), 'OC-403 a declined job can be offered again');
select t.login('supB');
select t.lives(format($$ select public.respond_job(%L, true) $$, t.get('newline')), 'OC-403 the new supplier accepts');

-- =====================================================================================
-- OC-404  Job state transitions, timestamps, ownership and dashboard aggregation
-- =====================================================================================
select t.login('staff');
select t.throws(format($$ update public.project_lines set status = 'draft' where id = %L $$, t.get('newline')), 'can''t go|cannot', 'OC-404 an accepted job cannot go back to draft');
select t.throws(format($$ update public.project_lines set status = 'offered' where id = %L $$, t.get('newline')), 'only a draft or declined|can''t go', 'OC-404 an accepted job cannot be offered again');
select t.throws($$ update public.project_lines set status = 'accepted' where id = 'L-A' $$, 'can''t go|only an offered', 'OC-404 a cancelled job cannot be brought back');
select t.throws($$ update public.project_lines set status = 'completed' where id = 'L-C' $$, 'only an accepted|can''t go', 'OC-404 a draft job cannot jump to completed');
select t.throws($$ insert into public.project_lines (project_id, item_id, starts_at, ends_at, status) values ('PRJ-T1', 'ITM-B', now() + interval '9 days', now() + interval '10 days', 'completed') $$, 'draft', 'OC-404 a job cannot be created as completed');
-- Timestamps are the server's and can't be rewritten.
select t.set('offered_at', (select offered_at::text from public.project_lines where id = t.get('newline')));
update public.project_lines set offered_at = '2020-01-01', responded_at = '2020-01-01', created_at = '2020-01-01' where id = t.get('newline');
select t.check($q$ select (select offered_at::text = t.get('offered_at') and responded_at > '2026-01-01' and created_at > '2026-01-01' from public.project_lines where id = t.get('newline')) $q$, 'OC-404 offered, answered and created times cannot be rewritten');
select t.throws(format($$ update public.project_lines set project_id = 'PRJ-OTHER' where id = %L $$, t.get('newline')), 'reassign|project', 'OC-404 a job cannot be moved to another project');
-- Every change of state is logged with who and when.
select t.check($q$ select (select array_agg(event order by at, id) from public.job_events where line_id = 'L-A') @> array['created', 'offered', 'accepted', 'reassigned'] $q$, 'OC-404 the original job''s history: created, offered, accepted, reassigned');
select t.check($q$ select (select actor_vendor = 'V-A' from public.job_events where line_id = 'L-A' and event = 'accepted') $q$, 'OC-404 the history records the supplier who accepted');
select t.check($q$ select (select actor_staff = 'ST-test-staff' and reason is not null from public.job_events where line_id = 'L-A' and event = 'reassigned') $q$, 'OC-404 the history records which staff member reassigned and why');
select t.check($q$ select (select count(*) = 1 from public.job_events where line_id = 'L-A' and event = 'offered' and vendor_id = 'V-A') $q$, 'OC-404 the history keeps the supplier each event was for');
select t.throws($$ update public.job_events set reason = 'edited' where line_id = 'L-A' $$, 'permission|row-level|can''t', 'OC-404 the history cannot be edited');
select t.run($$ delete from public.job_events where line_id = 'L-A' $$);
select t.check($q$ select (select count(*) >= 4 from public.job_events where line_id = 'L-A') $q$, 'OC-404 the history cannot be deleted');
select t.login('supA');
select t.check($q$ select (select count(*) >= 3 from public.job_events where line_id = 'L-A') $q$, 'OC-404 a supplier can read the history of their own job');
select t.check($q$ select t.val(format($$ select count(*) from public.job_events where line_id = %L $$, t.get('newline'))) = '0' $q$, 'OC-404 a supplier cannot read the history of a job that isn''t theirs');
-- Records with history can't be deleted.
select t.login('staff');
select t.run($$ delete from public.project_lines where id = 'L-A' $$);
select t.check($q$ select t.val($$ select count(*) from public.project_lines where id = 'L-A' $$) = '1' $q$, 'OC-404 a job that was offered cannot be deleted');
select t.throws($$ delete from public.projects where id = 'PRJ-T1' $$, 'deleted|history', 'OC-404 a project whose jobs have history cannot be deleted');
select t.lives($$ delete from public.project_lines where id = 'L-D' $$, 'OC-404 a draft job that was never offered can still be removed');
-- Dashboard figures come from the same states.
select t.check($q$ select (select count(*) filter (where status = 'offered') = 0 and count(*) filter (where status = 'accepted') = 1 and count(*) filter (where status = 'cancelled') = 1 from public.project_lines where project_id = 'PRJ-T1') $q$, 'OC-404 job counts by state match the work done (0 waiting, 1 accepted, 1 cancelled)');

-- =====================================================================================
-- OC-405  Secure file upload, versions, review/revision cycle, final approval, downloads
-- =====================================================================================
select t.login('supB');
select t.throws(format($$ select public.submit_job_file(%L, 'Set drawing', 'L-A/deliverables/x.pdf', null) $$, t.get('newline')), 'folder|own job', 'OC-405 a file must be stored under its own job');
select t.lives(format($$ insert into storage.objects (bucket_id, name) values ('field-evidence', %L) $$, t.get('newline') || '/deliverables/v1.pdf'), 'OC-405 the supplier uploads into the job''s private folder');
select t.set('f1', public.submit_job_file(t.get('newline'), 'Set drawing', t.get('newline') || '/deliverables/v1.pdf', 'First draft'));
select t.check($q$ select (select version = 1 and status = 'submitted' from public.job_files where id = t.get('f1')) $q$, 'OC-405 the first upload is version 1, waiting for review');
select t.throws(format($$ select public.review_job_file(%L, true, 'self') $$, t.get('f1')), 'staff|One Click', 'OC-405 a supplier cannot approve their own file');
select t.login('supA');
select t.throws(format($$ insert into storage.objects (bucket_id, name) values ('field-evidence', %L) $$, t.get('newline') || '/deliverables/evil.pdf'), 'row-level security', 'OC-405 another supplier cannot upload to the job');
select t.check($q$ select t.val(format($$ select count(*) from storage.objects where name like %L $$, t.get('newline') || '/%')) = '0' $q$, 'OC-405 another supplier cannot download the job''s files');
select t.check($q$ select t.val(format($$ select count(*) from public.job_files where line_id = %L $$, t.get('newline'))) = '0' $q$, 'OC-405 another supplier cannot see the job''s file list');
select t.throws(format($$ select public.submit_job_file(%L, 'Set drawing', %L, null) $$, t.get('newline'), t.get('newline') || '/deliverables/v1.pdf'), 'not found', 'OC-405 another supplier cannot add a version');
select t.login('anon');
select t.check($q$ select t.val(format($$ select count(*) from storage.objects where name like %L $$, t.get('newline') || '/%')) in ('0', 'ERROR: permission denied for table objects') $q$, 'OC-405 visitors cannot download job files');
select t.login('staff');
select t.throws(format($$ select public.review_job_file(%L, false, '') $$, t.get('f1')), 'note|say what', 'OC-405 asking for a revision needs a note');
select t.lives(format($$ select public.review_job_file(%L, false, 'Door is on the wrong wall') $$, t.get('f1')), 'OC-405 One Click asks for a revision');
select t.login('supB');
select t.check($q$ select (select status = 'changes_requested' and review_note is not null from public.job_files where id = t.get('f1')) $q$, 'OC-405 the supplier sees the revision request and note');
select t.check($q$ select exists (select 1 from public.notifications where line_id = t.get('newline') and kind = 'job_update' and body ilike '%revision%') $q$, 'OC-405 the supplier is notified of the revision request');
insert into storage.objects (bucket_id, name) values ('field-evidence', t.get('newline') || '/deliverables/v2.pdf');
select t.set('f2', public.submit_job_file(t.get('newline'), 'Set drawing', t.get('newline') || '/deliverables/v2.pdf', 'Door moved'));
select t.check($q$ select (select version = 2 from public.job_files where id = t.get('f2')) and (select status = 'changes_requested' from public.job_files where id = t.get('f1')) $q$, 'OC-405 the revision is version 2 and version 1 is kept');
select t.check($q$ select t.val(format($$ with u as (update storage.objects set metadata = '{"x":1}' where name = %L returning 1) select count(*) from u $$, t.get('newline') || '/deliverables/v1.pdf')) = '0' $q$, 'OC-405 an uploaded file cannot be overwritten by the supplier');
select t.login('staff');
select t.throws(format($$ select public.review_job_file(%L, true, null) $$, t.get('f1')), 'latest|newer', 'OC-405 an older version cannot be approved once a newer one exists');
select t.lives(format($$ select public.review_job_file(%L, true, 'Approved for build') $$, t.get('f2')), 'OC-405 One Click gives final approval');
select t.check($q$ select (select status = 'approved' and reviewed_by = 'ST-test-staff' and reviewed_at is not null from public.job_files where id = t.get('f2')) $q$, 'OC-405 the final approval records who and when');
select t.check($q$ select t.val(format($$ select count(*) from storage.objects where name like %L $$, t.get('newline') || '/deliverables/%')) = '2' $q$, 'OC-405 One Click staff can download every version');
select t.login('supB');
select t.throws(format($$ select public.submit_job_file(%L, 'Set drawing', %L, null) $$, t.get('newline'), t.get('newline') || '/deliverables/v3.pdf'), 'approved|final', 'OC-405 no new version after final approval');
select t.check($q$ select t.val(format($$ select count(*) from storage.objects where name like %L $$, t.get('newline') || '/deliverables/%')) = '2' $q$, 'OC-405 the supplier on the job can download their files');
select t.run($$ delete from public.job_files where line_id = t.get('newline') $$);
select t.check($q$ select (select count(*) = 2 from public.job_files where line_id = t.get('newline')) $q$, 'OC-405 file versions cannot be deleted');

-- =====================================================================================
-- OC-406  Internal cost / work order records, scheduling, customer-visible fields
-- =====================================================================================
select t.login('staff');
update public.project_lines set supplier_cost = 950, starts_at = starts_at + interval '2 hours', ends_at = ends_at + interval '2 hours' where id = t.get('newline');
select t.check($q$ select (select count(*) = 1 from public.job_events where line_id = t.get('newline') and event = 'changed' and changes ? 'supplier_cost' and changes ? 'starts_at') $q$, 'OC-406 changing the cost or time of a confirmed job is logged with old and new values');
select t.check($q$ select (select (changes -> 'supplier_cost' ->> 'from') = '900' and (changes -> 'supplier_cost' ->> 'to') = '950' from public.job_events where line_id = t.get('newline') and event = 'changed') $q$, 'OC-406 the cost change keeps the old and new amounts');
select t.login('supB');
select t.check($q$ select (select count(*) = 1 from public.notifications where line_id = t.get('newline') and kind in ('job_update', 'job_change') and (body ilike '%time%' or body ilike '%new dates%')) $q$, 'OC-406 the supplier is told once when the time of their job changes');
-- With bookings.sql (section 03) loaded, new dates go back to the supplier to accept again.
select public.respond_job(id, true) from public.supplier_jobs where id = t.get('newline') and status = 'offered';
select t.check($q$ select (select supplier_cost = 950 from public.supplier_jobs where id = t.get('newline')) $q$, 'OC-406 the supplier sees their own agreed cost');
select t.check($q$ select not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'supplier_addons' and column_name = 'sell_price') $q$, 'OC-406 the supplier add-on view leaves out One Click''s price');
select t.login('anon');
select t.check($q$ select (select price <> 1000 from public.market_items where id = 'ITM-A') $q$, 'OC-406 visitors see the client price, not the supplier''s rate');
select t.check($q$ select t.val($$ select count(*) from public.project_lines $$) in ('0', 'ERROR: permission denied for table project_lines') $q$, 'OC-406 visitors cannot read costs or work orders');
select t.check($q$ select not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_item_busy' and column_name in ('project_id', 'supplier_cost', 'sell_price')) $q$, 'OC-406 the public calendar shows only busy days');
select t.login('staff');
select t.throws(format($$ update public.project_lines set starts_at = (select starts_at from public.project_lines where id = %L), ends_at = (select ends_at from public.project_lines where id = %L) where id = 'L-C' $$, t.get('newline'), t.get('newline')) || '; update public.project_lines set item_id = ''ITM-B'' where id = ''L-C''; update public.project_lines set status = ''offered'' where id = ''L-C''', 'not available|already booked', 'OC-406 a one-of-a-kind item cannot be booked twice for the same time');

-- =====================================================================================
-- OC-407  Internal messaging and notifications: routing, access boundaries, history
-- =====================================================================================
select t.login('staff');
select t.lives(format($$ insert into public.job_messages (line_id, body) values (%L, 'Please arrive at 7, call 0501234567') $$, t.get('newline')), 'OC-407 One Click writes to the supplier on the job');
select t.login('supB');
select t.check($q$ select (select masked and body not like '%0501234567%' from public.job_messages where line_id = t.get('newline') order by created_at desc limit 1) $q$, 'OC-407 phone numbers are removed and the message is marked');
select t.check($q$ select exists (select 1 from public.notifications where line_id = t.get('newline') and kind = 'message') $q$, 'OC-407 the supplier is notified of One Click''s message');
select t.lives(format($$ insert into public.job_messages (line_id, body) values (%L, 'Confirmed, we will be there') $$, t.get('newline')), 'OC-407 the supplier replies on their job');
select t.lives(format($$ insert into public.job_messages (line_id, body) values (%L, 'One more thing') $$, t.get('newline')), 'OC-407 the supplier writes again');
select t.login('staff');
select t.check($q$ select (select count(*) = 1 and bool_and(staff_id = 'ST-test-staff') from public.ops_alerts where line_id = t.get('newline') and kind = 'message' and handled_at is null) $q$, 'OC-407 a supplier''s message goes to the project''s owner, once until handled');
select t.login('supA');
select t.check($q$ select t.val(format($$ select count(*) from public.job_messages where line_id = %L $$, t.get('newline'))) = '0' $q$, 'OC-407 the original supplier cannot read the replacement job''s messages');
select t.throws(format($$ insert into public.job_messages (line_id, body) values (%L, 'hi') $$, t.get('newline')), 'row-level security', 'OC-407 a supplier cannot write on another supplier''s job');
select t.check($q$ select t.val($$ select count(*) from public.notifications where vendor_id <> 'V-A' $$) = '0' $q$, 'OC-407 a supplier sees only their own notifications');
select t.throws($$ insert into public.notifications (vendor_id, kind, body) values ('V-A', 'availability_check', 'fake') $$, 'row-level security', 'OC-407 a supplier cannot create notifications');
select t.login('supB');
select t.run($$ update public.job_messages set body = 'rewritten' where line_id = t.get('newline') $$);
select t.run($$ delete from public.job_messages where line_id = t.get('newline') $$);
select t.login('staff');
select t.run($$ update public.job_messages set body = 'rewritten' where line_id = t.get('newline') $$);
select t.run($$ delete from public.job_messages where line_id = t.get('newline') $$);
select t.check($q$ select (select count(*) = 3 and bool_and(body <> 'rewritten') from public.job_messages where line_id = t.get('newline')) $q$, 'OC-407 messages cannot be edited or deleted by anyone');
select t.lives($$ insert into public.job_messages (line_id, body) values ('L-A', 'About the cancelled camera') $$, 'OC-407 One Click can still write on the original job');
select t.login('supA');
select t.check($q$ select (select count(*) = 1 from public.job_messages where line_id = 'L-A') $q$, 'OC-407 the original supplier keeps their own conversation');

-- =====================================================================================
-- OC-408  Exceptions, escalation, reassignment and retention of the original assignment
-- =====================================================================================
-- A decline is routed to the project owner as something to act on.
select t.login('staff');
insert into public.project_lines (id, project_id, vendor_id, description, starts_at, ends_at, supplier_cost) values ('L-X', 'PRJ-T1', 'V-A', 'Extra lights', now() + interval '20 days', now() + interval '21 days', 300);
update public.project_lines set status = 'offered' where id = 'L-X';
select t.login('supA'); select public.respond_job('L-X', false, 'No crew that day');
select t.login('staff');
select t.check($q$ select (select count(*) = 1 from public.ops_alerts where line_id = 'L-X' and kind = 'declined' and staff_id = 'ST-test-staff') $q$, 'OC-408 a declined job alerts the project''s owner to find a replacement');
-- Late and absent suppliers are escalated (field board).
insert into public.project_lines (id, project_id, item_id, starts_at, ends_at, supplier_cost) values ('L-LATE', 'PRJ-T1', 'ITM-A', now() + interval '1 minute', now() + interval '6 hours', 500);
update public.project_lines set status = 'offered' where id = 'L-LATE';
select t.login('supA'); select public.respond_job('L-LATE', true);
select t.root();
set session_replication_role = replica;   -- move the start into the past without the date rules
update public.project_lines set starts_at = now() - interval '70 minutes' where id = 'L-LATE';
set session_replication_role = origin;
select t.login('staff');
select public.queue_field_alerts();
select t.check($q$ select (select count(*) = 1 from public.ops_alerts where line_id = 'L-LATE' and kind = 'late' and staff_id = 'ST-test-staff') $q$, 'OC-408 a late supplier alerts the project''s owner');
select t.check($q$ select (select count(*) = 1 from public.ops_alerts where line_id = 'L-LATE' and kind = 'absent' and staff_id is null) $q$, 'OC-408 an absent supplier is escalated to all of Ops');
-- The absent job is reassigned; the original assignment stays on record.
select t.set('late2', public.reassign_job('L-LATE', null, 'V-B', 'Supplier absent, replaced by Bravo'));
select t.check($q$ select (select vendor_id = 'V-B' and item_id is null and description is not null from public.project_lines where id = t.get('late2')) $q$, 'OC-408 a job can be reassigned to a custom service from another supplier');
select t.check($q$ select (select status = 'cancelled' and item_id = 'ITM-A' and responded_at is not null and offered_at is not null from public.project_lines where id = 'L-LATE') $q$, 'OC-408 the original assignment keeps its supplier and times');
select t.check($q$ select (select count(*) >= 4 from public.job_events where line_id = 'L-LATE') $q$, 'OC-408 the original job''s full history is retained');
select t.check($q$ select (select count(*) = 1 from public.ops_alerts where line_id = 'L-LATE' and kind = 'absent') $q$, 'OC-408 the escalation stays on record after reassignment');
select t.lives($$ insert into public.reliability_events (vendor_id, line_id, reason, points, evidence) values ('V-A', 'L-LATE', 'failed_after_confirming', -2, 'Did not arrive, no message') $$, 'OC-408 the failure can still be recorded against the original supplier');
select t.login('supA');
select t.check($q$ select (select status = 'cancelled' from public.supplier_jobs where id = 'L-LATE') $q$, 'OC-408 the original supplier sees the job was taken off them');
select t.check($q$ select (select count(*) = 1 from public.reliability_events where line_id = 'L-LATE') $q$, 'OC-408 the original supplier sees the recorded failure');

-- ---------- Report ----------
select t.root();
\o
\pset footer off
\pset tuples_only on
select case when ok then 'ok   ' else 'FAIL ' end || name || coalesce('  — ' || detail, '') from t.results order by n;
select format('%s of %s checks passed', count(*) filter (where ok), count(*)) from t.results;
do $$ begin
  if exists (select 1 from t.results where not ok) then raise exception 'section 04 checks failed'; end if;
end $$;
