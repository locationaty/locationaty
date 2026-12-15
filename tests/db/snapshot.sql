-- Catalog fingerprint of schema public, used by run.sh to check that running every
-- supabase/*.sql file a second time leaves the database the same (the "safe to run again" claim).
\pset format unaligned
\pset tuples_only on
\pset pager off

select 'table ' || c.relname || ' rls=' || c.relrowsecurity || ' acl=' || coalesce(c.relacl::text, '')
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'v') order by 1;

select 'view ' || viewname || ' ' || md5(definition) from pg_views where schemaname = 'public' order by 1;

select 'policy ' || schemaname || '.' || tablename || ' "' || policyname || '" ' || cmd || ' roles=' || roles::text
       || ' using=' || coalesce(qual, '') || ' check=' || coalesce(with_check, '')
from pg_policies where schemaname in ('public', 'storage') order by 1;

select 'function ' || p.oid::regprocedure::text || ' secdef=' || p.prosecdef || ' acl=' || coalesce(p.proacl::text, '<default>')
       || ' body=' || md5(p.prosrc)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1;

select 'trigger ' || c.relname || ' ' || t.tgname || ' ' || t.tgfoid::regproc::text
from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and not t.tgisinternal order by 1;

select 'constraint ' || conrelid::regclass::text || ' ' || conname || ' valid=' || convalidated || ' ' || md5(pg_get_constraintdef(oid))
from pg_constraint where connamespace = 'public'::regnamespace order by 1;

select 'index ' || indexname || ' ' || md5(indexdef) from pg_indexes where schemaname = 'public' order by 1;

select 'rows ' || t || ' ' || n from (
  select 'admins' t, count(*) n from public.admins union all
  select 'staff', count(*) from public.staff union all
  select 'sources', count(*) from public.sources union all
  select 'location_categories', count(*) from public.location_categories union all
  select 'company_documents', count(*) from public.company_documents union all
  select 'demo_logins', count(*) from public.demo_logins union all
  select 'auth.users', count(*) from auth.users union all
  select 'auth.identities', count(*) from auth.identities union all
  select 'storage.buckets', count(*) from storage.buckets
) x order by 1;

select 'settings ' || data::text from public.settings;
select 'bucket ' || id || ' public=' || public || ' limit=' || coalesce(file_size_limit::text, '') || ' mime=' || coalesce(allowed_mime_types::text, '')
from storage.buckets order by 1;
