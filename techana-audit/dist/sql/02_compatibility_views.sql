-- Compatibility layer (PROPOSAL). Keeps today's PostgREST names and shapes alive while callers migrate.
-- All views are security_invoker so the existing RLS of the base tables decides visibility.
begin;

-- salespeople / ops_staff as views over staff (after cutover; until then the tables remain and staff mirrors them)
create or replace view public.salespeople_v with (security_invoker = true) as
select s.legacy_salesperson_id as id, s.name, s.email,
       (select r.role from public.staff_roles r where r.staff_id = s.id and r.valid_to is null order by r.valid_from desc limit 1) as role,
       s.active, s.created_at, s.auth_user_id,
       coalesce((select (r.capabilities->>'can_see_stock')::boolean from public.staff_roles r where r.staff_id = s.id limit 1), false) as can_see_stock,
       coalesce((select (r.capabilities->>'can_manage_marketing')::boolean from public.staff_roles r where r.staff_id = s.id limit 1), false) as can_manage_marketing,
       coalesce((select (r.capabilities->>'is_house_account')::boolean from public.staff_roles r where r.staff_id = s.id limit 1), false) as is_house_account,
       null::uuid as portfolio_salesperson_id,
       (select r.warehouse_scope from public.staff_roles r where r.staff_id = s.id and r.warehouse_scope is not null limit 1) as warehouse_scope,
       coalesce((select (r.capabilities->>'hide_finance')::boolean from public.staff_roles r where r.staff_id = s.id limit 1), false) as hide_finance
from public.staff s where s.legacy_salesperson_id is not null;

-- customer profile shape rebuilt from the normalized children (read-only compatibility)
create or replace view public.customer_profiles_v with (security_invoker = true) as
select c.id as customer_id, c.trade_name, c.legal_name,
       (select name  from public.customer_contacts x where x.customer_id = c.id and x.role = 'owner' limit 1)      as owner_name,
       (select phone_e164 from public.customer_contacts x where x.customer_id = c.id and x.role = 'owner' limit 1) as owner_phone,
       (select name  from public.customer_contacts x where x.customer_id = c.id and x.role = 'purchasing' limit 1) as purchasing_name,
       (select phone_e164 from public.customer_contacts x where x.customer_id = c.id and x.role = 'purchasing' limit 1) as purchasing_phone,
       (select name  from public.customer_contacts x where x.customer_id = c.id and x.role = 'accountant' limit 1) as accountant_name,
       (select phone_e164 from public.customer_contacts x where x.customer_id = c.id and x.role = 'accountant' limit 1) as accountant_phone,
       (select name  from public.customer_contacts x where x.customer_id = c.id and x.role = 'returns' limit 1)    as returns_name,
       (select phone_e164 from public.customer_contacts x where x.customer_id = c.id and x.role = 'returns' limit 1) as returns_phone,
       (select email from public.customer_contacts x where x.customer_id = c.id and x.email is not null order by x.is_primary desc limit 1) as invoice_email,
       a.building_no, a.street, a.postal_code, a.additional_no, a.landmark,
       concat_ws(' ', a.building_no, a.street, a.district, a.postal_code, a.additional_no) as short_address
from public.customers c
left join public.customer_addresses a on a.customer_id = c.id and a.kind = 'short' and a.is_default;

-- inventory_snapshots derived from the warehouse-level fact (today: duplicate table with 0 mismatches)
create or replace view public.inventory_snapshots_v with (security_invoker = true) as
select md5(product_id::text || snapshot_date::text)::uuid as id, snapshot_date, product_id,
       sum(qty) as physical_qty, sum(reserved) as reserved_qty, sum(in_transit) as incoming_qty
from public.inventory_by_warehouse group by snapshot_date, product_id;

-- receivables as the latest balance per invoice
create or replace view public.receivables_v with (security_invoker = true) as
select distinct on (b.invoice_id) b.invoice_id as id, i.invoice_no, i.customer_id, i.salesperson_id, i.invoice_date, i.due_date,
       i.amount as original_amount, b.outstanding_amount, b.status, b.as_of, b.source, i.display_invoice_no
from public.invoice_balances b join public.invoices i on i.id = b.invoice_id
order by b.invoice_id, b.as_of desc, b.recorded_at desc;

-- item_transactions shape over the unified sales fact (keeps KPI functions compiling during transition)
create or replace view public.item_transactions_v with (security_invoker = true) as
select l.id, d.doc_date as txn_date, d.doc_no, case d.doc_type when 'return' then 'return' when 'credit_note' then 'credit' else 'sale' end as op,
       c.customer_code, d.customer_id, l.item_code_at_doc as item_code, l.item_label_at_doc as item_name, l.product_id,
       l.qty, l.value, l.unit_price, null::text as salesperson_code, d.warehouse_code, l.is_sample, d.source, l.line_no, d.display_doc_no as display_doc_no
from public.sales_lines l join public.sales_documents d on d.id = l.document_id join public.customers c on c.id = d.customer_id
where d.source = 'brains_cardex';

-- product identity helper view for marketing (replaces copied columns in mkt_items)
create or replace view public.mkt_catalog_v with (security_invoker = true) as
select i.id, i.product_id, b.key as brand_key, i.model, i.name_en, i.name_ar, i.variant, i.status, i.share_token,
       i.identity_confidence, i.official_page, i.drive_folder_url, i.last_verified_at, i.updated_at, i.archived,
       (select value from public.product_identifiers x where x.product_id = p.id and x.kind = 'sku' and x.is_primary) as sku,
       (select value from public.product_identifiers x where x.product_id = p.id and x.kind = 'barcode' and x.is_primary) as barcode,
       p.name as db_name, pc.key as category
from public.mkt_items i join public.products p on p.id = i.product_id
left join public.brands b on b.id = p.brand_id left join public.product_categories pc on pc.id = p.category_id;

grant select on public.salespeople_v, public.customer_profiles_v, public.inventory_snapshots_v, public.receivables_v, public.item_transactions_v, public.mkt_catalog_v to authenticated;
commit;
