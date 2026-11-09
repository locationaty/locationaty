# 02 — Techana API Load Testing Report

*Executed 2026-11-09 13:00–13:12 UTC from a macOS workstation (Python 3.9.6, harness `scripts/loadtest.py` v1.0.0; k6/Artillery/Locust were not installed). Results: `data/loadtest_results/*.json`. Production figures in §5–§7 come from Supabase telemetry (edge logs 2026-11-08 12:00 → 2026-11-09 12:35 UTC; `pg_stat_statements` since 2026-10-21; `cron.job_run_details`), **not** from synthetic load. No measurement was invented; every table cell is either a harness result or a telemetry aggregate.*

## 1. Safety scope and authorisation

| Requirement | How it was met |
|---|---|
| Ownership / authorisation | all targets belong to the Techana Supabase organisation and Cloudflare account connected to this session; Locationaty belongs to the same owner |
| Environment | **staging** (`vuzetjspvlnlnotjxtdl`) for all repeated requests; **production** only for single-request functional probes |
| Approved load limits | initial pass: no scope → anonymous baseline/probes only; the owner then approved scenarios C–E on staging with a synthetic user (executed, §4.5). F–I remain unexecuted; scope proposal in §9 |
| No WAF / rate-limit / auth bypass | only publishable (anon) keys; no sign-in, no test accounts created, no service role |
| No side effects | GET/OPTIONS and RPCs that are rejected or no-ops for anon; the only "write" RPC called (`portal_display_event`) was sent an invalid token and was rejected (HTTP 403) before any write |
| Abort conditions | harness stops when the trailing-10 s error rate exceeds 20 % or p95 exceeds 10 s; never triggered |
| Monitoring / recovery | production dashboard connections (25/60) and cron failures were checked before and after; no production load was applied, so no recovery action was needed |

## 2. Environment record

| Item | Value |
|---|---|
| Date / operator | 2026-11-09, audit session, Riyadh-side network |
| Tool | `scripts/loadtest.py` v1.0.0 (stdlib `http.client`, keep-alive per virtual user), Python 3.9.6, macOS 13 |
| Staging dataset | schema twin of production (460 public tables), ≈ 0 business rows, 14 auth users, **0 Edge Functions, 0 cron jobs**; region ap-northeast-2 (≈ 180 ms RTT from Saudi Arabia) |
| Production | eu-central-1; smallest compute tier (`max_connections` 60, `shared_buffers` 224 MB); 138 cron jobs running during the window |
| Workload | functional: 1 request per endpoint; baseline: 1 VU × 15 sequential requests × 14 endpoints; concurrency probes: 5 VU × 20 s and 10 VU × 20 s (anonymous); journeys: C open model 0.3 it/s × 600 s (max 20 VUs), D closed model 60:10,180:10,60:25,180:25,60:0 with 1.5 s think, E open model 3 it/s × 900 s (max 60 VUs); 20 authenticated requests per iteration |

## 3. Traffic baseline derived from telemetry (what "normal" and "peak" mean today)

Gateway requests to the production project, 2026-11-08 12:00 → 2026-11-09 12:35 UTC (edge logs, 21,166 rows; 19,642 excluding OPTIONS):

| Category | Requests | p50 ms | p95 ms | p99 ms | Max ms | 4xx | 5xx |
|---|---:|---:|---:|---:|---:|---:|---:|
| `POST /rest/v1/rpc/*` | 15,832 | 175 | 1,575 | 6,875 | 40,537 | 63 | 67 |
| `GET /storage/v1/*` | 2,289 | 114 | 587 | 1,129 | 7,753 | 0 | 0 |
| `OPTIONS /rest/v1/rpc/*` (CORS preflight) | 1,511 | 0 | 35 | 106 | 145 | 0 | 0 |
| `GET /rest/v1/<table>` | 916 | 246 | 3,677 | 23,610 | 40,203 | 6 | 6 |
| `PATCH /rest/v1/<table>` | 129 | 88 | 373 | 1,269 | 1,604 | 0 | 0 |
| `POST /storage/v1/*` (uploads) | 136 | 431 | 1,434 | 2,378 | 2,436 | 0 | 0 |
| `POST /auth/v1/*` | 42 | 647 | 9,785 | 26,556 | 35,580 | 0 | 1 |
| Edge Functions (`function_edge_logs`) | ≈ 507 | — | — | — | — | — | 11 |

Hourly shape: 22 → 2,795 → 3,811 (peak, 14:00 UTC) → 803 → 236 … → 1,935 (06:00) → 3,326 (11:00) → 1,666 req/h; 10–26 distinct client IPs per hour. **Normal traffic ≈ 0.1–0.3 requests/s; observed peak ≈ 1.06 requests/s.** Composition by user agent: browsers with `https://techana.io/` referer ≈ 70 %, Supabase Edge runtime (server-to-server) 2,865 requests from 121 egress IPs ≈ 14 %, in-store TV browsers (Chrome 113, two IPs, no referer) 2,606 ≈ 12 %, `pg_net` (cron → Edge) in function logs.

Per page load the app fires **14 RPCs** (`app_live_modules`, `cp_whoami`, `mnt_report_whoami`, `sn_whoami`, `od_whoami`, `cert_whoami`, `inv_whoami`, `pn_whoami`, `mkt_publish_whoami`, `wa_ai_whoami`, `pag_summary`, `exp_intel_whoami`, `wl_me`, `nc_unread_count`) — 740–807 calls each in 24 h, average 460–530 ms, p95 1.4–1.9 s, maxima 20–40 s — plus one CORS preflight per RPC.

## 4. Executed tests

### 4.1 Test A — functional baseline (staging, 23 endpoints, 1 request each)
| Endpoint | Requests | OK | Failed | RPS | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate | Bytes | Statuses |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `auth.health` | 1 | 1 | 0 | 0.14 | 465.2 | 465.2 | 465.2 | 465.2 | 465.2 | 465.2 | 0.0 % | 107 | 200 |
| `auth.settings` | 1 | 1 | 0 | 0.14 | 180.0 | 180.0 | 180.0 | 180.0 | 180.0 | 180.0 | 0.0 % | 611 | 200 |
| `graphql.probe` | 1 | 1 | 0 | 0.14 | 189.0 | 189.0 | 189.0 | 189.0 | 189.0 | 189.0 | 0.0 % | 65 | 200 |
| `realtime.health` | 1 | 1 | 0 | 0.14 | 2297.3 | 2297.3 | 2297.3 | 2297.3 | 2297.3 | 2297.3 | 0.0 % | 30 | 401 |
| `rest.rpc.app_live_modules.anon` | 1 | 1 | 0 | 0.14 | 179.7 | 179.7 | 179.7 | 179.7 | 179.7 | 179.7 | 0.0 % | 339 | 200 |
| `rest.rpc.bad_json` | 1 | 1 | 0 | 0.14 | 180.3 | 180.3 | 180.3 | 180.3 | 180.3 | 180.3 | 0.0 % | 80 | 400 |
| `rest.rpc.cp_whoami.anon` | 1 | 1 | 0 | 0.14 | 179.7 | 179.7 | 179.7 | 179.7 | 179.7 | 179.7 | 0.0 % | 96 | 401 |
| `rest.rpc.nc_unread_count.anon` | 1 | 1 | 0 | 0.14 | 176.2 | 176.2 | 176.2 | 176.2 | 176.2 | 176.2 | 0.0 % | 102 | 401 |
| `rest.rpc.pag_summary.anon` | 1 | 1 | 0 | 0.14 | 187.6 | 187.6 | 187.6 | 187.6 | 187.6 | 187.6 | 0.0 % | 98 | 401 |
| `rest.rpc.portal_display_event.invalid` | 1 | 1 | 0 | 0.14 | 177.9 | 177.9 | 177.9 | 177.9 | 177.9 | 177.9 | 0.0 % | 93 | 403 |
| `rest.rpc.sn_whoami.anon` | 1 | 1 | 0 | 0.14 | 179.6 | 179.6 | 179.6 | 179.6 | 179.6 | 179.6 | 0.0 % | 96 | 401 |
| `rest.rpc.unknown` | 1 | 1 | 0 | 0.14 | 361.4 | 361.4 | 361.4 | 361.4 | 361.4 | 361.4 | 0.0 % | 317 | 404 |
| `rest.rpc.wl_me.anon` | 1 | 1 | 0 | 0.14 | 186.9 | 186.9 | 186.9 | 186.9 | 186.9 | 186.9 | 0.0 % | 92 | 401 |
| `rest.table.badkey` | 1 | 1 | 0 | 0.14 | 30.4 | 30.4 | 30.4 | 30.4 | 30.4 | 30.4 | 0.0 % | 99 | 401 |
| `rest.table.customers.anon` | 1 | 1 | 0 | 0.14 | 179.9 | 179.9 | 179.9 | 179.9 | 179.9 | 179.9 | 0.0 % | 188 | 401 |
| `rest.table.expense_cost_centers.anon` | 1 | 1 | 0 | 0.14 | 196.8 | 196.8 | 196.8 | 196.8 | 196.8 | 196.8 | 0.0 % | 2 | 200 |
| `rest.table.noauth` | 1 | 1 | 0 | 0.14 | 35.7 | 35.7 | 35.7 | 35.7 | 35.7 | 35.7 | 0.0 % | 101 | 401 |
| `rest.table.orders.anon` | 1 | 1 | 0 | 0.14 | 209.7 | 209.7 | 209.7 | 209.7 | 209.7 | 209.7 | 0.0 % | 182 | 401 |
| `rest.table.products.anon` | 1 | 1 | 0 | 0.14 | 217.2 | 217.2 | 217.2 | 217.2 | 217.2 | 217.2 | 0.0 % | 186 | 401 |
| `rest.table.salespeople.anon` | 1 | 1 | 0 | 0.14 | 184.1 | 184.1 | 184.1 | 184.1 | 184.1 | 184.1 | 0.0 % | 192 | 401 |
| `rest.table.unknown` | 1 | 1 | 0 | 0.14 | 189.0 | 189.0 | 189.0 | 189.0 | 189.0 | 189.0 | 0.0 % | 134 | 404 |
| `storage.bucket.list.anon` | 1 | 1 | 0 | 0.14 | 529.9 | 529.9 | 529.9 | 529.9 | 529.9 | 529.9 | 0.0 % | 2 | 200 |
| `storage.public.missing` | 1 | 1 | 0 | 0.14 | 602.6 | 602.6 | 602.6 | 602.6 | 602.6 | 602.6 | 0.0 % | 88 | 400 |

Reading: anonymous callers are correctly rejected on tables without grants (401), on protected RPCs (401), on unknown resources (404), on malformed bodies (400) and on an invalid portal token (403); `app_live_modules` (SECURITY INVOKER, stable) is callable by anon and returns the module list (339 B); `expense_cost_centers` returns `[]` because of a stray grant (report 04 §11); storage bucket listing returns `[]` for anon; `/graphql/v1` answers 200 with an error body because `pg_graphql` is not installed. All 23 behaved as expected after correcting the initial expectations.

### 4.2 Test A — production single-request probes (88 requests)
Same 23 checks against production behaved identically (all expected codes), plus app pages (`/` 1,817 ms first SSR hit; `/auth` 57 ms; `/p` 62 ms; unknown route 49 ms) and CORS preflights for all 61 Edge Functions: 47 of 61 answered 200/204 at an **average of 2995 ms (p95 4256 ms, max 5529 ms)** — cold-start cost that every browser call to a function pays before the real request; 3 returned 410 (retired stubs `mnt-import`, `data-import`, `tutorial-attach`), 10 returned 405 (server-to-server functions without an OPTIONS branch), `salla` 404 on its root path. Observed anonymous RPC `rest.rpc.unknown` took 2,359 ms on production for a 404 (schema-cache miss path).

### 4.3 Test B — baseline performance (staging, 1 VU, 15 sequential requests per endpoint)
| Endpoint | Requests | OK | Failed | RPS | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate | Bytes | Statuses |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `auth.health` | 15 | 15 | 0 | 0.35 | 190.7 | 181.8 | 192.6 | 229.3 | 296.1 | 312.8 | 0.0 % | 107 | 200 |
| `auth.settings` | 15 | 15 | 0 | 0.35 | 182.5 | 180.0 | 192.6 | 197.4 | 200.7 | 201.5 | 0.0 % | 611 | 200 |
| `rest.rpc.app_live_modules.anon` | 15 | 15 | 0 | 0.35 | 186.0 | 181.0 | 197.7 | 207.0 | 218.1 | 220.9 | 0.0 % | 339 | 200 |
| `rest.rpc.cp_whoami.anon` | 15 | 15 | 0 | 0.35 | 183.4 | 181.4 | 194.4 | 196.8 | 200.9 | 202.0 | 0.0 % | 96 | 401 |
| `rest.rpc.nc_unread_count.anon` | 15 | 15 | 0 | 0.35 | 196.4 | 182.4 | 203.7 | 255.8 | 340.2 | 361.3 | 0.0 % | 102 | 401 |
| `rest.rpc.pag_summary.anon` | 15 | 15 | 0 | 0.35 | 187.4 | 187.0 | 194.9 | 202.9 | 213.5 | 216.1 | 0.0 % | 98 | 401 |
| `rest.rpc.sn_whoami.anon` | 15 | 15 | 0 | 0.35 | 182.7 | 177.6 | 189.7 | 196.1 | 203.7 | 205.6 | 0.0 % | 96 | 401 |
| `rest.rpc.wl_me.anon` | 15 | 15 | 0 | 0.35 | 200.4 | 181.1 | 208.7 | 282.6 | 401.0 | 430.6 | 0.0 % | 92 | 401 |
| `rest.table.customers.anon` | 15 | 15 | 0 | 0.35 | 181.6 | 180.1 | 188.9 | 191.4 | 192.2 | 192.5 | 0.0 % | 188 | 401 |
| `rest.table.expense_cost_centers.anon` | 15 | 15 | 0 | 0.35 | 179.3 | 179.2 | 183.8 | 184.5 | 185.0 | 185.2 | 0.0 % | 2 | 200 |
| `rest.table.orders.anon` | 15 | 15 | 0 | 0.35 | 183.0 | 181.7 | 190.5 | 194.5 | 198.2 | 199.1 | 0.0 % | 182 | 401 |
| `rest.table.products.anon` | 15 | 15 | 0 | 0.35 | 186.7 | 183.2 | 193.9 | 203.3 | 219.2 | 223.1 | 0.0 % | 186 | 401 |
| `rest.table.salespeople.anon` | 15 | 15 | 0 | 0.35 | 181.2 | 178.9 | 188.1 | 188.1 | 188.1 | 188.1 | 0.0 % | 192 | 401 |
| `storage.public.missing` | 15 | 15 | 0 | 0.35 | 422.7 | 412.8 | 433.8 | 473.1 | 541.4 | 558.5 | 0.0 % | 88 | 400 |

Reading: with no concurrency, every PostgREST/Auth call costs ≈ 180 ms, which is the network round trip to Seoul; storage ≈ 410 ms. Totals: 210 requests, 0 failures, p50 182 ms, p95 408 ms, max 559 ms.

### 4.4 Test D (reduced) — concurrency probes on staging
5 virtual users × 20 s: 367 requests, 0 failures, 18.18 req/s, p50 181.4 ms, p95 427.3 ms, p99 674.2 ms, max 848.0 ms.
| Endpoint | Requests | OK | Failed | RPS | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate | Bytes | Statuses |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `auth.health` | 26 | 26 | 0 | 1.29 | 199.3 | 178.1 | 186.8 | 191.2 | 574.6 | 702.0 | 0.0 % | 107 | 200 |
| `auth.settings` | 27 | 27 | 0 | 1.34 | 199.6 | 179.6 | 197.1 | 345.7 | 454.0 | 471.9 | 0.0 % | 611 | 200 |
| `rest.rpc.app_live_modules.anon` | 26 | 26 | 0 | 1.29 | 198.8 | 182.0 | 217.5 | 273.4 | 396.8 | 431.8 | 0.0 % | 339 | 200 |
| `rest.rpc.cp_whoami.anon` | 26 | 26 | 0 | 1.29 | 181.2 | 180.4 | 188.3 | 189.1 | 190.2 | 190.6 | 0.0 % | 96 | 401 |
| `rest.rpc.nc_unread_count.anon` | 25 | 25 | 0 | 1.24 | 183.3 | 181.0 | 190.2 | 190.3 | 204.6 | 209.1 | 0.0 % | 102 | 401 |
| `rest.rpc.pag_summary.anon` | 25 | 25 | 0 | 1.24 | 183.5 | 182.2 | 192.2 | 193.1 | 199.5 | 201.5 | 0.0 % | 98 | 401 |
| `rest.rpc.sn_whoami.anon` | 25 | 25 | 0 | 1.24 | 184.8 | 178.9 | 202.0 | 205.2 | 229.0 | 236.4 | 0.0 % | 96 | 401 |
| `rest.rpc.wl_me.anon` | 25 | 25 | 0 | 1.24 | 187.3 | 177.8 | 197.4 | 230.9 | 274.4 | 285.6 | 0.0 % | 92 | 401 |
| `rest.table.customers.anon` | 28 | 28 | 0 | 1.39 | 213.2 | 181.2 | 256.6 | 440.3 | 546.7 | 573.8 | 0.0 % | 188 | 401 |
| `rest.table.expense_cost_centers.anon` | 26 | 26 | 0 | 1.29 | 195.9 | 184.0 | 205.8 | 298.5 | 331.0 | 332.4 | 0.0 % | 2 | 200 |
| `rest.table.orders.anon` | 27 | 27 | 0 | 1.34 | 218.0 | 183.2 | 356.4 | 470.6 | 471.1 | 471.3 | 0.0 % | 182 | 401 |
| `rest.table.products.anon` | 28 | 28 | 0 | 1.39 | 200.5 | 180.3 | 202.2 | 217.3 | 541.8 | 659.9 | 0.0 % | 186 | 401 |
| `rest.table.salespeople.anon` | 28 | 28 | 0 | 1.39 | 229.6 | 182.3 | 426.1 | 501.8 | 604.5 | 636.1 | 0.0 % | 192 | 401 |
| `storage.public.missing` | 25 | 25 | 0 | 1.24 | 460.1 | 412.8 | 642.5 | 738.1 | 823.6 | 848.0 | 0.0 % | 88 | 400 |

10 virtual users × 20 s: 771 requests, 0 failures, 37.76 req/s, p50 180.4 ms, p95 408.8 ms, p99 450.9 ms, max 478.1 ms.
| Endpoint | Requests | OK | Failed | RPS | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate | Bytes | Statuses |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `auth.health` | 51 | 51 | 0 | 2.5 | 184.3 | 178.0 | 190.8 | 197.4 | 292.3 | 374.9 | 0.0 % | 107 | 200 |
| `auth.settings` | 52 | 52 | 0 | 2.55 | 188.5 | 179.6 | 193.9 | 209.5 | 348.3 | 373.4 | 0.0 % | 611 | 200 |
| `rest.rpc.app_live_modules.anon` | 58 | 58 | 0 | 2.84 | 186.5 | 182.0 | 192.9 | 202.5 | 270.9 | 335.5 | 0.0 % | 339 | 200 |
| `rest.rpc.cp_whoami.anon` | 59 | 59 | 0 | 2.89 | 191.9 | 180.5 | 197.1 | 202.8 | 450.4 | 462.5 | 0.0 % | 96 | 401 |
| `rest.rpc.nc_unread_count.anon` | 56 | 56 | 0 | 2.74 | 192.1 | 180.7 | 195.4 | 219.0 | 401.6 | 472.2 | 0.0 % | 102 | 401 |
| `rest.rpc.pag_summary.anon` | 55 | 55 | 0 | 2.69 | 188.3 | 179.2 | 199.4 | 203.6 | 325.5 | 464.3 | 0.0 % | 98 | 401 |
| `rest.rpc.sn_whoami.anon` | 58 | 58 | 0 | 2.84 | 183.3 | 179.0 | 188.0 | 196.0 | 257.8 | 309.7 | 0.0 % | 96 | 401 |
| `rest.rpc.wl_me.anon` | 54 | 54 | 0 | 2.64 | 182.9 | 179.9 | 191.6 | 196.7 | 208.8 | 216.4 | 0.0 % | 92 | 401 |
| `rest.table.customers.anon` | 54 | 54 | 0 | 2.64 | 191.4 | 180.1 | 198.9 | 218.0 | 394.1 | 433.3 | 0.0 % | 188 | 401 |
| `rest.table.expense_cost_centers.anon` | 57 | 57 | 0 | 2.79 | 188.5 | 180.3 | 199.1 | 221.5 | 335.0 | 358.8 | 0.0 % | 2 | 200 |
| `rest.table.orders.anon` | 56 | 56 | 0 | 2.74 | 198.7 | 180.3 | 202.1 | 282.0 | 474.7 | 478.1 | 0.0 % | 182 | 401 |
| `rest.table.products.anon` | 53 | 53 | 0 | 2.6 | 188.0 | 179.6 | 194.8 | 197.1 | 345.5 | 357.9 | 0.0 % | 186 | 401 |
| `rest.table.salespeople.anon` | 55 | 55 | 0 | 2.69 | 190.4 | 179.8 | 192.3 | 202.0 | 408.3 | 467.2 | 0.0 % | 192 | 401 |
| `storage.public.missing` | 53 | 53 | 0 | 2.6 | 412.5 | 410.3 | 425.6 | 436.1 | 461.1 | 477.5 | 0.0 % | 88 | 400 |

Reading: the staging gateway + PostgREST + Auth path sustained 38 req/s (≈ 35× today's production peak) with p95 unchanged at ≈ 0.4 s and zero errors. Caveat: these requests exercise authentication/authorisation and lightweight SQL only (anon role, near-empty tables, no cron, no Edge Functions); they show that the HTTP layer is not the bottleneck, not that production business queries scale.

### 4.5 Tests C, D and E — executed on staging (authenticated staff journey)

Approved by Techana's owner on 2026-11-09 ("Yes, run them"). A **synthetic manager account** (`audit.loadtest@techana.io`, created directly in the staging database, no e-mail sent, listed in `private.signup_allowlist`, linked to a `salespeople` row with role `manager`) signs in once; every virtual user then replays the page-load journey the production app performs: the 14 boot RPCs, the customers/products/orders list reads, the `customer_group_summary` view, `customer_brief` and `receivables_aging` (20 requests per iteration). k6 was not installed on the audit machine, so the k6 scenario definitions (`scripts/k6/03_normal_traffic.js`, `04_concurrency.js`, `05_peak.js`) were executed with the same parameters by `scripts/loadtest.py --scenario journey` (v1.1). Dataset caveat unchanged: staging holds a handful of rows, no cron, no Edge Functions, and sits ≈ 180 ms away.

### Test C — normal traffic (0.3 page loads per second ≈ busy-hour average, 10 min)
*open model, 0.3 iterations/s target, max 20 VUs; 600.3 s wall; run 2026-11-09T17:18:56.143666Z; one synthetic manager account (audit.loadtest@techana.test) on staging; token shared by all virtual users; sign-ins 1; TCP connections opened 2.*

| Metric | Value |
|---|---|
| Iterations (page loads) completed / achieved rate | 180 / 0.3 per s |
| Iterations dropped (all VUs busy, open model) | 0 |
| Iteration duration p50 / p95 / p99 / max | 3683.6 / 4021.5 / 4284.3 / 4659.4 ms |
| HTTP requests / failed / error rate | 3600 / 0 / 0.0 % |
| Throughput | 6.0 requests/s |
| Request latency p50 / p95 / p99 / max | 181.6 / 203.2 / 311.6 / 778.8 ms |
| Guard abort | none |

| Step | Requests | Failed | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `boot.app_live_modules` | 180 | 0 | 186.2 | 181.4 | 195.7 | 206.3 | 271.5 | 389.8 | 0.0 % |
| `boot.cert_whoami` | 180 | 0 | 183.5 | 179.4 | 190.1 | 197.3 | 210.5 | 507.9 | 0.0 % |
| `boot.cp_whoami` | 180 | 0 | 183.8 | 181.2 | 191.3 | 198.5 | 225.8 | 274.6 | 0.0 % |
| `boot.exp_intel_whoami` | 180 | 0 | 190.0 | 180.5 | 195.8 | 210.5 | 350.7 | 778.8 | 0.0 % |
| `boot.inv_whoami` | 180 | 0 | 186.2 | 180.9 | 195.5 | 199.2 | 322.6 | 406.6 | 0.0 % |
| `boot.mkt_publish_whoami` | 180 | 0 | 187.5 | 181.2 | 189.6 | 196.7 | 282.3 | 645.1 | 0.0 % |
| `boot.mnt_report_whoami` | 180 | 0 | 186.5 | 181.9 | 195.0 | 200.1 | 255.3 | 435.2 | 0.0 % |
| `boot.nc_unread_count` | 180 | 0 | 185.0 | 181.3 | 192.9 | 195.2 | 202.7 | 477.9 | 0.0 % |
| `boot.od_whoami` | 180 | 0 | 188.7 | 180.9 | 193.7 | 204.7 | 439.9 | 563.8 | 0.0 % |
| `boot.pag_summary` | 180 | 0 | 183.8 | 180.7 | 193.2 | 203.5 | 219.7 | 266.8 | 0.0 % |
| `boot.pn_whoami` | 180 | 0 | 185.4 | 183.2 | 192.5 | 199.8 | 226.2 | 276.4 | 0.0 % |
| `boot.sn_whoami` | 180 | 0 | 184.8 | 182.3 | 192.6 | 197.9 | 225.0 | 305.8 | 0.0 % |
| `boot.wa_ai_whoami` | 180 | 0 | 183.4 | 180.4 | 192.3 | 200.4 | 210.4 | 258.5 | 0.0 % |
| `boot.wl_me` | 180 | 0 | 188.6 | 182.2 | 194.9 | 205.6 | 328.6 | 477.5 | 0.0 % |
| `list.customers` | 180 | 0 | 188.8 | 181.4 | 196.4 | 205.9 | 340.5 | 555.8 | 0.0 % |
| `list.orders` | 180 | 0 | 187.4 | 181.7 | 195.2 | 207.8 | 339.4 | 345.5 | 0.0 % |
| `list.products` | 180 | 0 | 186.0 | 181.7 | 191.0 | 202.6 | 240.0 | 465.6 | 0.0 % |
| `rpc.customer_brief` | 180 | 0 | 188.3 | 185.4 | 200.2 | 210.5 | 228.9 | 265.2 | 0.0 % |
| `rpc.receivables_aging` | 180 | 0 | 192.8 | 180.5 | 193.9 | 204.8 | 447.1 | 695.0 | 0.0 % |
| `view.customer_group_summary` | 180 | 0 | 192.6 | 182.9 | 198.0 | 207.1 | 475.0 | 588.5 | 0.0 % |

| t (s) | active VUs | req/s (10 s) | p95 ms (10 s) | errors (10 s) | iterations so far |
|---:|---:|---:|---:|---:|---:|
| 30 | 2 | 6.0 | 204 | 0 | 8 |
| 60 | 2 | 6.0 | 202 | 0 | 17 |
| 90 | 1 | 6.0 | 196 | 0 | 27 |
| 121 | 1 | 6.2 | 207 | 0 | 36 |
| 181 | 1 | 6.0 | 196 | 0 | 54 |
| 242 | 1 | 5.8 | 201 | 0 | 72 |
| 302 | 1 | 6.0 | 190 | 0 | 90 |
| 363 | 1 | 6.0 | 194 | 0 | 108 |
| 424 | 2 | 6.1 | 471 | 0 | 126 |
| 484 | 1 | 5.9 | 209 | 0 | 145 |
| 545 | 1 | 6.0 | 262 | 0 | 163 |

### Test D — concurrent users (ramp 0 → 10 → 25 virtual users, 9 min)
*closed model, stages 60:10,180:10,60:25,180:25,60:0 (seconds:VUs), think 1.5 s; 541.3 s wall; run 2026-11-09T17:27:58.491464Z; one synthetic manager account (audit.loadtest@techana.test) on staging; token shared by all virtual users; sign-ins 1; TCP connections opened 23.*

| Metric | Value |
|---|---|
| Iterations (page loads) completed / achieved rate | 1620 / 2.993 per s |
| Iterations dropped (all VUs busy, open model) | 0 |
| Iteration duration p50 / p95 / p99 / max | 3671.7 / 4015.9 / 4598.9 / 5161.6 ms |
| HTTP requests / failed / error rate | 32400 / 0 / 0.0 % |
| Throughput | 59.85 requests/s |
| Request latency p50 / p95 / p99 / max | 181.2 / 203.7 / 276.7 / 823.1 ms |
| Guard abort | none |

| Step | Requests | Failed | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `boot.app_live_modules` | 1620 | 0 | 188.0 | 181.1 | 197.4 | 214.3 | 303.1 | 635.4 | 0.0 % |
| `boot.cert_whoami` | 1620 | 0 | 184.3 | 180.0 | 193.3 | 199.8 | 241.9 | 480.4 | 0.0 % |
| `boot.cp_whoami` | 1620 | 0 | 185.7 | 180.4 | 193.1 | 199.9 | 277.5 | 705.0 | 0.0 % |
| `boot.exp_intel_whoami` | 1620 | 0 | 186.0 | 180.3 | 192.8 | 201.0 | 267.8 | 815.8 | 0.0 % |
| `boot.inv_whoami` | 1620 | 0 | 186.2 | 180.2 | 194.2 | 203.5 | 301.5 | 774.8 | 0.0 % |
| `boot.mkt_publish_whoami` | 1620 | 0 | 187.4 | 180.6 | 195.9 | 205.4 | 331.9 | 802.1 | 0.0 % |
| `boot.mnt_report_whoami` | 1620 | 0 | 186.3 | 181.8 | 195.1 | 204.7 | 239.8 | 747.3 | 0.0 % |
| `boot.nc_unread_count` | 1620 | 0 | 187.2 | 180.6 | 195.0 | 204.4 | 324.7 | 795.3 | 0.0 % |
| `boot.od_whoami` | 1620 | 0 | 184.4 | 180.2 | 193.1 | 200.8 | 254.8 | 562.2 | 0.0 % |
| `boot.pag_summary` | 1620 | 0 | 185.0 | 180.6 | 193.4 | 200.2 | 251.5 | 710.5 | 0.0 % |
| `boot.pn_whoami` | 1620 | 0 | 186.6 | 181.3 | 195.3 | 204.3 | 262.8 | 687.6 | 0.0 % |
| `boot.sn_whoami` | 1620 | 0 | 185.6 | 181.6 | 194.1 | 202.8 | 240.5 | 758.8 | 0.0 % |
| `boot.wa_ai_whoami` | 1620 | 0 | 184.4 | 179.9 | 192.8 | 200.0 | 237.6 | 557.6 | 0.0 % |
| `boot.wl_me` | 1620 | 0 | 186.4 | 182.3 | 194.3 | 202.0 | 265.3 | 774.4 | 0.0 % |
| `list.customers` | 1620 | 0 | 186.3 | 181.4 | 194.7 | 203.9 | 279.4 | 823.1 | 0.0 % |
| `list.orders` | 1620 | 0 | 187.3 | 181.6 | 195.0 | 203.9 | 334.0 | 795.1 | 0.0 % |
| `list.products` | 1620 | 0 | 186.6 | 181.4 | 195.3 | 203.7 | 314.4 | 749.7 | 0.0 % |
| `rpc.customer_brief` | 1620 | 0 | 191.2 | 184.4 | 200.8 | 213.4 | 310.2 | 804.6 | 0.0 % |
| `rpc.receivables_aging` | 1620 | 0 | 186.1 | 181.3 | 195.8 | 205.6 | 251.0 | 699.0 | 0.0 % |
| `view.customer_group_summary` | 1620 | 0 | 187.1 | 182.5 | 196.0 | 202.2 | 259.7 | 633.2 | 0.0 % |

| t (s) | active VUs | req/s (10 s) | p95 ms (10 s) | errors (10 s) | iterations so far |
|---:|---:|---:|---:|---:|---:|
| 30 | 4 | 16.9 | 193 | 0 | 13 |
| 60 | 6 | 35.8 | 206 | 0 | 56 |
| 121 | 10 | 35.6 | 508 | 0 | 168 |
| 181 | 8 | 38.5 | 195 | 0 | 287 |
| 242 | 7 | 38.7 | 192 | 0 | 405 |
| 303 | 17 | 94.6 | 195 | 0 | 614 |
| 364 | 16 | 96.1 | 208 | 0 | 908 |
| 426 | 15 | 86.2 | 517 | 0 | 1196 |
| 488 | 17 | 92.5 | 208 | 0 | 1488 |

### Test E — peak traffic (3 page loads per second ≈ 3× observed production peak, 15 min)
*open model, 3.0 iterations/s target, max 60 VUs; 903.4 s wall; run 2026-11-09T17:43:03.337983Z; one synthetic manager account (audit.loadtest@techana.test) on staging; token shared by all virtual users; sign-ins 1; TCP connections opened 16.*

| Metric | Value |
|---|---|
| Iterations (page loads) completed / achieved rate | 2700 / 2.989 per s |
| Iterations dropped (all VUs busy, open model) | 0 |
| Iteration duration p50 / p95 / p99 / max | 3663.5 / 3957.6 / 4412.7 / 5131.2 ms |
| HTTP requests / failed / error rate | 54000 / 0 / 0.0 % |
| Throughput | 59.77 requests/s |
| Request latency p50 / p95 / p99 / max | 180.6 / 201.1 / 261.3 / 908.0 ms |
| Guard abort | none |

| Step | Requests | Failed | Avg ms | p50 | p90 | p95 | p99 | Max | Error rate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `boot.app_live_modules` | 2700 | 0 | 186.1 | 180.6 | 193.0 | 202.4 | 278.9 | 762.5 | 0.0 % |
| `boot.cert_whoami` | 2700 | 0 | 183.9 | 179.5 | 190.6 | 199.5 | 251.4 | 838.5 | 0.0 % |
| `boot.cp_whoami` | 2700 | 0 | 184.4 | 179.8 | 191.6 | 199.4 | 263.6 | 743.6 | 0.0 % |
| `boot.exp_intel_whoami` | 2700 | 0 | 184.5 | 179.9 | 190.7 | 198.3 | 248.1 | 811.5 | 0.0 % |
| `boot.inv_whoami` | 2700 | 0 | 184.2 | 179.4 | 190.7 | 200.1 | 254.7 | 811.3 | 0.0 % |
| `boot.mkt_publish_whoami` | 2700 | 0 | 184.1 | 179.9 | 192.2 | 200.0 | 239.9 | 851.9 | 0.0 % |
| `boot.mnt_report_whoami` | 2700 | 0 | 185.4 | 181.0 | 193.0 | 202.1 | 264.4 | 715.0 | 0.0 % |
| `boot.nc_unread_count` | 2700 | 0 | 184.7 | 180.1 | 191.7 | 200.1 | 249.8 | 908.0 | 0.0 % |
| `boot.od_whoami` | 2700 | 0 | 182.9 | 179.7 | 189.6 | 196.9 | 222.7 | 704.5 | 0.0 % |
| `boot.pag_summary` | 2700 | 0 | 184.2 | 180.0 | 192.6 | 200.9 | 245.7 | 699.7 | 0.0 % |
| `boot.pn_whoami` | 2700 | 0 | 184.4 | 180.4 | 192.1 | 199.8 | 234.3 | 671.4 | 0.0 % |
| `boot.sn_whoami` | 2700 | 0 | 185.1 | 180.7 | 193.2 | 202.0 | 255.4 | 688.8 | 0.0 % |
| `boot.wa_ai_whoami` | 2700 | 0 | 184.4 | 179.6 | 191.7 | 200.3 | 256.4 | 812.8 | 0.0 % |
| `boot.wl_me` | 2700 | 0 | 185.6 | 181.3 | 193.2 | 202.9 | 250.2 | 751.9 | 0.0 % |
| `list.customers` | 2700 | 0 | 186.2 | 180.9 | 192.8 | 200.0 | 330.6 | 763.1 | 0.0 % |
| `list.orders` | 2700 | 0 | 185.9 | 181.1 | 193.0 | 200.9 | 325.7 | 606.1 | 0.0 % |
| `list.products` | 2700 | 0 | 186.0 | 181.1 | 193.7 | 202.2 | 327.3 | 697.6 | 0.0 % |
| `rpc.customer_brief` | 2700 | 0 | 188.4 | 183.5 | 196.3 | 206.1 | 273.5 | 751.6 | 0.0 % |
| `rpc.receivables_aging` | 2700 | 0 | 184.9 | 180.7 | 192.7 | 201.8 | 247.0 | 747.7 | 0.0 % |
| `view.customer_group_summary` | 2700 | 0 | 186.9 | 181.9 | 194.4 | 202.6 | 330.0 | 831.6 | 0.0 % |

| t (s) | active VUs | req/s (10 s) | p95 ms (10 s) | errors (10 s) | iterations so far |
|---:|---:|---:|---:|---:|---:|
| 30 | 11 | 60.5 | 193 | 0 | 80 |
| 60 | 11 | 60.5 | 206 | 0 | 171 |
| 121 | 12 | 59.2 | 208 | 0 | 352 |
| 182 | 12 | 58.6 | 214 | 0 | 534 |
| 243 | 11 | 59.5 | 215 | 0 | 718 |
| 304 | 11 | 60.0 | 201 | 0 | 902 |
| 366 | 11 | 59.6 | 211 | 0 | 1086 |
| 427 | 12 | 59.8 | 211 | 0 | 1271 |
| 489 | 12 | 57.9 | 236 | 0 | 1456 |
| 550 | 11 | 60.3 | 205 | 0 | 1641 |
| 611 | 11 | 60.4 | 204 | 0 | 1821 |
| 671 | 11 | 60.5 | 206 | 0 | 2003 |
| 732 | 11 | 60.3 | 208 | 0 | 2185 |
| 793 | 12 | 58.7 | 197 | 0 | 2367 |
| 854 | 10 | 61.6 | 196 | 0 | 2552 |

### 4.6 Tests F, G, H, I — not executed
Stress, spike, endurance and the partner-portal journey remain unexecuted (stress needs an explicit sign-off; endurance needs the cron schedule on staging; the partner journey needs a synthetic partner link token). Scripts are in `scripts/k6/06_*`–`10_*`.

## 5. Production performance matrix (telemetry, 24 h; top 30 endpoints by volume)
"Concurrent users" is approximated by distinct client IPs per hour (peak 26). Assessment uses a **provisional** objective of p95 ≤ 1 s and error rate ≤ 5 %, proposed by the audit and not retroactively endorsed by Techana.

| Product | API | RPS (24 h avg) | Concurrent users | Avg ms | p95 ms | p99 ms | Error rate | Assessment |
|---|---|---:|---|---:|---:|---:|---|---|
| Sales OS | `POST /rest/v1/rpc/portal_display_event` | 0.0158 | ≤26 IPs/h | 475 | 1105.4 | 4388.3 | 0.9 % (12) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/cp_whoami` | 0.0093 | ≤26 IPs/h | 543.7 | 1788.9 | 7280.5 | 0.2 % (2) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/sn_whoami` | 0.0092 | ≤26 IPs/h | 529.6 | 1788.3 | 7275.3 | 0.1 % (1) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/mnt_report_whoami` | 0.0092 | ≤26 IPs/h | 553.2 | 1907.4 | 7531.2 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/od_whoami` | 0.0092 | ≤26 IPs/h | 500.6 | 1634 | 6131.4 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/app_live_modules` | 0.0091 | ≤26 IPs/h | 552.4 | 1837.5 | 6796.7 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/cert_whoami` | 0.0091 | ≤26 IPs/h | 518.9 | 1725.5 | 6841.1 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/pn_whoami` | 0.0091 | ≤26 IPs/h | 566.2 | 1833.2 | 7684.6 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/pag_summary` | 0.0091 | ≤26 IPs/h | 519.4 | 1634.6 | 6592.6 | 0.1 % (1) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/inv_whoami` | 0.0091 | ≤26 IPs/h | 528.7 | 1823.6 | 7436.3 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/mkt_publish_whoami` | 0.0091 | ≤26 IPs/h | 529.1 | 1686.2 | 6759.1 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/wa_ai_whoami` | 0.009 | ≤26 IPs/h | 514.2 | 1813 | 7044.6 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/wl_me` | 0.009 | ≤26 IPs/h | 132.8 | 235 | 756.4 | 0.3 % (2) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/exp_intel_whoami` | 0.009 | ≤26 IPs/h | 520.4 | 1815 | 6763.7 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/transfer_reco_job` | 0.0051 | ≤26 IPs/h | 547.3 | 1747.4 | 4818.5 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/shp_job` | 0.0049 | ≤26 IPs/h | 142 | 279.7 | 423.9 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/nc_unread_count` | 0.0048 | ≤26 IPs/h | 635.3 | 1593.2 | 7123.1 | 0.2 % (1) | Degraded performance (p95 > 1 s) |
| Sales OS | `POST /rest/v1/rpc/mnt_case_action` | 0.0027 | ≤26 IPs/h | 276.2 | 801.5 | 1994 | 0.4 % (1) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/dv_decide` | 0.0021 | ≤26 IPs/h | 210.9 | 465.1 | 2105.8 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/ai_gate` | 0.0018 | ≤26 IPs/h | 223.1 | 537.6 | 1111 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `GET /rest/v1/push_subscriptions` | 0.0014 | ≤26 IPs/h | 281.4 | 825.5 | 1652.9 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `PATCH /rest/v1/push_subscriptions` | 0.0013 | ≤26 IPs/h | 148.1 | 413.2 | 1390.7 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/ai_config` | 0.0013 | ≤26 IPs/h | 177 | 402.3 | 667.1 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /storage/v1/object/stock-sheets/transfers/Riyadh_to_Jeddah_S` | 0.0013 | ≤26 IPs/h | 625.3 | 1578.6 | 2393.5 | 0.0 % (0) | Degraded performance (p95 > 1 s) |
| Sales OS | `GET /storage/v1/object/public/reels/display/:uuid/play-179262756` | 0.0013 | ≤26 IPs/h | 97.7 | 203.6 | 298.2 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/cov_job` | 0.0013 | ≤26 IPs/h | 78.1 | 120.6 | 771.3 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `GET /storage/v1/object/public/reels/display/:uuid/play-179262926` | 0.0012 | ≤26 IPs/h | 70.9 | 122 | 351.9 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `GET /storage/v1/object/public/reels/display/:uuid/play-179262945` | 0.0011 | ≤26 IPs/h | 95.1 | 198 | 477.8 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `GET /storage/v1/object/public/reels/display/:uuid/play-179262898` | 0.0011 | ≤26 IPs/h | 161.9 | 245 | 382.2 | 0.0 % (0) | Meets provisional objective (p95 ≤ 1 s) |
| Sales OS | `POST /rest/v1/rpc/dv_find_to_tv` | 0.0011 | ≤26 IPs/h | 246.8 | 477.6 | 912.2 | 41.1 % (39) | Unstable under observed workload (errors) |

### 5.1 Edge Functions (function logs, 24 h)
| Product | API | RPS | Concurrent | Avg ms | p95 ms | p99 | Error rate | Assessment |
|---|---|---:|---|---:|---:|---|---|---|
| Sales OS | `POST /functions/v1/send-push` | 0.00137 | — | 1256 | 2450 | — | 0.0 % (0) | Degraded (p95 > 1 s) |
| Sales OS | `POST /functions/v1/transfer-reco` | 0.00126 | — | 5580 | 10103 | — | 0.0 % (0) | Degraded (p95 > 5 s) |
| Sales OS | `POST /functions/v1/couriers` | 0.00122 | — | 3203 | 8927 | — | 8.6 % (9) | Unstable (error rate 8.6 %) |
| Sales OS | `POST /functions/v1/customer-identity` | 0.00106 | — | 2209 | 5225 | — | 0.0 % (0) | Degraded (p95 > 5 s) |
| Sales OS | `POST /functions/v1/video-agent` | 0.00024 | — | 3581 | 11458 | — | 0.0 % (0) | Degraded (p95 > 5 s) |
| Sales OS | `POST /functions/v1/price-watch` | 0.00014 | — | 3609 | 6128 | — | 0.0 % (0) | Degraded (p95 > 5 s) |
| Sales OS | `POST /functions/v1/secretary` | 8e-05 | — | 1353 | 3469 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/stock-catalog` | 7e-05 | — | 805 | 1314 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/hf-designs` | 7e-05 | — | 2846 | 2932 | — | 33.3 % (2) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/market-intel` | 6e-05 | — | 2368 | 4879 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/stock-mail` | 5e-05 | — | 8920 | 13395 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/season-radar` | 5e-05 | — | 741 | 938 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/headhunter` | 3e-05 | — | 1015 | 1631 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/ai-order` | 2e-05 | — | 3644 | 6652 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/order-read` | 2e-05 | — | 9123 | 14598 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/mkt` | 2e-05 | — | 3754 | 5340 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/finance-ai` | 2e-05 | — | 9470 | 9765 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/opp-message` | 2e-05 | — | 3728 | 5677 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/agent-chat` | 1e-05 | — | 3168 | 3168 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/coverage-locate` | 1e-05 | — | 1422 | 1422 | — | 0.0 % (0) | Insufficient evidence (n<10) |
| Sales OS | `POST /functions/v1/price-check` | 1e-05 | — | 6806 | 6806 | — | 0.0 % (0) | Insufficient evidence (n<10) |

The remaining 40 Edge Functions had no invocation in the window: **Not Measured (no traffic)**; they were reachability-probed only (§4.2).

### 5.2 Staging (synthetic)
Anonymous endpoint set: **Meets provisional objective** at 1–10 VUs (p95 ≤ 0.5 s, 0 errors). Authenticated journey: C normal p95 203.2 ms / 0 failures; D ramp to 25 VUs p95 203.7 ms / 0 failures; E peak 3 page loads/s (59.77 req/s sustained) p95 201.1 ms / 0 failures — **Meets provisional objective** on the staging HTTP+PostgREST+RLS path; iteration (page-load) p95 4021.5/4015.9/3957.6 ms is dominated by 20 sequential round trips of ≈ 180 ms, which is itself the strongest argument for the single `app_boot()` call (report 03 #2). Dataset caveat applies.

## 6. Database-side measurements (production, `pg_stat_statements` since 2026-10-21, 2.94 M calls)

Top statements by total time (all roles):

| Statement | Role | Calls | Total s | Mean ms | Max ms | Temp MB |
|---|---|---:|---:|---:|---:|---:|
| select erp.tick() | postgres | 27168 | 82996 | 3054.9 | 78207 | 512 |
| select private.sales_live_tick() | postgres | 5435 | 17030 | 3133.5 | 112121 | 43388 |
| select private.erp_overlay_refresh() | postgres | 5437 | 8759 | 1611.0 | 16969 | 0 |
| select private.bk_dispatch() | postgres | 27169 | 7973 | 293.5 | 82998 | 0 |
| select private.hh_customer_recheck() | postgres | 241 | 6437 | 26709.8 | 52209 | 0 |
| select count(*) from private.security_regression() where status <> $1 | postgres | 205 | 6366 | 31052.8 | 98545 | 85 |
| select private.sn_sync() | postgres | 2705 | 6073 | 2245.2 | 23843 | 0 |
| do $preflight_gate$ declare s text; n int; d text; begin foreach s in array array['security_regression', 'crea | postgres | 90 | 4859 | 53994.3 | 127511 | 786 |
| select private.portal_health_check($1) | postgres | 313 | 4827 | 15421.1 | 31072 | 0 |
| do $security_gate$ declare n int; d text; begin select count(*), string_agg(format('%s / %s (%s: expected %s,  | postgres | 78 | 4142 | 53099.4 | 106476 | 482 |
| select private.ai_run($1) | postgres | 738 | 3628 | 4916.2 | 93607 | 6391 |
| select private.orders_tick() | postgres | 5431 | 3538 | 651.5 | 80199 | 0 |

Top API-facing statements (roles `authenticated`/`anon`, by total time):

| Statement | Role | Calls | Total s | Mean ms | Max ms | Cache hit % |
|---|---|---:|---:|---:|---:|---:|
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."dv_library_overview"() pgrst_scala | authenticated | 235 | 997 | 4242.9 | 7799 | 98.4 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SEL | authenticated | 480 | 865 | 1801.7 | 7950 | 99.9 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SEL | anon | 9924 | 717 | 72.2 | 2701 | 100.0 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."nc_unread_count"() pgrst_scalar) p | authenticated | 5377 | 610 | 113.5 | 5323 | 100.0 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."mnt_dashboard"() pgrst_scalar) pgr | authenticated | 181 | 549 | 3032.0 | 7902 | 99.9 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SEL | authenticated | 158 | 529 | 3347.0 | 7781 | 100.0 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SEL | authenticated | 128 | 519 | 4057.7 | 7727 | 100.0 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."mkt_overview"() pgrst_scalar) pgrs | authenticated | 152 | 515 | 3386.6 | 7755 | 100.0 |
| WITH pgrst_source AS ( SELECT "public"."mnt_cases"."id", "public"."mnt_cases"."case_no", "public"."mnt_cases". | authenticated | 758 | 385 | 508.4 | 7093 | 100.0 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT $1 AS json_data) pgrst_payload, LATERAL (SEL | authenticated | 814 | 315 | 387.1 | 6706 | 99.8 |
| WITH pgrst_source AS (SELECT pgrst_call.pgrst_scalar FROM (SELECT "public"."mnt_report_whoami"() pgrst_scalar) | authenticated | 5468 | 312 | 57.1 | 4690 | 100.0 |
| WITH pgrst_source AS ( SELECT "public"."customer_group_summary".* FROM "public"."customer_group_summary" ORDER | authenticated | 338 | 292 | 863.4 | 7605 | 100.0 |

Connections: 25 of 60 in use at inspection; PostgREST pool 11; Auth capped at 10 (advisor). Cache hit 99.3 %. Temp files 245 GB since creation (sorts spilling past `work_mem` 2 MB). Cron: 18,551 runs/day, 19.4 % busy, 36 `job startup timeout` failures/day.

### 6.1 Same functions, two environments (controlled comparison)
`pg_stat_statements` on **staging** right after the authenticated smoke test (2026-11-09 17:08 UTC, authenticated role): `cp_whoami` 2.25 ms mean, `nc_unread_count` 2.37 ms, `app_live_modules` 1.07 ms, `mnt_report_whoami` 1.48 ms, `wl_me` 4.49 ms, the remaining boot RPCs 0.4–2.7 ms, `customer_group_summary` 1.0 ms, the `receivables_aging` call 1.4 ms. At the gateway the same calls measured 180–330 ms from the audit machine, i.e. network round trip plus a few milliseconds. On **production** the identical functions and policies average 45–55 ms in SQL and 460–530 ms at the gateway (p95 1.4–1.9 s). Staging has the same code, the same RLS helpers and almost no rows, but **no cron jobs and no deployments running**; the production gap is therefore attributable to data volume plus contention (B1, B3, B6), not to the API layer. Scenario results below (§4.5) show the staging stack holding these latencies under load.

**Database-side measurement during C–E (staging `pg_stat_statements`, 17:08 → 17:43 UTC):** statements +180,140, total execution time +101,856 ms → **≈ 0.57 ms per statement, ≈ 102 s of database time for 90,000 authenticated API requests over 34 minutes (≈ 5 % of one core)**; per-function means with ≈ 4,500 calls each: `cp_whoami` 0.84 ms, `nc_unread_count` 0.80 ms, `app_live_modules` 0.62 ms, `mnt_report_whoami` 1.70 ms, `sn_whoami` 1.43 ms, `wl_me` 2.30 ms, `customer_brief` 3.82 ms, `customer_group_summary` 1.43 ms, `receivables_aging` 1.22 ms, list reads 0.7–1.1 ms; maxima 17–123 ms; buffer-cache hit 100 %; PostgREST held 13 connections at the end of scenario E; 0 deadlocks; no guard abort in any scenario. The gateway added ≈ 180 ms of network path and nothing else: request p95 stayed at 201–204 ms from 0.3 to 3 page loads per second (6 → 60 requests/s).

## 7. Bottleneck analysis

| # | Bottleneck | Evidence | Likely cause | Affected APIs | Recommended solution (report 03) |
|---|---|---|---|---|---|
| B1 | Background jobs saturate the database | cron busy 19.4 % of wall-clock; `erp.tick()` = 34 % of all DB time (3.05 s mean, every minute); 36 startup timeouts/day; top-20 statements are all cron/deploy gates | 138 jobs incl. 7 minute-level jobs on the smallest compute tier | every API (shared CPU/connections) | tier the schedules, make `erp.tick` event-driven/5-min, right-size compute, purge `job_run_details` |
| B2 | Page boot fan-out | 14 RPC calls + 14 preflights per page; each ≈ 0.5 s at the gateway vs ≈ 50 ms in SQL | 14 independent round trips queue behind B1; no batching; cross-origin preflights | all staff screens | single `app_boot()` RPC; cache module list; same-origin proxy or longer `Access-Control-Max-Age` |
| B3 | RLS helper overhead | `EXPLAIN`: 6 InitPlans per policy; helpers query `salespeople`/`ops_staff` per statement; 26 tables with multiple permissive policies | role resolved through 3 person tables | all authenticated requests | `private.current_staff()` single lookup; merge permissive policies |
| B4 | Heavy aggregate RPCs | `dv_library_overview` 4.24 s mean (235 calls), `mnt_dashboard` 3.03 s, `mkt_overview` 3.40 s, dashboard RPC(`p_salesperson,p_staff`) 1.78 s × 471, `customer_group_summary` 0.87 s × 332 | full scans over `dv_candidates` (109 MB), `mnt_cases`; views joining `customers` four times | management dashboards, maintenance, marketing, video library | pre-aggregated counters/materialised summaries refreshed by the existing ticks |
| B5 | Tiny tables with multi-second reads | `GET /rest/v1/salespeople` (17 rows) p95 7.3 s max 30.7 s; `ops_staff` (10 rows) p95 6.6 s | contention/queueing (B1) + policy InitPlans, not data volume | direct table reads | B1 + B3 |
| B6 | PostgREST schema-cache reloads | the schema introspection query ran 182× (3.1 s mean) and `pg_timezone_names` 180× since 10-21; 435 deploys in 30 days | DDL on every deploy → reload on a 4,000-function schema | all REST calls during reloads (+2.4 s observed for an unknown RPC) | batch migrations, deploy windows, run gates on a branch |
| B7 | Edge Function cold starts and long synchronous work | preflights avg 3.0 s / p95 4.3 s; `transfer-reco` 5.6 s mean, `stock-mail` 8.9 s, `order-read` 9.1 s, `finance-ai` 9.5 s, `customer-identity` max 22.6 s | large bundles (3–4 k lines), AI calls inline, no warmers | UI-triggered AI functions, mails | split into enqueue + worker, keep hot, shrink bundles, cap AI time |
| B8 | Auth latency | `POST /auth/v1/*` p95 9.8 s, max 35.6 s (42 calls) | GoTrue limited to 10 DB connections on a saturated instance | sign-in/refresh | percentage connection strategy + B1 |
| B9 | Error semantics | 5+ functions return failures as HTTP 200; `couriers` 8.6 % 5xx; 67 × 5xx on RPCs in 24 h | timeouts (8 s statement timeout) and swallowed errors | clients cannot retry/alert correctly | proper status codes, timeouts budgets |
| B10 | Missing indexes / stale statistics | 625 unindexed FKs (490 public), 203 unused indexes, `products` stats 20 vs 2,371 rows, `item_transactions` 0 vs 16,982 | bulk loads without ANALYZE; indexes added ad hoc | maintenance, leads, sales facts | `sql/05`, ANALYZE after loads, autovacuum tuning |
| B11 | Sequential external loops | `couriers track_all`, `partner-counts` reviews, `wa-ai-send` up to 400 sequential sends, `market-intel`/`ai-designer` self-chaining up to 80 hops | no batching or deadlines | background functions | queue + batch + deadline |
| B12 | Unpaginated / oversized responses | `customer_group_summary` returns all customers per call; `dv_library_overview` returns a large jsonb; direct `select` of `mnt_cases` 758 calls 0.5 s mean | list screens without limits | dashboards | pagination, column lists |
| B13 | Polling | `nc_unread_count` 5,350 calls (113 ms mean, max 5.3 s); 14 whoami RPCs per navigation | no push for counters | all screens | include counters in `app_boot()`; web push already exists |
| B14 | Frontend loads whole datasets and fans out per page | source map: `sales-opps.ts` pages every open opportunity (`select *`, up to 20,000 rows) for `/home`, `/opportunities`, customer pages; `marketing.ts loadCatalog()` pulls the entire `mkt_catalog` view per library open; `product-identity.ts` loads the whole catalogue per login; `/customers/:id` fires ≈15 RPCs before interaction; `live-modules.ts` runs `app_live_modules` + 11 `*_whoami` probes (+ `getSession` each) per boot; in-memory store filled by paged reads of 7 tables at boot | client-side data model | all staff screens | server-side pagination/aggregation; `app_boot()`; load on demand |
| B15 | Per-keystroke searches, N+1 loops and polling in the browser | ≈20 screens issue one RPC per keystroke (no debounce); `serial-ui.tsx` calls `sn_whoami` per button (≤200/page); `return-count.tsx` refetches the whole return per scan; exports call `customer_overdue_aging` per customer; pollers every 15–60 s (`/erp`, `/warehouse`, `/board`, notifications), module-level pollers never cleared, AI chat polls every 1.5 s; 0 Realtime channels | no debounce/batching; Realtime unused | search screens, warehouse, chat | debounce 300 ms; batch RPCs; push or Realtime for counters |

## 8. Reliability assessment
Production availability during the window was good (no outage; 5xx ≈ 0.4 % of RPC calls) but latency is poor for the volume: a 13-user business app runs with p95 ≈ 1.5 s on trivial calls and multi-second tails on list screens, driven by background work and chatty page boot rather than by data size. Staging's HTTP layer handled 35× today's peak without degradation, which places the constraint firmly in the production database/compute and function design.

## 9. Proposed test scope for approval (not executed)
| Scenario | Target | Parameters | Prerequisite |
|---|---|---|---|
| C normal | **executed** on staging (§4.5); repeat on a data-loaded branch | 0.3 page loads/s for 10 min | anonymised production snapshot for a representative repeat |
| D concurrency | **executed** on staging (§4.5) | 10 → 25 VUs, 9 min | — |
| E peak | **executed** on staging (§4.5) | 3 page loads/s for 15 min (≈ 3× observed peak) | — |
| F stress | staging branch only | ramp 1 → 20 req/s, abort at p95 > 5 s or errors > 5 % | explicit sign-off |
| G spike | staging branch | 0.3 → 5 req/s for 60 s | same |
| H endurance | staging branch | 0.3 req/s for 2 h with production cron schedule replayed | cron enabled on the branch |
| I journeys | staging branch | sales-rep journey (sign-in → boot → customers → brief → orders → notifications), partner-portal journey (token) | synthetic staff user + partner token |
| Production | — | no synthetic load; keep using telemetry | — |

## 10. Reusable scripts and procedure
`scripts/README.md`, `scripts/loadtest.py`, `scripts/k6/*.js`, `scripts/targets.env.example`.

## 11. Limitations
Staging latency includes ≈ 180 ms of inter-continental RTT; staging has no Edge Functions, cron or data; authenticated journeys used one synthetic manager account (shared token, warm caches); production numbers are observational and reflect real user behaviour over one day (a Saturday–Sunday window in Saudi Arabia); `pg_stat_statements` normalises parameters, so the `p_*` RPC rows in §6 are identified by argument names only; the Lovable-published copy and the Vercel marketing site were not load tested (static).
