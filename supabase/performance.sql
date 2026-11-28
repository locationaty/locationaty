-- One Click: faster database reads (indexes and row level security that is checked once per query).
-- Run once after reliability.sql (safe to run again). Run it again at the end of any later setup
-- file you re-run, so new rules get the same treatment.
--
-- 1. Indexes for the filters the site and the reminder/alert functions use most.
-- 2. Row level security rules call is_staff(), is_admin(), my_vendor_id() or auth.uid(). Written
--    plainly, Postgres runs that check again for every row it reads. Wrapped as (select …) it runs
--    once per query and is reused (Supabase's own advice). This rewrites every rule in the public
--    schema that way. It changes how fast a rule is checked, never what it allows.

-- ---------- 1. Indexes ----------
create index if not exists project_lines_location_idx on public.project_lines (location_id, starts_at);
create index if not exists project_lines_status_start_idx on public.project_lines (status, starts_at);
create index if not exists projects_status_idx on public.projects (status, created_at desc);
create index if not exists projects_owner_idx on public.projects (owner);
create index if not exists notifications_line_idx on public.notifications (line_id, kind);
create index if not exists notifications_vendor_kind_idx on public.notifications (vendor_id, kind, created_at desc);
create index if not exists reliability_events_line_idx on public.reliability_events (line_id);
create index if not exists items_vendor_status_idx on public.items (vendor_id, status);
create index if not exists requests_created_idx on public.requests (created_at desc);
create index if not exists location_contacts_contact_idx on public.location_contacts (contact_id);
create index if not exists outreach_messages_template_idx on public.outreach_messages (template_id);
create index if not exists locations_duplicate_idx on public.locations (duplicate_of) where duplicate_of is not null;

-- ---------- 2. Check each rule's function once per query ----------
do $$
declare r record; q text; c text; changed int := 0;
  -- (?<!select ) skips calls that are already wrapped, so running this file again changes nothing.
  pat constant text := '(?<!select )((public\.)?(is_staff|is_admin|my_vendor_id|my_staff_id)\(\)|auth\.uid\(\))';
begin
  for r in select schemaname, tablename, policyname, qual, with_check from pg_policies where schemaname = 'public' loop
    q := case when r.qual is null then null else regexp_replace(r.qual, pat, '(select \1)', 'gi') end;
    c := case when r.with_check is null then null else regexp_replace(r.with_check, pat, '(select \1)', 'gi') end;
    if q is distinct from r.qual or c is distinct from r.with_check then
      execute format('alter policy %I on %I.%I', r.policyname, r.schemaname, r.tablename)
        || case when q is not null then format(' using (%s)', q) else '' end
        || case when c is not null then format(' with check (%s)', c) else '' end;
      changed := changed + 1;
    end if;
  end loop;
  raise notice 'Row level security rules sped up: %', changed;
end $$;

-- Fresh statistics so the planner uses the new indexes straight away.
analyze public.project_lines;
analyze public.notifications;
analyze public.items;
