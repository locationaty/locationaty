-- Supplier storefront: past work on the public supplier page, and delivery cost shown with the fee.
-- Run after reliability.sql and finance_audit.sql (it replaces the same two views). Safe to run again.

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

-- The fee on the signed-in supplier's own rates, for the "You get / Service fee / Client price" lines.
-- Owners and managers only, never another supplier's fee, and nothing while Settings keeps it private.
create or replace function public.supplier_fee() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('vendor', v.id,
           'pct', case when coalesce((s.data ->> 'markupOn')::boolean, true) then coalesce(v.markup, (s.data -> 'markup' ->> v.cat)::numeric, 0) else 0 end,
           'round', greatest(coalesce(nullif((s.data ->> 'round')::numeric, 0), 1), 1))
  from public.settings s
  join public.vendors v on v.id = coalesce(public.my_vendor_id(), public.member_vendor_id('prices'))
  where s.id = 1 and coalesce((s.data ->> 'showSupplierClientPrice')::boolean, false);
$$;
revoke execute on function public.supplier_fee() from public, anon;
grant execute on function public.supplier_fee() to authenticated;

-- "Open portal as": an admin looking at a supplier's private pages is written to the audit log.
-- The site opens the portal only after this succeeds.
create or replace function public.log_portal_open(p_vendor text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  if not exists (select 1 from public.vendors where id = p_vendor) then raise exception 'No such supplier'; end if;
  perform public.audit('portal_open', 'vendors', p_vendor, '{}'::jsonb);
end $$;
revoke execute on function public.log_portal_open(text) from public, anon;
grant execute on function public.log_portal_open(text) to authenticated;
