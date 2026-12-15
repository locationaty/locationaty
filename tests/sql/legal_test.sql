-- Section 05 tests (OC-501 to OC-508), run by tests/sql/run.sh on a throwaway database.
-- Part A runs with live enforcement OFF (as shipped): nothing is blocked, everything is recorded.
-- Part B switches it on in this test database only, as legal's approval would, and checks each rule.
\set ON_ERROR_STOP 1
set client_min_messages = notice;

create schema t;
grant usage on schema t to anon, authenticated;
create function t.ok(c boolean, label text) returns void language plpgsql as $$
begin
  if c is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok - %', label;
end $$;
create function t.throws(q text, pat text, label text) returns void language plpgsql as $$
begin
  begin execute q;
  exception when others then
    if sqlerrm !~* pat then raise exception 'FAIL: % (wrong error: %)', label, sqlerrm; end if;
    raise notice 'ok - %', label;
    return;
  end;
  raise exception 'FAIL: % (no error)', label;
end $$;
-- Switch who is signed in: as_(user id, role). No role = the database owner (the system).
create function t.as_(sub text, r text) returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claim.sub', coalesce(sub, ''), false);
  if r is not null then execute format('set role %I', r); end if;
end $$;
grant execute on function t.as_(text, text) to anon, authenticated;
grant execute on all functions in schema t to anon, authenticated;

-- People: admin, legal approver, legal reviewer, staff, suppliers.
\set adm   '00000000-0000-0000-0000-00000000000a'
\set appr  '00000000-0000-0000-0000-00000000000b'
\set rev   '00000000-0000-0000-0000-00000000000c'
\set stf   '00000000-0000-0000-0000-00000000000d'
\set u1    '00000000-0000-0000-0000-000000000001'
\set u2    '00000000-0000-0000-0000-000000000002'
\set u4    '00000000-0000-0000-0000-000000000004'
\set u5    '00000000-0000-0000-0000-000000000005'
\set u6    '00000000-0000-0000-0000-000000000006'
\set u7    '00000000-0000-0000-0000-000000000007'
\set u8    '00000000-0000-0000-0000-000000000008'
\set u9    '00000000-0000-0000-0000-000000000009'
\set as_sys   'select t.as_(null, null);'
\set as_adm   'select t.as_(''00000000-0000-0000-0000-00000000000a'', ''authenticated'');'
\set as_appr  'select t.as_(''00000000-0000-0000-0000-00000000000b'', ''authenticated'');'
\set as_rev   'select t.as_(''00000000-0000-0000-0000-00000000000c'', ''authenticated'');'
\set as_stf   'select t.as_(''00000000-0000-0000-0000-00000000000d'', ''authenticated'');'
\set as_u1    'select t.as_(''00000000-0000-0000-0000-000000000001'', ''authenticated'');'
\set as_u2    'select t.as_(''00000000-0000-0000-0000-000000000002'', ''authenticated'');'
\set as_u5    'select t.as_(''00000000-0000-0000-0000-000000000005'', ''authenticated'');'
\set as_u7    'select t.as_(''00000000-0000-0000-0000-000000000007'', ''authenticated'');'
\set as_u8    'select t.as_(''00000000-0000-0000-0000-000000000008'', ''authenticated'');'
\set as_u9    'select t.as_(''00000000-0000-0000-0000-000000000009'', ''authenticated'');'
\set as_anon  'select t.as_(null, ''anon'');'

:as_sys
insert into auth.users (id, email) values
  (:'adm', 'admin@test.invalid'), (:'appr', 'approver@test.invalid'), (:'rev', 'reviewer@test.invalid'), (:'stf', 'staff@test.invalid'),
  (:'u1', 's1@test.invalid'), (:'u2', 's2@test.invalid'), (:'u4', 's4@test.invalid'), (:'u5', 's5@test.invalid'),
  (:'u6', 's6@test.invalid'), (:'u7', 's7@test.invalid'), (:'u8', 's8@test.invalid'), (:'u9', 'no-role@test.invalid');
insert into public.admins (user_id) values (:'adm');
insert into public.legal_team (user_id, role) values (:'appr', 'approver'), (:'rev', 'reviewer');
insert into public.staff (id, user_id, name) values ('ST-test', :'stf', 'Test staff');
insert into public.vendors (id, user_id, cat, company, data) values
  ('V1', :'u1', 'crew', 'Crew One', '{"email":"crew.one@test.invalid","phone":"0501234567"}'),
  ('V2', :'u2', 'cameras', 'Cameras Two', '{"email":"cam.two@test.invalid"}'),
  ('V3', null, 'vehicles', 'Vehicles Three', '{}'),
  ('V5', :'u5', 'production', 'Prod Five', '{"email":"banned.person@test.invalid","phone":"0559998877"}'),
  ('V7', :'u7', 'crew', 'Crew Seven', '{"email":"seven@test.invalid"}'),
  ('V8', :'u8', 'crew', 'Crew Eight', '{"email":"eight@test.invalid"}');
set session_replication_role = replica;      -- fixture: mark the suppliers verified (section 04 only offers jobs to verified suppliers)
update public.vendors set verified = true;
set session_replication_role = origin;
insert into public.projects (id, title, client_name, status) values ('PRJ-T1', 'Test shoot', 'Test client', 'confirmed');
insert into public.project_lines (id, project_id, vendor_id, description, starts_at, ends_at, address, map_url, instructions) values
  ('L1', 'PRJ-T1', 'V1', 'Grip crew', now() + interval '10 days', now() + interval '11 days', 'Secret street 1', 'https://maps.test/1', 'Gate code 1234'),
  ('L2', 'PRJ-T1', 'V1', 'Grip crew day 2', now() + interval '12 days', now() + interval '13 days', 'Secret street 2', 'https://maps.test/2', 'Gate code 5678'),
  ('L3', 'PRJ-T1', 'V2', 'Camera package', now() + interval '10 days', now() + interval '11 days', 'Secret street 3', null, null);
insert into auth.sessions (user_id) values (:'u1'), (:'u2'), (:'u2');

-- ============================================================================================ --
-- PART A: live enforcement OFF (as shipped)
-- ============================================================================================ --
select t.ok(not public.legal_enforced(), 'switch: live enforcement ships off');

-- OC-501 agreements by provider type and jurisdiction ------------------------------------------
select t.ok((select count(*) = 2 from public.agreements where id in ('AG-nda-1', 'AG-nc-1') and published_at is null and body like '[PLACEHOLDER%'),
            'OC-501: NDA and non-circumvention seeded as unpublished placeholders');
select t.ok(public.required_agreement_kinds('V1') = '{nda,non_circumvention,supplier_terms}', 'OC-501: a provider must sign terms, NDA and non-circumvention in SA');
:as_adm
select t.throws($$update public.agreements set published_at = now() where id = 'AG-nda-1'$$, 'approval', 'OC-501: publishing needs legal''s approval reference');
select t.throws($$update public.agreements set published_at = now(), legal_approval_ref = 'MEMO-1 2026-12-15' where id = 'AG-nda-1'$$, 'jurisdiction', 'OC-501: publishing needs an approved jurisdiction');
select t.throws($$update public.legal_jurisdictions set approved = true where code = 'SA'$$, 'approval', 'OC-501: approving a jurisdiction needs a reference');
update public.legal_jurisdictions set approved = true, approval_ref = 'TEST approval only' where code = 'SA';
select t.throws($$update public.agreements set published_at = now(), legal_approval_ref = 'MEMO-1 2026-12-15' where id = 'AG-nda-1'$$, 'placeholder', 'OC-501: placeholder wording can''t be published');
insert into public.agreements (id, kind, version, title, body, jurisdiction, provider_type, legal_approval_ref, published_at) values
  ('T-terms', 'supplier_terms', 50, 'Test terms', 'Test wording used only by the automated test.', 'SA', null, 'TEST-REF', now()),
  ('T-nda', 'nda', 50, 'Test NDA', 'Test NDA wording used only by the automated test.', 'SA', null, 'TEST-REF', now()),
  ('T-nda-cam', 'nda', 51, 'Test camera NDA', 'Test camera NDA wording used only by the automated test.', 'SA', 'cameras', 'TEST-REF', now()),
  ('T-nc', 'non_circumvention', 50, 'Test NC', 'Test non-circumvention wording used only by the automated test.', 'SA', null, 'TEST-REF', now());
select t.ok((select body_sha256 = encode(extensions.digest(convert_to(title || E'\n\n' || body, 'UTF8'), 'sha256'), 'hex') from public.agreements where id = 'T-nda'),
            'OC-501/503: each version stores the SHA-256 of its exact text');
select t.throws($$update public.agreements set body = 'changed' where id = 'T-nda'$$, '.', 'OC-501: a published version can''t be edited');
select t.ok(public.current_agreement_for('nda', 'V2') = 'T-nda-cam' and public.current_agreement_for('nda', 'V1') = 'T-nda',
            'OC-501: the provider-type version wins over the all-types version');
insert into public.legal_jurisdictions (code, name) values ('AE', 'United Arab Emirates');
insert into public.vendor_legal_profile (vendor_id, jurisdiction) values ('V3', 'AE');
:as_sys
select t.ok(public.required_agreement_kinds('V3') = '{}' and public.current_agreement_for('nda', 'V3') is null,
            'OC-501: a supplier in another jurisdiction gets only that jurisdiction''s agreements');
:as_adm
select t.throws($$insert into public.agreements (id, kind, version, title, body, jurisdiction, legal_approval_ref, published_at)
                  values ('T-ae', 'nda', 1, 'AE NDA', 'Some final wording for the test.', 'AE', 'TEST-REF', now())$$,
                'jurisdiction', 'OC-501: can''t publish in an unapproved jurisdiction');
:as_u1
select t.throws($$insert into public.vendor_legal_profile (vendor_id, jurisdiction) values ('V1', 'AE')$$, 'row-level', 'OC-501: suppliers can''t choose their own jurisdiction');
select t.ok((select count(*) = 3 from public.agreements where id in ('T-terms', 'T-nda', 'T-nc')) and (select count(*) = 0 from public.agreements where id = 'AG-nda-1'),
            'OC-501: suppliers read published agreements only');

-- OC-503 signature evidence ---------------------------------------------------------------------
select set_config('request.headers', '{"x-forwarded-for":"203.0.113.9, 10.0.0.1","user-agent":"test"}', false);
select t.throws($$select public.sign_agreement('T-nda', 'Crew One', 'ok', 'test-agent')$$, 'Confirm', 'OC-503: consent is required');
select t.throws($$select public.sign_agreement('T-nda-cam', 'Crew One', 'I have read and accept these terms', 'ua')$$, 'replaced|not found', 'OC-503: can''t sign a version that isn''t theirs');
select public.sign_agreement('T-nda', 'Crew One', 'I have read and accept the NDA', 'test-agent') as nda_sig \gset
select t.ok((select agreement_version = 50 and body_sha256 = (select body_sha256 from public.agreements where id = 'T-nda')
                    and signer_user_id = :'u1' and ip_address = '203.0.113.9' and consent_text like 'I have read%' and accepted_at is not null
             from public.agreement_acceptances where id = :'nda_sig'), 'OC-503: version, hash, time, consent, signer and IP stored');
select t.throws($$select public.sign_agreement('T-nda', 'Crew One', 'I have read and accept the NDA', 'x')$$, 'already', 'OC-503: one signature per version');
select public.accept_agreement('T-terms', 'Crew One', 'test-agent');
select t.ok(public.legal_eligibility('V1') -> 'missing_agreements' = '["non_circumvention"]'::jsonb, 'OC-503: the older accept_agreement path still records a signature');
select t.throws(format($$select public.attach_signed_pdf(%L, 'signed/V2/x.pdf', repeat('a', 64))$$, :'nda_sig'), 'Upload', 'OC-503: a signed PDF must go in the signer''s own folder');
select public.attach_signed_pdf(:'nda_sig', 'signed/V1/' || :'nda_sig' || '.pdf', repeat('a', 64));
select t.throws(format($$select public.attach_signed_pdf(%L, 'signed/V1/%s.pdf', repeat('b', 64))$$, :'nda_sig', :'nda_sig'), 'already', 'OC-503: a signed PDF attaches once');
:as_sys
select t.throws(format($$update public.agreement_acceptances set consent_text = 'changed' where id = %L$$, :'nda_sig'), 'can''t be changed', 'OC-503: signature records are locked');
select t.throws(format($$delete from public.agreement_acceptances where id = %L$$, :'nda_sig'), 'can''t be deleted', 'OC-503: signature records can''t be deleted');
insert into storage.objects (bucket_id, name) values ('legal-docs', 'signed/V1/' || :'nda_sig' || '.pdf'), ('legal-docs', 'incidents/NCI-x/a.pdf');
select t.ok((select public from storage.buckets where id = 'legal-docs') = false, 'OC-503: the legal-docs bucket is private');
:as_u1
select t.ok((select count(*) from storage.objects where bucket_id = 'legal-docs') = 1, 'OC-503: a supplier sees only their own signed PDF');
select t.ok(public.open_signed_pdf(:'nda_sig') like 'signed/V1/%', 'OC-503: a supplier opens their own signed copy');
:as_u2
select t.ok((select count(*) from storage.objects where bucket_id = 'legal-docs') = 0, 'OC-503: other suppliers see none');
select t.throws(format($$select public.open_signed_pdf(%L)$$, :'nda_sig'), 'not found', 'OC-503: other suppliers can''t open it');
:as_stf
select t.ok((select count(*) from storage.objects where bucket_id = 'legal-docs') = 0, 'OC-503: staff outside the legal team see none');
:as_rev
select t.ok((select count(*) from storage.objects where bucket_id = 'legal-docs') = 2, 'OC-503: the legal team sees signed copies and evidence');

-- OC-502 server-side prerequisites, shadow mode -----------------------------------------------
:as_stf
update public.project_lines set status = 'offered' where id in ('L1', 'L3');
:as_u1
select public.respond_job('L1', true);
select t.ok((select status from public.supplier_jobs where id = 'L1') = 'accepted', 'OC-502 (off): an unsigned supplier can still accept while enforcement is off');
select t.ok((select address = 'Secret street 1' and not details_locked from public.supplier_jobs where id = 'L1'), 'OC-502 (off): job details stay visible while off');
select t.ok((public.legal_eligibility('V1') ->> 'eligible')::boolean and not (public.legal_eligibility('V1') ->> 'would_be_eligible')::boolean
            and public.legal_eligibility('V1') -> 'missing_agreements' = '["non_circumvention"]'::jsonb,
            'OC-502: eligibility answer for section 04 (eligible, would_be_eligible, missing)');
select t.throws($$select public.legal_eligibility('V2')$$, 'not found', 'OC-502: a supplier can''t read another supplier''s eligibility');
:as_rev
select t.ok(exists (select 1 from public.legal_audit where action = 'shadow_block' and subject_id = 'L1'), 'OC-502 (off): the would-be block is written to the audit trail');

-- OC-506 restrictions, recorded but not enforced ----------------------------------------------
:as_stf
select t.throws($$insert into public.account_restrictions (vendor_id, kind, reason, decision_ref, ends_at) values ('V2', 'suspension', 'Repeated no-shows on jobs', 'DEC-1', now() + interval '7 days')$$,
                'row-level|approver', 'OC-506: staff can''t restrict an account');
:as_rev
select t.throws($$insert into public.account_restrictions (vendor_id, kind, reason, decision_ref, ends_at) values ('V2', 'suspension', 'Repeated no-shows on jobs', 'DEC-1', now() + interval '7 days')$$,
                'row-level|approver', 'OC-506: a legal reviewer can''t restrict an account');
:as_appr
select t.throws($$insert into public.account_restrictions (vendor_id, kind, reason, decision_ref) values ('V2', 'suspension', 'Repeated no-shows on jobs', 'DEC-1')$$, 'check', 'OC-506: a suspension needs an end date');
select t.throws($$insert into public.account_restrictions (vendor_id, kind, reason, decision_ref, ends_at) values ('V2', 'termination', 'Repeated no-shows on jobs', 'DEC-1', now() + interval '1 day')$$, 'check', 'OC-506: a termination has no end date');
select t.throws($$insert into public.account_restrictions (vendor_id, kind, reason, decision_ref, ends_at) values ('V2', 'suspension', 'short', 'DEC-1', now() + interval '7 days')$$, 'check', 'OC-506: a reason is required');
insert into public.account_restrictions (id, vendor_id, kind, reason, decision_ref, starts_at, ends_at)
values ('RST-v2', 'V2', 'suspension', 'Repeated no-shows on confirmed jobs', 'DEC-1', now() - interval '3 days', now() + interval '7 days');
select t.ok((select created_by = :'appr' and starts_at > now() - interval '1 minute' and sessions_revoked_at is null from public.account_restrictions where id = 'RST-v2'),
            'OC-506: start can''t be backdated, creator recorded, no session revocation while off');
:as_sys
select t.ok((select banned_until is null from auth.users where id = :'u2') and (select count(*) = 2 from auth.sessions where user_id = :'u2'),
            'OC-506 (off): sessions untouched while off');
select t.throws($$delete from public.account_restrictions where id = 'RST-v2'$$, 'kept', 'OC-506: a restriction can''t be deleted');
select t.throws($$update public.account_restrictions set ends_at = now() + interval '30 days' where id = 'RST-v2'$$, 'edited', 'OC-506: a restriction can''t be edited, even by the database owner');
:as_u2
select t.ok((select count(*) = 1 from public.supplier_legal_cases where subject_id = 'RST-v2' and state = 'recorded'), 'OC-506: a supplier sees their own restriction');
:as_stf
update public.project_lines set status = 'declined' where id = 'L3';
update public.project_lines set status = 'offered' where id = 'L3';
select t.ok((select status from public.project_lines where id = 'L3') = 'offered', 'OC-506 (off): offering a restricted supplier is only logged while off');

-- OC-507 identity duplicates, restricted list, risk signals -----------------------------------
:as_sys
insert into public.vendors (id, user_id, cat, company, data) values ('V4', :'u4', 'crew', 'Crew Four', '{"email":"other@test.invalid","phone":"+966 50 123 4567"}');
select t.ok(exists (select 1 from public.legal_flags where vendor_id = 'V4' and kind = 'duplicate_identity' and matched_vendor = 'V1' and matched_kinds = '{phone}'),
            'OC-507: the same phone written another way flags a possible duplicate');
select t.ok((select count(*) from public.identity_signals where vendor_id = 'V1') = 2 and (select bool_and(value_hash ~ '^[0-9a-f]{64}$') from public.identity_signals),
            'OC-507: only keyed hashes are stored, never raw values');
select t.ok(not (public.legal_eligibility('V4') ->> 'restricted')::boolean, 'OC-507: a possible duplicate goes for review and is never blocked automatically');
select t.throws($$insert into public.restricted_identities (kind, value_hash, reason) values ('ip', repeat('a', 64), 'IP based block attempt')$$, 'check', 'OC-507: the restricted list can''t hold an IP address');
select t.throws($$insert into public.restricted_identities (kind, value_hash, reason) values ('device', repeat('a', 64), 'Device based block attempt')$$, 'check', 'OC-507: the restricted list can''t hold a device');
:as_u1
select t.ok(public.record_sign_in_signals('device-abcdef-123') = 0, 'OC-507 (off): device and network signals aren''t collected before legal approves');
select t.ok((select count(*) from public.legal_flags) = 0 and (select count(*) from public.restricted_identities) = 0 and (select count(*) from public.identity_signals) = 0,
            'OC-507: suppliers can''t read flags, the restricted list or signals');
select t.throws($$select public.record_identity_signals('V1', '{"national_id":"1012345678"}')$$, 'staff', 'OC-507: suppliers can''t record identity details');
select t.throws($$select public.screen_vendor('V1')$$, 'permission', 'OC-507: screening is internal');
select t.throws($$select public.signal_hash('email', 'x@y.zz')$$, 'permission', 'OC-507: hashing is internal (the key never leaves the database)');
select t.throws($$select * from public.legal_secrets$$, 'permission', 'OC-507: the hashing key can''t be read');
:as_stf
select t.ok((select count(*) from public.legal_flags) = 0, 'OC-507: staff outside the legal team can''t read flags');
select t.ok(public.record_identity_signals('V8', '{"national_id":"1012345678","device":"dev-should-be-ignored"}') = 1, 'OC-507: staff record checked identity details (device ignored)');
:as_sys
select t.ok(not exists (select 1 from public.identity_signals where kind in ('device', 'ip')), 'OC-507 (off): no device or network signal stored at all');
:as_rev
select t.ok((select count(*) from public.legal_flags) >= 1, 'OC-507: the legal team reads flags');

-- OC-504 incidents ------------------------------------------------------------------------------
:as_u1
select t.throws($$insert into public.circumvention_incidents (vendor_id, summary) values ('V2', 'Supplier went around us with the client')$$, 'row-level|staff', 'OC-504: suppliers can''t file incidents');
:as_stf
insert into public.circumvention_incidents (id, vendor_id, project_id, line_id, summary, status, decision)
values ('NCI-T1', 'V1', 'PRJ-T1', 'L1', 'Client said the supplier offered to work directly for less.', 'decided', 'breach_confirmed');
select t.ok((select status = 'new' and decision is null and reported_by = :'stf' from public.circumvention_incidents where id = 'NCI-T1'), 'OC-504: intake always starts as new');
update public.circumvention_incidents set status = 'under_review' where id = 'NCI-T1';
select t.ok((select status from public.circumvention_incidents where id = 'NCI-T1') = 'new', 'OC-504: staff outside the legal team can''t review incidents');
:as_rev
select t.throws($$update public.circumvention_incidents set status = 'decided', decision = 'breach_confirmed', decision_rationale = 'Clear messages from the supplier to the client.' where id = 'NCI-T1'$$,
                'moves', 'OC-504: review can''t be skipped');
update public.circumvention_incidents set status = 'under_review', assigned_to = :'rev' where id = 'NCI-T1';
select t.throws($$update public.circumvention_incidents set status = 'decided', decision = 'breach_confirmed', decision_rationale = 'short' where id = 'NCI-T1'$$, 'reasons', 'OC-504: a decision needs its reasons');
select t.throws($$update public.circumvention_incidents set summary = 'Something else entirely, rewritten.' where id = 'NCI-T1'$$, 'original report', 'OC-504: the original report can''t be rewritten');
select t.throws($$insert into public.incident_evidence (incident_id, kind, storage_path, sha256) values ('NCI-T1', 'file', 'signed/V1/x.pdf', repeat('c', 64))$$, 'incidents/', 'OC-504: evidence files live in the incident''s folder');
insert into public.incident_evidence (id, incident_id, kind, storage_path, sha256) values ('EV-1', 'NCI-T1', 'file', 'incidents/NCI-T1/chat.png', repeat('c', 64));
insert into public.incident_evidence (id, incident_id, kind, note) values ('EV-2', 'NCI-T1', 'note', 'Client confirmed by phone on 14 Dec.');
:as_sys
select t.throws($$update public.incident_evidence set note = 'edited' where id = 'EV-2'$$, 'can''t be changed', 'OC-504: evidence can''t be edited');
:as_rev
select t.ok(public.open_evidence('EV-1') = 'incidents/NCI-T1/chat.png', 'OC-504: the legal team opens evidence');
select t.ok(exists (select 1 from public.legal_audit where action = 'evidence_opened' and detail ->> 'evidence' = 'EV-1' and actor = :'rev'), 'OC-504: each evidence access is logged');
update public.circumvention_incidents set status = 'decided', decision = 'breach_confirmed',
       decision_rationale = 'Messages show the supplier offered the client a direct deal.' where id = 'NCI-T1';
select t.ok((select decided_by = :'rev' and decided_at is not null from public.circumvention_incidents where id = 'NCI-T1'), 'OC-504: the decision and who decided are recorded');
select t.ok((select array_agg(action order by id) from public.legal_audit where subject_type = 'incident' and subject_id = 'NCI-T1' and action like 'incident_%')
            = '{incident_reported,incident_under_review,incident_decided}', 'OC-504: the decision audit has every step');
select t.throws($$update public.circumvention_incidents set status = 'under_review' where id = 'NCI-T1'$$, 'appeal', 'OC-504: a decided incident reopens only by appeal');
:as_u1
select t.ok((select count(*) = 1 from public.supplier_legal_cases where subject_id = 'NCI-T1') and (select count(*) = 0 from public.incident_evidence),
            'OC-504: the supplier sees the decision, not the evidence');

-- OC-505 penalty terms and decisions ----------------------------------------------------------
:as_sys
select t.ok((select count(*) = 4 from public.penalty_terms where status = 'draft' and description like '[PLACEHOLDER%' and amount is null), 'OC-505: four placeholder penalty terms, drafts, no amounts');
:as_rev
update public.penalty_terms set status = 'legal_approved', legal_approval_ref = 'MEMO-2' where id = 'PT-warning';
select t.ok((select status from public.penalty_terms where id = 'PT-warning') = 'draft', 'OC-505: a reviewer can''t approve penalty terms');
:as_adm
select t.throws($$update public.penalty_terms set status = 'legal_approved', legal_approval_ref = 'MEMO-2', suspension_days = 14 where id = 'PT-suspension'$$, 'placeholder', 'OC-505: placeholder text can''t be approved');
select t.throws($$update public.penalty_terms set status = 'legal_approved', legal_approval_ref = 'MEMO-2', description = 'Test suspension wording for the automated test.' where id = 'PT-suspension'$$,
                'length', 'OC-505: a suspension term needs its approved length');
select t.throws($$update public.penalty_terms set status = 'legal_approved', legal_approval_ref = 'MEMO-2', description = 'Test fee wording for the automated test.' where id = 'PT-fee'$$,
                'amount', 'OC-505: a fee term needs its approved amount');
update public.penalty_terms set status = 'legal_approved', legal_approval_ref = 'TEST-ONLY', suspension_days = 14,
       description = 'Test suspension wording for the automated test.' where id = 'PT-suspension';
select t.throws($$update public.penalty_terms set suspension_days = 30 where id = 'PT-suspension'$$, 'can''t be changed', 'OC-505: an approved term can''t be changed');
:as_rev
select t.throws($$select public.propose_penalty('NCI-T1', 'PT-fee', 'Breach confirmed with messages as evidence.', 'decisions/NCI-T1.pdf')$$, 'approved', 'OC-505: only legal-approved terms can be used');
select public.propose_penalty('NCI-T1', 'PT-suspension', 'Breach confirmed with written messages as evidence.', 'decisions/NCI-T1.pdf') as pen \gset
select t.throws(format($$select public.review_penalty(%L, true, 'Looks right to me')$$, :'pen'), 'approver', 'OC-505: a reviewer can''t approve a penalty');
:as_appr
select public.propose_penalty('NCI-T1', 'PT-suspension', 'Second proposal for the self-review test.', 'decisions/NCI-T1b.pdf') as pen_self \gset
select t.throws(format($$select public.review_penalty(%L, true, 'Approving my own proposal')$$, :'pen_self'), 'Someone other', 'OC-505: the proposer can''t review their own penalty');
select t.throws(format($$select public.review_penalty(%L, true, 'ok')$$, :'pen'), 'review note', 'OC-505: a review needs a note');
select public.review_penalty(:'pen', true, 'Evidence and decision document checked.');
select t.throws(format($$select public.enforce_penalty(%L)$$, :'pen'), 'Live enforcement is off', 'OC-505 (off): nothing is enforced before legal approves');
:as_sys
select t.throws(format($$update public.penalty_decisions set rationale = 'rewritten rationale text here' where id = %L$$, :'pen'), 'edited', 'OC-505: decisions can''t be edited');

-- OC-508 audit trail --------------------------------------------------------------------------
:as_sys
select t.throws($$update public.legal_audit set action = 'tampered'$$, 'can''t be changed', 'OC-508: audit entries can''t be changed');
select t.throws($$delete from public.legal_audit$$, 'retention', 'OC-508: audit entries can''t be deleted before the retention period');
:as_u1
select t.ok((select count(*) from public.legal_audit) = 0, 'OC-508: suppliers can''t read the audit trail');
:as_stf
select t.ok((select count(*) from public.legal_audit) = 0, 'OC-508: staff outside the legal team can''t read it');
select t.throws($$select public.set_legal_retention(30, 365, 365)$$, 'admin', 'OC-508: only an admin changes retention');
update public.legal_settings set enforcement_live = true;
select t.ok(not public.legal_enforced(), 'switch: a direct update can''t flip it');
:as_rev
select t.ok(not exists (select 1 from public.legal_audit where detail::text ~ '0501234567|crew\.one@'), 'OC-508: the audit trail never holds raw identity values');

-- ============================================================================================ --
-- PART B: live enforcement ON (test database only)
-- ============================================================================================ --
:as_stf
select t.throws($$select public.set_legal_enforcement(true, 'LEGAL-OK')$$, 'admin', 'switch: only an admin can switch it on');
:as_adm
select t.throws($$select public.set_legal_enforcement(true, null)$$, 'written approval', 'switch: needs legal''s approval reference');
select t.ok((public.legal_readiness() -> 'unpublished_required') = '[]'::jsonb, 'switch: readiness shows every required agreement published');
select public.set_legal_enforcement(true, 'TEST approval, test database only');
select t.ok(public.legal_enforced(), 'switch: on, with the approval recorded');
:as_sys
select t.ok((select banned_until > now() + interval '6 days' from auth.users where id = :'u2') and (select count(*) = 0 from auth.sessions where user_id = :'u2')
            and (select sessions_revoked_at is not null from public.account_restrictions where id = 'RST-v2'),
            'OC-506: switching on signs the suspended supplier out and bans sign-in until the end date');
select t.ok((select count(*) = 1 from auth.sessions where user_id = :'u1'), 'OC-506: other suppliers keep their sessions');

-- OC-502 / OC-506 enforced on offers and acceptance
:as_stf
update public.project_lines set status = 'declined' where id = 'L3';
select t.throws($$update public.project_lines set status = 'offered' where id = 'L3'$$, 'restricted', 'OC-506: a suspended supplier can''t be offered (assigned) jobs');
update public.project_lines set status = 'offered' where id = 'L2';
:as_u1
select t.ok((select details_locked and address is null and map_url is null and instructions is null from public.supplier_jobs where id = 'L2'),
            'OC-502: address, map and instructions hidden until the agreements are signed');
select t.throws($$select public.respond_job('L2', true)$$, 'required agreements', 'OC-502: the server refuses acceptance without the signatures');
update public.project_lines set status = 'accepted' where id = 'L2';
select t.ok((select status from public.supplier_jobs where id = 'L2') = 'offered', 'OC-502: no direct way around the server check');
select public.sign_agreement('T-nc', 'Crew One', 'I have read and accept the non-circumvention agreement', 'test-agent');
select public.respond_job('L2', true);
select t.ok((select status = 'accepted' and not details_locked and address = 'Secret street 2' from public.supplier_jobs where id = 'L2'), 'OC-502: after signing, acceptance works and details show');
select t.ok((public.legal_eligibility('V1') ->> 'eligible')::boolean, 'OC-502: eligible once everything is signed');

-- OC-505 / OC-506 enforcement through a penalty
:as_adm
select public.enforce_penalty(:'pen');
select t.ok((select status = 'enforced' and restriction_id is not null from public.penalty_decisions where id = :'pen'), 'OC-505: the approved, reviewed penalty is enforced');
select t.ok((select kind = 'suspension' and ends_at between now() + interval '13 days' and now() + interval '15 days'
             from public.account_restrictions where penalty_id = :'pen'), 'OC-506: suspension with the approved length');
select t.ok((public.legal_eligibility('V1') ->> 'restricted')::boolean and not (public.legal_eligibility('V1') ->> 'eligible')::boolean, 'OC-506: a suspended supplier is not eligible');
:as_sys
select t.ok((select banned_until > now() from auth.users where id = :'u1') and (select count(*) = 0 from auth.sessions where user_id = :'u1'), 'OC-506: sessions revoked on enforcement');
:as_u1
select t.ok((select details_locked from public.supplier_jobs where id = 'L2'), 'OC-506: a suspended supplier loses access to job details');

-- OC-508 appeal against the penalty
select public.file_appeal('penalty', :'pen', 'The messages were about a different client, not a One Click booking.') as apl \gset
select t.throws(format($$select public.file_appeal('penalty', %L, 'A second appeal on the same penalty, should fail.')$$, :'pen'), 'duplicate|unique', 'OC-508: one open appeal at a time');
:as_rev
select t.throws(format($$select public.resolve_appeal(%L, 'overturned', 'The evidence relates to another client.')$$, :'apl'), 'approver', 'OC-508: a reviewer can''t decide appeals');
:as_appr
select t.throws(format($$select public.resolve_appeal(%L, 'overturned', 'The evidence relates to another client.')$$, :'apl'), 'Someone other', 'OC-508: the original reviewer can''t decide the appeal');
:as_adm
select public.resolve_appeal(:'apl', 'overturned', 'The evidence relates to another client, not a One Click booking.');
select t.ok((select status from public.penalty_decisions where id = :'pen') = 'overturned'
            and (select lifted_at is not null from public.account_restrictions where penalty_id = :'pen'), 'OC-508: overturning lifts the penalty and the suspension');
:as_sys
select t.ok((select banned_until is null from auth.users where id = :'u1'), 'OC-508: the sign-in ban is cleared after the appeal');
:as_u1
select t.ok((public.legal_eligibility('V1') ->> 'eligible')::boolean, 'OC-508: the supplier is eligible again');

-- OC-508 reinstatement
:as_rev
select t.throws($$select public.reinstate('RST-v2', 'Agreed with the supplier on a plan.')$$, 'approver', 'OC-508: a reviewer can''t reinstate');
:as_appr
select t.throws($$select public.reinstate('RST-v2', 'ok')$$, 'reason', 'OC-508: reinstatement needs a reason');
select public.reinstate('RST-v2', 'Supplier explained the no-shows; agreed a plan.');
select t.throws($$select public.reinstate('RST-v2', 'Supplier explained the no-shows; agreed a plan.')$$, 'already', 'OC-508: can''t reinstate twice');
:as_sys
select t.ok((select banned_until is null from auth.users where id = :'u2'), 'OC-506: a reinstated supplier can sign in again');
:as_rev
select t.ok(exists (select 1 from public.legal_audit where action = 'reinstated' and subject_id = 'RST-v2' and actor = :'appr'), 'OC-508: reinstatement is on the audit trail');

-- OC-507 enforced: device/IP signals, termination and the restricted list
:as_u5
select set_config('request.headers', '{"x-forwarded-for":"198.51.100.7"}', false);
select t.ok(public.record_sign_in_signals('device-shared-0001') = 2, 'OC-507: device and network prefix recorded at sign-in once approved');
:as_appr
insert into public.account_restrictions (id, vendor_id, kind, reason, decision_ref) values ('RST-v5', 'V5', 'termination', 'Confirmed repeated circumvention of the platform', 'DEC-5');
select t.throws($$select public.restrict_identities('V2', 'RST-v2', 'Suspended supplier, not terminated')$$, 'terminated', 'OC-507: only a terminated account''s identities can be listed');
select t.ok(public.restrict_identities('V5', 'RST-v5', 'Terminated for confirmed circumvention') = 2, 'OC-507: the terminated supplier''s email and phone go on the restricted list (not device or IP)');
:as_sys
insert into public.vendors (id, user_id, cat, company, data) values ('V6', :'u6', 'production', 'New Name Six', '{"email":"Banned.Person@test.invalid"}');
select t.ok(exists (select 1 from public.legal_flags where vendor_id = 'V6' and kind = 'restricted_list' and status = 'open'), 'OC-507: a new account with a listed email is flagged');
select t.ok(not (public.legal_eligibility('V6') ->> 'restricted')::boolean, 'OC-507: nothing is blocked until the legal team confirms the match');
:as_rev
select public.review_flag((select id from public.legal_flags where vendor_id = 'V6' and kind = 'restricted_list'), 'confirmed', 'Same person, checked CR documents.');
select t.ok((public.legal_eligibility('V6') ->> 'restriction') = 'restricted_list', 'OC-507: a confirmed restricted-list match makes the account restricted');
:as_u7
select set_config('request.headers', '{"x-forwarded-for":"198.51.100.200"}', false);
select public.record_sign_in_signals('device-shared-0001');
:as_u8
select set_config('request.headers', '{"x-forwarded-for":"198.51.100.42"}', false);
select public.record_sign_in_signals(null);
:as_rev
select t.ok(exists (select 1 from public.legal_flags where vendor_id = 'V7' and kind = 'risk_signal' and matched_vendor = 'V5'),
            'OC-507: a device shared with a terminated account goes for review');
select t.ok(exists (select 1 from public.legal_flags where vendor_id = 'V8' and kind = 'risk_signal' and matched_kinds = '{ip}'),
            'OC-507: a network shared with a terminated account goes for review');
select t.ok(not (public.legal_eligibility('V7') ->> 'restricted')::boolean and not (public.legal_eligibility('V8') ->> 'restricted')::boolean,
            'OC-507: device or IP signals never block an account (no IP-only blocking)');
select public.review_flag((select id from public.legal_flags where vendor_id = 'V8' and kind = 'risk_signal'), 'confirmed', 'Confirming to prove it still does not block.');
select t.ok(not (public.legal_eligibility('V8') ->> 'restricted')::boolean, 'OC-507: even a confirmed IP signal does not block');

-- OC-508 appeal and correction of a flag (filed by staff for a signed-out supplier)
:as_rev
select id as flag6 from public.legal_flags where vendor_id = 'V6' and kind = 'restricted_list' \gset
:as_stf
select public.file_appeal('flag', :'flag6', 'Supplier says the email belonged to their former employee.', 'V6') as apl2 \gset
:as_rev
select t.throws(format($$select public.resolve_appeal(%L, 'corrected', 'Email belonged to a former employee.')$$, :'apl2'), 'approver', 'OC-508: a reviewer can''t decide');
:as_appr
select public.resolve_appeal(:'apl2', 'corrected', 'The email belonged to a former employee of the new company.');
select t.ok(not (public.legal_eligibility('V6') ->> 'restricted')::boolean, 'OC-508: a corrected flag no longer restricts');

-- OC-508 privacy-safe retention
:as_stf
insert into public.circumvention_incidents (id, vendor_id, summary) values ('NCI-T3', 'V3', 'Old report kept for the retention test only.');
:as_rev
update public.circumvention_incidents set status = 'under_review' where id = 'NCI-T3';
insert into public.incident_evidence (id, incident_id, kind, storage_path, sha256) values ('EV-3', 'NCI-T3', 'file', 'incidents/NCI-T3/old.png', repeat('d', 64));
update public.circumvention_incidents set status = 'decided', decision = 'no_breach', decision_rationale = 'No contact outside the platform was found.' where id = 'NCI-T3';
update public.circumvention_incidents set status = 'closed' where id = 'NCI-T3';
:as_sys
set session_replication_role = replica;      -- test fixture only: age the records
update public.circumvention_incidents set updated_at = now() - interval '800 days' where id = 'NCI-T3';
update public.identity_signals set last_seen_at = now() - interval '200 days' where vendor_id = 'V5' and kind = 'device';
set session_replication_role = origin;
select t.throws($$update public.incident_evidence set purged_at = now() where id = 'EV-3'$$, 'can''t be changed', 'OC-508: evidence can''t be purged outside the retention job');
:as_stf
select t.throws($$select public.legal_retention_purge()$$, 'admin', 'OC-508: only an admin runs retention');
:as_adm
select public.legal_retention_purge() as purge \gset
select t.ok((:'purge'::jsonb ->> 'risk_signals')::int = 1 and (:'purge'::jsonb ->> 'evidence')::int = 1
            and :'purge'::jsonb -> 'storage_files_to_delete' = '["incidents/NCI-T3/old.png"]'::jsonb, 'OC-508: retention removes old raw signals and closed-case evidence');
select t.ok((select purged_at is not null and sha256 = repeat('d', 64) from public.incident_evidence where id = 'EV-3')
            and (select purged_at is null from public.incident_evidence where id = 'EV-1'), 'OC-508: the hash stays as proof; open cases keep their evidence');
select t.ok(exists (select 1 from public.identity_signals where vendor_id = 'V5' and kind = 'email'), 'OC-508: identity hashes of terminated accounts stay for the restricted list');

-- Who can call what -----------------------------------------------------------------------------
:as_anon
select t.throws($$select public.legal_eligibility('V1')$$, 'permission', 'access: visitors can''t call legal functions');
select t.throws($$select * from public.legal_audit$$, 'permission', 'access: visitors can''t read the audit trail');
select t.throws($$select public.set_legal_enforcement(false)$$, 'permission', 'access: visitors can''t touch the switch');
:as_u1
select t.throws($$select public.store_signals('V1', '{}'::jsonb, 'staff')$$, 'permission', 'access: internal signal storage can''t be called');
select t.throws($$select public.apply_restriction_bans()$$, 'permission', 'access: session revocation can''t be called directly');
select t.throws($$select public.legal_log('x_test', 'vendor', 'V1', 'V1')$$, 'permission', 'access: nobody writes audit entries directly');

-- A signed-in account that is neither staff nor a supplier gets nothing
:as_u9
select t.throws($$select public.legal_eligibility('V1')$$, 'not found', 'access: a stranger can''t read eligibility');
select t.throws(format($$select public.open_signed_pdf(%L)$$, :'nda_sig'), 'not found', 'access: a stranger can''t open a signed copy');
select t.throws(format($$select public.attach_signed_pdf(%L, 'signed/V1/x.pdf', repeat('e', 64))$$, :'nda_sig'), 'not found', 'access: a stranger can''t attach a signed copy');
select t.throws($$select public.file_appeal('restriction', 'RST-v5', 'An appeal filed by someone unrelated to the case.')$$, 'Nothing to appeal', 'access: a stranger can''t file an appeal');
select t.ok((select count(*) from public.supplier_legal_cases) = 0, 'access: a stranger sees no cases');

-- Switch off again ------------------------------------------------------------------------------
:as_adm
select public.set_legal_enforcement(false);
select t.ok(not public.legal_enforced(), 'switch: an admin can switch it off again');
:as_u7
select t.ok(public.record_sign_in_signals('device-xyz-9999') = 0, 'switch: signal collection stops when off');

\warn 'All section 05 tests passed.'
