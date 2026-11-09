# 06 — Proposed Normalized Database Architecture — **Proposed — Not Implemented**

*Target: 3NF for the hub entities of Techana Sales OS while preserving tenant separation (staff app vs partner portal), RLS semantics, the RPC-first API and all history/audit data. Nothing in this report or in `sql/` has been applied anywhere. DDL: `sql/01_proposed_schema.sql`, compatibility views: `sql/02_compatibility_views.sql`, RLS: `sql/03_rls_policies.sql`, functions: `sql/04_support_functions.sql`, indexes/FKs/uniques: `sql/05_fk_indexes_candidates.sql`.*

## 1. Design principles applied

1. **Fix the hubs, not the whole estate.** 915 application tables exist; the duplication that matters radiates from six entities: customer, product/brand, person/role, sales line, invoice balance, inventory level. The proposal touches ≈ 45 tables and leaves the module tables (partner_*, mnt_*, wh_*, cr_*, ai_*, …) structurally unchanged except for new foreign keys.
2. **Expand → migrate → contract.** New tables and columns are added next to the old ones; compatibility views keep today's PostgREST names; old columns are retired only after every caller is moved (report 08).
3. **Keep what is legitimately repeated.** Event/audit logs, derived KPI caches, inventory history, ERP mirrors and provenance tables stay. The proposal only names, for each cache, the single fact table that feeds it.
4. **Do not merge tenants.** `partner_users`, `partner_accounts`, `partner_branches`, `partner_notifications` stay separate from staff tables; they gain FKs, not a merge.
5. **No lookup table for every enum.** CHECK-constrained text statuses (1,109 checks) are kept; reference tables are introduced only where values are shared across modules and currently drift (brands, categories, cities, roles).
6. **Snapshots are explicit.** Where a copied label is really a point-in-time fact (document item name, intake customer label) it is kept, renamed `*_at_doc` / `*_at_intake`, and never updated.

## 2. Target entity model (summary)

```
brands ──< products >── product_categories          staff ──< staff_roles >── roles
             │  ├──< product_identifiers (sku|barcode|erp|model, unique per kind)
             │  ├──< product_aliases (supplier/partner/erp/reel names)
             │  └──< product_merges
cities ──< city_aliases                              customers ──< customer_contacts
customers.city_id ──> cities                                  ├──< customer_addresses
                                                              ├──< customer_documents
sales_documents ──< sales_lines ──> products                  ├──< customer_aliases
      └──> customers, staff(owner)                            └──< customer_merges
invoices ──< invoice_balances (as_of, source)        orders ──< order_approvals, shipments, order_fulfillment(routing only)
inventory_by_warehouse (fact) ──> views inventory_snapshots_v, inventory_latest
```

## 3. Optimized table register (Phase 7.1)

| Proposed table | Purpose | Primary key | Foreign keys | NF | Replaces / modifies | Expected benefit |
|---|---|---|---|---|---|---|
| `brands` | canonical brand list | id | — | 3NF | `products.brand`, `mkt_items.brand_key`, `cat_brands`, `pi_brands`, `product_quality.brand`, `dv_brand_channels.brand`, `market_price_observations.brand` | one spelling per brand; brand-level reporting without string normalisation |
| `product_categories` | category tree | id | parent_id | 3NF | `products.category`, `private.product_categories` matview output | stable category keys for catalog/portal |
| `cities`, `city_aliases` | city reference + spellings | id / alias_norm | city_id | 3NF | `hh_cities`, `delivery_city_aliases`, free-text `city` in customers/branches/leads/fulfilment | routing and lead matching use one key |
| `roles` | staff role vocabulary | key | — | 3NF | `salespeople.role`, `ops_staff.ops_role` text | one vocabulary for RLS |
| `staff` | one row per employee | id | auth_user_id → auth.users | 3NF | `salespeople` + `ops_staff` person columns | one identity lookup in RLS helpers; no double entry |
| `staff_roles` | roles, scopes, capabilities per staff | (staff_id, role, valid_from) | staff_id, role | 3NF | boolean flags and `warehouse_scope` on salespeople | role history; capabilities bounded |
| `customer_contacts` | contacts by role | id | customer_id | 3NF (removes 1NF group) | 11 phone/name/email columns on customers + customer_profiles | unlimited contacts, phone uniqueness checks, WhatsApp consent per contact |
| `customer_addresses` | typed addresses with coordinates | id | customer_id, city_id | 3NF | 11 address columns on customers + customer_profiles | routing reads one structure |
| `customer_documents` | CR/VAT/ID/promissory files | id | customer_id, uploaded_by | 3NF | 6 document columns on customers | document history, expiry tracking |
| `customer_aliases` | names used by ERP/sheets/leads | id | customer_id | 3NF | `private.mnt_customer_aliases`, text copies in `mnt_cases` etc. | alias resolution without copying names |
| `customer_merges` | merge ledger | merged_customer_id | canonical_customer_id | 3NF | `customers.merged_into` | children re-pointed once; no `coalesce(merged_into,id)` in queries |
| `product_identifiers` | sku/barcode/erp code/model | (product_id, kind, value) | product_id | 3NF | identity copies in 29 tables; uniqueness missing on products | duplicate SKUs/barcodes become impossible; one lookup function |
| `product_aliases` | external product names | id | product_id | 3NF | `supplier_model_mapping`, `partner_product_aliases`, `reel_match_hints`, `erp.item_map` | matching tables consolidated |
| `product_merges` | duplicate resolution ledger | duplicate_product_id | canonical_product_id | 3NF | `product_merges` migration logic in functions | explicit, queryable merges |
| `sales_documents` | invoice/return header per source | id | customer_id, salesperson_id | 3NF | headers implied in item_transactions/sales_live_lines/md_sales_lines/sales | one document key `(source, doc_no)` |
| `sales_lines` | the sales fact | id | document_id, product_id | 3NF | `item_transactions`, `sales_live_lines`, `md_sales_lines`, `sales` | KPI caches rebuilt from one table; anti-join reconciliation disappears |
| `invoice_balances` | balance per invoice per date/source | (invoice_id, as_of, source) | invoice_id | 3NF | `receivables` outstanding/status columns, overlay rewrite | incremental balance updates; auditable history |
| `order_approvals` | approval workflow | order_id | order_id, approved_by | 3NF | 6 approval columns on orders | orders row shrinks; approvals queryable |
| `shipments` | courier/tracking per order | id | order_id, shipped_by | 3NF | 10 shipping columns on orders (+ private aramex/smsa job linkage) | several shipments per order; staff id instead of text name |
| `domain_events` (optional) | partitioned event log | (occurred_at, id) | actor_staff_id | 3NF | up to ~40 same-shape log tables | retention by partition; one query path for audits |
| modified `products` | + `brand_id`, `category_id` | id | brands, product_categories | 3NF | free-text brand/category | |
| modified `customers` | + `city_id`, `legal_name`, `trade_name`; later − phone/address/document columns | id | cities, salespeople/staff | 3NF | | 38 → ≈ 20 columns |
| modified `mkt_items` | − sku, barcode, db_name, category, model (served by `mkt_catalog_v`) | id | product_id | 3NF | | no identity copies |
| modified `orders` | − approval and shipping columns; `*_by` text → staff ids | id | customer, staff | 3NF | | 49 → ≈ 28 columns |
| modified `mnt_cases` | `customer_name` → `customer_label_at_intake` (snapshot), `product_name/brand/sku/barcode/model` → `product_label_at_intake` + product_id via identifiers | id | customer, product, aliases | 3NF + explicit snapshot | | drift becomes impossible to misread |
| `inventory_snapshots` → view `inventory_snapshots_v` | derived from `inventory_by_warehouse` | — | — | — | duplicate fact | one write path |
| `receivables` → view `receivables_v` | latest balance per invoice | — | — | — | overlay rewrite | |
| `salespeople`, `ops_staff` → views over `staff` | compatibility | — | — | — | | |

Complete column definitions: `sql/01_proposed_schema.sql` (every table with types, defaults, checks, uniqueness) and `sql/02_compatibility_views.sql`.

## 4. Current → proposed mapping (Phase 7.2)

| Current table | Current column(s) | Proposed table | Proposed column(s) | Transformation | Data-integrity consideration |
|---|---|---|---|---|---|
| customers | contact_phone | customer_contacts | role='primary', phone_e164 | normalise to E.164 (`regexp_replace` + country default +966); keep original in `source='legacy'` row if unparsable | 7 phone groups shared across customers must be reviewed before any unique rule |
| customers | default_receiver_name, default_receiver_phone | customer_contacts | role='receiver' | split | |
| customers | absher_phone | customer_contacts | role='absher' | split | |
| customer_profiles | owner_name/phone, purchasing_*, accountant_*, returns_* | customer_contacts | one row per role | unpivot (4 rows max) | 36 phones equal the primary phone → create one contact with two roles? No: keep separate rows, mark `is_primary` once |
| customer_profiles | invoice_email, website | customer_contacts.email / customers.website | move | |
| customers | national_address, validated_address, district, location_url/lat/lng | customer_addresses | kind='national' (+ coordinates) | parse national address where structured; else `free_text` | keep `validated_address` text as `free_text` until re-validated |
| customers | default_delivery_address, delivery_notes, access_notes | customer_addresses | kind='delivery' (+ notes) | move | |
| customer_profiles | short_address, building_no, street, postal_code, additional_no, landmark | customer_addresses | kind='short' | move | 38 customers have both blocks → two rows |
| customer_profiles | other_branches (jsonb) | partner_branches (existing) | one row per branch | jsonb_array_elements | de-duplicate against existing partner_branches by name+city |
| customer_profiles | trade_name, legal_name, business_type, vat_registered, receiving_from/to, closed_days, preferred_delivery, customer_notes | customers | same names | move (1:1) | provenance stays in customer_field_sources |
| customers | cr_doc_path, vat_cert_path, id_doc_path, promissory_note_path/amount/due_at | customer_documents | kind + storage_path (+ amount/due_at) | unpivot | storage objects untouched |
| customers | merged_into, merged_reason | customer_merges | merged_customer_id → canonical | insert 15 rows; re-point child FKs to canonical ids | run inside one transaction per customer; keep old ids in `customer_aliases(source='manual')` |
| customers | city (text) | customers.city_id | lookup via city_aliases | | unresolved spellings → `city_aliases` review queue |
| products | brand (text) | products.brand_id → brands | upsert brands from distinct normalised values (+ cat_brands, pi_brands) | 40 vs 29 brand lists must be reconciled by a person |
| products | category (text) | products.category_id | map via product_categories.key | |
| products | sku, barcode | product_identifiers | kind sku / barcode, is_primary | insert; detect the 9+9 duplicate groups → `product_merges` decisions | uniqueness enforced only after merges |
| erp.items / erp.item_map | item_code ↔ product | product_identifiers kind='erp_item_code' + product_aliases(source='erp') | insert | 3,072 rows |
| supplier_model_mapping, partner_product_aliases, reel_match_hints | model/alias text | product_aliases | insert with source | |
| mkt_items | sku, barcode, db_name, category, model, brand_key | (dropped; served by mkt_catalog_v) | — | verify 0 drift (observed) then stop writing | triggers that maintain copies retired |
| dsn_designs, display_sample_*, partner_carton_import_rows, mpm_price_rules, supplier_claims, wh_* | sku/barcode/model/brand/name copies | product_id (+ `*_at_event` snapshot where needed) | resolve via product_by_identifier() | rows that do not resolve stay with snapshot text only |
| salespeople | name, email, active, auth_user_id, created_at | staff (+ legacy_salesperson_id = old id) | copy | keep `salespeople` table as a view later; all FKs to salespeople keep working through legacy id |
| salespeople | role, can_see_stock, can_manage_marketing, hide_finance, is_house_account, warehouse_scope, portfolio_salesperson_id | staff_roles | role rows + capabilities jsonb | map | `tech` role becomes a role, not a person type |
| ops_staff | name, name_en, email, phone, ops_role, home_zone, vehicle_capacity, work_start/end | staff + staff_roles | copy | 8 of 10 linked to auth users |
| item_transactions | doc_no, txn_date, op, customer_code, customer_id, item_code, item_name, product_id, qty, value, unit_price, warehouse_code, is_sample, source, line_no, display_doc_no | sales_documents (header) + sales_lines | group by doc_no → document; lines keep item_code/label snapshots | 27 lines without product → product_id null + snapshot |
| sales_live_lines | doc_no, line_no, customer_id, txn_date, item_code, product_id, qty, value, op, source | sales_documents (source='erp_api') + sales_lines | same | FK gaps closed |
| md_sales_lines | invoice_no, line_key, txn_date, customer_id, product_id, salesperson_id, qty, value, branch, run_id | source='manual_upload' | same | |
| sales (partial) | * | archive schema | copy, then drop from public | documented as unusable; no reader found in bundle |
| receivables | outstanding_amount, status, as_of, source, verified | invoice_balances | one row per (invoice, as_of, source) | history preserved | `receivables_history` stays as is |
| receivables / invoices (app) | invoice_no, customer_id, salesperson_id, invoice_date, due_date, original_amount, display_invoice_no | invoices (canonical, fed from erp.invoices) | upsert by erp name / invoice_no | 1,555 vs 3,463 rows: reconcile; mismatches go to a review table, not silently dropped |
| inventory_snapshots | * | inventory_snapshots_v (view) | sum over warehouses | 0 mismatches on latest day; keep the table read-only for 30 days as fallback |
| orders | approval_status, approval_note, approved_by, approved_at, overdue_warning_ack, inventory_check_required | order_approvals | move | |
| orders | courier, tracking_no, shipped_at, shipped_by, delivered_at, packages_count, handed_at/by, prepared_at/by, prep_started_at/by | shipments (+ order_fulfillment_events for prep timestamps) | move; `*_by` text → staff id via name match, unmatched kept as `actor_label` | |
| order_fulfillment | destination_city/city_code/city_ar | customer_addresses + cities | resolve | |
| tasks | assigned_to / assigned_staff_id / assignee_customer_id / assignee_partner_user_id | tasks (phase 1: CHECK exactly one assignee; phase 2: staff id) | constraint | |
| mnt_cases | customer_name | customer_label_at_intake (+ customer_aliases) | rename semantics; backfill aliases from 976 private rows | 9,701 drifted labels become legitimate snapshots |
| hh_cities, delivery_city_aliases | * | cities, city_aliases | merge | |
| notifications (legacy) | * | archive | copy, drop | no callers |
| private.bak_*, *_backup, archive.*_demo | * | R2 export | export + drop | 21 tables |

Columns that become redundant and can be retired after the contract phase: 29 identity-copy columns, 22 contact/address/document columns on customers + customer_profiles, 16 workflow columns on orders, `customers.merged_into`, `products.brand/category` text, `mkt_items` identity columns, `inventory_snapshots` table. **Nothing is deleted without an export and a 30-day read-only retention** (report 08).

## 5. Indexes based on observed access patterns

* `sql/05_fk_indexes_candidates.sql` lists covering indexes for FK columns on public tables with ≥ 500 rows (from the advisor's 625 unindexed FK findings), unique indexes to add after de-duplication, the 20 missing FKs to add as `NOT VALID` then validate, and the duplicate indexes to drop.
* Hot paths from telemetry (report 02): `nc_inbox(sp_id, state)` and `(staff_id, state)` for `nc_unread_count` (polled 5,350×/19 d); `dv_candidates(approval, model_confidence)` for `dv_library_overview`; `mnt_cases(status, received_at desc)` for the maintenance list; `partner_portal_tokens(token_hash)` for every portal call (exists — verify it is used); `salespeople(auth_user_id) where active` and `ops_staff(auth_user_id)` for the RLS helpers (tiny tables, but called on every statement).

## 6. Row Level Security design

Unchanged model: restrictive `tech_lock` on every table; customer visibility through the owning salesperson or management/accountant roles; server-side writes through SECURITY DEFINER functions; partner-portal access through hashed link tokens, never through table grants. New tables: `sql/03_rls_policies.sql`. The single biggest simplification is `private.current_staff()` (one query returning roles and scopes) replacing the chain `current_app_role() → salespeople`, `ops_staff_id() → ops_staff`, `tech_only() → salespeople`, which today produces six InitPlans per policy check (`EXPLAIN` evidence in report 09).

## 7. Compatibility layer

Views `salespeople_v`, `customer_profiles_v`, `inventory_snapshots_v`, `receivables_v`, `item_transactions_v`, `mkt_catalog_v` reproduce today's shapes. During the migration the real tables keep their names; at cutover each view is renamed to the old table name after the table is renamed `*_legacy` (one transaction per object, instantly reversible).

## 8. Risk assessment of each normalization (joins, API calls, security, performance)

| Proposal | Extra joins / calls | Security | Performance expectation (see report 09) |
|---|---|---|---|
| customer_contacts / addresses / documents | +1 join when a screen needs contacts; `customer_brief` already assembles this in SQL | child tables inherit customer RLS via EXISTS; phone data becomes queryable → restrict to roles that need it | neutral (625 customers) |
| brands / categories / cities | +1 join for labels; mostly in views | read-only references | neutral to positive (indexes on small tables) |
| staff / staff_roles | −1 to −3 lookups per statement in RLS helpers | same roles; audit easier | expected improvement for every authenticated request |
| product_identifiers / aliases | +1 join on identifier lookups; removes regex-based matching views | none | positive for matching, neutral elsewhere |
| sales_documents / sales_lines | summaries rebuilt from one table; removes anti-joins | same policies as item_transactions | requires benchmark (data volume 60 k lines) |
| invoice_balances | replaces 5-minute full rewrite with inserts | finance data: accountant/management + owner | expected improvement (less write amplification); **validate against ERP first** |
| inventory views | −1 write path | same | neutral |
| orders split / shipments | +1 join on order detail | same | neutral |
| domain_events (optional) | none | management read | depends on partitioning; optional |

## 9. Locationaty (separate product) — proposed shape
`vendors`(id, user_id, cat, company, status, verified, markup, contact_name, phone, email, website, city, about, is_individual…) · `vendor_team`(vendor_id, member…) · `items`(id, vendor_id, cat, status, title, subtype, unit, qty, description, price, views…) · `item_photos`(item_id, storage_path, sort) · `item_fields`(item_id, key, value) for category-specific fields · `requests`(ref, item_id, vendor_id, status, start_date, end_date, qty, requester_name, requester_company, requester_contact, notes) · `markup_rules`(category, pct, review_required) replacing the `settings` jsonb singleton. Views `market_items`/`public_vendors` keep their names. DDL is not included because the live database could not be inspected; it should be generated against the real project after access is granted.
