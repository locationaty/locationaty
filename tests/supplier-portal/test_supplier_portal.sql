-- Supplier portal checks (supplier_portal.sql): team members, the team size limit and suppliers' answers
-- to requests. Runs on the local database tests/supplier-portal/run.sh builds; fails if any check fails.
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

-- ---------- Test data ----------
insert into t.users values
  ('admin', '00000000-0000-0000-0000-0000000000a1'),
  ('ownA', '00000000-0000-0000-0000-0000000000b1'), ('ownB', '00000000-0000-0000-0000-0000000000b2'),
  ('mgr', '00000000-0000-0000-0000-0000000000c1'), ('stf', '00000000-0000-0000-0000-0000000000c2'),
  ('extra', '00000000-0000-0000-0000-0000000000c3'), ('nobody', '00000000-0000-0000-0000-0000000000c4');
insert into auth.users (id, email) select uid, name || '@test.local' from t.users;
insert into public.admins (user_id) select uid from t.users where name = 'admin';
select t.root('admin');
insert into public.vendors (id, user_id, cat, company, status, verified, data)
select v.id, (select uid from t.users where name = v.who), 'cameras', v.company, 'Active', false, '{}'::jsonb
from (values ('V-A', 'ownA', 'Alpha Cameras'), ('V-B', 'ownB', 'Bravo Cameras')) v(id, who, company);
insert into public.items (id, vendor_id, cat, status, price, data)
select 'ITM-' || x, 'V-' || x, 'cameras', 'live', 1000, jsonb_build_object('title', 'Camera ' || x, 'qty', 1) from unnest(array['A', 'B']) x;
insert into public.items (id, vendor_id, cat, status, price, data) values ('ITM-A-DRAFT', 'V-A', 'cameras', 'draft', 500, '{"title":"Draft lens"}');
-- Both suppliers verified with their papers on file and the supplier terms accepted, so they can accept requests.
select t.run($$ insert into public.supplier_documents (vendor_id, doc_index, label, note) select v, 0, 'Commercial registration (CR)', 'Seen' from unnest(array['V-A', 'V-B']) v $$);
select t.run($$ update public.vendors set verified = true where id in ('V-A', 'V-B') $$);
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agreements' and column_name = 'legal_approval_ref') then
    execute $q$ update public.legal_jurisdictions set approved = true, approval_ref = 'TEST-LEGAL-REF-1' where code = (select jurisdiction from public.agreements where id = 'AG-supplier-1') $q$;
    execute $q$ update public.agreements set legal_approval_ref = 'TEST-LEGAL-REF-1', body = 'Test supplier terms for the local checks only.' where id = 'AG-supplier-1' $q$;
  end if;
  if to_regclass('public.agreements') is not null then
    execute $q$ update public.agreements set published_at = now() where id = 'AG-supplier-1' $q$;
  end if;
end $$;
select t.root();
select t.login('ownA'); select t.run($$ select public.accept_agreement('AG-supplier-1', 'Alpha Owner') $$);
select t.login('ownB'); select t.run($$ select public.accept_agreement('AG-supplier-1', 'Bravo Owner') $$);
select t.root('admin');
insert into public.requests (ref, item_id, vendor_id, status, data) values
  ('RQ-A1', 'ITM-A', 'V-A', 'New', '{"name":"Client One","from":"2027-01-10"}'),
  ('RQ-A2', 'ITM-A', 'V-A', 'New', '{"name":"Client Two","from":"2027-01-12"}'),
  ('RQ-A3', 'ITM-A', 'V-A', 'New', '{"name":"Client Three","from":"2027-01-14"}'),
  ('RQ-B1', 'ITM-B', 'V-B', 'New', '{"name":"Client Four","from":"2027-01-10"}');
select t.root();

-- =====================================================================================
-- Team size limit
-- =====================================================================================
select t.check($q$ select (select team_limit = 5 from public.vendors where id = 'V-A') $q$, 'a supplier starts with a team limit of 5');
select t.login('ownA');
select t.run($$ update public.vendors set team_limit = 50 where id = 'V-A' $$);
select t.root(); select t.ok((select team_limit = 5 from public.vendors where id = 'V-A'), 'a supplier cannot raise their own team limit');
select t.login('admin');
select t.lives($$ update public.vendors set team_limit = 7 where id = 'V-A' $$, 'Ops can change a supplier''s team limit');
select t.throws($$ update public.vendors set team_limit = 500 where id = 'V-A' $$, 'check|team_limit', 'the team limit stays between 0 and 200');

-- =====================================================================================
-- Inviting and joining
-- =====================================================================================
select t.login('ownA');
select t.lives($$ insert into public.vendor_members (vendor_id, name, email, role) values ('V-A', 'Manager Person', 'MGR@test.local', 'Manager') $$, 'the owner invites a manager');
select t.lives($$ insert into public.vendor_members (vendor_id, name, email, role) values ('V-A', 'Staff Person', 'stf@test.local', 'Staff') $$, 'the owner invites a staff member');
select t.check($q$ select (select status = 'invited' and email = 'mgr@test.local' and invited_by = auth.uid() from public.vendor_members where name = 'Manager Person') $q$, 'an invite starts as invited, email in lower case, with who invited');
select t.throws($$ insert into public.vendor_members (vendor_id, name, email, role) values ('V-A', 'Twice', 'mgr@test.local', 'Staff') $$, 'duplicate|unique', 'the same email cannot be invited twice');
select t.throws($$ insert into public.vendor_members (vendor_id, name, email, role) values ('V-A', 'Boss', 'boss@test.local', 'Owner') $$, 'check|role', 'only Manager or Staff can be invited');
select t.root('admin'); select t.run($$ update public.vendors set team_limit = 2 where id = 'V-A' $$); select t.root();
select t.login('ownA');
select t.throws($$ insert into public.vendor_members (vendor_id, name, email, role, status, user_id) values ('V-A', 'Sneaky', 'sneak@test.local', 'Manager', 'active', '00000000-0000-0000-0000-0000000000c4') $$, 'limit', 'a third invite is refused when the limit is 2 (invited and joined people count, the owner does not)');
select t.root('admin'); select t.run($$ update public.vendors set team_limit = 5 where id = 'V-A' $$); select t.root();
select t.login('ownA');
select t.lives($$ insert into public.vendor_members (vendor_id, name, email, role, status, user_id) values ('V-A', 'Sneaky', 'nobody@test.local', 'Manager', 'active', '00000000-0000-0000-0000-0000000000c4') $$, 'after Ops raises the limit, the owner can invite again');
select t.check($q$ select (select status = 'invited' and user_id is null from public.vendor_members where name = 'Sneaky') $q$, 'an owner cannot make an invite active or attach a login to it');
select t.throws($$ update public.vendor_members set status = 'active' where name = 'Sneaky' $$, 'joins by signing in', 'an owner cannot mark an invite as joined');
select t.lives($$ update public.vendor_members set status = 'removed' where name = 'Sneaky' $$, 'the owner removes an invite');
select t.check($q$ select (select removed_at is not null from public.vendor_members where name = 'Sneaky') $q$, 'removing records when');
select t.throws($$ update public.vendor_members set status = 'invited' where name = 'Sneaky' $$, 'invite them again', 'a removed person cannot be quietly put back');
select t.login('ownB');
select t.throws($$ insert into public.vendor_members (vendor_id, name, email, role) values ('V-A', 'Spy', 'spy@test.local', 'Manager') $$, 'owner|row-level', 'another supplier cannot invite people into Alpha''s team');
select t.check($q$ select (select count(*) = 0 from public.vendor_members where vendor_id = 'V-A') $q$, 'another supplier cannot see Alpha''s team');
select t.run($$ update public.vendor_members set role = 'Manager' where email = 'stf@test.local' $$);
select t.root(); select t.ok((select role = 'Staff' from public.vendor_members where email = 'stf@test.local'), 'another supplier cannot change Alpha''s team');
select t.login('mgr');
select t.throws($$ insert into public.vendor_members (vendor_id, name, email, role) values ('V-A', 'Friend', 'friend@test.local', 'Manager') $$, 'owner|row-level', 'an invited person cannot invite others before or after joining');
select t.check($q$ select public.member_vendor_id() is null $q$, 'an invited person has no access before they join');
select t.check($q$ select (public.join_supplier_team() ->> 'vendor_id') = 'V-A' and (public.join_supplier_team() ->> 'role') = 'Manager' $q$, 'signing in with the invited email joins the team as Manager');
select t.check($q$ select public.member_vendor_id('listings') = 'V-A' $q$, 'the manager now works for Alpha');
select t.login('stf');
select t.check($q$ select (public.join_supplier_team() ->> 'role') = 'Staff' $q$, 'the staff member joins as Staff');
select t.login('ownB');
select t.check($q$ select public.join_supplier_team() is null $q$, 'an account owner does not join another team');
select t.login('extra');
select t.check($q$ select public.join_supplier_team() is null $q$, 'someone with no invite joins nothing');

-- =====================================================================================
-- What team members can reach
-- =====================================================================================
select t.login('mgr');
select t.check($q$ select (select count(*) = 1 from public.items where id = 'ITM-A-DRAFT') $q$, 'a manager sees Alpha''s draft listings');
select t.check($q$ select (select count(*) = 0 from public.items where vendor_id = 'V-B' and status <> 'live') and (select count(*) = 0 from public.requests where vendor_id = 'V-B') $q$, 'a manager sees nothing private of other suppliers');
select t.lives($$ insert into public.items (id, vendor_id, cat, status, price, data) values ('ITM-A-NEW', 'V-A', 'cameras', 'draft', 700, '{"title":"New lens"}') $$, 'a manager adds a listing');
select t.lives($$ update public.items set price = 900 where id = 'ITM-A-NEW' $$, 'a manager changes a rate');
select t.root(); select t.ok((select price = 900 from public.items where id = 'ITM-A-NEW'), 'the manager''s rate change is saved');
select t.login('mgr');
select t.throws($$ insert into public.items (id, vendor_id, cat, status, price, data) values ('ITM-B-X', 'V-B', 'cameras', 'draft', 1, '{}') $$, 'row-level', 'a manager cannot add a listing to another supplier');
select t.run($$ delete from public.items where id = 'ITM-A' $$);
select t.root(); select t.ok((select count(*) = 1 from public.items where id = 'ITM-A'), 'a manager cannot delete listings (owner only)');
select t.login('mgr');
select t.check($q$ select (select count(*) = 1 and bool_and(user_id = auth.uid()) from public.vendor_members) $q$, 'a manager sees only their own team entry, not the team list');
select t.check($q$ select t.val($$ select count(*) from public.supplier_documents $$) in ('0', 'ERROR: permission denied for table supplier_documents') $q$, 'a manager does not see the supplier''s documents');
select t.run($$ update public.vendors set company = 'Hacked' where id = 'V-A' $$);
select t.root(); select t.ok((select company = 'Alpha Cameras' from public.vendors where id = 'V-A'), 'a manager cannot change the supplier''s profile');
select t.login('stf');
select t.check($q$ select (select count(*) = 3 from public.requests) $q$, 'staff see Alpha''s three requests and no others');
select t.check($q$ select (select count(*) = 1 from public.items where id = 'ITM-A-DRAFT') $q$, 'staff can read Alpha''s listings to see what is asked for');
select t.throws($$ insert into public.items (id, vendor_id, cat, status, price, data) values ('ITM-A-S', 'V-A', 'cameras', 'draft', 1, '{}') $$, 'row-level', 'staff cannot add listings');
select t.run($$ update public.items set price = 1 where id = 'ITM-A' $$);
select t.root(); select t.ok((select price = 1000 from public.items where id = 'ITM-A'), 'staff cannot change rates');
select t.login('extra');
select t.check($q$ select (select count(*) = 0 from public.requests) and (select count(*) = 0 from public.items where status <> 'live') $q$, 'a signed-in stranger sees no requests or drafts');

-- =====================================================================================
-- Answering requests: available or not, and a price
-- =====================================================================================
select t.login('stf');
select t.throws($$ update public.requests set status = 'Accepted', supplier_quote = 800 where ref = 'RQ-A1' $$, 'owner or a manager', 'staff cannot send a price');
select t.lives($$ update public.requests set status = 'Accepted', supplier_note = 'Ready the day before' where ref = 'RQ-A1' $$, 'staff confirm availability without a price');
select t.root(); select t.ok((select available and supplier_quote is null and answered_by = (select uid from t.users where name = 'stf') and answered_at is not null from public.requests where ref = 'RQ-A1'), 'accepting marks available and records who answered and when');
select t.login('mgr');
select t.lives($$ update public.requests set status = 'Accepted', supplier_quote = 2400, supplier_note = 'Includes delivery' where ref = 'RQ-A2' $$, 'a manager confirms with a price');
select t.root(); select t.ok((select available and supplier_quote = 2400 from public.requests where ref = 'RQ-A2'), 'the manager''s price is saved');
select t.login('ownA');
select t.lives($$ update public.requests set status = 'Declined', supplier_quote = 999, supplier_note = 'Booked that week' where ref = 'RQ-A3' $$, 'the owner says not available');
select t.root(); select t.ok((select available = false and supplier_quote is null from public.requests where ref = 'RQ-A3'), 'not available clears any price');
select t.login('ownA');
select t.run($$ update public.requests set answered_by = null, answered_at = '2000-01-01', data = '{"name":"Changed"}' where ref = 'RQ-A2' $$);
select t.root(); select t.ok((select answered_at > '2001-01-01' and answered_by is not null and data ->> 'name' = 'Client Two' from public.requests where ref = 'RQ-A2'), 'a supplier cannot rewrite who answered, when, or the client''s request');
select t.login('ownA');
select t.throws($$ update public.requests set supplier_quote = -5 where ref = 'RQ-A2' $$, 'check|quote', 'a price cannot be negative');
select t.login('mgr');
select t.run($$ update public.requests set status = 'Accepted', supplier_quote = 1 where ref = 'RQ-B1' $$);
select t.root(); select t.ok((select status = 'New' and supplier_quote is null from public.requests where ref = 'RQ-B1'), 'a manager cannot answer another supplier''s request');
select t.login('admin');
select t.check($q$ select (select count(*) = 4 from public.requests) $q$, 'Ops sees every request, all suppliers');
select t.check($q$ select (select count(*) = 3 from public.vendor_members where vendor_id = 'V-A') $q$, 'Ops sees every team');

-- =====================================================================================
-- Removing a team member takes their access away
-- =====================================================================================
select t.login('ownA');
select t.lives($$ update public.vendor_members set status = 'removed' where email = 'stf@test.local' $$, 'the owner removes the staff member');
select t.login('stf');
select t.check($q$ select (select count(*) = 0 from public.requests) and public.member_vendor_id() is null and public.join_supplier_team() is null $q$, 'a removed member loses access and cannot rejoin by signing in');

select t.login('anon');
select t.check($q$ select (select count(*) >= 2 from public.market_items) and t.val($$ select count(*) from public.vendor_members $$) like 'ERROR: permission denied%' $q$, 'visitors still read live listings, and cannot read any team');

-- ---------- Report ----------
select t.root();
\o
\pset footer off
\pset tuples_only on
select case when ok then 'ok   ' else 'FAIL ' end || name || coalesce('  — ' || detail, '') from t.results order by n;
select format('%s of %s checks passed', count(*) filter (where ok), count(*)) from t.results;
do $$ begin
  if exists (select 1 from t.results where not ok) then raise exception 'supplier portal checks failed'; end if;
end $$;
