# 08 — Techana Database Migration Strategy — plan only, not applied

*Transition from the current schema (report 04) to the proposed design (report 06) using expand → migrate → contract. Every step is reversible until the contract phase; no column, table or row is dropped before it has been exported and kept read-only for at least 30 days. Estimated efforts assume one engineer who knows the codebase; they are planning figures, not commitments.*

## 1. Guiding constraints
* Production runs on the smallest compute tier with `max_connections = 60`, 138 cron jobs and 435 deployments in 30 days. Every migration step must be short, batched and run outside the 06:00–14:00 UTC traffic window (report 02 §3).
* Nearly all business logic lives in 4,135 PL/pgSQL functions and 912 policies; the migration is therefore mostly a **function and view migration**, not an application rewrite. The `private.security_regression()` suites already act as gates and must stay green at every step.
* Finance data (`receivables`, ERP mirrors) is the highest-risk area: it is reconciled against the ERP before and after each step and never cut over without a signed-off comparison.
* Supabase branching (preview databases) or a clone of the staging project loaded with an anonymised production export is the rehearsal environment; the current staging project has no data.

## 2. Phase plan

| Phase | Goal | Steps | Downtime | Rollback |
|---|---|---|---|---|
| 0 — Preparation (1–2 weeks) | safety net | backups verified (PITR + R2 export), rehearsal branch created from a production snapshot, anonymisation script, k6 suite baseline run on the branch (report 02 §9), ownership map of the 19 affected RPC families | none | n/a |
| 1 — Expand (2 weeks) | create new structures | run `sql/01_proposed_schema.sql` (new tables, additive columns), `sql/03_rls_policies.sql`, `sql/04_support_functions.sql`; add missing FKs `NOT VALID`; create FK covering indexes `CONCURRENTLY` (`sql/05`) | none | drop the new objects |
| 2 — Backfill (2–3 weeks, module by module) | populate new tables from old | idempotent backfill functions per entity (§4) run in batches of 500–2,000 rows; dual-write triggers keep new tables in sync while old columns remain the source | none | truncate new tables; disable dual-write triggers |
| 3 — Resolve duplicates (1–2 weeks, business owners involved) | one canonical row per entity | products: 60 rows in 9 SKU + 9 barcode groups → `product_merges`; customers: 7 phone groups + 1 name group reviewed → `customer_merges`; leads: 42 + 145 duplicates flagged by the existing engine confirmed | none | merges are a ledger; re-pointing is reversible by the ledger |
| 4 — Validate (1 week) | constraints and security | `VALIDATE CONSTRAINT` for all new FKs; create unique indexes on identifiers after merges; run security regression suites + new tests for child-table RLS; reconcile finance (§6) | none | drop the unique indexes / keep FKs NOT VALID |
| 5 — Switch readers (2–3 weeks) | functions and views read the new tables | regenerate the derived caches from `sales_lines`; point `customer_brief`, `mnt_*`, `dlv_*`, portal readers at contacts/addresses; introduce `app_boot()`; replace `current_app_role()` internals with `private.current_staff()` | none (function replacements are transactional) | redeploy previous function bodies (kept in `private.release_fn_backup`, which the team already uses) |
| 6 — Switch writers (1–2 weeks) | new tables become the source | intake forms, portal forms, ERP sync, Brains loader write to new tables; dual-write reversed (new → old columns) so old readers still work | none | flip the trigger direction back |
| 7 — Cutover views (1 day per object) | old names served by views | rename `inventory_snapshots` → `inventory_snapshots_legacy`, create view with the old name; same for `receivables`, `salespeople`, `ops_staff`, `customer_profiles` | seconds per object (rename + view in one transaction; PostgREST schema cache reload ≈ 3 s) | rename back |
| 8 — Contract (after 30 days read-only) | remove redundancy | drop copied columns and legacy tables, export `private.bak_*` and `archive.*` to R2 and drop them, drop duplicate indexes, drop `notifications` | none | restore from the exported archive |

## 3. Pre-migration validation checklist
1. `select * from audit.security_summary` and both advisor runs recorded as the baseline.
2. Row counts and checksums for all tables in scope (`count(*)`, `md5(string_agg(...))` on business keys) stored in `private.migration_baseline`.
3. Finance reconciliation report: `receivables` totals per customer vs ERP (`erp.invoices` − `erp.payments`) vs `private.soa_ledger`; differences explained before any balance migration.
4. Stale planner statistics fixed first: `ANALYZE` on the 11 tables with `n_live_tup = 0` (report 04 §6) so backfill plans are sane.
5. `cron.job_run_details` purged to 7 days and a retention job scheduled (removes 92 MB and shortens every `cron_health` query) — operational prerequisite, not a schema change.

## 4. Backfill and transformation outline

| Entity | Backfill (idempotent) | Duplicate / conflict rule | Validation |
|---|---|---|---|
| brands, product_categories, cities | insert distinct normalised values from `products`, `cat_brands`, `pi_brands`, `hh_cities`, `delivery_city_aliases`; manual review queue for near-duplicates (`ddpai` vs `DDPAI`) | human decision recorded in the reference row | every product resolves to one brand; every customer city resolves or is queued |
| product_identifiers / aliases | insert sku, barcode, erp codes, supplier/partner aliases | duplicates land in `product_merges` candidates, not in the unique index yet | `count(distinct value_norm) = count(*)` per kind after merges |
| staff / staff_roles | one row per `salespeople` + `ops_staff`; legacy ids kept | if the same auth user exists in both (0 today) → one staff row with two role rows | `private.current_staff()` returns the same role as `current_app_role()` for all 18 users |
| customer_contacts / addresses / documents | unpivot per customer; E.164 normalisation; unparsable values kept with `source='legacy'` | identical phone across roles → one row per role (not merged) | per customer: number of non-null legacy phone/address fields = number of child rows |
| customer_aliases / merges | from `private.mnt_customer_aliases`, `customers.merged_into` | alias collisions across customers → review queue | `mnt_cases` with `customer_id is null` and a resolvable label drop from 635 towards 0 |
| sales_documents / sales_lines | from `item_transactions`, `sales_live_lines`, `md_sales_lines` grouped by document | same `doc_no` in two sources → `erp_api` wins for dates after the Brains cutoff (existing rule in `customer_group_summary`) | per customer/month: Σ value equals the current `sales_monthly_summary` within rounding |
| invoices / invoice_balances | headers from `erp.invoices` ∪ `receivables`; balances from `receivables` (source `brains_statement`), ERP (`erp_api`), overlay runs | missing header for a receivable → review table | Σ outstanding per customer equals today's `receivables_aging()` output |
| order_approvals / shipments | from `orders` columns; `*_by` names → staff via name match, unmatched → `actor_label` | — | per order: shipment count ≥ 1 when `tracking_no` was set |

## 5. Duplicate record resolution procedure
1. Produce candidate groups (SQL provided by `private.product_groups`, phone groups from report 05 §4) into a review table with proposed canonical row (most transactions, most complete record).
2. Business owner confirms in the app (a small review screen, or a spreadsheet exported from the review table).
3. Apply: insert ledger row (`product_merges` / `customer_merges`), re-point child foreign keys in one transaction per group, keep the duplicate row with `active = false` and an alias row so old references still resolve.
4. Never physically delete the duplicate before the contract phase.

## 6. Finance safety
Before phase 2 and after phase 7: three-way reconciliation per customer (application `receivables_aging()`, ERP balance via `customers.erp_balance`/`brains_balance_check`, new `receivables_v`). Any non-zero difference blocks the cutover of `receivables`; the overlay job keeps running until the new incremental balance writer has matched it for 14 consecutive days.

## 7. API compatibility and application testing
* RPC/table changes per family are listed in report 09 §B. Each affected function gets a test in the security regression style (`expected` vs `actual` for a sample role) plus the k6 journey tests (`scripts/k6/09_*`, `10_*`) on the rehearsal branch with the production-like data.
* Frontend: 88 tables read directly and 997 RPCs called; direct reads of `customer_profiles`, `inventory_snapshots`, `receivables`, `salespeople`, `ops_staff`, `mkt_items` identity columns need the compatibility views (names preserved) — no frontend change is required for phase 7; the contract phase requires the frontend release that stops using the legacy columns.
* Edge Functions: `brains-sync`, `frappe-invoice`, `erp-audit`, `mnt-import` (stub), `data-import` (stub), `stock-catalog`, `transfer-reco`, `couriers`, `smsa` write or read sales/stock/invoice tables through RPCs; their RPC bodies change, their HTTP contracts do not.

## 8. Performance regression testing
Run the k6 scenarios B, C, D (and E if approved) before phase 1 and after phases 5 and 7 on the rehearsal branch; compare p95 per endpoint; fail the step if any boot RPC regresses by more than 20 % or any list screen by more than 30 %. Record results next to `data/loadtest_results/`.

## 9. Controlled cutover and post-migration validation
* One module per week in phases 5–7, in this order: references → staff/RLS helpers → customer children → product identifiers → inventory view → orders split → sales fact → invoice balances (last, after 14 clean reconciliation days).
* After each cutover: advisor runs, security regression suites, telemetry check (error rate and p95 per endpoint for 24 h, report 02 method), reconciliation checks from §4.

## 10. Rollback and recovery
* Phases 1–6: drop or disable the new objects/triggers; old structures are untouched.
* Phase 7: every rename+view is one transaction; rollback is the reverse rename.
* Phase 8: restore from the R2 export or PITR; the export of each dropped object is verified (row count + checksum) before the drop.
* Function bodies: the existing `private.release_fn_backup` practice is reused so any replaced function can be reinstated by name.

## 11. Per-change register

| Change | Affected tables | Affected APIs (counts from the inventory) | Products | Data-loss risk | Complexity | Downtime | Validation | Rollback |
|---|---|---|---|---|---|---|---|---|
| Reference tables (brands, categories, cities, roles) | products, mkt_items, cat_brands, pi_brands, hh_cities, delivery_city_aliases, customers.city | ≈ 90 functions reading brand/category/city text; `cat_*`, `pi_*`, `dlv_*`, `hh_*` RPC families | staff app, portal catalog | none (additive) | low | none | every row resolves | drop columns |
| staff + staff_roles + `current_staff()` | salespeople, ops_staff, 912 policies via helpers | all authenticated requests (RLS helpers), 384 + 155 functions referencing the two tables | all | none | medium (touches security) | none | security regression suites; role parity for 18 users | restore helper bodies |
| customer_contacts / addresses / documents / aliases / merges | customers, customer_profiles, mnt_cases, dlv/*, wa_customer_contacts | 585 functions referencing customers; `customer_brief`, `portal_info_*`, `portal_cov_form_*`, `dlv_*`, WhatsApp senders | staff app, portal, WhatsApp AI, couriers | low (dual-write) | medium | none | child-row counts; drift 0 | disable dual-write |
| product_identifiers / aliases / merges | products + 29 copy tables, erp.item_map | 586 functions referencing products; matching functions (`product_identity_map`, `mkt_links_match`, `barcode_*`, `pricelist_match`) | staff app, portal, maintenance, marketing | low | medium–high (dedupe decisions) | none | uniqueness holds | keep text columns |
| sales_documents / sales_lines | item_transactions, sales_live_lines, md_sales_lines, sales | 122 functions referencing item_transactions; KPI views; `sales_live_tick`, `refresh_*` | management dashboards, rep home | low (old tables kept) | high (volume + reconciliation) | none | monthly totals equal | point caches back |
| invoices / invoice_balances | receivables, invoices, erp.invoices/payments, soa_ledger | 52 functions referencing receivables; collections, statements, portal credit, `erp_overlay_refresh` | finance, collections, portal | **medium** (finance) | high | none | 3-way reconciliation 14 days | keep overlay job |
| inventory view | inventory_snapshots | `inventory_latest`, stock RPCs (`sn_*`, `wl_*`, `cls_*`) | staff app, portal stock | none | low | seconds | 0 mismatches | rename back |
| orders split (approvals, shipments) | orders, order_fulfillment, aramex/smsa linkage | 174 functions referencing orders; `order_decide`, `wh_*`, `dlv_*`, courier functions | sales, warehouse, logistics | low | medium | none | per-order parity | views |
| retire legacy (`notifications`, `sales`, `task_activity_legacy`, backup tables, stubs) | 25 tables, 3 Edge Function stubs | none found | — | none (exported) | low | none | export checksum | restore export |
