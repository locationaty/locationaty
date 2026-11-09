# Techana — API Load Testing & Database Normalization Audit (2026-11-09)

**Role:** Principal architecture / API performance / PostgreSQL / DevOps audit. **Mode:** read-only. Nothing was changed in any application, database or infrastructure; no synthetic load was applied to production.

## What was inspected

| System | Access | Identifier | Inspected |
|---|---|---|---|
| Supabase — **Techana Sales OS (production)** | Management API (read-only SQL, catalog, logs, advisors, Edge Function sources) | project `jzrkwelrixjieytiqeex`, eu-central-1, PostgreSQL 17.6 | 2026-11-09 12:30–13:30 UTC |
| Supabase — **Techana Sales OS Staging** | same | project `vuzetjspvlnlnotjxtdl`, ap-northeast-2, PostgreSQL 17.11 | 2026-11-09 |
| Cloudflare Workers | Workers Bindings API (list + bundled code) | `techana` (serves **https://techana.io**), `techana-staging`; R2 bucket `techana-backups`; no D1/KV/Hyperdrive | 2026-11-09 |
| Lovable | Project API (files, settings, analytics) | project *Techana Sales Hub* `2421171f-…` (source + preview; published copy `techana-sales-demo.lovable.app`) | 2026-11-09 |
| Public web | HTTP probes | `techana.net.sa` (Vercel, static marketing site built with the "ebnii" builder) | 2026-11-09 |
| GitHub | **not reachable from this machine** (no `gh`, no token for the Techana organisation) | source was read through Lovable and the deployed Worker bundle instead | — |
| **Locationaty** (same owner, separate venture) | local repository `~/Desktop/locationaty` + public API probes | Supabase project `ewbdiuynbsmdegdurogl` (different Supabase account: **not accessible** via the connector; schema taken from `supabase/schema.sql`) | 2026-11-09 |
| Aziza Calligraphy Art (Lovable) | **excluded on the owner's instruction** | — | — |

Tooling available on the audit machine: Python 3.9 only (no node, k6, Artillery, Locust, psql, Supabase CLI). The test harness is therefore a dependency-free Python script; a full k6 suite is delivered for later execution.

## Deliverables

| File | Content |
|---|---|
| `01_Techana_API_Inventory.md` | Every discovered API: PostgREST tables/views, 2,022 RPC functions, 61 Edge Functions, Auth, Storage, Realtime, GraphQL, Worker routes, cron jobs, webhooks, third-party services; Locationaty APIs |
| `02_Techana_API_Load_Test_Report.md` | What was executed (staging tests, production single-request probes), production telemetry (24 h), performance matrix, bottlenecks, untested APIs and reasons |
| `03_Techana_API_Optimization_Report.md` | Ranked recommendations with measured vs estimated benefit |
| `04_Techana_Current_Database_Architecture.md` | Databases, schemas, tables, keys, policies, functions, jobs, storage, operational facts |
| `05_Techana_Database_Normalization_Audit.md` | 1NF–BCNF assessment, confirmed vs suspected duplication, justified denormalization |
| `06_Techana_Proposed_Normalized_Database.md` + `sql/` | Target design, table register, current→proposed mapping, DDL (proposal only) |
| `07_Techana_Database_Visual_Maps.md` + `diagrams/` | Global map, current ER diagrams (105 generated), dependency map, duplication map, AS-IS/TO-BE, before/after, data movement, full optimized architecture, legend |
| `08_Techana_Database_Migration_Strategy.md` | Safe transition plan, validation, rollback |
| `09_Techana_API_Database_Impact_Analysis.md` | Performance impact of normalization + API/product dependency impact |
| `10_Techana_Executive_Technology_Report.md` | Answers to the twelve executive questions, priorities, risks |
| `appendix/` | `table_register.md/.csv`, `data_dictionary_<schema>.md` (every table and column), `rpc_catalog.csv`, `postgrest_tables.csv`, `edge_functions.md`, `cron_jobs.md`, `third_party_integrations.md` |
| `data/` | Raw evidence: catalog dumps, advisors, telemetry, query statistics, Edge Function reviews (`data/edge_functions/*.md|json`), frontend source map (`data/lovable_frontend.md`, `data/frontend_api_map.json`, `data/frontend_api_summary.md`, `data/lovable_sales_hub_files.txt`), load-test results (`data/loadtest_results/*.json`) |
| `scripts/` | `loadtest.py` (executed harness), `k6/` suite, catalog analysis and diagram generators, `README.md` procedure |
| `html/index.html` | Navigable visual report: diagrams, searchable table inventory, API performance charts |

## Conventions

* **Observed** = read from the live system or source on 2026-11-09 (query or file named). **Inferred** = derived from observed facts with stated reasoning. **Proposed — Not Implemented** = design recommendations; nothing has been applied.
* Row counts marked ≈ come from `pg_stat_user_tables.n_live_tup` and can be stale (see report 04 §13); exact counts were taken with `count(*)` only where stated.
* No customer, staff or financial record values were read or copied into these reports; duplication checks used aggregate counts only.
* Secrets: only the names of environment variables/Vault entries appear; no key values were recorded anywhere in this package. Publishable/anon keys used by the harness live in `targets.env` outside the repository.

## Limitations (summary)

1. Load tests ran on **staging only**: first anonymously (1–10 virtual users), then, after the owner approved it, an authenticated staff journey with one synthetic manager account under scenarios C (normal), D (ramp to 25 users) and E (peak, 3 page loads/s). Edge Functions (staging has none deployed), cron workloads, stress/spike/endurance and the partner-portal journey were **not load tested**. Production figures come from Supabase telemetry, not synthetic load.
2. Staging lives in Seoul (ap-northeast-2) while production and users are in Frankfurt/Riyadh: every staging latency carries ≈180 ms of network round trip.
3. The Locationaty database could not be inspected (different Supabase account); its inventory is source-based plus public endpoint probes.
4. The earlier "Techana-Technology-Audit-Report.pdf" on the Desktop could not be read (no PDF text tooling on this machine); nothing in this package relies on it.
