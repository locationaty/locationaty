-- One Click public location listings (brief §02, §05). Run after sourcing.sql (safe to run again).
-- Visitors never read the locations table. They read these views, which show only
-- published locations and only what a client may see: no owner or contact, no cost,
-- no notes, no street address for private homes, and the pin rounded to the area
-- (about 1 km for homes, about 100 m otherwise). Exact details are shared after booking.

drop view if exists public.public_location_photos;
drop view if exists public.public_location_spaces;
drop view if exists public.public_locations;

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
where l.stage = 'published' and l.duplicate_of is null;

create view public.public_location_photos as
select p.id, p.location_id, p.url, p.sort, p.caption, p.approved, p.origin
from public.location_photos p
join public.locations l on l.id = p.location_id
where l.stage = 'published' and p.approved;

create view public.public_location_spaces as
select s.id, s.location_id, s.name, s.length_m, s.width_m, s.height_m, s.basis, s.features, s.sort
from public.location_spaces s
join public.locations l on l.id = s.location_id
where l.stage = 'published';

grant select on public.public_locations, public.public_location_photos, public.public_location_spaces to anon, authenticated;
