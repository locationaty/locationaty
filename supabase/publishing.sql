-- One Click public location listings (brief §02, §05). Run after sourcing.sql (safe to run again).
-- Visitors never read the locations table. They read these views, which show only
-- published locations and only what a client may see: no owner or contact, no cost,
-- no notes, no street address for private homes, and the pin rounded to the area
-- (about 1 km for homes, about 100 m otherwise). Exact details are shared after booking.
-- A published location only shows while it is still ready to book (OC-204/207): if its pin is
-- moved or unverified, consent or the agreement goes, or photos are unapproved, it drops out
-- of these views until staff fix it. Ops → Sourcing flags it as "Published, not ready".

drop view if exists public.public_location_photos;
drop view if exists public.public_location_spaces;
drop view if exists public.public_locations;

-- Ids of published locations that still pass every readiness rule. Visitors can't call
-- location_readiness() itself (it would let anyone probe contacts and photos), so the view asks
-- this function, which only answers for published, ready locations.
create or replace function public.ready_published_location_ids() returns setof text
language sql stable security definer set search_path = public as $$
  select l.id from public.locations l
  where l.stage = 'published' and l.duplicate_of is null
    and not exists (select 1 from jsonb_each(public.location_readiness(l)) r where r.value = 'false'::jsonb)
$$;
revoke execute on function public.ready_published_location_ids() from public;
grant execute on function public.ready_published_location_ids() to anon, authenticated;

create view public.public_locations as
select l.id, l.name, l.category_code, l.city, l.neighborhood,
       case when l.private_address then null else l.address end as address,
       l.private_address,
       round(l.lat, case when l.private_address then 2 else 3 end) as lat,
       round(l.lng, case when l.private_address then 2 else 3 end) as lng,
       l.description, l.access_rules, l.filming_suitability, l.availability,
       l.parking_spaces, l.power, l.ac, l.toilets, l.noise, l.loading_access,
       l.sell_price, l.last_verified_on, l.stage, l.created_at, l.updated_at
from public.locations l
where l.stage = 'published' and l.duplicate_of is null
  and l.id in (select public.ready_published_location_ids());

create view public.public_location_photos as
select p.id, p.location_id, p.url, p.sort, p.caption, p.approved, p.origin
from public.location_photos p
where p.approved and p.location_id in (select id from public.public_locations);

create view public.public_location_spaces as
select s.id, s.location_id, s.name, s.length_m, s.width_m, s.height_m, s.basis, s.features, s.sort
from public.location_spaces s
where s.location_id in (select id from public.public_locations);

grant select on public.public_locations, public.public_location_photos, public.public_location_spaces to anon, authenticated;
