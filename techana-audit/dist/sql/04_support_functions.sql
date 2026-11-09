-- Supporting functions for the proposal (PROPOSAL). All SECURITY DEFINER with pinned search_path, like the existing helpers.
begin;
create or replace function public.product_by_identifier(p_kind text, p_value text) returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(m.canonical_product_id, i.product_id)
  from public.product_identifiers i left join public.product_merges m on m.duplicate_product_id = i.product_id
  where i.kind = p_kind and i.value_norm = upper(regexp_replace(p_value, '[^0-9A-Za-z]', '', 'g')) limit 1;
$$;
create or replace function public.resolve_customer_alias(p_text text) returns uuid
language sql stable security definer set search_path = public, private as $$
  select coalesce(m.canonical_customer_id, a.customer_id)
  from public.customer_aliases a left join public.customer_merges m on m.merged_customer_id = a.customer_id
  where a.alias_norm = private.hh_norm(p_text) limit 1;
$$;
create or replace function public.customer_primary_phone(p_customer uuid) returns text
language sql stable security definer set search_path = public as $$
  select phone_e164 from public.customer_contacts where customer_id = p_customer order by is_primary desc, created_at limit 1;
$$;
-- one role lookup per request: replaces the chain current_app_role -> salespeople / ops_staff lookups
create or replace function private.current_staff() returns table(staff_id uuid, roles text[], warehouse_scope text, capabilities jsonb)
language sql stable security definer set search_path = public, private as $$
  select s.id, array_agg(r.role order by r.role), max(r.warehouse_scope), coalesce(jsonb_object_agg(r.role, r.capabilities) filter (where r.role is not null), '{}'::jsonb)
  from public.staff s left join public.staff_roles r on r.staff_id = s.id and r.valid_to is null
  where s.auth_user_id = auth.uid() and s.active group by s.id;
$$;
-- refresh owner for derived caches (documents which base facts feed which cache)
create or replace function private.refresh_sales_caches(p_from date default null) returns jsonb
language plpgsql security definer set search_path = public, private as $$
begin
  -- customer_sales_summary, sales_monthly_summary, customer_sku_metrics, sales_monthly_top_products are rebuilt from public.sales_lines only
  perform private.refresh_customer_sales_live();
  perform private.refresh_sales_monthly_live();
  return jsonb_build_object('ok', true, 'from', p_from);
end $$;
commit;
