# 11 — Techana Role Workflows (as implemented)

*Snapshot 2026-11-10. Read-only. This report describes what the system does today for each role — who holds the role, how the database recognises it, which screens it can open, and the workflows that are actually implemented (with the exact RPC functions and status transitions). Nothing here is a proposal. Diagrams: `diagrams/wf_*.mmd`; data: `data/role_model.json`, `data/role_routes.json`, `data/nav_registry.json`.*

**Evidence used.** Production database (read-only): role tables and their counts, the role helper functions (`private.current_app_role`, `ops_role`, `actor_role`, `is_*`), the state-machine functions (`order_decide`, `wh_start`, `wh_complete`, `wh_handoff`, `dlv_branch_send`, `drv_task_action`, `mnt_receive`, `mnt_case_action`, `payment_decide`, `collections_decide`, `exp_submit`, `fv_check_in`, `cr_review_decide`, `hs_order_create`, `portal_login`, `portal_order_submit`, `portal_order_confirm`, `staff_rewards_sale_register`) and status vocabularies with row counts. App source (Lovable project): `session.ts`, `roles.ts`, the navigation registry `components/app/nav-config.ts` (roles per screen) and the route → API map built in report 01 (917 files, 1,935 RPC call sites). No customer data is quoted.

## 1. How a login becomes a role

![role model](diagrams/wf_role_model.mmd)

Staff sign in with Supabase Auth (sign-up is closed; an allow-list trigger blocks unknown e-mails). The database then looks the user up in two tables: `salespeople` (commercial roles) and `ops_staff` (operational roles). `private.current_app_role()` returns the salespeople role, `private.ops_role()` the ops role, and `private.actor_role()` prefers the ops role, then the app role, otherwise `system` (no user: cron and functions) or `none`. The helper predicates `is_mgmt()`, `is_finance()`, `is_accountant()`, `is_logistics()`, `is_mnt()`, `is_mnt_mgr()`, `is_mktops()`, `is_creative()` are what the 976 row-level-security policies and the RPC guards call. In the app, `nav-config.ts` is the permission registry (roles per screen plus `ownersOnly`, `supervisorOnly`, `needsWhScope` and module flags), but the repository rule is "the database decides": several pages have no client gate at all and rely on the RPC refusing with error `42501`.

Three features bend the model: a manager can **preview** another user (the server answers as that user, writes are refused), the owners can work in **«محفظتي»** (their own portfolio, served as its salesperson), and a salesperson with `warehouse_scope` gets Jeddah branch screens.

| Role | Defined by | How the database checks it | Who holds it today |
|---|---|---|---|
| **Management (owners)** (menu `manager`) | `salespeople.role = 'manager'` (the code also accepts `admin`); `profile.canManage` in the app; `ownersOnly` menu flag | `private.current_app_role()` → `is_mgmt()` / `is_manager()` (manager, admin) and `is_finance()` (manager, admin, accountant); 88 RLS policies test the literal `'manager'`, 103 call `is_mgmt()` | 2 active logins (+1 inactive) — salespeople.role = manager |
| **Sales representative** (menu `sales`) | `salespeople.role = 'salesperson'` (the default); per-person flags `can_see_stock`, `hide_finance`, `warehouse_scope` (Jeddah branch), `is_house_account` | `private.current_salesperson_id()` scopes rows to the signed-in rep (125 RLS policies); accountants and managers see company-wide rows | 4 active logins (+6 inactive) — salespeople.role = salesperson |
| **Accountant (finance)** (menu `accountant`) | `salespeople.role = 'accountant'`; `profile.isAccountant` (company-wide customers, invoices and collections; no rankings, pipeline or AI management) | `is_accountant()` (27 policies) and `is_finance()` = manager, admin or accountant (59 policies); `payment_decide` and `order_decide` accept the accountant | 3 active logins — salespeople.role = accountant |
| **Warehouse staff** (menu `warehouse`) | `ops_staff.ops_role = 'warehouse'`; the locations module keeps its own `private.wl_staff.role` (operator / supervisor) | `private.ops_role()`; `wh_can_read()` / `wh_can_write()` in every `wh_*` function; `wl_can_read()` / `wl_can_write()` for locations | 2 active (+1 inactive) — ops_staff.ops_role = warehouse; 1 locations supervisor (private.wl_staff) |
| **Logistics driver** (menu `logistics`) | `ops_staff.ops_role = 'logistics'` | `is_logistics()`; `drv_task_action` accepts only the assigned driver, logistics management or a warehouse-scoped user | 1 active — ops_staff.ops_role = logistics (vehicle capacity, home zone and work hours on the row) |
| **Maintenance (manager and technicians)** (menu `maintenance`) | `ops_staff.ops_role = 'maintenance_manager'` or `'technician'` | `is_mnt()` (both), `is_mnt_mgr()` (manager); `mnt_guard()` in every `mnt_*` function; a technician may act only on cases assigned to them | 1 maintenance manager + 3 technicians — ops_staff.ops_role |
| **Marketing operations («Hussam»)** (menu `mktops`) | `ops_staff.ops_role = 'marketing_ops'` | `is_mktops()`; `hs_guard()` in the `hs_*` functions; marketing publish rights through `mkt_can_*` | 1 active — ops_staff.ops_role = marketing_ops |
| **Creative director** (menu `creative`) | `ops_staff.ops_role = 'creative_director'` | `is_creative()`; reviews and publishing need `mkt_publish_guard()` (management) | 1 active — ops_staff.ops_role = creative_director (English UI by default) |
| **Executive assistant (secretary)** (menu `assistant`) | `ops_staff.ops_role = 'secretary'`; `NavRole 'assistant'` (organises management's tasks, no business data) | `private.ops_role() = 'secretary'` | 0 active rows — the role exists in code (ops_role secretary, menu role assistant) but nobody holds it |
| **Customer (partner account portal)** | `partner_logins` (e-mail + bcrypt password) → `partner_users` → `partner_accounts` (portal_enabled, price tier, pickup / delivery flags) | `portal_login` (5 failed attempts lock for 15 minutes) issues a 30-day token stored in `partner_portal_tokens`; every `portal_*` RPC calls `partner_require(p_token)`; preview tokens cannot order | 1 partner account enabled, 95 portal tokens issued, 14 carts (8 open, 6 submitted), 2 portal orders |
| **Partner store staff** | `partner_user_roles.role` per partner user and branch | `partner_rewards_actor(p_token, roles[])`, `partner_staff_has_role()`; each `staff_*` / `partner_*` RPC names the roles it accepts | partner_user_roles: owner_manager 11, store_manager 11, store_salesperson 10, buyer 11, display_supervisor 11, inventory_counter 10 (role grants) |
| **Public links, kiosks and TV** | capability tokens in URLs (`/display/:token`, `/b/:token`, `/m/:token`, `/f/:token`, `/locations/:token`, `/verify/:token`, `/order/:token`) and TV codes (`/:tvCode`, `/tv`) | each RPC resolves the token itself; these run as the `anon` role (236 anonymous RPCs) | anyone holding a link or a TV code |
| **Automation (cron, Edge Functions, AI agents)** | pg_cron schedules call SQL or Edge Functions through `pg_net`; functions run with the service role | `actor_role()` returns `system` when there is no signed-in user; most functions are SECURITY DEFINER | 138 pg_cron jobs, 61 Edge Functions, 21 AI agents |

Menu groups in `nav-config.ts`: **SALES** = sales + manager · **ALL** = sales + manager + accountant · **EVERYONE** = sales, manager, accountant, maintenance, logistics, warehouse, mktops, creative. `tech` (1 login) is a technical account: it is excluded from salesperson scoping and has no menu role. `admin` is accepted by the predicates but no login carries it. The `assistant` menu role (ops role `secretary`) has no active person.

## 2. Cross-role workflows

### 2.1 Order to cash

![order to cash](diagrams/wf_order_to_cash.mmd)

| Role | Screen | Function | Status change | Today |
|---|---|---|---|---|
| Sales rep | `/orders/new` | `createOrder` (store → `orders` + `order_items`), then `backorder_create`, warehouse priority, quote link, opportunity sold, voice link, customer docs | `status = new`; `approval_status = pending` when overdue / stock check, else `not_required` | 13 orders: 9 new · 2 accepted · 1 preparing · 1 cancelled |
| Customer | `/p/:token` | `portal_order_confirm` (agreement SHA, OTP) → `portal_order_submit` | `orders` row `CAT-…` + `partner_orders` | 2 portal orders · 14 carts |
| Marketing ops | `/hussam/order` | `hs_capture_start` → OCR / `ai-order` → `hs_order_create` | `orders` row with approval and priority | 2 captures |
| Management / accountant | `/approvals` | `order_decide(p_order, p_approve, p_note)` | `approval_status` pending → approved \\| rejected (reason required) | 10 approved · 3 not required |
| Sales rep / accountant | `/orders` | `partner_order_confirm` / `partner_order_decline` | portal order accepted into the flow | — |
| Warehouse | `/warehouse/prepare` | `wh_start` | `new` / `accepted` → `preparing`; `wh_order_lines` created; shipping method defaulted from the city | 1 preparing |
| Warehouse | `/warehouse/order/:id` | `wh_scan`, `wh_set_qty`, `wh_short`, `wh_report_issue` | line quantities; shortages open `wh_issues` | lines table empty today |
| Management | `/approvals` | decision on `wh_issues` | `ship_partial` \\| `wait` | — |
| Warehouse | `/warehouse/order/:id` | `wh_complete(p_order, p_packages)` | `preparing` → `ready`; driver task created when method = driver; rep notified | — |
| Warehouse | `/warehouse/ready` | `wh_handoff` \\| `dlv_branch_send` | driver → `handed` (logistics task, driver notified) · courier → `shipped` (Aramex / SMSA AWB) · pickup · branch → custody event, Jeddah reps notified | — |
| Driver | `/driver/plan`, `/driver/task/:id` | `route_board` → `route_publish` → `route_start`; `drv_task_action`; `drv_add_proof` | `pending` → `picked_from_warehouse` → `on_the_way` → `arrived` → `delivered` \\| `failed` → retry | 11 tasks (mostly warranty) · 3 proofs · 2 plans |
| Finance | `/accounting`, ERP | official invoice (ERP / Frappe), `addInvoice` | `invoice_status` not_invoiced → invoiced | 7 invoiced · 5 not invoiced |
| Sales rep → accountant | `/collections`, `/accounting` | payment recorded → `payment_decide` | `submitted` / `handed_over` → `confirmed` \\| `rejected` | 8 confirmed · 1 rejected · 34 promises |
| Finance / rep / agent | `/collections-queue` | `receivables_aging`, `collections_queue`, `collections_decide` (approve, reject, snooze, resend) | WhatsApp reminder sent; promise logged | 1,552 receivable rows · 300 aging activities |

### 2.2 Warranty and maintenance

![warranty](diagrams/wf_warranty_maintenance.mmd)

Requests (`mnt_requests`: 283 in service, 11 cancelled) arrive by courier (SMSA shipments, 156), by the driver (`warranty_pickup` tasks) or walk-in. `mnt_receive` creates one case per unit; `mnt_case_action` moves it through `assigned` → `under_diagnosis` → `waiting_parts` / `repair_in_progress` → `qa_required` → `repaired`, or `no_fault` → `ready_for_customer`, or `out_of_warranty` → `rejected_warranty`, or the replacement path approved by the maintenance manager (342 replacements). Return to the customer is by SMSA label or a `warranty_return` driver task, then `closed`. 11,160 cases exist, 11,142 closed (historical imports included); 1,097 units; 686 risk alerts; supplier claims and reports are built but their tables are empty.

### 2.3 Expenses, visits and creative content

- **Expenses** (every employee): `exp_save` → receipts (`expenses` bucket, `expense-ocr`) → `exp_submit` (`draft` / `needs_clarification` → `submitted`, duplicate scan) → manager or accountant review → `approved` → `reimbursed`. Observed: 2 submitted, 4 approved, 6 reimbursed.
- **Field visits** (sales): `fv_generate_plan` / `fv_generate_week` → `planned` → `fv_check_in` (own visit, today, GPS) → check-out → photos → AI photo review on `/visits/manage`. Observed: 19 visits, all `missed`.
- **Creative content**: request or idea → task `idea` → `planned` → `shooting` → `editing` → `ready_for_review` → management `cr_review_decide` → `approved` / `revision_required` / `rejected` → asset registered in the marketing library. Observed: 3 tasks.

## 3. Role by role

### 3.1 Management (owners)

![wf_manager](diagrams/wf_manager.mmd)

**Who:** 2 active logins (+1 inactive) — salespeople.role = manager.  
**Defined by:** `salespeople.role = 'manager'` (the code also accepts `admin`); `profile.canManage` in the app; `ownersOnly` menu flag.  
**Database check:** `private.current_app_role()` → `is_mgmt()` / `is_manager()` (manager, admin) and `is_finance()` (manager, admin, accountant); 88 RLS policies test the literal `'manager'`, 103 call `is_mgmt()`.  
**Client gate:** `ManagerOnly`, `useIsManagement`, `RouteGate`; every SALES / ALL / EVERYONE menu group includes the manager.

The two owners run the company view: every sales screen plus approvals, team and targets, pricing, profit, commercial programmes, AI centre and administration. A manager can also work in «محفظتي» (own portfolio, served as that portfolio's salesperson) and «معاينة» (preview as another user, writes refused).

**Implemented workflows**

1. **Daily control**
   - `/today` and `/home` — the in-memory database built at boot (14 RPCs + paged table reads) feeds the cards: approvals waiting, assigned tasks, overdue work, alerts
   - `/manager` — month sales, aging, trends, top products, per-rep performance, all computed in the browser from the loaded rows
   - `/exec-health`, `/ai-center/data-health`, `/order-intel` — health boards read through RPCs
2. **Approve and decide**
   - `/approvals` — 12 queues loaded in parallel: order approvals (`order_decide`: approved or rejected with a reason; allowed for manager, admin, accountant), credit-note and sample requests (`/requests`), expenses, AI approvals (`ai_approval_decide`), collections messages (`collections_decide`: approve, reject, snooze, resend)
   - payments: `payment_decide` (confirmed / rejected) — finance roles only
   - warehouse shortages: decide ship-partial or wait on `wh_issues` before `wh_complete` can finish an order
   - maintenance replacements: approve `waiting_replacement_approval` → `replacement_approved`
   - creative content: `/creative/review` → `cr_review_decide` (approved / revision_required / rejected)
   - invoice corrections (`icr_*`), rebate exceptions (`rb_*`), price-guard alerts (`/price-monitor`)
3. **Team and targets**
   - `/team` performance and data quality; `/tasks` team board (`tb_*`, 313 tasks: 238 new, 8 in progress, 64 done)
   - targets admin writes `sales_targets` directly from the browser (0 rows today)
   - `/visits/manage` (field-visit follow-up; opening the page re-runs AI photo review), `/leads/manage` headhunter (`hh_*`, 3,543 leads)
   - preview another user (`preview_whoami` confirms the server answers as that person) and switch to «محفظتي»
4. **Pricing, profit and purchasing**
   - `/pricing`, `/price-monitor`, `/prices` (price intelligence), `/profit`, `/customer-pricing`, `/purchasing`, `/inventory-intel`
   - only managers and accountants may change a line price or discount (`useCanEditPrice`, enforced again in the database)
5. **Commercial programmes and AI**
   - partner deals / points / rewards / analytics (`/partner-*`), `/offers`, `/cross-sell`, `/where-to-buy`, `/ads`, `/whatsapp-ai`, `/seasonal`
   - `/ai-center/*`: 21 agents, 1,815 runs, 696 approvals routed to the inbox; `/my-decisions`
6. **Administration**
   - `/master-data` (Excel → `md_stage` chunks → apply → full reload), `/erp` (`erp_sync_now`, mapping, issues, reconciliation), `/frappe-invoices` (official invoices), `/notifications/admin`, `/settings`, HR (`hr_*`), `/warehouse/audit/review` and settings, `/maintenance/settings` and `/maintenance/risk`

**Usage today:** Approvals in the data: 10 orders approved, 3 not required; 696 AI approvals; 1,477 marketing reviews; 3 creative tasks in flight.

**Screens this role can open (204)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/creative/` | استوديو الإبداع | Home & daily work | `cr_home (cr.home) / cr.ideaRespond` |
| `/creative/ai/` | الاستوديو الذكي | Home & daily work | `cr_ai_* ai.context() / ai.recent(12) / cr.search(q)` |
| `/creative/banners` | بانرات بوابة العملاء | Home & daily work | `cr_banner_* (cr.banners / bannerSubmit / bannerArchive / bannerSave / campaigns)` |
| `/creative/calendar` | تقويم المحتوى | Home & daily work | `cr_calendar (cr.calendar(from,to))` |
| `/creative/campaigns` | الحملات الإبداعية | Home & daily work | `cr_campaign_* (cr.campaigns / cr.campaign(id) / cr.campaignSave)` |
| `/creative/content` | المحتوى — كل الأعمال | Home & daily work | `cr_tasks_list` |
| `/creative/info` | طلبات معلومات المنتجات | Home & daily work | `cr_info_* (cr.infoList(status) / cr.infoAnswer)` |
| `/creative/products` | أولوية المنتجات ومعلوماتها | Home & daily work | `cr_product_priority / cr_products (cr.priority(filter,60) / priorityAdjust / cr.products(q,brand,status,limit))` |
| `/creative/trends` | الترندات | Home & daily work | `cr_trends (ai.trends(status) / ai.archiveTrend)` |
| `/home` | الرئيسية | Home & daily work | `store.ts useDB / repository / analytics / followups / payment-calendar / team-tasks (in-memory db) + use-opps useOpenOpps`, `TodayInbox + SecretaryCard + CoachHomeCard + WaReadyCard + HotCustomersCard + PromissoryHomeCard + CorrectionsHomeCard + ReadyCard + NewArrivalsCard + OfficeCountCard` |
| `/hussam/tasks` | مهامي ونقاطي | Home & daily work | `hs_tasks / hs_task_review / hs_task_template_save (loadHsTasks / reviewTask / saveTaskTemplate) + TaskCard (hs_task_done + evidence upload) + OfficeCountCard` |
| `/my-day` | يومي — سكرتيري | Home & daily work | `secretary_today (useBrief) / secretary_status (secretaryStatus health check) / listReminders(14) / loadChatHistory(12) / saveReminder (idem_key) / reminderAction / createPersonalTask / clearChat` |
| `/my-decisions` | قراراتي | Home & daily work | `od_list x2 (loadDecisions open + done in parallel) / od_decide / od_undo`, `dvt_translations loadTranslations (whole list, filtered client-side) / okTranslation / rejectTranslation`, `dsn_day loadDay x4 (today + yesterday x hf_clean + hf_features) + designUrls (signed URLs) + decideDesigns`, `useApprovalInbox (approvals-inbox fan-out across every approval queue)` |
| `/offers` | عروض الأسبوع | Home & daily work | `offer_home / offer_sheet(id) / offer_item_set (one RPC per checkbox tick / price blur / cost entry) / offer_sheet_regenerate / offer_sheet_confirm(id, days) / offer_sheet_end`, `offer-sheet-export exportOfferSheet` |
| `/ready` | موجز العميل | Home & daily work | `brief.ts loadSuggestions(5) / loadBrief(customerId) (one payload) / markBriefOpened(customerId, mode) on every open / logOutcome({...}) ; buildBrief / answer computed client-side`, `customer-search useCustomerSearch(q) (server hits merged with the in-memory repo)`, `store.ts actions.addActivity / addFollowUpTask / addPromise after logOutcome`, `StatementButtons + CustomerBackorders + ReadyIntentCard` |
| `/seasonal/` | الذكاء الموسمي | Home & daily work | `si_* via seasonal.ts: home({season}) / research / radar({status, q, min_score, own_brand, season}) / runs / opportunities / decideOpportunity / oppFinancials / setOppFinance / bundles / generate / tasks / createTask / seasons / saveSeason / reports` |
| `/ads` | إعلانات الذكاء الاصطناعي | Sales & customers | `ads_* (adsApi.home / generate / decide / writeCopy / push / save / setKeys / clearKeys / snapConnect / saveSettings)` |
| `/catalog-center` | مركز كتالوجات المخزون | Sales & customers | `cls_* (loadClsCenter / loadClsBrand / clsRegenerate / clsBrandSave / clsDecide / clsRollback / clsTemplateDecide / clsVariantLabelSet / clsShareMessage / clsShareLog / clsSettingsSave)` |
| `/churn-radar` | رادار العملاء | Sales & customers | `cg_* (growth.radar(rep) / growth.churn(view,rep) / growth.act / growth.lowStock(30) / growth.setLowStockMode)` |
| `/coverage` | خريطة العملاء والتغطية | Sales & customers | `cov_* (covMap(range) / covReviewList / covReview / covNoLocation / covEnqueue / covRunNow / covSave / covState / covCoverage)` |
| `/cross-sell` | الاقتراحات الذكية | Sales & customers | `xs_* (xsAdmin.insights(days) / links(q) debounced 300 ms / facts(id) / saveLink / deleteLink / review(status) / decide / rules / setRule / setSetting)` |
| `/customer-data` | جودة بيانات العملاء | Sales & customers | `cdq_* (cdq.overview(rep) / cdq.customer(id) / cdq.fieldResolve / cdq.reviewList / cdq.reviewResolve / cdq.importPreview / cdq.importApply)`, `hussam-quotes.ts loadNewCustomers / loadNcFields / resolveNewCustomer`, `customer-followup-export downloadRepFile` |
| `/customer-intel` | ذكاء العملاء | Sales & customers | `ci_dashboard / ci_rows (intentApi.dashboard(days,rep) / intentApi.rows({limit:5000}) for Excel)` |
| `/customers/` | العملاء | Sales & customers | `payment-behavior useAllPaymentBehavior / useLastPayments; pn states usePnStates`, `StatementMenu / StatementMiniButtons / ReportDownload` |
| `/hussam/opportunities` | فرص البيع — عملاء عبدالله | Sales & customers | `hs_opportunities loadHsOpps(type, q)` |
| `/inventory-connections` | ربط مخزون العملاء | Sales & customers | `ps_staff_* (staffConnections.list / requests(scope) / setRequest / file(id) base64 image)` |
| `/leads/` | عملائي المحتملين | Sales & customers | `leads_list leadsList({view, status, limit: 30, offset})` |
| `/leads/manage` | صائد العملاء | Sales & customers | `hh_status / hh_dashboard / leads_list / leads_categories / leads_cities / leads_reps / leads_review / hh_queue_search / hh_set_places_key (hhStatus / hhDashboard / leadsList / listCategories / listCities / listReps / review / queueSearch / setPlacesKey)` |
| `/marketing/` | المحتوى التسويقي | Sales & customers | `mkt_catalog (loadCatalog — entire catalog client-side, 40 per page) + mkt_overview (loadOverview) + mkt_brand_docs (loadBrandDocs) + mkt_item_rrps (loadItemRrps(true)) on open; createPack / createPricedPack; sales-opps loadCustomerReorder(cust); push-blocks usePushBlocks; live-modules useLiveModules` |
| `/marketing/assistant` | رؤى مساعد المنتج | Sales & customers | `pa_insights`, `pa_report_decide` |
| `/marketing/brands/` | هوية البراندات | Sales & customers | `bk_home (brandKit.home)` |
| `/marketing/certificates` | شهادات نقاط البيع المعتمدة | Sales & customers | `cert_home / cert_brand_buyers / cert_request / cert_update / cert_renew / cert_settings_save / cert_template_save / cert_customer_search (loadCertHome / loadBrandBuyers / requestCerts / updateCert / renewCert / saveCertSettings / saveTemplate / searchCustomers 250 ms)` |
| `/marketing/designs` | تصاميم اليوم | Sales & customers | `dsn_day / dsn_library({limit 40, offset}) / dsn_decide / dsn_regenerate / dsn_run_now / dsn_track (loadDay / loadLibrary / decideDesigns / regenerateDesign / runDesignerNow / track(id, view\|copy_caption))`, `HiggsfieldSettings component` |
| `/marketing/display` | فيديوهات شاشات العرض | Sales & customers | `dv_* (loadLibrary — whole video library client-side / loadStaffPlaylists / addVideo / replaceVideo / updateVideo / decideVideo / decideMany / deleteVideos / undeleteVideos / saveStaffPlaylist / archiveStaffPlaylist / createStaffLink / revokeStaffLink / createBundle / setPlaylistLogoData (logo as data URL) / setPlaylistScreen / copyCustomerLogo / clearPlaylistLogo / trackStaff) + dvr_review loadReview({limit:1}) only for a count + dvt loadTranslations() whole list only for a count + loadFindsCounts` |
| `/marketing/expert` | خبير المنتجات | Sales & customers | `px_admin_home(p_days 30) / px_support_list / px_support_update / px_kb_list (250 ms) / px_kb_decide / px_kb_history / px_kb_save / px_feedback_list / px_feedback_decide / px_settings_set / mis_customer_search (250 ms)`, `price-intel.ts searchProducts (250 ms)` |
| `/marketing/identity` | هوية العملاء التسويقية | Sales & customers | `mis_admin_overview(p_days) / mis_customer_search (300 ms) / mis_settings_set / mis_reel_rules / mis_asset_rule_set` |
| `/marketing/launch` | تدشين المنتج الجديد | Sales & customers | `launch_home / launch_products_search (250 ms, also fired on mount with an empty query) / launch_create / launch_get / launch_update / launch_recipient_set / cert_customer_search (loadLaunchHome / searchLaunchProducts / createLaunch / loadLaunch / updateLaunch / setRecipient / searchCustomers)` |
| `/marketing/promote` | سوّق واربح نقاط | Sales & customers | `pe_* (promote-earn.ts: overview / saveSettings / saveRates / saveCampaign / review / decide / payouts) + reelsAdmin (reels.ts) + price-intel searchProducts`, `mis_customer_search` |
| `/marketing/reels` | ريلز المنتجات | Sales & customers | `reels.ts reelsAdmin.list() / searchProducts(q) (250 ms debounce) / upsert({...}) / variants(reelId) / variantsBulk(reelId, rows) / analytics({from, to, campaign, brand})` |
| `/marketing/reels-drive` | مدير محتوى الريلز | Sales & customers | `rd_manager (rd.manager x3 tabs) / rd_asset / rd_publish / rd_job_start / rd_job_report / rd_import_report / rd_source_set / rd_requeue / rd_reconciliation / rd_performance / rd_override / rd_archive` |
| `/marketing/video-agent` | وكيل الفيديو المميز | Sales & customers | `pva_home / pva_candidates_list(p_status, p_limit 80) / pva_run_request / pva_review` |
| `/marketing/video-library` | مكتبة الفيديوهات الذكية | Sales & customers | `dv_library_overview / dv_candidates_list({...filters, limit 150}) / dv_candidate_decide / dv_candidate_rights / dv_product_coverage / dv_customer_coverage(p_limit 80) / dv_request_search`, `display-review.ts bulkCandidates (delete / archive / restore up to 100)` |
| `/materials/` | المواد التسويقية | Sales & customers | `mat_list loadMaterials(q, cat)` |
| `/materials/report` | توزيع المواد التسويقية | Sales & customers | `mat_report loadMatReport(days)` |
| `/new-arrivals` | وصل حديثاً | Sales & customers | `new_arrivals (useArrivals(range, rep)) / new_arrival_customers (loadPushCustomers(id, rep)) / addArrivalOpportunity / loadArrivalRule / saveArrivalRule` |
| `/opportunities` | الفرص | Sales & customers | `sales_opps_open (loadOpenOpps — every open opportunity in scope, cached in screenCache) / expected_demand (loadExpectedDemand(days)) / opportunity_stats (loadOppStats(period))`, `OppQualityPanel + WaFunnelPanel + PushBlockPanel + CollectionFirstStrip` |
| `/quotes/` | عروض الأسعار | Sales & customers | `store.ts useDB + quotes.ts scopedQuotes` |
| `/smart-links` | روابط الطلب الذكية | Sales & customers | `smart-links.ts smartLinks.home / requests / activity / preview / create / update / decide / bulk / share / saveCampaign / confirmOrder / declineOrder`, `smart-links.ts otpAdmin.state / save / setKey / test (OTP SMS provider settings; the provider key is typed into the staff UI)` |
| `/where-to-buy` | نقاط البيع والتركيب | Sales & customers | `wtb_* via where-to-buy.ts: wtbAdminHome / wtbAudit / wtbCustomers / wtbProducts / wtbReport / wtbSales / wtbSaleLookup / wtbSaleRecord / wtbSaleVoid / wtbGoogleAdmin / wtbGoogleRun / wtbSave (called from 12 places — one RPC per field or toggle)` |
| `/campaigns` | الحملات | Follow-up & growth | `work_records (actions.createCampaign)` |
| `/coach/` | مدرّب المبيعات — خطة اليوم | Follow-up & growth | `coach_today / coach_team (loadCoach(rep) / loadCoachTeam / snoozeSuggestion / hideCollect)` |
| `/creative/idea` | إرسال فكرة إبداعية | Follow-up & growth | `cr_* (cr.tasks({source:management_idea,archived}) / cr.campaigns / cr.ideaSend)` |
| `/creative/performance` | أداء الإبداع | Follow-up & growth | `creative.ts cr.performance(staff, month) (useLoad) / cr.commissionDecide x2 / cr.targetSet / cr.settingsSet / cr.pointsAdjust / cr.noteAdd / cr.ideaSend / cr.costAdd / cr.commissionCalculate` |
| `/creative/request` | طلب محتوى من الإبداع | Follow-up & growth | `cr_* (cr.myRequests / cr.request)` |
| `/creative/review` | مراجعة المحتوى الإبداعي | Follow-up & growth | `cr_review_queue (cr.reviewQueue / review / bannerDecide)` |
| `/followups` | متابعاتي | Follow-up & growth | `work_records (AddFollowUpButton / FollowUpRow actions)` |
| `/partner-analytics` | لوحة الشركاء | Follow-up & growth | `partner_os_dashboard (partnerAnalytics.dashboard(days))` |
| `/partner-deals` | عروض الشركاء | Follow-up & growth | `partner_* (commercialAdmin.deals / claimDecide / claimCash / perkDecide / offerSave / suggestTargets / setTargets / approve / publish / setStatus / programSet / pointsSync / perkSave / settingsSet)` |
| `/partner-points` | مكافآت الشركاء | Follow-up & growth | `partner-rewards-engine.ts partnerRewards.overview / adjust / savePolicy / saveDiscount / revokeDiscount / saveException / revokeException / staffCap / simulate / cartonStage / cartonApply / cartonDiscard / cartonReport + readCartonSheet (carton Excel parsed in the browser) ; portal-commercial commercialAdmin.perkSave` |
| `/tasks` | مهام المدير | Follow-up & growth | `store.ts useDB team tasks + actions.createTeamTasks / editTeamTask / startTeamTask / completeTeamTask / cancelTeamTask / requestTeamTaskPostpone / decideTeamTaskPostpone / commentTeamTask / viewTeamTask`, `PromissoryTaskActions` |
| `/today` | كل إجراءات اليوم | Follow-up & growth | `store.ts useDB + followups.ts dailyWorkflow / dailySummary + analytics buildTasks / taskStatus ; actions.completeFollowUpTask / markPromiseContacted / markInvoiceContacted / setTask / markPromisePaid / postponeFollowUpTask / postponePromise` |
| `/visits/` | زياراتي | Follow-up & growth | `visits.ts loadDay(date, sp) / loadInsights(sp) / generatePlan(date, sp, force) / generateWeek(sp) / reorderVisits(ids) / addVisit / replaceVisit / rescheduleVisit / cancelVisit`, `CustomerPickSheet` |
| `/accounting` | المحاسبة | Finance | `finance.ts listPayments(pendingOnly) / listInvoices / listUninvoicedOrders / addInvoice`, `icr_counts`, `cdq acctCustomers(new)`, `order_handoff_* `, `(cards) TodayInbox / SecretaryCard / RequestsInboxCard / WarehouseFollowupCard / HrHomeCard / PriceAlertsCard / OfficialInvoicesHealth / InvoiceBrowser / TransferClaimsPanel / NewCustomerDetails` |
| `/calendar` | تقويم الدفعات | Finance | `fv_* loadCalendarVisits(from,to,sp)`, `tb_* loadBoard(mine)`, `app_live_modules` |
| `/collections` | التحصيل | Finance | `finance.ts listPayments()`, `work_records (actions.addPromise / setFollowUp / addActivity)`, `DueStatements / ReportDownload / InvoiceReminderList / PaymentsList` |
| `/collections-bot` | تذكيرات واتساب | Finance | `wa-bot.ts waBot.overview(date) / numberTasks / broadcasts (useAsync x3) + audience / statementPreview / setRep / setIncluded / saveTemplate / saveSettings / saveRule / saveContact / setContact x6 / saveBroadcast / cancelBroadcast` |
| `/collections-queue` | طابور التحصيل | Finance | `collections-queue.ts loadCollectionsQueue(20) / decideReminders(ids,action,opts) / confirmSent` |
| `/credit-protection` | حماية الائتمان — سندات الأمر | Finance | `pn_* (pn.center / pn.mappingQueue / pn.resolveMapping / pn.importRegister / pn.setSettings)` |
| `/erp` | ربط النظام المحاسبي | Finance | `erp_sync_status / erp_sync_now / erp_ack_alert / erp_runs / erp_schedule_update / erp_set_source / erp_backfill_start / erp_cardex_status / erp_cardex_set / erp_documents / erp_document / erp_refresh_document / erp_mapping / erp_map_customer / erp_map_item / erp_confirm_item_suggestions / erp_issues / erp_retry_dead_letter / erp_resolve_issue / erp_recon / erp_cardex_recon / erp_recon_save` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/expenses/review` | مراجعة المصروفات | Finance | `exp_list loadExpenses(all) / loadExpenses(all,from,to) / loadSummary(from,to) / loadCategories / saveCategory` |
| `/frappe-invoices` | الفواتير الرسمية | Finance | `frappe_* (frappeAdmin.state / credentials(url,key,secret) / run(discover\|test_pdf\|sync) / selftest / set / decide / closeIssue)` |
| `/invoice-corrections` | طلبات تعديل الفواتير | Finance | `icr_who useIcrWho + CorrectionList / CorrectionInsights / CorrectionSettings (icr_* RPCs)` |
| `/invoices/` | فواتيري | Finance | `InvoiceBrowser (invoice_list) + CorrectionList (icr_list)` |
| `/marketing/invoices` | (detail page) | Finance | `mki_* (marketing-invoices.ts: list / save / decide / void / units / vendors / periods / settings)` |
| `/master-data` | تحديث الملفات الرئيسية | Finance | `md_status / md_start / md_stage (1,000-row chunks) / md_process(p_apply false then true) / md_fail` |
| `/partner-rewards` | مكافآت موظفي الشركاء | Finance | `pr_admin (partnerRewards.admin) + ReviewTab / RequestsTab / AccountingTab / CampaignsTab / CatalogTab / SerialsTab / NumbersTab / SettingsTab` |
| `/profit` | الأرباح والأداء | Finance | `profit_view (profit.ts loadProfit) / loadMonthlyReport / loadReportMonths / refreshMonthlyReport`, `store.ts useDB + session useSession` |
| `/rebate-control` | المبيعات المستثناة من التارجت | Finance | `rebate.ts rbAccess / rbOverview / rbCustomers x2 / rbCustomerSearch / rbLines / rbPromotions x2 / rbProgramSave / rbProgramReview x2 / rbProgramCancel / rbAdjustRequest / rbAdjustReview x2 / rbAdjustCancel / rbDecisionReview x2 / rbReconcile x2 / rbSettingSet`, `rebate-export exportRebateReport` |
| `/received` | المبالغ المستلمة | Finance | `received_money` |
| `/requests` | طلبات الإشعار الدائن والعينات | Finance | `requests.ts reqCounts() / cnList(box, q) / dsRequests(box, q) / dsUnits(out, q)`, `requests-ui CreditNoteForm / CreditNoteDetail / SampleRequestForm / SampleRequestDetail / UnitDetail` |
| `/whatsapp-ai` | WhatsApp AI | Finance | `wa_ai_* via wa-ai.ts: waAi.home() / contacts() x2 (ChatsView and ContactsView each load the full list) / promises() / reorder() / voice() / campaigns() / audit(denied) / statementPrepare({mode, min_days, vip_only}, original, final) / productResolve(q) / productPrepare(ids, {...}, text) / contactAdd(phone, name) / contactSave(id, patch) (one RPC per toggle) / matchCandidates(id)`, `CampaignSheet + Conversation + ConnectPanel + FollowupsPanel (wa-ai-parts / wa-ai-connect / wa-ai-followups)` |
| `/approvals` | صندوق الموافقات | Operations | `approvals inbox queues`, `work_records (store actions.decideApproval)`, `OrderApprovals / RequestsInboxCard` |
| `/backorders` | الطلبات المؤجلة | Operations | `backorders.ts backorderSummary / listBackorders(scope) / purchasingSignals(days)` |
| `/barcode-review` | مراجعة الباركود | Operations | `barcode_review_* (loadReview(tab,1000) / runScan / decideReview)` |
| `/coach/support` | طلبات الدعم التسويقي | Operations | `coach_support_list / coach_support_update (loadSupportRequests(scope,q) / updateSupportRequest)` |
| `/deliveries` | التوصيل والشحن | Operations | `dlv_board / dlv_cities / dlv_city_save (loadDeliveryBoard(days) / saveCity / useCities)` |
| `/display-samples` | مخزون عينات العرض | Operations | `ds_* (dsOverview / dsUnits(status,q) / dsRequests(box,q) / dsTransferIn)` |
| `/hussam/agency/` | طلبات الدعاية والإعلان | Operations | `hs_agency_orders loadAgencyOrders(scope, q)` |
| `/hussam/documents` | إرسال مستندات العملاء | Operations | `dd_* (loadDocs(status) / markDoc / createDoc / loadCustomerLinks / saveCustomerLinks / loadDocEvents)` |
| `/hussam/samples` | جرد عينات المكتب الشهري | Operations | `osc_* (oscGet(id) / oscHome / oscSettings / oscStartNow) + CountScreen / ReviewView / HistoryPanel / RegisterPanel / SettingsPanel` |
| `/inventory-intel` | ذكاء المخزون والشراء | Operations | `inventory-intel.ts inventoryIntel.reload x10 / runNow x2 / saveNote x2 / save x6 / act x4 / prompt x4` |
| `/jeddah-deliveries/` | توصيل جدة | Operations | `dlv_jeddah_queue / dlv_branch_receive / dlv_assign_driver (loadJeddahQueue / branchReceive / assignDriver) + OrderDeliveryPanel` |
| `/ops-delivery` | عمليات التوصيل | Operations | `drv_drivers (loadDrivers) / drv_my_tasks x2 (loadDriverTasks open + done in parallel) / ops_task_create / ops_task_update`, `hs_customers loadHsCustomers(q, 8) (250 ms) for marketing_ops, otherwise the in-memory repo` |
| `/order-intel` | دقة الطلبات الذكية | Operations | `oi_admin (loadOiAdmin(days)) / oi_mode_set (setOiMode) / oi_alias_decide (decideAlias) + lib/order-intel loadOiConfig(true)` |
| `/orders/` | الطلبات | Operations | `store.ts useDB orders (in-memory) + live-sync.ts confirmPortalOrder / declinePortalOrder / deleteOrder`, `OrderWarehouseFacts + OrderSerialsCard + OrderProofSection + OrderDeliveryPanel + OrderWhPriorityEditor + OrderHandoffLine + ApprovalPill + AddTaskButton` |
| `/orders/stuck` | (detail page) | Operations | `order_stuck_list (stuckOrders) / order_stuck_action (stuckAction: line_price / line_gift / line_ungift / close_invoices / cancel / reopen / note)`, `live-sync.ts loadTransactions`, `ReportDownload` |
| `/price-monitor` | مراقبة الحد الأدنى للسعر | Operations | `mpm_dashboard(cls) / mpm_incidents({view, cls, sev, q}) / mpm_incident_detail / mpm_incident_action / mpm_rules(q) / mpm_rule_set / mpm_rule_update / mpm_rule_cancel / mpm_settings / pi_sellers_list({cls, q}) / pi_seller_update / pi_sellers_import / pi_settings_save / salespeople_list / searchCustomers (250 ms)` |
| `/prices` | ذكاء الأسعار | Operations | `pi_dashboard({brand, seller, as_of, change, q}) / pi_product_detail / pi_listing_decide / pi_identity_save / pi_review_queue / pi_runs_list(30\|1) / pi_settings_save / pi_brands_save` |
| `/products/` | المنتجات والمخزون | Operations | `store.ts useDB + inventory-access salesCatalog / managerInventory / useInventoryAsOf(manager) ; ai-center stockLevels(null) via useAiData (non-managers) ; stock-health useStockHealth(manager) ; useIdentityCatalog` |
| `/purchasing` | مشتريات الموردين | Operations | `pur_dashboard (purchasing.ts purchasing.dashboard) / purchasing.supplier / purchasing.saveOrder` |
| `/serials` | تتبع السيريال | Operations | `sn_whoami (useSnWho) + SerialLookupPanel + OpenSessions / NewSessionForm / SessionView + PolicyPanel / PatternsPanel / ControlPanel / RmaPanel` |
| `/warehouse/` | مستودع تقانة | Operations | `warehouse.ts loadWorkspace() / whAcknowledge(ids) / whStart(id) + maintenance.ts loadTransfers() (every transfer, filtered client-side to requested \| prepared)`, `TodayInbox + SecretaryCard + SerialLookupButton + useLiveModules + useIdentityCatalog` |
| `/warehouse/audit/` | الجرد الشهري | Operations | `audit.ts maCurrent(wh) / maStart / maScan({run, code, product, qty, loc, idem}) / maScanVoid / maSubmit(run, force, idem)`, `cycle.ts ccLineSet / ccSubmit (submitRecounts: one awaited RPC per missing product, then one per recount) + useCountWarehouse` |
| `/warehouse/audit/review` | مراجعة الجرد الشهري | Operations | `audit.ts maReview(runId, wh) / maRuns / maGenerateNow(wh) / maApprove(run, note) + warehouse.ts decideDiscrepancy(id, decision, note)` |
| `/warehouse/audit/settings` | إعدادات الجرد الشهري | Operations | `audit.ts maSettings / maSettingSet(wh, patch) (one RPC per toggle, select or field) / maRuleSave / maRuleRemove / maScopePreview(wh) / maPackSave / maPackRemove + locations.ts wlPutawaySuggest(code) to resolve a typed barcode` |
| `/warehouse/checks/` | الجرد والتصوير | Operations | `warehouse.ts loadChecks(scope, q) / loadDiscrepancies(scope) / lookupCheckProduct(code) / createCheck({kind, product_id, code, shots, instructions, priority, idem})` |
| `/warehouse/cycle/` | جرد اليوم | Operations | `cycle.ts ccToday(wh) / ccLineSet(id, loc, qty, code) / ccLineRemove(line) / ccSubmit(id, null, idem) + useCountWarehouse ; locations.ts wlPutawaySuggest(code) called for every scanned product barcode to verify it` |
| `/warehouse/cycle/insights` | لوحة الجرد اليومي | Operations | `cycle.ts ccDashboard(wh) / ccGenerateNow(wh) / ccRanking(wh, 300) (filtered client-side) / ccSimulate(wh) / ccSettingsSet(key, value) (one RPC per field) / ccProfile(product, wh)` |
| `/warehouse/history` | سجل المستودع | Operations | `warehouse.ts loadWhHistory(from, to, q)` |
| `/warehouse/locations/` | إدارة المواقع | Operations | `locations.ts wlHome()` |
| `/warehouse/locations/insights` | لوحة المواقع | Operations | `locations.ts wlMgmt(30) / wlCountCreate(zone) / wlRecon(state, term) (search on submit) / wlCounts(review) / wlCountDecide(line, decision) / wlIssues(open) / wlIssueResolve(id, handled) / wlAbc(days) (200 rows shown client-side)` |
| `/warehouse/overview` | نظرة إدارة المستودع | Operations | `warehouse.ts loadWhOverview(days) / whReturnDecide(id, decision) / whIssueResolve(id, resolution)` |
| `/warehouse/prepare` | تجهيز الطلبات | Operations | `warehouse.ts loadWhOrders(stage, q) (the all view awaits two loads in sequence; the late view loads every active order and filters client-side) / whStart(id)` |
| `/warehouse/questions` | أسئلة المستودع | Operations | `locations.ts wlWhQuestions() / wlWhAnswer(key, payload) / wlWhApply(key) (linkAll awaits one RPC per answered row)` |
| `/warehouse/ready` | جاهز للتسليم | Operations | `warehouse.ts loadWhOrders(view) (the all view awaits three loads in sequence: ready, handed, shipped; the today filter is applied client-side) / whHandoff(id, {method, packages, courier, tracking_no, recipient}) + delivery.ts branchSend(id)` |
| `/warehouse/returns` | المرتجعات | Operations | `warehouse.ts loadWhReturns(tab, q) / loadWhCustomers(q) (>= 2 chars, per keystroke) / whReturnBegin(null, null, customer, source)` |
| `/warehouse/scan` | استلام / مسح باركود | Operations | `warehouse.ts loadWhLookup(query) then loadWhOrders(active, query, 20) (two sequential awaits per search)` |
| `/warehouse/tasks` | مهام المستودع | Operations | `warehouse.ts loadWhTasks(tab) / whTaskCreate({title, description, priority, deadline_at}) / whTaskDone(id)` |
| `/warehouse/unknown-barcodes` | باركودات غير معروفة | Operations | `locations.ts wlUnknownList() / wlUnknownAnswer(input) / wlUnknownSaveMany(rows)` |
| `/delivery-routes` | مسارات التوصيل | Maintenance & warranty · supervisorOnly | `route_board / route_publish (loadBoard(today,null) / publishRoute)` |
| `/field-reports/` | بلاغات الميدان | Maintenance & warranty | `fr_list loadReports(scope)` |
| `/logistics` | مهام التوصيل والاستلام | Maintenance & warranty · supervisorOnly | `mnt_logistics_tasks (loadLogisticsTasks(true) + loadLogisticsTasks(false) sliced 100 client-side) / mnt_logistics_update` |
| `/maintenance/` | لوحة الصيانة | Maintenance & warranty | `mnt_dashboard / mnt_my_explanations / mnt_tech_metrics(p_days) / mnt_quality(p_days, p_include_history) / mnt_alert_explain` |
| `/maintenance/cases/` | حالات الصيانة | Maintenance & warranty | `CasesList (mnt-cases-list: mnt_cases list)` |
| `/maintenance/counts` | الجرد | Maintenance & warranty | `mnt_counts / mnt_count_lines / mnt_count_expected / mnt_variances (loadCounts / loadCountLines / loadCountExpected / loadVariances(false) then filtered by count_id client-side) + mnt_count_start / mnt_count_line / mnt_count_submit / mnt_count_review / mnt_variance_update / mnt_count_line_set_product / mnt_count_line_update` |
| `/maintenance/history` | (detail page) | Maintenance & warranty | `mnt_history_whoami / mnt_history_analytics / mnt_history_devices (searchDevices, 300 ms) / mnt_import_overview / mnt_import_rows / mnt_import_aliases / mnt_import_models / decideAliases / decideModel / decideRows / searchImportCustomers` |
| `/maintenance/inventory` | مخزون الصيانة | Maintenance & warranty | `mnt_stock / mnt_units([pool], 3000) / mnt_part_issues / mnt_adjustments / mnt_corrections / mnt_variances(true) + mnt_unit_approve_registration / mnt_unit_test / mnt_unit_move / mnt_unit_scrap / mnt_adjustment_request / mnt_unit_register / mnt_part_issue / mnt_part_settle / mnt_adjustment_decide / mnt_correction_decide` |
| `/maintenance/my` | مهامي في الصيانة | Maintenance & warranty | `CasesList mine=staffId` |
| `/maintenance/report` | (detail page) | Maintenance & warranty | `maintenance-report.ts loadReport / saveReport / searchReport / loadQuality / saveDiagnosis / saveSettings / repairResult / exportRows + maintenance-report-summary buildSummary` |
| `/maintenance/requests` | طلبات الضمان الجديدة | Maintenance & warranty | `mnt_requests (loadRequests(true), filtered client-side) + mnt_request_set_route / mnt_request_update / mnt_shipment_event / mnt_shipment_create / mnt_receive / mnt_create_request_direct / mnt_customer_search (q is a useLoad dep >= 2 chars, no debounce)` |
| `/maintenance/risk` | الرقابة والمخاطر | Maintenance & warranty | `mnt_alerts (loadAlerts — every open + closed alert, filtered client-side) / mnt_alert_comments / mnt_alert_detail / mnt_rules + mnt_risk_scan_now / mnt_alert_action / mnt_rule_update` |
| `/maintenance/rma` | RMA وتقارير الموردين | Maintenance & warranty · supervisorOnly | `mnt_claims({supplier, historical}) / mnt_reports / mnt_report_preview(p_supplier, p_period) / mnt_report_generate / mnt_report_set_status / mnt_recovery_summary + mnt_claim_status / mnt_recovery_record / mnt_claims_ship` |
| `/maintenance/settings` | إعدادات الصيانة | Maintenance & warranty · supervisorOnly | `mnt_ref (loadRef(force)) / mnt_mappings / mnt_product_config + mnt_settings_save(p_kind: fault_code \| location \| model_mapping \| product_config) / mnt_history_unlinked(p_q) / mnt_history_link_customer / mnt_customer_search (per keystroke >= 2 chars)` |
| `/maintenance/transfers` | التحويلات | Maintenance & warranty · supervisorOnly | `mnt_transfers / mnt_replacement_flows(null, 60) / wh_transfer_edits (loadTransferEdits, mgmt) + mnt_transfer_request / mnt_transfer_edit / mnt_transfer_cancel / mnt_transfer_dispatch / mnt_transfer_receive / mnt_transfer_reconcile` |
| `/warranty` | ضمان عملائي | Maintenance & warranty | `warranty-ui loadSalesRequests() (every request of the rep, grouped and filtered client-side, 40 per page)` |
| `/ai-center/` | مركز الذكاء | Techana AI | `ai_* getOverview / listFindings(limit 300) / listAgents / agentHealth` |
| `/ai-center/activity` | سجل نشاط الذكاء | Techana AI | `ai_* listActivity(limit 100+, filters) / listAgents` |
| `/ai-center/agents/` | الوكلاء | Techana AI | `ai_* getOverview / listAgents / agentHealth` |
| `/ai-center/approvals` | مركز الموافقات | Techana AI | `ai_* listApprovals / listAgents / decideApproval / markApprovalExecuted` |
| `/ai-center/brief` | الملخص التنفيذي | Techana AI | `ai brief` |
| `/ai-center/data-health` | صحة البيانات | Techana AI | `ai_* listDataSources` |
| `/ai-center/decisions` | مركز القرارات | Techana AI | `ai_* decisionCenter(60) / findingAction` |
| `/ai-center/health` | صحة الوكلاء | Techana AI | `ai_* agentHealthBoard` |
| `/ai-center/insights` | الرؤى والتنبيهات | Techana AI | `ai_* listFindings(includeClosed) / listAgents` |
| `/ai-center/settings` | إعدادات الذكاء | Techana AI | `ai_* listSettings / listAgents` |
| `/ai-center/team/` | فريق الذكاء | Techana AI · ownersOnly | `ai_* listChatContacts / chatHealth` |
| `/exec-health` | صحة التنفيذ | Administration & settings | `exec_health` |
| `/manager` | لوحة الإدارة | Administration & settings | `store.ts useDB / repository / analytics (in-memory db: monthSales, agingTotals, monthlyTrend, topProducts, customerInsight for EVERY customer, opportunities, spPerformance)`, `PaymentBehaviorOverview + ReadyStatsPanel + DataHealthPanel + PriceAlertsCard + SetupBanner + DataBanner` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/notifications/admin` | مركز إدارة الإشعارات | Administration & settings | `notifications.ts fetchAdminOverview / fetchDeliveries / fetchPreview (useAsync) + adminSave called from 15 places (one RPC per toggle or field) / runNow / sendTest` |
| `/reports` | التقارير | Administration & settings | `store.ts useDB + repository monthlySummary / salesperson / allSalespeople / products / dataUntil ; analytics scopeCustomers / topProducts` |
| `/settings` | الإعدادات والبيانات | Administration & settings | `MfaSetupCard (auth MFA) + CompanySettingsCard (statement-ui) + StyleProfileCard` |
| `/team` | فريق المبيعات والأهداف | Administration & settings | `repository sellingTeam / dataQuality + analytics spPerformance` |
| `/visits/manage` | متابعة الزيارات | Administration & settings | `visits.ts loadOverview(from, to) / loadReviewQueue(50) / loadSettings / updateSettings / sweepPhotoReviews (fired on every page open)` |
| `/ai-center/agents/$code` | (detail page) | other | `ai_* getAgent / agentHealth / listAgents / listFindings(agent) / listFindings(agent,limit 100) / listRuns / listSettings / runAgentNow / setAgentStatus` |
| `/ai-center/team/$code` | (detail page) | other | `ai_* listChatContacts / getAgent / listChatMessages / newAgentThread` |
| `/ai-center/team/reports` | (detail page) | other | `agent-workbench listReports / regenerateReport / deleteReport`, `ai_* listChatContacts` |
| `/ai-center/usage` | (detail page) | other | `ai_usage_overview / ai_feature_set / ai_api_caps_set` |
| `/creative/ai/$agent` | (detail page) | other | `cr_ai_* ai.package(id)` |
| `/creative/ai/chat` | (detail page) | other | `cr_ai_* ai.package / ai.recent(30)` |
| `/creative/ai/package` | (detail page) | other | `cr_ai_* ai.package(id)` |
| `/creative/item/$id` | (detail page) | other | `cr_* (cr.task / status / review / archiveAsset / comment / resolve / save / campaigns / infoCancel / metricsAdd / mgmtSet / noteAdd)` |
| `/creative/product/$id` | (detail page) | other | `cr_product_* (cr.product(id) / factSave / factRetire / productFlag)` |
| `/creative/shoot/$id` | (detail page) | other | `cr_task / cr_shots_save (cr.task / cr.shots)` |
| `/customers/$customerId` | (detail page) | other | `customer_brief (loadBrief)`, `pn_* usePnCustomer / usePnLive; cp_* useCpWho; payment-behavior usePaymentBehavior / useLastPayments`, `fv_* addVisit; work_records actions.addActivity`, `~30 embedded panels (StatementPanel, AccountHealthCard, RebateCustomerCard, CustomerBackorders, CustomerInsights, CustomerIntentPanel, CustomerWaPanel, PricingTypeChip, PromissoryHeaderChip, WaContactsPanel, CustomerPricingPanel, PromissoryCard, CustomerOfficialInvoices, CustomerDocsPanel, CustomerProfilePanel, CustomerOrdersPayments, PaymentBehaviorPanel, CustomerOverdueExposure, InvoiceBrowser, CustomerCorrectionsPanel, CustomerProducts, CustomerSerialsCard, CustomerWarrantyTab, CustomerMaintenanceHistory, CustomerReturnsPanel, Partner* panels, CustomerRequestsTab, CustomerVisits)` |
| `/customers/new` | (detail page) | other | `finance.ts createCustomer / updateCustomerDocs`, `session.ts reloadLiveData` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/field-reports/$id` | (detail page) | other | `fr_* (loadReport / setReportStatus / commentReport)` |
| `/field-reports/new` | (detail page) | other | `fr_* (loadContext / searchCustomers debounced 300 ms / createReport with idempotency_key)` |
| `/hussam/agency/$id` | (detail page) | other | `hs_agency_* (loadAgencyOrder / saveAgencyOrder / setAgencyStatus / attachAgencyInvoice)`, `loadMaterials('', null)` |
| `/invoices/$invoiceId` | (detail page) | other | `store.ts useDB / repo.invoices (in-memory) + openInvoice (invoice_view) + PromiseRow / AddPromiseButton / RecordPaymentButton / CorrectionButton` |
| `/jeddah-deliveries/$taskId` | (detail page) | other | `TaskPage (driver-task-page: drv_* + proof upload)` |
| `/leads/$id` | (detail page) | other | `lead_detail / leads_reps / leads_review / link_quotation (leadDetail(id) / listReps / review([id], action, p) / linkQuotation)`, `store.ts getDB / scopeCustomers` |
| `/maintenance/cases/$caseId` | (detail page) | other | `mnt_case (loadCase) / mnt_units (loadUnits) / mnt_replacement_flows + mnt_case_update / mnt_case_action / mnt_unit_custody / mnt_issue_replacement / mnt_shipment_create / mnt_correction_request / mnt_claim_create` |
| `/marketing/$itemId` | (detail page) | other | `mkt_item (loadItem) + mkt_overview (loadOverview — whole-library brand stats fetched only to read can_manage) + mkt_item_rrps (loadItemRrps — all RRPs to read one) + decideAsset / decideReview / saveTexts / addAsset` |
| `/marketing/brands/$brand` | (detail page) | other | `bk_* (brandKit.brand(key) / refresh / setAsset / saveBrand / upload)` |
| `/marketing/review` | (detail page) | other | `mkt_overview (loadOverview, used as the permission gate) + mkt_reviews (loadReviews — every open review, client filters, 30 per page) + decideReview` |
| `/materials/$id` | (detail page) | other | `mat_* (loadMaterial / moveMaterial with idem key / updateMaterial) + RequestMaterialSheet / CustomerOrStore` |
| `/materials/new` | (detail page) | other | `mat_create createMaterial` |
| `/materials/request/$id` | (detail page) | other | `mat_request / mat_request_advance (loadMatRequest / advanceMatRequest) + QuickExceptions` |
| `/materials/requests` | (detail page) | other | `mat_requests loadMatRequests(scope, q)` |
| `/orders/new` | (detail page) | other | `store.ts actions.createOrder / linkQuoteOrder (orders + order_items through the store) ; finance.ts updateCustomerDocs ; backorders.ts createBackorders / createBackordersWhenSaved ; sales-opps oppAction(sold) ; voice-order linkVoiceOrders ; warehouse-links saveWhPriorityWhenSaved ; overdue.ts useCustomerOverdue ; useLastPayment ; customer-pricing useApplyCustomerPrices ; gift-offers useStaffGiftOffers ; order-backorders useOrderStockCheck`, `CustomerDocsPanel + OrderCustomerData + CrossSellPanel + PromissoryOrderNotice + PayOrderNote + ExpectedDelivery + OrderProductBrowser` |
| `/products/$productId` | (detail page) | other | `product_opportunity_360 (product-opp.ts loadP360(productId, salesperson) — one payload cached in screenCache) + p360Bulk(productId, customerIds)`, `useP360Actions (p360-ui) + ProductContentAssistant + PushBlockBanner + ProductInterestButton + ProductBarcodesPanel + ProductSerialsCard + ProductInsights (on demand) + useStaffGiftOffers`, `p360-export p360Excel / p360Text` |
| `/quotes/$quoteId/` | (detail page) | other | `store.ts actions.requestApproval / logQuote / duplicateQuote / setQuoteStatus + recordsOnServer() ; repo.product ; inventory-access salesProduct` |
| `/quotes/$quoteId/edit` | (detail page) | other | `store.ts actions.saveQuote(draft, id)` |
| `/quotes/new` | (detail page) | other | `store.ts actions.saveQuote + sales-opps oppAction(opp, quote, {notes, value})` |
| `/seasonal/bundles/$id` | (detail page) | other | `si_* via seasonal.ts: bundle(id) / decide / saveBundle (one RPC per qty blur, swap or remove) / alternatives / compatDecide / financials(id) (si_bundle_financials, two finance viewers, server-enforced) / setPrice / refreshContent` |
| `/seasonal/prices` | (detail page) | other | `cw_* via price-watch.ts: priceWatch.home(query) (search on submit) / alertsSeen / runNow({watch_id \| product_id}) / setActive / watch(id) / searchProducts / save` |
| `/visits/$visitId` | (detail page) | other | `visits.ts loadVisit(id) / loadSettings / checkIn(id, gps, note) / checkOut(id, {...}, gps) + sales-opps loadCustomerOpps(customerId)`, `visits-ui PhotoAiNote / ReviewActions / EvidenceDetail` |
| `/warehouse/checks/$id` | (detail page) | other | `warehouse.ts loadCheck(id) / startCheck / cancelCheck / submitCheck(id, qty, note, idem) / decideDiscrepancy(id, decision, note, ref)` |
| `/warehouse/locations/$code` | (detail page) | other | `locations.ts wlLocation(code) / wlSlotEdit(link \| unlink \| move, code, loc, to)` |
| `/warehouse/locations/count` | (detail page) | other | `locations.ts wlCounts(open) / wlCountOpen(loc, true) / wlPutawaySuggest(code) per scanned product / wlCountSubmit(countId, lines, idem)` |
| `/warehouse/locations/find` | (detail page) | other | `locations.ts wlSearch(query) (on submit or scan, >= 2 chars)` |
| `/warehouse/locations/labels` | (detail page) | other | `locations.ts wlLocations(false)` |
| `/warehouse/locations/manage` | (detail page) | other | `locations.ts wlLocations(true) / wlLocationSave(patch) (one RPC per toggle, select or rename) / wlImportReport() / wlImportCommit() / wlLegacyDecide(label, approve \| reject, target) / wlStaffList() / wlStaffSet(email, active, _, role)` |
| `/warehouse/locations/map` | (detail page) | other | `locations.ts wlLocations(false)` |
| `/warehouse/locations/move` | (detail page) | other | `locations-move MoveFlow (mode move)` |
| `/warehouse/locations/putaway` | (detail page) | other | `locations-move MoveFlow (mode putaway)` |
| `/warehouse/note/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whAcknowledge([id]) / whStart(id) / whSetPackages(id, n)` |
| `/warehouse/order/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whScan(id, code) / whSetQty(id, line, qty) (one RPC per + or - tap, then a full reload) / whShort(order, line, qty, reason, note) / whReportIssue({kind, reason, order_id, barcode}) / whComplete(id, packages)`, `OrderLocations (locations-pick) + RecordSerialJobs + OrderSerialsCard + QuickExceptions` |
| `/warehouse/return/$id` | (detail page) | other | `return-count ReturnCount(api RIYADH_RETURNS)` |

**Observations**

- Most management power is server-side (`is_mgmt()` in 103 policies); the client flags only decide what the menu shows.
- The manager dashboard computes company analytics in the browser from every loaded row — this is why the manager boot is the heaviest.
- `admin` is accepted by the code but no login has that role.

### 3.2 Sales representative

![wf_salesperson](diagrams/wf_salesperson.mmd)

**Who:** 4 active logins (+6 inactive) — salespeople.role = salesperson.  
**Defined by:** `salespeople.role = 'salesperson'` (the default); per-person flags `can_see_stock`, `hide_finance`, `warehouse_scope` (Jeddah branch), `is_house_account`.  
**Database check:** `private.current_salesperson_id()` scopes rows to the signed-in rep (125 RLS policies); accountants and managers see company-wide rows.  
**Client gate:** menu groups SALES (sales + manager), ALL (+ accountant) and EVERYONE; `needsWhScope` for the Jeddah return count.

A rep lives in the daily workflow: customers, follow-ups, promises, quotes, orders, collections and visits, all scoped to their own portfolio. Orders they create wait for warehouse preparation, and for management approval when the customer is overdue or an inventory check is required.

**Implemented workflows**

1. **Start of day**
   - `/auth` sign-in (Supabase Auth; sign-up closed) → session boot: `salespeople` row, `preview_whoami`, `app_live_modules`, 11 `*_whoami` probes, paged reads of customers, products, orders, work records
   - `/home` cards (today inbox, secretary, coach, hot customers, promissory notes, corrections, ready brief, new arrivals, office count) and `/today` (follow-ups, promises, invoice contacts) — actions are saved as `work_records` (`work_records_save`; 282 records today)
2. **Customers**
   - `/customers` list and 360 view (`customer_brief` — 316 intelligence profiles, `customer_health`, overdue aging, statements, documents), `/customers/new` (then a full master reload)
   - `/customer-data` quality fixes (`cdq_*`), `/coverage` map, `/customer-intel`, `/churn-radar`, `/followups` (17 done / 3 open), `/calendar` payment calendar
   - `/visits`: `fv_generate_plan` / `fv_generate_week` → `fv_check_in` (own visit, today only, GPS) → check-out and photos; 19 visits recorded, all missed
3. **Selling**
   - `/opportunities` (5,395 opportunities; WhatsApp drafts `opp_wa_*`), `/quotes` (quotes live in `work_records`, 14: 13 open, 1 won), `/coach` AI day plan, `/campaigns`, `/new-arrivals`, `/products` (`salesperson_product_catalog`; stock only when `can_see_stock`)
   - `/orders/new` — `createOrder` writes `orders` (status `new`) + `order_items`, then ~7 independent writes: backorders (`backorder_create`), warehouse priority, quote link, opportunity marked sold, voice-order link, customer documents; `approval_status` becomes `pending` when the customer is overdue or an inventory check is required
   - `/orders` — list with approval pill, warehouse facts, delivery panel; confirm or decline portal orders (`partner_order_confirm` / `partner_order_decline`); `/backorders` (8: 6 waiting, 2 allocation available); `/smart-links` (`sol_link_create`; 3 active links); `/inventory-connections`
4. **Money**
   - `/collections` (payments list, promises, WhatsApp reminders), `/collections-queue` (AI receivables messages → `collections_decide`), `/collections-bot`, `/invoices` (my invoices + corrections `icr_*`), `/credit-protection` (promissory notes `pn_*`)
   - a payment recorded by the rep is `submitted` / `handed_over` until an accountant runs `payment_decide` (8 confirmed, 1 rejected today); 34 payment promises (31 open)
5. **Requests and own admin**
   - `/requests` (credit note / sample requests), `/creative/request`, `/materials`, `/warranty` (customers' maintenance cases), `/expenses` (`exp_save` → receipts → `exp_submit`), `/my-day` secretary, `/notifications`, `/settings`
   - Jeddah reps (`warehouse_scope`): `/jeddah-deliveries` (branch receive) and `/jeddah-returns` (return counts)

**Usage today:** 625 customers, 13 orders (9 new, 2 accepted, 1 preparing, 1 cancelled), 282 work records, 34 promises, 19 planned visits, 8 backorders, 3 smart links.

**Screens this role can open (85)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/home` | الرئيسية | Home & daily work | `store.ts useDB / repository / analytics / followups / payment-calendar / team-tasks (in-memory db) + use-opps useOpenOpps`, `TodayInbox + SecretaryCard + CoachHomeCard + WaReadyCard + HotCustomersCard + PromissoryHomeCard + CorrectionsHomeCard + ReadyCard + NewArrivalsCard + OfficeCountCard` |
| `/my-day` | يومي — سكرتيري | Home & daily work | `secretary_today (useBrief) / secretary_status (secretaryStatus health check) / listReminders(14) / loadChatHistory(12) / saveReminder (idem_key) / reminderAction / createPersonalTask / clearChat` |
| `/ready` | موجز العميل | Home & daily work | `brief.ts loadSuggestions(5) / loadBrief(customerId) (one payload) / markBriefOpened(customerId, mode) on every open / logOutcome({...}) ; buildBrief / answer computed client-side`, `customer-search useCustomerSearch(q) (server hits merged with the in-memory repo)`, `store.ts actions.addActivity / addFollowUpTask / addPromise after logOutcome`, `StatementButtons + CustomerBackorders + ReadyIntentCard` |
| `/catalog-center` | مركز كتالوجات المخزون | Sales & customers | `cls_* (loadClsCenter / loadClsBrand / clsRegenerate / clsBrandSave / clsDecide / clsRollback / clsTemplateDecide / clsVariantLabelSet / clsShareMessage / clsShareLog / clsSettingsSave)` |
| `/churn-radar` | رادار العملاء | Sales & customers | `cg_* (growth.radar(rep) / growth.churn(view,rep) / growth.act / growth.lowStock(30) / growth.setLowStockMode)` |
| `/coverage` | خريطة العملاء والتغطية | Sales & customers | `cov_* (covMap(range) / covReviewList / covReview / covNoLocation / covEnqueue / covRunNow / covSave / covState / covCoverage)` |
| `/customer-data` | جودة بيانات العملاء | Sales & customers | `cdq_* (cdq.overview(rep) / cdq.customer(id) / cdq.fieldResolve / cdq.reviewList / cdq.reviewResolve / cdq.importPreview / cdq.importApply)`, `hussam-quotes.ts loadNewCustomers / loadNcFields / resolveNewCustomer`, `customer-followup-export downloadRepFile` |
| `/customer-intel` | ذكاء العملاء | Sales & customers | `ci_dashboard / ci_rows (intentApi.dashboard(days,rep) / intentApi.rows({limit:5000}) for Excel)` |
| `/customers/` | العملاء | Sales & customers | `payment-behavior useAllPaymentBehavior / useLastPayments; pn states usePnStates`, `StatementMenu / StatementMiniButtons / ReportDownload` |
| `/inventory-connections` | ربط مخزون العملاء | Sales & customers | `ps_staff_* (staffConnections.list / requests(scope) / setRequest / file(id) base64 image)` |
| `/leads/` | عملائي المحتملين | Sales & customers | `leads_list leadsList({view, status, limit: 30, offset})` |
| `/marketing/` | المحتوى التسويقي | Sales & customers | `mkt_catalog (loadCatalog — entire catalog client-side, 40 per page) + mkt_overview (loadOverview) + mkt_brand_docs (loadBrandDocs) + mkt_item_rrps (loadItemRrps(true)) on open; createPack / createPricedPack; sales-opps loadCustomerReorder(cust); push-blocks usePushBlocks; live-modules useLiveModules` |
| `/marketing/designs` | تصاميم اليوم | Sales & customers | `dsn_day / dsn_library({limit 40, offset}) / dsn_decide / dsn_regenerate / dsn_run_now / dsn_track (loadDay / loadLibrary / decideDesigns / regenerateDesign / runDesignerNow / track(id, view\|copy_caption))`, `HiggsfieldSettings component` |
| `/marketing/display` | فيديوهات شاشات العرض | Sales & customers | `dv_* (loadLibrary — whole video library client-side / loadStaffPlaylists / addVideo / replaceVideo / updateVideo / decideVideo / decideMany / deleteVideos / undeleteVideos / saveStaffPlaylist / archiveStaffPlaylist / createStaffLink / revokeStaffLink / createBundle / setPlaylistLogoData (logo as data URL) / setPlaylistScreen / copyCustomerLogo / clearPlaylistLogo / trackStaff) + dvr_review loadReview({limit:1}) only for a count + dvt loadTranslations() whole list only for a count + loadFindsCounts` |
| `/marketing/expert` | خبير المنتجات | Sales & customers | `px_admin_home(p_days 30) / px_support_list / px_support_update / px_kb_list (250 ms) / px_kb_decide / px_kb_history / px_kb_save / px_feedback_list / px_feedback_decide / px_settings_set / mis_customer_search (250 ms)`, `price-intel.ts searchProducts (250 ms)` |
| `/materials/` | المواد التسويقية | Sales & customers | `mat_list loadMaterials(q, cat)` |
| `/new-arrivals` | وصل حديثاً | Sales & customers | `new_arrivals (useArrivals(range, rep)) / new_arrival_customers (loadPushCustomers(id, rep)) / addArrivalOpportunity / loadArrivalRule / saveArrivalRule` |
| `/opportunities` | الفرص | Sales & customers | `sales_opps_open (loadOpenOpps — every open opportunity in scope, cached in screenCache) / expected_demand (loadExpectedDemand(days)) / opportunity_stats (loadOppStats(period))`, `OppQualityPanel + WaFunnelPanel + PushBlockPanel + CollectionFirstStrip` |
| `/quotes/` | عروض الأسعار | Sales & customers | `store.ts useDB + quotes.ts scopedQuotes` |
| `/smart-links` | روابط الطلب الذكية | Sales & customers | `smart-links.ts smartLinks.home / requests / activity / preview / create / update / decide / bulk / share / saveCampaign / confirmOrder / declineOrder`, `smart-links.ts otpAdmin.state / save / setKey / test (OTP SMS provider settings; the provider key is typed into the staff UI)` |
| `/campaigns` | الحملات | Follow-up & growth | `work_records (actions.createCampaign)` |
| `/coach/` | مدرّب المبيعات — خطة اليوم | Follow-up & growth | `coach_today / coach_team (loadCoach(rep) / loadCoachTeam / snoozeSuggestion / hideCollect)` |
| `/creative/request` | طلب محتوى من الإبداع | Follow-up & growth | `cr_* (cr.myRequests / cr.request)` |
| `/followups` | متابعاتي | Follow-up & growth | `work_records (AddFollowUpButton / FollowUpRow actions)` |
| `/tasks` | مهام المدير | Follow-up & growth | `store.ts useDB team tasks + actions.createTeamTasks / editTeamTask / startTeamTask / completeTeamTask / cancelTeamTask / requestTeamTaskPostpone / decideTeamTaskPostpone / commentTeamTask / viewTeamTask`, `PromissoryTaskActions` |
| `/today` | كل إجراءات اليوم | Follow-up & growth | `store.ts useDB + followups.ts dailyWorkflow / dailySummary + analytics buildTasks / taskStatus ; actions.completeFollowUpTask / markPromiseContacted / markInvoiceContacted / setTask / markPromisePaid / postponeFollowUpTask / postponePromise` |
| `/visits/` | زياراتي | Follow-up & growth | `visits.ts loadDay(date, sp) / loadInsights(sp) / generatePlan(date, sp, force) / generateWeek(sp) / reorderVisits(ids) / addVisit / replaceVisit / rescheduleVisit / cancelVisit`, `CustomerPickSheet` |
| `/calendar` | تقويم الدفعات | Finance | `fv_* loadCalendarVisits(from,to,sp)`, `tb_* loadBoard(mine)`, `app_live_modules` |
| `/collections` | التحصيل | Finance | `finance.ts listPayments()`, `work_records (actions.addPromise / setFollowUp / addActivity)`, `DueStatements / ReportDownload / InvoiceReminderList / PaymentsList` |
| `/collections-bot` | تذكيرات واتساب | Finance | `wa-bot.ts waBot.overview(date) / numberTasks / broadcasts (useAsync x3) + audience / statementPreview / setRep / setIncluded / saveTemplate / saveSettings / saveRule / saveContact / setContact x6 / saveBroadcast / cancelBroadcast` |
| `/collections-queue` | طابور التحصيل | Finance | `collections-queue.ts loadCollectionsQueue(20) / decideReminders(ids,action,opts) / confirmSent` |
| `/credit-protection` | حماية الائتمان — سندات الأمر | Finance | `pn_* (pn.center / pn.mappingQueue / pn.resolveMapping / pn.importRegister / pn.setSettings)` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/invoice-corrections` | طلبات تعديل الفواتير | Finance | `icr_who useIcrWho + CorrectionList / CorrectionInsights / CorrectionSettings (icr_* RPCs)` |
| `/invoices/` | فواتيري | Finance | `InvoiceBrowser (invoice_list) + CorrectionList (icr_list)` |
| `/marketing/invoices` | (detail page) | Finance | `mki_* (marketing-invoices.ts: list / save / decide / void / units / vendors / periods / settings)` |
| `/requests` | طلبات الإشعار الدائن والعينات | Finance | `requests.ts reqCounts() / cnList(box, q) / dsRequests(box, q) / dsUnits(out, q)`, `requests-ui CreditNoteForm / CreditNoteDetail / SampleRequestForm / SampleRequestDetail / UnitDetail` |
| `/backorders` | الطلبات المؤجلة | Operations | `backorders.ts backorderSummary / listBackorders(scope) / purchasingSignals(days)` |
| `/coach/support` | طلبات الدعم التسويقي | Operations | `coach_support_list / coach_support_update (loadSupportRequests(scope,q) / updateSupportRequest)` |
| `/jeddah-deliveries/` | توصيل جدة | Operations | `dlv_jeddah_queue / dlv_branch_receive / dlv_assign_driver (loadJeddahQueue / branchReceive / assignDriver) + OrderDeliveryPanel` |
| `/jeddah-returns/` | جرد مرتجع | Operations · needsWhScope | `wh_ret_list / wh_ret_customers / wh_ret_begin (SCOPED_RETURNS api.list(tab, s) / api.customers(q) / api.begin)` |
| `/orders/` | الطلبات | Operations | `store.ts useDB orders (in-memory) + live-sync.ts confirmPortalOrder / declinePortalOrder / deleteOrder`, `OrderWarehouseFacts + OrderSerialsCard + OrderProofSection + OrderDeliveryPanel + OrderWhPriorityEditor + OrderHandoffLine + ApprovalPill + AddTaskButton` |
| `/orders/stuck` | (detail page) | Operations | `order_stuck_list (stuckOrders) / order_stuck_action (stuckAction: line_price / line_gift / line_ungift / close_invoices / cancel / reopen / note)`, `live-sync.ts loadTransactions`, `ReportDownload` |
| `/products/` | المنتجات والمخزون | Operations | `store.ts useDB + inventory-access salesCatalog / managerInventory / useInventoryAsOf(manager) ; ai-center stockLevels(null) via useAiData (non-managers) ; stock-health useStockHealth(manager) ; useIdentityCatalog` |
| `/serials` | تتبع السيريال | Operations | `sn_whoami (useSnWho) + SerialLookupPanel + OpenSessions / NewSessionForm / SessionView + PolicyPanel / PatternsPanel / ControlPanel / RmaPanel` |
| `/warehouse/` | مستودع تقانة | Operations | `warehouse.ts loadWorkspace() / whAcknowledge(ids) / whStart(id) + maintenance.ts loadTransfers() (every transfer, filtered client-side to requested \| prepared)`, `TodayInbox + SecretaryCard + SerialLookupButton + useLiveModules + useIdentityCatalog` |
| `/warehouse/audit/` | الجرد الشهري | Operations | `audit.ts maCurrent(wh) / maStart / maScan({run, code, product, qty, loc, idem}) / maScanVoid / maSubmit(run, force, idem)`, `cycle.ts ccLineSet / ccSubmit (submitRecounts: one awaited RPC per missing product, then one per recount) + useCountWarehouse` |
| `/warehouse/checks/` | الجرد والتصوير | Operations | `warehouse.ts loadChecks(scope, q) / loadDiscrepancies(scope) / lookupCheckProduct(code) / createCheck({kind, product_id, code, shots, instructions, priority, idem})` |
| `/warehouse/cycle/` | جرد اليوم | Operations | `cycle.ts ccToday(wh) / ccLineSet(id, loc, qty, code) / ccLineRemove(line) / ccSubmit(id, null, idem) + useCountWarehouse ; locations.ts wlPutawaySuggest(code) called for every scanned product barcode to verify it` |
| `/warranty` | ضمان عملائي | Maintenance & warranty | `warranty-ui loadSalesRequests() (every request of the rep, grouped and filtered client-side, 40 per page)` |
| `/ai-center/` | مركز الذكاء | Techana AI | `ai_* getOverview / listFindings(limit 300) / listAgents / agentHealth` |
| `/ai-center/approvals` | مركز الموافقات | Techana AI | `ai_* listApprovals / listAgents / decideApproval / markApprovalExecuted` |
| `/ai-center/insights` | الرؤى والتنبيهات | Techana AI | `ai_* listFindings(includeClosed) / listAgents` |
| `/ai-center/team/` | فريق الذكاء | Techana AI · ownersOnly | `ai_* listChatContacts / chatHealth` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/reports` | التقارير | Administration & settings | `store.ts useDB + repository monthlySummary / salesperson / allSalespeople / products / dataUntil ; analytics scopeCustomers / topProducts` |
| `/settings` | الإعدادات والبيانات | Administration & settings | `MfaSetupCard (auth MFA) + CompanySettingsCard (statement-ui) + StyleProfileCard` |
| `/ai-center/team/$code` | (detail page) | other | `ai_* listChatContacts / getAgent / listChatMessages / newAgentThread` |
| `/ai-center/team/reports` | (detail page) | other | `agent-workbench listReports / regenerateReport / deleteReport`, `ai_* listChatContacts` |
| `/ai-center/usage` | (detail page) | other | `ai_usage_overview / ai_feature_set / ai_api_caps_set` |
| `/customers/$customerId` | (detail page) | other | `customer_brief (loadBrief)`, `pn_* usePnCustomer / usePnLive; cp_* useCpWho; payment-behavior usePaymentBehavior / useLastPayments`, `fv_* addVisit; work_records actions.addActivity`, `~30 embedded panels (StatementPanel, AccountHealthCard, RebateCustomerCard, CustomerBackorders, CustomerInsights, CustomerIntentPanel, CustomerWaPanel, PricingTypeChip, PromissoryHeaderChip, WaContactsPanel, CustomerPricingPanel, PromissoryCard, CustomerOfficialInvoices, CustomerDocsPanel, CustomerProfilePanel, CustomerOrdersPayments, PaymentBehaviorPanel, CustomerOverdueExposure, InvoiceBrowser, CustomerCorrectionsPanel, CustomerProducts, CustomerSerialsCard, CustomerWarrantyTab, CustomerMaintenanceHistory, CustomerReturnsPanel, Partner* panels, CustomerRequestsTab, CustomerVisits)` |
| `/customers/new` | (detail page) | other | `finance.ts createCustomer / updateCustomerDocs`, `session.ts reloadLiveData` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/invoices/$invoiceId` | (detail page) | other | `store.ts useDB / repo.invoices (in-memory) + openInvoice (invoice_view) + PromiseRow / AddPromiseButton / RecordPaymentButton / CorrectionButton` |
| `/jeddah-deliveries/$taskId` | (detail page) | other | `TaskPage (driver-task-page: drv_* + proof upload)` |
| `/jeddah-returns/$id` | (detail page) | other | `ReturnCount with SCOPED_RETURNS (wh_ret_* scoped by branch)` |
| `/leads/$id` | (detail page) | other | `lead_detail / leads_reps / leads_review / link_quotation (leadDetail(id) / listReps / review([id], action, p) / linkQuotation)`, `store.ts getDB / scopeCustomers` |
| `/marketing/$itemId` | (detail page) | other | `mkt_item (loadItem) + mkt_overview (loadOverview — whole-library brand stats fetched only to read can_manage) + mkt_item_rrps (loadItemRrps — all RRPs to read one) + decideAsset / decideReview / saveTexts / addAsset` |
| `/marketing/review` | (detail page) | other | `mkt_overview (loadOverview, used as the permission gate) + mkt_reviews (loadReviews — every open review, client filters, 30 per page) + decideReview` |
| `/materials/$id` | (detail page) | other | `mat_* (loadMaterial / moveMaterial with idem key / updateMaterial) + RequestMaterialSheet / CustomerOrStore` |
| `/materials/new` | (detail page) | other | `mat_create createMaterial` |
| `/materials/request/$id` | (detail page) | other | `mat_request / mat_request_advance (loadMatRequest / advanceMatRequest) + QuickExceptions` |
| `/materials/requests` | (detail page) | other | `mat_requests loadMatRequests(scope, q)` |
| `/orders/new` | (detail page) | other | `store.ts actions.createOrder / linkQuoteOrder (orders + order_items through the store) ; finance.ts updateCustomerDocs ; backorders.ts createBackorders / createBackordersWhenSaved ; sales-opps oppAction(sold) ; voice-order linkVoiceOrders ; warehouse-links saveWhPriorityWhenSaved ; overdue.ts useCustomerOverdue ; useLastPayment ; customer-pricing useApplyCustomerPrices ; gift-offers useStaffGiftOffers ; order-backorders useOrderStockCheck`, `CustomerDocsPanel + OrderCustomerData + CrossSellPanel + PromissoryOrderNotice + PayOrderNote + ExpectedDelivery + OrderProductBrowser` |
| `/products/$productId` | (detail page) | other | `product_opportunity_360 (product-opp.ts loadP360(productId, salesperson) — one payload cached in screenCache) + p360Bulk(productId, customerIds)`, `useP360Actions (p360-ui) + ProductContentAssistant + PushBlockBanner + ProductInterestButton + ProductBarcodesPanel + ProductSerialsCard + ProductInsights (on demand) + useStaffGiftOffers`, `p360-export p360Excel / p360Text` |
| `/quotes/$quoteId/` | (detail page) | other | `store.ts actions.requestApproval / logQuote / duplicateQuote / setQuoteStatus + recordsOnServer() ; repo.product ; inventory-access salesProduct` |
| `/quotes/$quoteId/edit` | (detail page) | other | `store.ts actions.saveQuote(draft, id)` |
| `/quotes/new` | (detail page) | other | `store.ts actions.saveQuote + sales-opps oppAction(opp, quote, {notes, value})` |
| `/visits/$visitId` | (detail page) | other | `visits.ts loadVisit(id) / loadSettings / checkIn(id, gps, note) / checkOut(id, {...}, gps) + sales-opps loadCustomerOpps(customerId)`, `visits-ui PhotoAiNote / ReviewActions / EvidenceDetail` |
| `/warehouse/checks/$id` | (detail page) | other | `warehouse.ts loadCheck(id) / startCheck / cancelCheck / submitCheck(id, qty, note, idem) / decideDiscrepancy(id, decision, note, ref)` |
| `/warehouse/note/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whAcknowledge([id]) / whStart(id) / whSetPackages(id, n)` |
| `/warehouse/order/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whScan(id, code) / whSetQty(id, line, qty) (one RPC per + or - tap, then a full reload) / whShort(order, line, qty, reason, note) / whReportIssue({kind, reason, order_id, barcode}) / whComplete(id, packages)`, `OrderLocations (locations-pick) + RecordSerialJobs + OrderSerialsCard + QuickExceptions` |
| `/warehouse/return/$id` | (detail page) | other | `return-count ReturnCount(api RIYADH_RETURNS)` |

**Observations**

- Order creation is not atomic: a failure after `createOrder` leaves partial side records (audit report 03, finding on `/orders/new`).
- The order path through the app is new: 13 orders in `orders` versus 1,552 receivable rows and 36,944 inventory snapshots that come from the ERP sync — most invoicing still happens in the ERP.
- Visits, follow-ups and targets exist but are barely used (19 missed visits, 0 targets).

### 3.3 Accountant (finance)

![wf_accountant](diagrams/wf_accountant.mmd)

**Who:** 3 active logins — salespeople.role = accountant.  
**Defined by:** `salespeople.role = 'accountant'`; `profile.isAccountant` (company-wide customers, invoices and collections; no rankings, pipeline or AI management).  
**Database check:** `is_accountant()` (27 policies) and `is_finance()` = manager, admin or accountant (59 policies); `payment_decide` and `order_decide` accept the accountant.  
**Client gate:** menu group ALL plus explicit `accountant` entries; finance-lock pages hidden for others.

Finance confirms money and documents: payments, invoices, corrections, expenses, rebates, ERP mapping and master data, and shares order approval with the owners.

**Implemented workflows**

1. **Accounting home**
   - `/accounting` mounts a dozen self-loading cards: pending payments (`payment_decide`), invoices (`invoice_list`, `addInvoice`, uninvoiced orders), invoice corrections (`icr_counts` / `icr_list`), new-customer details (`cdq_acct_*`), order hand-off (`order_handoff_*`), transfer claims, official-invoice health, price alerts, warehouse follow-up, HR
2. **Money in**
   - `/received` (`received_money`), payment hand-over, `/collections` and `/collections-queue` (company-wide), `/rebate-control` (`rb_*` exceptions), `/credit-protection`
   - payment life-cycle: `submitted` / `handed_over` → `confirmed` or `rejected` (`payment_decide`, finance only)
3. **Orders and deliveries**
   - approve or reject orders in `/approvals` (`order_decide`), confirm portal orders, `/deliveries` board (`dlv_board`, `dlv_city_save`), `/display-samples`
4. **Expenses**
   - `/expenses/review` — `exp_list` by period → approve, ask for clarification or reject → reimbursed; observed: 2 submitted, 4 approved, 6 reimbursed
5. **ERP, invoices and master data**
   - `/erp` — `erp_sync_status` / `erp_sync_now`, document browser, customer and item mapping, issues and dead letters, reconciliation; `/master-data` imports; `/invoices` and `/invoice/:ref`; `/catalog-center`
   - official invoices come from the ERP (`invoice_official`, Frappe); the `invoices` table itself has 0 rows
6. **Oversight (read)**
   - warehouse overview, history, prepare, ready, returns, scan, tasks; maintenance counts, inventory, risk, RMA, transfers; materials report; partner rewards payout confirmation; notifications admin; HR

**Usage today:** 9 payments (8 confirmed), 12 expenses across the states, 1,552 receivable rows and 300 aging activities from the ERP sync, 0 app invoices.

**Screens this role can open (79)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/my-day` | يومي — سكرتيري | Home & daily work | `secretary_today (useBrief) / secretary_status (secretaryStatus health check) / listReminders(14) / loadChatHistory(12) / saveReminder (idem_key) / reminderAction / createPersonalTask / clearChat` |
| `/catalog-center` | مركز كتالوجات المخزون | Sales & customers | `cls_* (loadClsCenter / loadClsBrand / clsRegenerate / clsBrandSave / clsDecide / clsRollback / clsTemplateDecide / clsVariantLabelSet / clsShareMessage / clsShareLog / clsSettingsSave)` |
| `/customers/` | العملاء | Sales & customers | `payment-behavior useAllPaymentBehavior / useLastPayments; pn states usePnStates`, `StatementMenu / StatementMiniButtons / ReportDownload` |
| `/marketing/` | المحتوى التسويقي | Sales & customers | `mkt_catalog (loadCatalog — entire catalog client-side, 40 per page) + mkt_overview (loadOverview) + mkt_brand_docs (loadBrandDocs) + mkt_item_rrps (loadItemRrps(true)) on open; createPack / createPricedPack; sales-opps loadCustomerReorder(cust); push-blocks usePushBlocks; live-modules useLiveModules` |
| `/marketing/display` | فيديوهات شاشات العرض | Sales & customers | `dv_* (loadLibrary — whole video library client-side / loadStaffPlaylists / addVideo / replaceVideo / updateVideo / decideVideo / decideMany / deleteVideos / undeleteVideos / saveStaffPlaylist / archiveStaffPlaylist / createStaffLink / revokeStaffLink / createBundle / setPlaylistLogoData (logo as data URL) / setPlaylistScreen / copyCustomerLogo / clearPlaylistLogo / trackStaff) + dvr_review loadReview({limit:1}) only for a count + dvt loadTranslations() whole list only for a count + loadFindsCounts` |
| `/materials/` | المواد التسويقية | Sales & customers | `mat_list loadMaterials(q, cat)` |
| `/materials/report` | توزيع المواد التسويقية | Sales & customers | `mat_report loadMatReport(days)` |
| `/accounting` | المحاسبة | Finance | `finance.ts listPayments(pendingOnly) / listInvoices / listUninvoicedOrders / addInvoice`, `icr_counts`, `cdq acctCustomers(new)`, `order_handoff_* `, `(cards) TodayInbox / SecretaryCard / RequestsInboxCard / WarehouseFollowupCard / HrHomeCard / PriceAlertsCard / OfficialInvoicesHealth / InvoiceBrowser / TransferClaimsPanel / NewCustomerDetails` |
| `/collections` | التحصيل | Finance | `finance.ts listPayments()`, `work_records (actions.addPromise / setFollowUp / addActivity)`, `DueStatements / ReportDownload / InvoiceReminderList / PaymentsList` |
| `/collections-bot` | تذكيرات واتساب | Finance | `wa-bot.ts waBot.overview(date) / numberTasks / broadcasts (useAsync x3) + audience / statementPreview / setRep / setIncluded / saveTemplate / saveSettings / saveRule / saveContact / setContact x6 / saveBroadcast / cancelBroadcast` |
| `/collections-queue` | طابور التحصيل | Finance | `collections-queue.ts loadCollectionsQueue(20) / decideReminders(ids,action,opts) / confirmSent` |
| `/credit-protection` | حماية الائتمان — سندات الأمر | Finance | `pn_* (pn.center / pn.mappingQueue / pn.resolveMapping / pn.importRegister / pn.setSettings)` |
| `/erp` | ربط النظام المحاسبي | Finance | `erp_sync_status / erp_sync_now / erp_ack_alert / erp_runs / erp_schedule_update / erp_set_source / erp_backfill_start / erp_cardex_status / erp_cardex_set / erp_documents / erp_document / erp_refresh_document / erp_mapping / erp_map_customer / erp_map_item / erp_confirm_item_suggestions / erp_issues / erp_retry_dead_letter / erp_resolve_issue / erp_recon / erp_cardex_recon / erp_recon_save` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/expenses/review` | مراجعة المصروفات | Finance | `exp_list loadExpenses(all) / loadExpenses(all,from,to) / loadSummary(from,to) / loadCategories / saveCategory` |
| `/invoice-corrections` | طلبات تعديل الفواتير | Finance | `icr_who useIcrWho + CorrectionList / CorrectionInsights / CorrectionSettings (icr_* RPCs)` |
| `/marketing/invoices` | (detail page) | Finance | `mki_* (marketing-invoices.ts: list / save / decide / void / units / vendors / periods / settings)` |
| `/master-data` | تحديث الملفات الرئيسية | Finance | `md_status / md_start / md_stage (1,000-row chunks) / md_process(p_apply false then true) / md_fail` |
| `/partner-rewards` | مكافآت موظفي الشركاء | Finance | `pr_admin (partnerRewards.admin) + ReviewTab / RequestsTab / AccountingTab / CampaignsTab / CatalogTab / SerialsTab / NumbersTab / SettingsTab` |
| `/rebate-control` | المبيعات المستثناة من التارجت | Finance | `rebate.ts rbAccess / rbOverview / rbCustomers x2 / rbCustomerSearch / rbLines / rbPromotions x2 / rbProgramSave / rbProgramReview x2 / rbProgramCancel / rbAdjustRequest / rbAdjustReview x2 / rbAdjustCancel / rbDecisionReview x2 / rbReconcile x2 / rbSettingSet`, `rebate-export exportRebateReport` |
| `/received` | المبالغ المستلمة | Finance | `received_money` |
| `/requests` | طلبات الإشعار الدائن والعينات | Finance | `requests.ts reqCounts() / cnList(box, q) / dsRequests(box, q) / dsUnits(out, q)`, `requests-ui CreditNoteForm / CreditNoteDetail / SampleRequestForm / SampleRequestDetail / UnitDetail` |
| `/backorders` | الطلبات المؤجلة | Operations | `backorders.ts backorderSummary / listBackorders(scope) / purchasingSignals(days)` |
| `/deliveries` | التوصيل والشحن | Operations | `dlv_board / dlv_cities / dlv_city_save (loadDeliveryBoard(days) / saveCity / useCities)` |
| `/display-samples` | مخزون عينات العرض | Operations | `ds_* (dsOverview / dsUnits(status,q) / dsRequests(box,q) / dsTransferIn)` |
| `/hussam/agency/` | طلبات الدعاية والإعلان | Operations | `hs_agency_orders loadAgencyOrders(scope, q)` |
| `/hussam/documents` | إرسال مستندات العملاء | Operations | `dd_* (loadDocs(status) / markDoc / createDoc / loadCustomerLinks / saveCustomerLinks / loadDocEvents)` |
| `/serials` | تتبع السيريال | Operations | `sn_whoami (useSnWho) + SerialLookupPanel + OpenSessions / NewSessionForm / SessionView + PolicyPanel / PatternsPanel / ControlPanel / RmaPanel` |
| `/warehouse/` | مستودع تقانة | Operations | `warehouse.ts loadWorkspace() / whAcknowledge(ids) / whStart(id) + maintenance.ts loadTransfers() (every transfer, filtered client-side to requested \| prepared)`, `TodayInbox + SecretaryCard + SerialLookupButton + useLiveModules + useIdentityCatalog` |
| `/warehouse/checks/` | الجرد والتصوير | Operations | `warehouse.ts loadChecks(scope, q) / loadDiscrepancies(scope) / lookupCheckProduct(code) / createCheck({kind, product_id, code, shots, instructions, priority, idem})` |
| `/warehouse/history` | سجل المستودع | Operations | `warehouse.ts loadWhHistory(from, to, q)` |
| `/warehouse/locations/` | إدارة المواقع | Operations | `locations.ts wlHome()` |
| `/warehouse/overview` | نظرة إدارة المستودع | Operations | `warehouse.ts loadWhOverview(days) / whReturnDecide(id, decision) / whIssueResolve(id, resolution)` |
| `/warehouse/prepare` | تجهيز الطلبات | Operations | `warehouse.ts loadWhOrders(stage, q) (the all view awaits two loads in sequence; the late view loads every active order and filters client-side) / whStart(id)` |
| `/warehouse/questions` | أسئلة المستودع | Operations | `locations.ts wlWhQuestions() / wlWhAnswer(key, payload) / wlWhApply(key) (linkAll awaits one RPC per answered row)` |
| `/warehouse/ready` | جاهز للتسليم | Operations | `warehouse.ts loadWhOrders(view) (the all view awaits three loads in sequence: ready, handed, shipped; the today filter is applied client-side) / whHandoff(id, {method, packages, courier, tracking_no, recipient}) + delivery.ts branchSend(id)` |
| `/warehouse/returns` | المرتجعات | Operations | `warehouse.ts loadWhReturns(tab, q) / loadWhCustomers(q) (>= 2 chars, per keystroke) / whReturnBegin(null, null, customer, source)` |
| `/warehouse/scan` | استلام / مسح باركود | Operations | `warehouse.ts loadWhLookup(query) then loadWhOrders(active, query, 20) (two sequential awaits per search)` |
| `/warehouse/tasks` | مهام المستودع | Operations | `warehouse.ts loadWhTasks(tab) / whTaskCreate({title, description, priority, deadline_at}) / whTaskDone(id)` |
| `/warehouse/unknown-barcodes` | باركودات غير معروفة | Operations | `locations.ts wlUnknownList() / wlUnknownAnswer(input) / wlUnknownSaveMany(rows)` |
| `/maintenance/` | لوحة الصيانة | Maintenance & warranty | `mnt_dashboard / mnt_my_explanations / mnt_tech_metrics(p_days) / mnt_quality(p_days, p_include_history) / mnt_alert_explain` |
| `/maintenance/counts` | الجرد | Maintenance & warranty | `mnt_counts / mnt_count_lines / mnt_count_expected / mnt_variances (loadCounts / loadCountLines / loadCountExpected / loadVariances(false) then filtered by count_id client-side) + mnt_count_start / mnt_count_line / mnt_count_submit / mnt_count_review / mnt_variance_update / mnt_count_line_set_product / mnt_count_line_update` |
| `/maintenance/history` | (detail page) | Maintenance & warranty | `mnt_history_whoami / mnt_history_analytics / mnt_history_devices (searchDevices, 300 ms) / mnt_import_overview / mnt_import_rows / mnt_import_aliases / mnt_import_models / decideAliases / decideModel / decideRows / searchImportCustomers` |
| `/maintenance/inventory` | مخزون الصيانة | Maintenance & warranty | `mnt_stock / mnt_units([pool], 3000) / mnt_part_issues / mnt_adjustments / mnt_corrections / mnt_variances(true) + mnt_unit_approve_registration / mnt_unit_test / mnt_unit_move / mnt_unit_scrap / mnt_adjustment_request / mnt_unit_register / mnt_part_issue / mnt_part_settle / mnt_adjustment_decide / mnt_correction_decide` |
| `/maintenance/report` | (detail page) | Maintenance & warranty | `maintenance-report.ts loadReport / saveReport / searchReport / loadQuality / saveDiagnosis / saveSettings / repairResult / exportRows + maintenance-report-summary buildSummary` |
| `/maintenance/risk` | الرقابة والمخاطر | Maintenance & warranty | `mnt_alerts (loadAlerts — every open + closed alert, filtered client-side) / mnt_alert_comments / mnt_alert_detail / mnt_rules + mnt_risk_scan_now / mnt_alert_action / mnt_rule_update` |
| `/maintenance/rma` | RMA وتقارير الموردين | Maintenance & warranty · supervisorOnly | `mnt_claims({supplier, historical}) / mnt_reports / mnt_report_preview(p_supplier, p_period) / mnt_report_generate / mnt_report_set_status / mnt_recovery_summary + mnt_claim_status / mnt_recovery_record / mnt_claims_ship` |
| `/maintenance/transfers` | التحويلات | Maintenance & warranty · supervisorOnly | `mnt_transfers / mnt_replacement_flows(null, 60) / wh_transfer_edits (loadTransferEdits, mgmt) + mnt_transfer_request / mnt_transfer_edit / mnt_transfer_cancel / mnt_transfer_dispatch / mnt_transfer_receive / mnt_transfer_reconcile` |
| `/ai-center/approvals` | مركز الموافقات | Techana AI | `ai_* listApprovals / listAgents / decideApproval / markApprovalExecuted` |
| `/ai-center/team/` | فريق الذكاء | Techana AI · ownersOnly | `ai_* listChatContacts / chatHealth` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/notifications/admin` | مركز إدارة الإشعارات | Administration & settings | `notifications.ts fetchAdminOverview / fetchDeliveries / fetchPreview (useAsync) + adminSave called from 15 places (one RPC per toggle or field) / runNow / sendTest` |
| `/settings` | الإعدادات والبيانات | Administration & settings | `MfaSetupCard (auth MFA) + CompanySettingsCard (statement-ui) + StyleProfileCard` |
| `/ai-center/team/$code` | (detail page) | other | `ai_* listChatContacts / getAgent / listChatMessages / newAgentThread` |
| `/ai-center/team/reports` | (detail page) | other | `agent-workbench listReports / regenerateReport / deleteReport`, `ai_* listChatContacts` |
| `/customers/$customerId` | (detail page) | other | `customer_brief (loadBrief)`, `pn_* usePnCustomer / usePnLive; cp_* useCpWho; payment-behavior usePaymentBehavior / useLastPayments`, `fv_* addVisit; work_records actions.addActivity`, `~30 embedded panels (StatementPanel, AccountHealthCard, RebateCustomerCard, CustomerBackorders, CustomerInsights, CustomerIntentPanel, CustomerWaPanel, PricingTypeChip, PromissoryHeaderChip, WaContactsPanel, CustomerPricingPanel, PromissoryCard, CustomerOfficialInvoices, CustomerDocsPanel, CustomerProfilePanel, CustomerOrdersPayments, PaymentBehaviorPanel, CustomerOverdueExposure, InvoiceBrowser, CustomerCorrectionsPanel, CustomerProducts, CustomerSerialsCard, CustomerWarrantyTab, CustomerMaintenanceHistory, CustomerReturnsPanel, Partner* panels, CustomerRequestsTab, CustomerVisits)` |
| `/customers/new` | (detail page) | other | `finance.ts createCustomer / updateCustomerDocs`, `session.ts reloadLiveData` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/hussam/agency/$id` | (detail page) | other | `hs_agency_* (loadAgencyOrder / saveAgencyOrder / setAgencyStatus / attachAgencyInvoice)`, `loadMaterials('', null)` |
| `/marketing/$itemId` | (detail page) | other | `mkt_item (loadItem) + mkt_overview (loadOverview — whole-library brand stats fetched only to read can_manage) + mkt_item_rrps (loadItemRrps — all RRPs to read one) + decideAsset / decideReview / saveTexts / addAsset` |
| `/marketing/review` | (detail page) | other | `mkt_overview (loadOverview, used as the permission gate) + mkt_reviews (loadReviews — every open review, client filters, 30 per page) + decideReview` |
| `/materials/$id` | (detail page) | other | `mat_* (loadMaterial / moveMaterial with idem key / updateMaterial) + RequestMaterialSheet / CustomerOrStore` |
| `/materials/new` | (detail page) | other | `mat_create createMaterial` |
| `/materials/request/$id` | (detail page) | other | `mat_request / mat_request_advance (loadMatRequest / advanceMatRequest) + QuickExceptions` |
| `/materials/requests` | (detail page) | other | `mat_requests loadMatRequests(scope, q)` |
| `/warehouse/checks/$id` | (detail page) | other | `warehouse.ts loadCheck(id) / startCheck / cancelCheck / submitCheck(id, qty, note, idem) / decideDiscrepancy(id, decision, note, ref)` |
| `/warehouse/locations/$code` | (detail page) | other | `locations.ts wlLocation(code) / wlSlotEdit(link \| unlink \| move, code, loc, to)` |
| `/warehouse/locations/count` | (detail page) | other | `locations.ts wlCounts(open) / wlCountOpen(loc, true) / wlPutawaySuggest(code) per scanned product / wlCountSubmit(countId, lines, idem)` |
| `/warehouse/locations/find` | (detail page) | other | `locations.ts wlSearch(query) (on submit or scan, >= 2 chars)` |
| `/warehouse/locations/labels` | (detail page) | other | `locations.ts wlLocations(false)` |
| `/warehouse/locations/manage` | (detail page) | other | `locations.ts wlLocations(true) / wlLocationSave(patch) (one RPC per toggle, select or rename) / wlImportReport() / wlImportCommit() / wlLegacyDecide(label, approve \| reject, target) / wlStaffList() / wlStaffSet(email, active, _, role)` |
| `/warehouse/locations/map` | (detail page) | other | `locations.ts wlLocations(false)` |
| `/warehouse/locations/move` | (detail page) | other | `locations-move MoveFlow (mode move)` |
| `/warehouse/locations/putaway` | (detail page) | other | `locations-move MoveFlow (mode putaway)` |
| `/warehouse/note/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whAcknowledge([id]) / whStart(id) / whSetPackages(id, n)` |
| `/warehouse/order/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whScan(id, code) / whSetQty(id, line, qty) (one RPC per + or - tap, then a full reload) / whShort(order, line, qty, reason, note) / whReportIssue({kind, reason, order_id, barcode}) / whComplete(id, packages)`, `OrderLocations (locations-pick) + RecordSerialJobs + OrderSerialsCard + QuickExceptions` |
| `/warehouse/return/$id` | (detail page) | other | `return-count ReturnCount(api RIYADH_RETURNS)` |

**Observations**

- The accountant is the second approver for orders and the only confirmer of payments — both are enforced in SQL, not only in the menu.
- Finance screens read company-wide but AI-management screens are hidden by the SALES group rule.

### 3.4 Warehouse staff

![wf_warehouse](diagrams/wf_warehouse.mmd)

**Who:** 2 active (+1 inactive) — ops_staff.ops_role = warehouse; 1 locations supervisor (private.wl_staff).  
**Defined by:** `ops_staff.ops_role = 'warehouse'`; the locations module keeps its own `private.wl_staff.role` (operator / supervisor).  
**Database check:** `private.ops_role()`; `wh_can_read()` / `wh_can_write()` in every `wh_*` function; `wl_can_read()` / `wl_can_write()` for locations.  
**Client gate:** menu role `warehouse`; `WlGate` for `/warehouse/locations/*`; the warehouse phone reloads the whole app after start, complete and return-begin.

Warehouse staff move an order from accepted to ready to handed over, scan barcodes line by line, raise shortages for management, count stock and run the locations module.

**Implemented workflows**

1. **Receive and look up**
   - `/warehouse/scan` — barcode or order lookup (`wh_check_lookup`, then active orders); `/warehouse` home shows transfers (`wh_transfers` 228: 10 requested, 1 dispatched, 220 cancelled) and tasks
2. **Prepare an order**
   - `/warehouse/prepare` → `wh_start`: order `new`/`accepted` → `preparing`, `wh_order_lines` created from `order_items`, default shipping method from the customer's city
   - `/warehouse/order/:id` → `wh_scan` per barcode, `wh_set_qty` (one RPC per tap), `wh_short` (shortage → `wh_issues`, waits for a management decision: ship partial or wait), `wh_report_issue`
   - `wh_complete` → `ready` with the carton count; a driver task is created automatically when the method is driver; the rep is notified
3. **Hand over**
   - `/warehouse/ready` → `wh_handoff`: **driver** (local delivery in Riyadh or Jeddah; logistics task, driver notified, `delivery_status = handed`), **courier** (Aramex or SMSA air-waybill through `wh_aramex_*` / `smsa`, order `shipped`), or **pickup**
   - `dlv_branch_send` — a Jeddah customer's order goes to the Jeddah branch (custody event, Jeddah reps notified on `/jeddah-deliveries`)
4. **Returns and counts**
   - `/warehouse/returns` → `wh_return_begin` → add / edit lines → finish → management decision (`wh_return_decide`); 0 returns recorded yet
   - `/warehouse/checks` photo checks (296 open), `/warehouse/cycle` daily count (`cc_*`), `/warehouse/audit` monthly audit (`ma_*` scans and recounts; manager review), `/warehouse/locations/*` put-away, move, find, count, labels (`wl_*`), `/warehouse/questions`, `/serials` (`sn_*`), `/maintenance/transfers`
5. **Field reports and own admin**
   - `/field-reports` (`fr_*`), `/materials`, `/expenses`, `/notifications`

**Usage today:** 13 orders have reached the warehouse flow (1 preparing); 228 transfers, 296 open photo checks, 36,944 inventory snapshot rows from the ERP; returns, custody events and order lines are still empty.

**Screens this role can open (41)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/my-day` | يومي — سكرتيري | Home & daily work | `secretary_today (useBrief) / secretary_status (secretaryStatus health check) / listReminders(14) / loadChatHistory(12) / saveReminder (idem_key) / reminderAction / createPersonalTask / clearChat` |
| `/materials/` | المواد التسويقية | Sales & customers | `mat_list loadMaterials(q, cat)` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/display-samples` | مخزون عينات العرض | Operations | `ds_* (dsOverview / dsUnits(status,q) / dsRequests(box,q) / dsTransferIn)` |
| `/serials` | تتبع السيريال | Operations | `sn_whoami (useSnWho) + SerialLookupPanel + OpenSessions / NewSessionForm / SessionView + PolicyPanel / PatternsPanel / ControlPanel / RmaPanel` |
| `/warehouse/` | مستودع تقانة | Operations | `warehouse.ts loadWorkspace() / whAcknowledge(ids) / whStart(id) + maintenance.ts loadTransfers() (every transfer, filtered client-side to requested \| prepared)`, `TodayInbox + SecretaryCard + SerialLookupButton + useLiveModules + useIdentityCatalog` |
| `/warehouse/audit/` | الجرد الشهري | Operations | `audit.ts maCurrent(wh) / maStart / maScan({run, code, product, qty, loc, idem}) / maScanVoid / maSubmit(run, force, idem)`, `cycle.ts ccLineSet / ccSubmit (submitRecounts: one awaited RPC per missing product, then one per recount) + useCountWarehouse` |
| `/warehouse/checks/` | الجرد والتصوير | Operations | `warehouse.ts loadChecks(scope, q) / loadDiscrepancies(scope) / lookupCheckProduct(code) / createCheck({kind, product_id, code, shots, instructions, priority, idem})` |
| `/warehouse/cycle/` | جرد اليوم | Operations | `cycle.ts ccToday(wh) / ccLineSet(id, loc, qty, code) / ccLineRemove(line) / ccSubmit(id, null, idem) + useCountWarehouse ; locations.ts wlPutawaySuggest(code) called for every scanned product barcode to verify it` |
| `/warehouse/history` | سجل المستودع | Operations | `warehouse.ts loadWhHistory(from, to, q)` |
| `/warehouse/locations/` | إدارة المواقع | Operations | `locations.ts wlHome()` |
| `/warehouse/prepare` | تجهيز الطلبات | Operations | `warehouse.ts loadWhOrders(stage, q) (the all view awaits two loads in sequence; the late view loads every active order and filters client-side) / whStart(id)` |
| `/warehouse/questions` | أسئلة المستودع | Operations | `locations.ts wlWhQuestions() / wlWhAnswer(key, payload) / wlWhApply(key) (linkAll awaits one RPC per answered row)` |
| `/warehouse/ready` | جاهز للتسليم | Operations | `warehouse.ts loadWhOrders(view) (the all view awaits three loads in sequence: ready, handed, shipped; the today filter is applied client-side) / whHandoff(id, {method, packages, courier, tracking_no, recipient}) + delivery.ts branchSend(id)` |
| `/warehouse/returns` | المرتجعات | Operations | `warehouse.ts loadWhReturns(tab, q) / loadWhCustomers(q) (>= 2 chars, per keystroke) / whReturnBegin(null, null, customer, source)` |
| `/warehouse/scan` | استلام / مسح باركود | Operations | `warehouse.ts loadWhLookup(query) then loadWhOrders(active, query, 20) (two sequential awaits per search)` |
| `/warehouse/tasks` | مهام المستودع | Operations | `warehouse.ts loadWhTasks(tab) / whTaskCreate({title, description, priority, deadline_at}) / whTaskDone(id)` |
| `/field-reports/` | بلاغات الميدان | Maintenance & warranty | `fr_list loadReports(scope)` |
| `/maintenance/transfers` | التحويلات | Maintenance & warranty · supervisorOnly | `mnt_transfers / mnt_replacement_flows(null, 60) / wh_transfer_edits (loadTransferEdits, mgmt) + mnt_transfer_request / mnt_transfer_edit / mnt_transfer_cancel / mnt_transfer_dispatch / mnt_transfer_receive / mnt_transfer_reconcile` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/field-reports/$id` | (detail page) | other | `fr_* (loadReport / setReportStatus / commentReport)` |
| `/field-reports/new` | (detail page) | other | `fr_* (loadContext / searchCustomers debounced 300 ms / createReport with idempotency_key)` |
| `/materials/$id` | (detail page) | other | `mat_* (loadMaterial / moveMaterial with idem key / updateMaterial) + RequestMaterialSheet / CustomerOrStore` |
| `/materials/new` | (detail page) | other | `mat_create createMaterial` |
| `/materials/request/$id` | (detail page) | other | `mat_request / mat_request_advance (loadMatRequest / advanceMatRequest) + QuickExceptions` |
| `/materials/requests` | (detail page) | other | `mat_requests loadMatRequests(scope, q)` |
| `/warehouse/checks/$id` | (detail page) | other | `warehouse.ts loadCheck(id) / startCheck / cancelCheck / submitCheck(id, qty, note, idem) / decideDiscrepancy(id, decision, note, ref)` |
| `/warehouse/locations/$code` | (detail page) | other | `locations.ts wlLocation(code) / wlSlotEdit(link \| unlink \| move, code, loc, to)` |
| `/warehouse/locations/count` | (detail page) | other | `locations.ts wlCounts(open) / wlCountOpen(loc, true) / wlPutawaySuggest(code) per scanned product / wlCountSubmit(countId, lines, idem)` |
| `/warehouse/locations/find` | (detail page) | other | `locations.ts wlSearch(query) (on submit or scan, >= 2 chars)` |
| `/warehouse/locations/labels` | (detail page) | other | `locations.ts wlLocations(false)` |
| `/warehouse/locations/manage` | (detail page) | other | `locations.ts wlLocations(true) / wlLocationSave(patch) (one RPC per toggle, select or rename) / wlImportReport() / wlImportCommit() / wlLegacyDecide(label, approve \| reject, target) / wlStaffList() / wlStaffSet(email, active, _, role)` |
| `/warehouse/locations/map` | (detail page) | other | `locations.ts wlLocations(false)` |
| `/warehouse/locations/move` | (detail page) | other | `locations-move MoveFlow (mode move)` |
| `/warehouse/locations/putaway` | (detail page) | other | `locations-move MoveFlow (mode putaway)` |
| `/warehouse/note/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whAcknowledge([id]) / whStart(id) / whSetPackages(id, n)` |
| `/warehouse/order/$id` | (detail page) | other | `warehouse.ts loadWhOrder(id) / whScan(id, code) / whSetQty(id, line, qty) (one RPC per + or - tap, then a full reload) / whShort(order, line, qty, reason, note) / whReportIssue({kind, reason, order_id, barcode}) / whComplete(id, packages)`, `OrderLocations (locations-pick) + RecordSerialJobs + OrderSerialsCard + QuickExceptions` |
| `/warehouse/return/$id` | (detail page) | other | `return-count ReturnCount(api RIYADH_RETURNS)` |

**Observations**

- `wh_start`, `wh_complete` and `wh_handoff` form a strict state machine in SQL; the app only mirrors it.
- Daily cycle counts, the monthly audit and the locations module are installed but their tables are empty — implemented, not yet in use.

### 3.5 Logistics driver

![wf_logistics](diagrams/wf_logistics.mmd)

**Who:** 1 active — ops_staff.ops_role = logistics (vehicle capacity, home zone and work hours on the row).  
**Defined by:** `ops_staff.ops_role = 'logistics'`.  
**Database check:** `is_logistics()`; `drv_task_action` accepts only the assigned driver, logistics management or a warehouse-scoped user.  
**Client gate:** menu role `logistics` (`/driver/*`); boards for supervisors (`supervisorOnly`).

The driver plans a route, picks up from the warehouse, delivers or collects, and records proofs. Today the tasks are mostly warranty pick-ups and returns for maintenance.

**Implemented workflows**

1. **Plan the day**
   - `/driver` → `/driver/plan`: `route_board` → route optimised in the browser → `route_publish` → `route_start`; Google Maps links per stop
2. **Run a task**
   - `/driver/task/:id` → `drv_task_action` — deliveries: `warehouse_pickup` → `picked_from_warehouse` → `start` → `on_the_way` → `arrive` → `arrived` → `delivered` (recipient, packages, GPS) or `failed` → `retry`; pick-ups (`warranty_pickup`, `customer_return`): … → `picked_up` → `handed_over` to maintenance or the warehouse
   - proofs: `drv_add_proof` (photos, signature) to the `logistics` bucket; inventory result for returns (`drv_inventory_result`)
3. **Boards**
   - `/driver/with-me` (custody), `/driver/done`; management views `/logistics` (`mnt_logistics_tasks` / `mnt_logistics_update`), `/ops-delivery`, `/delivery-routes`, `/deliveries` city board; `/field-reports`

**Usage today:** 11 tasks: 9 warranty pick-ups, 8 warranty returns, 4 other (9 pending, 5 handed over, 2 delivered, 1 arrived, 4 cancelled); 3 proofs; 2 route plans.

**Screens this role can open (20)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/driver/` | الرئيسية | Home & daily work | `route_board loadBoard(today,staff) (fallback loadDriverTasks open+done)`, `driver.ts flushQueue` |
| `/driver/done` | المكتمل | Home & daily work | `drv_* loadDriverTasks(done)` |
| `/driver/plan` | مسار اليوم | Home & daily work | `route_board / route_publish / route_start (loadBoard / publishRoute / startRoute)` |
| `/driver/with-me` | معي الآن | Home & daily work | `drv_* loadDriverTasks(custody)` |
| `/my-day` | يومي — سكرتيري | Home & daily work | `secretary_today (useBrief) / secretary_status (secretaryStatus health check) / listReminders(14) / loadChatHistory(12) / saveReminder (idem_key) / reminderAction / createPersonalTask / clearChat` |
| `/materials/` | المواد التسويقية | Sales & customers | `mat_list loadMaterials(q, cat)` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/field-reports/` | بلاغات الميدان | Maintenance & warranty | `fr_list loadReports(scope)` |
| `/logistics` | مهام التوصيل والاستلام | Maintenance & warranty · supervisorOnly | `mnt_logistics_tasks (loadLogisticsTasks(true) + loadLogisticsTasks(false) sliced 100 client-side) / mnt_logistics_update` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/driver/task/$taskId` | (detail page) | other | `driver task page` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/field-reports/$id` | (detail page) | other | `fr_* (loadReport / setReportStatus / commentReport)` |
| `/field-reports/new` | (detail page) | other | `fr_* (loadContext / searchCustomers debounced 300 ms / createReport with idempotency_key)` |
| `/materials/$id` | (detail page) | other | `mat_* (loadMaterial / moveMaterial with idem key / updateMaterial) + RequestMaterialSheet / CustomerOrStore` |
| `/materials/new` | (detail page) | other | `mat_create createMaterial` |
| `/materials/request/$id` | (detail page) | other | `mat_request / mat_request_advance (loadMatRequest / advanceMatRequest) + QuickExceptions` |
| `/materials/requests` | (detail page) | other | `mat_requests loadMatRequests(scope, q)` |

**Observations**

- Order deliveries by driver exist in the state machine but no `order_delivery` task has been created yet — the module is used by maintenance logistics.
- Route optimisation runs in the browser on every open of the board.

### 3.6 Maintenance (manager and technicians)

![wf_maintenance](diagrams/wf_maintenance.mmd)

**Who:** 1 maintenance manager + 3 technicians — ops_staff.ops_role.  
**Defined by:** `ops_staff.ops_role = 'maintenance_manager'` or `'technician'`.  
**Database check:** `is_mnt()` (both), `is_mnt_mgr()` (manager); `mnt_guard()` in every `mnt_*` function; a technician may act only on cases assigned to them.  
**Client gate:** menu role `maintenance`, `RoleGate`; `supervisorOnly` for RMA, settings and transfers.

The busiest operational module: warranty requests come in by courier, driver or walk-in, units are received into cases, technicians diagnose and repair or replace, and the case returns to the customer; supplier claims and reports close the loop.

**Implemented workflows**

1. **Intake**
   - `/maintenance/requests` — `mnt_requests` opened by reps, customers or walk-in (`mnt_create_request_direct`); route set (`mnt_request_set_route`); inbound shipment (`mnt_shipment_create` / `mnt_shipment_event`, SMSA tracking) or driver pick-up (logistics `warranty_pickup`)
2. **Receive**
   - `mnt_receive` — items, expected vs received quantity, package condition, shipping damage → `mnt_receipts` and one `mnt_cases` row per unit (`received` / `waiting_inspection`); `mnt_units` registry by serial or barcode (1,097 units)
3. **Case work**
   - `/maintenance/cases/:id` → `mnt_case_action`: `assign` (manager) or `claim_self` (technician) → `assigned` → `start_diagnosis` → `under_diagnosis` → `diagnose` (fault code, warranty, supplier issue) → `waiting_parts` / `repair_in_progress` → `qa_required` → `repaired`; `no_fault` → `ready_for_customer`; `out_of_warranty` → `rejected_warranty`; replacement: `waiting_replacement_approval` → `replacement_approved` (manager) → `waiting_replacement_unit` → `replaced`
   - unit custody (`mnt_unit_custody`), corrections (`mnt_correction_request`), evidence uploads (`maintenance` bucket), `/maintenance/my` technician queue, `/maintenance/history`
4. **Return to customer**
   - `ready_for_customer` → outbound shipment (SMSA label) or logistics `warranty_return` task → `delivered` → `closed`; customer update text on the case
5. **Supplier side and control**
   - `/maintenance/rma` — claims (`mnt_claim_create` / `mnt_claim_status` / `mnt_claims_ship`), supplier reports (`mnt_report_preview` / `mnt_report_generate` / `mnt_report_set_status`; PDF built in the browser), recovery (`mnt_recovery_*`)
   - `/maintenance/risk` (686 alerts, rules), `/maintenance/counts` and `/maintenance/inventory` (parts), `/maintenance/transfers`, `/maintenance/settings`, `/replaced-units`, `/warranty-credit`, `/warranty-recovery`

**Usage today:** 11,160 cases (11,142 closed, including historical imports; 7 waiting for a replacement unit, 2 ready for customer, 2 rejected warranty), 294 requests (283 in service), 1,097 units, 342 replacements, 156 shipments, 686 risk alerts.

**Screens this role can open (27)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/my-day` | يومي — سكرتيري | Home & daily work | `secretary_today (useBrief) / secretary_status (secretaryStatus health check) / listReminders(14) / loadChatHistory(12) / saveReminder (idem_key) / reminderAction / createPersonalTask / clearChat` |
| `/marketing/expert` | خبير المنتجات | Sales & customers | `px_admin_home(p_days 30) / px_support_list / px_support_update / px_kb_list (250 ms) / px_kb_decide / px_kb_history / px_kb_save / px_feedback_list / px_feedback_decide / px_settings_set / mis_customer_search (250 ms)`, `price-intel.ts searchProducts (250 ms)` |
| `/creative/request` | طلب محتوى من الإبداع | Follow-up & growth | `cr_* (cr.myRequests / cr.request)` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/ops-delivery` | عمليات التوصيل | Operations | `drv_drivers (loadDrivers) / drv_my_tasks x2 (loadDriverTasks open + done in parallel) / ops_task_create / ops_task_update`, `hs_customers loadHsCustomers(q, 8) (250 ms) for marketing_ops, otherwise the in-memory repo` |
| `/serials` | تتبع السيريال | Operations | `sn_whoami (useSnWho) + SerialLookupPanel + OpenSessions / NewSessionForm / SessionView + PolicyPanel / PatternsPanel / ControlPanel / RmaPanel` |
| `/delivery-routes` | مسارات التوصيل | Maintenance & warranty · supervisorOnly | `route_board / route_publish (loadBoard(today,null) / publishRoute)` |
| `/field-reports/` | بلاغات الميدان | Maintenance & warranty | `fr_list loadReports(scope)` |
| `/logistics` | مهام التوصيل والاستلام | Maintenance & warranty · supervisorOnly | `mnt_logistics_tasks (loadLogisticsTasks(true) + loadLogisticsTasks(false) sliced 100 client-side) / mnt_logistics_update` |
| `/maintenance/` | لوحة الصيانة | Maintenance & warranty | `mnt_dashboard / mnt_my_explanations / mnt_tech_metrics(p_days) / mnt_quality(p_days, p_include_history) / mnt_alert_explain` |
| `/maintenance/cases/` | حالات الصيانة | Maintenance & warranty | `CasesList (mnt-cases-list: mnt_cases list)` |
| `/maintenance/counts` | الجرد | Maintenance & warranty | `mnt_counts / mnt_count_lines / mnt_count_expected / mnt_variances (loadCounts / loadCountLines / loadCountExpected / loadVariances(false) then filtered by count_id client-side) + mnt_count_start / mnt_count_line / mnt_count_submit / mnt_count_review / mnt_variance_update / mnt_count_line_set_product / mnt_count_line_update` |
| `/maintenance/history` | (detail page) | Maintenance & warranty | `mnt_history_whoami / mnt_history_analytics / mnt_history_devices (searchDevices, 300 ms) / mnt_import_overview / mnt_import_rows / mnt_import_aliases / mnt_import_models / decideAliases / decideModel / decideRows / searchImportCustomers` |
| `/maintenance/inventory` | مخزون الصيانة | Maintenance & warranty | `mnt_stock / mnt_units([pool], 3000) / mnt_part_issues / mnt_adjustments / mnt_corrections / mnt_variances(true) + mnt_unit_approve_registration / mnt_unit_test / mnt_unit_move / mnt_unit_scrap / mnt_adjustment_request / mnt_unit_register / mnt_part_issue / mnt_part_settle / mnt_adjustment_decide / mnt_correction_decide` |
| `/maintenance/my` | مهامي في الصيانة | Maintenance & warranty | `CasesList mine=staffId` |
| `/maintenance/report` | (detail page) | Maintenance & warranty | `maintenance-report.ts loadReport / saveReport / searchReport / loadQuality / saveDiagnosis / saveSettings / repairResult / exportRows + maintenance-report-summary buildSummary` |
| `/maintenance/requests` | طلبات الضمان الجديدة | Maintenance & warranty | `mnt_requests (loadRequests(true), filtered client-side) + mnt_request_set_route / mnt_request_update / mnt_shipment_event / mnt_shipment_create / mnt_receive / mnt_create_request_direct / mnt_customer_search (q is a useLoad dep >= 2 chars, no debounce)` |
| `/maintenance/rma` | RMA وتقارير الموردين | Maintenance & warranty · supervisorOnly | `mnt_claims({supplier, historical}) / mnt_reports / mnt_report_preview(p_supplier, p_period) / mnt_report_generate / mnt_report_set_status / mnt_recovery_summary + mnt_claim_status / mnt_recovery_record / mnt_claims_ship` |
| `/maintenance/settings` | إعدادات الصيانة | Maintenance & warranty · supervisorOnly | `mnt_ref (loadRef(force)) / mnt_mappings / mnt_product_config + mnt_settings_save(p_kind: fault_code \| location \| model_mapping \| product_config) / mnt_history_unlinked(p_q) / mnt_history_link_customer / mnt_customer_search (per keystroke >= 2 chars)` |
| `/maintenance/transfers` | التحويلات | Maintenance & warranty · supervisorOnly | `mnt_transfers / mnt_replacement_flows(null, 60) / wh_transfer_edits (loadTransferEdits, mgmt) + mnt_transfer_request / mnt_transfer_edit / mnt_transfer_cancel / mnt_transfer_dispatch / mnt_transfer_receive / mnt_transfer_reconcile` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/field-reports/$id` | (detail page) | other | `fr_* (loadReport / setReportStatus / commentReport)` |
| `/field-reports/new` | (detail page) | other | `fr_* (loadContext / searchCustomers debounced 300 ms / createReport with idempotency_key)` |
| `/maintenance/cases/$caseId` | (detail page) | other | `mnt_case (loadCase) / mnt_units (loadUnits) / mnt_replacement_flows + mnt_case_update / mnt_case_action / mnt_unit_custody / mnt_issue_replacement / mnt_shipment_create / mnt_correction_request / mnt_claim_create` |

**Observations**

- The case state machine is fully server-side (`mnt_case_action`), including who may do what.
- Work actions, attachments and part counts tables are empty: diagnosis and repair notes live in the case row itself today.

### 3.7 Marketing operations («Hussam»)

![wf_marketing_ops](diagrams/wf_marketing_ops.mmd)

**Who:** 1 active — ops_staff.ops_role = marketing_ops.  
**Defined by:** `ops_staff.ops_role = 'marketing_ops'`.  
**Database check:** `is_mktops()`; `hs_guard()` in the `hs_*` functions; marketing publish rights through `mkt_can_*`.  
**Client gate:** menu role `mktops`, `RoleGate`.

One operations person has a dedicated daily cockpit: tasks from templates, customer intake, orders uploaded for the warehouse from photos, quotes, agency requests, sample counts, documents and the marketing content library.

**Implemented workflows**

1. **Daily cockpit**
   - `/hussam` — `hs_home` + `hs_tasks` (task templates, start / complete / review), demo customer, office count, reels-info queue (`rd_hussam_queue`), task board
2. **Customers and orders**
   - `/hussam/new-customer` (`hs_new_customer_*`), `/hussam/customers`
   - `/hussam/order` — `hs_capture_start` → photo or voice capture read by OCR / `ai-order` → `hs_order_create` creates an `orders` row (approval and priority included) that enters the normal warehouse flow; `/hussam/orders` follow-up; 2 captures so far
   - `/hussam/quote` and `/hussam/quotes` (`hs_quote_products`; quotes saved as `work_records`)
3. **Agency, samples, documents**
   - `/hussam/agency` advertising orders (`hs_agency_*`, 0 so far), `/hussam/samples` monthly office sample count (`osc_*`), `/hussam/documents` customer documents dispatch, `/hussam/opportunities`, `/hussam/tasks` points
4. **Marketing content**
   - `/marketing/*` library (`mkt_*`: 2,329 items, 152 assets, 1,477 reviews), display videos (`dv_*`), video library and video agent, designs of the day (`dsn_*`, 685 designs), brands identity, certificates (`cls_*`), launch, promote & earn (`pe_*`), reels (`rd_*`); `/catalog-center`, `/materials`, `/field-reports`, `/delivery-routes`, `/ops-delivery`, `/creative/request`

**Usage today:** 2 order captures (1 draft, 1 read), 0 agency orders, 0 sample counts; the marketing library is heavily used (2,329 items, 1,477 reviews).

**Screens this role can open (64)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/creative/ai/` | الاستوديو الذكي | Home & daily work | `cr_ai_* ai.context() / ai.recent(12) / cr.search(q)` |
| `/creative/info` | طلبات معلومات المنتجات | Home & daily work | `cr_info_* (cr.infoList(status) / cr.infoAnswer)` |
| `/creative/trends` | الترندات | Home & daily work | `cr_trends (ai.trends(status) / ai.archiveTrend)` |
| `/hussam/` | يومي التشغيلي | Home & daily work | `hs_home (loadHsHome) + hs_tasks (loadHsTasks)`, `TodayInbox + DemoCustomerCard + OfficeCountCard + ReelsInfoPanel (rd.hussamQueue) + TaskBoard` |
| `/hussam/reels-info` | معلومات المحتوى التسويقي | Home & daily work | `rd_hussam_queue / rd_asset / rd_resolve (rd.hussamQueue / rd.asset(id) / ResolveBox)` |
| `/hussam/tasks` | مهامي ونقاطي | Home & daily work | `hs_tasks / hs_task_review / hs_task_template_save (loadHsTasks / reviewTask / saveTaskTemplate) + TaskCard (hs_task_done + evidence upload) + OfficeCountCard` |
| `/seasonal/` | الذكاء الموسمي | Home & daily work | `si_* via seasonal.ts: home({season}) / research / radar({status, q, min_score, own_brand, season}) / runs / opportunities / decideOpportunity / oppFinancials / setOppFinance / bundles / generate / tasks / createTask / seasons / saveSeason / reports` |
| `/catalog-center` | مركز كتالوجات المخزون | Sales & customers | `cls_* (loadClsCenter / loadClsBrand / clsRegenerate / clsBrandSave / clsDecide / clsRollback / clsTemplateDecide / clsVariantLabelSet / clsShareMessage / clsShareLog / clsSettingsSave)` |
| `/hussam/customers` | العملاء — تشغيلي | Sales & customers | `hs_customers / hs_customer (loadHsCustomers(term, 60) debounced 300 ms / loadHsCustomer(id))` |
| `/hussam/new-customer` | إدخال عميل جديد | Sales & customers | `nc_fields / nc_list / nc_submit (loadNcFields / loadNewCustomers / submitNewCustomer)` |
| `/hussam/opportunities` | فرص البيع — عملاء عبدالله | Sales & customers | `hs_opportunities loadHsOpps(type, q)` |
| `/hussam/quotes` | عروض الأسعار | Sales & customers | `store.ts useDB / actions.duplicateQuote / recordsOnServer` |
| `/marketing/` | المحتوى التسويقي | Sales & customers | `mkt_catalog (loadCatalog — entire catalog client-side, 40 per page) + mkt_overview (loadOverview) + mkt_brand_docs (loadBrandDocs) + mkt_item_rrps (loadItemRrps(true)) on open; createPack / createPricedPack; sales-opps loadCustomerReorder(cust); push-blocks usePushBlocks; live-modules useLiveModules` |
| `/marketing/assistant` | رؤى مساعد المنتج | Sales & customers | `pa_insights`, `pa_report_decide` |
| `/marketing/brands/` | هوية البراندات | Sales & customers | `bk_home (brandKit.home)` |
| `/marketing/certificates` | شهادات نقاط البيع المعتمدة | Sales & customers | `cert_home / cert_brand_buyers / cert_request / cert_update / cert_renew / cert_settings_save / cert_template_save / cert_customer_search (loadCertHome / loadBrandBuyers / requestCerts / updateCert / renewCert / saveCertSettings / saveTemplate / searchCustomers 250 ms)` |
| `/marketing/designs` | تصاميم اليوم | Sales & customers | `dsn_day / dsn_library({limit 40, offset}) / dsn_decide / dsn_regenerate / dsn_run_now / dsn_track (loadDay / loadLibrary / decideDesigns / regenerateDesign / runDesignerNow / track(id, view\|copy_caption))`, `HiggsfieldSettings component` |
| `/marketing/display` | فيديوهات شاشات العرض | Sales & customers | `dv_* (loadLibrary — whole video library client-side / loadStaffPlaylists / addVideo / replaceVideo / updateVideo / decideVideo / decideMany / deleteVideos / undeleteVideos / saveStaffPlaylist / archiveStaffPlaylist / createStaffLink / revokeStaffLink / createBundle / setPlaylistLogoData (logo as data URL) / setPlaylistScreen / copyCustomerLogo / clearPlaylistLogo / trackStaff) + dvr_review loadReview({limit:1}) only for a count + dvt loadTranslations() whole list only for a count + loadFindsCounts` |
| `/marketing/expert` | خبير المنتجات | Sales & customers | `px_admin_home(p_days 30) / px_support_list / px_support_update / px_kb_list (250 ms) / px_kb_decide / px_kb_history / px_kb_save / px_feedback_list / px_feedback_decide / px_settings_set / mis_customer_search (250 ms)`, `price-intel.ts searchProducts (250 ms)` |
| `/marketing/identity` | هوية العملاء التسويقية | Sales & customers | `mis_admin_overview(p_days) / mis_customer_search (300 ms) / mis_settings_set / mis_reel_rules / mis_asset_rule_set` |
| `/marketing/launch` | تدشين المنتج الجديد | Sales & customers | `launch_home / launch_products_search (250 ms, also fired on mount with an empty query) / launch_create / launch_get / launch_update / launch_recipient_set / cert_customer_search (loadLaunchHome / searchLaunchProducts / createLaunch / loadLaunch / updateLaunch / setRecipient / searchCustomers)` |
| `/marketing/promote` | سوّق واربح نقاط | Sales & customers | `pe_* (promote-earn.ts: overview / saveSettings / saveRates / saveCampaign / review / decide / payouts) + reelsAdmin (reels.ts) + price-intel searchProducts`, `mis_customer_search` |
| `/marketing/reels` | ريلز المنتجات | Sales & customers | `reels.ts reelsAdmin.list() / searchProducts(q) (250 ms debounce) / upsert({...}) / variants(reelId) / variantsBulk(reelId, rows) / analytics({from, to, campaign, brand})` |
| `/marketing/reels-drive` | مدير محتوى الريلز | Sales & customers | `rd_manager (rd.manager x3 tabs) / rd_asset / rd_publish / rd_job_start / rd_job_report / rd_import_report / rd_source_set / rd_requeue / rd_reconciliation / rd_performance / rd_override / rd_archive` |
| `/marketing/video-agent` | وكيل الفيديو المميز | Sales & customers | `pva_home / pva_candidates_list(p_status, p_limit 80) / pva_run_request / pva_review` |
| `/marketing/video-library` | مكتبة الفيديوهات الذكية | Sales & customers | `dv_library_overview / dv_candidates_list({...filters, limit 150}) / dv_candidate_decide / dv_candidate_rights / dv_product_coverage / dv_customer_coverage(p_limit 80) / dv_request_search`, `display-review.ts bulkCandidates (delete / archive / restore up to 100)` |
| `/materials/` | المواد التسويقية | Sales & customers | `mat_list loadMaterials(q, cat)` |
| `/creative/request` | طلب محتوى من الإبداع | Follow-up & growth | `cr_* (cr.myRequests / cr.request)` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/marketing/invoices` | (detail page) | Finance | `mki_* (marketing-invoices.ts: list / save / decide / void / units / vendors / periods / settings)` |
| `/coach/support` | طلبات الدعم التسويقي | Operations | `coach_support_list / coach_support_update (loadSupportRequests(scope,q) / updateSupportRequest)` |
| `/hussam/agency/` | طلبات الدعاية والإعلان | Operations | `hs_agency_orders loadAgencyOrders(scope, q)` |
| `/hussam/documents` | إرسال مستندات العملاء | Operations | `dd_* (loadDocs(status) / markDoc / createDoc / loadCustomerLinks / saveCustomerLinks / loadDocEvents)` |
| `/hussam/order` | رفع طلب للمستودع | Operations | `hs_capture_start / hs_products_search / hs_order_create (startCapture / searchHsProducts / submitHsOrder)`, `hs_customer loadHsCustomer` |
| `/hussam/orders` | متابعة الطلبات | Operations | `hs_orders / hs_order (loadHsOrders(days, q) / loadHsOrder(id))` |
| `/hussam/samples` | جرد عينات المكتب الشهري | Operations | `osc_* (oscGet(id) / oscHome / oscSettings / oscStartNow) + CountScreen / ReviewView / HistoryPanel / RegisterPanel / SettingsPanel` |
| `/ops-delivery` | عمليات التوصيل | Operations | `drv_drivers (loadDrivers) / drv_my_tasks x2 (loadDriverTasks open + done in parallel) / ops_task_create / ops_task_update`, `hs_customers loadHsCustomers(q, 8) (250 ms) for marketing_ops, otherwise the in-memory repo` |
| `/delivery-routes` | مسارات التوصيل | Maintenance & warranty · supervisorOnly | `route_board / route_publish (loadBoard(today,null) / publishRoute)` |
| `/field-reports/` | بلاغات الميدان | Maintenance & warranty | `fr_list loadReports(scope)` |
| `/maintenance/` | لوحة الصيانة | Maintenance & warranty | `mnt_dashboard / mnt_my_explanations / mnt_tech_metrics(p_days) / mnt_quality(p_days, p_include_history) / mnt_alert_explain` |
| `/maintenance/history` | (detail page) | Maintenance & warranty | `mnt_history_whoami / mnt_history_analytics / mnt_history_devices (searchDevices, 300 ms) / mnt_import_overview / mnt_import_rows / mnt_import_aliases / mnt_import_models / decideAliases / decideModel / decideRows / searchImportCustomers` |
| `/maintenance/inventory` | مخزون الصيانة | Maintenance & warranty | `mnt_stock / mnt_units([pool], 3000) / mnt_part_issues / mnt_adjustments / mnt_corrections / mnt_variances(true) + mnt_unit_approve_registration / mnt_unit_test / mnt_unit_move / mnt_unit_scrap / mnt_adjustment_request / mnt_unit_register / mnt_part_issue / mnt_part_settle / mnt_adjustment_decide / mnt_correction_decide` |
| `/maintenance/report` | (detail page) | Maintenance & warranty | `maintenance-report.ts loadReport / saveReport / searchReport / loadQuality / saveDiagnosis / saveSettings / repairResult / exportRows + maintenance-report-summary buildSummary` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/creative/ai/$agent` | (detail page) | other | `cr_ai_* ai.package(id)` |
| `/creative/ai/chat` | (detail page) | other | `cr_ai_* ai.package / ai.recent(30)` |
| `/creative/ai/package` | (detail page) | other | `cr_ai_* ai.package(id)` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/field-reports/$id` | (detail page) | other | `fr_* (loadReport / setReportStatus / commentReport)` |
| `/field-reports/new` | (detail page) | other | `fr_* (loadContext / searchCustomers debounced 300 ms / createReport with idempotency_key)` |
| `/hussam/agency/$id` | (detail page) | other | `hs_agency_* (loadAgencyOrder / saveAgencyOrder / setAgencyStatus / attachAgencyInvoice)`, `loadMaterials('', null)` |
| `/hussam/quote` | (detail page) | other | `hs_quote_products searchQuoteProducts (per keystroke >= 2 chars, no debounce) + hs_customer loadHsCustomer`, `store.ts actions.saveQuote (work_records / local)` |
| `/hussam/upload` | (detail page) | other | `mkt catalog loadCatalog (entire marketing catalog loaded for a client-side search) + addAsset (mkt_assets insert) per file` |
| `/marketing/$itemId` | (detail page) | other | `mkt_item (loadItem) + mkt_overview (loadOverview — whole-library brand stats fetched only to read can_manage) + mkt_item_rrps (loadItemRrps — all RRPs to read one) + decideAsset / decideReview / saveTexts / addAsset` |
| `/marketing/brands/$brand` | (detail page) | other | `bk_* (brandKit.brand(key) / refresh / setAsset / saveBrand / upload)` |
| `/marketing/review` | (detail page) | other | `mkt_overview (loadOverview, used as the permission gate) + mkt_reviews (loadReviews — every open review, client filters, 30 per page) + decideReview` |
| `/materials/$id` | (detail page) | other | `mat_* (loadMaterial / moveMaterial with idem key / updateMaterial) + RequestMaterialSheet / CustomerOrStore` |
| `/materials/new` | (detail page) | other | `mat_create createMaterial` |
| `/materials/request/$id` | (detail page) | other | `mat_request / mat_request_advance (loadMatRequest / advanceMatRequest) + QuickExceptions` |
| `/materials/requests` | (detail page) | other | `mat_requests loadMatRequests(scope, q)` |
| `/seasonal/bundles/$id` | (detail page) | other | `si_* via seasonal.ts: bundle(id) / decide / saveBundle (one RPC per qty blur, swap or remove) / alternatives / compatDecide / financials(id) (si_bundle_financials, two finance viewers, server-enforced) / setPrice / refreshContent` |
| `/seasonal/prices` | (detail page) | other | `cw_* via price-watch.ts: priceWatch.home(query) (search on submit) / alertsSeen / runNow({watch_id \| product_id}) / setActive / watch(id) / searchProducts / save` |

**Observations**

- The `hs_*` order path is a second way into `orders` beside the rep's `/orders/new` and the customer portal.
- Many marketing screens upload large files and transcode video in the browser (report 03).

### 3.8 Creative director

![wf_creative](diagrams/wf_creative.mmd)

**Who:** 1 active — ops_staff.ops_role = creative_director (English UI by default).  
**Defined by:** `ops_staff.ops_role = 'creative_director'`.  
**Database check:** `is_creative()`; reviews and publishing need `mkt_publish_guard()` (management).  
**Client gate:** menu role `creative`, `CreativeGate`.

Ideas and requests become creative tasks that move from idea to planned, shooting, editing and review; management approves, requests changes or rejects, and approved content reaches the marketing library.

**Implemented workflows**

1. **Intake**
   - requests from sales, maintenance, marketing ops or management: `/creative/request` → `cr_request_create` (`cr_requests_mine`); ideas from management: `/creative/idea` → `cr_idea_send` → `cr_idea_respond`; product info requests `/creative/info`
2. **Production**
   - `/creative` home (`cr_home`), `/creative/content` all works, `/creative/calendar`, `/creative/campaigns`, `/creative/products` priority and facts, `/creative/reels`, `/creative/banners` (`cr_banner_save` / `cr_banner_submit`), `/creative/trends`, AI studio `/creative/ai/*` (`creative-ai` function; `cr_ai_*` runs, 7 so far)
   - task states: `idea` → `planned` → `shooting` → `editing` → `ready_for_review` (`cr_task_status`)
3. **Review and publish**
   - management `/creative/review` → `cr_review_decide`: `approved` / `revision_required` (comment required) / `rejected` (reason required); banners `cr_banner_decide`; `/creative/performance`; approved assets registered to the marketing library (`cr_asset_register`)

**Usage today:** 3 tasks (idea, planned, shooting), 7 AI runs, 4 events; assets, campaigns and banners tables are empty.

**Screens this role can open (40)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/creative/` | استوديو الإبداع | Home & daily work | `cr_home (cr.home) / cr.ideaRespond` |
| `/creative/ai/` | الاستوديو الذكي | Home & daily work | `cr_ai_* ai.context() / ai.recent(12) / cr.search(q)` |
| `/creative/banners` | بانرات بوابة العملاء | Home & daily work | `cr_banner_* (cr.banners / bannerSubmit / bannerArchive / bannerSave / campaigns)` |
| `/creative/calendar` | تقويم المحتوى | Home & daily work | `cr_calendar (cr.calendar(from,to))` |
| `/creative/campaigns` | الحملات الإبداعية | Home & daily work | `cr_campaign_* (cr.campaigns / cr.campaign(id) / cr.campaignSave)` |
| `/creative/content` | المحتوى — كل الأعمال | Home & daily work | `cr_tasks_list` |
| `/creative/info` | طلبات معلومات المنتجات | Home & daily work | `cr_info_* (cr.infoList(status) / cr.infoAnswer)` |
| `/creative/products` | أولوية المنتجات ومعلوماتها | Home & daily work | `cr_product_priority / cr_products (cr.priority(filter,60) / priorityAdjust / cr.products(q,brand,status,limit))` |
| `/creative/reels` | الريلز والفيديو | Home & daily work | `cr_tasks_list (video)` |
| `/creative/trends` | الترندات | Home & daily work | `cr_trends (ai.trends(status) / ai.archiveTrend)` |
| `/seasonal/` | الذكاء الموسمي | Home & daily work | `si_* via seasonal.ts: home({season}) / research / radar({status, q, min_score, own_brand, season}) / runs / opportunities / decideOpportunity / oppFinancials / setOppFinance / bundles / generate / tasks / createTask / seasons / saveSeason / reports` |
| `/marketing/` | المحتوى التسويقي | Sales & customers | `mkt_catalog (loadCatalog — entire catalog client-side, 40 per page) + mkt_overview (loadOverview) + mkt_brand_docs (loadBrandDocs) + mkt_item_rrps (loadItemRrps(true)) on open; createPack / createPricedPack; sales-opps loadCustomerReorder(cust); push-blocks usePushBlocks; live-modules useLiveModules` |
| `/marketing/assistant` | رؤى مساعد المنتج | Sales & customers | `pa_insights`, `pa_report_decide` |
| `/marketing/brands/` | هوية البراندات | Sales & customers | `bk_home (brandKit.home)` |
| `/marketing/certificates` | شهادات نقاط البيع المعتمدة | Sales & customers | `cert_home / cert_brand_buyers / cert_request / cert_update / cert_renew / cert_settings_save / cert_template_save / cert_customer_search (loadCertHome / loadBrandBuyers / requestCerts / updateCert / renewCert / saveCertSettings / saveTemplate / searchCustomers 250 ms)` |
| `/marketing/designs` | تصاميم اليوم | Sales & customers | `dsn_day / dsn_library({limit 40, offset}) / dsn_decide / dsn_regenerate / dsn_run_now / dsn_track (loadDay / loadLibrary / decideDesigns / regenerateDesign / runDesignerNow / track(id, view\|copy_caption))`, `HiggsfieldSettings component` |
| `/marketing/display` | فيديوهات شاشات العرض | Sales & customers | `dv_* (loadLibrary — whole video library client-side / loadStaffPlaylists / addVideo / replaceVideo / updateVideo / decideVideo / decideMany / deleteVideos / undeleteVideos / saveStaffPlaylist / archiveStaffPlaylist / createStaffLink / revokeStaffLink / createBundle / setPlaylistLogoData (logo as data URL) / setPlaylistScreen / copyCustomerLogo / clearPlaylistLogo / trackStaff) + dvr_review loadReview({limit:1}) only for a count + dvt loadTranslations() whole list only for a count + loadFindsCounts` |
| `/marketing/identity` | هوية العملاء التسويقية | Sales & customers | `mis_admin_overview(p_days) / mis_customer_search (300 ms) / mis_settings_set / mis_reel_rules / mis_asset_rule_set` |
| `/marketing/launch` | تدشين المنتج الجديد | Sales & customers | `launch_home / launch_products_search (250 ms, also fired on mount with an empty query) / launch_create / launch_get / launch_update / launch_recipient_set / cert_customer_search (loadLaunchHome / searchLaunchProducts / createLaunch / loadLaunch / updateLaunch / setRecipient / searchCustomers)` |
| `/marketing/promote` | سوّق واربح نقاط | Sales & customers | `pe_* (promote-earn.ts: overview / saveSettings / saveRates / saveCampaign / review / decide / payouts) + reelsAdmin (reels.ts) + price-intel searchProducts`, `mis_customer_search` |
| `/marketing/reels-drive` | مدير محتوى الريلز | Sales & customers | `rd_manager (rd.manager x3 tabs) / rd_asset / rd_publish / rd_job_start / rd_job_report / rd_import_report / rd_source_set / rd_requeue / rd_reconciliation / rd_performance / rd_override / rd_archive` |
| `/marketing/video-agent` | وكيل الفيديو المميز | Sales & customers | `pva_home / pva_candidates_list(p_status, p_limit 80) / pva_run_request / pva_review` |
| `/marketing/video-library` | مكتبة الفيديوهات الذكية | Sales & customers | `dv_library_overview / dv_candidates_list({...filters, limit 150}) / dv_candidate_decide / dv_candidate_rights / dv_product_coverage / dv_customer_coverage(p_limit 80) / dv_request_search`, `display-review.ts bulkCandidates (delete / archive / restore up to 100)` |
| `/expenses/` | مصروفاتي — ضيف فاتورتك | Finance | `exp_list loadExpenses(mine)` |
| `/expenses/intel` | (detail page) | Finance | `exp_intel_* (intelWhoami / loadConfig / loadCostCenters / loadOverview(month) / queryExpenses(filter) debounced 250 ms / refreshScan) + loadCategories` |
| `/marketing/invoices` | (detail page) | Finance | `mki_* (marketing-invoices.ts: list / save / decide / void / units / vendors / periods / settings)` |
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |
| `/creative/ai/$agent` | (detail page) | other | `cr_ai_* ai.package(id)` |
| `/creative/ai/chat` | (detail page) | other | `cr_ai_* ai.package / ai.recent(30)` |
| `/creative/ai/package` | (detail page) | other | `cr_ai_* ai.package(id)` |
| `/creative/item/$id` | (detail page) | other | `cr_* (cr.task / status / review / archiveAsset / comment / resolve / save / campaigns / infoCancel / metricsAdd / mgmtSet / noteAdd)` |
| `/creative/product/$id` | (detail page) | other | `cr_product_* (cr.product(id) / factSave / factRetire / productFlag)` |
| `/creative/shoot/$id` | (detail page) | other | `cr_task / cr_shots_save (cr.task / cr.shots)` |
| `/expenses/$expenseId` | (detail page) | other | `exp_* (loadExpense / loadCategories(true) / reviewAction / saveExpense) + exp_intel (loadCostCenters / intelWhoami / classifyExpense)` |
| `/expenses/new` | (detail page) | other | `exp_* (loadCategories / loadExpense / saveExpense / removeReceipt / submitExpense / discardDraft) + exp_intel (loadCostCenters / suggestCategory debounced 450 ms)` |
| `/marketing/$itemId` | (detail page) | other | `mkt_item (loadItem) + mkt_overview (loadOverview — whole-library brand stats fetched only to read can_manage) + mkt_item_rrps (loadItemRrps — all RRPs to read one) + decideAsset / decideReview / saveTexts / addAsset` |
| `/marketing/brands/$brand` | (detail page) | other | `bk_* (brandKit.brand(key) / refresh / setAsset / saveBrand / upload)` |
| `/marketing/review` | (detail page) | other | `mkt_overview (loadOverview, used as the permission gate) + mkt_reviews (loadReviews — every open review, client filters, 30 per page) + decideReview` |
| `/seasonal/bundles/$id` | (detail page) | other | `si_* via seasonal.ts: bundle(id) / decide / saveBundle (one RPC per qty blur, swap or remove) / alternatives / compatDecide / financials(id) (si_bundle_financials, two finance viewers, server-enforced) / setPrice / refreshContent` |
| `/seasonal/prices` | (detail page) | other | `cw_* via price-watch.ts: priceWatch.home(query) (search on submit) / alertsSeen / runNow({watch_id \| product_id}) / setActive / watch(id) / searchProducts / save` |

**Observations**

- Review rights are management-only in SQL; the creative director cannot self-approve.

### 3.9 Executive assistant (secretary)

![wf_assistant](diagrams/wf_assistant.mmd)

**Who:** 0 active rows — the role exists in code (ops_role secretary, menu role assistant) but nobody holds it.  
**Defined by:** `ops_staff.ops_role = 'secretary'`; `NavRole 'assistant'` (organises management's tasks, no business data).  
**Database check:** `private.ops_role() = 'secretary'`.  
**Client gate:** menu role `assistant` — only `/notifications` lists it.

Implemented but unstaffed. The secretary features that staff use today are the AI secretary on `/my-day` (sales, manager, accountant, maintenance, logistics, warehouse) and the team task board.

**Implemented workflows**

1. **As implemented**
   - `/notifications` is the only screen whose menu entry names the assistant
   - the secretary agent: `secretary_today`, reminders (`sec_reminder_save` / `sec_reminder_action`), personal tasks, chat (`secretary` edge function, 26 messages, 7 reminders)

**Usage today:** No ops_staff row with ops_role = secretary.

**Screens this role can open (1)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/notifications/` | الإشعارات | Administration & settings | `store.ts useDB (visibleNotifications / notificationReminders / promiseNotifications computed client-side) + actions.markRead / markAllRead`, `ServerInbox + MyNotificationPrefs + PushCard (when the notifications module is live)` |

**Observations**

- Either staff the role or remove the menu role — today it is dead configuration.

### 3.10 Customer (partner account portal)

![wf_customer_portal](diagrams/wf_customer_portal.mmd)

**Who:** 1 partner account enabled, 95 portal tokens issued, 14 carts (8 open, 6 submitted), 2 portal orders.  
**Defined by:** `partner_logins` (e-mail + bcrypt password) → `partner_users` → `partner_accounts` (portal_enabled, price tier, pickup / delivery flags).  
**Database check:** `portal_login` (5 failed attempts lock for 15 minutes) issues a 30-day token stored in `partner_portal_tokens`; every `portal_*` RPC calls `partner_require(p_token)`; preview tokens cannot order.  
**Client gate:** none — public routes `/p`, `/p/:token`; the token in `localStorage` is the credential.

A customer signs in to the portal, fills a cart from the catalogue, confirms the order terms (with an OTP above a value threshold) and tracks the order; Techana staff confirm or decline it and the order enters the warehouse flow.

**Implemented workflows**

1. **Sign in and browse**
   - `/p` → `portal_login` → token; `/p/:token` → `portal_home` (branding, banners, live modules), catalogue with `mkt` images, cross-sell
2. **Order**
   - `portal_cart_set` / `portal_cart_fill` → `portal_order_confirm` (agreement text acknowledged by SHA; high-value orders require an OTP) → `portal_order_submit`: creates `orders` (`CAT-000123`, delivery only, requires an assigned salesperson and `portal_enabled`) + `partner_orders`; duplicate requests return the same order
   - staff `/orders` → `partner_order_confirm` or `partner_order_decline` → warehouse `wh_start` … `wh_handoff`; customer follows `portal_orders` / `portal_order_tracking`, proof (`portal_order_proof`), revisions
3. **Other customer links**
   - smart order links `/order/:token` (`portal_sol_open` → OTP → `portal_sol_submit` → track; 3 active links, 0 requests), customer info form `/f/:token` (`portal_info_*`), location form `/locations/:token`, buy-back requests (`portal_buyback_*`), customer agreements (`ca_*`), stock portal and Salla connection (`portal_stock_*`), display bundles `/b/:token`, marketing content `/m/:token` (`mkt_public`)

**Usage today:** 1 account, 95 tokens, 14 carts, 2 orders, 1 login row; smart links 3 active with no submissions.

**Screens this role can open (7)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/b/$token` | — | public | `portal_display_bundle (display-videos.ts loadBundle(token)) / bundleDownloaded(token, videoId)` |
| `/f/$token` | — | public | `portal_info_form (customer-info-link.ts loadInfoForm(token)) / portal_info_submit (submitInfoForm(token, changed))` |
| `/locations/$token` | — | public | `customer-location-form.ts openLocationForm(token) / submitLocationForm(token, answer)` |
| `/m/$token` | — | public | `mkt_public (marketing.ts loadPublic(token))` |
| `/order/$token` | — | public | `portal_sol_* via smart-links.ts: orderLink.open(token) / otpRequest / otpVerify / status / submit / track + parseQuickOrder (local)` |
| `/p/` | — | public | `portal.ts portalLogin.signIn(email, password) / portal.home(token) (session check) + portalSession get / set (localStorage)` |
| `/p/$token` | — | public | `portal_* via portal.ts: portal.home(token) / cart / setQty / fill / order / orders / track + cartonOptions / stepFor / deliveryRouteText ; cross-sell crossSell.portal ; customer-auth caPortal.reminded ; demo-sandbox activateDemo / isDemoToken ; portal-telemetry telemetry.start / event / stop ; live-modules isLive x11 + useLiveModules ; portal-push usePortalManifest` |

**Observations**

- The portal is a custom authentication outside Supabase Auth: tokens in URLs and localStorage are the only credential (report 01 §security).
- Order confirmation already carries agreement acknowledgement, OTP and duplicate protection — the most defensive write path in the system.

### 3.11 Partner store staff

![wf_partner_staff](diagrams/wf_partner_staff.mmd)

**Who:** partner_user_roles: owner_manager 11, store_manager 11, store_salesperson 10, buyer 11, display_supervisor 11, inventory_counter 10 (role grants).  
**Defined by:** `partner_user_roles.role` per partner user and branch.  
**Database check:** `partner_rewards_actor(p_token, roles[])`, `partner_staff_has_role()`; each `staff_*` / `partner_*` RPC names the roles it accepts.  
**Client gate:** none — `/s/:token` staff app; capability token in the URL.

Store employees of a partner use a token link app: register sales by serial for rewards, run stock counts, carry out display missions, see tasks and promotions. The programme tables are still empty, so this is implemented and piloted, not yet live.

**Implemented workflows**

1. **Rewards**
   - `/s/:token` → `staff_home` / `staff_rewards_home` → `staff_rewards_sale_register` (serial + product; roles store_salesperson, store_manager, owner_manager; offline queue up to 2 days; duplicate-safe) → serial check, lost sale, return → wallet → `staff_rewards_redeem` → management payout (`/partner-rewards`)
2. **Counts and display**
   - stock counts `staff_count_start` → lookup / search / submit → approve (`staff_count_approve`), videos; display missions and photos (`partner_display_*`, QR rotation, review and awards); promote & earn (`pe_*`); tasks (`readTask`); notification preferences
3. **Management side**
   - `/partner-points`, `/partner-deals`, `/partner-analytics`, `/partner-rewards` (manager / accountant): programmes, points ledger, offers, buy-back decisions, carton imports, Salla setup

**Usage today:** partner_points_ledger 0, partner_display_tasks 0, partner_count_results 0, 1 count session in progress.

**Screens this role can open (1)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/s/$token` | — | public | `staff_* via staff-app.ts: staffApp.home(token) / readTask(token, id) / reelsPreviewLink(token) + usePromoteHome(staff, token) + useLiveModules`, `AssistantHomeCard + PromoteHomeCard + PortalBanners + OwnerHome + PortalTasksCard + NotificationPrefsCard + module screens (staff-app registry)` |

**Observations**

- Role checks are per RPC with explicit role arrays — fine-grained but spread over 200 functions.
- Raw tokens are shown to staff when links are created (report 01).

### 3.12 Public links, kiosks and TV

![wf_public_links](diagrams/wf_public_links.mmd)

**Who:** anyone holding a link or a TV code.  
**Defined by:** capability tokens in URLs (`/display/:token`, `/b/:token`, `/m/:token`, `/f/:token`, `/locations/:token`, `/verify/:token`, `/order/:token`) and TV codes (`/:tvCode`, `/tv`).  
**Database check:** each RPC resolves the token itself; these run as the `anon` role (236 anonymous RPCs).  
**Client gate:** none.

In-store TVs play playlists from a token, customers download video bundles and marketing content, verify certificates, submit information or location forms and order through smart links — all without an account.

**Implemented workflows**

1. **Links**
   - TV: `portal_display_tv` (code) → `portal_display_play` playlist → `tvEvent` telemetry (timers run for the life of the kiosk)
   - bundles `/b` (`portal_display_bundle`, download tracking), marketing content `/m` (`mkt_public`, ZIP, content assistant AI), certificates `/verify` (`cert-verify` function), where-to-buy pages (`wtb_*` sales lookup), public catalogue `/catalog/*`
   - forms: customer info `/f` (`portal_info_submit`), location `/locations` (map pin), smart order `/order` (OTP by SMS/WhatsApp provider)

**Usage today:** display and bundle tables exist with no videos rows in `dv_videos` today; telemetry tables empty; certificates module installed.

**Screens this role can open (15)** — path, menu label, menu group, main calls:

| Screen | Label | Group | Calls |
|---|---|---|---|
| `/$tvCode` | — | public | `portal_display_tv` |
| `/b/$token` | — | public | `portal_display_bundle (display-videos.ts loadBundle(token)) / bundleDownloaded(token, videoId)` |
| `/catalog/` | — | public | `portal_cls_index (stock-catalogs.ts loadClsIndex())` |
| `/catalog/$brand` | — | public | `portal_cls_page (stock-catalogs.ts loadClsPage(slug)) / portal_cls_track (clsTrack(slug, view \| share \| pdf \| inquiry \| wholesale \| partner_login, key, ref))` |
| `/cert-print/$certId` | — | public | `cert_get (certificates.ts loadCert(id)) / loadCertLogo(id) / verifyLink(token)` |
| `/display/$token` | — | public | `portal_display_play (display-videos.ts loadTvPlaylist(token)) / tvEvent(token, videoId, play \| error)` |
| `/f/$token` | — | public | `portal_info_form (customer-info-link.ts loadInfoForm(token)) / portal_info_submit (submitInfoForm(token, changed))` |
| `/launch-print/$campaignId` | — | public | `certificates.ts loadLaunch(campaignId) + readyScripts` |
| `/locations/$token` | — | public | `customer-location-form.ts openLocationForm(token) / submitLocationForm(token, answer)` |
| `/m/$token` | — | public | `mkt_public (marketing.ts loadPublic(token))` |
| `/order/$token` | — | public | `portal_sol_* via smart-links.ts: orderLink.open(token) / otpRequest / otpVerify / status / submit / track + parseQuickOrder (local)` |
| `/quote-print/$quoteId` | — | public | `store.ts useDB quotes (in-memory) + statement.ts getCompanySettings()` |
| `/tv` | — | public | `portal_display_tv (display-videos.ts findTvLink(code))` |
| `/verify/$token` | — | public |  |
| `/where-to-buy/$slug` | — | public | `where-to-buy.ts loadWtbPage(slug) / wtbSession / wtbTrackContext / wtbTrack (23 call sites — one telemetry RPC per interaction) / organicShops / nearestCity / measurePoint (local)` |

**Observations**

- Anonymous analytics RPCs (`portal_cls_track`, `wtb` tracking) are writable by anyone with a link (report 01).

### 3.13 Automation (cron, Edge Functions, AI agents)

![wf_automation](diagrams/wf_automation.mmd)

**Who:** 138 pg_cron jobs, 61 Edge Functions, 21 AI agents.  
**Defined by:** pg_cron schedules call SQL or Edge Functions through `pg_net`; functions run with the service role.  
**Database check:** `actor_role()` returns `system` when there is no signed-in user; most functions are SECURITY DEFINER.  
**Client gate:** none.

Background work keeps the operational tables fresh and feeds the human queues: ERP sync builds receivables and stock snapshots, agents raise approvals, reminders go out by WhatsApp and push, catalogues and prices are refreshed.

**Implemented workflows**

1. **Runs**
   - ERP: `erp-sync-tick` (34 % of database time) → `erp` schema, receivables, aging, inventory snapshots; `erp-live-overlay`; Frappe official invoices
   - AI agents (`ai_agent_runs` 1,815) → `ai_approvals` 696 → `/approvals` and `/ai-center/approvals`; receivables agent → collections queue → `collections_decide` → WhatsApp
   - notifications: `notifications` table (85) + `send-push` function (118 calls/day, 15 subscriptions); `task-board-tick`, `hh-customer-recheck`, `customer-identity-tick`, `coverage-locate`, `sn-sync`, `stock-catalog-tick`, `stock-sheet-email`, `price-watch`, `season-radar`, `portal-health`, `tech-lock`

**Usage today:** 18,551 cron runs a day; see report 02 for timing and report 01 appendix for the full job list.

**Observations**

- Automation competes with people for the smallest database tier (report 02 §bottlenecks).

## 4. Implemented but not (yet) in use

| Capability | Where | Evidence |
|---|---|---|
| Executive assistant role | `ops_role secretary`, menu role `assistant` | no active person |
| Partner store staff programmes | `staff_rewards_*`, `partner_display_*`, `staff_count_*`, `pe_*`, `sr_*` | points ledger, display tasks, count results all 0 rows; 1 count session in progress |
| Warehouse counts and locations | `cc_*` daily cycle, `ma_*` monthly audit, `wl_*` locations module | tables empty; one locations supervisor configured |
| Warehouse returns and custody | `wh_return_*`, `wh_custody_events` | 0 rows |
| Order deliveries by driver | `logistics_tasks.task_type = order_delivery` | none created; the driver module serves maintenance pick-ups and returns |
| Field visits | `fv_*` | 19 planned visits, all missed; no photos |
| Sales targets | `sales_targets` written from the browser | 0 rows |
| Smart order links | `sol_*` | 3 active links, 0 requests |
| Agency orders and sample counts | `hs_agency_*`, `osc_*` | 0 rows |
| Supplier claims and reports | `mnt_claim_*`, `mnt_report_*` | tables empty while 342 replacements exist |
| App invoices | `invoices` table and `addInvoice` | 0 rows — official invoices come from the ERP |

## 5. Method and limits

- Screens per role come from the navigation registry; detail pages without a menu entry inherit their parent's roles and are marked "(detail page)". Pages the registry does not list at all (for example `/finance-intel`, `/pricing`, `/stock-email`) are reachable by URL and protected only by their RPCs.
- Status machines are quoted from the SQL function bodies; observed values and counts are from the production tables on 2026-11-10 (aggregates only).
- "Today" counts are live row estimates and may lag by a few rows.
- Not covered: the Locationaty product (separate system) and Aziza Calligraphy Art (excluded by the owner).
