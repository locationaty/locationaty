# 05 — Techana Database Normalization Audit

*Scope: Techana Sales OS production schema (`jzrkwelrixjieytiqeex`), 460 public + 430 private + 25 erp application tables, inspected 2026-11-09. Evidence: catalog dumps (`data/catalog/`), structural analysis (`data/analysis_structure.json`, `data/missing_fk_public.json`), aggregate duplication checks run live with `count(*)` only (`data/duplication_checks.json`), view/function definitions and the Edge Function reviews. No record values were read.*

## 1. Method

Each table was checked against 1NF (atomic values, no repeating groups), 2NF (no partial dependency on a composite key), 3NF (no transitive dependency through a non-key attribute), and BCNF where a non-key determinant exists. Before calling repetition a defect, each case was classified as one of:

* **Operational duplicate** — the same business fact stored twice and both copies are read/written by live code (defect).
* **Snapshot / history** — a value copied on purpose at a point in time (audit, immutable record). Legitimate if it is never updated in place and is labelled as such.
* **Derived cache** — a table whose content is fully computable from other tables and is refreshed by code (legitimate when documented, refresh is owned by one function, and the base facts are themselves authoritative).
* **Mirror of an external system** — ERP/Brains copies. Legitimate; the question is only which copy the application treats as canonical.

Baseline target is 3NF. Findings are tagged **Confirmed** (evidence from counts or definitions) or **Suspected** (structural signal, needs record-level verification).

## 2. Headline results

| Area | Result |
|---|---|
| Tables assessed | 915 application tables (460 public, 430 private, 25 erp); detailed 1NF–3NF review on the 48 hub and high-volume tables listed in §3; family-level review for the rest |
| Confirmed unnecessary duplication | **9 patterns** (F1, F2, F4, F5, F6, F7, F10, F11, F15) spanning ≈ 70 tables |
| Confirmed duplicate business records | products: 9 duplicate SKU groups + 9 duplicate barcode groups (60 rows); customers: 7 groups sharing a phone number, 1 duplicate name, 15 soft-merged rows; leads: 42 confirmed + 145 possible duplicates |
| Structural (schema) defects | 1NF repeating groups in `customer_profiles`; transitive dependencies through copied names/brands in 53 tables; polymorphic nullable assignees in `tasks`; 49-column `orders` mixing four workflows; free-text brands/cities/roles instead of reference tables; 8 `customer_id`, 11 `product_id`, 5 `salesperson_id`, 4 `order_id` public columns without a foreign key |
| Justified denormalization (keep) | 143 event/log/run tables; `customer_sales_summary`/`sales_monthly_summary`/`customer_sku_metrics`/`customer_*_metrics` (derived caches); daily inventory snapshots as history; `receivables_history`; `erp_audit.docs` raw mirror; `mkt_items` copies **only if** kept trigger-synchronised (zero drift today) |
| Not a normalization problem but a hygiene problem | 21 backup/demo copies inside the production database; `cron.job_run_details` 92 MB; stale planner statistics |

## 3. Normalization assessment table (Phase 6.2)

| Table | Current NF | Issue | Duplicated data | Proposed change | Priority |
|---|---|---|---|---|---|
| `customers` (38 cols) | 2NF | contact and address attributes repeated across three phone slots and four address representations; `merged_into` soft-merge semantics implemented in every consuming query | contact_phone / default_receiver_* / absher_phone; national_address / validated_address / default_delivery_address / location_* / district | split out `customer_contacts`, `customer_addresses`; resolve merges once in `customer_merges` + trigger | P1 |
| `customer_profiles` (32 cols, 1:1) | **1NF violated** | repeating group: owner_/purchasing_/accountant_/returns_ × (name, phone); second address block; `other_branches` jsonb although `partner_branches` exists | 36 profile phones equal the customer's primary phone; 38 rows hold both address blocks; 3 trade names equal the legal name | fold into `customers` + `customer_contacts` + `customer_addresses`; branches → `customer_branches` | P1 |
| `products` (13 cols) | 3NF but under-constrained | `sku` and `barcode` not unique; `brand` free text; `category` free text | 9 duplicate-SKU groups, 9 duplicate-barcode groups, 60 rows in duplicate groups (`private.product_groups` already exists to paper over this) | `brands`, `product_categories` reference tables; `product_identifiers` with uniqueness; merge duplicates | P1 |
| `mkt_items` (26 cols, 1:1 with products) | 3NF-with-copies | `sku`, `barcode`, `db_name`, `category`, `model`, `brand_key` are copies of `products` (transitive dependency via `product_id`); migration `mkt_05_denormalize_product_identity` made this deliberate | 2,329 rows, 0 drift today | keep as marketing extension, drop the copied identity columns, expose them through the existing `mkt_catalog` view | P2 |
| `pi_product_identity`, `cat_product_meta`, `product_quality`, `dsn_designs`, `display_sample_*`, `partner_carton_import_rows`, `mpm_price_rules`, `supplier_claims`, `wh_*` | 2NF/3NF with copies | product identity text (sku/barcode/model/brand/name) copied beside `product_id` in 29 public tables | brand drift 744 rows in `mnt_cases`; `item_transactions.item_name` differs from master in 4,117 rows (historical names) | reference `products` only; where a point-in-time label is needed keep one `product_label_at_event` column and name it as a snapshot | P2 |
| `mnt_cases` (55 cols) | 2NF | customer and product described by text beside the ids; `legacy` jsonb; `city`, `phone` copied | 9,701 of 10,521 linked cases carry a customer name different from the master (the intake alias), 635 cases have a name but no customer link, 3,637 have no product link | `customer_aliases` table (promote `private.mnt_customer_aliases`, 976 rows), `mnt_cases.customer_label_at_intake` kept as explicit snapshot, product via `product_identifiers` | P1 |
| `mnt_units`, `mnt_requests`, `logistics_tasks`, `field_reports`, `wh_returns` | 3NF with copies | same pattern (0 drift measured where triggers maintain the copy) | copies maintained by triggers → wasted writes, no integrity gain | drop copies, read through views | P3 |
| `salespeople`, `ops_staff`, `partner_users` | 3NF each, wrong entity boundary | three "person" tables + `auth.users`; role as free text + 5 boolean capability flags; RLS helpers look up 2–3 tables per statement | 18 auth users mapped 9/8/0 (no overlaps today) | `staff` + `staff_roles` + `role` reference; `partner_users` stays (different tenant) but shares a `party` key | P1 |
| `orders` (49 cols) | 2NF | header + approval + warehouse preparation + courier/shipping in one row; `prep_started_by`, `prepared_by`, `handed_by`, `shipped_by` are **text names**; `delivery_city` duplicated in `order_fulfillment.destination_city/city_code/city_ar` | 1:1 `order_fulfillment` repeats routing/city; `owner_name`, `override_by_name` text copies | `orders` (commercial), `order_approvals`, `order_fulfillment` (routing only), `shipments` (courier/tracking); staff ids instead of names | P2 |
| `order_approval_audit` | log | copies `salesperson_name`, `decided_by_name/role`, `order_no`, `total_overdue` | acceptable as snapshot **if** declared; today it has no FK to orders/customers/salespeople | keep as snapshot; add FKs with `on delete restrict` | P3 |
| `tasks` (53 cols) | 2NF | four alternative assignee columns (`assigned_to` salesperson, `assigned_staff_id`, `assignee_customer_id`, `assignee_partner_user_id`), `completed_by_name` text, board/list/recurrence/waiting attributes in one table; sibling task tables `personal_tasks`, `task_activity_legacy` (0 rows), `hs_task_*`, `cr_tasks`, `si_tasks` | 313 tasks; 8 satellite tables | single `party_id` assignee after the staff/party model; retire `task_activity_legacy`; keep domain task tables that carry different semantics (`logistics_tasks`) | P2 |
| `item_transactions`, `sales_live_lines`, `md_sales_lines`, `sales`, `erp.invoice_lines`, `erp.cardex_lines` | mixed | six sales-line fact tables with four different natural keys; `sales` is documented as PARTIAL/unusable; summaries are commented "AUTHORITATIVE" while facts are partial | 16,982 / 1,602 / 7,377 / 1,000 / 16,450 / 37,277 rows; `customer_code` and `item_name` copied in `item_transactions` | one `sales_lines` fact (source enum) + `sales_documents` header; summaries become documented derived caches; archive `sales` | P1 |
| `receivables`, `erp.invoices`, `erp.payments`, `private.soa_ledger`, `invoices`, `order_invoice_links` | mixed | invoice balances in four places; `display_invoice_no` copied into 4 tables; application `invoices` table empty | 1,555 / 3,463 / 2,078 / 5,764 / 0 rows | canonical `invoices` + `invoice_balances(as_of)` fed by the ERP sync; `receivables` → view | P1 (finance: validate first) |
| `inventory_snapshots` vs `inventory_by_warehouse` | 3NF each | the first is the per-product sum of the second (0 mismatches on the latest day) | 36,944 + 40,794 rows, both daily | keep `inventory_by_warehouse` as the fact; `inventory_snapshots` and `inventory_latest` become views | P2 |
| `notifications` (legacy), `nc_inbox`/`nc_deliveries`, `partner_notifications`, `push_log`, `customer_push_log`, `wa_outbox` | overlapping responsibilities | three notification stores for staff | `notifications` 85 rows unused since the notification center | retire `notifications`; `nc_*` canonical for staff; partner store stays (tenant boundary) | P3 |
| `hh_leads` (113 cols) | **1NF strained** | arrays (`google_types`, `brands_detected`, `rec_*`) and jsonb recommendation blocks; lead ↔ customer link via three columns (`existing_customer_id`, `converted_customer_id`, `duplicate_of`) | 42 confirmed + 145 possible duplicate leads; 60 leads that are already customers | `lead_evidence` and `lead_recommendations` child tables; single `customer_id` + `relation` | P3 |
| brands (`products.brand`, `mkt_items.brand_key`, `cat_brands`, `pi_brands`, `dv_brand_channels.brand`, `product_quality.brand`, …) | — | brand is a free-text lookup repeated in ≥ 6 tables (40 vs 29 rows in the two brand lists) | | `brands` reference table + FK | P2 |
| cities (`customers.city`, `partner_branches.city`, `hh_cities`, `delivery_city_aliases`, `order_fulfillment.city_*`, `hh_leads.city/city_code`) | — | repeated lookup information | | `cities` + `city_aliases` reference | P3 |
| 21 backup/demo tables (`private.bak_*`, `*_backup`, `archive.*_demo`, `nc_*_bak_*`) | — | exact copies of `customers` (×3), `customer_profiles`, `sales_opportunities`, `nc_categories`, `nc_departments`, `customer_field_sources` | confirmed 100 % column overlap | move out of the production database (R2 backups already exist) | P2 (hygiene) |
| 143 `*_events/_log/_audit/_history/_runs` tables | 3NF | ~40 share the same shape (entity id, at, actor, action, before/after jsonb) | legitimate append-only logs | optional: partitioned `domain_events`; not required for normalization | P4 |
| Locationaty `vendors.data`, `items.data`, `requests.data`, `settings.data` (jsonb) | **1NF violated** | all business attributes (contact, phone, email, city, title, photos, category fields) inside jsonb | one row per entity, so no duplication; but no constraints, no FKs on embedded values | relational columns for contact/pricing/category fields; keep `photos` as child table | P2 (separate product) |

## 4. Detailed findings

### F1 — Customer contacts: repeating groups and three phone slots (Confirmed, 1NF/3NF)
`customer_profiles` carries four role-specific contact pairs (owner, purchasing, accountant, returns: name + phone) and `customers` carries `contact_phone`, `default_receiver_name/phone`, `absher_phone`. A customer with a fifth contact cannot be stored; the same person appears in several slots (36 profile phones equal the customer's primary phone). Seven groups of customers share the same normalised phone number, which the schema cannot flag because phones are not keyed. Canonical source: `customers` (and a new `customer_contacts`). Affected: 2 tables plus every reader of phones (`private.hh_customer_keys` already unions six sources to rebuild a contact list — evidence that the model forces this work onto queries). API impact: `customer_brief`, `portal_*` contact readers, WhatsApp (`wa_customer_contacts` would merge in).

### F2 — Customer addresses in four shapes (Confirmed, 3NF)
`customers.national_address`, `validated_address`, `default_delivery_address`, `location_url/lat/lng`, `district` and `customer_profiles.short_address/building_no/street/postal_code/additional_no/landmark`; 38 customers have both blocks. Delivery routing (`order_fulfillment.destination_city`, `delivery_city_aliases`) re-derives the city from text. Canonical: a `customer_addresses` table (kind: national, short, delivery; structured national-address fields; coordinates). API impact: `dlv_*` routing RPCs, `portal_cov_form_*`, Aramex/SMSA edge functions that read addresses.

### F3 — `customer_profiles` as a 1:1 vertical split (Suspected design smell)
The split exists for RLS reasons ("same visibility as customers") and intake provenance (`customer_field_sources` records where each field came from). A 1:1 table is not a normalization violation, but the overlap (phones, trade/legal name vs `name`, addresses) is. Recommendation: keep provenance (`customer_field_sources`) and move the overlapping attributes into the new child tables.

### F4 — Names copied next to ids (Confirmed transitive dependencies)
`mnt_cases.customer_name` differs from `customers.name` in 9,701 of 10,521 linked rows; `mnt_cases.brand` differs from the product master in 744 rows; `item_transactions.item_name` differs in 4,117 rows. In `mnt_requests`, `logistics_tasks`, `mnt_units` the copies are identical (0 drift) because triggers rewrite them: the copy costs writes and buys nothing. 160 columns in 117 public tables store people names as text (`prepared_by`, `handed_by`, `decided_by_name`, `owner_name`…). Where the text is really a **different attribute** (the intake alias from the ERP sheet), it should be modelled as an alias table, not as a second copy of `name`.

### F5 — Product identity scattered across 29 public tables + ERP mirrors (Confirmed)
`products` has duplicate SKUs/barcodes (9 + 9 groups, 60 rows); `private.product_groups` and `private.pricelist_match` exist only to reconcile them at query time. Identity fields are copied into `mkt_items`, `dsn_designs`, `display_sample_*`, `partner_carton_import_rows`, `mnt_*`, `pi_product_identity`, `cat_product_meta`, `mpm_price_rules`, `supplier_claims`, `wh_*`, and mirrored by `erp.items` (3,072), `erp.item_map` (3,072), `private.inv_items` (8,979). Canonical: `products` + `product_identifiers` (kind ∈ sku, barcode, erp_item_code, model, supplier_model; unique per kind) + `product_aliases` (absorbs `supplier_model_mapping`, `partner_product_aliases`, `reel_match_hints`, `erp.item_map`). Sync problem today: a barcode fix must be repeated in up to 29 tables; the trigger-maintained copies hide this but every new module re-copies.

### F6 — Brand is a free-text lookup in six places (Confirmed)
`cat_brands` (40 rows) and `pi_brands` (29 rows) are two different brand lists; `products.brand`, `mkt_items.brand_key`, `product_quality.brand`, `dv_brand_channels`, `market_price_observations.brand`, `pva_watch.brand` store text. Migration history shows two clean-ups (`normalize_obvious_brand_casing`, `audit_archive_demo_and_normalize_brands`). Canonical: `brands(id, key, name_en, name_ar)`.

### F7 — People split across `salespeople`, `ops_staff`, `partner_users` (Confirmed entity-boundary issue)
Each table has its own `auth_user_id`, `name`, `email/phone`, `active`, a role column with different vocabularies (`salespeople.role` includes `tech`; `ops_staff.ops_role`) and capability flags. The RLS helpers (`private.current_app_role`, `current_salesperson_id`, `ops_staff_id`, `tech_only`, `is_mgmt`, `mnt_can_read`) each query one of these tables; the `EXPLAIN` of `select * from salespeople` as `authenticated` shows six InitPlans per policy evaluation. Canonical: `staff` (one row per employee) + `staff_roles`. `partner_users` represents a different tenant (customer staff) and should stay, keyed to `customer_id`.

### F8 — Six sales-line fact tables (Confirmed overlapping responsibilities)
`item_transactions` (Brains cardex export), `sales_live_lines` (ERP API lines after the cutoff, "derived copy"), `md_sales_lines` (manual uploads), `sales` (partial, documented as unusable), `erp.invoice_lines` and `erp.cardex_lines` (ERP mirror). They use four natural keys (`doc_no+line_no`, `invoice_no+line_key`, `id`, ERP names). The reconciliation lives in functions (`private.sales_live_tick`, `refresh_customer_sales_live`, `customer_group_summary` view with `NOT EXISTS` anti-joins across two fact tables). Summaries (`customer_sales_summary`, `sales_monthly_summary`, `customer_sku_metrics` 8,005, `customer_sales_metrics`, `customer_intel_profiles`) are derived caches and are fine **once** one fact table is canonical. Today `sales_live_lines` has no FK on `customer_id`/`product_id`.

### F9 — Invoices and balances in five places (Confirmed)
`receivables` (Brains statement snapshot with an "ERP overlay" rewritten every 5 minutes by `private.erp_overlay_refresh`, 17.9 kB of PL/pgSQL), `erp.invoices`/`erp.payments` (ERP API mirror), `private.soa_ledger` (statement ledger), `erp_audit.docs` (raw documents), `public.invoices` (application table, empty), `order_invoice_links`. `display_invoice_no` is copied into `receivables`, `invoices`, `customer_sales_summary`, `item_transactions`. Canonical should be the ERP mirror; `receivables` should become a view/materialised balance over `erp.invoices`+`erp.payments` with the Brains snapshot kept as `invoice_balance_snapshots`. This is finance data: validate against the ERP before any change.

### F10 — Inventory stored at two granularities (Confirmed derivable duplicate)
`inventory_snapshots` (product/day) equals the sum of `inventory_by_warehouse` (product/warehouse/day): 0 mismatches on the latest snapshot, 28 vs 26 snapshot days. Keep the warehouse-level fact; derive the rest. (`partner_stock_levels` is a different entity — partner-side stock — and `mnt_stock_*` views are movement-based: both legitimate.)

### F11 — Notification stores (Confirmed overlap)
`notifications` (85 rows, legacy), `nc_inbox` (5,100) + `nc_deliveries` (5,006) (notification center), `partner_notifications` (280), `push_log` (2,592), `customer_push_log`, `wa_outbox` (5,195). Retire the legacy table; keep delivery logs as logs.

### F12 — `tasks` polymorphic assignee (Confirmed 3NF/entity issue) — see table; resolved by F7's party model.

### F13 — `orders` mixes four workflows (Confirmed) — see table. Also `voice_orders` (audit, fine) and `hs_order_captures` (agency capture) are separate flows that should reference `orders`.

### F14 — Cities as free text (Confirmed repeated lookup) — see table.

### F15 — Backup copies inside the production database (Confirmed redundant copies)
21 tables; three full copies of `customers`, one of `customer_profiles`, `sales_opportunities`, `nc_categories`, `nc_departments`, `customer_field_sources`; none has a primary key; all are reachable by SECURITY DEFINER code. Offsite backups to R2 already run daily.

### F16 — Missing foreign keys and uniqueness (Confirmed integrity gaps)
Public columns without any FK: `customer_id` in `collection_reminders`, `display_video_events`, `opp_message_drafts`, `order_approval_audit`, `pe_events`, `reel_playback_events`, `sales_live_lines`, `sol_events`; `product_id` in `custody_events`, `dsn_designs`, `mpm_rule_log`, `opp_message_drafts`, `partner_events`, `partner_points_ledger`, `product_reel_events`, `sales_live_lines`, `sol_events`, `wh_custody_events`, `wh_events`; `salesperson_id` in `expense_anomalies`, `fv_events`, `md_sales_lines`, `order_approval_audit`, `sales_target_history`; `order_id` in `custody_events`, `order_approval_audit`, `partner_events`, `wh_events`; `partner_user_id` in `mis_exports`, `mis_identities`, `pa_events`, `pa_questions`, `pa_reports`, `partner_logos`, `partner_payment_claims`. Missing uniqueness: `products(sku)`, `products(barcode)`, customer phones, `partner_ai_summaries(customer_id)` (an Edge Function upserts on it). In `private`, ≈1,000 `*_id` columns have no FK by design (server-side working tables) — acceptable but they are where integrity errors accumulate.

### F17 — JSONB where relations fit (Suspected, case by case)
480 jsonb columns; most are payload/settings/log fields and are appropriate. Candidates for relational modelling: `customer_profiles.other_branches` (branches already exist as `partner_branches`), `hh_leads.rec_products`/`other_links`, `mnt_cases.legacy`, `partner_accounts.settings`, `dsn_designs` (6 jsonb columns), `si_findings` (8). Keep AI run payloads, ERP raw documents and event before/after images as jsonb.

### F18 — Soft merge of customers (Confirmed anomaly source)
15 customers are merged via `merged_into`; children keep the old id and every consumer must apply `COALESCE(merged_into, id)` (seen in `customer_group_summary`, `hh_customer_keys`). A `customer_merges` table plus a one-time re-pointing of child rows removes this update anomaly.

## 5. Duplication analysis (Phase 6.3)

| Where | Canonical source | Tables affected | Why it exists (Inferred) | Sync problem today | How normalization addresses it | API impact |
|---|---|---|---|---|---|---|
| Customer contact/address copies | `customers` | 2 (+6 readers) | intake form grew field by field | 36 duplicated phones, 7 shared phones, addresses in 2 shapes | `customer_contacts`, `customer_addresses` | 12 RPCs that return contacts; `customer_brief`, portal forms |
| Customer label copies | `customers` + `customer_aliases` | 6 public (`mnt_cases`, `mnt_requests`, `logistics_tasks`, `field_reports`, `wh_returns`, `order_approval_audit`) | ERP/sheet imports carried names | 9,701 drifted labels in `mnt_cases` | alias table + explicit snapshot column | `mnt_*` RPCs (124), reports |
| Product identity copies | `products` | 29 public + `erp.items/item_map` + `private.inv_items` | each module imported its own product list | 744 brand drifts; duplicate SKUs/barcodes unresolved | `product_identifiers`, `product_aliases`, `brands` | marketing (`mkt_*` 77 fns), maintenance, catalog, display, partner stock |
| People tables | `staff` | 3 (+ RLS helpers in ~1,900 definer functions) | modules added staff types separately | role vocabularies diverge | single staff/party model | every RLS policy (912) and helper |
| Sales facts | `sales_lines` | 6 | three ingestion channels | reconciliation in functions; partial `sales` | one fact + source | KPI views, `customer_group_summary`, summaries |
| Invoice balances | `erp.invoices` | 6 | Brains first, ERP API later | 5-minute overlay rewrite | balance snapshots + view | collections, statements, portal credit |
| Inventory | `inventory_by_warehouse` | 2 | report import predates warehouse split | none (0 mismatch) but double writes | views | `inventory_latest`, stock RPCs |
| Notifications | `nc_inbox` | 3 | generations of the feature | legacy unused | retire legacy | none (legacy has no callers in bundle) |
| Backup copies | none | 21 | manual safety copies before migrations | none | remove | none |

## 6. Cross-product duplication
No canonical business entity is duplicated between Techana Sales OS and Locationaty (different companies, accounts and data). Inside Techana, the only cross-"product" duplication is between the staff app and the partner portal (`partner_users` vs `customers` contacts, `partner_notifications` vs `nc_inbox`), which is a tenant boundary and is kept in the proposal.

## 7. What must not be "normalized away"
Event and audit logs (143 tables), AI run/finding records, `erp_audit.docs`, `receivables_history`, `customer_field_sources` (provenance), daily inventory history, the derived KPI summaries, `cron`/`net` platform tables, Vault. These repeat values on purpose; the proposal only asks that each derived table name its base facts and refresh owner.

## 8. Locationaty (separate product) — normalization notes
Five tables; `vendors`, `items`, `requests`, `settings` keep their business attributes in `jsonb data`, so contact, pricing-unit, category fields and photo lists are not constrained or indexable (1NF). `settings` is a singleton jsonb document. Views compute the client price from `settings` on every read. Proposal in report 06 §9: explicit columns for contact/price/category, `item_photos` child table, `markup_rules` table; keep `data` only for free-form category fields.

## 9. Evidence index
`data/duplication_checks.json` (live aggregate counts, 2026-11-09 13:20 UTC) · `data/analysis_structure.json` (families, missing FKs, copies, jsonb, index checks, similar tables) · `data/missing_fk_public.json` · `data/analysis_extra.json` (server-only tables, log tables, backup copies, name copies) · `data/catalog/views.json` · `appendix/data_dictionary_public.md` · migration names `mkt_05_denormalize_product_identity`, `normalize_obvious_brand_casing`, `audit_04_data_dedupe`, `product_merges`, `hh_customer_dedupe`, `customer_data_quality` (the team has repeatedly built dedupe tooling on top of the current shape).
