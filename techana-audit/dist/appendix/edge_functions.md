# Edge Functions — Techana Sales OS production (`jzrkwelrixjieytiqeex`), inspected 2026-11-09

Source read via the Supabase Management API (read-only). `verify_jwt` is the gateway setting; "auth" summarises the checks inside the code. Secret VALUES were never recorded.

| Function | verify_jwt | Methods | Actions | Auth (in code) | Tables read / written | RPCs | Buckets | External services | Side effects | Lines | Top concern |
|---|---|---|---:|---|---|---|---|---|---|---:|---|
| `ads-studio` | False | GET, POST, OPTIONS | 5 | verify_jwt=false; push/copy/snap_connect authorised by caller RPCs (ads_push_begin, ads_can_manage, ads_oauth_start); copy_week by x-push-se | 0 / 0 | 13 | <public buckets>, designs, reels-private | graph.facebook.com, accounts.snapchat.com, adsapi.snapchat.com, business-api.tiktok.com, api.anthropic.com, te | Creates paused campaigns, ad sets/squads/groups, media uploads, creatives and ads on Meta / Snapchat / TikTok (real adve | 1035 | Highest external blast radius (real ad accounts, OAuth tokens); mitigated by PAUSED creation. Main risks: long synchronous push, token in URL, partial-state cle |
| `agent-chat` | True | POST, OPTIONS | 10 | verify_jwt + auth.getUser; salespeople/ops_staff identity; agent access via user-scoped RPC ai_chat_contacts; business data read with user-s | 34 / 7 | 25 | ai-files, ai-reports | api.anthropic.com | Stores datasets (up to 5000 rows each, incl. customer/financial data) in ai_datasets; Generates and stores Excel reports | 3075 | Largest function: dataset workbench + Excel engine + file parsing + legacy tools; user-scoped business reads; service-role bookkeeping; cleanup cron via secret. |
| `ai-designer` | False | POST | 2 | x-push-secret shared secret (Vault push_hook_secret via dsn_config RPC); pg_cron + self-invocation only; no JWT path; service-role client | 1 / 0 | 6 | designs | api.anthropic.com, unpkg.com, <asset_base_url host (app fonts/logos)>, <approved product image URLs>, <SUPABAS | Writes prepared and rendered PNGs to the private designs bucket; Records design outcomes/QC via dsn_job_result and dsn_p | 1345 | Secret-gated internal renderer with self-chaining (hop cap 80); external runtime deps (unpkg wasm, app-hosted fonts); deterministic + AI QC. |
| `ai-order` | True | POST, OPTIONS | 1 | verify_jwt + auth.getUser; active salespeople or ops_staff row required (403); per-isolate 20/min/user rate limit; service-role client | 3 / 0 | 3 |  | api.anthropic.com | No business writes; AI usage recorded in the ai-gate ledger (ai_api_record) | 200 | Haiku-based suggestion engine; gated by ai-gate; catalog not filtered by active flag; soft-fail 200 responses. |
| `brains-sync` | False | POST, OPTIONS | 1 | x-push-secret (Vault push_hook_secret via brains_config) OR JWT with salespeople.role in manager/admin; service-role DB client | 1 / 2 | 2 |  | <brains_base_url from Vault, e.g. brains.techana.net.sa:8443> | Writes staging rows to brains_raw; brains_apply() updates production customer/product data; Inserts/updates brains_sync_ | 130 | Read-only against Brains, write into staging + brains_apply(). Missing 405 check and a null-deref in the error path. |
| `brand-kit` | False | POST | 5 | verify_jwt=false; x-push-secret constant-time vs bk_config().secret (schedule only, no user path); service role for all bk_* RPCs and storag | 0 / 0 | 13 | brand-kit-vectors, marketing | api.anthropic.com, en.wikipedia.org, commons.wikimedia.org, web.archive.org, <brand websites and image CDNs> | Downloads third-party images and stores them in the PUBLIC `marketing` / `brand-kit-vectors` buckets.; Writes brand prof | 888 | Scheduled, secret-gated collector with careful verification; watch image licensing and redirect-based SSRF. |
| `catalog-files` | False | GET, POST, PUT, OPTIONS | 5 | verify_jwt=false; renderer actions need header x-cat-token validated by RPC cat_token_check (one brand, 4h); publish needs caller JWT (RLS o | 4 / 2 | 4 | catalogs, marketing |  | Writes rendered files into the private `catalogs` bucket (renderer token).; Copies the catalog PDF/cover into the public | 210 | Token-scoped renderer API plus a manager-only publish step; authorization delegated to RPC/RLS. Main concerns: raw error leakage, non-transactional publish, com |
| `cert-verify` | False | GET, OPTIONS | 2 | verify_jwt = false. The token lookup is public by design (the token is a 20-hex random secret printed on the certificate, never its number). | 0 / 0 | 3 | partner-branding |  | None (read-only) | 76 | Smallest exposure of the public endpoints; returns only data already printed on the certificate. Concerns: Public, unauthenticated endpoint with no rate limitin |
| `collection-receipt-read` | True | POST, OPTIONS | 1 | verify_jwt = true (gateway checks the JWT). The function additionally validates the bearer with admin.auth.getUser() (401 when invalid). Aut | 0 / 0 | 10 | documents | api.anthropic.com | Writes AI read results / errors to private.rcpt_reads via receipt_read_store; Anthropic API spend (one call per new rece | 1037 | Owner-only receipt reading; authorization and quotas live in receipt_read_claim. Shared ai.ts/ai-gate.ts copies are byte-identical across functions (md5 verifie |
| `couriers` | False | POST, OPTIONS | 11 | verify_jwt = false. Hook lane: constant-time comparison of header x-couriers-hook with hook_secret returned by aramex_config() (service role | 0 / 0 | 11 | logistics | ws.aramex.net, ws.sbx.aramex.net, *.aramex.net / *.aramex.com, ecomapis.smsaexpress.com, ecomapis-sandbox.azur | Creates real Aramex shipments (billable airway bills) and prints labels; Uploads label PDFs to the logistics bucket; Rec | 1342 | Largest side-effect surface in the batch (real courier bookings). Credentials never read from env; everything comes from aramex_config() in Vault. Concerns: If  |
| `coverage-locate` | False | POST, OPTIONS, (any — unchecked) | 1 | verify_jwt = false. Hook: constant-time comparison of x-cov-hook with hook_secret from cov_job('config'). Otherwise: Bearer → admin.auth.get | 1 / 0 | 3 |  | places.googleapis.com, maps.app.goo.gl / goo.gl / g.co / g.page / google.* / maps.google.* / consent.google.*  | Google Places API spend (budgeted per day/total via cov_job 'budget'); Writes customer location statuses, candidates, de | 590 | Careful Google budget handling; only shop name + city are sent to Google. Concerns: Module-level mutable state (stats, googleOff) is shared by concurrent reques |
| `creative-ai` | True | POST, OPTIONS | 5 | verify_jwt=true + admin.auth.getUser; all cr_ai_* RPCs and cr_assets read run as the caller (DB decides roles + rate limit); service role on | 1 / 0 | 8 | <cr_assets.bucket> | api.anthropic.com | Creates and finishes `cr_ai_runs` rows (via RPC) with model output, usage and sources.; Saves trend rows (`cr_trends_sav | 683 | Largest AI orchestrator; permissions and rate limits are in the database. Top risk: unbounded run time for web-search agents. |
| `customer-identity` | False | POST, OPTIONS | 6 | verify_jwt = false. Push lane: constant-time comparison of x-push-secret with mwi_config().secret (service role); 403 on mismatch. Reviewer  | 0 / 0 | 18 | customer-web-logos, partner-branding | api.anthropic.com, (arbitrary public websites) | Outbound crawling of third-party public pages and image downloads; Writes pictures to customer-web-logos and approved lo | 1507 | Nothing is attached without a reviewer (web identities) or Abdullah's own queue (owner logos). Research profiles keep only traceable URLs. Concerns: SSRF surfac |
| `data-import` | False | ANY | 1 | none (public); stub has no logic | 0 / 0 | 0 |  |  | None | 7 | Retired 2026-10-17; permanent 410 stub; publicly reachable but inert; safe to delete. |
| `display-worker` | False | POST | 2 | verify_jwt = false. Header x-dv-token must be 64 hex (401); dv_worker validates it (SQLSTATE 28000 → 401, 42501 → 403). Service-role client  | 0 / 0 | 1 | reels |  | DB writes via dv_worker; Issues signed upload URLs into the reels bucket | 62 | Sibling of video-agent (same token pattern, no AI). Concerns: Minimal and well-scoped; the only risk is the strength of the one-time token lifecycle inside dv_w |
| `erp-audit` | False | POST | 10 | x-push-secret shared secret (Vault push_hook_secret via erp_audit_config RPC); internal/pg_net only; no JWT path; service-role client | 0 / 0 | 3 |  | <ERP_BASE_URL host (Frappe/ERPNext)> | Writes audit runs/doctypes/fields/documents into the erp_audit schema via erp_audit_ingest; Read-only traffic against th | 430 | Safe-by-construction read-only ERP probe; writes only to erp_audit schema via RPC; secret-gated, no JWT path. |
| `expense-ocr` | True | POST, OPTIONS | 1 | verify_jwt + auth.getUser; ownership/editability decided by RPC exp_ocr_target; service-role client for storage and the final update | 1 / 1 | 4 | expenses | api.anthropic.com | Updates expenses.ocr / ocr_at; Anthropic opus call per request (cost) | 210 | Owner-gated receipt OCR; suggestions only; soft 200 error responses. |
| `finance-ai` | False | POST, OPTIONS | 4 | verify_jwt=false; x-push-secret constant-time vs fin_ai_config().secret (schedule), else admin.auth.getUser + caller fin_whoami().finance; s | 0 / 0 | 11 |  | api.anthropic.com | Records every analysis (status ok/refused/error) with token counts and USD cost via `fin_ai_save`.; Updates AI provider  | 270 | Well-controlled finance AI with DB-side budget, caching and a provider circuit breaker; low risk. |
| `frappe-invoice` | False | POST, OPTIONS | 8 | verify_jwt=false; staff via caller RPCs frappe_staff_ticket / frappe_admin_state / frappe_recon_access; portal via link token + anon RPC por | 0 / 0 | 6 |  | <Frappe/ERPNext host from Vault> | Writes mirrored customers/invoices, QR check results, discovery/test reports and sync status through `frappe_job` (sync, | 1086 | Well-guarded read-only Frappe bridge with double ownership checks and redaction; main concerns are synchronous long syncs and the isUser heuristic. |
| `fv-photo` | True | POST, OPTIONS | 2 | verify_jwt + auth.getUser; active salespeople row required; own photos only unless manager/admin; sweep management-only; service-role client | 3 / 0 | 4 | visits | api.anthropic.com | Writes AI status/result per photo via fv_photo_ai_result (may change the visit's evidence status in DB); Anthropic calls | 220 | Small haiku vision classifier for visit photos; management sweep; RLS-like scoping done in code via salesperson_id. |
| `headhunter` | False | POST, OPTIONS | 8 | x-push-secret (Vault push_hook_secret via hh_config) OR JWT manager/admin; service-role client | 6 / 2 | 21 | hh-media | places.googleapis.com, api.anthropic.com, maps.yango.com, instagram.com, snapchat.com, <lead websites and imag | Creates/updates leads, searches, evidence and research results (hh_* RPCs); Stores scraped third-party photos/logos in t | 943 | Budgeted, time-boxed lead pipeline with Google Places + Claude web research + no-AI scrapers; public media bucket and UA-spoofed scraping are the main risks. |
| `hf-designs` | False | POST | 1 | verify_jwt = false. Constant-time comparison of x-hfd-hook with hook_secret returned by hfd_job('config', {job_id}) (service role, Vault); 4 | 0 / 0 | 1 | designs | (job.scene_url host — Higgsfield-hosted scene), techana.io (asset_base_url, configurable), unpkg.com, deno.lan | Uploads rendered designs to the designs bucket; Writes job results via hfd_job | 498 | Words are real text (never generated pixels) so model names and Arabic are spelled right; BIDI-unsafe lines are skipped. Concerns: Runtime supply-chain dependen |
| `hs-order-read` | True | POST, OPTIONS | 1 | verify_jwt=true + admin.auth.getUser; RPC hs_capture_target must allow (creator, draft); service role for storage + update | 0 / 1 | 4 | ops-docs | api.anthropic.com | Updates `hs_order_captures` with the AI suggestion and status `read`.; Sends the uploaded order files (images/PDF) to An | 145 | Thin AI OCR step for warehouse order captures; permission via RPC. Concerns: 200-on-error, unbounded file sizes, duplication with order-read. |
| `launch-ai` | True | POST, OPTIONS | 1 | verify_jwt = true. The function also validates the bearer with admin.auth.getUser() (401). The campaign is read and saved AS THE CALLER thro | 0 / 0 | 5 |  | api.anthropic.com | Writes the generated kit to the campaign (launch_ai_save); Anthropic spend (one call); Nothing reaches a customer | 519 | Small, well-refereed copywriting helper; writes as the caller, so DB RLS/RPC rules govern access. Concerns: No request timeout on the SDK call — the SDK default |
| `market-intel` | False | POST, OPTIONS | 5 | x-push-secret (Vault push_hook_secret via ai_market_config) OR JWT manager/admin; ai_probe and continue secret-only; service-role client | 4 / 4 | 22 | price-reports | api.anthropic.com, <SUPABASE_URL>/functions/v1/market-intel (self) | Appends market price observations and research logs; Upserts competitor events and product discoveries; Writes run rows  | 609 | Chunked web-research agents with circuit breaker and gate; writes observations/events/discoveries + Excel; stale xlsx dependency; no 405. |
| `mkt` | False | GET, POST, OPTIONS | 5 | zip: share token only (validated by mkt_public RPC); import/drive_*: x-mkt-secret shared secret (Vault mkt_import_secret via mkt_secret RPC) | 5 / 3 | 3 |  | www.googleapis.com, oauth2.googleapis.com, <asset image URLs from mkt_public/mkt_assets> | Creates folders and uploads/copies files in a Google shared drive; Updates mkt_items / mkt_assets / mkt_settings sync me | 520 | Public token zip + internal secret-gated Drive mirror. Service-account key in GOOGLE_SA_JSON. No rate limiting on the public action. |
| `mnt-import` | True | ANY | 1 | verify_jwt only (gateway); function body has no auth and no logic | 0 / 0 | 0 |  |  | None | 2 | Retired 2026-10-02; permanent 410 stub; safe to delete. |
| `opp-message` | True | POST, OPTIONS | 3 | verify_jwt=true + admin.auth.getUser; opportunity read + draft/media RPCs run as the caller (RLS); build_profile allows self or salespeople. | 9 / 1 | 5 |  | api.anthropic.com, <https image host from opp_wa_media_url> | Creates an `opp_message_drafts` row through `opp_draft_create` for every generated message.; Upserts `opp_style_profiles | 487 | Draft-only WhatsApp helper; sends only to Anthropic, never to customers. Watch privacy of example messages and the untimed image proxy. |
| `order-read` | True | POST, OPTIONS | 1 | verify_jwt=true + admin.auth.getUser; caller must be an active salespeople or ops_staff row (service-role lookup) | 2 / 0 | 3 |  | api.anthropic.com | None in the database; sends the uploaded files to Anthropic; AI usage recorded via the gate. | 235 | Stateless multimodal order OCR for staff; low risk. Duplication with hs-order-read and 200-on-error are the main notes. |
| `otp-send` | False | POST, OPTIONS | 2 | verify_jwt = false. send: constant-time comparison of x-otp-secret with hook_secret from otp_provider_config() (service role, Vault); 401 on | 0 / 0 | 5 |  | el.cloud.unifonic.com, api.taqnyat.sa, www.msegat.com, api.twilio.com, graph.facebook.com | Sends SMS / WhatsApp messages to customers (billable); Writes dispatch results and test results via RPC | 305 | Clean secret handling (constant-time compare, redaction). Pure request builders in logic.ts. Concerns: Graph API version v21.0 here vs v23.0 in the wa-ai-* func |
| `partner-counts` | False | POST, OPTIONS | 4 | link token validated by RPCs (partner_count_video_target / staff_count_video_view) or staff JWT via user-scoped RPC partner_count_video_view | 0 / 0 | 12 | partner-count-videos | api.anthropic.com | Issues signed upload/view URLs for private recordings; Writes AI review results (status/summary/segments); Deletes video | 300 | Token/RPC-gated storage helper + background opus vision review; cron retry/purge; expired-token tolerance on review. |
| `partner-display` | False | POST, OPTIONS | 2 | store-staff link token validated by service-role RPCs (partner_display_svc_begin / partner_display_svc_photo_path); no JWT path | 0 / 0 | 7 | partner-display | api.anthropic.com | Stores display photos in a private bucket; Writes attempt/result rows through RPCs (verdict decided in DB); Anthropic vi | 380 | Multipart photo intake + opus vision review; DB decides verdict. Size limit documented but not enforced; client MIME trusted. |
| `partner-insights` | False | POST, OPTIONS | 1 | caller JWT required; data read via user-scoped RPCs partner_intelligence/customer_brief (RLS decides); service role only for cache/model set | 2 / 1 | 5 |  | api.anthropic.com | Upserts the cached summary row in partner_ai_summaries; Anthropic calls (1–2 per uncached request) | 440 | User-scoped data reads, service-role cache, number-grounding verifier, opus default. |
| `partner-rewards` | False | POST, OPTIONS | 1 | portal token validated by service-role RPC partner_reward_invoice_attach (token, consent, ownership, sale state); no JWT path | 0 / 0 | 5 | partner-evidence | api.anthropic.com, deno.land (module import) | Stores unredacted invoice photos (end-customer PII) in a private bucket; Stores a redacted copy; Writes OCR result that  | 330 | Portal-token invoice OCR + redaction; PII at rest in private bucket; memory-heavy base64 path. |
| `portal-banner-seed` | False | POST, OPTIONS | 1 | verify_jwt=false; admin.auth.getUser + salespeople.role in {manager, admin} (active); service role for storage + upsert | 1 / 1 | 0 | marketing |  | Uploads one public image to the `marketing` bucket.; Creates an APPROVED portal banner (`cr_banners`) linking to a hard- | 937 | Idempotent manager-only seed with embedded artwork; recommend deleting after use. |
| `portal-media` | False | POST, OPTIONS | 10 | portal link token only (anon-key RPC portal_media for products; service-role RPCs portal_media_ctx / mis_media_ctx for customer context); pr | 2 / 2 | 9 | partner-branding | api.anthropic.com, <approved asset image URLs from portal_media> | Uploads customer logos / identity PNGs to partner-branding; Inserts partner_logos versions and partner_events analytics; | 615 | Portal token media server + identity studio; anon-key RPC for product access; quotas via partner_events; several AI vision helpers. |
| `portal-transfer-read` | False | POST, OPTIONS | 1 | verify_jwt=false; portal link token + claim id checked by RPC portal_transfer_ai_target (service role); service role for storage download an | 0 / 0 | 5 | documents | api.anthropic.com | Creates a bank-payment claim in state submitted / needs_amount through `portal_transfer_ai_submit` (financial workflow i | 215 | Portal OCR for payment proofs; writes a submitted claim for accountants. Low risk; monitoring hampered by 200-on-error. |
| `price-check` | False | POST | 1 | verify_jwt = false. Constant-time comparison of x-stock-mail-hook with hook_secret from price_check_job('config') (service role, Vault — the | 0 / 0 | 1 | stock-sheets | smtp.gmail.com:465 | Sends two emails (ar/en) with workbooks containing customer names, sold prices, usual prices and unit costs; Uploads the | 573 | Pure audit and workbook builders (audit.ts, sheet.ts); the function only orchestrates and mails. Concerns: CPU/time risk: the audit runs over every 2026 sale li |
| `price-watch` | False | POST, OPTIONS | 3 | verify_jwt=false; x-push-secret constant-time vs cw_config().secret, else caller si_whoami().finance must be true; service role for cw_* RPC | 0 / 0 | 9 |  | api.anthropic.com | Creates `cw_runs` rows and ingests competitor prices / new competitor products (`cw_ingest`).; Spends Anthropic tokens a | 385 | Secret/role-gated background price research with strict URL verification; low risk, duplicated research code. |
| `product-assistant` | False | POST, OPTIONS | 11 | verify_jwt=false; portal/staff link token resolved by service-role RPCs (pa_ai_context*, pa_ai_candidates, *_pa_alternatives, pa_report_atta | 1 / 0 | 14 | pa-reports | api.anthropic.com, <product image hosts from DB> | Logs every interaction via `pa_ai_log` (repeated unknowns surface to marketing as «معلومة مطلوبة» through a daily job).; | 1238 | Customer-facing AI with strong grounding and rate limits; highest exposure of the batch. Watch SDK drift and pre-check uploads. |
| `product-expert` | False | POST, OPTIONS | 1 | verify_jwt = false (no login in the portal). The link token (16–128 chars) is resolved by public.px_context under the service role; SQLSTATE | 0 / 0 | 12 |  | api.anthropic.com | Saves conversation turns (px_save_turn); Anthropic spend (free questions, photo reading); Order drafts only — nothing is | 4161 | Deterministic-first design; AI only for free questions/photos with claimsCheck(). Shares logic with product-assistant and the Order Intelligence resolver (order |
| `promote-earn` | False | POST, OPTIONS | 4 | verify_jwt = false. cron: constant-time comparison of x-hook-secret with pe_hook_secret() (service role, Vault). Other actions: portal/staff | 0 / 0 | 17 | pe-proofs | www.tiktok.com, vm.tiktok.com / vt.tiktok.com, api.anthropic.com, (own Supabase storage signed URL) | Storage writes (via signed upload), deletes of invalid files and purge of expired proofs; DB writes of link / AI / media | 1073 | Screenshot AI is advisory only; the database decides and auto-approval is off by default. Concerns: cron has no time budget: many due submissions × (8 s link +  |
| `purchasing-ai` | True | POST, OPTIONS | 2 | verify_jwt=true + admin.auth.getUser; pur_dashboard() and pur_ai_save run as the caller (DB restricts to the two purchasing viewers); servic | 0 / 0 | 5 |  | api.anthropic.com | Saves every brief/answer via `pur_ai_save`.; Sends supplier balances, payments, shipments, orders and reorder suggestion | 320 | Small, well-scoped AI assistant for two users; sensitive financial prompt content is the only notable point. |
| `reels-drive` | True | POST, OPTIONS | 2 | verify_jwt=true; Bearer required; all DB as the caller via RLS + rd_* RPCs (role-checked in DB); service role only for ai_config | 1 / 0 | 7 |  | www.googleapis.com, oauth2.googleapis.com, drive.google.com, drive.usercontent.google.com, api.anthropic.com,  | Registers Drive files on the import (`rd_import_register`) and records AI analysis (`rd_record_analysis`) as the caller. | 859 | Caller-scoped Drive import + two-step AI product identification; concerns are dead bundled code, 200-on-error and untimed Drive calls. |
| `reels-worker` | False | POST | 6 | verify_jwt=false; header x-rd-token (64 hex) validated by RPC rd_worker on every action (runs as the job's owner); service role for RPCs, st | 0 / 0 | 4 | marketing, reels | api.anthropic.com, <catalog image hosts> | Job state changes (stage/pass/analysis/finish…) through `rd_worker` as the job owner.; Grants signed upload URLs into `r | 484 | Token-authenticated worker API for the Drive import runner; DB enforces scope. Watch body size and unbounded AI duration. |
| `salla` | False | GET, POST | 3 | verify_jwt=false; webhook verified by HMAC-SHA256 or token strategy (Vault webhook_secret); callback by one-time state (salla_claim_take); s | 0 / 0 | 10 |  | api.salla.dev, accounts.salla.sa, techana.io | Stores/refreshes merchant OAuth tokens (Vault) and store info.; Writes partner stock quantities (`salla_sync_done`) that | 405 | Secret-gated integration with Salla; read-only toward Salla, writes stock rows. Main gap: missing fetch timeouts. |
| `season-radar` | False | POST, OPTIONS | 3 | verify_jwt=false; x-push-secret constant-time vs si_radar_config().secret, else caller si_whoami must be role mgmt with can_decide; service  | 0 / 0 | 8 |  | api.anthropic.com | Creates `si_radar_runs` rows and ingests findings (which trigger notification routing inside the database).; Spends Anth | 375 | Secret/role-gated background web-research job with strong source verification; low risk, some code duplication. |
| `secretary` | False | POST, OPTIONS | 4 | JWT required (auth.getUser) + active salespeople/ops_staff; tools role-gated and executed with user-scoped client (RLS); manager preview/own | 18 / 3 | 48 |  | api.anthropic.com | Creates reminders (sec_reminder_save), personal tasks, follow-ups and contact notes when the user asks; Assigns tasks to | 1648 | RLS-first assistant with role-gated tools, replay idempotency, manager preview; limited explicit writes; streaming NDJSON; shares daily limit setting with agent |
| `send-push` | False | POST, OPTIONS | 2 | x-push-secret shared secret (Vault push_hook_secret via push_config RPC) for internal delivery; otherwise any valid Supabase JWT (test push  | 2 / 2 | 1 |  | <push-service endpoints stored per subscription (FCM/Mozilla/APNs)> | Sends push notifications to staff/customer devices; Deletes dead subscriptions (404/410) from push_subscriptions / porta | 150 | Small, focused function. Dual-mode auth (DB shared secret vs user JWT). Deletes gone subscriptions. Portal ids ignored when staff ids are also present. |
| `site-check` | True | POST, OPTIONS | 1 | verify_jwt=true; Bearer header required; all DB work as the caller via RPC customer_site_targets / customer_site_save (no service role) | 0 / 0 | 2 |  | <customer store host from request> | Writes one site-check record through `customer_site_save`.; Generates outbound crawl traffic against third-party stores  | 655 | Caller-scoped store crawler with no service role; main risks are SSRF-by-DNS and crawl politeness on third-party sites. |
| `smsa` | False | POST, OPTIONS | 6 | verify_jwt=false; staff via caller RPCs mnt_smsa_reserve / mnt_smsa_label / smsa_admin_state; portal via link token + anon RPCs portal_mnt_s | 0 / 0 | 7 | maintenance | ecomapis.smsaexpress.com, ecomapis-sandbox.azurewebsites.net | Books real SMSA airway bills (billable shipments) for maintenance requests/cases, both directions.; Stores label PDFs in | 700 | Carefully guarded shipping integration (DB reservation, no create retries, key redaction); main risk is the synchronous track_all loop and its novelty (v1). |
| `stock-catalog` | False | GET, POST, PUT, OPTIONS | 7 | verify_jwt = false. claim: Bearer must be a GitHub Actions OIDC JWT verified with jose against https://token.actions.githubusercontent.com J | 0 / 0 | 7 | catalogs | token.actions.githubusercontent.com | Storage uploads of rendered catalogs (≤ 45 MB each); Version registration / release via RPC; Issues public 2-minute sign | 166 | Good example of OIDC-based CI authentication without storing a DB secret in GitHub. Concerns: Repository and workflow identity are hard-coded (already moved onc |
| `stock-mail` | False | POST, OPTIONS | 2 | verify_jwt = false. Hook lane: constant-time comparison of x-stock-mail-hook with hook_secret from stock_mail_job('config') (service role, V | 0 / 0 | 3 | stock-sheets | smtp.gmail.com:465 | Sends email with the full stock sheet attached to the run's recipients; Uploads sheets and creates 30-day signed downloa | 451 | Management download path builds the sheet on demand (heavy); nightly mail body comes from inv_mail_job when available. Concerns: A 30-day signed link to the com |
| `transfer-reco` | False | POST | 2 | verify_jwt = false. Constant-time comparison of x-stock-mail-hook with hook_secret from transfer_reco_job('config') (service role, Vault); 4 | 0 / 0 | 1 | stock-sheets | smtp.gmail.com:465 | Sends an email with the recommendation workbook attached; Uploads the workbook; Records built/sent/failed status | 444 | Guarded against resends by mail status; pure workbook builder in sheet.ts. Concerns: One-off / campaign-style function: the email text hard-codes 'Dear Mahmoud' |
| `tutorial-attach` | True | (any) | 1 | verify_jwt = true at the gateway; the function itself does nothing. | 0 / 0 | 0 |  |  | None | 2 | Candidate for removal. Concerns: Dead function still deployed (version 2); delete it to shrink the attack/maintenance surface and the function list. / Deployed  |
| `video-agent` | False | POST | 4 | verify_jwt = false. Header x-pva-token must be 64 hex chars (401 otherwise); every path calls pva_worker first, which validates the token (S | 3 / 0 | 4 | reels, reels-private | api.anthropic.com, (mkt_assets.url host) | Writes run progress / candidates via pva_worker; Issues signed upload URLs (runner writes videos into reels / reels-priv | 774 | Token-authenticated worker API; all authorization in pva_worker. logic.ts is pure (dedupe keys, quality gate, prompts). Concerns: Request body can be very large |
| `voice-order` | False | POST, OPTIONS | 2 | portal token or rep JWT resolved by RPC voice_order_context under the caller's identity (anon-key client); service role for catalog, quotes, | 1 / 0 | 7 | voice-orders | api.openai.com, api.anthropic.com | Stores customer voice recordings in bucket voice-orders (when store_audio); Writes an audit row (transcript + interpreta | 945 | Preview-only voice ordering; dual AI vendors (OpenAI STT + Anthropic); strict resolver; audio retention by partner policy. |
| `wa-ai-connect` | True | POST, OPTIONS | 1 | verify_jwt = true. As-user public.wa_ai_whoami() must return {allowed:true} (owner) → 403. App id / app secret / verify token are read from  | 0 / 0 | 5 |  | graph.facebook.com | Changes the Meta APP-LEVEL webhook subscription for whatsapp_business_account (callback URL + fields) — affects every WA | 168 | Clean secret handling: the one-time code is exchanged server-side and the token goes straight to Vault. Concerns: Step 3 overwrites the app's global WhatsApp we |
| `wa-ai-send` | True | POST, OPTIONS | 1 | verify_jwt = true. The caller's token is forwarded to an as-user client and public.wa_ai_whoami() must return {allowed:true} (the WhatsApp A | 0 / 0 | 4 | wa-ai | graph.facebook.com | Sends WhatsApp messages to customers (up to 400 per call); Uploads statement PDFs to Meta; Records submission results pe | 134 | All eligibility decisions are in wa_ai_srv_send_claim; the function only transports. Concerns: No timeouts on Graph calls and up to 400 sequential sends per inv |
| `wa-ai-webhook` | False | GET, POST | 7 | verify_jwt = false (Meta cannot send a Supabase JWT). POST: HMAC-SHA256 of the raw body with the app secret must equal X-Hub-Signature-256 ( | 0 / 0 | 9 | wa-ai | graph.facebook.com, (Meta media CDN URL returned by Graph) | Ingests customer WhatsApp messages (bodies, media ids) and derived signals into the DB; Downloads media into the wa-ai b | 540 | Allowlist-first design: non-allowlisted messages are counted only (no body, no number). Signature verified over the raw body. Concerns: Edge secrets override Va |
| `wtb-google-info` | False | POST, OPTIONS, (any — unchecked) | 2 | verify_jwt = false. Hook: constant-time comparison of x-cov-hook with hook_secret from wtb_google_job('config'). Otherwise Bearer → admin.au | 1 / 0 | 1 |  | places.googleapis.com, maps.app.goo.gl / goo.gl / g.co / g.page / google.* / consent.google.* / maps.apple.com | Google Places spend (search + details + photo media, budgeted); Writes branch Google info incl. review texts, author nam | 667 | Shares the Google budget with coverage-locate; only name + district + city are sent to Google. Concerns: 'probe' is debugging code left in production: it spends |

## Actions per function


### `ads-studio`

- `push {campaign_id, platform: meta|snap|tiktok}` — Management login → `ads_push_begin` as caller (creates the push row) → `ads_push_config` (campaign, platform keys, today) → platform-specific chain → `ads_push_finish` (status paused_created / partial
- `copy {campaign_id}` — Management (`ads_can_manage` === true) → `ads_copy_config(campaign)` → Claude COPY_SCHEMA (headline_ar, primary_ar, snap_headline_ar, tiktok_text_ar, cta, variants) → clamps to platform limits → `ads_
- `copy_week (+ x-push-secret)` — Sunday job (`private.ads_weekly`): secret compared with `ads_copy_config` secret → background `writeCopy(null)` for up to 12 new drafts → 202.
- `snap_connect` — Management → `ads_oauth_start('snap')` as caller → returns the Snapchat authorize URL (scope `snapchat-marketing-api`, redirect `<function url>?cb=snap`).
- `GET ?cb=snap&code&state` — Snapchat redirect: `state` (48 hex) consumed by `ads_oauth_take`; code exchanged at accounts.snapchat.com with client id/secret from `ads_snap_keys`; refresh token stored by `ads_secret_store`; browse
- RPCs: ads_can_manage, ads_copy_config, ads_copy_store, ads_oauth_start, ads_oauth_take, ads_push_begin, ads_push_config, ads_push_finish, ads_secret_store, ads_snap_keys, ai_api_record, ai_config, ai_gate
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `agent-chat`

- `health` — No auth: `{ok:true, has_key, workbench:true}`.
- `cleanup` — `x-push-secret` (push_config): expire files/reports past `expires_at`/deleted (remove storage objects, mark rows), delete `ai_chat_runs` older than 2 days.
- `file_register` — `{path, name?, thread_id?, agent?}` for an object the user uploaded under `ai-files/<uid>/…`: validate (type/size/magic bytes/macros/zip bomb/encrypted PDF), parse sheets/docx/txt, profile, store pars
- `report_regenerate` — `{report_id}` (own report): rebuild every sheet from its stored spec with current data and store a new `ai_reports` row + xlsx.
- `chat (default)` — `{agent, message?, file_ids?≤5, thread_id?, request_id?}` → permission via `ai_chat_contacts`, thread handling, replay by request_id, daily limit, Claude loop (≤12 steps, 125 s) with workbench + legac
- `tool: build_dataset` — Run a builder: customer_sales_change, customer_products, product_sales, balances, salesperson_kpis, inventory, opportunities, customer_interest, findings, market_prices, purchase_recommendations, prod
- `tool: transform_dataset` — ops: filter, sort, limit, select, drop, rename, dedupe, compute, group, join (incl. collapse), match_products, match_customers, annotate, customer_opportunities.
- `tool: get_dataset_rows / inspect_file / file_to_dataset / read_file` — Read dataset rows (≤50), profile a sheet, turn a sheet into a dataset, read PDF/Word/text/image (PDF/image returned as content blocks).
- `tool: create_excel_report / suggest_next` — Build an .xlsx (≤6 sheets, ≤30k rows, split_by, exceptions sheet, AI notes) into `ai-reports`; propose next-step buttons.
- `legacy tools` — search_customers, customer_brief, customer_statement, receivables_overview, list_findings, list_opportunities, search_products, product_sales, sales_kpi, maintenance_summary, data_health, agent_status
- Tables read: ai_agent_runs, ai_agents, ai_approvals, ai_chat_messages, ai_chat_runs, ai_chat_threads, ai_data_sources, ai_datasets, ai_files, ai_findings, ai_reports, ai_settings, competitor_events, customer_group_summary, customer_intel_profiles, customer_receipts, customers, item_transactions, market_price_observations, market_price_stats, marketing_recommendations, ops_staff, orders, payments, product_discoveries, product_quality, products, purchase_recommendations, receivables, sales_opportunities, sales_targets, salespeople, supplier_claims, supplier_scorecards; written: ai_activity_log, ai_chat_messages, ai_chat_runs, ai_chat_threads, ai_datasets, ai_files, ai_reports
- RPCs: ai_api_record, ai_chat_contacts, ai_config, ai_decision_center, ai_ds_balances, ai_ds_customer_products, ai_ds_customer_sales, ai_ds_inventory, ai_ds_product_sales, ai_ds_salesperson_kpis, ai_executive_brief, ai_gate, ai_match_customers, ai_match_products, ci_rows, customer_brief, customer_statement, mnt_dashboard, mnt_quality, push_config, receivables_aging, sales_kpi, salesperson_product_catalog, stock_by_warehouse, stock_levels
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config), vault:push_hook_secret (via push_config)

### `ai-designer`

- `work` — Claim one planned design; prep stage (first use of a photo → `dsn_prep_save`, requeue) or render stage (copy → SVG → PNG → upload → QC → `dsn_job_result`); then self-invoke with `hop+1` while not idle
- `peek` — Internal visual check: `{id, w?, h?}` → small JPEG preview (base64) of a rendered design.
- Tables read: dsn_designs; written: —
- RPCs: ai_api_record, ai_gate, dsn_claim, dsn_config, dsn_job_result, dsn_prep_save
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, vault:push_hook_secret (via dsn_config), vault:api_key = Anthropic key (via dsn_config)

### `ai-order`

- `(default)` — Resolve `items[]` (max 40) against the catalog with Claude; returns normalized text, productId, qty, alternatives per item.
- Tables read: ops_staff, products, salespeople; written: —
- RPCs: ai_api_record, ai_config, ai_gate
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `brains-sync`

- `(default) sync` — Fetch both Brains endpoints, upsert rows into brains_raw in batches of 500, run brains_apply(), log the run.
- Tables read: salespeople; written: brains_raw, brains_sync_runs
- RPCs: brains_apply, brains_config
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, vault:brains_base_url, vault:brains_auth_header, vault:brains_auth_value, vault:push_hook_secret

### `brand-kit`

- `POST {} + x-push-secret` — `bk_config().secret` check → `bk_next(null)` → `{kind:'idle'}` → 200, else 202 `{ok, kind, brand}` and `step()` runs: research | scan | download | classify, ending with `bk_step_done` (next stage + lo
- `stage research` — Claude web search (max_uses 8, ≤ 4 rounds) → `verifyResearch` (website/pages/sources must be in results or on the official site) → `bk_profile_save`.
- `stage scan` — Fetch official site + up to 3 about-pages + extra pages, Shopify `/products.json` / WooCommerce store feed, research pages (≤ 8), Wikipedia article images and Commons files naming the brand → `extract
- `stage download` — `bk_download_take(brand, 16)` → 4 parallel workers: fetch (polite retry + Internet Archive fallback), sniff type/size, SVG safety, `keepSize`, sha256 → upload to `marketing` or `brand-kit-vectors` → `
- `stage classify` — `bk_classify_take(brand, 8)` → Claude vision with image URLs (batch, falling back to one-by-one) → `verifyClassify` → `bk_classify_save`.
- RPCs: ai_api_record, ai_config, ai_gate, bk_asset_ingest, bk_candidate_done, bk_candidates_add, bk_classify_save, bk_classify_take, bk_config, bk_download_take, bk_next, bk_profile_save, bk_step_done
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

### `catalog-files`

- `GET ?action=source` — Renderer input: `cat_candidates(brand)`, the `cat_brands` row, the latest approved/needs_review `cat_versions` summary and the first `company_settings` row.
- `POST ?action=meta` — Body = JSON array (max 400 rows) of {model_key, section_ar, section_en, section_sort, sort, title_ar}; each row saved via `cat_meta_set`; fields a person set (`set_by` != 'agent') are never overwritte
- `PUT ?action=upload&name=<file>` — Raw body stored at `catalogs/{brand}/v{next_version}/{name}`; name must match `^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$`, extension in pdf/jpg/jpeg/png/webp/json, 1 byte .. 40 MB; `upsert: true` (files of t
- `POST ?action=register` — Body {pdf_path, cover_path, preview_paths[], ...}; every path must start with `{brand}/v{next}/`; forwards to `cat_register_version` with brand_key and run_id injected from the token scope.
- `POST ?action=publish` — Body {version_id}; manager only (RLS on `cat_versions` via the caller's JWT). Copies PDF (+ cover) from `catalogs` to `marketing/catalogs/<brand>/Taqana_<Brand>_Catalog_v<n>_<stamp>.pdf`, flips the br
- Tables read: cat_brands, cat_product_meta, cat_versions, company_settings; written: cat_versions, mkt_brand_docs
- RPCs: cat_candidates, cat_meta_set, cat_register_version, cat_token_check
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY

### `cert-verify`

- `GET ?t=<token>` — cert_verify_lookup(p_token) under the service role → {found:true, cert_no, brand, name, city, year, issue_date, valid_until, state, website} or {found:false}; cached 5 min.
- `GET ?logo=<cert id> + Bearer` — cert_get(p_id) as the caller (may open the certificate) → cert_logo_ctx (service role) → download from partner-branding → image bytes (no-store).
- RPCs: cert_get, cert_logo_ctx, cert_verify_lookup
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

### `collection-receipt-read`

- `(default) read receipt` — Claim the read for the caller (receipt_read_claim), download the file from the `documents` bucket, reuse a cached result for the same SHA-256 (receipt_read_cached) or call Claude with a JSON schema, s
- RPCs: ai_api_record, ai_config, ai_feature_mode, ai_gate, ai_provider_check, ai_provider_ok, ai_provider_report, receipt_read_cached, receipt_read_claim, receipt_read_store
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (optional; Vault fallback through ai_config RPC)

### `couriers`

- `run [hook]` — Create bills for every pending reserved job (aramex_job 'pending' → CreateShipments); skipped when settings.enabled is false or no creds.
- `track_all [hook]` — Refresh tracking of all open orders (Aramex TrackShipments in batches of 50, SMSA single-AWB GET) and record events (order_tracking_job).
- `shp_track [hook]` — Hourly board refresh of every open bill of any source (shp_job open/record/checked).
- `rate [hook]` — CalculateRate from RUH or JED to a city — checks a sender address without creating anything.
- `create {order_id, fix?} [user]` — wh_aramex_reserve as the caller (warehouse/management) → one bill per order → CreateShipments → keep label PDF in bucket.
- `manual {p} [user]` — aramex_manual_reserve as the caller (management) → bill without an order → CreateShipments.
- `label {job_id} [user]` — aramex_manual_label as the caller → PDF label of a manual bill (from bucket or PrintLabel), one page per carton.
- `label {order_id} [user]` — wh_aramex_label as the caller → PDF label of an order's bill.
- `track {order_id} [user]` — order_tracking_view as the caller (anyone who may see the order) → refresh that order's tracking now.
- `shp_refresh {awb?} [user]` — shp_can_refresh as the caller → refresh the shipment board (one AWB forced, or all).
- `test [user]` — aramex_admin_state as the caller (management) → FetchCities credential check; result stored via aramex_job 'test'.
- RPCs: aramex_admin_state, aramex_config, aramex_job, aramex_manual_label, aramex_manual_reserve, order_tracking_job, order_tracking_view, shp_can_refresh, shp_job, wh_aramex_label, wh_aramex_reserve
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, (Vault via aramex_config: Aramex username/password/account number/PIN, SMSA API key, hook secret)

### `coverage-locate`

- `(default) run` — cov_job run_start → form links (cov_form_job) → claim batches (cov_job 'claim') → locate or refresh each job → result/defer/error → run_finish with stats.
- Tables read: salespeople; written: —
- RPCs: cov_form_job, cov_job, cov_site_save
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, (Vault/DB via cov_job config: Google Places API key, hook secret)

### `creative-ai`

- `ping` — Returns `{ok:true, configured:<has Anthropic key>}`.
- `run` — Body {agent, input?, package_id?, task_id?, product_id?, trend_id?, asset_id?(via input), ui_lang?}. Loads package memory (`cr_ai_package`), starts a run (`cr_ai_run_start`, DB decides permission + ra
- `run · agent=trend_catcher` — Web search (public pages, Saudi location) with pause_turn continuation ≤ 4 rounds; trends kept only with a source URL seen in the results (`verifyTrends`), saved via `cr_trends_save`.
- `run · agent=content_qa` — May attach ONE image (`input.asset_id` → `cr_assets` under RLS → 10-minute signed URL); videos are not analysed and the answer says so.
- `run · agent=router (no key)` — Keyword routing fallback (`routeByKeywords`) when no Anthropic key is configured.
- Tables read: cr_assets; written: —
- RPCs: ai_api_record, ai_config, ai_gate, cr_ai_context, cr_ai_package, cr_ai_run_finish, cr_ai_run_start, cr_trends_save
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `customer-identity`

- `[push] owner logo` — mwi_owner_take → store original + prepared PNG in partner-branding → mwi_owner_attach (Abdullah's own approval).
- `[push] research step` — Claude web search (claude-sonnet-5-5, web_search_20260209 max 6, ≤ 4 rounds) → verified profile (only URLs seen in results) → mwi_profile_save + mwi_candidates_add.
- `[push] fetch step` — GET up to 7 public pages (website, shop, social) → logo candidates → download up to 10 pictures with 3 workers → sniff/size/SVG safety → upload to customer-web-logos → mwi_candidate_done.
- `[push] classify step` — Claude vision on stored pictures (or rule-based claudeCheck for profiles verified in a Claude chat session) → confidence/level/flags → mwi_classify_save.
- `sign {ids[]} [reviewer]` — 1-hour signed URLs for up to 120 candidate pictures.
- `approve {customer_id, candidate_id, data (png b64), original? (png b64), identity} [reviewer]` — Uploads original + prepared logo to partner-branding and attaches the identity via mwi_attach (rollback of uploads on failure).
- RPCs: ai_api_record, ai_config, ai_gate, mwi_attach, mwi_candidate_done, mwi_candidate_file, mwi_candidates_add, mwi_classify_save, mwi_classify_take, mwi_config, mwi_download_take, mwi_next, mwi_owner_attach, mwi_owner_done, mwi_owner_take, mwi_profile_save, mwi_reviewer, mwi_step_done
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (optional; Vault fallback through ai_config)

### `data-import`

- `(any)` — Returns 410 `{error:'retired'}`.

### `display-worker`

- `next | check | done | fail | finish` — Passthrough to public.dv_worker(token, action, body) — only the video this run claimed; cannot approve, publish or change rights.
- `upload_url {id, name: play|poster}` — dv_worker 'check' (video must be claimed by this run) → signed upload URL for reels/display/<id>/<name>-<time>.mp4|jpg (never overwriting).
- RPCs: dv_worker
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

### `erp-audit`

- `env` — Report whether ERP_BASE_URL / ERP_API_KEY / ERP_API_SECRET are configured and the ERP host (no run row).
- `ping` — `frappe.auth.get_logged_user`, `frappe.utils.change_log.get_versions`, `version`.
- `discover` — Count accessibility of default or given `doctypes` (6-way concurrency), list custom DocTypes and non-standard app modules; ingest `doctypes`.
- `meta` — `frappe.desk.form.load.getdoctype` for default/given doctypes; ingest `doctypes` + `fields` (500/batch).
- `pull` — Paged list pull of one `doctype` (`fields`, `filters`, `or_filters`, `order_by`, `group_by`, `page` ≤1000, `start`, `key_field`, `store_as`, `store`); ingest docs until deadline.
- `pull_full` — Fetch full documents for `names[]` or `erp_audit_pending(doctype, limit)`; concurrency ≤10; ingest in 100s.
- `get` — Fetch one `/api/resource/{doctype}/{name}`; ingest unless `store:false`; returns the document.
- `count` — `frappe.client.get_count` for one or several `queries[]`.
- `list` — One list page (`limit` ≤1000) returned to the caller (not stored).
- `perf` — Latency/size probes for page sizes 20/100/500/1000 plus one single-doc fetch.
- RPCs: erp_audit_config, erp_audit_ingest, erp_audit_pending
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ERP_BASE_URL, ERP_API_KEY, ERP_API_SECRET, vault:push_hook_secret (via erp_audit_config)

### `expense-ocr`

- `(default)` — `{expense_id}` → `exp_ocr_target` authorizes and returns image paths (≤4) → download from bucket `expenses` → Claude → sanity checks → update `expenses.ocr`.
- Tables read: expense_categories; written: expenses
- RPCs: ai_api_record, ai_config, ai_gate, exp_ocr_target
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `finance-ai`

- `POST {task, ref} + x-push-secret` — Schedule (`private.fin_tick`): secret checked against `fin_ai_config().secret`; `analyse(task, ref, 'schedule')` runs in the background via `EdgeRuntime.waitUntil`; returns 202 `{ok, accepted}`.
- `POST {task, ref, confirm?} + Authorization` — «اشرح» on a finding or «إعادة التحليل» on a report: `fin_whoami()` must return `{finance:true, me}`; runs `analyse(..., 'manual', me, confirm)` synchronously and returns its result.
- `task=finding` — Specialist explanation of one finding (ref = finding id): meaning, probable causes, what to verify, next step. effort low, max_tokens 2500.
- `task=daily | weekly | monthly` — Controller daily summary / CFO weekly review / CFO monthly review (ref = run / report id); weekly & monthly use effort medium and max_tokens 6000.
- RPCs: ai_api_record, ai_config, ai_feature_mode, ai_gate, ai_provider_check, ai_provider_ok, ai_provider_report, fin_ai_config, fin_ai_context, fin_ai_save, fin_whoami
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `frappe-invoice`

- `x-frappe-hook header (any body)` — Hourly pg_cron sync: constant-time secret check → `sync(c,'schedule')` (companies, customers, invoices with watermark paging, QR checks) → 200 report, or `{skipped:'disabled'}`.
- `view | download {ref}` — Staff: `frappe_staff_ticket(p_ref, p_action)` as the caller → ownership re-check in Frappe (name, customer, docstatus 1/2) → PDF bytes via `frappe.utils.print_format.download_pdf` (inline for view, at
- `view | download {token, name}` — Portal customer: `portal_frappe_ticket(p_token, p_name, p_action)` via the anon client → same Frappe re-check → PDF.
- `xml {ref}` — Staff only: the original e-invoice XML (configured XML field, else the single `.xml` File attached; > 1 candidate → 409 `xml_ambiguous`).
- `discover` — Management (`frappe_admin_state`): probes Frappe (logged-in user, versions, doctype list/count, print formats, letterheads, DocType meta, sample invoice fields incl. QR/ZATCA fields, permissions, XML 
- `test_pdf {name?}` — Management: fetch one submitted invoice PDF, report bytes/pages/ms/sha256 prefix → `frappe_job('pdf_test')`.
- `sync` — Management: same as the hook sync but `by:'manager'`.
- `verify {name}` — Finance/management (`frappe_recon_access`): re-read one invoice from Frappe, store it, decode/compare its QR (image read allowed) → `{ok, name, qr}` (payload omitted).
- RPCs: frappe_admin_state, frappe_config, frappe_job, frappe_recon_access, frappe_staff_ticket, portal_frappe_ticket
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

### `fv-photo`

- `photo_id` — Review one `fv_photos` row with `ai_status='pending'`; non-management callers may only target their own `salesperson_id`.
- `sweep` — Management only: review up to 20 pending photos ordered by `uploaded_at`.
- Tables read: fv_photos, fv_settings, salespeople; written: —
- RPCs: ai_api_record, ai_config, ai_gate, fv_photo_ai_result
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `headhunter`

- `status` — `{places_configured, ai_configured, ai_provider, ai_message_ar}`.
- `test_key` — One Places text search; sets `hh_set_places_status` active/error/not_configured.
- `scheduled` — Run lock via `ai_ext_run_start`; queue due auto pairs (`hh_cities` × `hh_categories.queries`), run ≤12 pending searches (2 pages each), enrich ≤60 leads, AI research ≤`daily_ai_research` (default 15).
- `search` — `search_ids[]≤15`: run those searches, enrich ≤40, research 5.
- `enrich` — `lead_ids[]?`: Place Details + website scan for up to 40 leads.
- `research` — `lead_ids[]≤10`: enrich, scan unverified websites, Claude research for those leads (skipped when provider down).
- `media` — Background: claim ≤12 leads at a time (`hh_media_claim`), fetch Yango page / website / Instagram-Snapchat og:image, store photo+logo in `hh-media`, `hh_apply_media`, `hh_media_log`. 230 s budget.
- `details` — Background: claim ≤16 leads (`hh_details_claim`), parse the Arabic Yango page, `hh_apply_details`, `hh_details_log`.
- Tables read: hh_categories, hh_cities, hh_evidence, hh_leads, hh_searches, salespeople; written: hh_leads, hh_searches
- RPCs: ai_api_record, ai_ext_run_finish, ai_ext_run_start, ai_feature_mode, ai_gate, ai_provider_check, ai_provider_ok, ai_provider_report, hh_apply_details, hh_apply_enrichment, hh_apply_media, hh_config, hh_details_claim, hh_details_log, hh_ingest_place, hh_media_claim, hh_media_log, hh_notify_managers, hh_research_failed, hh_set_places_status, hh_use_budget
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_PLACES_API_KEY, vault:push_hook_secret (via hh_config), vault:places_key (via hh_config), vault:api_key = Anthropic key (via hh_config)

### `hf-designs`

- `{job_id}` — hfd_job 'config' (hook secret, job, asset base URL) → secret check → render (scene, fonts, wasm) → upload hf/<brand>/<model>/<date>/<style>-<id>.jpg → hfd_job 'finish' (ok + report, or error).
- RPCs: hfd_job
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, (Vault via hfd_job config: hook secret)

### `hs-order-read`

- `POST {capture_id}` — Checks `hs_capture_target(capture, user)`; lists `ops-docs/capture/<id>/` (≤ 10 files, first 6 used), downloads and base64-encodes images/PDFs, asks Claude (JSON schema: is_order, customer_hint, lines
- Tables read: —; written: hs_order_captures
- RPCs: ai_api_record, ai_config, ai_gate, hs_capture_target
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

### `launch-ai`

- `(default) rewrite kit {campaign_id}` — launch_detail as the caller → facts → Claude (json_schema) → refereeKit → launch_ai_save as the caller.
- RPCs: ai_api_record, ai_config, ai_gate, launch_ai_save, launch_detail
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (optional; Vault fallback through ai_config)

### `market-intel`

- `ai_probe` — Secret only: one-token call on the smallest model; `ai_provider_ok` when up, `reportProviderError` when down.
- `pricing_intel (start)` — Manual (manager: `brands[]≤6`, `product_ids[]≤50`, `q`) or scheduled: `ai_ext_run_start`, provider gate, `pi_run_create`, then the first chunk (background when `EdgeRuntime.waitUntil` exists).
- `pricing_intel mode=continue` — Secret only: process the next claimed chunk of `pi_run_id` (`pi_claim_items` → web research per product → `market_price_observations` + `pi_log_sources` → `pi_item_done`), finalize or chain itself via
- `competitor_monitor` — Discover (if unconfigured) and research up to 6 competitors for 45-day events; upsert `competitor_events` by dedup_hash; `ai_market_evaluate`.
- `trend_radar` — Research up to 6 focus categories for emerging products with evidence URLs; upsert `product_discoveries` by dedup_key; `ai_market_evaluate`.
- Tables read: competitor_events, market_price_observations, pi_settings, salespeople; written: ai_settings, competitor_events, market_price_observations, product_discoveries
- RPCs: ai_api_record, ai_ext_expire_due, ai_ext_run_finish, ai_ext_run_start, ai_feature_mode, ai_gate, ai_market_config, ai_market_context, ai_market_evaluate, ai_provider_check, ai_provider_ok, ai_provider_report, pi_add_usage, pi_claim_items, pi_item_done, pi_log_sources, pi_release_items, pi_run_create, pi_run_finalize, pi_run_report, pi_set_report, pi_sync_brand_dates
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, vault:push_hook_secret (via ai_market_config), vault:api_key = Anthropic key (via ai_market_config)

### `mkt`

- `zip` — Public: build a .zip for the share `token` from `mkt_public(p_token)` — up to 12 images per item (fetched from their URLs), `<base>_Description_AR.txt`, `<base>_Video_Links.txt`. Returns application/z
- `import` — Internal (`x-mkt-secret`): pass `body.payload` to RPC `mkt_import(p)`.
- `drive_ping` — Internal: check the shared drive id in `mkt_settings.drive_shared` via Drive API `GET /drives/{id}`.
- `drive_sync` — Internal: sync the next batch (default 40, `limit`) of non-archived `mkt_items` never synced (or oldest first when `resync=true`, optional `brand` filter) within `budget_ms` (default 110 s).
- `drive_item` — Internal: sync one item (`id`) to Drive.
- Tables read: mkt_assets, mkt_items, mkt_reviews, mkt_settings, mkt_texts; written: mkt_assets, mkt_items, mkt_settings
- RPCs: mkt_import, mkt_public, mkt_secret
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GOOGLE_SA_JSON, vault:mkt_import_secret (via mkt_secret)

### `mnt-import`

- `(any)` — Returns 410 `{error:'gone'}`.

### `opp-message`

- `generate` — Body {opportunity_id, variant: base|regenerate|shorter|friendlier|professional, previous_text?, address_as?, with_image?, design_id?}. Reads the opportunity under the caller's RLS, gathers customer/pr
- `build_profile` — Body {salesperson_id}. Caller must be that salesperson or role manager/admin. Needs ≥ 10 example messages; computes deterministic stats, asks Claude for a style profile (JSON schema), upserts `opp_sty
- `image` — Body {pack_id, n?(1..3)}. URL comes only from RPC `opp_wa_media_url` (caller scope), must be https with a real host (no IP/localhost), image content-type, ≤ 8 MB; returned as `{data_url}` (base64).
- Tables read: customers, mkt_items, mkt_texts, opp_message_drafts, opp_style_examples, opp_style_profiles, products, sales_opportunities, salespeople; written: opp_style_profiles
- RPCs: ai_api_record, ai_config, ai_gate, opp_draft_create, opp_wa_media_url
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `order-read`

- `POST {files:[{mime, data}]}` — Up to 6 files, total base64 ≤ 16 000 000 chars (~12 MB); mimes image/jpeg|png|webp|gif or application/pdf. Claude returns JSON {is_order, customer_hint, lines[{text, qty, legible, page}], note}; sanit
- Tables read: ops_staff, salespeople; written: —
- RPCs: ai_api_record, ai_config, ai_gate
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

### `otp-send`

- `send {otp_id, code (6 digits), text} + x-otp-secret` — From private.cust_otp_deliver (pg_net): otp_dispatch_claim allows one send per fresh unconsumed code and returns the phone (request phone is never used) → provider request → otp_dispatch_done.
- `test {phone} + login` — Management only (otp_admin_state): sends a fixed Arabic test text (sample code 123456 for WhatsApp templates); result saved with otp_test_done.
- RPCs: otp_admin_state, otp_dispatch_claim, otp_dispatch_done, otp_provider_config, otp_test_done
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, (Vault via otp_provider_config: otp_key_<provider>, otp_hook_secret)

### `partner-counts`

- `upload_url` — `{token, video_id, kind:'video'|'frame', second?}` → RPC `partner_count_video_target` validates the staff link and returns the storage path; returns a signed upload URL (upsert) for bucket `partner-co
- `review` — `{token, video_id}` → same RPC check (an 'expired' RPC error is tolerated), then runs the AI review in the background (`EdgeRuntime.waitUntil`) and answers `{queued:true}` immediately.
- `view` — `{token, video_id}` (staff link via RPC `staff_count_video_view`) or `{video_id}` + staff JWT (user-scoped RPC `partner_count_video_view`) → 10-minute signed URL.
- `cron` — Header `x-hook-secret`: review every id from `partner_count_review_pending()`, then purge recordings due per `partner_count_purge_due()`.
- RPCs: ai_api_record, ai_config, ai_gate, partner_count_hook_secret, partner_count_purge_done, partner_count_purge_due, partner_count_review_input, partner_count_review_pending, partner_count_review_save, partner_count_video_target, partner_count_video_view, staff_count_video_view
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config), vault:hook secret (via partner_count_hook_secret)

### `partner-display`

- `submit (multipart)` — Fields `token, task_id, helper?, photo` → `partner_display_svc_begin` (sha256, bytes, mime) → upload to storage → Claude review (skipped for duplicates) → `partner_display_svc_result`.
- `photo_url (JSON)` — `{token, photo_id}` → `partner_display_svc_photo_path` → 300 s signed URL.
- RPCs: ai_api_record, ai_config, ai_gate, partner_display_svc_abort, partner_display_svc_begin, partner_display_svc_photo_path, partner_display_svc_result
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `partner-insights`

- `(default)` — `{customer_id, refresh?}` → build input → cache lookup → Claude (≤2 attempts) → verify numbers → upsert cache → return summary.
- Tables read: ai_settings, partner_ai_summaries; written: partner_ai_summaries
- RPCs: ai_api_record, ai_config, ai_gate, customer_brief, partner_intelligence
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `partner-rewards`

- `(default) attach invoice` — multipart `token, sale_id, consent, file` → `partner_reward_invoice_attach` → upload original → Claude OCR → redact → upload redacted → `partner_reward_invoice_result`.
- RPCs: ai_api_record, ai_config, ai_gate, partner_reward_invoice_attach, partner_reward_invoice_result
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `portal-banner-seed`

- `POST (no body)` — Manager check → for each SEED: upload image (`upsert:false`; 'already exists' treated as success), compute public URL, upsert `cr_banners` {id, title 'Botslab G980H 4CH', cta_label 'اطلب الآن', cta_ki
- Tables read: salespeople; written: cr_banners
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

### `portal-media`

- `image` — `{token, product, asset, purpose?}` → `portal_media` (anon key) → fetch the approved image URL server-side (sniffed, ≤15 MB) → return bytes with attachment header; logs `media_download|media_share|bra
- `zip` — `{token, product, assets[]}` chosen images, or `{pack:true}` → white-background + marketing images, `Description_AR.txt` (approved texts + RRP), `Videos.txt`; ≤40 images / 120 MB.
- `logo` — `{token}` → download the customer's current store logo from `partner-branding`.
- `logo_upload` — `{token, data: base64}` PNG/JPG/WebP ≤2 MB, byte-sniffed, 32–6000 px; ≤20 changes/day; inserts `partner_logos`; blocked in preview mode.
- `logo_remove` — `{token}` → inserts a `partner_logos` row with null path; blocked in preview.
- `logo_layout` — `{token, frame, image: jpeg b64, logo: png b64}` → Claude haiku picks position/size/backing; 60/min per link (isolate) and 400/day per customer.
- `identity_logo` — `{token}` → prepared identity PNG (studio must be enabled).
- `identity_save` — `{token, data: png b64, identity}` → store prepared logo, `mis_identity_put`; ≤20/day; blocked in preview.
- `identity_ai` — `{token, logo: png b64}` → Claude reads script/structure/white parts; ≤30/day.
- `scene_ai` — `{token, key, kind, cells, image: jpeg b64}` → cached `mis_scene_get` or Claude scene boxes (faces/people/product/text/logos) then `mis_scene_put`; ≤300/day.
- Tables read: partner_events, partner_logos; written: partner_events, partner_logos
- RPCs: ai_api_record, ai_config, ai_gate, mis_identity_put, mis_media_ctx, mis_scene_get, mis_scene_put, portal_media, portal_media_ctx
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `portal-transfer-read`

- `POST {token, claim}` — Validate token (`^[A-Za-z0-9_-]{24,128}$`) and claim UUID → `portal_transfer_ai_target(token, claim)` returns {path, mime, size} only for a waiting claim of that link's company → size ≤ 10 MB → downlo
- RPCs: ai_api_record, ai_config, ai_gate, portal_transfer_ai_submit, portal_transfer_ai_target
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

### `price-check`

- `{run_id}` — price_check_job 'config' → secret + pending run check → 'sales' / 'returns' / 'meta' → audit() → per language not yet sent: buildBook, verifyBook, upload price-check/<date>-<lang>.xlsx, SMTP send, 'se
- RPCs: price_check_job
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, (Vault via price_check_job config: sender app password, hook secret)

### `price-watch`

- `POST {} + x-push-secret` — Schedule (`private.cw_dispatch`, every 20 min each morning): `cw_next(null, null)` → `{kind:'watch', items}` | `{kind:'discover', product}` | `{kind:'idle'}`.
- `POST {watch_id?|product_id?} + Authorization` — «check now» / «find competitors» from /seasonal/prices: `si_whoami().finance` must be true; `cw_next(watch, product)`.
- `(background) runOnce` — `cw_run_start` → Claude web search (≤ 4 pause_turn rounds, ≤ 6 searches) with watch/discover prompts → `parseJson` → `verifyWatch` / `verifyDiscover` (seen URL, product page not listing, SAR numeric, 
- RPCs: ai_api_record, ai_config, ai_gate, cw_config, cw_ingest, cw_next, cw_run_finish, cw_run_start, si_whoami
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `product-assistant`

- `ask {product, question, history?, lang?, voice?}` — Prompt-injection screen → `pa_ai_context` (+ up to 2 compared products named in the question) → Claude ASK_SCHEMA → claims check (numbers/tech terms must be in FACTS) → `{status, short, answer, follow
- `caption {product, lang?, avoid?}` — 5 Snapchat captions (casual / premium / feature / short / sales) with no price/Techana/hashtag spam → `{captions}`.
- `script {product, platform, duration, style, lang?}` — Timed phone-filming script (hook, segments, tips, cta) → `{script, platform, duration, style}`.
- `sell {product, lang?}` — for_whom, top 3 points, pitch, Q&A, objections, upsell only from linked products → `{sell}`.
- `compare {product, other, lang?}` — A vs B, each claim checked against its own product's facts → `{compare, other}`.
- `alternative {product, reason, note?, lang?}` — Candidates from `portal_pa_alternatives` / `staff_pa_alternatives` (≤ 6) → up to 3 picks with fit → `{picks, note, items}`.
- `need {category, answers?, note?, lang?}` — `pa_ai_candidates(category, 24)` → best 1–3 products for the customer → `{picks, note}`.
- `objection {product, objection, lang?}` — Reply + coaching tip → `{objection}`.
- `coach {product, mode: 20s|simple|question, question?, lang?}` — Spoken text for the phone → `{coach:{say}}`.
- `image {product, asset}` — Fetches the approved image URL from the context, sniffs the bytes (≤ 15 MB) and returns it as an attachment.
- `report_photo {report, data}` — Base64 photo (≤ 3 MB, jpeg/png/webp) → `pa-reports` bucket → `pa_report_attach` (token must own the report; upload removed on refusal) → `{ok}`.
- Tables read: pa_reports; written: —
- RPCs: ai_api_record, ai_config, ai_feature_mode, ai_gate, ai_provider_check, ai_provider_ok, ai_provider_report, pa_ai_candidates, pa_ai_context, pa_ai_context_with, pa_ai_log, pa_report_attach, portal_pa_alternatives, staff_pa_alternatives
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

### `product-expert`

- `turn {token, conversation?, lang?, input, text?, codes?, photo?{data,mime}, pick?, picks?, focus?, pending?, qty?, client_history?}` — One conversation turn: rate check (px_context), identification (barcode → px_find; model words → order-match resolver over px_catalog; weak match → px_find search as «likely matches»), data answers, A
- RPCs: ai_api_record, ai_config, ai_feature_mode, ai_gate, ai_provider_check, ai_provider_ok, ai_provider_report, px_candidates, px_catalog, px_context, px_find, px_save_turn
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (optional; Vault fallback through ai_config)

### `promote-earn`

- `cron [x-hook-secret]` — pe_process_due → for each submission: TikTok link check, AI screenshot review, pe_process_done; then purge files listed by pe_purge_due.
- `upload_url {surface, token, submission_id, kind, mime, bytes}` — pe_upload_target validates the link/submission and returns the storage path → createSignedUploadUrl in pe-proofs.
- `uploaded {…, path, kind, mime, bytes, client_sha256?, dhash?, width?, height?}` — Reads the file back (magic bytes; SHA-256 for images; first 32 bytes of videos via signed URL), removes invalid files, records pe_media_add.
- `submitted {surface, token, submission_id}` — Ownership check (pe_upload_target with dummy params) then starts processOne in the background.
- RPCs: ai_api_record, ai_config, ai_feature_mode, ai_gate, ai_provider_check, ai_provider_ok, ai_provider_report, pe_ai_result, pe_hook_secret, pe_link_result, pe_media_add, pe_process_done, pe_process_due, pe_purge_done, pe_purge_due, pe_review_input, pe_upload_target
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (optional; Vault fallback through ai_config)

### `purchasing-ai`

- `brief` — `pur_dashboard()` as caller → compact facts (≤ 25 suppliers, 15 shipments, 40 reorder rows, 30 orders…) → Claude BRIEF_SCHEMA (headline, summary, actions[≤8], money, on_the_way, watch) → `pur_ai_save(
- `ask` — Body {question (3..800 chars)} → same facts + question → ASK_SCHEMA {answer, actions[]} → `pur_ai_save(kind:'ask', question)`.
- RPCs: ai_api_record, ai_config, ai_gate, pur_ai_save, pur_dashboard
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `reels-drive`

- `scan` — Body {import_id}. Reads `reel_drive_imports` (+ `reel_drive_sources.drive_folder_id`) under the caller's RLS; lists up to 600 files, depth ≤ 6, via Drive API v3 (service account) or `embeddedfoldervie
- `analyze` — Body {asset_id, frames: base64 jpeg[] (≤ 8 used, each 100..1.5 M chars), barcodes?: string[] (≤ 6)}. `rd_asset_context` → Claude step 1 (SEE schema) → `rd_candidates(brand, terms)` → Claude step 2 wit
- Tables read: reel_drive_imports; written: —
- RPCs: ai_api_record, ai_config, ai_gate, rd_asset_context, rd_candidates, rd_import_register, rd_record_analysis
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, GOOGLE_SA_JSON

### `reels-worker`

- `job | import_start | import_register | stage | context | candidates | media | restream | pass | analysis | fail | finish | photo_plan | photo` — Forwarded as `rd_worker(p_token, p_action, p)`; each runs AS the person who started the job, only on that job's videos (DB errors 28000 → 401, 42501 → 403).
- `upload_url` — Body {asset_id, ext: mp4|jpg}. Verifies the asset is in the job (`rd_worker('context')`), returns a signed upload URL for `reels/drive/<asset>/v<version>-<time>.<ext>` (never overwriting).
- `photo_upload_url` — Body {drive_file_id}. Only for a running 'photos' job (`rd_worker('job')`); returns a signed upload URL for `marketing/drive/<file>-<time>.jpg` plus its public URL.
- `ai · kind=see` — Body {asset_id, frames (≤ 20), barcodes?, text?}. Sets stage 'analyzing', Claude SEE2 pass (what is visible, OCR, focus frames).
- `ai · kind=pick | compare` — Body {asset_id, frames (≤ 10 / 14), candidate_ids (≤ 40, first 12 fetched via `rd_worker('products')`), candidates?, ref_ids? (≤ 4 / 5 reference images), text?}. Claude PICK2 pass with per-candidate e
- `ai · kind=web` — Body {asset_id, frames (≤ 4), candidate_ids, text?}. Claude with `web_search_20260209` (≤ 6 uses, ≤ 4 pause_turn rounds) to verify against official sources; JSON parsed from the final text.
- RPCs: ai_api_record, ai_config, ai_gate, rd_worker
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY

### `salla`

- `POST /salla/webhook` — Salla events. Signature verified (`x-salla-signature` hex HMAC-SHA256 of raw body, or `Authorization` token strategy) against the Vault webhook secret. `app.store.authorize` → tokens + store info → `s
- `GET /salla/callback?code&state` — Custom-mode OAuth: `salla_claim_take(state)` → exchange code at accounts.salla.sa → `user/info` → `salla_callback_bind` → background sync → 302 redirect to `claim.return_path` (default https://techana
- `POST /salla {action:'sync', merchant?}` — Header `x-hook-secret` (constant-time compare with Vault `hook_secret`; pg_cron every 15 min). `salla_sync_take` (1 merchant or up to 10 due links) → page through `/products` (60/page, ≤ 200 pages), r
- RPCs: salla_authorized, salla_callback_bind, salla_claim_take, salla_config, salla_sync_done, salla_sync_failed, salla_sync_request, salla_sync_take, salla_tokens_put, salla_uninstalled
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

### `season-radar`

- `POST {season_id?} + x-push-secret` — Schedule (`private.si_radar_dispatch`, ≈ every 48 h): trigger 'schedule'. Without `season_id` the soonest season with `days_to_start >= -7` is researched.
- `POST {season_id?} + Authorization` — «research now» from /seasonal/radar: `si_whoami` must return role 'mgmt' with `can_decide`; trigger 'manual', `started_by` = the person's name.
- `(background) researchSeason` — `si_radar_config(season)` → `si_radar_run_start` (refuses when a run is in progress) → Claude web search (≤ 4 pause_turn rounds, ≤ 6 searches each) → `parseJson` → `verifyFindings` (drop rows without 
- RPCs: ai_api_record, ai_config, ai_gate, si_radar_config, si_radar_ingest, si_radar_run_finish, si_radar_run_start, si_whoami
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY

### `secretary`

- `health` — Signed-in only: AI provider state (probe `GET /v1/models`), DB readiness probes (secretary_today, sec_reminder_save, sec_call_list, sec_sell_suggestions, sec_find_customers, sec_messages), `push_ready
- `chat (default)` — `{message, request_id?, context?, history?, stream?, view?, voice?}` → identity, replay, daily limit, history from sec_messages, page/focus context, Claude loop (≤10 steps), cards/actions, persist.
- `read tools` — my_day, call_list, search_customers, customer_brief, customer_balance, overdue_customers, sell_suggestions, sales_target, payment_promises, list_reminders, list_tasks, prepare_order (draft card), draf
- `write tools` — create_reminder (sec_reminder_save), create_task (personal_tasks insert; drivers/maintenance → reminder), assign_task (task_assign, management only, notifies the assignee), log_contact (customer_touch
- Tables read: ai_settings, customer_touchpoints, customers, followups, fv_visits, inventory_by_warehouse, opportunity_activities, ops_staff, orders, payment_promises, personal_tasks, products, quotations, receivables, sales_opportunities, salespeople, sec_messages, sec_reminders; written: followups, personal_tasks, sec_messages
- RPCs: ai_api_record, ai_company_pulse, ai_config, ai_customer_product, ai_customer_screen, ai_delivery, ai_gate, ai_my_style, ai_order_status, ai_product_customers, ai_receivables_overview, ai_resolve, ai_sales_analysis, ai_stock_watch, ai_team_overview, cr_performance, cr_review_queue, customer_brief, customer_statement, customer_touch_log, cw_home, cw_watch_get, drv_my_tasks, mnt_report_get, mnt_report_quality, mnt_report_search, mnt_sales_requests, new_arrivals, pn_ai_summary, preview_whoami, receivables_aging, sales_kpi, sec_call_list, sec_find_customers, sec_find_products, sec_push_ready, sec_reminder_save, sec_sell_suggestions, secretary_today, si_bundle_financials, si_bundle_get, si_bundle_list, si_home, si_opportunities_list, si_radar_list, si_tasks_list, task_assign, task_people
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, vault:anthropic_api_key (via ai_config)

### `send-push`

- `internal_deliver (x-push-secret)` — Send `{title, body, url, tag}` to devices of `salesperson_ids[]` and/or `staff_ids[]`; if only `portal_sub_ids[]` are given, send to those `portal_push_subscriptions` rows instead.
- `test_push (Bearer JWT)` — Send a fixed test notification to every `push_subscriptions` row whose `auth_user_id` is the caller (salesperson devices first, else staff devices).
- Tables read: portal_push_subscriptions, push_subscriptions; written: portal_push_subscriptions, push_subscriptions
- RPCs: push_config
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, vault:vapid_public, vault:vapid_private, vault:push_hook_secret

### `site-check`

- `POST {customer_id, url}` — Scope check + targets via `customer_site_targets` (as caller), crawl the store within a 95 s budget (+ up to 25 s image-size sniffing), compare, then `customer_site_save` with platform, status (ok/par
- RPCs: customer_site_save, customer_site_targets
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY

### `smsa`

- `x-smsa-hook header` — 2-hourly pg_cron: constant-time secret check → `{skipped:'disabled'}` when disabled/no key → `track(c, null)` over all open bills (`smsa_job('open')`), recording new scans (`smsa_job('event')`) → `{ch
- `create {request_id?|case_id?, direction, contact?}` — Staff login → `mnt_smsa_reserve` as caller → if not existing: `smsa_job('get')` → build body → POST `/api/shipment/b2c/new` or `/api/c2b/new` (never retried) → `smsa_job('done')` records the AWB → lab
- `create {token, request_id, contact?}` — Portal customer → `portal_mnt_smsa_reserve` (anon client, feature-flagged) → same creation path.
- `label {shipment_id[, token]}` — `mnt_smsa_label` (staff) or `portal_mnt_smsa_label` (portal) → stored PDF, or re-queried from SMSA (`/api/shipment/b2c/query/<awb>` or `/api/c2b/query/<awb>`) and stored → `application/pdf` inline.
- `track {shipment_id}` — Staff: ticket via `mnt_smsa_label` → `track(c, shipment_id)` → `{checked, events, errors, open}`.
- `test` — Management (`smsa_admin_state`): GET `/api/lookup/cities/SA` and `/api/Lookup/ServiceTypes` → `{ok, mode, status, cities, city_names, services, message, detail}` → `smsa_job('test')`.
- RPCs: mnt_smsa_label, mnt_smsa_reserve, portal_mnt_smsa_label, portal_mnt_smsa_reserve, smsa_admin_state, smsa_config, smsa_job
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

### `stock-catalog`

- `GET ?action=file&slug=&kind=public|cover|preview[&n][&dl=1]` — Public: 302 to a 2-minute signed URL of the CURRENT version's public kinds (cls_file_path refuses wholesale PDFs).
- `GET ?action=file&version=<uuid>&kind=full|share|public|cover|preview[&n]` — Staff (cls_staff_can_view as the caller): any kind of any version.
- `POST ?action=claim {max?, brand?} [GitHub OIDC]` — cls_claim → brands due a render with one-time 2-hour tokens.
- `GET ?action=source [x-cls-token]` — cls_source → the frozen render plan (rows, changes, brand, template, page URL).
- `PUT ?action=upload&name=<file> [x-cls-token]` — cls_token_scope → upload stock/<brand>/v<n>/<file> (pdf/jpg/png/webp/json, ≤ 45 MB, upsert within the claimed prefix).
- `POST ?action=register {files, QA} [x-cls-token]` — cls_register → version row (needs_review / auto-published / qa_failed).
- `POST ?action=failed {error} [x-cls-token]` — cls_render_failed → gives the brand back for a later attempt.
- RPCs: cls_claim, cls_file_path, cls_register, cls_render_failed, cls_source, cls_staff_can_view, cls_token_scope
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

### `stock-mail`

- `[hook] {run_id}` — stock_mail_job 'config' (run, recipients, sender, SMTP password) → kind 'link': build + upload to stock-sheets + 30-day signed URL; else build + inv_mail_job 'email' (nightly report body) + SMTP send 
- `download [staff]` — stock_mail_admin_state as the caller (management) → builds the sheet now and streams the .xlsx.
- RPCs: inv_mail_job, stock_mail_admin_state, stock_mail_job
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, (Vault via stock_mail_job config: sender app password, hook secret)

### `transfer-reco`

- `{mail_id, send:false}` — build + verifyBook + upload transfers/<file>.xlsx → transfer_reco_job 'built'.
- `{mail_id, send:true}` — same, then SMTP send to the mail's recipients → 'finish'.
- RPCs: transfer_reco_job
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, (Vault via transfer_reco_job config: sender app password, hook secret)

### `tutorial-attach`

- `(any request)` — 410 'gone'.

### `video-agent`

- `job | log | upsert | update | candidate | pending | finish` — Passthrough to public.pva_worker(token, action, body): progress and results of this run only; cannot approve or publish.
- `upload_url {id, name: stream|share|poster|master, ext}` — Signed upload URL for agent/<candidate>/<name>-<time>.<ext> in bucket reels (stream/share/poster) or reels-private (master); refused (409) when the candidate is already approved/rejected.
- `review {id, frames[] (base64 jpeg), text}` — Claude creative review of 4–16 frames vs the reference image of the candidate's linked product (looked up in DB, never from the request); JSON-schema output, sanitized.
- `discover {product{brand, model|name, sku?, keywords?}, brand_domains[]}` — Claude web search (max 5 uses, up to 4 pause_turn rounds) for official vertical videos; only https links on YouTube/Instagram/TikTok/Facebook or the given brand domains are kept.
- Tables read: mkt_assets, mkt_items, products; written: —
- RPCs: ai_api_record, ai_config, ai_gate, pva_worker
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY (optional; Vault fallback through ai_config)

### `voice-order`

- `config` — Capability check: `{server_stt: boolean}` (whether `OPENAI_API_KEY` is set).
- `(default) interpret` — Resolve caller via `voice_order_context`, transcribe (server STT or browser transcript), store audio if allowed, Claude extraction, quotes, build preview lines, log, return preview.
- Tables read: products; written: —
- RPCs: ai_api_record, ai_config, ai_gate, oi_config, voice_order_context, voice_order_log, voice_order_quote
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY, vault:anthropic_api_key (via ai_config)

### `wa-ai-connect`

- `(default) connect` — wa_ai_whoami → wa_ai_srv_config (app id/secret/verify token) → wa_ai_srv_eligible (history flag) → Graph: code exchange, subscribed_apps, app subscriptions (callback = <SUPABASE_URL>/functions/v1/wa-a
- RPCs: wa_ai_srv_config, wa_ai_srv_connect_error, wa_ai_srv_eligible, wa_ai_srv_onboard, wa_ai_whoami
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, (Vault via wa_ai_srv_config: Meta app id, app secret, verify token)

### `wa-ai-send`

- `(default) send campaign {campaign_id}` — wa_ai_whoami (owner) → wa_ai_srv_config (token/phone id) → up to 20 rounds of wa_ai_srv_send_claim (20 recipients each) → per recipient: optional PDF upload to Graph /media, POST /messages (template w
- RPCs: wa_ai_srv_config, wa_ai_srv_send_claim, wa_ai_srv_send_result, wa_ai_whoami
- Secrets (names only): SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, WA_AI_TOKEN (optional; Vault fallback), WA_AI_PHONE_NUMBER_ID (optional; Vault fallback)

### `wa-ai-webhook`

- `GET subscription check` — Returns hub.challenge when hub.verify_token matches; 403 otherwise.
- `POST field=messages` — Inbound messages → allowlist gate (wa_ai_srv_eligible) → wa_ai_srv_ingest (text/caption up to 8000 chars, media id, rule-based signals); statuses → wa_ai_srv_status_update.
- `POST field=smb_message_echoes` — Echoes of his own replies (direction out) through the same allowlist gate.
- `POST field=history` — One-time history import threads, kept only when history_import is enabled and the number is allowlisted.
- `POST field=smb_app_state_sync` — Contact names from his phone → wa_ai_srv_contact_sync (RT/DC tagging happens in the DB).
- `POST field=account_update` — PARTNER_REMOVED / disconnection reason → wa_ai_srv_connection_set disconnected.
- `(after response) media fetch` — wa_ai_srv_media_pending (≤ 10) → Graph media metadata + download → upload wa-ai/media/<contact>/<msg>.<ext> → wa_ai_srv_media_done.
- RPCs: wa_ai_srv_config, wa_ai_srv_connection_set, wa_ai_srv_contact_sync, wa_ai_srv_drop, wa_ai_srv_eligible, wa_ai_srv_ingest, wa_ai_srv_media_done, wa_ai_srv_media_pending, wa_ai_srv_status_update
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, WA_AI_APP_SECRET (optional; Vault fallback), WA_AI_VERIFY_TOKEN (optional; Vault fallback), WA_AI_TOKEN (optional; Vault fallback), WA_AI_PHONE_NUMBER_ID (optional; Vault fallback)

### `wtb-google-info`

- `(default) run` — wtb_google_job run_start → claim up to 30 branches → per branch: budget check, pin from record or maps link, Places searchText, pickPlace, optional Place Details (photos/reviews) and photo media link,
- `trigger:'probe' {place_id?}` — Diagnostic: Place Details with two field masks for the given place id plus a landmark Text Search ('Kingdom Centre Tower Riyadh'); only field names/counts are recorded in run_finish.
- Tables read: salespeople; written: —
- RPCs: wtb_google_job
- Secrets (names only): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, (Vault/DB via wtb_google_job config: Google Places API key, hook secret)
