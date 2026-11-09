# 01 — Techana API Inventory

*Every API implemented or exposed across the Techana estate, discovered from source (deployed Worker bundle, Edge Function sources, Lovable project), infrastructure configuration (Supabase catalog, grants, cron, storage, auth settings) and live probes. Inspection date 2026-11-09. Full machine-readable catalogs: `appendix/rpc_catalog.csv` (2,022 rows), `appendix/postgrest_tables.csv` (368 rows), `appendix/edge_functions.md` (61 functions, every action), `appendix/cron_jobs.md` (138 jobs), `appendix/third_party_integrations.md`, `data/api_inventory.json`. Per-function detail (purpose, routing, auth, request/response shapes, status codes, tables, external calls, error handling, limits, concerns): `data/edge_functions/<slug>.md`.*

## 1. Product → Frontend → API → Backend → Database → Tables

| Product | Frontend | API | Backend service | Database | Tables |
|---|---|---|---|---|---|
| Techana Sales OS — staff app | https://techana.io (Cloudflare Worker `techana`, TanStack Start SSR, 219 routes; staging: Worker `techana-staging`) | PostgREST `/rest/v1` (104 tables read directly, 1,663 RPCs called — bundle literals plus Lovable source), GoTrue `/auth/v1`, Storage `/storage/v1`, 40 Edge Functions reachable from the UI | SECURITY DEFINER functions (public 2,024 / private 2,111), pg_cron 138 jobs, Edge Functions (Deno), Vault | Supabase `jzrkwelrixjieytiqeex` (prod) / `vuzetjspvlnlnotjxtdl` (staging) | `public` 460, `private` 430, `erp` 25 (+ erp_audit, archive, inv_sbx) |
| Techana Sales OS — partner portal, in-store TV, public catalog, certificate verification | same Worker: `/p/:token`, `/display/:token`, `/b/:token`, `/catalog/*`, `/verify/:token` | 236 anon-callable token RPCs (`portal_*`, `dv_*`, `mkt_public`, `cert_*`…), Edge Functions `portal-media`, `partner-*`, `product-assistant`, `product-expert`, `promote-earn`, `stock-catalog`, `cert-verify` | link tokens hashed in `partner_portal_tokens`, display links | same | `partner_*` (75), `display_*`/`dv_*`, `mkt_*`, `cert*` |
| Techana Sales OS — automation | none (cron + webhooks) | pg_cron → `private.*` functions → Edge Functions via pg_net; inbound webhooks (`wa-ai-webhook`, `salla`, `stock-catalog` GitHub OIDC) | ERP/Brains sync (`erp.tick`, `brains-sync`, `frappe-invoice`), AI agents (`private.ai_run`), couriers | same | `erp.*`, `private.*`, `ai_*`, `nc_*`, `wa_*` |
| techana.net.sa | Vercel static site | none owned by Techana (WhatsApp deep links only) | — | — | — |
| Locationaty | `locationaty.vercel.app` (static JS; staging behind Vercel SSO) | PostgREST tables/views, 3 RPCs, Storage `listing-photos`, GoTrue email | DB triggers (guards, limits), Python scraper | Supabase `ewbdiuynbsmdegdurogl` | `vendors`, `items`, `requests`, `settings`, `admins`, `demo_logins`, views `market_items`, `public_vendors` |

## 2. Inventory summary

| API type | Techana Sales OS | Locationaty | Notes |
|---|---:|---:|---|
| 1. REST — PostgREST table/view endpoints exposed to app roles | **368** (public schema: 356 tables + 12 views; 1 with anon grant) | 6 (4 tables + 2 views) | GET/POST/PATCH/DELETE governed by grants + RLS; 88 tables read directly by the app |
| 2. GraphQL | 1 endpoint, **non-functional** (`pg_graphql` not installed) | same | returns 200 with an error body |
| 3. PostgREST interfaces (schemas exposed) | `public`, `graphql_public` | `public`, `graphql_public` | `erp`, `private`, `audit` not reachable over HTTP |
| 4. Supabase RPC functions | **2022** distinct names (`/rest/v1/rpc/<name>`): 236 anon-callable, 1815 authenticated, 207 service-role only | 3 (`review_flags`, `is_admin`, `bump_views`) | 1,663 called by the app (production bundle + Lovable source), 258 only by Edge Functions, 18 only by other DB functions, 83 with no caller found |
| 5. Edge Functions | **61** (17 with gateway JWT check), 209 actions, ≈39,200 source lines | 0 | 3 are retired stubs (HTTP 410) |
| 6. Cloudflare Workers | 2 (`techana`, `techana-staging`): SSR app with 219 routes + `/api/broadcast` | 0 | Workers Assets for static files; no D1/KV/Hyperdrive |
| 7. Serverless functions | = Edge Functions | GitHub Actions deploy job | |
| 8. Backend service endpoints | ERP/Brains/Frappe reached only from Edge Functions and `erp.*` (URLs in Vault) | — | |
| 9. Authentication APIs | GoTrue: password sign-in, refresh, logout, user, recover/OTP, settings, health; email provider only; SMS provider Twilio configured | GoTrue email | sign-ups restricted by DB trigger, not by GoTrue setting |
| 10. Internal service-to-service | Edge → PostgREST (service role, 2,865 requests/24 h), cron → Edge via pg_net (shared hook secret), Edge self-chaining (`market-intel`, `ai-designer`) | — | |
| 11. Webhook endpoints (inbound) | `wa-ai-webhook` (Meta), `salla` (OAuth + sync), `stock-catalog` (GitHub OIDC), `cert-verify` (public GET), `brains-sync`/`send-push`/`stock-mail`/`transfer-reco`/`price-check` (hook-secret triggers) | — | |
| 12. Third-party integrations | 20+ vendors (Anthropic in 34 functions, Meta Graph, Google Places/Drive, SMSA, Aramex, Salla, Frappe/ERPNext, Brains, Gmail SMTP, Twilio/Unifonic/Taqnyat/Msegat, TikTok, Snapchat, OpenAI, web-push, unpkg, Wikipedia/Wayback, Yango/Instagram) | Google Places (scraper), Vercel API (deploy) | `appendix/third_party_integrations.md` |
| 13. File upload / storage | 35 buckets (4 public), signed-URL flows in 20 Edge Functions | 1 bucket | |
| 14. Scheduled jobs with API dependencies | 138 pg_cron jobs ≈ 17,496 runs/day; 2 call Edge Functions directly, most call `private.*_tick/_dispatch` functions that fan out to Edge Functions and external APIs | GitHub Actions on push | `appendix/cron_jobs.md` |
| 15. WebSocket / real-time | Supabase Realtime reachable but **unused** (0 subscriptions, no published tables); web-push used instead | none | |

Techana-owned vs third-party: everything in rows 1–11, 13–14 is Techana-owned; row 12 lists the external services.

## 3. PostgREST table and view endpoints
368 relations in `public` carry grants for `authenticated` (SELECT on all; INSERT/UPDATE/DELETE on a subset governed by 912 policies). Only `expense_cost_centers` also grants `anon` (all privileges — a stray grant; RLS returns no rows). 104 tables are read or written directly by the app (`.from('<table>')` in the bundle), the rest are reached through RPC functions. 24 h telemetry: 916 GET table requests (p50 0.25 s, p95 3.7 s, p99 23.6 s), 129 PATCH, 10 POST, 1 DELETE. Hot direct reads: `push_subscriptions` (123 GET / 121 PATCH), `salespeople` (61 GET, p95 7.3 s), `mnt_cases` (61 GET, p95 2.3 s), `hh_searches` (58), `ops_staff` (49 GET, p95 6.6 s), `ai_approvals`, `customer_group_summary` (view, 332 calls since 10-21, 0.87 s mean). Full list with grants, policies, rows and traffic: `appendix/postgrest_tables.csv`.

## 4. RPC functions (database-generated API)
2022 distinct function names are exposed under `/rest/v1/rpc/`. Methods: POST always; GET additionally for the 800 stable/immutable functions. 1,988 of 2,024 public functions are SECURITY DEFINER (business logic runs with the function owner's rights and enforces roles inside the body).

| Classification (how the function is reached) | Count |
|---|---:|
| called by the app (production bundle literals ∪ Lovable source map) | 1,663 |
| called only by Edge Functions | 258 |
| called only by other database functions | 18 |
| called only by cron | 1 |
| **no caller found** (not in bundle, source, Edge sources, cron or other functions) | 83 |
| with HTTP traffic in the 24 h window | 193 (16,552 calls) |

Largest families (prefix → count): `portal_*` 165, `partner_*` 130, `mnt_*` 124, `wh_*` 72, `staff_*` 70, `cr_*` 62, `ai_*` 60, `wa_*` 59, `sn_*` 44, `dv_*` 41, `wl_*` 36, `hs_*` 34, `exp_*` 33, `si_*` 32, `rd_*` 28, `customer_*` 26, `erp_*` 26, `cp_*` 25.
Anonymous surface (236 functions, token-validated inside): `portal_*` 161, `staff_*` 70, `voice_*` 2, `ai_*` 1, `app_*` 1, `mkt_*` 1.

Most called in 24 h (production): `portal_display_event` 1369 calls, p95 1105.4 ms; `cp_whoami` 807 calls, p95 1788.9 ms; `sn_whoami` 794 calls, p95 1788.3 ms; `mnt_report_whoami` 792 calls, p95 1907.4 ms; `od_whoami` 791 calls, p95 1634 ms; `app_live_modules` 790 calls, p95 1837.5 ms; `cert_whoami` 787 calls, p95 1725.5 ms; `pn_whoami` 785 calls, p95 1833.2 ms; `pag_summary` 784 calls, p95 1634.6 ms; `inv_whoami` 783 calls, p95 1823.6 ms; `mkt_publish_whoami` 783 calls, p95 1686.2 ms; `wa_ai_whoami` 781 calls, p95 1813 ms; `wl_me` 781 calls, p95 235 ms; `exp_intel_whoami` 780 calls, p95 1815 ms.

Per function: `appendix/rpc_catalog.csv` columns `endpoint, methods, overloads, args, returns, security_definer, volatility, exposure, tables, used_by_frontend, used_by_edge, used_by_cron, db_callers, classification, calls_24h, p95_ms_24h, err_24h, comment`.

## 4a. Frontend → API usage from source (Lovable project, 2,925 files)
The Lovable repository confirms and extends the bundle scan (`data/lovable_frontend.md`, `data/frontend_api_map.json` — 917 `src/` files, 2,387 recorded calls; `data/frontend_api_summary.md`): **267 routed pages** (+2 layouts, 164 in the role-based navigation config), **≈1,645 distinct RPC names** at 1,935 call sites (families `portal_*` 151, `partner_*` 109, `wh_*` 69, `staff_*` 69, `mnt_*` 63, `cr_*` 59, `wa_*` 46, `sn_*` 43, `dv_*` 36, `wl_*` 36 …), **≈105 tables** touched directly (150 sites; `customers` from 10 files, `live-sync.ts` pages seven tables at boot), **46 Edge Function slugs** (75 sites; `creative-ai`, `portal-media`, `agent-chat`, `opp-message`, `smsa` …), **0 Realtime channels** (freshness by `setInterval` polling and window-focus reloads), ≈33 storage buckets (95 sites), 14 auth call shapes, ≈19 external hosts (wa.me, YouTube, OpenStreetMap tiles, Google Fonts/Maps, SMSA/Aramex/DHL tracking, jsdelivr/unpkg runtime libraries, connect.facebook.net).
Pipeline: GitHub Actions `ci.yml` (tsc, vitest, bun tests for functions, vite build, SQL rehearsals) → `deploy-production.yml` (migrations to `PROJECT_REF jzrkwelrixjieytiqeex`, secret names `SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN`) → `deploy-website.yml` (`wrangler@4 deploy --name techana`, secret names `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; smoke test + rollback). The source has **one Supabase host for every environment** (`src/lib/supabase.ts` constants); the `techana-staging` Worker, whose bundle points at the staging project, is therefore built outside the Lovable `main` branch. The repository also carries 1,235 SQL files under `sql/`, 165 under `supabase/` (functions + migrations) and 134 scripts (back-office GitHub Actions: catalogs, display discovery, reels import, offsite backup).
Data-access shape: ≈300 modules in `src/lib/data/*` wrap `supabase.rpc`; an in-memory store (`store.ts`) is filled at boot by paged reads of `orders`, `order_items`, `followups`, `tasks`, `payment_promises`, `customers`, `products`; six separate Supabase client wrappers exist (staff + five token-based portal clients). Patterns that matter for performance (per-keystroke RPCs, whole-dataset loads, ~15 RPCs on a customer page, polling) are listed in report 02 §7 (B14–B15) and report 03 (#19–#22).

## 5. Edge Functions (61)

| Function | verify_jwt | Auth model (in code) | Actions | Main external services | Calls 24 h | avg / p95 ms (24 h) | Errors 24 h | Preflight probe (status, latency) | Status |
|---|---|---|---:|---|---:|---|---:|---|---|
| `ads-studio` | no | verify_jwt=false; push/copy/snap_connect authorised by caller RPCs (ads_push_begin, ads_ca | 5 | graph.facebook.com, accounts.snapchat.com, adsapi.snapchat.com | 0 | — / — | 0 | [200] 3306 ms | active |
| `agent-chat` | yes | verify_jwt + auth.getUser; salespeople/ops_staff identity; agent access via user-scoped RP | 10 | api.anthropic.com | 1 | 3168 / 3168 | 0 | [200] 4256 ms | active |
| `ai-designer` | no | x-push-secret shared secret (Vault push_hook_secret via dsn_config RPC); pg_cron + self-in | 2 | api.anthropic.com, unpkg.com, <asset_base_url host (app fonts/logos)> | 0 | — / — | 0 | [405] 5529 ms | active |
| `ai-order` | yes | verify_jwt + auth.getUser; active salespeople or ops_staff row required (403); per-isolate | 1 | api.anthropic.com | 2 | 3644 / 6652 | 0 | [200] 2325 ms | active |
| `brains-sync` | no | x-push-secret (Vault push_hook_secret via brains_config) OR JWT with salespeople.role in m | 1 | <brains_base_url from Vault, e.g. brains.techana.net.sa:8443> | 0 | — / — | 0 | [200] 2592 ms | active |
| `brand-kit` | no | verify_jwt=false; x-push-secret constant-time vs bk_config().secret (schedule only, no use | 5 | api.anthropic.com, en.wikipedia.org, commons.wikimedia.org | 0 | — / — | 0 | [405] 2921 ms | active |
| `catalog-files` | no | verify_jwt=false; renderer actions need header x-cat-token validated by RPC cat_token_chec | 5 |  | 0 | — / — | 0 | [200] 2456 ms | active |
| `cert-verify` | no | verify_jwt = false. The token lookup is public by design (the token is a 20-hex random sec | 2 |  | 0 | — / — | 0 | [200] 2312 ms | active |
| `collection-receipt-read` | yes | verify_jwt = true (gateway checks the JWT). The function additionally validates the bearer | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 2411 ms | active |
| `couriers` | no | verify_jwt = false. Hook lane: constant-time comparison of header x-couriers-hook with hoo | 11 | ws.aramex.net, ws.sbx.aramex.net, *.aramex.net / *.aramex.com | 105 | 3203 / 8927 | 9 | [200] 3743 ms | active |
| `coverage-locate` | no | verify_jwt = false. Hook: constant-time comparison of x-cov-hook with hook_secret from cov | 1 | places.googleapis.com, maps.app.goo.gl / goo.gl / g.co / g.page / goog | 1 | 1422 / 1422 | 0 | [200] 2800 ms | active |
| `creative-ai` | yes | verify_jwt=true + admin.auth.getUser; all cr_ai_* RPCs and cr_assets read run as the calle | 5 | api.anthropic.com | 0 | — / — | 0 | [200] 3320 ms | active |
| `customer-identity` | no | verify_jwt = false. Push lane: constant-time comparison of x-push-secret with mwi_config() | 6 | api.anthropic.com, (arbitrary public websites) | 92 | 2209 / 5225 | 0 | [200] 3353 ms | active |
| `data-import` | no | none (public); stub has no logic | 1 |  | 0 | — / — | 0 | [410] 1430 ms | retired stub (HTTP 410) |
| `display-worker` | no | verify_jwt = false. Header x-dv-token must be 64 hex (401); dv_worker validates it (SQLSTA | 2 |  | 0 | — / — | 0 | [405] 2410 ms | active |
| `erp-audit` | no | x-push-secret shared secret (Vault push_hook_secret via erp_audit_config RPC); internal/pg | 10 | <ERP_BASE_URL host (Frappe/ERPNext)> | 0 | — / — | 0 | [405] 2760 ms | active |
| `expense-ocr` | yes | verify_jwt + auth.getUser; ownership/editability decided by RPC exp_ocr_target; service-ro | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 3410 ms | active |
| `finance-ai` | no | verify_jwt=false; x-push-secret constant-time vs fin_ai_config().secret (schedule), else a | 4 | api.anthropic.com | 2 | 9470 / 9765 | 0 | [200] 3001 ms | active |
| `frappe-invoice` | no | verify_jwt=false; staff via caller RPCs frappe_staff_ticket / frappe_admin_state / frappe_ | 8 | <Frappe/ERPNext host from Vault> | 0 | — / — | 0 | [200] 2782 ms | active |
| `fv-photo` | yes | verify_jwt + auth.getUser; active salespeople row required; own photos only unless manager | 2 | api.anthropic.com | 0 | — / — | 0 | [200] 2412 ms | active |
| `headhunter` | no | x-push-secret (Vault push_hook_secret via hh_config) OR JWT manager/admin; service-role cl | 8 | places.googleapis.com, api.anthropic.com, maps.yango.com | 3 | 1015 / 1631 | 0 | [200] 2466 ms | active |
| `hf-designs` | no | verify_jwt = false. Constant-time comparison of x-hfd-hook with hook_secret returned by hf | 1 | (job.scene_url host — Higgsfield-hosted scene), techana.io (asset_base | 6 | 2846 / 2932 | 2 | [405] 5514 ms | active |
| `hs-order-read` | yes | verify_jwt=true + admin.auth.getUser; RPC hs_capture_target must allow (creator, draft); s | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 3276 ms | active |
| `launch-ai` | yes | verify_jwt = true. The function also validates the bearer with admin.auth.getUser() (401). | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 2805 ms | active |
| `market-intel` | no | x-push-secret (Vault push_hook_secret via ai_market_config) OR JWT manager/admin; ai_probe | 5 | api.anthropic.com, <SUPABASE_URL>/functions/v1/market-intel (self) | 5 | 2368 / 4879 | 0 | [200] 2994 ms | active |
| `mkt` | no | zip: share token only (validated by mkt_public RPC); import/drive_*: x-mkt-secret shared s | 5 | www.googleapis.com, oauth2.googleapis.com, <asset image URLs from mkt_ | 2 | 3754 / 5340 | 0 | [200] 2799 ms | active |
| `mnt-import` | yes | verify_jwt only (gateway); function body has no auth and no logic | 1 |  | 0 | — / — | 0 | [410] 1078 ms | retired stub (HTTP 410) |
| `opp-message` | yes | verify_jwt=true + admin.auth.getUser; opportunity read + draft/media RPCs run as the calle | 3 | api.anthropic.com, <https image host from opp_wa_media_url> | 2 | 3728 / 5677 | 0 | [200] 3259 ms | active |
| `order-read` | yes | verify_jwt=true + admin.auth.getUser; caller must be an active salespeople or ops_staff ro | 1 | api.anthropic.com | 2 | 9123 / 14598 | 0 | [200] 2931 ms | active |
| `otp-send` | no | verify_jwt = false. send: constant-time comparison of x-otp-secret with hook_secret from o | 2 | el.cloud.unifonic.com, api.taqnyat.sa, www.msegat.com | 0 | — / — | 0 | [200] 2409 ms | active |
| `partner-counts` | no | link token validated by RPCs (partner_count_video_target / staff_count_video_view) or staf | 4 | api.anthropic.com | 0 | — / — | 0 | [200] 2909 ms | active |
| `partner-display` | no | store-staff link token validated by service-role RPCs (partner_display_svc_begin / partner | 2 | api.anthropic.com | 0 | — / — | 0 | [200] 2372 ms | active |
| `partner-insights` | no | caller JWT required; data read via user-scoped RPCs partner_intelligence/customer_brief (R | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 2866 ms | active |
| `partner-rewards` | no | portal token validated by service-role RPC partner_reward_invoice_attach (token, consent,  | 1 | api.anthropic.com, deno.land (module import) | 0 | — / — | 0 | [200] 5521 ms | active |
| `portal-banner-seed` | no | verify_jwt=false; admin.auth.getUser + salespeople.role in {manager, admin} (active); serv | 1 |  | 0 | — / — | 0 | [204] 2755 ms | one-off seed still deployed |
| `portal-media` | no | portal link token only (anon-key RPC portal_media for products; service-role RPCs portal_m | 10 | api.anthropic.com, <approved asset image URLs from portal_media> | 0 | — / — | 0 | [200] 2911 ms | active |
| `portal-transfer-read` | no | verify_jwt=false; portal link token + claim id checked by RPC portal_transfer_ai_target (s | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 3450 ms | active |
| `price-check` | no | verify_jwt = false. Constant-time comparison of x-stock-mail-hook with hook_secret from pr | 1 | smtp.gmail.com:465 | 1 | 6806 / 6806 | 0 | [405] 4077 ms | active |
| `price-watch` | no | verify_jwt=false; x-push-secret constant-time vs cw_config().secret, else caller si_whoami | 3 | api.anthropic.com | 12 | 3609 / 6128 | 0 | [200] 3131 ms | active |
| `product-assistant` | no | verify_jwt=false; portal/staff link token resolved by service-role RPCs (pa_ai_context*, p | 11 | api.anthropic.com, <product image hosts from DB> | 0 | — / — | 0 | [200] 3186 ms | active |
| `product-expert` | no | verify_jwt = false (no login in the portal). The link token (16–128 chars) is resolved by  | 1 | api.anthropic.com | 0 | — / — | 0 | [200] 2731 ms | active |
| `promote-earn` | no | verify_jwt = false. cron: constant-time comparison of x-hook-secret with pe_hook_secret()  | 4 | www.tiktok.com, vm.tiktok.com / vt.tiktok.com, api.anthropic.com | 0 | — / — | 0 | [200] 2537 ms | active |
| `purchasing-ai` | yes | verify_jwt=true + admin.auth.getUser; pur_dashboard() and pur_ai_save run as the caller (D | 2 | api.anthropic.com | 0 | — / — | 0 | [200] 2994 ms | active |
| `reels-drive` | yes | verify_jwt=true; Bearer required; all DB as the caller via RLS + rd_* RPCs (role-checked i | 2 | www.googleapis.com, oauth2.googleapis.com, drive.google.com | 0 | — / — | 0 | [200] 3788 ms | active |
| `reels-worker` | no | verify_jwt=false; header x-rd-token (64 hex) validated by RPC rd_worker on every action (r | 6 | api.anthropic.com, <catalog image hosts> | 0 | — / — | 0 | [405] 3122 ms | active |
| `salla` | no | verify_jwt=false; webhook verified by HMAC-SHA256 or token strategy (Vault webhook_secret) | 3 | api.salla.dev, accounts.salla.sa, techana.io | 0 | — / — | 0 | [404] 2179 ms | OAuth/webhook paths only (404 on root) |
| `season-radar` | no | verify_jwt=false; x-push-secret constant-time vs si_radar_config().secret, else caller si_ | 3 | api.anthropic.com | 4 | 741 / 938 | 0 | [200] 2819 ms | active |
| `secretary` | no | JWT required (auth.getUser) + active salespeople/ops_staff; tools role-gated and executed  | 4 | api.anthropic.com | 7 | 1353 / 3469 | 0 | [200] 2849 ms | active |
| `send-push` | no | x-push-secret shared secret (Vault push_hook_secret via push_config RPC) for internal deli | 2 | <push-service endpoints stored per subscription (FCM/Mozilla/APNs)> | 118 | 1256 / 2450 | 0 | [200] 2758 ms | active |
| `site-check` | yes | verify_jwt=true; Bearer header required; all DB work as the caller via RPC customer_site_t | 1 | <customer store host from request> | 0 | — / — | 0 | [200] 2664 ms | active |
| `smsa` | no | verify_jwt=false; staff via caller RPCs mnt_smsa_reserve / mnt_smsa_label / smsa_admin_sta | 6 | ecomapis.smsaexpress.com, ecomapis-sandbox.azurewebsites.net | 0 | — / — | 0 | [200] 2813 ms | active |
| `stock-catalog` | no | verify_jwt = false. claim: Bearer must be a GitHub Actions OIDC JWT verified with jose aga | 7 | token.actions.githubusercontent.com | 6 | 805 / 1314 | 0 | [200] 2397 ms | active |
| `stock-mail` | no | verify_jwt = false. Hook lane: constant-time comparison of x-stock-mail-hook with hook_sec | 2 | smtp.gmail.com:465 | 4 | 8920 / 13395 | 0 | [200] 4593 ms | active |
| `transfer-reco` | no | verify_jwt = false. Constant-time comparison of x-stock-mail-hook with hook_secret from tr | 2 | smtp.gmail.com:465 | 109 | 5580 / 10103 | 0 | [405] 3749 ms | one-off job still deployed (mails a fixed recipient) |
| `tutorial-attach` | yes | verify_jwt = true at the gateway; the function itself does nothing. | 1 |  | 0 | — / — | 0 | [410] 1037 ms | retired stub (HTTP 410) |
| `video-agent` | no | verify_jwt = false. Header x-pva-token must be 64 hex chars (401 otherwise); every path ca | 4 | api.anthropic.com, (mkt_assets.url host) | 21 | 3581 / 11458 | 0 | [405] 3768 ms | active |
| `voice-order` | no | portal token or rep JWT resolved by RPC voice_order_context under the caller's identity (a | 2 | api.openai.com, api.anthropic.com | 0 | — / — | 0 | [200] 3246 ms | active |
| `wa-ai-connect` | yes | verify_jwt = true. As-user public.wa_ai_whoami() must return {allowed:true} (owner) → 403. | 1 | graph.facebook.com | 0 | — / — | 0 | [200] 2324 ms | active |
| `wa-ai-send` | yes | verify_jwt = true. The caller's token is forwarded to an as-user client and public.wa_ai_w | 1 | graph.facebook.com | 0 | — / — | 0 | [200] 2918 ms | active |
| `wa-ai-webhook` | no | verify_jwt = false (Meta cannot send a Supabase JWT). POST: HMAC-SHA256 of the raw body wi | 7 | graph.facebook.com, (Meta media CDN URL returned by Graph) | 0 | — / — | 0 | [405] 2366 ms | active |
| `wtb-google-info` | no | verify_jwt = false. Hook: constant-time comparison of x-cov-hook with hook_secret from wtb | 2 | places.googleapis.com, maps.app.goo.gl / goo.gl / g.co / g.page / goog | 0 | — / — | 0 | [200] 2831 ms | active |

Observations: 34 of 61 call `api.anthropic.com` through the shared DB-side AI gate; 17 rely on the gateway JWT check, 10 use shared `x-*-secret` headers for cron/webhook calls, the rest validate portal/display tokens inside; 5 functions return failures with HTTP 200; `order-read` and `hs-order-read` are near-duplicates; `season-radar` and `price-watch` share a copy-pasted research loop; shared helpers (`_shared/ai-gate.ts`, `ai.ts`) are byte-identical copies bundled into 11 functions. Details and per-action documentation: `appendix/edge_functions.md`, `data/edge_functions/*.md`.

## 6. Authentication endpoints (GoTrue)
`POST /auth/v1/token?grant_type=password|refresh_token`, `POST /auth/v1/logout`, `GET/PUT /auth/v1/user`, `POST /auth/v1/recover`, `POST /auth/v1/otp`, `POST /auth/v1/verify`, `GET /auth/v1/settings`, `GET /auth/v1/health`. Providers: email only; `disable_signup = false` at GoTrue but sign-ups are locked to pre-existing staff by a database trigger; SMS provider Twilio configured; confirmation links redirect to `https://techana-sales-demo.lovable.app` (allow-listed origin) rather than techana.io. 24 h: 42 POST (p95 9.8 s, max 35.6 s, 1 × 5xx) and 8 GET.

## 7. Storage
`/storage/v1/object/{public|sign|authenticated}/<bucket>/<path>`, list and upload endpoints. 35 buckets (`data/storage_buckets.json`): public `marketing` (567 MB), `reels` (7.47 GB, in-store videos), `brand-kit-vectors`, `hh-media`; 31 private with signed URLs (120 s – 30 days). 24 h: 2,289 GET (p95 0.59 s), 136 POST uploads (p95 1.4 s).

## 8. Realtime and GraphQL
Realtime: `/realtime/v1` reachable (health requires an API key) but no subscriptions or published tables — the app uses web push and polling (`nc_unread_count` every page). GraphQL: `/graphql/v1` responds but `pg_graphql` is not installed → non-functional endpoint.

## 9. Cloudflare Workers
`techana` (production, custom domain techana.io + www; modified 2026-11-09 08:46 UTC) and `techana-staging` (modified 2026-11-06). Both are 25 MB multipart bundles: TanStack Start / Nitro SSR, 360 route modules, assets served through Workers Assets. Server-side API surface inside the Worker: `/api/broadcast` and one `/_server` endpoint; everything else is page SSR. The staging bundle points at the staging Supabase project; the production bundle embeds the production URL and publishable key only (no service key found). Single-request probes: `/` 1.8 s (SSR, first hit), `/auth` 57 ms, `/p` 62 ms, unknown route 49 ms (SSR 200 with app shell).

## 10. Scheduled jobs
138 pg_cron jobs, all active, ≈ 17,496 executions/day: db function 133, edge-function via pg_net 2, matview refresh 1, sql 2. Minute-level: `erp-sync-tick`, `brand-kit-tick`, `task-board-tick`, `customer-identity-tick`, `sr-checks`, `stock-sheet-email`, `customer-identity-owner-logos`. Full table with runs/day and targets: `appendix/cron_jobs.md`.

## 11. Locationaty API inventory

| API | Endpoint | Method | Backend | Auth | Tables | Environment | Probe 2026-11-09 |
|---|---|---|---|---|---|---|---|
| Public market listing | `/rest/v1/market_items` | GET | PostgREST view (client price computed by `client_price()`) | anon | `items`, `vendors`, `settings` | prod project shared by both sites | 200, 0.19–0.89 s |
| Public suppliers | `/rest/v1/public_vendors` | GET | view | anon | `vendors` | same | 200, 0.19 s |
| Supplier data | `/rest/v1/vendors`, `/items`, `/requests`, `/settings` | GET/POST/PATCH/DELETE | tables + RLS + guard triggers | authenticated (own rows) / admin | same | same | anon → `[]` |
| Booking request | `/rest/v1/requests` | POST | trigger `prepare_request` + rate-limit trigger (10/10 min per item, 300/h) | anon insert allowed | `requests` | same | not exercised (write) |
| View counter | `/rest/v1/rpc/bump_views` | POST | SQL function | anon | `items` | same | not exercised (write) |
| Review flags / admin check | `/rest/v1/rpc/review_flags`, `/rpc/is_admin` | POST | SQL functions | anon | `settings`, `admins` | same | 200, 0.2 s |
| Photos | `/storage/v1/object/public/listing-photos/*` | GET/POST/DELETE | Storage (5 MB, images only) | public read / owner write | — | same | 400 on missing object, 0.97 s |
| Auth | `/auth/v1/token`, `signup`, `logout` | POST | GoTrue (email, confirmation on) | — | `auth.users` | same | settings 200 |
| Scraper | local Python → Google Places / vendor sites | — | `scraper/*.py` | API key (local) | writes JSON files only | developer machine | — |
| Deploy | GitHub Actions → `api.vercel.com` | — | `deploy_vercel.py` | `VERCEL_TOKEN` secret | — | CI | — |

## 12. Unused, duplicated, legacy, undocumented or potentially broken
* **Retired but deployed:** `mnt-import`, `data-import`, `tutorial-attach` (HTTP 410 stubs); `portal-banner-seed` (one-off seed with 1.1 MB base64 in source); `transfer-reco` (one-off report job).
* **Duplicated logic:** `order-read` ≈ `hs-order-read`; research loop in `season-radar` and `price-watch`; `sameSecret`/`research()` helpers copied across ~8 functions; `mkt/drive.ts` dead code bundled in `reels-drive`.
* **No caller found:** 83 RPC functions (list in `appendix/rpc_catalog.csv`, classification `no-known-caller`) — verify with 30 days of telemetry before quarantining; the 24 h window shows traffic on 193 functions in total.
* **Legacy tables still exposed:** `notifications` (superseded by `nc_inbox`), `sales` (documented as partial/unusable), `task_activity_legacy` (0 rows).
* **Undocumented / anomalies:** `expense_cost_centers` anon grant; GraphQL endpoint without the extension; `pg_net` in `public`; Supabase Auth redirect origin on the Lovable domain; OTP `test` action sends real messages without throttle; public buckets holding third-party images (`hh-media`, `marketing`).
* **Potentially broken:** none found at the HTTP level — every RPC name referenced by the production bundle exists in the database (source-level names were not cross-checked one by one); `couriers` returned 9 errors in 105 calls (8.6 %) in 24 h.

## 13. Coverage statement
Every API discovered appears in the catalogs: 2,022 RPC functions (`rpc_catalog.csv`), 368 table/view endpoints (`postgrest_tables.csv`), 61 Edge Functions (`edge_functions.md`), auth/storage/realtime/graphql endpoints (§6–8), 2 Workers (§9), 138 jobs (`cron_jobs.md`), Locationaty (§11). Report 02 states for each group whether it was tested, probed, measured from telemetry, or not tested.
