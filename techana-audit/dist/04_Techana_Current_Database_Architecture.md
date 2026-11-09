# 04 — Techana Current Database Architecture (AS-IS)

*Inspected 2026-11-09 12:30–13:40 UTC. All facts below are **Observed** unless marked Inferred. Sources: `pg_catalog`/`information_schema` via read-only SQL, Supabase project metadata, advisors, `pg_stat_statements` (reset 2026-10-21), `cron.job_run_details`, unified logs (24 h). Raw dumps: `data/catalog/*.json`; per-table detail: `appendix/data_dictionary_<schema>.md`; register: `appendix/table_register.md`.*

## 1. Databases discovered (Map 1 — textual)

| Product | Frontend | API layer | Backend services | Database | Application schemas |
|---|---|---|---|---|---|
| **Techana Sales OS / Sales Hub** (staff app, partner portal `/p/*`, in-store TV `/display`, public catalog `/catalog`) | Cloudflare Worker `techana` → **techana.io** (TanStack Start / Nitro SSR bundle, 219 routes); Lovable preview; `techana-sales-demo.lovable.app` (published copy, used as the auth-redirect origin) | Supabase PostgREST (`/rest/v1`), RPC (`/rest/v1/rpc`), GoTrue (`/auth/v1`), Storage (`/storage/v1`), 61 Edge Functions (`/functions/v1`) | pg_cron (138 jobs) + pg_net, Vault, ERP/Brains/Frappe sync, Anthropic/OpenAI, Meta WhatsApp, SMSA/Aramex, Google APIs, Gmail SMTP | Supabase **production** `jzrkwelrixjieytiqeex` (PostgreSQL 17.6, eu-central-1, 705 MB) | `public` (460 tables), `private` (430), `erp` (25), `erp_audit` (4 + 6 views), `archive` (3), `inv_sbx` (11), `audit` (11 views) |
| same — **staging** | Cloudflare Worker `techana-staging` (bundle pinned to the staging project) | same surface, **no Edge Functions deployed** | **no cron jobs** | Supabase staging `vuzetjspvlnlnotjxtdl` (PostgreSQL 17.11, ap-northeast-2, 70 MB) | schema twin: 460/429 tables, 654 of 664 migrations |
| techana.net.sa (marketing site) | Vercel static site ("ebnii" builder) | none of Techana's own | — | none | — |
| **Locationaty** (film-location marketplace; same owner, separate venture) | Vercel static site `locationaty.vercel.app` (+ staging behind Vercel SSO) | Supabase PostgREST + 3 RPCs + Storage + Auth | GitHub Actions deploy; Python scraper (Google Places) | Supabase `ewbdiuynbsmdegdurogl` (**not inspectable** from here; shared by staging and production sites) | `public`: 5 tables, 2 views (from `supabase/schema.sql`) |

Shared / cross-product dependencies: none between Techana Sales OS and Locationaty (different Supabase accounts, no shared tables). Inside Techana Sales OS, `public.customers`, `public.products`, `public.salespeople`, `public.orders`, `public.partner_accounts` are the hubs referenced by every module (see §5).

## 2. Production instance facts

| Item | Value | Source |
|---|---|---|
| PostgreSQL | 17.6 on x86_64 (Supabase release 17.6.1.166) | `version()` |
| Database size | 705 MB (public 352 MB, private 139 MB, cron 92 MB, erp 38 MB) | `pg_database_size`, `pg_total_relation_size` |
| `max_connections` / in use at inspection | **60** / 25 (PostgREST 11, pg_cron 2, pg_net 1, Storage 1, exporter 1, admin 4) | `pg_settings`, `pg_stat_activity` |
| `shared_buffers` / `effective_cache_size` / `work_mem` | 224 MB / 384 MB / 2,184 kB → Inferred: smallest ("Micro"-class) compute add-on | `pg_settings` |
| Statement timeouts | default 120 s; role `authenticated` 8 s, `anon` 3 s, `authenticator` 8 s (lock 8 s) | `pg_roles.rolconfig` |
| Buffer cache hit ratio | 99.27 % | `pg_stat_database` |
| Temporary files since project creation | 56,466 files, **245 GB** written (sorts/hashes spilling past 2 MB `work_mem`) | `pg_stat_database` |
| Transactions / rollbacks / deadlocks | 2.32 M / 6,259 / 1 | `pg_stat_database` |
| Auth users | 18 (13 signed in during the last 30 days), provider: email only, SMS provider configured: Twilio, sign-ups not disabled at GoTrue level (a DB trigger from migration `lock_signups_to_existing_users` restricts them) | `auth.users`, `/auth/v1/settings` |
| Extensions installed | plpgsql, pg_cron 1.6.4, **pg_net 0.20.4 (installed in `public`)**, pg_stat_statements 1.11, pgcrypto, uuid-ossp, pg_trgm, supabase_vault. Not installed: pg_graphql (the `/graphql/v1` endpoint answers but is non-functional), postgis, vector | `pg_extension`, advisors |
| Realtime | 0 subscriptions; no table in publication `supabase_realtime` → Inferred: Realtime is not used | `realtime.subscription`, `pg_publication_tables` |
| Migrations | 664 applied; version labels are not chronological (labels up to `20270427120000` exist on 2026-11-09); 366 labelled after `20261010` | `supabase_migrations.schema_migrations` |
| Deployments | 435 deploy runs recorded in the last 30 days (`private.deploy_runs`), each running SQL "security gates" (`private.security_regression()` ≈ 31 s mean, `preflight_gate` ≈ 37–54 s mean) **on the production database** | `pg_stat_statements` |
| Offsite backups | 30 runs logged, last 2026-11-09 07:16 UTC, target R2 bucket `techana-backups` | `private.offsite_backups`, Cloudflare |
| PostgREST exposed schemas | `public`, `graphql_public` only (`erp`, `private`, `audit` are not reachable through the API) | PGRST106 probe |

## 3. Schemas: application-owned vs Supabase-managed

| Schema | Owner | Tables | Views | Mat. views | ≈ Rows | Size | Role |
|---|---|---:|---:|---:|---:|---|---|
| `public` | application | 460 | 12 | 0 | 280,032 | 352 MB | API surface (PostgREST + RPC); every table has RLS enabled |
| `private` | application | 430 | 4 | 3 | 144,508 | 139 MB | server-side only (SECURITY DEFINER functions, cron); not exposed |
| `erp` | application | 25 | 0 | 0 | 106,268 | 38 MB | ERP (Frappe/ERPNext + Brains) mirror and sync engine; RLS on, no policies (deny) |
| `erp_audit` | application | 4 | 6 | 0 | small | 72 kB | raw ERP documents (jsonb payloads) + typed views |
| `archive` | application | 3 | 0 | 0 | 0 | 48 kB | demo/archive copies (no primary keys) |
| `inv_sbx` | application | 11 | 0 | 0 | ≈1 | 200 kB | inventory sandbox |
| `audit` | application | 0 | 11 | 0 | — | — | monitoring views (agent health, cron health, data freshness, security summary) |
| `auth`, `storage`, `realtime`, `net`, `cron`, `vault`, `supabase_migrations`, `extensions`, `graphql_public`, `pgbouncer` | Supabase-managed | 27/10/3/2/2/1/1 | | | | `cron` = 92 MB (`job_run_details` 378,781 rows since 2026-10-01, never purged) | platform |

## 4. Application table families (public schema)

Tables are grouped by name prefix; one family ≈ one product module. Full lists: `data/public_table_register.json`.

| Family (prefix) | Tables | ≈ Rows | Size MB |
|---|---:|---:|---:|
| partner_os | 75 | 2236 | 4.9 |
| maintenance | 29 | 26059 | 56.9 |
| ai_center | 21 | 8146 | 14.4 |
| creative | 20 | 15 | 0.8 |
| customers | 16 | 13285 | 15.1 |
| warehouse | 16 | 1010 | 2.2 |
| expenses | 14 | 118 | 0.8 |
| display_videos | 13 | 13850 | 119.2 |
| products | 13 | 1050 | 3.1 |
| notification_center | 12 | 10562 | 9.3 |
| tasks | 12 | 373 | 1.2 |
| social_rewards | 12 | 0 | 0.3 |
| reels | 11 | 464 | 2.6 |
| seasonal | 11 | 464 | 1.4 |
| promote_earn | 10 | 14 | 0.5 |
| hussam | 9 | 3 | 0.5 |
| whatsapp | 9 | 5195 | 4.8 |
| marketing_catalog | 8 | 5688 | 17.0 |
| product_identity | 8 | 5399 | 4.2 |
| logistics | 7 | 21 | 0.5 |
| ai_designer | 7 | 772 | 3.0 |
| headhunter | 7 | 16364 | 19.8 |
| orders | 7 | 88 | 0.6 |
| sales | 7 | 7231 | 19.3 |
| catalog | 6 | 50 | 1.4 |
| field_visits | 6 | 0 | 0.3 |
| customer_growth | 5 | 196 | 0.7 |
| price_monitor | 5 | 0 | 0.1 |
| video_agent | 5 | 233 | 0.7 |
| suppliers | 5 | 361 | 0.6 |
| backorders | 4 | 17 | 0.3 |
| master_data_upload | 4 | 0 | 17.3 |
| marketing_identity | 4 | 20 | 0.2 |
| opportunities | 4 | 7 | 0.3 |
| product_assistant | 4 | 1527 | 0.8 |
| payments | 4 | 85 | 0.4 |
| smart_order_links | 4 | 13 | 0.3 |
| coach | 3 | 0 | 0.2 |
| field_reports | 3 | 0 | 0.2 |
| secretary | 3 | 33 | 0.5 |
| aging | 2 | 301 | 0.2 |
| brains_sync | 2 | 0 | 1.4 |
| delivery | 2 | 0 | 0.1 |
| doc_dispatch | 2 | 0 | 0.1 |
| inventory | 2 | 77738 | 14.9 |
| invoices | 2 | 0 | 0.2 |
| offer_sheets | 2 | 203 | 0.2 |
| push | 2 | 2608 | 1.2 |
| quotations | 2 | 0 | 0.1 |
| request | 2 | 6 | 0.1 |
| collections | 1 | 0 | 0.1 |
| settings | 1 | 0 | 0.0 |
| credit | 1 | 0 | 0.1 |
| followups | 1 | 0 | 0.1 |
| imports | 1 | 0 | 0.1 |
| item_transactions | 1 | 0 | 18.9 |
| notifications | 1 | 85 | 0.1 |
| opportunity | 1 | 51 | 0.1 |
| ops_staff | 1 | 10 | 0.1 |
| owner_decisions | 1 | 20 | 0.1 |
| portal | 1 | 1 | 0.1 |
| receivables | 1 | 1552 | 1.5 |
| salespeople | 1 | 17 | 0.1 |
| security | 1 | 1698 | 1.5 |
| statements | 1 | 435 | 0.2 |
| voice_orders | 1 | 0 | 0.2 |
| work_records | 1 | 282 | 0.5 |

`private` holds a further 430 server-side tables mirroring most of these families (import staging, queues, AI working sets, settings, 21 backup/demo copies); `erp` holds the ERP mirror (`invoices`, `invoice_lines`, `payments`, `cardex_lines`, `items`, `customer_map`, `item_map`, `sync_runs`, `schedule`, `backfill_queue`…).

## 5. Structural statistics (public schema unless stated)

| Metric | Value |
|---|---|
| Columns | 7,046 public (12,597 across application schemas) |
| Primary keys | 459 of 460 public tables (`mnt_count_expected` has none); 16 tables without PK overall, all backup/archive copies except `mnt_count_expected` and `private.receivables_history` |
| Foreign keys | 867 public (1,187 across application schemas; 196 cross-schema); 99 public tables have no outgoing FK, 67 none in either direction |
| Most referenced tables (incoming FKs, all schemas) | `products` 173, `customers` 151, `salespeople` 137, `partner_accounts` 50, `partner_users` 37, `ops_staff` 35, `orders` 29, `partner_branches` 29, `partner_portal_tokens` 25, `mnt_cases` 15 |
| Unique constraints / check constraints | 168 / 1,109 |
| Indexes | 1,180 public (2,044 app schemas); 203 never used (12 MB); 4 duplicate pairs; 625 FK columns without a covering index (advisor), 490 of them in `public` |
| RLS | enabled on 100 % of public tables; 912 policies; **101 public tables have only the restrictive `tech_lock` policy and no permissive policy → readable by server code only**; 260 `erp`/`private`/`erp_audit` tables have RLS with no policy (deny-by-default by design) |
| Triggers | 283 public (orders 20, customers 9, logistics_tasks 7, order_items 7, payments 6) |
| JSONB | 261 jsonb columns in public (480 across app schemas, 308 tables); 108 public non-log tables carry jsonb |
| Event / log / audit / history / run tables | 143 across application schemas (71 public) |
| Backup / demo copies kept inside the production database | 21 tables (`private.bak_*`, `*_backup`, `archive.*_demo`) |
| Text copies of people names next to an id (`*_by_name`, `prepared_by`, `owner_name`…) | 160 columns in 117 public tables |
| Functions | `public` 2,024 (1,988 SECURITY DEFINER; 236 executable by `anon`, 1,817 by `authenticated`; 1,853 PL/pgSQL), `private` 2,111 (1,659 definer, 164 trigger functions), `erp` 30; search_path pinned on definers (migration `pin_security_definer_search_paths`) |
| Views | 36: public 12, private 4 (+3 materialized), audit 11, erp_audit 6 (`data/catalog/views.json`) |

## 6. Largest objects and statistics quality

| Relation | Total size | ≈ rows (stats) | Exact `count(*)` | Note |
|---|---|---:|---:|---|
| `public.dv_candidates` | 109 MB | 10,359 | — | ≈10 kB/row: jsonb + arrays per video candidate |
| `cron.job_run_details` | 92 MB | — | 378,781 | platform table, never purged |
| `public.mnt_cases` | 44 MB | 11,160 | 11,160 | 55 columns incl. copied customer/product text |
| `private.inv_items` | 26 MB | 8,407 | 8,979 | inventory-intelligence item copy |
| `public.item_transactions` | 18 MB | **0 (stale)** | 16,982 | planner statistics not refreshed after reload |
| `public.sales_opportunities` | 17 MB | 5,395 | 5,396 | |
| `erp.cardex_lines` | 16 MB | 37,261 | 37,277 | |
| `public.hh_leads` | 15 MB | 3,543 | 3,543 | 113 columns |
| `public.products` | — | **20 (stale)** | 2,371 | statistics 100× off → planner risk (Inferred) |
| Storage (not in DB) | 8.9 GB in 35 buckets | | | `reels` 7.47 GB public, `marketing` 567 MB public, `designs` 336 MB, `catalogs` 240 MB |

Observed: 11 relations over 1 MB report `n_live_tup = 0` while holding data (`item_transactions`, `md_sales_lines`, `md_staging_rows`, `private.soa_ledger`, `brains_raw`, …). Inferred: bulk loads via TRUNCATE/COPY without a following `ANALYZE`; autovacuum has not caught up on the smallest compute tier.

## 7. Scheduled background work (pg_cron)

* 138 jobs, all active (`appendix/cron_jobs.md`). 24 h window 2026-11-08 → 11-09: **18,551 runs, 16,768 busy seconds = 19.4 % of wall-clock**, 36 failures (all `job startup timeout`), 82 failures in 7 days.
* Minute-level jobs: `erp-sync-tick` (1,440 runs/day, 3.4 s mean, 67 s max, **82 min of DB time per day**), `brand-kit-tick`, `task-board-tick`, `customer-identity-tick`, `sr-checks`, `stock-sheet-email`, `customer-identity-owner-logos`; `sales-live-refresh` every 5 min (5.6 s mean, 112 s max); hourly `hh-customer-recheck` 28.6 s mean; `portal-health` 16.7 s mean.
* Two jobs call Edge Functions directly through `pg_net` (`brains-sync`, `agent-chat` cleanup); many `private.*_tick/_dispatch` functions call Edge Functions indirectly (`send-push`, `transfer-reco`, `customer-identity`, `price-watch`, `hf-designs`, `couriers`, … visible in `function_edge_logs` with user-agent `pg_net`).
* `pg_stat_statements` since 2026-10-21: `erp.tick()` alone = 34.3 % of all database execution time (27,131 calls, 3.05 s mean); the top 20 statements by total time are all cron/deploy-gate functions, not user API calls.

## 8. Storage buckets

35 buckets (`data/storage_buckets.json`): 4 public (`marketing`, `reels`, `brand-kit-vectors`, `hh-media`), 31 private; size limits from 2 MB to 2 GB; MIME allow-lists on 24 buckets. Largest: `reels` 7.47 GB (986 objects, public), `marketing` 567 MB (2,511 objects, public), `designs` 336 MB, `catalogs` 240 MB.

## 9. Staging vs production parity

| Item | Production | Staging |
|---|---|---|
| Region / PG | eu-central-1 / 17.6 | ap-northeast-2 / 17.11 |
| public tables / private tables | 460 / 430 | 460 / 429 |
| public functions / policies / indexes / checks | 2,024 / 912 / 1,180 / 1,109 | 2,022 / 912 / 1,177 / 1,106 |
| migrations | 664 (latest label `20270427120000`) | 654 (latest `20270426150000`) |
| Edge Functions / cron jobs / storage objects | 61 / 138 / ≈6,100 | **0 / 0 / 0** |
| auth users / data | 18 / 705 MB | 14 / 70 MB (a handful of seed rows) |

Inferred: staging is a schema mirror suitable for API-contract and RLS testing, but not for performance testing of Edge Functions, cron interference or data-volume effects.

## 10. Locationaty database (source-based)

`supabase/schema.sql`, `talent_crew.sql`, `hardening.sql`, `demo_accounts.sql`: tables `admins`, `vendors`, `items`, `requests`, `settings` (singleton), `demo_logins`; views `market_items`, `public_vendors`; functions `is_admin`, `my_vendor_id`, `client_price`, `bump_views`, `review_flags`, triggers for guards/limits; bucket `listing-photos` (public read). Business attributes live in `jsonb data` columns (vendors.data, items.data, requests.data, settings.data). Live probes on 2026-11-09 confirmed the views and RPCs respond and RLS hides base tables from anonymous callers. Exposed schemas: `public`, `graphql_public`.

## 11. Security posture snapshot (from Supabase advisors, 2026-11-09)

| Finding | Count | Reading |
|---|---:|---|
| `anon_security_definer_function_executable` | 234 | the partner-portal/TV/public-catalog model: token-scoped `portal_*`/`dv_*`/`mkt_public` functions callable without login (by design; each must validate its token — see Edge Function/RPC notes in 01) |
| `authenticated_security_definer_function_executable` | 1,787 | the RPC-first architecture: almost all business logic runs as definer functions |
| `rls_enabled_no_policy` | 260 | `erp`, `erp_audit`, `private` tables — deny-by-default, intended |
| `extension_in_public` | 1 | `pg_net` in `public` |
| `multiple_permissive_policies` | 26 | performance warning on core tables (`customers` ×3, `orders`, `products`, `salespeople`, `payments`, `receivables`, partner tables…) |
| table grant anomaly (own check) | 1 | `public.expense_cost_centers` grants **ALL privileges to `anon`** (and `authenticated`); RLS keeps rows hidden today (probe returned `[]`), but the grant should not exist |
| no-PK tables / unindexed FKs / unused indexes / duplicate indexes | 16 / 625 / 203 / 4 | see §5 |

## 12. What is observed vs. inferred

Observed: every number in §2–§11 except where tagged. Inferred: compute tier (from `shared_buffers`/`max_connections`), cause of stale statistics, "Realtime unused", staging suitability.

## 13. Limitations

Row counts marked ≈ rely on planner statistics that are demonstrably stale for several tables; exact counts were taken only for the tables listed in §6 and in the duplication checks (`data/duplication_checks.json`). Column-level comments exist for only a minority of columns; purposes in the register are inferred from names where no comment exists and are marked as such.
