-- Supplier storefront: past work on the public supplier page, and delivery cost shown with the fee.
-- Run after reliability.sql (it replaces the same two views). Safe to run again.

-- The delivery cost is shown to clients with the service fee, like the weekly rate and the deposit.
create or replace function public.market_price(p_item text, p_field text default 'price') returns numeric
language sql stable security definer set search_path = public as $$
  select public.client_price(case when p_field in ('week', 'deposit', 'deliveryFee', 'overtime') then nullif(i.data -> 'f' ->> p_field, '')::numeric else i.price end, i.cat, v.markup)
  from public.items i join public.vendors v on v.id = i.vendor_id
  where i.id = p_item and i.status = 'live' and v.status = 'Active';
$$;
revoke execute on function public.market_price(text, text) from public;
grant execute on function public.market_price(text, text) to anon, authenticated;

create or replace view public.market_items as
select i.id, i.vendor_id, i.cat, i.status, i.views, i.created_at,
       public.market_price(i.id) as price,
       case when jsonb_typeof(i.data -> 'f') = 'object'
            then jsonb_set(i.data, '{f}', (i.data -> 'f') || jsonb_strip_nulls(jsonb_build_object(
                   'week', case when nullif(i.data -> 'f' ->> 'week', '') is not null then public.market_price(i.id, 'week') end,
                   'deposit', case when nullif(i.data -> 'f' ->> 'deposit', '') is not null then public.market_price(i.id, 'deposit') end,
                   'deliveryFee', case when nullif(i.data -> 'f' ->> 'deliveryFee', '') is not null then public.market_price(i.id, 'deliveryFee') end,
                   'overtime', case when nullif(i.data -> 'f' ->> 'overtime', '') is not null then public.market_price(i.id, 'overtime') end)))
            else i.data end as data
from public.items i
join public.vendors v on v.id = i.vendor_id
where i.status = 'live' and v.status = 'Active' and not public.is_suspended(v.id);

-- Only the fields a supplier chooses to publish. Phone, email, bank details and documents stay private.
create or replace view public.public_vendors as
select id, cat, company, status, verified, created_at,
       jsonb_build_object('about', data ->> 'about', 'city', data ->> 'city', 'website', data ->> 'website',
                          'individual', coalesce((data ->> 'individual')::boolean, false))
       || jsonb_strip_nulls(jsonb_build_object('showreel', data ->> 'showreel', 'work', data -> 'work', 'portfolio', data -> 'portfolio')) as data
from public.vendors
where status = 'Active' and not public.is_suspended(id);
grant select on public.market_items, public.public_vendors to anon, authenticated;
