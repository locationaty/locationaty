# Techana API testing kit — repeatable procedure

Two tool sets are provided. Both are **read-only by design** (GET/OPTIONS and RPCs that are no-ops or rejected for the anon role).

| Tool | File | Needs | Use |
|---|---|---|---|
| Python harness (no dependencies, Python ≥ 3.9) | `loadtest.py` | `targets.env` with URLs + publishable keys | What this audit executed: functional, 1-user baseline, small concurrency probes |
| k6 suite | `k6/*.js` | k6 ≥ 0.50 (`brew install k6`) | Full scenario matrix A–I once a test scope is approved |

## 1. Prepare
1. Copy `targets.env.example` to `targets.env` (kept outside git) and fill the Supabase project URLs and **publishable/anon** keys only. Never use `service_role`.
2. Staging first. Staging (`vuzetjspvlnlnotjxtdl`, ap-northeast-2) is a schema twin of production but has **no Edge Functions, no cron jobs and almost no rows**, so it measures the PostgREST/Auth/Storage path only. Network RTT from Saudi Arabia to Seoul adds ≈180 ms to every staging number.
3. For authenticated journeys create a **dedicated synthetic staff user and a synthetic partner link token in staging** (not done in this audit: no approval). Export `TEST_EMAIL`, `TEST_PASSWORD`, `PORTAL_TOKEN`.

## 2. Run (Python harness)
```
python3 scripts/loadtest.py --env staging --scenario functional   --targets targets.env
python3 scripts/loadtest.py --env staging --scenario baseline     --reps 15 --targets targets.env
python3 scripts/loadtest.py --env staging --scenario concurrency  --vus 5  --duration 20 --think 0.05 --targets targets.env
python3 scripts/loadtest.py --env prod    --scenario functional   --targets targets.env   # single requests only; other scenarios are refused for prod
```
Results land in `data/loadtest_results/*.json` (meta, totals, per-endpoint metrics: n, ok, fail, rps, avg, p50, p90, p95, p99, max, bytes, error rate, timeouts, statuses).

## 3. Run (k6)
```
export BASE_URL=https://vuzetjspvlnlnotjxtdl.supabase.co APIKEY=<staging publishable key> APP_URL=https://techana.io
k6 run k6/01_functional.js
k6 run k6/02_baseline.js
k6 run k6/03_normal_traffic.js        # rates derived from 24 h telemetry (see report 02 §3)
k6 run k6/04_concurrency.js
k6 run k6/05_peak.js                  # approve the 3 rps peak first
k6 run k6/06_stress.js                # EXPLICIT AUTHORIZATION, staging only
k6 run k6/07_spike.js
k6 run k6/08_endurance.js
TEST_EMAIL=… TEST_PASSWORD=… k6 run k6/09_journey_sales_rep.js
PORTAL_TOKEN=… k6 run k6/10_journey_partner_portal.js
k6 run k6/11_edge_functions_preflight.js
```
Add `--out json=results.json` to keep raw samples. Thresholds in `k6/lib.js` are **proposed objectives** (boot RPC p95 < 300 ms, screens p95 < 800 ms, errors < 1 %) and must be confirmed by Techana before they are treated as pass/fail criteria.

## 4. Abort conditions and recovery
* Python harness: stops a concurrency run when the trailing-10-second error rate exceeds 20 % or p95 exceeds 10 s.
* k6 stress: `abortOnFail` on error rate > 5 % or p95 > 5 s.
* Watch during any run: Supabase dashboard → Database → connections (prod `max_connections` is only 60) and CPU; `cron.job_run_details` for "job startup timeout" rows; edge logs for 5xx.
* Recovery: stop the run; PostgREST and pg_cron recover on their own; nothing is written by these scripts.

## 4b. Authenticated journeys with the Python harness (v1.1)
```
python3 scripts/loadtest.py --env staging --scenario journey --model open   --rate 0.3 --duration 600 --max-vus 20 --label C_normal      --targets targets.env
python3 scripts/loadtest.py --env staging --scenario journey --model closed --stages 60:10,180:10,60:25,180:25,60:0 --think 1.5 --label D_concurrency --targets targets.env
python3 scripts/loadtest.py --env staging --scenario journey --model open   --rate 3   --duration 900 --max-vus 60 --label E_peak        --targets targets.env
```
`targets.env` needs `STAGING_TEST_EMAIL` / `STAGING_TEST_PASSWORD`. The synthetic staging account is `audit.loadtest@techana.io` (role manager, `salespeople` row + `private.signup_allowlist` entry, created 2026-11-09 directly in the staging database). Rotate its password with `update auth.users set encrypted_password = extensions.crypt('<new>', extensions.gen_salt('bf', 10)) where email = 'audit.loadtest@techana.io';` and deactivate it when not needed with `update public.salespeople set active = false where email = 'audit.loadtest@techana.io'; update auth.users set banned_until = 'infinity' where email = 'audit.loadtest@techana.io';`. Never create this account in production.

## 5. What was executed in this audit (2026-11-09)
* Staging: functional (23 endpoints), baseline (1 VU × 15 reps × 14 endpoints), concurrency probes 5 VU × 20 s and 10 VU × 20 s (anonymous); then the authenticated journey scenarios C, D and E (see §4b; results in report 02 §4.5).
* Production: functional single-request probes only (app pages, auth health, anon table/RPC rejection checks, CORS preflight of all 61 Edge Functions). No synthetic load was applied to production; production performance figures in report 02 come from Supabase telemetry (edge logs, `pg_stat_statements`, `cron.job_run_details`).
