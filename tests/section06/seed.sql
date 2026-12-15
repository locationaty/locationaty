-- Test people and one confirmed project with two supplier jobs and one location job.
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-00000000000a','admin@test'),('00000000-0000-0000-0000-00000000000b','staff@test'),
 ('00000000-0000-0000-0000-00000000000c','staff2@test'),
 ('00000000-0000-0000-0000-000000000001','sup1@test'),('00000000-0000-0000-0000-000000000002','sup2@test');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-00000000000a');
insert into public.staff (id, user_id, name) values ('ST-admin','00000000-0000-0000-0000-00000000000a','Admin'),
 ('ST-qa','00000000-0000-0000-0000-00000000000b','QA Staff'),('ST-sara','00000000-0000-0000-0000-00000000000c','Sara');
insert into public.vendors (id, user_id, cat, company, verified) values
 ('V-1','00000000-0000-0000-0000-000000000001','cameras','Cam House',true),
 ('V-2','00000000-0000-0000-0000-000000000002','production','Unit Base Co',true);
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
insert into public.items (id, vendor_id, cat, status, price, data) values
 ('ITM-1','V-1','cameras','live',1000,'{"title":"Cinema camera","qty":"1"}'),
 ('ITM-2','V-2','production','live',2000,'{"title":"Catering truck","subtype":"Catering"}');
insert into public.projects (id, title, client_name, client_company, status) values
 ('PRJ-A','Ad shoot A','Ali','Sadu Productions','draft'),
 ('PRJ-B','Series B','Huda','Wadi Films','draft');
