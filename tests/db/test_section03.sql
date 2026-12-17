-- QA checklist section 03 (services, bookings and subscriptions): database checks.
-- Run with tests/db/run-section03.sh. Each passed check prints "PASS OC-3xx …"; a failed one stops with an error.
\set ON_ERROR_STOP 1
create schema if not exists t;
grant usage on schema t to anon, authenticated;
create or replace function t.ok(cond boolean, name text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL %', name; end if;
  raise notice 'PASS %', name;
end $$;
-- Runs a statement that must be refused with a message matching the pattern.
create or replace function t.refused(stmt text, pattern text, name text) returns void language plpgsql as $$
begin
  begin execute stmt;
  exception when others then
    if sqlerrm ~* pattern then raise notice 'PASS % (refused: %)', name, sqlerrm; return; end if;
    raise exception 'FAIL % (wrong error: %)', name, sqlerrm;
  end;
  raise exception 'FAIL % (was allowed)', name;
end $$;
grant execute on all functions in schema t to anon, authenticated;
create or replace function t.as_user(uid text, r text) returns void language plpgsql as $$
begin perform set_config('test.uid', coalesce(uid, ''), false); execute format('set role %I', r); end $$;

-- Test data: an admin, a staff member, two suppliers with one listing each, a public visitor.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test'), ('00000000-0000-0000-0000-0000000000c1', 'staff@test'),
  ('00000000-0000-0000-0000-0000000000b1', 'cam@test'), ('00000000-0000-0000-0000-0000000000b2', 'truck@test');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');
insert into public.staff (id, user_id, name) values ('ST-test', '00000000-0000-0000-0000-0000000000c1', 'Tester');
insert into public.vendors (id, user_id, cat, company) values
  ('V-T1', '00000000-0000-0000-0000-0000000000b1', 'cameras', 'Test Cameras'),
  ('V-T2', '00000000-0000-0000-0000-0000000000b2', 'vehicles', 'Test Trucks');
insert into public.items (id, vendor_id, cat, status, price, data) values
  ('ITM-T1', 'V-T1', 'cameras', 'live', 1000, '{"title": "Cinema camera", "qty": 1, "includes": ["Body", "2 batteries", "Monitor"]}'),
  ('ITM-T2', 'V-T2', 'vehicles', 'live', 1200, '{"title": "Production truck", "qty": 2}'),
  ('ITM-T3', 'V-T2', 'vehicles', 'draft', 900, '{"title": "Hidden van", "qty": 1}');
-- With section04.sql (section 04) loaded: only verified suppliers can
-- be offered or accept jobs, and verifying needs the category's documents on file. This records the
-- documents as an admin and verifies every test supplier that isn't verified yet. Does nothing
-- without section04.sql.
do $$
declare v record; d integer; adm text := (select user_id::text from public.admins limit 1);
begin
  if to_regclass('public.supplier_documents') is null then return; end if;
  perform set_config('request.jwt.claim.sub', adm, false); perform set_config('test.uid', adm, false);
  for v in select id, cat from public.vendors where not verified loop
    foreach d in array public.supplier_required_docs(v.cat) loop
      insert into public.supplier_documents (vendor_id, doc_index, label, note) values (v.id, d, 'Document ' || d, 'Test document');
    end loop;
    update public.vendors set verified = true where id = v.id;
  end loop;
  perform set_config('request.jwt.claim.sub', '', false); perform set_config('test.uid', '', false);
end $$;

-- ---------- OC-301: catalog, package inclusions, market/currency, availability ----------
select t.as_user(null, 'anon');
select t.ok((select count(*) from public.market_items where id like 'ITM-T%') = 2, 'OC-301 visitors see only live listings in the catalog');
select t.ok((select price from public.market_items where id = 'ITM-T1') = 1100, 'OC-301 catalog price is the supplier rate plus the 10% camera fee (1000 → 1100)');
select t.ok((select data -> 'includes' from public.market_items where id = 'ITM-T1') = '["Body", "2 batteries", "Monitor"]'::jsonb, 'OC-301 package inclusions are returned with the listing');
select t.ok((select count(*) from public.items) = 0, 'OC-301 visitors cannot read supplier rates (items table returns nothing)');
reset role;
insert into public.availability_blocks (item_id, starts_on, ends_on, kind) values ('ITM-T1', public.riyadh_day(now()) + 30, public.riyadh_day(now()) + 31, 'unavailable');
select t.as_user(null, 'anon');
select t.ok((select count(*) from public.public_item_busy where item_id = 'ITM-T1') = 1, 'OC-301 availability: a blocked range shows as busy to visitors');
reset role;

-- ---------- OC-302: service requests ----------
select t.as_user(null, 'anon');
select t.refused($$insert into public.requests (ref, item_id, data) values ('MY-REF', 'ITM-T1', '{"name":"A","contact":"+966500000000","from":"2030-01-01"}')$$,
  'row-level security', 'OC-302 visitors cannot write requests directly or choose a reference number');
select t.refused(format($$select public.submit_request('ITM-T1', '{"contact":"+966500000000","from":"%s"}')$$, public.riyadh_day(now()) + 3), 'Add your name', 'OC-302 name is required');
select t.refused(format($$select public.submit_request('ITM-T1', '{"name":"Reem","from":"%s"}')$$, public.riyadh_day(now()) + 3), 'phone number or email', 'OC-302 contact is required');
select t.refused($$select public.submit_request('ITM-T1', '{"name":"Reem","contact":"+966500000000"}')$$, 'Pick a date', 'OC-302 start date is required');
select t.refused($$select public.submit_request('ITM-T1', '{"name":"Reem","contact":"+966500000000","from":"2020-01-01"}')$$, 'passed', 'OC-302 a past start date is refused');
select t.refused(format($$select public.submit_request('ITM-T1', '{"name":"Reem","contact":"+966500000000","from":"%s","to":"%s"}')$$, public.riyadh_day(now()) + 5, public.riyadh_day(now()) + 2), 'before the start', 'OC-302 end before start is refused');
select t.refused(format($$select public.submit_request('ITM-T1', '{"name":"Reem","contact":"+966500000000","from":"%s","qty":3}')$$, public.riyadh_day(now()) + 3), 'Only 1 available', 'OC-302 quantity above what the supplier has is refused');
select t.refused(format($$select public.submit_request('ITM-T3', '{"name":"Reem","contact":"+966500000000","from":"%s"}')$$, public.riyadh_day(now()) + 3), 'not available', 'OC-302 a request for an unpublished listing is refused');
select set_config('t.ref1', public.submit_request('ITM-T1', jsonb_build_object('name', ' Reem K. ', 'contact', '+966500000001', 'from', public.riyadh_day(now()) + 3, 'notes', 'Pharma spot'), 'key-request-0001'), false);
select t.ok(current_setting('t.ref1') ~ '^MKT-[0-9]{4}-[0-9]{5}$', 'OC-302 the database makes the reference number (' || current_setting('t.ref1') || ')');
select t.ok(public.submit_request('ITM-T1', jsonb_build_object('name', 'Reem K.', 'contact', '+966500000001', 'from', public.riyadh_day(now()) + 3), 'key-request-0001') = current_setting('t.ref1'),
  'OC-302/OC-304 sending the same request twice (same key) returns the same reference, no duplicate');
select t.ok(public.submit_request('ITM-T2', jsonb_build_object('name', 'Omar', 'contact', 'omar@example.com', 'from', public.riyadh_day(now()) + 4, 'qty', 2)) <> current_setting('t.ref1'),
  'OC-302 each new request gets its own reference');
reset role;
select t.ok((select count(*) from public.requests where idem_key = 'key-request-0001') = 1, 'OC-302 only one row exists for the repeated request');
select t.ok((select data ->> 'name' from public.requests where ref = current_setting('t.ref1')) = 'Reem K.' and (select data ->> 'company' from public.requests where ref = current_setting('t.ref1')) = 'Independent',
  'OC-302 stored fields are trimmed and defaulted');
select t.ok((select vendor_id from public.requests where ref = current_setting('t.ref1')) = 'V-T1', 'OC-302 the request is routed to the listing''s supplier');
-- Supplier ownership: sees only their own requests, can answer, can't rewrite the client's details.
select t.as_user('00000000-0000-0000-0000-0000000000b2', 'authenticated');
select t.ok((select count(*) from public.requests where ref = current_setting('t.ref1')) = 0, 'OC-302 another supplier cannot see the request');
reset role; select t.as_user('00000000-0000-0000-0000-0000000000b1', 'authenticated');
update public.requests set status = 'Accepted', data = data || '{"contact":"changed"}' where ref = current_setting('t.ref1');
reset role;
select t.ok((select status from public.requests where ref = current_setting('t.ref1')) = 'Accepted' and (select data ->> 'contact' from public.requests where ref = current_setting('t.ref1')) = '+966500000001',
  'OC-302 the supplier can accept but cannot change what the client asked');
select t.as_user('00000000-0000-0000-0000-0000000000b1', 'authenticated');
select t.refused(format($$update public.requests set status = 'Declined' where ref = '%s'$$, current_setting('t.ref1')), 'already been answered', 'OC-302 an answered request cannot be flipped');
reset role;

-- ---------- OC-303: quote versions, expiry, approval records, conversion ----------
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
insert into public.projects (id, title, client_name, request_ref) values ('PRJ-T1', 'Test shoot', 'Client A', current_setting('t.ref1'));
insert into public.project_lines (id, project_id, item_id, starts_at, ends_at, supplier_cost, sell_price) values
  ('L1', 'PRJ-T1', 'ITM-T1', date_trunc('day', now()) + interval '10 days 6 hours', date_trunc('day', now()) + interval '10 days 18 hours', 1000, 1200);
select t.refused($$update public.projects set status = 'quoted' where id = 'PRJ-T1'$$, 'Send the quote first', 'OC-303 a project cannot be marked "quote sent" without a saved version');
select t.refused($$update public.projects set status = 'confirmed' where id = 'PRJ-T1'$$, 'approval', 'OC-303 a project cannot be confirmed without a recorded approval');
select set_config('t.q1', public.send_quote('PRJ-T1', 7), false);
select t.ok((select version = 1 and total = 1200 and status = 'sent' and valid_until > now() + interval '6 days' from public.project_quotes where id = current_setting('t.q1')), 'OC-303 sending saves version 1 with its total and expiry');
select t.ok((select status from public.projects where id = 'PRJ-T1') = 'quoted', 'OC-303 the project shows the quote as sent');
select t.ok(public.send_quote('PRJ-T1', 7) = current_setting('t.q1'), 'OC-303/OC-304 pressing send again with nothing changed keeps version 1 (idempotent)');
update public.project_lines set sell_price = 1500 where id = 'L1';
select t.refused(format($$select public.record_quote_approval('%s', 'Reem', 'email')$$, current_setting('t.q1')), 'changed after version 1', 'OC-303 an approval cannot be recorded on a version that no longer matches the prices');
select set_config('t.q2', public.send_quote('PRJ-T1', 7), false);
select t.ok((select version from public.project_quotes where id = current_setting('t.q2')) = 2 and (select status from public.project_quotes where id = current_setting('t.q1')) = 'superseded',
  'OC-303 a changed quote is sent as version 2 and version 1 is marked replaced');
select t.refused(format($$select public.record_quote_approval('%s', 'Reem', 'email')$$, current_setting('t.q1')), 'replaced', 'OC-303 a replaced version cannot be approved');
select t.refused(format($$select public.record_quote_approval('%s', '', 'email')$$, current_setting('t.q2')), 'who approved', 'OC-303 the approver''s name is required');
select t.refused(format($$select public.record_quote_approval('%s', 'Reem', 'telepathy')$$, current_setting('t.q2')), 'how the client approved', 'OC-303 the approval method is required');
select t.refused($$insert into public.project_quotes (project_id, version, total, lines, valid_until, status, approved_by_name, approval_method, approved_at) values ('PRJ-T1', 9, 1, '{}', now() + interval '1 day', 'approved', 'Me', 'email', now())$$,
  'row-level security', 'OC-303 staff cannot write an approval record directly (only through the function)');
reset role;
-- Expiry: age version 2 past its date.
update public.project_quotes set valid_until = now() - interval '1 minute' where id = current_setting('t.q2');
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
select t.refused(format($$select public.record_quote_approval('%s', 'Reem', 'email')$$, current_setting('t.q2')), 'expired', 'OC-303 an expired version cannot be approved');
select t.ok(public.expire_quotes() = 1, 'OC-303 the expiry sweep finds the out-of-date version');
reset role;
select t.ok((select status from public.project_quotes where id = current_setting('t.q2')) = 'expired', 'OC-303 the expired version is marked expired');
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
select set_config('t.q3', public.send_quote('PRJ-T1', 14), false);
select public.record_quote_approval(current_setting('t.q3'), 'Reem K.', 'email', 'Approved by email 10:42');
select public.record_quote_approval(current_setting('t.q3'), 'Someone else', 'phone');   -- a second press changes nothing
reset role;
select t.ok((select status = 'approved' and approved_by_name = 'Reem K.' and approval_method = 'email' and recorded_by = 'ST-test' and approved_at is not null and version = 3
  from public.project_quotes where id = current_setting('t.q3')), 'OC-303 the approval record keeps version, who approved, how, when and who recorded it (second press ignored)');
select t.ok((select status from public.projects where id = 'PRJ-T1') = 'confirmed', 'OC-303 approving the latest version confirms the project (conversion to a booking)');
select t.ok((select lines -> 'lines' -> 0 ->> 'sell_price' from public.project_quotes where id = current_setting('t.q3'))::numeric = 1500, 'OC-303 the version keeps the quoted prices as sent');

-- ---------- OC-304: checkout totals, booking lifecycle, idempotency, confirmation notifications ----------
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
insert into public.project_lines (id, project_id, item_id, qty, starts_at, ends_at, supplier_cost, sell_price) values
  ('L2', 'PRJ-T1', 'ITM-T2', 2, date_trunc('day', now()) + interval '10 days 6 hours', date_trunc('day', now()) + interval '10 days 18 hours', 2400, 3000);
insert into public.addon_requests (id, line_id, origin, description, supplier_price, sell_price, status) values ('AD1', 'L2', 'one_click', 'Canopy', 500, 700, 'approved');
select t.ok((public.quote_snapshot('PRJ-T1') ->> 'total')::numeric = 1500 + 3000 + 700, 'OC-304 the total is the sum of every live service plus approved extras (5200)');
update public.project_lines set status = 'cancelled' where id = 'L2';
select t.ok((public.quote_snapshot('PRJ-T1') ->> 'total')::numeric = 1500, 'OC-304 a cancelled service and its extras drop out of the total');
select t.refused($$update public.project_lines set status = 'accepted' where id = 'L1'$$, 'Only an offered job', 'OC-304 lifecycle: a job cannot jump from draft to accepted');
update public.project_lines set status = 'offered' where id = 'L1';
reset role;
select t.ok((select count(*) from public.notifications where line_id = 'L1' and kind = 'job_offer') = 1, 'OC-304 offering the job notifies the supplier');
select t.as_user('00000000-0000-0000-0000-0000000000b1', 'authenticated');
select public.respond_job('L1', true);
select t.refused($$select public.respond_job('L1', true)$$, 'no longer waiting', 'OC-304 a second accept press is refused, not double-booked');
reset role;
select t.ok((select status from public.project_lines where id = 'L1') = 'accepted', 'OC-304 the supplier''s acceptance confirms the booking');
select t.as_user(null, 'anon');
select t.ok((select count(*) from public.public_item_busy where id = 'L1') = 1, 'OC-304 the confirmed booking shows as busy on the public calendar');
reset role;

-- ---------- OC-305 / OC-306: subscriptions ----------
select t.ok(not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name ~ 'subscription|plan|entitlement'),
  'OC-305/OC-306 no subscription, plan or entitlement tables exist (not built: marked N)');

-- ---------- OC-307: rescheduling, cancellation, release of holds ----------
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
update public.project_lines set starts_at = starts_at + interval '7 days', ends_at = ends_at + interval '7 days' where id = 'L1';
reset role;
select t.ok((select status = 'offered' and responded_at is null from public.project_lines where id = 'L1'), 'OC-307 moving an accepted job to new dates sends it back to the supplier to accept');
select t.ok((select count(*) from public.notifications where line_id = 'L1' and kind = 'job_change' and body like 'New dates:%') = 1
  and (select count(*) from public.notifications where line_id = 'L1' and kind = 'job_offer') = 1, 'OC-307 the supplier gets one "New dates" message (no duplicate offer)');
select t.as_user(null, 'anon');
select t.ok((select count(*) from public.public_item_busy where id = 'L1') = 0, 'OC-307 the old dates are released while the supplier re-confirms');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
select t.refused($$update public.project_lines set starts_at = (current_date + 30)::timestamptz + interval '3 hours', ends_at = (current_date + 30)::timestamptz + interval '15 hours' where id = 'L1'$$,
  'Not available', 'OC-307 a job cannot be moved onto blocked dates');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000000b1', 'authenticated');
select public.respond_job('L1', true);
reset role;
select t.as_user('00000000-0000-0000-0000-0000000000c1', 'authenticated');
update public.project_lines set status = 'cancelled', cancel_reason = 'Client moved the shoot' where id = 'L1';
reset role;
select t.ok((select cancelled_at is not null and cancel_reason = 'Client moved the shoot' from public.project_lines where id = 'L1'), 'OC-307 cancelling records when and why');
select t.ok(exists (select 1 from public.notifications where line_id = 'L1' and kind = 'job_change' and body like 'Cancelled:%Client moved the shoot%'), 'OC-307 the supplier is told about the cancellation and the reason');
select t.as_user(null, 'anon');
select t.ok((select count(*) from public.public_item_busy where id = 'L1') = 0, 'OC-307 a cancelled booking releases the calendar');
reset role;

-- ---------- OC-308: customer portal ----------
select t.ok(not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name ~ 'customer|client_account'),
  'OC-308 no customer accounts or portal tables exist (not built: marked N)');
select t.as_user('00000000-0000-0000-0000-0000000000b1', 'authenticated');
select t.ok((select count(*) from public.supplier_jobs where project_id = 'PRJ-T1') = 1 and not exists (select 1 from information_schema.columns where table_name = 'supplier_jobs' and column_name in ('client_name', 'client_contact', 'sell_price')),
  'OC-308 suppliers see their own jobs without client details or One Click''s price');
select t.ok((select count(*) from public.project_quotes) = 0, 'OC-308 suppliers cannot read quotes or approval records');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000000b2', 'authenticated');
select t.ok((select count(*) from public.supplier_jobs where id = 'L1') = 0, 'OC-308 another supplier cannot see the job');
reset role;
