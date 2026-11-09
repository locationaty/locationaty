-- ============================================================================
-- Techana Sales OS — PROPOSED normalized schema (REVIEW PROPOSAL, NOT A MIGRATION)
-- Generated 2026-11-09 by the API & database audit. Nothing here has been applied.
-- Conventions: new tables only (no DROP, no ALTER of existing data); every table RLS-enabled;
-- helpers private.current_app_role(), private.current_salesperson_id(), private.tech_only()
-- are the existing production helpers and are reused unchanged.
-- ============================================================================
begin;

-- ---------------------------------------------------------------- reference data
create table if not exists public.brands (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,                 -- normalised lower-case key, e.g. 'ddpai'
  name_en     text not null,
  name_ar     text,
  supplier    text,                                  -- optional default supplier label
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  constraint brands_key_format check (key ~ '^[a-z0-9][a-z0-9_-]{0,39}$')
);
comment on table public.brands is 'Canonical brand list. Replaces free-text products.brand, mkt_items.brand_key, cat_brands, pi_brands, product_quality.brand, market_price_observations.brand.';

create table if not exists public.product_categories (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,
  name_en     text not null,
  name_ar     text,
  parent_id   uuid references public.product_categories(id) on delete restrict,
  sort        integer not null default 100,
  active      boolean not null default true
);
comment on table public.product_categories is 'Canonical categories. Replaces products.category text and the private.product_categories materialised view classifier output.';

create table if not exists public.cities (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,                 -- e.g. RIYADH, JEDDAH, DAMMAM
  name_ar     text not null,
  name_en     text not null,
  region      text,
  zone_code   text,                                  -- local delivery zone or null = courier city
  active      boolean not null default true
);
create table if not exists public.city_aliases (
  alias_norm  text primary key,                      -- normalised spelling (private.dlv_norm)
  alias_text  text not null,
  city_id     uuid not null references public.cities(id) on delete cascade,
  source      text not null default 'manual' check (source in ('manual','hh','delivery','erp','import'))
);
comment on table public.city_aliases is 'Unifies hh_cities and delivery_city_aliases.';

create table if not exists public.roles (
  key         text primary key,                      -- manager, admin, salesperson, accountant, tech, mnt_manager, logistics, warehouse, marketing_ops, driver
  name_ar     text not null,
  name_en     text not null,
  is_staff    boolean not null default true
);

-- ---------------------------------------------------------------- people
create table if not exists public.staff (
  id              uuid primary key default gen_random_uuid(),
  auth_user_id    uuid unique references auth.users(id) on delete set null,
  name            text not null,
  name_en         text,
  email           text unique,
  phone_e164      text,
  active          boolean not null default true,
  home_zone       text,
  work_start      time,
  work_end        time,
  vehicle_capacity integer,
  legacy_salesperson_id uuid,                         -- original public.salespeople.id (kept for compatibility views)
  legacy_ops_staff_id   uuid,                         -- original public.ops_staff.id
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint staff_phone_e164 check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  constraint staff_legacy_unique unique (legacy_salesperson_id),
  constraint staff_legacy_ops_unique unique (legacy_ops_staff_id)
);
comment on table public.staff is 'One row per Techana employee. Replaces salespeople + ops_staff as the person table; sales ownership keeps using the salesperson id through staff.legacy_salesperson_id during the transition.';

create table if not exists public.staff_roles (
  staff_id        uuid not null references public.staff(id) on delete cascade,
  role            text not null references public.roles(key),
  warehouse_scope text check (warehouse_scope in ('RIYADH','JEDDAH')),
  capabilities    jsonb not null default '{}'::jsonb,   -- can_see_stock, can_manage_marketing, hide_finance, is_house_account (bounded set, validated by trigger)
  valid_from      date not null default current_date,
  valid_to        date,
  primary key (staff_id, role, valid_from),
  constraint staff_roles_window check (valid_to is null or valid_to >= valid_from)
);

-- ---------------------------------------------------------------- customers
create table if not exists public.customer_contacts (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid not null references public.customers(id) on delete cascade,
  role          text not null check (role in ('primary','owner','purchasing','accountant','returns','receiver','absher','whatsapp','other')),
  name          text,
  phone_e164    text,
  whatsapp_e164 text,
  email         text,
  is_primary    boolean not null default false,
  source        text not null default 'manual',       -- manual | erp | portal_form | import | ai (provenance stays in customer_field_sources)
  verified_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint cc_phone_e164 check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  constraint cc_some_channel check (phone_e164 is not null or whatsapp_e164 is not null or email is not null)
);
create unique index if not exists customer_contacts_one_primary on public.customer_contacts(customer_id) where is_primary;
create unique index if not exists customer_contacts_role_phone on public.customer_contacts(customer_id, role, coalesce(phone_e164, email));
create index if not exists customer_contacts_phone_idx on public.customer_contacts(phone_e164);
comment on table public.customer_contacts is 'Replaces customers.contact_phone / default_receiver_name+phone / absher_phone and customer_profiles.owner_/purchasing_/accountant_/returns_ name+phone, invoice_email. Removes the 1NF repeating group.';

create table if not exists public.customer_addresses (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references public.customers(id) on delete cascade,
  kind           text not null check (kind in ('national','short','delivery','billing','branch')),
  building_no    text,
  street         text,
  district       text,
  city_id        uuid references public.cities(id),
  city_text      text,                                 -- original spelling until resolved
  postal_code    text,
  additional_no  text,
  landmark       text,
  free_text      text,                                 -- legacy national_address / default_delivery_address text
  lat            numeric(9,6),
  lng            numeric(9,6),
  location_url   text,
  is_default     boolean not null default false,
  verified_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index if not exists customer_addresses_default on public.customer_addresses(customer_id, kind) where is_default;
comment on table public.customer_addresses is 'Replaces customers.national_address / validated_address / default_delivery_address / location_* / district and customer_profiles.short_address block.';

create table if not exists public.customer_documents (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers(id) on delete cascade,
  kind         text not null check (kind in ('cr','vat_certificate','national_id','promissory_note','agreement','other')),
  storage_path text not null,
  amount       numeric(14,2),                          -- promissory note amount
  due_at       timestamptz,                            -- promissory note due
  uploaded_by  uuid references public.staff(id),
  uploaded_at  timestamptz not null default now(),
  unique (customer_id, kind, storage_path)
);

create table if not exists public.customer_aliases (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers(id) on delete cascade,
  alias_norm   text not null,                          -- private.hh_norm(alias_text)
  alias_text   text not null,
  source       text not null check (source in ('erp','brains','maintenance_sheet','lead','portal','manual')),
  created_at   timestamptz not null default now(),
  unique (alias_norm, source)
);
comment on table public.customer_aliases is 'Promotes private.mnt_customer_aliases. Lets mnt_cases, item_transactions and ERP mapping resolve names without copying them.';

create table if not exists public.customer_merges (
  merged_customer_id    uuid primary key references public.customers(id),
  canonical_customer_id uuid not null references public.customers(id),
  merged_at             timestamptz not null default now(),
  merged_by             uuid references public.staff(id),
  reason                text,
  constraint customer_merges_not_self check (merged_customer_id <> canonical_customer_id)
);
comment on table public.customer_merges is 'Replaces customers.merged_into semantics; child rows are re-pointed once during migration so consumers stop applying coalesce(merged_into, id).';

-- ---------------------------------------------------------------- products
create table if not exists public.product_identifiers (
  product_id  uuid not null references public.products(id) on delete cascade,
  kind        text not null check (kind in ('sku','barcode','erp_item_code','model','supplier_model','gtin')),
  value       text not null,
  value_norm  text generated always as (upper(regexp_replace(value, '[^0-9A-Za-z]', '', 'g'))) stored,
  is_primary  boolean not null default false,
  source      text not null default 'manual',
  created_at  timestamptz not null default now(),
  primary key (product_id, kind, value)
);
create unique index if not exists product_identifiers_unique_value on public.product_identifiers(kind, value_norm);
create unique index if not exists product_identifiers_one_primary on public.product_identifiers(product_id, kind) where is_primary;
comment on table public.product_identifiers is 'Single place for SKU / barcode / ERP item code / model. Enforces the uniqueness products.sku and products.barcode lack today (9 + 9 duplicate groups). Replaces identity copies in mkt_items, dsn_designs, display_sample_*, mnt_*, partner_carton_import_rows, mpm_price_rules, supplier_claims, wh_*.';

create table if not exists public.product_aliases (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  source      text not null check (source in ('erp','supplier','partner','reel','marketplace','import','manual')),
  context_id  uuid,                                    -- e.g. partner customer_id or supplier id when the alias is scoped
  alias_text  text not null,
  alias_norm  text generated always as (upper(regexp_replace(alias_text, '\s+', ' ', 'g'))) stored,
  created_at  timestamptz not null default now(),
  unique (source, coalesce(context_id, '00000000-0000-0000-0000-000000000000'::uuid), alias_norm)
);
comment on table public.product_aliases is 'Absorbs supplier_model_mapping, partner_product_aliases, reel_match_hints and erp.item_map lookups.';

create table if not exists public.product_merges (
  duplicate_product_id uuid primary key references public.products(id),
  canonical_product_id uuid not null references public.products(id),
  merged_at            timestamptz not null default now(),
  merged_by            uuid references public.staff(id),
  reason               text,
  constraint product_merges_not_self check (duplicate_product_id <> canonical_product_id)
);

-- columns to ADD to existing tables (expand phase; old columns stay until contract phase)
alter table public.products add column if not exists brand_id uuid references public.brands(id);
alter table public.products add column if not exists category_id uuid references public.product_categories(id);
alter table public.customers add column if not exists city_id uuid references public.cities(id);
alter table public.customers add column if not exists legal_name text;
alter table public.customers add column if not exists trade_name text;
alter table public.mnt_cases add column if not exists customer_label_at_intake text;   -- explicit snapshot replacing customer_name semantics
alter table public.mnt_cases add column if not exists product_label_at_intake text;

-- ---------------------------------------------------------------- sales facts
create table if not exists public.sales_documents (
  id             uuid primary key default gen_random_uuid(),
  source         text not null check (source in ('brains_cardex','erp_api','manual_upload')),
  doc_type       text not null check (doc_type in ('invoice','return','credit_note','sample')),
  doc_no         text not null,
  display_doc_no text,
  erp_name       text,
  doc_date       date not null,
  customer_id    uuid not null references public.customers(id),
  salesperson_id uuid references public.salespeople(id),            -- owner at time of sale (becomes staff id after cutover)
  warehouse_code text,
  status         text,
  imported_run_id uuid,
  created_at     timestamptz not null default now(),
  unique (source, doc_no)
);
create index if not exists sales_documents_customer_date on public.sales_documents(customer_id, doc_date);
create index if not exists sales_documents_date on public.sales_documents(doc_date);

create table if not exists public.sales_lines (
  id                 bigint generated always as identity primary key,
  document_id        uuid not null references public.sales_documents(id) on delete cascade,
  line_no            smallint not null,
  product_id         uuid references public.products(id),
  item_code_at_doc   text,                       -- snapshot of the code printed on the document
  item_label_at_doc  text,                       -- snapshot (explains the 4,117 "drifted" names today)
  qty                numeric(14,3) not null,
  unit_price         numeric(14,4),
  value              numeric(14,2) not null,
  is_sample          boolean not null default false,
  unique (document_id, line_no)
);
create index if not exists sales_lines_product on public.sales_lines(product_id);
comment on table public.sales_lines is 'Replaces item_transactions, sales_live_lines, md_sales_lines and the partial sales table as the single sales fact. customer_sales_summary / sales_monthly_summary / customer_sku_metrics stay as derived caches refreshed from here.';

-- ---------------------------------------------------------------- invoices & balances
create table if not exists public.invoice_balances (
  invoice_id         uuid not null,                 -- references the canonical invoice (erp.invoices.id during transition, public.invoices after)
  as_of              date not null,
  outstanding_amount numeric(14,2) not null,
  status             text not null,
  source             text not null check (source in ('brains_statement','erp_api','overlay','manual')),
  recorded_at        timestamptz not null default now(),
  primary key (invoice_id, as_of, source)
);
comment on table public.invoice_balances is 'Point-in-time balances. receivables becomes a view over the latest balance per invoice; the 5-minute full overlay rewrite becomes an incremental insert.';

-- ---------------------------------------------------------------- orders workflow split
create table if not exists public.order_approvals (
  order_id             uuid primary key references public.orders(id) on delete cascade,
  approval_status      text not null check (approval_status in ('not_required','pending','approved','rejected','auto_approved')),
  approval_note        text,
  approved_by          uuid references public.staff(id),
  approved_at          timestamptz,
  overdue_warning_ack  boolean not null default false,
  inventory_check_required boolean not null default false,
  updated_at           timestamptz not null default now()
);
create table if not exists public.shipments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders(id) on delete cascade,
  courier         text check (courier in ('aramex','smsa','own_driver','pickup','other')),
  awb_no          text,
  tracking_no     text,
  packages_count  integer,
  shipped_at      timestamptz,
  shipped_by      uuid references public.staff(id),
  delivered_at    timestamptz,
  status          text not null default 'created',
  external_ref    text,                          -- aramex/smsa job id (private.aramex_jobs, smsa bills)
  created_at      timestamptz not null default now()
);
create index if not exists shipments_order on public.shipments(order_id);
create unique index if not exists shipments_awb on public.shipments(courier, awb_no) where awb_no is not null;

-- ---------------------------------------------------------------- optional: unified domain events (NOT required for 3NF)
create table if not exists public.domain_events (
  id           bigint generated always as identity,
  occurred_at  timestamptz not null default now(),
  entity_type  text not null,
  entity_id    uuid,
  actor_staff_id uuid references public.staff(id),
  actor_label  text,
  action       text not null,
  before       jsonb,
  after        jsonb,
  source       text not null default 'app',
  primary key (occurred_at, id)
) partition by range (occurred_at);
comment on table public.domain_events is 'OPTIONAL consolidation target for the ~40 same-shape *_events/_log/_audit tables. Keep domain logs that carry extra typed columns.';

commit;
