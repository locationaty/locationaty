-- Crew & talent update. Run once after schema.sql (safe to run again).
-- No new tables: self-listed actors and crew are ordinary suppliers + listings.

-- 1. Allow the new "crew" category.
alter table public.vendors drop constraint if exists vendors_cat_check;
alter table public.vendors add constraint vendors_cat_check check (cat in ('cameras', 'production', 'casting', 'crew', 'vehicles'));

-- 2. Service fee and review defaults for crew (kept if already set).
update public.settings
set data = jsonb_set(jsonb_set(data, '{markup,crew}', coalesce(data -> 'markup' -> 'crew', '10'::jsonb)),
                     '{review,crew}', coalesce(data -> 'review' -> 'crew', 'true'::jsonb))
where id = 1;

-- 3. Public supplier view: also say whether the profile is self-listed.
create or replace view public.public_vendors as
select id, cat, company, status, verified, created_at,
       jsonb_build_object('about', data ->> 'about', 'city', data ->> 'city', 'website', data ->> 'website',
                          'individual', coalesce((data ->> 'individual')::boolean, false)) as data
from public.vendors
where status = 'Active';
grant select on public.public_vendors to anon, authenticated;
