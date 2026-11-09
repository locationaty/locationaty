# Current-State Table Register — Techana Sales OS (production project `jzrkwelrixjieytiqeex`)

Generated from the live catalog on 2026-11-09. Rows = `pg_stat_user_tables.n_live_tup` (approximate). Sizes include indexes and TOAST. "Used by" is derived from function source references, the production Worker bundle, Edge Function sources and table grants.


## Schema `public` — 460 tables

| Table | Purpose | Columns | Approx. rows | Size (KB) | Relationships (FK) | Policies | Used by |
|---|---|---:|---:|---:|---|---:|---|
| `aging_activity` | Aging review: entity (inferred from name) | 11 | 300 | 208 | out:1 in:0 | 2 | 2 DB functions; frontend direct (PostgREST); grant:authenticated |
| `aging_templates` | Aging review: entity (inferred from name) | 4 | 1 | 32 | out:0 in:0 | 2 | 1 DB functions; frontend direct (PostgREST); grant:authenticated |
| `ai_activity_log` | AI Center: event/audit log (inferred from name) | 10 | 2179 | 1584 | out:2 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_agent_runs` | AI Center: run/job record (inferred from name) | 18 | 1815 | 2520 | out:1 in:10 | 2 | 11 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_agents` | AI Center: entity (inferred from name) | 44 | 21 | 176 | out:0 in:6 | 2 | 27 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_approvals` | AI Center: entity (inferred from name) | 29 | 696 | 2216 | out:5 in:2 | 2 | 18 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_chat_messages` | AI Center: entity (inferred from name) | 13 | 0 | 232 | out:1 in:0 | 2 | 2 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_chat_runs` | AI Center: run/job record (inferred from name) | 8 | 0 | 64 | out:1 in:0 | 2 | frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_chat_threads` | AI Center: entity (inferred from name) | 7 | 0 | 80 | out:1 in:4 | 2 | 3 DB functions; edge fn: agent-chat; grant:authenticated |
| `ai_data_sources` | AI Center: entity (inferred from name) | 13 | 13 | 32 | out:0 in:0 | 2 | 2 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_datasets` | AI Center: entity (inferred from name) | 15 | 0 | 1872 | out:3 in:1 | 2 | edge fn: agent-chat; grant:authenticated |
| `ai_feedback` | AI Center: entity (inferred from name) | 7 | 10 | 80 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `ai_files` | AI Center: entity (inferred from name) | 19 | 0 | 80 | out:2 in:0 | 2 | edge fn: agent-chat; grant:authenticated |
| `ai_findings` | AI Center: entity (inferred from name) | 38 | 1170 | 2024 | out:6 in:2 | 2 | 22 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_provider_health` | AI provider circuit breaker. Written only by security-definer functions (edge functions via service role, pg_cron); management reads it with ai_provider_status(). No client policies on purpose. | 13 | 1 | 32 | out:0 in:0 | 1 | 7 DB functions |
| `ai_reports` | AI Center: entity (inferred from name) | 25 | 0 | 184 | out:3 in:1 | 2 | 1 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `ai_settings` | AI Center: settings/config (inferred from name) | 12 | 111 | 112 | out:1 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); edge fn: agent-chat,market-intel,partner-insights,secretary; grant:authenticated |
| `backorder_events` | Backorders: event/audit log (inferred from name) | 10 | 2 | 48 | out:1 in:0 | 2 | 2 DB functions; grant:authenticated |
| `backorder_incidents` | Backorders: entity (inferred from name) | 17 | 7 | 48 | out:1 in:0 | 2 | 9 DB functions; grant:authenticated |
| `backorder_releases` | Backorders: entity (inferred from name) | 9 | 0 | 32 | out:2 in:0 | 2 | 5 DB functions; grant:authenticated |
| `backorders` | backorders: entity (inferred from name) | 33 | 8 | 152 | out:5 in:2 | 2 | 33 DB functions; grant:authenticated |
| `brains_raw` | Brains (ERP export) sync: entity (inferred from name) | 4 | 0 | 1344 | out:0 in:0 | 2 | 1 DB functions; edge fn: brains-sync; grant:authenticated |
| `brains_sync_runs` | Brains (ERP export) sync: run/job record (inferred from name) | 6 | 0 | 32 | out:0 in:0 | 2 | 1 DB functions; edge fn: brains-sync; grant:authenticated |
| `cat_bestseller_runs` | Catalog builder: run/job record (inferred from name) | 29 | 1 | 296 | out:0 in:0 | 1 | 12 DB functions |
| `cat_brands` | Catalog builder: entity (inferred from name) | 16 | 40 | 88 | out:0 in:3 | 2 | 25 DB functions; edge fn: catalog-files; grant:authenticated |
| `cat_product_meta` | Catalog builder: entity (inferred from name) | 13 | 7 | 184 | out:1 in:0 | 2 | 3 DB functions; edge fn: catalog-files; grant:authenticated |
| `cat_runs` | Catalog builder: run/job record (inferred from name) | 8 | 1 | 32 | out:0 in:1 | 2 | 3 DB functions; grant:authenticated |
| `cat_settings` | Catalog builder: settings/config (inferred from name) | 8 | 0 | 24 | out:0 in:0 | 2 | 7 DB functions; grant:authenticated |
| `cat_versions` | Catalog builder: entity (inferred from name) | 23 | 1 | 752 | out:2 in:0 | 2 | 12 DB functions; edge fn: catalog-files; grant:authenticated |
| `cg_churn` | Customer growth: entity (inferred from name) | 21 | 122 | 440 | out:2 in:1 | 2 | 5 DB functions; grant:authenticated |
| `cg_churn_events` | Customer growth: event/audit log (inferred from name) | 7 | 3 | 48 | out:1 in:0 | 2 | 1 DB functions; grant:authenticated |
| `cg_lowstock_alerts` | Customer growth: entity (inferred from name) | 9 | 33 | 112 | out:3 in:0 | 2 | 2 DB functions; grant:authenticated |
| `cg_runs` | Customer growth: run/job record (inferred from name) | 4 | 38 | 64 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `cg_settings` | Customer growth: settings/config (inferred from name) | 19 | 0 | 32 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `coach_store_checks` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 11 | 0 | 32 | out:2 in:1 | 1 | 6 DB functions |
| `coach_support_events` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 7 | 0 | 48 | out:1 in:0 | 1 | 3 DB functions |
| `coach_support_requests` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 19 | 0 | 96 | out:3 in:1 | 1 | 8 DB functions |
| `collection_reminders` | Collections: entity (inferred from name) | 29 | 0 | 80 | out:2 in:0 | 2 | 7 DB functions; grant:authenticated |
| `company_settings` | Company settings: settings/config (inferred from name) | 17 | 0 | 32 | out:0 in:0 | 3 | 3 DB functions; frontend direct (PostgREST); edge fn: catalog-files; grant:authenticated |
| `competitor_events` | competitor: event/audit log (inferred from name) | 12 | 3 | 80 | out:1 in:0 | 2 | 2 DB functions; edge fn: agent-chat,market-intel; grant:authenticated |
| `cr_ai_runs` | Creative studio: run/job record (inferred from name) | 20 | 7 | 152 | out:2 in:0 | 2 | 8 DB functions; grant:authenticated |
| `cr_assets` | Creative studio: entity (inferred from name) | 21 | 0 | 40 | out:3 in:3 | 2 | 10 DB functions; edge fn: creative-ai; grant:authenticated |
| `cr_banners` | Creative studio: entity (inferred from name) | 23 | 0 | 32 | out:2 in:0 | 2 | 14 DB functions; edge fn: portal-banner-seed; grant:authenticated |
| `cr_campaigns` | Creative studio: entity (inferred from name) | 20 | 0 | 16 | out:0 in:3 | 2 | 13 DB functions; grant:authenticated |
| `cr_comments` | Creative studio: entity (inferred from name) | 10 | 0 | 24 | out:2 in:0 | 2 | 7 DB functions; grant:authenticated |
| `cr_commission_runs` | Creative studio: run/job record (inferred from name) | 15 | 1 | 48 | out:1 in:0 | 2 | 6 DB functions; grant:authenticated |
| `cr_costs` | Creative studio: entity (inferred from name) | 10 | 0 | 16 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `cr_events` | Creative studio: event/audit log (inferred from name) | 11 | 4 | 96 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `cr_info_requests` | Creative studio: entity (inferred from name) | 15 | 0 | 24 | out:3 in:0 | 2 | 11 DB functions; grant:authenticated |
| `cr_mgmt_log` | Creative studio: event/audit log (inferred from name) | 7 | 0 | 16 | out:0 in:0 | 2 | 1 DB functions; grant:authenticated |
| `cr_points_adjustments` | Creative studio: entity (inferred from name) | 9 | 0 | 16 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `cr_private_notes` | Creative studio: entity (inferred from name) | 7 | 0 | 16 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `cr_product_facts` | Creative studio: entity (inferred from name) | 12 | 0 | 24 | out:1 in:0 | 2 | 4 DB functions; grant:authenticated |
| `cr_product_flags` | Creative studio: entity (inferred from name) | 11 | 0 | 16 | out:1 in:0 | 2 | 5 DB functions; grant:authenticated |
| `cr_settings` | Creative studio: settings/config (inferred from name) | 4 | 0 | 32 | out:0 in:0 | 2 | 5 DB functions; grant:authenticated |
| `cr_social_metrics` | Creative studio: entity (inferred from name) | 19 | 0 | 24 | out:1 in:0 | 2 | 5 DB functions; grant:authenticated |
| `cr_targets` | Creative studio: entity (inferred from name) | 13 | 0 | 24 | out:1 in:0 | 2 | 4 DB functions; grant:authenticated |
| `cr_task_mgmt` | Creative studio: entity (inferred from name) | 10 | 0 | 16 | out:1 in:0 | 2 | 4 DB functions; grant:authenticated |
| `cr_tasks` | Creative studio: entity (inferred from name) | 48 | 3 | 144 | out:5 in:11 | 2 | 40 DB functions; grant:authenticated |
| `cr_trends` | Creative studio: entity (inferred from name) | 21 | 0 | 24 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `credit_note_requests` | Credit control: entity (inferred from name) | 40 | 0 | 120 | out:7 in:1 | 2 | 12 DB functions; grant:authenticated |
| `custody_events` | Logistics custody: event/audit log (inferred from name) | 17 | 0 | 80 | out:4 in:0 | 3 | 3 DB functions; frontend direct (PostgREST); grant:authenticated |
| `customer_account_health` | Customers: entity (inferred from name) | 6 | 0 | 32 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `customer_account_health_log` | Customers: event/audit log (inferred from name) | 8 | 0 | 32 | out:1 in:0 | 2 | 1 DB functions; grant:authenticated |
| `customer_assignment_history` | Customers: event/audit log (inferred from name) | 7 | 0 | 96 | out:3 in:0 | 2 | 5 DB functions; grant:authenticated |
| `customer_brief_views` | Customers: entity (inferred from name) | 6 | 1 | 48 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `customer_comm_links` | Customers: entity (inferred from name) | 6 | 0 | 48 | out:1 in:0 | 2 | 9 DB functions; grant:authenticated |
| `customer_field_sources` | Where each customer field value came from and whether it is confirmed (release 20261023120000). Written only by private.cdq_merge. | 10 | 3095 | 1392 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `customer_intel_profiles` | Customers: entity (inferred from name) | 22 | 316 | 312 | out:2 in:0 | 2 | 6 DB functions; edge fn: agent-chat; grant:authenticated |
| `customer_profiles` | Customer details beyond public.customers (contacts, receiving hours, trade name, branches). Same visibility as customers. | 32 | 307 | 192 | out:1 in:0 | 4 | 15 DB functions; frontend direct (PostgREST); grant:authenticated |
| `customer_push_log` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 1 | 32 | out:0 in:0 | 1 | 3 DB functions |
| `customer_receipts` | Customers: entity (inferred from name) | 8 | 0 | 896 | out:1 in:0 | 2 | 17 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `customer_sales_metrics` | Customers: entity (inferred from name) | 27 | 316 | 328 | out:2 in:0 | 2 | 21 DB functions; grant:authenticated |
| `customer_sales_summary` | AUTHORITATIVE yearly net sales per customer. Sums reconcile with sales_monthly_summary per salesperson. | 20 | 619 | 432 | out:1 in:0 | 3 | 8 DB functions; grant:authenticated |
| `customer_site_checks` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 13 | 0 | 48 | out:1 in:0 | 1 | 2 DB functions |
| `customer_sku_metrics` | Customers: entity (inferred from name) | 36 | 8005 | 9648 | out:3 in:0 | 2 | 36 DB functions; grant:authenticated |
| `customer_touchpoints` | Customers: entity (inferred from name) | 13 | 0 | 64 | out:3 in:0 | 2 | 13 DB functions; edge fn: secretary; grant:authenticated |
| `customers` | Customers: entity (inferred from name) | 38 | 625 | 1160 | out:3 in:151 | 9 | 585 DB functions; frontend direct (PostgREST); edge fn: agent-chat,opp-message,secretary; grant:authenticated |
| `delivery_city_aliases` | City spellings (Arabic/English, normalised by private.dlv_norm) → city. zone_code set = local delivery zone (RIYADH/JEDDAH); null = courier city. Management edits via dlv_city_save. Unknown spelling → | 10 | 0 | 80 | out:1 in:0 | 1 | 6 DB functions |
| `delivery_zones` | Delivery routing: entity (inferred from name) | 15 | 0 | 32 | out:1 in:2 | 2 | 11 DB functions; grant:authenticated |
| `display_links` | Display videos / samples: entity (inferred from name) | 15 | 44 | 128 | out:2 in:0 | 1 | 19 DB functions |
| `display_playlists` | Display videos / samples: entity (inferred from name) | 28 | 23 | 1696 | out:2 in:1 | 1 | 26 DB functions |
| `display_sample_movements` | Display videos / samples: entity (inferred from name) | 15 | 21 | 80 | out:4 in:0 | 2 | 4 DB functions; grant:authenticated |
| `display_sample_request_items` | Display videos / samples: line items (inferred from name) | 9 | 7 | 80 | out:2 in:0 | 2 | 6 DB functions; grant:authenticated |
| `display_sample_requests` | Display videos / samples: entity (inferred from name) | 30 | 2 | 128 | out:5 in:3 | 2 | 14 DB functions; grant:authenticated |
| `display_sample_units` | Display videos / samples: entity (inferred from name) | 27 | 7 | 136 | out:4 in:2 | 2 | 26 DB functions; grant:authenticated |
| `display_video_events` | Display videos / samples: event/audit log (inferred from name) | 8 | 2734 | 848 | out:1 in:0 | 1 | 1 DB functions |
| `display_videos` | In-store display videos («فيديوهات شاشات العرض»): landscape only, measured from the real media; RPC only (dv_*, portal_dv_*, portal_display_*). | 58 | 596 | 992 | out:1 in:4 | 1 | 42 DB functions |
| `doc_dispatch` | Document dispatch: entity (inferred from name) | 19 | 0 | 48 | out:1 in:1 | 2 | 6 DB functions; grant:authenticated |
| `doc_dispatch_events` | Document dispatch: event/audit log (inferred from name) | 9 | 0 | 32 | out:1 in:0 | 2 | 4 DB functions; grant:authenticated |
| `dsn_asset_prep` | AI designer: entity (inferred from name) | 13 | 51 | 120 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `dsn_designs` | AI designer: entity (inferred from name) | 47 | 685 | 2624 | out:3 in:2 | 2 | 19 DB functions; edge fn: ai-designer; grant:authenticated |
| `dsn_events` | AI designer: event/audit log (inferred from name) | 5 | 1 | 48 | out:1 in:0 | 2 | 1 DB functions; grant:authenticated |
| `dsn_formats` | AI designer: entity (inferred from name) | 7 | 2 | 32 | out:0 in:2 | 2 | 3 DB functions; grant:authenticated |
| `dsn_product_flags` | AI designer: entity (inferred from name) | 10 | 0 | 16 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `dsn_runs` | AI designer: run/job record (inferred from name) | 13 | 29 | 88 | out:2 in:1 | 2 | 4 DB functions; grant:authenticated |
| `dsn_settings` | AI designer: settings/config (inferred from name) | 4 | 4 | 32 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `dv_brand_channels` | Verified video channels → brand. official / regional_official = strong evidence for THAT brand only; retailer = several brands, content evidence needed; blocked = never used. RPC only (dv_brand_channe | 12 | 49 | 88 | out:0 in:0 | 1 | 3 DB functions |
| `dv_candidates` | Display videos (in-store TV): entity (inferred from name) | 69 | 10359 | 112072 | out:4 in:1 | 1 | 25 DB functions |
| `dv_discovery_requests` | Display videos (in-store TV): entity (inferred from name) | 14 | 1 | 32 | out:1 in:0 | 1 | 4 DB functions |
| `dv_discovery_runs` | Display videos (in-store TV): run/job record (inferred from name) | 13 | 2 | 32 | out:0 in:3 | 1 | 2 DB functions |
| `dv_translations` | «قابل للترجمة»: TV films with foreign on-screen text; Arabic re-made only after a person's OK (RPC only: dv_translation*). | 19 | 5 | 64 | out:2 in:0 | 1 | 16 DB functions |
| `executive_briefs` | executive: entity (inferred from name) | 12 | 13 | 264 | out:1 in:0 | 2 | 5 DB functions; grant:authenticated |
| `expense_anomalies` | Expenses: entity (inferred from name) | 25 | 2 | 64 | out:0 in:0 | 1 | 5 DB functions |
| `expense_approval_rules` | Expenses: settings/config (inferred from name) | 11 | 0 | 16 | out:1 in:0 | 1 | 4 DB functions |
| `expense_budgets` | Expenses: entity (inferred from name) | 12 | 0 | 24 | out:0 in:0 | 1 | 4 DB functions |
| `expense_categories` | Expenses: entity (inferred from name) | 11 | 59 | 104 | out:1 in:5 | 2 | 15 DB functions; frontend direct (PostgREST); edge fn: expense-ocr; grant:authenticated |
| `expense_context` | Expenses: entity (inferred from name) | 8 | 0 | 16 | out:0 in:0 | 1 | 3 DB functions |
| `expense_cost_centers` | Expenses: entity (inferred from name) | 11 | 9 | 48 | out:0 in:3 | 2 | 11 DB functions; frontend direct (PostgREST); grant:authenticated; grant:anon |
| `expense_events` | Expenses: event/audit log (inferred from name) | 8 | 23 | 88 | out:1 in:0 | 2 | 4 DB functions; grant:authenticated |
| `expense_intel_settings` | Expenses: settings/config (inferred from name) | 11 | 1 | 32 | out:0 in:0 | 1 | 4 DB functions |
| `expense_merchant_rules` | Expenses: settings/config (inferred from name) | 8 | 18 | 48 | out:1 in:0 | 1 | 4 DB functions |
| `expense_month_close` | Expenses: entity (inferred from name) | 7 | 0 | 16 | out:0 in:0 | 1 | 4 DB functions |
| `expense_receipts` | Expenses: entity (inferred from name) | 8 | 3 | 80 | out:1 in:0 | 2 | 8 DB functions; grant:authenticated |
| `expense_recurring` | Expenses: entity (inferred from name) | 19 | 0 | 16 | out:2 in:1 | 1 | 8 DB functions |
| `expense_staff_defaults` | Expenses: entity (inferred from name) | 8 | 0 | 32 | out:3 in:0 | 1 | 3 DB functions |
| `expenses` | Expenses: entity (inferred from name) | 62 | 3 | 208 | out:9 in:2 | 2 | 26 DB functions; frontend direct (PostgREST); edge fn: expense-ocr; grant:authenticated |
| `field_report_events` | Field reports: event/audit log (inferred from name) | 7 | 0 | 48 | out:1 in:0 | 2 | 6 DB functions; grant:authenticated |
| `field_report_media` | Field reports: entity (inferred from name) | 9 | 0 | 32 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `field_reports` | Field reports «بلاغ من الميدان»: shortages in returns / maintenance items and other store problems. Writes only via fr_* RPCs. | 22 | 0 | 128 | out:5 in:2 | 2 | 8 DB functions; grant:authenticated |
| `followups` | Follow-ups: entity (inferred from name) | 9 | 0 | 80 | out:3 in:0 | 5 | 13 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated |
| `fv_customer_sites` | Field visits: entity (inferred from name) | 6 | 0 | 16 | out:1 in:0 | 2 | 2 DB functions; grant:authenticated |
| `fv_events` | Field visits: event/audit log (inferred from name) | 9 | 0 | 48 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `fv_photos` | Field visits: entity (inferred from name) | 17 | 0 | 48 | out:3 in:1 | 2 | 6 DB functions; edge fn: fv-photo; grant:authenticated |
| `fv_plans` | Field visits: entity (inferred from name) | 10 | 0 | 48 | out:1 in:2 | 2 | 7 DB functions; grant:authenticated |
| `fv_settings` | Field visits: settings/config (inferred from name) | 24 | 0 | 32 | out:0 in:0 | 2 | 9 DB functions; edge fn: fv-photo; grant:authenticated |
| `fv_visits` | Field visits: entity (inferred from name) | 46 | 0 | 136 | out:6 in:4 | 2 | 30 DB functions; edge fn: secretary; grant:authenticated |
| `hh_api_usage` | Headhunter (lead discovery): entity (inferred from name) | 3 | 80 | 64 | out:0 in:0 | 2 | 2 DB functions; grant:authenticated |
| `hh_categories` | Headhunter (lead discovery): entity (inferred from name) | 16 | 0 | 72 | out:0 in:2 | 2 | 8 DB functions; frontend direct (PostgREST); edge fn: headhunter; grant:authenticated |
| `hh_cities` | Headhunter (lead discovery): entity (inferred from name) | 9 | 24 | 32 | out:0 in:3 | 2 | 10 DB functions; frontend direct (PostgREST); edge fn: headhunter; grant:authenticated |
| `hh_events` | Headhunter (lead discovery): event/audit log (inferred from name) | 10 | 5368 | 1528 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `hh_evidence` | Headhunter (lead discovery): entity (inferred from name) | 8 | 7313 | 2576 | out:1 in:0 | 2 | 9 DB functions; edge fn: headhunter; grant:authenticated |
| `hh_leads` | Headhunter (lead discovery): entity (inferred from name) | 113 | 3543 | 14888 | out:13 in:7 | 2 | 29 DB functions; edge fn: headhunter; grant:authenticated |
| `hh_searches` | Headhunter (lead discovery): entity (inferred from name) | 20 | 36 | 176 | out:3 in:0 | 2 | 2 DB functions; edge fn: headhunter; grant:authenticated |
| `hs_agency_order_events` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 0 | 48 | out:1 in:0 | 1 | 4 DB functions |
| `hs_agency_orders` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 18 | 0 | 48 | out:0 in:2 | 1 | 11 DB functions |
| `hs_audit` | Hussam (agency flows): event/audit log (inferred from name) | 9 | 0 | 48 | out:0 in:0 | 2 | 1 DB functions; grant:authenticated |
| `hs_opp_scope` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 2 | 0 | 24 | out:1 in:0 | 1 | 1 DB functions |
| `hs_order_captures` | Hussam (agency flows): entity (inferred from name) | 11 | 2 | 64 | out:1 in:0 | 2 | 6 DB functions; edge fn: hs-order-read; grant:authenticated |
| `hs_sample_count_lines` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 64 | out:2 in:0 | 1 | 6 DB functions |
| `hs_sample_counts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 12 | 0 | 80 | out:0 in:1 | 1 | 10 DB functions |
| `hs_task_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 17 | 0 | 64 | out:1 in:1 | 1 | 8 DB functions |
| `hs_task_templates` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 18 | 1 | 32 | out:0 in:1 | 1 | 10 DB functions |
| `import_runs` | Imports: run/job record (inferred from name) | 11 | 0 | 88 | out:1 in:0 | 2 | grant:authenticated |
| `inventory_by_warehouse` | Inventory: entity (inferred from name) | 7 | 40794 | 6832 | out:1 in:0 | 2 | 43 DB functions; edge fn: secretary; grant:authenticated |
| `inventory_snapshots` | Inventory: snapshot/staging/backup copy (inferred from name) | 6 | 36944 | 7672 | out:1 in:0 | 5 | 28 DB functions; frontend direct (PostgREST); grant:authenticated |
| `invoice_edit_requests` | Invoices: entity (inferred from name) | 58 | 0 | 160 | out:4 in:0 | 5 | 16 DB functions; grant:authenticated |
| `invoices` | Invoices: entity (inferred from name) | 12 | 0 | 80 | out:4 in:1 | 3 | 4 DB functions; frontend direct (PostgREST); grant:authenticated |
| `item_transactions` | Item transactions (sales lines): entity (inferred from name) | 18 | 0 | 18416 | out:2 in:0 | 2 | 122 DB functions; edge fn: agent-chat; grant:authenticated |
| `logistics_events` | Logistics: event/audit log (inferred from name) | 13 | 5 | 48 | out:1 in:0 | 2 | 16 DB functions; frontend direct (PostgREST); grant:authenticated |
| `logistics_proofs` | Logistics: entity (inferred from name) | 11 | 3 | 64 | out:1 in:1 | 2 | 6 DB functions; frontend direct (PostgREST); grant:authenticated |
| `logistics_settings` | Logistics: settings/config (inferred from name) | 12 | 0 | 32 | out:0 in:0 | 3 | 4 DB functions; grant:authenticated |
| `logistics_tasks` | Logistics: entity (inferred from name) | 66 | 11 | 144 | out:7 in:13 | 2 | 72 DB functions; frontend direct (PostgREST); grant:authenticated |
| `market_price_observations` | market: entity (inferred from name) | 30 | 50 | 656 | out:2 in:0 | 2 | 13 DB functions; edge fn: agent-chat,market-intel; grant:authenticated |
| `marketing_recommendations` | marketing: entity (inferred from name) | 16 | 376 | 656 | out:1 in:0 | 2 | 4 DB functions; edge fn: agent-chat; grant:authenticated |
| `md_column_maps` | Master-data upload: entity (inferred from name) | 5 | 0 | 32 | out:0 in:0 | 2 | 2 DB functions; grant:authenticated |
| `md_sales_lines` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 11 | 0 | 3464 | out:3 in:0 | 1 | 5 DB functions |
| `md_staging_rows` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 3 | 0 | 13256 | out:1 in:0 | 1 | 3 DB functions |
| `md_upload_runs` | Master-data upload: run/job record (inferred from name) | 12 | 0 | 136 | out:0 in:2 | 2 | 5 DB functions; grant:authenticated |
| `mis_asset_rules` | Marketing identity: settings/config (inferred from name) | 6 | 0 | 16 | out:0 in:0 | 1 | 3 DB functions |
| `mis_exports` | Marketing identity: entity (inferred from name) | 23 | 0 | 32 | out:5 in:0 | 1 | 5 DB functions |
| `mis_identities` | Marketing identity: entity (inferred from name) | 20 | 20 | 104 | out:3 in:2 | 1 | 11 DB functions |
| `mis_scene_cache` | Marketing identity: entity (inferred from name) | 5 | 0 | 16 | out:1 in:0 | 1 | 2 DB functions |
| `mkt_assets` | Marketing catalog: entity (inferred from name) | 30 | 152 | 4776 | out:1 in:2 | 2 | 43 DB functions; frontend direct (PostgREST); edge fn: mkt,video-agent; grant:authenticated |
| `mkt_brand_docs` | Marketing catalog: entity (inferred from name) | 18 | 0 | 48 | out:0 in:0 | 5 | 3 DB functions; frontend direct (PostgREST); edge fn: catalog-files; grant:authenticated |
| `mkt_items` | Marketing catalog: line items (inferred from name) | 26 | 2329 | 2552 | out:1 in:7 | 2 | 77 DB functions; frontend direct (PostgREST); edge fn: mkt,opp-message,video-agent; grant:authenticated |
| `mkt_log` | Marketing catalog: event/audit log (inferred from name) | 7 | 0 | 120 | out:1 in:0 | 2 | 6 DB functions; grant:authenticated |
| `mkt_packs` | Marketing catalog: entity (inferred from name) | 10 | 4 | 48 | out:0 in:0 | 2 | 3 DB functions; grant:authenticated |
| `mkt_reviews` | Marketing catalog: entity (inferred from name) | 14 | 1477 | 800 | out:2 in:0 | 2 | 7 DB functions; frontend direct (PostgREST); edge fn: mkt; grant:authenticated |
| `mkt_settings` | Marketing catalog: settings/config (inferred from name) | 3 | 0 | 32 | out:0 in:0 | 2 | edge fn: mkt; grant:authenticated |
| `mkt_texts` | Marketing catalog: entity (inferred from name) | 15 | 1726 | 8256 | out:1 in:0 | 2 | 33 DB functions; frontend direct (PostgREST); edge fn: mkt,opp-message; grant:authenticated |
| `mnt_adjustments` | Maintenance / RMA: entity (inferred from name) | 20 | 0 | 48 | out:3 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_alert_comments` | Maintenance / RMA: entity (inferred from name) | 7 | 0 | 64 | out:1 in:0 | 2 | 3 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_attachments` | Maintenance / RMA: entity (inferred from name) | 17 | 0 | 48 | out:6 in:0 | 2 | 8 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_case_reports` | Maintenance / RMA: entity (inferred from name) | 13 | 0 | 16 | out:1 in:0 | 2 | 5 DB functions; grant:authenticated |
| `mnt_cases` | Maintenance / RMA: entity (inferred from name) | 55 | 11160 | 45456 | out:8 in:15 | 2 | 120 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_corrections` | Maintenance / RMA: entity (inferred from name) | 14 | 6 | 32 | out:0 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_count_expected` | Maintenance / RMA: entity (inferred from name) | 6 | 0 | 32 | out:2 in:0 | 2 | 2 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_count_lines` | Maintenance / RMA: line items (inferred from name) | 11 | 0 | 64 | out:3 in:0 | 2 | 6 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_counters` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 3 | 6 | 64 | out:0 in:0 | 1 | 1 DB functions |
| `mnt_counts` | Maintenance / RMA: entity (inferred from name) | 16 | 0 | 48 | out:0 in:4 | 2 | 7 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_erp_workshop_balance` | Maintenance / RMA: entity (inferred from name) | 6 | 0 | 72 | out:1 in:0 | 2 | 1 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_events` | Maintenance / RMA: event/audit log (inferred from name) | 16 | 10168 | 5800 | out:0 in:0 | 2 | 15 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_fault_codes` | Maintenance / RMA: entity (inferred from name) | 6 | 0 | 32 | out:0 in:2 | 2 | 12 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_legacy_parts` | Maintenance / RMA: entity (inferred from name) | 7 | 0 | 32 | out:1 in:0 | 2 | 1 DB functions; grant:authenticated |
| `mnt_locations` | Maintenance / RMA: entity (inferred from name) | 7 | 0 | 48 | out:1 in:4 | 2 | 3 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_movements` | Maintenance / RMA: entity (inferred from name) | 22 | 1850 | 1056 | out:8 in:1 | 2 | 8 DB functions; grant:authenticated |
| `mnt_part_issues` | Maintenance / RMA: entity (inferred from name) | 12 | 0 | 32 | out:3 in:0 | 2 | 8 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_product_config` | Maintenance / RMA: settings/config (inferred from name) | 10 | 9 | 32 | out:1 in:0 | 2 | 5 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_receipts` | Maintenance / RMA: entity (inferred from name) | 13 | 283 | 160 | out:3 in:3 | 2 | 4 DB functions; grant:authenticated |
| `mnt_replacements` | Maintenance / RMA: entity (inferred from name) | 19 | 342 | 312 | out:4 in:0 | 2 | 16 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_requests` | Maintenance / RMA: entity (inferred from name) | 26 | 294 | 320 | out:2 in:8 | 2 | 43 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_risk_alerts` | Maintenance / RMA: entity (inferred from name) | 21 | 686 | 800 | out:3 in:1 | 2 | 8 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_risk_rules` | Maintenance / RMA: settings/config (inferred from name) | 11 | 0 | 80 | out:0 in:1 | 2 | 10 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_shipment_events` | Maintenance / RMA: event/audit log (inferred from name) | 8 | 1 | 32 | out:1 in:0 | 2 | 2 DB functions; grant:authenticated |
| `mnt_shipments` | Maintenance / RMA: entity (inferred from name) | 17 | 156 | 120 | out:2 in:3 | 2 | 19 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_test_checks` | Maintenance / RMA: entity (inferred from name) | 6 | 0 | 32 | out:0 in:0 | 2 | 3 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_units` | Maintenance / RMA: entity (inferred from name) | 29 | 1097 | 632 | out:6 in:9 | 2 | 38 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_variances` | Maintenance / RMA: entity (inferred from name) | 22 | 1 | 32 | out:5 in:1 | 2 | 7 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mnt_work_actions` | Maintenance / RMA: entity (inferred from name) | 5 | 0 | 32 | out:0 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); grant:authenticated |
| `mpm_incident_events` | Market price monitor: event/audit log (inferred from name) | 12 | 0 | 24 | out:2 in:0 | 2 | 4 DB functions; grant:authenticated |
| `mpm_incidents` | Market price monitor: entity (inferred from name) | 38 | 0 | 40 | out:6 in:1 | 2 | 14 DB functions; grant:authenticated |
| `mpm_price_rules` | Market price monitor: settings/config (inferred from name) | 16 | 0 | 24 | out:4 in:3 | 2 | 10 DB functions; grant:authenticated |
| `mpm_rule_log` | Market price monitor: event/audit log (inferred from name) | 9 | 0 | 16 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `mpm_settings` | Market price monitor: settings/config (inferred from name) | 12 | 0 | 32 | out:0 in:0 | 2 | 6 DB functions; frontend direct (PostgREST); grant:authenticated |
| `nc_audit` | Notification center: event/audit log (inferred from name) | 9 | 0 | 32 | out:0 in:0 | 2 | 3 DB functions; grant:authenticated |
| `nc_categories` | Notification center: entity (inferred from name) | 34 | 59 | 192 | out:2 in:2 | 2 | 14 DB functions; grant:authenticated |
| `nc_conditions` | Notification center: entity (inferred from name) | 14 | 59 | 144 | out:0 in:0 | 2 | 3 DB functions; grant:authenticated |
| `nc_deliveries` | Notification center: entity (inferred from name) | 15 | 5006 | 1792 | out:1 in:0 | 2 | 8 DB functions; grant:authenticated |
| `nc_departments` | Notification center: entity (inferred from name) | 7 | 0 | 32 | out:0 in:1 | 2 | 6 DB functions; grant:authenticated |
| `nc_groups` | Notification center: entity (inferred from name) | 4 | 2 | 32 | out:0 in:1 | 2 | 2 DB functions; grant:authenticated |
| `nc_inbox` | Notification center: entity (inferred from name) | 25 | 4614 | 6272 | out:2 in:1 | 2 | 15 DB functions; grant:authenticated |
| `nc_metrics` | Notification center: entity (inferred from name) | 3 | 19 | 32 | out:0 in:0 | 2 | 3 DB functions; grant:authenticated |
| `nc_overrides` | Notification center: entity (inferred from name) | 14 | 0 | 80 | out:3 in:0 | 2 | 4 DB functions; grant:authenticated |
| `nc_runs` | Notification center: run/job record (inferred from name) | 10 | 803 | 408 | out:0 in:0 | 2 | 7 DB functions; grant:authenticated |
| `nc_settings` | Master Notifications: global switch, pause, quiet hours, daily push limit. One row. | 14 | 0 | 32 | out:0 in:0 | 2 | 11 DB functions; grant:authenticated |
| `nc_user_prefs` | Notification center: settings/config (inferred from name) | 9 | 0 | 24 | out:3 in:0 | 2 | 3 DB functions; grant:authenticated |
| `notifications` | Notifications (legacy): entity (inferred from name) | 10 | 85 | 96 | out:1 in:0 | 4 | 5 DB functions; grant:authenticated |
| `of_items` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 24 | 200 | 152 | out:2 in:1 | 1 | 9 DB functions |
| `of_sheets` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 18 | 3 | 48 | out:1 in:1 | 1 | 12 DB functions |
| `opp_message_drafts` | Opportunities: entity (inferred from name) | 17 | 1 | 64 | out:2 in:0 | 2 | 3 DB functions; edge fn: opp-message; grant:authenticated |
| `opp_style_examples` | Opportunities: entity (inferred from name) | 8 | 0 | 64 | out:1 in:0 | 2 | 3 DB functions; frontend direct (PostgREST); edge fn: opp-message; grant:authenticated |
| `opp_style_profiles` | Opportunities: entity (inferred from name) | 9 | 0 | 32 | out:1 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); edge fn: opp-message; grant:authenticated |
| `opp_wa_packs` | Opportunities: entity (inferred from name) | 38 | 6 | 168 | out:2 in:0 | 1 | 11 DB functions |
| `opportunity_activities` | opportunity: entity (inferred from name) | 11 | 51 | 112 | out:2 in:0 | 2 | 15 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated |
| `ops_staff` | Maintenance / logistics / warehouse employees (not sales reps). Mahmoud Anbar here is the MAINTENANCE manager — different person from Mahmoud (company management, salespeople table). | 13 | 10 | 104 | out:2 in:35 | 2 | 155 DB functions; frontend direct (PostgREST); edge fn: agent-chat,ai-order,order-read,secretary; grant:authenticated |
| `order_approval_audit` | Orders: event/audit log (inferred from name) | 17 | 5 | 48 | out:0 in:0 | 2 | 1 DB functions; frontend direct (PostgREST); grant:authenticated |
| `order_fulfillment` | Routing decision per order (one row). Written only by private.dlv_apply and the dlv_* RPCs; read via dlv_order / dlv_board / dlv_jeddah_queue / wh_order_card. · Server-side only: RLS on with no policy | 28 | 13 | 88 | out:1 in:0 | 1 | 21 DB functions |
| `order_fulfillment_events` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 16 | 88 | out:1 in:0 | 1 | 8 DB functions |
| `order_invoice_links` | Deny-by-default (RLS on, no policy): Brains/ERP invoices matched to app orders. Read via order_stuck_list(); written by private.order_autoclose_run() / order_stuck_action(). | 13 | 11 | 96 | out:2 in:0 | 1 | 5 DB functions |
| `order_items` | Orders: line items (inferred from name) | 14 | 19 | 96 | out:3 in:2 | 6 | 55 DB functions; frontend direct (PostgREST); grant:authenticated |
| `order_ops_events` | Deny-by-default (RLS on, no policy): append-only log of stuck-order actions, gifts, auto-closes and warehouse alerts. Read via order_stuck_list(). | 9 | 11 | 48 | out:2 in:0 | 1 | 7 DB functions |
| `orders` | Orders: entity (inferred from name) | 49 | 13 | 160 | out:5 in:29 | 6 | 174 DB functions; frontend direct (PostgREST); edge fn: agent-chat,secretary; grant:authenticated |
| `owner_decisions` | «قراراتي»: questions waiting on Abdullah / Mahmoud. Add with private.od_add, answered on /my-decisions, followed up with private.od_followups + od_mark_handled. | 26 | 20 | 104 | out:0 in:0 | 1 | 9 DB functions |
| `pa_content_gaps` | Product assistant: entity (inferred from name) | 10 | 1527 | 632 | out:1 in:0 | 1 | 2 DB functions |
| `pa_events` | Product assistant: event/audit log (inferred from name) | 10 | 0 | 80 | out:3 in:0 | 1 | 5 DB functions |
| `pa_questions` | Product assistant: entity (inferred from name) | 13 | 0 | 48 | out:3 in:0 | 1 | 6 DB functions |
| `pa_reports` | Product assistant: entity (inferred from name) | 15 | 0 | 32 | out:3 in:0 | 1 | 4 DB functions; edge fn: product-assistant |
| `partner_accounts` | Smart Partner OS: one row per customer that has the partner portal. Pixel is the pilot. | 12 | 1 | 64 | out:1 in:50 | 3 | 112 DB functions; frontend direct (PostgREST); grant:authenticated |
| `partner_ai_summaries` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 0 | 32 | out:1 in:0 | 1 | 1 DB functions; edge fn: partner-insights |
| `partner_branches` | Partner OS (customer portal): entity (inferred from name) | 12 | 1 | 64 | out:1 in:29 | 3 | 57 DB functions; grant:authenticated |
| `partner_buyback_lines` | Partner OS (customer portal): line items (inferred from name) | 14 | 0 | 48 | out:4 in:1 | 2 | 9 DB functions; grant:authenticated |
| `partner_buyback_requests` | Partner OS (customer portal): entity (inferred from name) | 15 | 0 | 80 | out:4 in:1 | 2 | 13 DB functions; grant:authenticated |
| `partner_cart_lines` | Partner OS (customer portal): line items (inferred from name) | 5 | 42 | 64 | out:3 in:0 | 2 | 25 DB functions; grant:authenticated |
| `partner_carton_import_rows` | Partner OS (customer portal): snapshot/staging/backup copy (inferred from name) | 13 | 0 | 16 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `partner_carton_imports` | Partner OS (customer portal): entity (inferred from name) | 11 | 0 | 16 | out:0 in:1 | 2 | 5 DB functions; grant:authenticated |
| `partner_carts` | Partner OS (customer portal): entity (inferred from name) | 11 | 14 | 80 | out:4 in:3 | 2 | 24 DB functions; grant:authenticated |
| `partner_commercial_settings` | Partner OS (customer portal): settings/config (inferred from name) | 9 | 0 | 24 | out:0 in:0 | 3 | 6 DB functions; grant:authenticated |
| `partner_count_cases` | Partner OS (customer portal): entity (inferred from name) | 17 | 0 | 32 | out:7 in:1 | 2 | 11 DB functions; grant:authenticated |
| `partner_count_events` | Partner OS (customer portal): event/audit log (inferred from name) | 17 | 0 | 64 | out:5 in:0 | 2 | 7 DB functions; grant:authenticated |
| `partner_count_exclusions` | Partner OS (customer portal): entity (inferred from name) | 6 | 0 | 16 | out:4 in:0 | 2 | 3 DB functions; grant:authenticated |
| `partner_count_expected` | Partner OS (customer portal): entity (inferred from name) | 8 | 0 | 64 | out:3 in:0 | 2 | 6 DB functions; grant:authenticated |
| `partner_count_results` | Partner OS (customer portal): entity (inferred from name) | 12 | 0 | 16 | out:3 in:0 | 2 | 13 DB functions; grant:authenticated |
| `partner_count_schedules` | Partner OS (customer portal): entity (inferred from name) | 25 | 0 | 24 | out:3 in:1 | 2 | 7 DB functions; grant:authenticated |
| `partner_count_sessions` | Partner OS (customer portal): entity (inferred from name) | 28 | 0 | 96 | out:9 in:7 | 2 | 37 DB functions; grant:authenticated |
| `partner_count_videos` | Partner OS (customer portal): entity (inferred from name) | 27 | 0 | 40 | out:5 in:0 | 2 | 19 DB functions; grant:authenticated |
| `partner_count_zones` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 32 | out:2 in:1 | 2 | 7 DB functions; grant:authenticated |
| `partner_customer_discounts` | Partner OS (customer portal): entity (inferred from name) | 13 | 0 | 24 | out:1 in:0 | 2 | 4 DB functions; grant:authenticated |
| `partner_display_awards` | Partner OS (customer portal): entity (inferred from name) | 14 | 0 | 80 | out:4 in:0 | 2 | 6 DB functions; grant:authenticated |
| `partner_display_expected` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 24 | out:2 in:0 | 2 | 4 DB functions; grant:authenticated |
| `partner_display_missions` | Partner OS (customer portal): entity (inferred from name) | 20 | 0 | 48 | out:2 in:1 | 2 | 12 DB functions; grant:authenticated |
| `partner_display_photos` | Partner OS (customer portal): entity (inferred from name) | 29 | 0 | 80 | out:4 in:2 | 2 | 13 DB functions; grant:authenticated |
| `partner_display_tasks` | Partner OS (customer portal): entity (inferred from name) | 22 | 0 | 96 | out:7 in:2 | 2 | 22 DB functions; grant:authenticated |
| `partner_display_zones` | Partner OS (customer portal): entity (inferred from name) | 12 | 0 | 80 | out:3 in:3 | 2 | 15 DB functions; grant:authenticated |
| `partner_events` | Partner OS (customer portal): event/audit log (inferred from name) | 11 | 1691 | 976 | out:3 in:0 | 2 | 56 DB functions; edge fn: portal-media; grant:authenticated |
| `partner_logins` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 1 | 48 | out:1 in:0 | 1 | 11 DB functions |
| `partner_logos` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 20 | 48 | out:1 in:2 | 1 | 13 DB functions; edge fn: portal-media |
| `partner_notification_prefs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 0 | 32 | out:0 in:0 | 1 | 3 DB functions |
| `partner_notifications` | Partner OS (customer portal): entity (inferred from name) | 18 | 280 | 272 | out:1 in:0 | 2 | 13 DB functions; grant:authenticated |
| `partner_offer_claims` | Partner OS (customer portal): entity (inferred from name) | 18 | 0 | 40 | out:4 in:0 | 2 | 13 DB functions; grant:authenticated |
| `partner_offer_lines` | Partner OS (customer portal): line items (inferred from name) | 4 | 0 | 40 | out:2 in:0 | 2 | 21 DB functions; grant:authenticated |
| `partner_offer_targets` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 24 | out:2 in:0 | 2 | 17 DB functions; grant:authenticated |
| `partner_offers` | Partner OS (customer portal): entity (inferred from name) | 26 | 0 | 48 | out:1 in:5 | 2 | 38 DB functions; grant:authenticated |
| `partner_orders` | Partner OS (customer portal): entity (inferred from name) | 14 | 2 | 64 | out:6 in:0 | 2 | 23 DB functions; grant:authenticated |
| `partner_payment_claims` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 12 | 0 | 80 | out:2 in:0 | 1 | 13 DB functions |
| `partner_perk_redemptions` | Partner OS (customer portal): entity (inferred from name) | 13 | 0 | 64 | out:5 in:0 | 2 | 7 DB functions; grant:authenticated |
| `partner_perks` | Partner OS (customer portal): entity (inferred from name) | 18 | 0 | 32 | out:2 in:1 | 3 | 9 DB functions; grant:authenticated |
| `partner_points_ledger` | Partner OS (customer portal): entity (inferred from name) | 25 | 0 | 88 | out:3 in:3 | 2 | 19 DB functions; grant:authenticated |
| `partner_points_programs` | Partner OS (customer portal): entity (inferred from name) | 18 | 0 | 32 | out:1 in:0 | 2 | 15 DB functions; grant:authenticated |
| `partner_portal_tokens` | Partner OS (customer portal): entity (inferred from name) | 16 | 95 | 136 | out:2 in:25 | 2 | 260 DB functions; grant:authenticated |
| `partner_prices` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 24 | out:2 in:0 | 3 | 9 DB functions; grant:authenticated |
| `partner_product_aliases` | Partner OS (customer portal): entity (inferred from name) | 7 | 0 | 16 | out:3 in:0 | 2 | 6 DB functions; grant:authenticated |
| `partner_product_settings` | Partner OS (customer portal): settings/config (inferred from name) | 12 | 13 | 320 | out:1 in:0 | 3 | 38 DB functions; grant:authenticated |
| `partner_replenishment_lines` | Partner OS (customer portal): line items (inferred from name) | 13 | 0 | 16 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `partner_replenishment_runs` | Partner OS (customer portal): run/job record (inferred from name) | 8 | 0 | 48 | out:3 in:1 | 2 | 4 DB functions; grant:authenticated |
| `partner_replenishment_settings` | Partner OS (customer portal): settings/config (inferred from name) | 12 | 0 | 32 | out:2 in:0 | 2 | 7 DB functions; grant:authenticated |
| `partner_return_lines` | Partner OS (customer portal): line items (inferred from name) | 12 | 0 | 48 | out:2 in:0 | 2 | 7 DB functions; grant:authenticated |
| `partner_return_requests` | Partner OS (customer portal): entity (inferred from name) | 16 | 0 | 80 | out:4 in:1 | 2 | 14 DB functions; grant:authenticated |
| `partner_reward_campaigns` | Partner OS (customer portal): entity (inferred from name) | 23 | 0 | 24 | out:1 in:2 | 2 | 9 DB functions; grant:authenticated |
| `partner_reward_catalog` | Partner OS (customer portal): entity (inferred from name) | 12 | 0 | 16 | out:1 in:0 | 2 | 8 DB functions; grant:authenticated |
| `partner_reward_exceptions` | Partner OS (customer portal): entity (inferred from name) | 17 | 0 | 24 | out:1 in:0 | 2 | 6 DB functions; grant:authenticated |
| `partner_reward_goals` | Partner OS (customer portal): entity (inferred from name) | 3 | 0 | 8 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `partner_reward_lost_sales` | Partner OS (customer portal): entity (inferred from name) | 11 | 0 | 40 | out:4 in:0 | 2 | 4 DB functions; grant:authenticated |
| `partner_reward_program` | Partner OS (customer portal): entity (inferred from name) | 5 | 0 | 24 | out:0 in:0 | 3 | 4 DB functions; grant:authenticated |
| `partner_reward_redemptions` | Partner OS (customer portal): entity (inferred from name) | 28 | 0 | 40 | out:6 in:1 | 3 | 13 DB functions; grant:authenticated |
| `partner_reward_sales` | Partner OS (customer portal): entity (inferred from name) | 28 | 0 | 56 | out:5 in:1 | 2 | 23 DB functions; grant:authenticated |
| `partner_reward_serials` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 24 | out:1 in:0 | 2 | 6 DB functions; grant:authenticated |
| `partner_reward_settings` | Partner OS (customer portal): settings/config (inferred from name) | 12 | 0 | 8 | out:1 in:0 | 2 | 15 DB functions; grant:authenticated |
| `partner_reward_targets` | Partner OS (customer portal): entity (inferred from name) | 18 | 0 | 24 | out:4 in:1 | 2 | 5 DB functions; grant:authenticated |
| `partner_rewards_log` | Partner OS (customer portal): event/audit log (inferred from name) | 8 | 0 | 16 | out:0 in:0 | 2 | 11 DB functions; grant:authenticated |
| `partner_rewards_policy` | Partner OS (customer portal): entity (inferred from name) | 31 | 1 | 32 | out:0 in:0 | 3 | 17 DB functions; grant:authenticated |
| `partner_staff_wallet_ledger` | Partner OS (customer portal): entity (inferred from name) | 25 | 0 | 48 | out:8 in:1 | 2 | 13 DB functions; grant:authenticated |
| `partner_stock_import_rows` | Partner OS (customer portal): snapshot/staging/backup copy (inferred from name) | 14 | 0 | 32 | out:3 in:0 | 2 | 7 DB functions; grant:authenticated |
| `partner_stock_imports` | Partner OS (customer portal): entity (inferred from name) | 14 | 0 | 48 | out:4 in:1 | 2 | 14 DB functions; grant:authenticated |
| `partner_stock_levels` | Partner stock: current quantity per branch × product × stock type. Cache maintained by private.partner_stock_post only. | 10 | 0 | 48 | out:3 in:0 | 2 | 12 DB functions; grant:authenticated |
| `partner_stock_movements` | Partner stock: append-only movements (counts, imports, API syncs, transfers, sales, returns). Write only via private.partner_stock_post. | 22 | 0 | 96 | out:5 in:0 | 2 | 9 DB functions; grant:authenticated |
| `partner_stock_request_files` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 4 | 0 | 16 | out:1 in:0 | 1 | 2 DB functions |
| `partner_stock_requests` | Partner stock: help and integration requests from the customer portal (inventory connection). Write only via portal_stock_request / partner_stock_request_set. | 20 | 0 | 40 | out:4 in:1 | 2 | 7 DB functions; grant:authenticated |
| `partner_stock_sources` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 32 | out:1 in:0 | 2 | 15 DB functions; grant:authenticated |
| `partner_stock_transfers` | Partner OS (customer portal): entity (inferred from name) | 15 | 0 | 24 | out:5 in:0 | 2 | 7 DB functions; grant:authenticated |
| `partner_tier_prices` | Partner OS (customer portal): entity (inferred from name) | 5 | 0 | 16 | out:1 in:0 | 3 | 2 DB functions; grant:authenticated |
| `partner_user_roles` | Partner OS (customer portal): entity (inferred from name) | 5 | 64 | 88 | out:2 in:0 | 3 | 34 DB functions; grant:authenticated |
| `partner_users` | Partner OS (customer portal): entity (inferred from name) | 7 | 11 | 96 | out:1 in:37 | 3 | 82 DB functions; grant:authenticated |
| `payment_behavior_alerts` | Payments: entity (inferred from name) | 13 | 24 | 136 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `payment_events` | Payments: event/audit log (inferred from name) | 6 | 18 | 80 | out:2 in:0 | 2 | 1 DB functions; grant:authenticated |
| `payment_promises` | Payments: entity (inferred from name) | 12 | 34 | 120 | out:3 in:1 | 6 | 19 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated |
| `payments` | Payments: entity (inferred from name) | 16 | 9 | 96 | out:3 in:3 | 4 | 28 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `pe_campaigns` | Promote & earn: entity (inferred from name) | 25 | 0 | 24 | out:0 in:1 | 1 | 17 DB functions |
| `pe_config_log` | Promote & earn: event/audit log (inferred from name) | 5 | 1 | 32 | out:0 in:0 | 1 | 7 DB functions |
| `pe_content_kinds` | Promote & earn: entity (inferred from name) | 7 | 3 | 32 | out:0 in:1 | 1 | 6 DB functions |
| `pe_customer_prefs` | Promote & earn: settings/config (inferred from name) | 4 | 0 | 8 | out:1 in:0 | 1 | 3 DB functions |
| `pe_events` | Promote & earn: event/audit log (inferred from name) | 10 | 0 | 48 | out:1 in:0 | 1 | 2 DB functions |
| `pe_media` | Promote & earn: entity (inferred from name) | 15 | 0 | 56 | out:2 in:0 | 1 | 10 DB functions |
| `pe_platforms` | Promote & earn: entity (inferred from name) | 5 | 3 | 32 | out:0 in:2 | 1 | 9 DB functions |
| `pe_post_types` | Promote & earn: entity (inferred from name) | 9 | 6 | 32 | out:1 in:1 | 1 | 11 DB functions |
| `pe_settings` | Promote & earn: settings/config (inferred from name) | 32 | 1 | 32 | out:0 in:0 | 1 | 17 DB functions |
| `pe_submissions` | Promote & earn: entity (inferred from name) | 50 | 0 | 152 | out:9 in:2 | 1 | 31 DB functions |
| `personal_tasks` | Personal tasks: entity (inferred from name) | 13 | 0 | 64 | out:3 in:0 | 5 | 6 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated |
| `pi_brands` | Product identity: entity (inferred from name) | 8 | 29 | 64 | out:0 in:0 | 2 | 6 DB functions; grant:authenticated |
| `pi_listings` | Product identity: entity (inferred from name) | 22 | 35 | 520 | out:3 in:0 | 2 | 13 DB functions; grant:authenticated |
| `pi_product_identity` | Product identity: entity (inferred from name) | 12 | 0 | 16 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `pi_run_items` | Product identity: line items (inferred from name) | 12 | 930 | 320 | out:2 in:1 | 2 | 11 DB functions; grant:authenticated |
| `pi_runs` | Product identity: run/job record (inferred from name) | 25 | 35 | 104 | out:2 in:2 | 2 | 13 DB functions; grant:authenticated |
| `pi_sellers` | Product identity: entity (inferred from name) | 23 | 9 | 152 | out:4 in:3 | 2 | 18 DB functions; grant:authenticated |
| `pi_settings` | Product identity: settings/config (inferred from name) | 20 | 0 | 32 | out:0 in:0 | 2 | 13 DB functions; edge fn: market-intel; grant:authenticated |
| `pi_source_log` | Product identity: event/audit log (inferred from name) | 12 | 4361 | 2896 | out:3 in:0 | 2 | 3 DB functions; grant:authenticated |
| `portal_push_subscriptions` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 1 | 64 | out:3 in:0 | 1 | 5 DB functions; edge fn: send-push |
| `pricing_targets` | pricing: entity (inferred from name) | 5 | 387 | 184 | out:1 in:0 | 2 | 5 DB functions; grant:authenticated |
| `product_discoveries` | Products: entity (inferred from name) | 25 | 29 | 368 | out:1 in:0 | 2 | 2 DB functions; edge fn: agent-chat,market-intel; grant:authenticated |
| `product_gift_offers` | Free gift offers shown with products («هدية مع المنتج»). Display only; read through portal_gift_offers / gift_offers. · Server-side only: RLS on with no policy, so browsers (anon/authenticated) get no | 16 | 0 | 48 | out:1 in:0 | 1 | 4 DB functions |
| `product_price_log` | Deny-by-default (RLS on, no policy): every change of products.selling_price / price_vat, whoever made it. Read via pricing_log() (management + accountants). | 11 | 0 | 32 | out:2 in:0 | 1 | 3 DB functions |
| `product_push_blocks` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 5 | 0 | 32 | out:1 in:0 | 1 | 5 DB functions |
| `product_quality` | Products: entity (inferred from name) | 24 | 265 | 256 | out:1 in:0 | 2 | 7 DB functions; edge fn: agent-chat; grant:authenticated |
| `product_reel_events` | Products: event/audit log (inferred from name) | 11 | 562 | 304 | out:3 in:0 | 2 | 10 DB functions; grant:authenticated |
| `product_reel_products` | Products: entity (inferred from name) | 3 | 0 | 24 | out:2 in:0 | 2 | 6 DB functions; grant:authenticated |
| `product_reel_saves` | Products: entity (inferred from name) | 3 | 0 | 24 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `product_reel_variants` | Products: entity (inferred from name) | 12 | 0 | 24 | out:2 in:0 | 2 | 4 DB functions; frontend direct (PostgREST); grant:authenticated |
| `product_reels` | Products: entity (inferred from name) | 22 | 14 | 104 | out:1 in:9 | 2 | 47 DB functions; frontend direct (PostgREST); grant:authenticated |
| `product_relationships` | Products: entity (inferred from name) | 15 | 136 | 208 | out:3 in:0 | 5 | 17 DB functions; frontend direct (PostgREST); grant:authenticated |
| `product_rrp_versions` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 7 | 24 | 88 | out:1 in:0 | 1 | 9 DB functions |
| `products` | Products: entity (inferred from name) | 13 | 20 | 1504 | out:0 in:173 | 7 | 586 DB functions; frontend direct (PostgREST); edge fn: agent-chat,ai-order,opp-message,secretary,video-agent,voice-order; grant:authenticated |
| `purchase_recommendations` | purchase: entity (inferred from name) | 20 | 1301 | 928 | out:1 in:0 | 2 | 15 DB functions; edge fn: agent-chat; grant:authenticated |
| `push_log` | Web push: event/audit log (inferred from name) | 7 | 2593 | 1056 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `push_subscriptions` | Web push: entity (inferred from name) | 10 | 15 | 152 | out:3 in:0 | 4 | 7 DB functions; frontend direct (PostgREST); edge fn: send-push; grant:authenticated |
| `pva_candidates` | Video agent: entity (inferred from name) | 55 | 30 | 184 | out:6 in:1 | 1 | 6 DB functions |
| `pva_events` | Video agent: event/audit log (inferred from name) | 7 | 180 | 104 | out:2 in:0 | 1 | 3 DB functions |
| `pva_runs` | Video agent: run/job record (inferred from name) | 14 | 23 | 304 | out:0 in:4 | 1 | 6 DB functions |
| `pva_sources` | Video agent: entity (inferred from name) | 10 | 0 | 32 | out:0 in:1 | 1 | 3 DB functions |
| `pva_watch` | Video agent: entity (inferred from name) | 9 | 0 | 48 | out:1 in:1 | 1 | 4 DB functions |
| `quotation_items` | Quotations: line items (inferred from name) | 9 | 0 | 32 | out:2 in:0 | 5 | 3 DB functions; grant:authenticated |
| `quotations` | Quotations: entity (inferred from name) | 18 | 0 | 40 | out:2 in:2 | 5 | 9 DB functions; edge fn: secretary; grant:authenticated |
| `receivables` | Receivables: entity (inferred from name) | 18 | 1552 | 1472 | out:2 in:1 | 6 | 52 DB functions; edge fn: agent-chat,secretary; grant:authenticated |
| `reel_drive_asset_products` | Reels: entity (inferred from name) | 5 | 0 | 72 | out:2 in:0 | 2 | 7 DB functions; grant:authenticated |
| `reel_drive_assets` | Reels: entity (inferred from name) | 60 | 87 | 1216 | out:7 in:5 | 2 | 37 DB functions; grant:authenticated |
| `reel_drive_events` | Reels: event/audit log (inferred from name) | 8 | 32 | 576 | out:2 in:0 | 2 | 5 DB functions; grant:authenticated |
| `reel_drive_import_files` | Reels: entity (inferred from name) | 8 | 29 | 112 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `reel_drive_imports` | Reels: entity (inferred from name) | 12 | 1 | 48 | out:1 in:5 | 2 | 8 DB functions; edge fn: reels-drive; grant:authenticated |
| `reel_drive_jobs` | Reels: run/job record (inferred from name) | 15 | 20 | 152 | out:2 in:2 | 2 | 8 DB functions; grant:authenticated |
| `reel_drive_photo_rules` | Reels: settings/config (inferred from name) | 5 | 0 | 48 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `reel_drive_picks` | Reels: entity (inferred from name) | 7 | 0 | 80 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `reel_drive_sources` | Reels: entity (inferred from name) | 14 | 0 | 48 | out:0 in:5 | 2 | 15 DB functions; grant:authenticated |
| `reel_match_hints` | Reels: entity (inferred from name) | 9 | 0 | 48 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `reel_playback_events` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 295 | 152 | out:1 in:0 | 1 | 2 DB functions |
| `request_attachments` | request: entity (inferred from name) | 10 | 0 | 32 | out:0 in:0 | 2 | 8 DB functions; grant:authenticated |
| `request_events` | request: event/audit log (inferred from name) | 11 | 6 | 48 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `route_plans` | Logistics: entity (inferred from name) | 14 | 2 | 96 | out:1 in:1 | 2 | 7 DB functions; grant:authenticated |
| `route_stops` | Logistics: entity (inferred from name) | 11 | 0 | 64 | out:2 in:0 | 2 | 6 DB functions; grant:authenticated |
| `sales` | PARTIAL: January-2026 customer x SKU aggregates, truncated at 1000 rows, invoice_date is a placeholder (month start). Do NOT use for dated or total KPIs. Authoritative: sales_monthly_summary (salesper | 11 | 0 | 472 | out:3 in:0 | 5 | 15 DB functions; grant:authenticated |
| `sales_live_lines` | ERP API sales invoices, returns and credit notes dated after the Brains Item Sales cutoff and not yet in the Brains cardex. Derived copy, refreshed by private.sales_live_tick(); never edit by hand. | 12 | 1580 | 384 | out:0 in:0 | 2 | 13 DB functions; grant:authenticated |
| `sales_monthly_summary` | AUTHORITATIVE monthly net sales per salesperson (owner of the customer at the time of sale). Jan-Aug: pricing report; Sep: Item Sales Sep export; Jul restated and Oct computed from the Item Sales YTD  | 12 | 69 | 112 | out:1 in:0 | 2 | 25 DB functions; grant:authenticated |
| `sales_monthly_top_products` | Sales facts & summaries: entity (inferred from name) | 8 | 187 | 112 | out:1 in:0 | 2 | 2 DB functions; grant:authenticated |
| `sales_opportunities` | Sales facts & summaries: entity (inferred from name) | 43 | 5395 | 17696 | out:3 in:3 | 2 | 61 DB functions; frontend direct (PostgREST); edge fn: agent-chat,opp-message,secretary; grant:authenticated |
| `sales_target_history` | Sales facts & summaries: event/audit log (inferred from name) | 13 | 0 | 32 | out:0 in:0 | 2 | 1 DB functions; frontend direct (PostgREST); grant:authenticated |
| `sales_targets` | Sales facts & summaries: entity (inferred from name) | 10 | 0 | 48 | out:2 in:0 | 5 | 4 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `salespeople` | Salespeople: entity (inferred from name) | 13 | 17 | 104 | out:2 in:137 | 4 | 384 DB functions; frontend direct (PostgREST); edge fn: agent-chat,ai-order,brains-sync,coverage-locate,fv-photo,headhunter,market-intel; grant:authenticated |
| `sec_item_state` | Secretary: entity (inferred from name) | 5 | 0 | 32 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `sec_messages` | Secretary: entity (inferred from name) | 17 | 26 | 304 | out:1 in:0 | 2 | 2 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated |
| `sec_reminders` | Secretary: entity (inferred from name) | 17 | 7 | 112 | out:3 in:0 | 2 | 6 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated |
| `security_audit_log` | Security audit: event/audit log (inferred from name) | 9 | 1698 | 1488 | out:0 in:0 | 2 | 8 DB functions; grant:authenticated |
| `si_bundle_items` | Seasonal intelligence: line items (inferred from name) | 5 | 264 | 120 | out:2 in:0 | 2 | 13 DB functions; grant:authenticated |
| `si_bundle_templates` | Seasonal intelligence: entity (inferred from name) | 6 | 0 | 32 | out:0 in:1 | 3 | 1 DB functions; grant:authenticated |
| `si_bundles` | Seasonal intelligence: entity (inferred from name) | 25 | 88 | 344 | out:2 in:3 | 2 | 17 DB functions; grant:authenticated |
| `si_compat_reviews` | Seasonal intelligence: entity (inferred from name) | 7 | 0 | 16 | out:2 in:0 | 2 | 2 DB functions; grant:authenticated |
| `si_finding_history` | Seasonal intelligence: event/audit log (inferred from name) | 7 | 17 | 80 | out:2 in:0 | 2 | 3 DB functions; grant:authenticated |
| `si_findings` | Seasonal intelligence: entity (inferred from name) | 41 | 49 | 432 | out:2 in:5 | 2 | 11 DB functions; grant:authenticated |
| `si_opportunities` | Seasonal intelligence: entity (inferred from name) | 21 | 0 | 24 | out:2 in:2 | 2 | 10 DB functions; grant:authenticated |
| `si_radar_runs` | Seasonal intelligence: run/job record (inferred from name) | 15 | 42 | 104 | out:1 in:2 | 2 | 8 DB functions; grant:authenticated |
| `si_reports` | Seasonal intelligence: entity (inferred from name) | 6 | 4 | 104 | out:0 in:0 | 2 | 3 DB functions; grant:authenticated |
| `si_seasons` | Seasonal intelligence: entity (inferred from name) | 19 | 0 | 48 | out:0 in:4 | 3 | 20 DB functions; grant:authenticated |
| `si_tasks` | Seasonal intelligence: entity (inferred from name) | 21 | 0 | 96 | out:4 in:0 | 2 | 12 DB functions; grant:authenticated |
| `sol_campaigns` | Smart order links: entity (inferred from name) | 21 | 5 | 48 | out:2 in:2 | 1 | 13 DB functions |
| `sol_events` | Smart order links: event/audit log (inferred from name) | 10 | 5 | 64 | out:1 in:0 | 1 | 6 DB functions |
| `sol_links` | Smart order links: entity (inferred from name) | 22 | 3 | 80 | out:3 in:5 | 1 | 17 DB functions |
| `sol_requests` | Smart order links: entity (inferred from name) | 22 | 0 | 104 | out:5 in:0 | 1 | 10 DB functions |
| `sr_blocked_attempts` | Social rewards: entity (inferred from name) | 7 | 0 | 16 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `sr_campaigns` | Social rewards: entity (inferred from name) | 22 | 0 | 16 | out:0 in:3 | 2 | 11 DB functions; grant:authenticated |
| `sr_customer_links` | Social rewards: entity (inferred from name) | 11 | 0 | 32 | out:1 in:0 | 2 | 12 DB functions |
| `sr_customer_socials` | Social rewards: entity (inferred from name) | 7 | 0 | 24 | out:1 in:0 | 2 | 5 DB functions; grant:authenticated |
| `sr_missions` | Social rewards: entity (inferred from name) | 8 | 0 | 24 | out:3 in:2 | 2 | 9 DB functions; grant:authenticated |
| `sr_points_ledger` | Social rewards: entity (inferred from name) | 12 | 0 | 24 | out:5 in:0 | 2 | 8 DB functions; grant:authenticated |
| `sr_redemption_events` | Social rewards: event/audit log (inferred from name) | 6 | 0 | 16 | out:1 in:0 | 2 | 2 DB functions; grant:authenticated |
| `sr_redemptions` | Social rewards: entity (inferred from name) | 10 | 0 | 16 | out:2 in:2 | 2 | 4 DB functions; grant:authenticated |
| `sr_rewards` | Social rewards: entity (inferred from name) | 15 | 0 | 16 | out:1 in:1 | 2 | 5 DB functions; grant:authenticated |
| `sr_settings` | Social rewards: settings/config (inferred from name) | 7 | 0 | 32 | out:0 in:0 | 2 | 3 DB functions; grant:authenticated |
| `sr_submission_events` | Social rewards: event/audit log (inferred from name) | 6 | 0 | 16 | out:1 in:0 | 2 | 3 DB functions; grant:authenticated |
| `sr_submissions` | Social rewards: entity (inferred from name) | 22 | 0 | 48 | out:3 in:3 | 2 | 11 DB functions; grant:authenticated |
| `statement_exports` | Statements: entity (inferred from name) | 14 | 435 | 208 | out:1 in:0 | 2 | 2 DB functions; grant:authenticated |
| `supplier_claims` | Suppliers: entity (inferred from name) | 28 | 332 | 344 | out:4 in:2 | 2 | 21 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated |
| `supplier_model_mapping` | Suppliers: entity (inferred from name) | 13 | 0 | 48 | out:1 in:0 | 2 | 6 DB functions; frontend direct (PostgREST); grant:authenticated |
| `supplier_recoveries` | Suppliers: entity (inferred from name) | 12 | 0 | 32 | out:2 in:0 | 2 | 4 DB functions; grant:authenticated |
| `supplier_reports` | Suppliers: entity (inferred from name) | 20 | 0 | 104 | out:0 in:0 | 2 | 5 DB functions; frontend direct (PostgREST); grant:authenticated |
| `supplier_scorecards` | Suppliers: entity (inferred from name) | 23 | 29 | 96 | out:0 in:0 | 2 | 1 DB functions; edge fn: agent-chat; grant:authenticated |
| `task_activity` | Tasks: entity (inferred from name) | 8 | 12 | 48 | out:1 in:0 | 1 | 3 DB functions |
| `task_activity_legacy` | Tasks: entity (inferred from name) | 6 | 0 | 64 | out:2 in:0 | 3 | server-side only |
| `task_attachments` | Tasks: entity (inferred from name) | 11 | 4 | 64 | out:1 in:0 | 1 | 4 DB functions |
| `task_checklist` | Tasks: entity (inferred from name) | 8 | 9 | 48 | out:1 in:0 | 1 | 5 DB functions |
| `task_lists` | Tasks: entity (inferred from name) | 8 | 0 | 16 | out:2 in:1 | 1 | 4 DB functions |
| `task_messages` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 29 | 112 | out:1 in:0 | 1 | 14 DB functions |
| `task_prefs` | Tasks: settings/config (inferred from name) | 7 | 1 | 56 | out:2 in:0 | 1 | 3 DB functions |
| `task_recurrences` | Tasks: entity (inferred from name) | 18 | 0 | 16 | out:4 in:1 | 1 | 4 DB functions |
| `task_reminders` | Tasks: entity (inferred from name) | 13 | 4 | 64 | out:3 in:0 | 1 | 9 DB functions |
| `task_templates` | Tasks: entity (inferred from name) | 8 | 1 | 32 | out:2 in:0 | 1 | 3 DB functions |
| `tasks` | Tasks: entity (inferred from name) | 53 | 313 | 584 | out:12 in:8 | 4 | 57 DB functions; frontend direct (PostgREST); grant:authenticated |
| `voice_orders` | Audit of voice orders: audio (where allowed), transcript, AI interpretation, final confirmed items, changes, user, time. Orders themselves live in orders/order_items only. | 22 | 0 | 168 | out:4 in:0 | 2 | 6 DB functions; grant:authenticated |
| `wa_broadcasts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 0 | 16 | out:0 in:0 | 1 | 2 DB functions |
| `wa_contact_prefs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 0 | 32 | out:1 in:0 | 1 | 6 DB functions |
| `wa_customer_contacts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 12 | 0 | 64 | out:1 in:0 | 1 | 8 DB functions |
| `wa_number_tasks` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 48 | out:1 in:0 | 1 | 3 DB functions |
| `wa_outbox` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 18 | 5195 | 4368 | out:3 in:0 | 1 | 6 DB functions |
| `wa_rep_profiles` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 4 | 0 | 16 | out:1 in:0 | 1 | 5 DB functions |
| `wa_rules` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 32 | out:0 in:1 | 1 | 4 DB functions |
| `wa_settings` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 13 | 0 | 32 | out:0 in:0 | 1 | 8 DB functions |
| `wa_templates` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 64 | out:1 in:0 | 1 | 3 DB functions |
| `wh_checks` | Warehouse: entity (inferred from name) | 36 | 296 | 472 | out:3 in:5 | 2 | 40 DB functions; grant:authenticated |
| `wh_custody_events` | Warehouse: event/audit log (inferred from name) | 15 | 0 | 64 | out:4 in:0 | 2 | 6 DB functions; grant:authenticated |
| `wh_discrepancies` | Warehouse: entity (inferred from name) | 23 | 0 | 80 | out:3 in:0 | 2 | 16 DB functions; grant:authenticated |
| `wh_events` | Warehouse: event/audit log (inferred from name) | 19 | 39 | 168 | out:0 in:0 | 2 | 14 DB functions; grant:authenticated |
| `wh_files` | Warehouse: entity (inferred from name) | 11 | 0 | 64 | out:0 in:0 | 2 | 10 DB functions; grant:authenticated |
| `wh_issues` | Warehouse: entity (inferred from name) | 22 | 0 | 64 | out:4 in:0 | 2 | 11 DB functions; grant:authenticated |
| `wh_material_moves` | Warehouse: entity (inferred from name) | 13 | 0 | 64 | out:3 in:0 | 2 | 9 DB functions; grant:authenticated |
| `wh_material_requests` | Warehouse: entity (inferred from name) | 28 | 0 | 48 | out:3 in:0 | 2 | 11 DB functions; grant:authenticated |
| `wh_materials` | Warehouse: entity (inferred from name) | 19 | 0 | 48 | out:0 in:2 | 2 | 15 DB functions; grant:authenticated |
| `wh_order_lines` | Warehouse: line items (inferred from name) | 9 | 0 | 96 | out:3 in:0 | 2 | 19 DB functions; grant:authenticated |
| `wh_return_items` | Warehouse: line items (inferred from name) | 18 | 0 | 64 | out:2 in:2 | 3 | 11 DB functions; grant:authenticated |
| `wh_returns` | Warehouse: entity (inferred from name) | 22 | 0 | 96 | out:4 in:6 | 2 | 27 DB functions; grant:authenticated |
| `wh_settings` | Warehouse: settings/config (inferred from name) | 5 | 0 | 32 | out:0 in:0 | 2 | 4 DB functions; grant:authenticated |
| `wh_transfer_edits` | Warehouse: entity (inferred from name) | 10 | 219 | 440 | out:1 in:0 | 2 | 3 DB functions; frontend direct (PostgREST); grant:authenticated |
| `wh_transfer_items` | Warehouse: line items (inferred from name) | 13 | 228 | 120 | out:3 in:0 | 3 | 10 DB functions; frontend direct (PostgREST); grant:authenticated |
| `wh_transfers` | Warehouse: entity (inferred from name) | 17 | 228 | 184 | out:0 in:3 | 3 | 12 DB functions; frontend direct (PostgREST); grant:authenticated |
| `work_records` | Work records: entity (inferred from name) | 12 | 282 | 512 | out:3 in:0 | 2 | 3 DB functions; frontend direct (PostgREST); grant:authenticated |

## Schema `erp` — 25 tables

| Table | Purpose | Columns | Approx. rows | Size (KB) | Relationships (FK) | Policies | Used by |
|---|---|---:|---:|---:|---|---:|---|
| `accounts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 21 | 622 | 552 | out:0 in:0 | 0 | 14 DB functions |
| `alerts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 1692 | 496 | out:0 in:0 | 0 | 7 DB functions |
| `backfill_queue` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 48 | out:0 in:0 | 0 | 5 DB functions |
| `cardex_items` | cardex: line items (inferred from name) | 13 | 3074 | 840 | out:0 in:0 | 0 | 7 DB functions |
| `cardex_lines` | cardex: line items (inferred from name) | 23 | 37277 | 16504 | out:0 in:0 | 0 | 11 DB functions |
| `cardex_state` | cardex: entity (inferred from name) | 15 | 1 | 64 | out:0 in:0 | 0 | 6 DB functions |
| `change_log` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 2095 | 480 | out:0 in:0 | 0 | 11 DB functions |
| `credit_doc_lines` | Credit control: line items (inferred from name) | 8 | 181 | 464 | out:1 in:0 | 0 | 4 DB functions |
| `credit_docs` | Credit control: entity (inferred from name) | 21 | 614 | 352 | out:0 in:1 | 0 | 11 DB functions |
| `customer_map` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 5 | 184 | out:1 in:0 | 0 | 36 DB functions |
| `dead_letters` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 24 | out:0 in:0 | 0 | 10 DB functions |
| `invoice_lines` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 1001 | 2608 | out:1 in:0 | 0 | 25 DB functions |
| `invoices` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 21 | 3461 | 1424 | out:0 in:1 | 0 | 51 DB functions |
| `issues` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 13 | 38 | 64 | out:0 in:0 | 0 | 6 DB functions |
| `item_map` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 7 | 18 | 480 | out:1 in:0 | 0 | 30 DB functions |
| `items` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 25 | 3072 | 2184 | out:0 in:0 | 0 | 30 DB functions |
| `payment_lines` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 302 | 544 | out:1 in:0 | 0 | 5 DB functions |
| `payments` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 20 | 2078 | 880 | out:0 in:1 | 0 | 22 DB functions; edge fn: agent-chat |
| `recon_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 0 | 16 | out:0 in:0 | 0 | 3 DB functions |
| `schedule` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 14 | 7 | 32 | out:0 in:0 | 0 | 12 DB functions |
| `schema_baseline` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 4 | 0 | 72 | out:0 in:0 | 0 | 1 DB functions |
| `settings` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 0 | 32 | out:0 in:0 | 0 | 15 DB functions |
| `source_flags` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 5 | 0 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `stock` | stock: entity (inferred from name) | 10 | 3614 | 1376 | out:0 in:0 | 0 | 18 DB functions |
| `sync_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 26 | 24404 | 9616 | out:0 in:0 | 0 | 12 DB functions |

## Schema `erp_audit` — 4 tables

| Table | Purpose | Columns | Approx. rows | Size (KB) | Relationships (FK) | Policies | Used by |
|---|---|---:|---:|---:|---|---:|---|
| `docs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 7 | 0 | 24 | out:0 in:0 | 0 | 6 DB functions |
| `doctypes` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 0 | 16 | out:0 in:0 | 0 | 1 DB functions |
| `fields` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 16 | out:0 in:0 | 0 | 1 DB functions |
| `runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 0 | 16 | out:0 in:0 | 0 | 1 DB functions |

## Schema `archive` — 3 tables

| Table | Purpose | Columns | Approx. rows | Size (KB) | Relationships (FK) | Policies | Used by |
|---|---|---:|---:|---:|---|---:|---|
| `notifications_demo` | Notifications (legacy): entity (inferred from name) | 11 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `product_brand_changes` | Products: entity (inferred from name) | 5 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `receivables_demo` | Receivables: entity (inferred from name) | 14 | 0 | 16 | out:0 in:0 | 0 | server-side only |

## Schema `inv_sbx` — 11 tables

| Table | Purpose | Columns | Approx. rows | Size (KB) | Relationships (FK) | Policies | Used by |
|---|---|---:|---:|---:|---|---:|---|
| `inv_backtest` | inv: entity (inferred from name) | 12 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_bt_items` | inv: line items (inferred from name) | 8 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_inbound` | inv: entity (inferred from name) | 15 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_items` | inv: line items (inferred from name) | 83 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_methods` | inv: entity (inferred from name) | 10 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_notes` | inv: entity (inferred from name) | 11 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_product_plan` | inv: entity (inferred from name) | 12 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_reco` | inv: entity (inferred from name) | 16 | 0 | 24 | out:0 in:0 | 0 | server-side only |
| `inv_runs` | inv: run/job record (inferred from name) | 10 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `inv_settings` | inv: settings/config (inferred from name) | 15 | 1 | 32 | out:0 in:0 | 0 | server-side only |
| `inv_supplier_plan` | inv: entity (inferred from name) | 8 | 0 | 16 | out:0 in:0 | 0 | server-side only |

## Schema `private` — 430 tables

| Table | Purpose | Columns | Approx. rows | Size (KB) | Relationships (FK) | Policies | Used by |
|---|---|---:|---:|---:|---|---:|---|
| `ads_campaigns` | ads: entity (inferred from name) | 30 | 24 | 176 | out:0 in:1 | 0 | 11 DB functions |
| `ads_job_log` | ads: event/audit log (inferred from name) | 4 | 6 | 32 | out:0 in:0 | 0 | 5 DB functions |
| `ads_oauth_states` | ads: entity (inferred from name) | 4 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `ads_pushes` | ads: entity (inferred from name) | 11 | 0 | 32 | out:1 in:0 | 0 | 8 DB functions |
| `ads_settings` | ads: settings/config (inferred from name) | 4 | 0 | 32 | out:0 in:0 | 0 | 6 DB functions |
| `aging_rounds` | Aging review: entity (inferred from name) | 5 | 6 | 96 | out:0 in:0 | 0 | 4 DB functions |
| `ai_api_calls` | AI Center: entity (inferred from name) | 11 | 1085 | 584 | out:0 in:0 | 0 | 3 DB functions |
| `ai_api_settings` | AI Center: settings/config (inferred from name) | 7 | 1 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `ai_feature_log` | AI Center: event/audit log (inferred from name) | 7 | 18 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `ai_features` | AI Center: entity (inferred from name) | 16 | 34 | 80 | out:0 in:0 | 0 | 7 DB functions |
| `ai_gate_daily` | AI Center: entity (inferred from name) | 5 | 210 | 88 | out:0 in:0 | 0 | 2 DB functions |
| `ai_model_prices` | AI Center: entity (inferred from name) | 4 | 11 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `ai_run_statuses` | AI Center: entity (inferred from name) | 9 | 0 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `arabic_copy_backup` | arabic: snapshot/staging/backup copy (inferred from name) | 5 | 1289 | 2440 | out:0 in:0 | 0 | server-side only |
| `aramex_jobs` | aramex: run/job record (inferred from name) | 23 | 105 | 176 | out:3 in:0 | 0 | 12 DB functions |
| `aramex_settings` | aramex: settings/config (inferred from name) | 30 | 0 | 32 | out:0 in:0 | 0 | 13 DB functions |
| `audit_access_log` | Every call to public.audit_feed(): who, when, allowed or refused, and how long it took. Server-side only. | 6 | 0 | 48 | out:0 in:0 | 0 | 1 DB functions |
| `audit_readers` | Signed-in accounts allowed to call public.audit_feed() (the external auditor bot). Rows are added only on the owner's word. Server-side only. | 5 | 0 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `backorder_settings` | Backorders: settings/config (inferred from name) | 14 | 0 | 32 | out:0 in:0 | 0 | 6 DB functions |
| `bak_20261018_customer_info_comm` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 6 | 0 | 8 | out:0 in:0 | 0 | server-side only |
| `bak_20261018_customer_info_customers` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 38 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `bak_20261023120100_customers` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 38 | 0 | 72 | out:0 in:0 | 0 | server-side only |
| `bak_20261023120100_profiles` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 31 | 0 | 24 | out:0 in:0 | 0 | server-side only |
| `bak_20261027090000_customers` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 38 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `bak_20261031_sales_opportunities` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 43 | 0 | 5672 | out:0 in:0 | 0 | server-side only |
| `bak_20270419150000_engine` | bak: snapshot/staging/backup copy (inferred from name) | 2 | 1 | 48 | out:0 in:0 | 0 | server-side only |
| `bak_20270422090000_vat` | bak: snapshot/staging/backup copy (inferred from name) | 3 | 625 | 72 | out:0 in:0 | 0 | server-side only |
| `bak_20270422100000_sources` | bak: snapshot/staging/backup copy (inferred from name) | 10 | 2541 | 664 | out:0 in:0 | 0 | server-side only |
| `barcode_review` | barcode: entity (inferred from name) | 17 | 0 | 432 | out:2 in:0 | 0 | 8 DB functions |
| `bc2code` | bc2code: entity (inferred from name) | 2 | 0 | 120 | out:0 in:0 | 0 | server-side only |
| `bk_assets` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 26 | 2157 | 2760 | out:1 in:0 | 0 | 11 DB functions |
| `bk_brands` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 17 | 39 | 208 | out:0 in:2 | 0 | 11 DB functions |
| `bk_candidates` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 15 | 195 | 2872 | out:1 in:0 | 0 | 6 DB functions |
| `bk_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 941 | 344 | out:0 in:0 | 0 | 3 DB functions |
| `ca_acceptances` | ca: entity (inferred from name) | 28 | 0 | 96 | out:2 in:1 | 0 | 10 DB functions |
| `ca_agreement_versions` | ca: entity (inferred from name) | 28 | 1 | 120 | out:0 in:1 | 0 | 10 DB functions |
| `ca_events` | ca: event/audit log (inferred from name) | 8 | 3 | 96 | out:0 in:0 | 0 | 4 DB functions |
| `ca_order_disputes` | ca: entity (inferred from name) | 11 | 0 | 48 | out:0 in:0 | 0 | 5 DB functions |
| `ca_order_evidence` | ca: entity (inferred from name) | 30 | 2 | 80 | out:0 in:0 | 0 | 11 DB functions |
| `ca_order_revisions` | ca: entity (inferred from name) | 14 | 0 | 48 | out:0 in:0 | 0 | 5 DB functions |
| `ca_otp_log` | ca: event/audit log (inferred from name) | 10 | 0 | 24 | out:0 in:0 | 0 | 4 DB functions |
| `ca_settings` | ca: settings/config (inferred from name) | 11 | 1 | 32 | out:0 in:0 | 0 | 10 DB functions |
| `ca_signatures` | ca: entity (inferred from name) | 6 | 0 | 32 | out:1 in:0 | 0 | 3 DB functions |
| `ca_users` | ca: entity (inferred from name) | 8 | 0 | 32 | out:1 in:0 | 0 | 11 DB functions |
| `cat_tokens` | Catalog builder: entity (inferred from name) | 5 | 1 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `cc_lines` | cc: line items (inferred from name) | 9 | 0 | 48 | out:2 in:0 | 0 | 13 DB functions |
| `cc_run_items` | cc: line items (inferred from name) | 4 | 126 | 64 | out:2 in:0 | 0 | 7 DB functions |
| `cc_runs` | cc: run/job record (inferred from name) | 25 | 28 | 48 | out:0 in:3 | 0 | 20 DB functions |
| `cdq_fields` | cdq: entity (inferred from name) | 7 | 1 | 48 | out:0 in:1 | 0 | 22 DB functions |
| `cdq_import_batches` | cdq: entity (inferred from name) | 7 | 3 | 48 | out:0 in:0 | 0 | 1 DB functions |
| `cdq_info_links` | cdq: entity (inferred from name) | 9 | 1 | 48 | out:1 in:0 | 0 | 4 DB functions |
| `cdq_rep_tasks` | cdq: entity (inferred from name) | 3 | 0 | 40 | out:2 in:0 | 0 | 6 DB functions |
| `cdq_sheet_rows` | cdq: snapshot/staging/backup copy (inferred from name) | 15 | 0 | 496 | out:1 in:0 | 0 | 4 DB functions |
| `cert_log` | cert: event/audit log (inferred from name) | 6 | 67 | 32 | out:1 in:0 | 0 | 3 DB functions |
| `cert_settings` | cert: settings/config (inferred from name) | 8 | 1 | 32 | out:0 in:0 | 0 | 8 DB functions |
| `cert_templates` | cert: entity (inferred from name) | 16 | 3 | 48 | out:0 in:1 | 0 | 6 DB functions |
| `certificates` | certificates: entity (inferred from name) | 25 | 66 | 176 | out:3 in:2 | 0 | 12 DB functions |
| `ci_customer` | ci: entity (inferred from name) | 18 | 9 | 64 | out:0 in:0 | 0 | 3 DB functions |
| `ci_interest` | ci: entity (inferred from name) | 36 | 146 | 264 | out:0 in:0 | 0 | 5 DB functions |
| `ci_runs` | ci: run/job record (inferred from name) | 4 | 438 | 168 | out:0 in:0 | 0 | 4 DB functions |
| `ci_signal_stats` | ci: entity (inferred from name) | 11 | 9 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `claude_calls` | claude: entity (inferred from name) | 14 | 305 | 1752 | out:0 in:0 | 0 | 6 DB functions |
| `cls_brands` | cls: entity (inferred from name) | 11 | 39 | 48 | out:1 in:3 | 0 | 16 DB functions |
| `cls_current` | cls: entity (inferred from name) | 4 | 0 | 16 | out:2 in:0 | 0 | 11 DB functions |
| `cls_events` | cls: event/audit log (inferred from name) | 8 | 223 | 152 | out:0 in:0 | 0 | 3 DB functions |
| `cls_jobs` | cls: run/job record (inferred from name) | 9 | 42 | 80 | out:0 in:0 | 0 | 2 DB functions |
| `cls_messages` | cls: entity (inferred from name) | 6 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `cls_page_events` | cls: event/audit log (inferred from name) | 7 | 0 | 40 | out:0 in:0 | 0 | 1 DB functions |
| `cls_settings` | cls: settings/config (inferred from name) | 18 | 1 | 32 | out:0 in:0 | 0 | 13 DB functions |
| `cls_state` | cls: entity (inferred from name) | 15 | 39 | 2456 | out:1 in:0 | 0 | 11 DB functions |
| `cls_templates` | cls: entity (inferred from name) | 10 | 1 | 40 | out:0 in:0 | 0 | 6 DB functions |
| `cls_tokens` | cls: entity (inferred from name) | 5 | 92 | 64 | out:0 in:0 | 0 | 6 DB functions |
| `cls_variant_labels` | cls: entity (inferred from name) | 7 | 44 | 64 | out:1 in:0 | 0 | 2 DB functions |
| `cls_versions` | cls: entity (inferred from name) | 21 | 68 | 1504 | out:1 in:1 | 0 | 13 DB functions |
| `company_calendar` | Company settings: entity (inferred from name) | 4 | 1 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `company_holidays` | Company settings: entity (inferred from name) | 4 | 5 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `cov_audit` | cov: event/audit log (inferred from name) | 7 | 5 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `cov_candidates` | cov: entity (inferred from name) | 20 | 1045 | 1072 | out:2 in:1 | 0 | 6 DB functions |
| `cov_cities` | cov: entity (inferred from name) | 8 | 45 | 32 | out:0 in:2 | 0 | 14 DB functions |
| `cov_form_links` | cov: entity (inferred from name) | 16 | 604 | 280 | out:1 in:2 | 0 | 8 DB functions |
| `cov_form_settings` | cov: settings/config (inferred from name) | 9 | 1 | 32 | out:0 in:0 | 0 | 6 DB functions |
| `cov_form_submissions` | cov: entity (inferred from name) | 16 | 0 | 32 | out:2 in:1 | 0 | 5 DB functions |
| `cov_form_tokens` | cov: entity (inferred from name) | 2 | 604 | 136 | out:1 in:0 | 0 | 2 DB functions |
| `cov_jobs` | cov: run/job record (inferred from name) | 17 | 604 | 256 | out:1 in:0 | 0 | 12 DB functions |
| `cov_locations` | cov: entity (inferred from name) | 24 | 53 | 96 | out:4 in:0 | 0 | 14 DB functions |
| `cov_place_sites` | cov: entity (inferred from name) | 5 | 9 | 32 | out:1 in:0 | 0 | 2 DB functions |
| `cov_runs` | cov: run/job record (inferred from name) | 6 | 24 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `cov_settings` | cov: settings/config (inferred from name) | 15 | 1 | 32 | out:0 in:0 | 0 | 13 DB functions |
| `cov_usage` | cov: entity (inferred from name) | 4 | 14 | 56 | out:0 in:0 | 0 | 4 DB functions |
| `cp_candidates` | cp: entity (inferred from name) | 31 | 1085 | 2152 | out:3 in:0 | 0 | 10 DB functions |
| `cp_exceptions` | cp: entity (inferred from name) | 22 | 0 | 80 | out:2 in:0 | 0 | 9 DB functions |
| `cp_meta` | cp: entity (inferred from name) | 5 | 1 | 56 | out:0 in:0 | 0 | 7 DB functions |
| `cp_offer_customers` | cp: entity (inferred from name) | 4 | 0 | 48 | out:2 in:0 | 0 | 6 DB functions |
| `cp_profiles` | cp: entity (inferred from name) | 6 | 0 | 32 | out:1 in:0 | 0 | 7 DB functions |
| `cp_rule_log` | cp: event/audit log (inferred from name) | 9 | 0 | 80 | out:1 in:0 | 0 | 3 DB functions |
| `cp_rules` | cp: settings/config (inferred from name) | 40 | 0 | 112 | out:3 in:3 | 0 | 16 DB functions |
| `cp_settings` | cp: settings/config (inferred from name) | 5 | 18 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `credit_limit_state` | Credit control: entity (inferred from name) | 8 | 47 | 72 | out:1 in:0 | 0 | 2 DB functions |
| `credit_policy` | Credit control: entity (inferred from name) | 7 | 0 | 32 | out:1 in:0 | 0 | 9 DB functions |
| `credit_policy_log` | Credit control: event/audit log (inferred from name) | 9 | 0 | 80 | out:0 in:0 | 0 | 2 DB functions |
| `cs_terms` | cs: entity (inferred from name) | 6 | 2610 | 2200 | out:0 in:0 | 0 | 2 DB functions |
| `cust_otp` | cust: entity (inferred from name) | 14 | 0 | 64 | out:1 in:0 | 0 | 6 DB functions |
| `cust_otp_settings` | cust: settings/config (inferred from name) | 11 | 1 | 32 | out:0 in:0 | 0 | 9 DB functions |
| `customer_data_audit` | Customers: event/audit log (inferred from name) | 12 | 2330 | 976 | out:0 in:0 | 0 | 3 DB functions |
| `cw_alerts` | cw: entity (inferred from name) | 14 | 10 | 64 | out:2 in:0 | 0 | 5 DB functions |
| `cw_discovery` | cw: entity (inferred from name) | 4 | 6 | 24 | out:1 in:0 | 0 | 4 DB functions |
| `cw_prices` | cw: entity (inferred from name) | 15 | 43 | 128 | out:2 in:0 | 0 | 8 DB functions |
| `cw_runs` | cw: run/job record (inferred from name) | 17 | 218 | 304 | out:1 in:2 | 0 | 6 DB functions |
| `cw_watch` | cw: entity (inferred from name) | 19 | 41 | 136 | out:2 in:2 | 0 | 11 DB functions |
| `data_watermarks` | data: entity (inferred from name) | 3 | 2 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `demo_cleanup_backup` | demo: snapshot/staging/backup copy (inferred from name) | 6 | 0 | 192 | out:0 in:0 | 0 | 1 DB functions |
| `deploy_functions` | deploy: entity (inferred from name) | 6 | 60 | 64 | out:0 in:0 | 0 | 2 DB functions |
| `deploy_runs` | deploy: run/job record (inferred from name) | 15 | 434 | 352 | out:0 in:0 | 0 | 4 DB functions |
| `dv_blocklist` | Display videos (in-store TV): entity (inferred from name) | 11 | 207 | 96 | out:0 in:0 | 0 | 6 DB functions |
| `dv_bought_fn` | Display videos (in-store TV): entity (inferred from name) | 3 | 1 | 32 | out:0 in:0 | 0 | server-side only |
| `dv_brand_aliases` | Display videos (in-store TV): entity (inferred from name) | 3 | 66 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `dv_content_checks` | Display videos (in-store TV): entity (inferred from name) | 5 | 338 | 160 | out:0 in:0 | 0 | 9 DB functions |
| `dv_cta_fn` | Display videos (in-store TV): entity (inferred from name) | 2 | 2 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `dv_lib_models` | Display videos (in-store TV): entity (inferred from name) | 11 | 78 | 144 | out:0 in:0 | 0 | 9 DB functions |
| `dv_match_audit` | Display videos (in-store TV): event/audit log (inferred from name) | 12 | 9731 | 11776 | out:0 in:0 | 0 | 3 DB functions |
| `dv_match_quarantine_log` | Display videos (in-store TV): event/audit log (inferred from name) | 7 | 54 | 216 | out:0 in:0 | 0 | 3 DB functions |
| `dv_playlist_backups` | Display videos (in-store TV): snapshot/staging/backup copy (inferred from name) | 5 | 47 | 112 | out:0 in:0 | 0 | 1 DB functions |
| `dv_product_device` | Display videos (in-store TV): entity (inferred from name) | 3 | 590 | 128 | out:0 in:0 | 0 | 2 DB functions |
| `dv_review_log` | Display videos (in-store TV): event/audit log (inferred from name) | 17 | 209 | 136 | out:0 in:0 | 0 | 4 DB functions |
| `dv_rule_excluded` | Display videos (in-store TV): entity (inferred from name) | 5 | 20 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `dv_run_tokens` | Display videos (in-store TV): entity (inferred from name) | 6 | 10 | 48 | out:0 in:0 | 0 | 4 DB functions |
| `dv_scout_brands` | Brands whose official-store films the display scout may add and approve (Abdullah 2026-10-24). Remove a row to stop a brand. | 5 | 25 | 64 | out:0 in:0 | 0 | 1 DB functions |
| `dv_settings` | Display videos (in-store TV): settings/config (inferred from name) | 4 | 5 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `dv_tv_misses` | Display videos (in-store TV): entity (inferred from name) | 2 | 1 | 24 | out:0 in:0 | 0 | 1 DB functions |
| `dv_twolinks_fn` | Display videos (in-store TV): entity (inferred from name) | 2 | 8 | 80 | out:0 in:0 | 0 | server-side only |
| `dv_twolinks_rows` | Display videos (in-store TV): snapshot/staging/backup copy (inferred from name) | 2 | 23 | 32 | out:0 in:0 | 0 | server-side only |
| `dv_twolinks_videos` | Display videos (in-store TV): entity (inferred from name) | 7 | 34 | 32 | out:0 in:0 | 0 | server-side only |
| `erp_doc_exclusions` | erp: entity (inferred from name) | 8 | 1 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `erp_item_sales_customer` | Brains Item Sales exports aggregated per customer (net = invoice value - return value - discount). Feeds customer_sales_summary.report_* and the monthly reconciliation. Not read by the browser. | 15 | 0 | 544 | out:1 in:0 | 0 | 4 DB functions |
| `erp_overlay_base` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 604 | 208 | out:0 in:0 | 0 | 1 DB functions |
| `erp_overlay_lines` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 13 | 464 | 328 | out:0 in:0 | 0 | 5 DB functions |
| `erp_overlay_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 3 | 4033 | 1992 | out:0 in:0 | 0 | 3 DB functions |
| `erp_overlay_settings` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 5 | 0 | 24 | out:0 in:0 | 0 | 1 DB functions |
| `fin_ai_usage` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 14 | 9 | 64 | out:0 in:0 | 0 | 3 DB functions |
| `fin_balance_snapshots` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 8279 | 1248 | out:0 in:0 | 0 | 3 DB functions |
| `fin_finding_events` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 104 | 48 | out:1 in:0 | 0 | 8 DB functions |
| `fin_findings` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 25 | 82 | 208 | out:0 in:1 | 0 | 12 DB functions |
| `fin_month_close` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 0 | 16 | out:1 in:0 | 0 | 5 DB functions |
| `fin_reports` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 11 | 4 | 112 | out:0 in:0 | 0 | 7 DB functions |
| `fin_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 19 | 13 | 120 | out:0 in:0 | 0 | 7 DB functions |
| `fin_settings` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 26 | 0 | 32 | out:1 in:0 | 0 | 6 DB functions |
| `frappe_access_log` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 48 | out:0 in:0 | 0 | 3 DB functions |
| `frappe_customer_map` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 0 | 64 | out:1 in:0 | 0 | 7 DB functions |
| `frappe_customers` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 7 | 0 | 32 | out:0 in:0 | 0 | 6 DB functions |
| `frappe_invoices` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 31 | 0 | 64 | out:0 in:0 | 0 | 17 DB functions |
| `frappe_issues` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 24 | out:0 in:0 | 0 | 9 DB functions |
| `frappe_settings` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 33 | 0 | 32 | out:0 in:0 | 0 | 17 DB functions |
| `hfd_jobs` | hfd: run/job record (inferred from name) | 19 | 96 | 152 | out:2 in:0 | 0 | 8 DB functions |
| `hh_claude_rounds` | Headhunter (lead discovery): entity (inferred from name) | 8 | 623 | 200 | out:1 in:0 | 0 | 3 DB functions |
| `hh_customer_review` | Headhunter (lead discovery): entity (inferred from name) | 6 | 3505 | 688 | out:1 in:0 | 0 | 2 DB functions |
| `hh_details_runs` | Headhunter (lead discovery): run/job record (inferred from name) | 9 | 5 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `hh_media_runs` | Headhunter (lead discovery): run/job record (inferred from name) | 8 | 65 | 80 | out:0 in:0 | 0 | 1 DB functions |
| `hr_adjustments` | Bonuses, additions, salary deductions, other deductions and advance repayments per payroll month. Void, never delete. | 22 | 0 | 80 | out:2 in:0 | 0 | 13 DB functions |
| `hr_advances` | Employee advances: original amount kept; the balance is the amount minus non-void repayments (hr_adjustments). | 18 | 0 | 64 | out:1 in:1 | 0 | 13 DB functions |
| `hr_employees` | Payroll employee layer: one row per real person, linked to salespeople / ops_staff. Never deleted (status inactive / terminated keeps history). | 18 | 18 | 64 | out:2 in:5 | 0 | 12 DB functions |
| `hr_files` | hr: entity (inferred from name) | 12 | 0 | 32 | out:1 in:0 | 0 | 4 DB functions |
| `hr_leaves` | Leave entries: paid / unpaid and whether the salary is reduced (amount entered by accounting). Void, never delete. | 23 | 0 | 64 | out:1 in:0 | 0 | 11 DB functions |
| `hr_log` | Append-only audit of «شؤون الموظفين» with previous and new values. | 12 | 0 | 64 | out:0 in:0 | 0 | 2 DB functions |
| `hr_owner_exclusions` | People who must never be an employee subject in «شؤون الموظفين» (the company owner). Matched by salesperson / ops_staff id or login, never by name. | 6 | 1 | 80 | out:0 in:0 | 0 | 2 DB functions |
| `hr_payroll` | Per employee and payroll month: draft → review → approved → processed → locked. | 14 | 0 | 32 | out:1 in:0 | 0 | 4 DB functions |
| `hs_new_customers` | Hussam (agency flows): entity (inferred from name) | 16 | 8 | 128 | out:1 in:0 | 0 | 5 DB functions |
| `i18n_data` | i18n_data: entity (inferred from name) | 4 | 14759 | 4472 | out:0 in:0 | 0 | 3 DB functions |
| `icr_settings` | icr: settings/config (inferred from name) | 9 | 1 | 32 | out:0 in:0 | 0 | 6 DB functions |
| `inv_backtest` | inv: entity (inferred from name) | 12 | 528 | 136 | out:0 in:0 | 0 | 2 DB functions |
| `inv_bt_items` | inv: line items (inferred from name) | 8 | 748 | 240 | out:0 in:0 | 0 | 2 DB functions |
| `inv_escalations` | inv: entity (inferred from name) | 4 | 2 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `inv_inbound` | inv: entity (inferred from name) | 15 | 0 | 24 | out:0 in:0 | 0 | 5 DB functions |
| `inv_items` | inv: line items (inferred from name) | 83 | 8407 | 26896 | out:0 in:0 | 0 | 5 DB functions |
| `inv_mail_log` | inv: event/audit log (inferred from name) | 6 | 6 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `inv_methods` | inv: entity (inferred from name) | 10 | 9 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `inv_notes` | inv: entity (inferred from name) | 11 | 0 | 24 | out:0 in:0 | 0 | 4 DB functions |
| `inv_product_plan` | inv: entity (inferred from name) | 12 | 0 | 16 | out:0 in:0 | 0 | 3 DB functions |
| `inv_reco` | inv: entity (inferred from name) | 16 | 469 | 312 | out:0 in:0 | 0 | 5 DB functions |
| `inv_runs` | inv: run/job record (inferred from name) | 10 | 9 | 48 | out:0 in:0 | 0 | 6 DB functions |
| `inv_settings` | inv: settings/config (inferred from name) | 15 | 1 | 32 | out:0 in:0 | 0 | 7 DB functions |
| `inv_supplier_plan` | inv: entity (inferred from name) | 8 | 0 | 16 | out:0 in:0 | 0 | 4 DB functions |
| `invoice_access_log` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 10 | 64 | out:0 in:0 | 0 | 2 DB functions |
| `invoice_numbers` | Brains document number (SA/RI...) -> invoice number shown to users (AC...). Loaded from Brains exports only; never generated. | 8 | 23 | 968 | out:0 in:0 | 0 | 16 DB functions |
| `launch_campaigns` | launch: entity (inferred from name) | 17 | 1 | 104 | out:1 in:1 | 0 | 7 DB functions |
| `launch_recipients` | launch: entity (inferred from name) | 9 | 12 | 48 | out:2 in:0 | 0 | 4 DB functions |
| `ma_pack_codes` | ma: entity (inferred from name) | 8 | 0 | 16 | out:1 in:0 | 0 | 4 DB functions |
| `ma_rules` | ma: settings/config (inferred from name) | 8 | 2 | 48 | out:1 in:0 | 0 | 7 DB functions |
| `ma_scans` | ma: entity (inferred from name) | 18 | 0 | 72 | out:4 in:0 | 0 | 8 DB functions |
| `ma_settings` | ma: settings/config (inferred from name) | 7 | 2 | 32 | out:1 in:0 | 0 | 6 DB functions |
| `mgmt_brief_decisions` | mgmt: entity (inferred from name) | 6 | 0 | 16 | out:2 in:0 | 0 | 2 DB functions |
| `mgmt_briefs` | mgmt: entity (inferred from name) | 11 | 18 | 240 | out:0 in:1 | 0 | 3 DB functions |
| `mi_files` | Files of a marketing entry (bucket mkt-invoices): invoice, payment proof, return proof. Removed = hidden, never deleted. | 12 | 0 | 64 | out:2 in:0 | 0 | 4 DB functions |
| `mi_invoices` | Marketing invoices / sample entries charged to Techana or to a brand (claim status). Only through public.mi_* functions (private.rpl_can gate). | 36 | 0 | 96 | out:2 in:3 | 0 | 9 DB functions |
| `mi_log` | Who did what on a marketing entry. | 7 | 0 | 48 | out:0 in:0 | 0 | 2 DB functions |
| `mi_return_lines` | mi: line items (inferred from name) | 3 | 0 | 24 | out:2 in:0 | 0 | 4 DB functions |
| `mi_returns` | One arrival of returned units with the warehouse photo as proof. Void, never delete. | 10 | 0 | 48 | out:1 in:2 | 0 | 7 DB functions |
| `mi_units` | Units taken from our stock for marketing that the brand must give back (model + qty). | 7 | 0 | 64 | out:2 in:1 | 0 | 4 DB functions |
| `mis_settings` | Marketing identity: settings/config (inferred from name) | 5 | 0 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `mkt_publishers` | Marketing catalog: entity (inferred from name) | 4 | 1 | 32 | out:1 in:0 | 0 | 2 DB functions |
| `mkt_worklist` | Marketing catalog: entity (inferred from name) | 7 | 0 | 352 | out:1 in:0 | 0 | server-side only |
| `mnt_credit_batches` | Maintenance / RMA: entity (inferred from name) | 23 | 0 | 32 | out:1 in:1 | 0 | 10 DB functions |
| `mnt_credit_items` | Maintenance / RMA: line items (inferred from name) | 26 | 123 | 128 | out:4 in:0 | 0 | 18 DB functions |
| `mnt_credit_log` | Maintenance / RMA: event/audit log (inferred from name) | 10 | 124 | 120 | out:0 in:0 | 0 | 2 DB functions |
| `mnt_customer_aliases` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 14 | 0 | 2136 | out:2 in:0 | 0 | 14 DB functions |
| `mnt_import_batches` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 17 | 0 | 80 | out:0 in:1 | 0 | 9 DB functions |
| `mnt_import_rows` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 17 | 0 | 6728 | out:1 in:0 | 0 | 10 DB functions |
| `mnt_open_unlisted` | Maintenance / RMA: entity (inferred from name) | 12 | 0 | 48 | out:0 in:0 | 0 | 2 DB functions |
| `mnt_product_aliases` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 9 | 0 | 16 | out:1 in:0 | 0 | 3 DB functions |
| `mnt_report_access` | Maintenance / RMA: entity (inferred from name) | 10 | 0 | 48 | out:2 in:0 | 0 | 3 DB functions |
| `mnt_report_exports` | Maintenance / RMA: entity (inferred from name) | 6 | 0 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `mnt_settlement_methods` | Maintenance / RMA: entity (inferred from name) | 6 | 1 | 32 | out:1 in:0 | 0 | 4 DB functions |
| `mwi_candidates` | mwi: entity (inferred from name) | 22 | 422 | 592 | out:1 in:0 | 0 | 10 DB functions |
| `mwi_customers` | mwi: entity (inferred from name) | 27 | 573 | 672 | out:3 in:1 | 0 | 10 DB functions |
| `mwi_log` | mwi: event/audit log (inferred from name) | 7 | 20 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `mwi_owner_queue` | mwi: run/job record (inferred from name) | 13 | 19 | 5392 | out:1 in:0 | 0 | 4 DB functions |
| `mwi_runs` | mwi: run/job record (inferred from name) | 7 | 3865 | 1760 | out:0 in:0 | 0 | 3 DB functions |
| `mwi_settings` | mwi: settings/config (inferred from name) | 7 | 1 | 32 | out:0 in:0 | 0 | 5 DB functions |
| `na_announced` | na: entity (inferred from name) | 4 | 87 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `nc_categories_bak_20261031` | Notification center: snapshot/staging/backup copy (inferred from name) | 34 | 0 | 72 | out:0 in:0 | 0 | server-side only |
| `nc_departments_bak_20261031` | Notification center: snapshot/staging/backup copy (inferred from name) | 7 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `new_arrivals_settings` | new: settings/config (inferred from name) | 6 | 0 | 24 | out:0 in:0 | 0 | 3 DB functions |
| `of_money` | Offer sheets: entity (inferred from name) | 7 | 200 | 72 | out:1 in:0 | 0 | 4 DB functions |
| `of_settings` | Offer sheets: settings/config (inferred from name) | 17 | 0 | 32 | out:0 in:0 | 0 | 6 DB functions |
| `offsite_backup_alerts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 3 | 0 | 8 | out:0 in:0 | 0 | 1 DB functions |
| `offsite_backups` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 21 | 80 | out:0 in:0 | 0 | 5 DB functions |
| `oi_alias_history` | oi: event/audit log (inferred from name) | 6 | 9 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `oi_aliases` | oi: entity (inferred from name) | 14 | 9 | 72 | out:1 in:0 | 0 | 4 DB functions |
| `oi_events` | oi: event/audit log (inferred from name) | 7 | 30 | 96 | out:0 in:0 | 0 | 2 DB functions |
| `oi_settings` | oi: settings/config (inferred from name) | 4 | 0 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `opp_quality_history` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 4 | 3 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `opp_suppression_log` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 3433 | 776 | out:0 in:0 | 0 | 2 DB functions |
| `opp_type_stats` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 7 | 14 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `opp_wa_backup` | Opportunities: snapshot/staging/backup copy (inferred from name) | 3 | 1 | 32 | out:0 in:0 | 0 | server-side only |
| `opp_wa_events` | Opportunities: event/audit log (inferred from name) | 6 | 6 | 48 | out:0 in:0 | 0 | 4 DB functions |
| `ops_alerts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Written by the failure-alert triggers and the ops-watch job (release 20261031121500). | 8 | 47 | 88 | out:0 in:0 | 0 | 5 DB functions |
| `order_alerts_sent` | Orders: entity (inferred from name) | 3 | 5 | 24 | out:1 in:0 | 0 | 2 DB functions |
| `order_flow` | Orders: entity (inferred from name) | 5 | 1 | 32 | out:1 in:0 | 0 | 3 DB functions |
| `order_flow_log` | Orders: event/audit log (inferred from name) | 6 | 0 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `order_handoffs` | Orders: entity (inferred from name) | 7 | 0 | 16 | out:2 in:0 | 0 | 3 DB functions |
| `order_item_allocations` | Orders: entity (inferred from name) | 11 | 1 | 64 | out:0 in:0 | 0 | 2 DB functions |
| `order_tracking` | Orders: entity (inferred from name) | 11 | 0 | 16 | out:1 in:0 | 0 | 4 DB functions |
| `order_tracking_events` | Orders: event/audit log (inferred from name) | 8 | 0 | 32 | out:1 in:0 | 0 | 3 DB functions |
| `osc_audit_locations` | osc: entity (inferred from name) | 4 | 0 | 32 | out:2 in:0 | 0 | 8 DB functions |
| `osc_audits` | One office samples count per month (unique period). Hussam counts, management approves. | 33 | 0 | 64 | out:2 in:5 | 0 | 17 DB functions |
| `osc_events` | Append-only trail of every scan / quantity / photo / status change of an office count (client op ids). | 10 | 0 | 48 | out:0 in:0 | 0 | 10 DB functions |
| `osc_lines` | osc: line items (inferred from name) | 32 | 0 | 64 | out:5 in:0 | 0 | 11 DB functions |
| `osc_locations` | osc: entity (inferred from name) | 7 | 7 | 48 | out:0 in:6 | 0 | 12 DB functions |
| `osc_movements` | Append-only office sample movements (filming, loans, returns, location moves). | 15 | 0 | 24 | out:5 in:1 | 0 | 5 DB functions |
| `osc_pack_codes` | osc: entity (inferred from name) | 9 | 0 | 16 | out:1 in:0 | 0 | 4 DB functions |
| `osc_samples` | Office samples register (approved monthly counts). Separate from ERP / sellable / warehouse / maintenance stock. Only through public.osc_* functions. | 19 | 0 | 64 | out:2 in:2 | 0 | 11 DB functions |
| `osc_settings` | osc: settings/config (inferred from name) | 14 | 1 | 32 | out:0 in:0 | 0 | 8 DB functions |
| `osc_snapshots` | Append-only copies of a count as submitted / approved / reopened. Never edited. | 6 | 0 | 64 | out:1 in:0 | 0 | 4 DB functions |
| `pag_accepted` | pag: entity (inferred from name) | 10 | 0 | 24 | out:1 in:0 | 0 | 2 DB functions |
| `pag_baseline` | pag: entity (inferred from name) | 12 | 1356 | 480 | out:0 in:0 | 0 | 2 DB functions |
| `pag_batches` | pag: entity (inferred from name) | 17 | 34 | 72 | out:0 in:2 | 0 | 6 DB functions |
| `pag_cases` | pag: entity (inferred from name) | 43 | 47 | 304 | out:1 in:2 | 0 | 16 DB functions |
| `pag_events` | pag: event/audit log (inferred from name) | 8 | 75 | 112 | out:2 in:0 | 0 | 2 DB functions |
| `pag_settings` | pag: settings/config (inferred from name) | 4 | 1 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `partner_store_claims` | Partner OS (customer portal): entity (inferred from name) | 10 | 0 | 24 | out:2 in:0 | 0 | 5 DB functions |
| `partner_store_links` | Partner OS (customer portal): entity (inferred from name) | 15 | 0 | 24 | out:2 in:0 | 0 | 11 DB functions |
| `partner_store_pending` | Partner OS (customer portal): entity (inferred from name) | 9 | 0 | 16 | out:0 in:0 | 0 | 6 DB functions |
| `payment_behavior_settings` | Payments: settings/config (inferred from name) | 16 | 0 | 32 | out:0 in:0 | 0 | 5 DB functions |
| `payment_plan_watch` | Payments: entity (inferred from name) | 12 | 0 | 64 | out:1 in:0 | 0 | 4 DB functions |
| `pe_secret` | Promote & earn: entity (inferred from name) | 2 | 1 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `pi_errors` | Product identity: entity (inferred from name) | 5 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `pn_credit_seen` | pn: entity (inferred from name) | 3 | 197 | 80 | out:1 in:0 | 0 | 2 DB functions |
| `pn_customer_settings` | pn: settings/config (inferred from name) | 6 | 0 | 16 | out:2 in:0 | 0 | 2 DB functions |
| `pn_digests` | pn: entity (inferred from name) | 4 | 94 | 64 | out:0 in:0 | 0 | 1 DB functions |
| `pn_events` | pn: event/audit log (inferred from name) | 10 | 439 | 216 | out:0 in:0 | 0 | 6 DB functions |
| `pn_exceptions` | pn: entity (inferred from name) | 20 | 0 | 48 | out:3 in:0 | 0 | 9 DB functions |
| `pn_import_batches` | pn: entity (inferred from name) | 8 | 0 | 32 | out:1 in:2 | 0 | 3 DB functions |
| `pn_name_aliases` | pn: entity (inferred from name) | 9 | 0 | 64 | out:2 in:0 | 0 | 3 DB functions |
| `pn_notes` | pn: entity (inferred from name) | 29 | 0 | 120 | out:4 in:3 | 0 | 12 DB functions |
| `pn_raise_requests` | pn: entity (inferred from name) | 19 | 1 | 48 | out:4 in:0 | 0 | 10 DB functions |
| `pn_settings` | pn: settings/config (inferred from name) | 14 | 0 | 32 | out:2 in:0 | 0 | 13 DB functions |
| `pn_staging` | pn: snapshot/staging/backup copy (inferred from name) | 29 | 0 | 224 | out:5 in:0 | 0 | 8 DB functions |
| `pn_state` | pn: entity (inferred from name) | 9 | 606 | 136 | out:1 in:0 | 0 | 1 DB functions |
| `portal_health_runs` | Partner OS (customer portal): run/job record (inferred from name) | 8 | 314 | 88 | out:0 in:0 | 0 | 2 DB functions |
| `price_check_recipients` | price: entity (inferred from name) | 3 | 2 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `price_check_runs` | price: run/job record (inferred from name) | 11 | 2 | 48 | out:0 in:0 | 0 | 4 DB functions |
| `product_barcodes` | Products: entity (inferred from name) | 11 | 0 | 120 | out:1 in:0 | 0 | 13 DB functions |
| `product_merge_moves` | Products: entity (inferred from name) | 6 | 0 | 120 | out:0 in:0 | 0 | 2 DB functions |
| `product_merges` | Products: entity (inferred from name) | 5 | 0 | 48 | out:2 in:0 | 0 | 27 DB functions |
| `product_primary` | Products: entity (inferred from name) | 4 | 0 | 16 | out:2 in:0 | 0 | 4 DB functions |
| `product_stock_parts` | Products: entity (inferred from name) | 7 | 0 | 64 | out:0 in:0 | 0 | 5 DB functions |
| `ps_rows` | ps: snapshot/staging/backup copy (inferred from name) | 13 | 1303 | 360 | out:2 in:0 | 0 | 2 DB functions |
| `ps_studies` | ps: entity (inferred from name) | 11 | 14 | 88 | out:0 in:1 | 0 | 2 DB functions |
| `pur_ai_notes` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `pur_orders` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 19 | 0 | 16 | out:0 in:0 | 0 | 3 DB functions |
| `pur_receipt_batches` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 6 | 0 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `pur_receipt_lines` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 20 | 0 | 1008 | out:0 in:0 | 0 | 10 DB functions |
| `pur_restock_eta` | pur: entity (inferred from name) | 6 | 0 | 16 | out:2 in:0 | 0 | 4 DB functions |
| `pur_supplier_accounts` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 10 | 123 | 112 | out:0 in:0 | 0 | 5 DB functions |
| `pur_supplier_payments` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 17 | 155 | 128 | out:0 in:0 | 0 | 3 DB functions |
| `pur_sync_runs` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 13 | 1333 | 336 | out:0 in:0 | 0 | 3 DB functions |
| `pur_viewers` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 3 | 0 | 32 | out:1 in:0 | 0 | 4 DB functions |
| `push_sent` | Web push: entity (inferred from name) | 4 | 7 | 48 | out:0 in:0 | 0 | 1 DB functions |
| `pv_cost_history` | pv: event/audit log (inferred from name) | 3 | 0 | 248 | out:0 in:0 | 0 | 3 DB functions |
| `pv_meta` | pv: entity (inferred from name) | 5 | 0 | 32 | out:0 in:0 | 0 | 5 DB functions |
| `pv_reports` | pv: entity (inferred from name) | 5 | 1 | 152 | out:0 in:0 | 0 | 4 DB functions |
| `pv_stock` | pv: entity (inferred from name) | 6 | 0 | 192 | out:0 in:0 | 0 | 2 DB functions |
| `pva_run_tokens` | Video agent: entity (inferred from name) | 3 | 2 | 32 | out:1 in:0 | 0 | 2 DB functions |
| `pva_settings` | Video agent: settings/config (inferred from name) | 10 | 0 | 32 | out:0 in:0 | 0 | 5 DB functions |
| `px_conversations` | px: entity (inferred from name) | 10 | 0 | 32 | out:3 in:2 | 0 | 12 DB functions |
| `px_escalations` | px: entity (inferred from name) | 17 | 0 | 40 | out:4 in:0 | 0 | 5 DB functions |
| `px_feedback` | px: entity (inferred from name) | 15 | 0 | 32 | out:3 in:0 | 0 | 5 DB functions |
| `px_knowledge` | px: entity (inferred from name) | 18 | 0 | 40 | out:0 in:1 | 0 | 5 DB functions |
| `px_knowledge_history` | px: event/audit log (inferred from name) | 9 | 0 | 24 | out:1 in:0 | 0 | 3 DB functions |
| `px_messages` | px: entity (inferred from name) | 15 | 0 | 32 | out:2 in:1 | 0 | 7 DB functions |
| `px_settings` | px: settings/config (inferred from name) | 5 | 1 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `rb_adjustments` | Manual rebate eligibility change for one product on one document; original status kept; management approval above rb_settings.adjust_auto_limit. | 17 | 0 | 80 | out:0 in:0 | 0 | 5 DB functions |
| `rb_log` | Rebate audit trail (append only). | 8 | 0 | 48 | out:0 in:0 | 0 | 2 DB functions |
| `rb_program_versions` | rb: entity (inferred from name) | 9 | 0 | 48 | out:1 in:0 | 0 | 4 DB functions |
| `rb_programs` | Yearly rebate agreement per group customer (target, VAT / paid basis, rebate % or tiers). Only through public.rb_* (private.rpl_can). | 23 | 0 | 64 | out:1 in:1 | 0 | 7 DB functions |
| `rb_promo_decisions` | Rebate decision per promotion (offer / customer promo rule), versioned by applies_from. Pricing stays in partner_offers / cp_rules. | 15 | 0 | 80 | out:0 in:0 | 0 | 6 DB functions |
| `rb_settings` | rb: settings/config (inferred from name) | 4 | 4 | 32 | out:0 in:0 | 0 | 4 DB functions |
| `rcpt_events` | rcpt: event/audit log (inferred from name) | 7 | 0 | 64 | out:0 in:0 | 0 | 3 DB functions |
| `rcpt_payer_map` | rcpt: entity (inferred from name) | 13 | 0 | 64 | out:1 in:0 | 0 | 4 DB functions |
| `rcpt_reads` | rcpt: entity (inferred from name) | 24 | 1 | 96 | out:1 in:0 | 0 | 10 DB functions |
| `receivables_history` | Open items that dropped off a Brains SOA snapshot (paid/closed). Kept for audit; not read by the app. | 20 | 0 | 16 | out:0 in:0 | 0 | server-side only |
| `reel_drive_job_tokens` | Reels: entity (inferred from name) | 3 | 0 | 48 | out:1 in:0 | 0 | 3 DB functions |
| `release_fn_backup` | Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never expose | 4 | 10 | 192 | out:0 in:0 | 0 | server-side only |
| `request_approvers` | request: entity (inferred from name) | 3 | 0 | 32 | out:1 in:0 | 0 | 6 DB functions |
| `rpl_batches` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 11 | 0 | 24 | out:0 in:2 | 0 | 9 DB functions |
| `rpl_items` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 17 | 0 | 40 | out:4 in:0 | 0 | 8 DB functions |
| `rpl_log` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 8 | 0 | 24 | out:0 in:0 | 0 | 2 DB functions |
| `sales_adjustments_log` | Sales facts & summaries: event/audit log (inferred from name) | 9 | 0 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `shp_extra` | shp: entity (inferred from name) | 11 | 0 | 24 | out:1 in:0 | 0 | 2 DB functions |
| `shp_track` | «حالة الشحنات»: latest state of each airway bill (any courier); written by shp_job (courier API) or shp_set_manual (release 20270403090000) | 18 | 86 | 112 | out:0 in:0 | 0 | 4 DB functions |
| `shp_track_events` | shp: event/audit log (inferred from name) | 9 | 552 | 312 | out:0 in:0 | 0 | 3 DB functions |
| `si_bundle_pricing` | Seasonal intelligence: entity (inferred from name) | 6 | 0 | 48 | out:1 in:0 | 0 | 4 DB functions |
| `si_bundle_pricing_log` | Seasonal intelligence: event/audit log (inferred from name) | 7 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `si_finance_viewers` | Seasonal intelligence: entity (inferred from name) | 3 | 0 | 32 | out:1 in:0 | 0 | 14 DB functions |
| `si_finding_price` | Seasonal intelligence: entity (inferred from name) | 5 | 3 | 64 | out:1 in:0 | 0 | 6 DB functions |
| `si_job_log` | Seasonal intelligence: event/audit log (inferred from name) | 4 | 403 | 88 | out:0 in:0 | 0 | 5 DB functions |
| `si_notify_log` | Seasonal intelligence: event/audit log (inferred from name) | 3 | 19 | 64 | out:0 in:0 | 0 | 3 DB functions |
| `si_opportunity_finance` | Seasonal intelligence: entity (inferred from name) | 6 | 0 | 16 | out:1 in:0 | 0 | 3 DB functions |
| `si_settings` | Seasonal intelligence: settings/config (inferred from name) | 2 | 0 | 32 | out:0 in:0 | 0 | 10 DB functions |
| `signup_allowlist` | signup: entity (inferred from name) | 3 | 2 | 48 | out:0 in:0 | 0 | 1 DB functions |
| `smsa_jobs` | smsa: run/job record (inferred from name) | 20 | 0 | 40 | out:3 in:0 | 0 | 4 DB functions |
| `smsa_settings` | smsa: settings/config (inferred from name) | 24 | 0 | 32 | out:0 in:0 | 0 | 13 DB functions |
| `sn_corrections` | sn: entity (inferred from name) | 8 | 0 | 16 | out:1 in:0 | 0 | 2 DB functions |
| `sn_events` | sn: event/audit log (inferred from name) | 17 | 169 | 120 | out:1 in:0 | 0 | 4 DB functions |
| `sn_exceptions` | sn: entity (inferred from name) | 15 | 0 | 32 | out:1 in:0 | 0 | 7 DB functions |
| `sn_expected` | sn: entity (inferred from name) | 10 | 0 | 16 | out:3 in:0 | 0 | 4 DB functions |
| `sn_links` | sn: entity (inferred from name) | 13 | 272 | 192 | out:2 in:0 | 0 | 5 DB functions |
| `sn_patterns` | sn: entity (inferred from name) | 19 | 0 | 32 | out:1 in:0 | 0 | 8 DB functions |
| `sn_policy` | sn: entity (inferred from name) | 8 | 91 | 96 | out:1 in:0 | 0 | 10 DB functions |
| `sn_rma` | sn: entity (inferred from name) | 13 | 0 | 24 | out:0 in:1 | 0 | 6 DB functions |
| `sn_rma_items` | sn: line items (inferred from name) | 9 | 0 | 24 | out:3 in:0 | 0 | 6 DB functions |
| `sn_scans` | sn: entity (inferred from name) | 17 | 0 | 40 | out:1 in:0 | 0 | 8 DB functions |
| `sn_session_lines` | sn: line items (inferred from name) | 4 | 0 | 16 | out:2 in:0 | 0 | 6 DB functions |
| `sn_sessions` | sn: entity (inferred from name) | 19 | 0 | 40 | out:1 in:6 | 0 | 11 DB functions |
| `sn_sync_state` | sn: entity (inferred from name) | 4 | 1 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `sn_units` | sn: entity (inferred from name) | 33 | 168 | 208 | out:3 in:8 | 0 | 30 DB functions |
| `soa_ledger` | Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17. | 15 | 0 | 4240 | out:1 in:0 | 0 | 7 DB functions |
| `soa_stage` | soa: entity (inferred from name) | 4 | 0 | 96 | out:0 in:0 | 0 | server-side only |
| `sol_alerts` | Smart order links: entity (inferred from name) | 5 | 2 | 32 | out:1 in:0 | 0 | 1 DB functions |
| `sol_link_tokens` | Smart order links: entity (inferred from name) | 2 | 3 | 32 | out:1 in:0 | 0 | 4 DB functions |
| `sol_rate` | Smart order links: entity (inferred from name) | 3 | 5 | 32 | out:0 in:0 | 0 | 1 DB functions |
| `sol_settings` | Smart order links: settings/config (inferred from name) | 11 | 1 | 32 | out:0 in:0 | 0 | 9 DB functions |
| `sol_verified` | Smart order links: entity (inferred from name) | 5 | 0 | 16 | out:1 in:0 | 0 | 4 DB functions |
| `sr_checks` | Social rewards: entity (inferred from name) | 6 | 0 | 16 | out:1 in:0 | 0 | 3 DB functions |
| `stock_mail_runs` | stock: run/job record (inferred from name) | 18 | 35 | 104 | out:0 in:0 | 0 | 6 DB functions |
| `stock_mail_settings` | stock: settings/config (inferred from name) | 8 | 1 | 32 | out:0 in:0 | 0 | 10 DB functions |
| `transfer_reco_items` | transfer: line items (inferred from name) | 23 | 1096 | 480 | out:0 in:0 | 0 | 1 DB functions |
| `transfer_reco_mail` | transfer: entity (inferred from name) | 13 | 1 | 32 | out:0 in:0 | 0 | 2 DB functions |
| `wa_ai_access` | WhatsApp: entity (inferred from name) | 5 | 1 | 48 | out:0 in:0 | 0 | 2 DB functions |
| `wa_ai_audit` | WhatsApp: event/audit log (inferred from name) | 9 | 7 | 64 | out:0 in:0 | 0 | 3 DB functions |
| `wa_ai_campaigns` | WhatsApp: entity (inferred from name) | 17 | 0 | 32 | out:0 in:1 | 0 | 14 DB functions |
| `wa_ai_contacts` | WhatsApp: entity (inferred from name) | 18 | 0 | 56 | out:1 in:5 | 0 | 29 DB functions |
| `wa_ai_dropped` | WhatsApp: entity (inferred from name) | 3 | 0 | 16 | out:0 in:0 | 0 | 3 DB functions |
| `wa_ai_facts` | WhatsApp: entity (inferred from name) | 5 | 0 | 16 | out:2 in:0 | 0 | 2 DB functions |
| `wa_ai_followups` | WhatsApp: entity (inferred from name) | 18 | 0 | 48 | out:4 in:0 | 0 | 7 DB functions |
| `wa_ai_messages` | WhatsApp: entity (inferred from name) | 17 | 0 | 72 | out:1 in:3 | 0 | 18 DB functions |
| `wa_ai_recipients` | WhatsApp: entity (inferred from name) | 16 | 0 | 80 | out:3 in:0 | 0 | 14 DB functions |
| `wa_ai_settings` | WhatsApp: settings/config (inferred from name) | 21 | 1 | 32 | out:0 in:0 | 0 | 12 DB functions |
| `wa_ai_signals` | WhatsApp: entity (inferred from name) | 14 | 0 | 32 | out:2 in:1 | 0 | 9 DB functions |
| `wl_balances` | wl: entity (inferred from name) | 8 | 860 | 360 | out:2 in:0 | 0 | 29 DB functions |
| `wl_count_lines` | wl: line items (inferred from name) | 13 | 0 | 48 | out:2 in:0 | 0 | 3 DB functions |
| `wl_counts` | wl: entity (inferred from name) | 14 | 59 | 136 | out:1 in:1 | 0 | 12 DB functions |
| `wl_errors` | wl: entity (inferred from name) | 5 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `wl_import_rows` | wl: snapshot/staging/backup copy (inferred from name) | 20 | 1352 | 2432 | out:3 in:0 | 0 | 8 DB functions |
| `wl_imports` | wl: entity (inferred from name) | 10 | 1 | 32 | out:0 in:1 | 0 | 10 DB functions |
| `wl_issues` | wl: entity (inferred from name) | 18 | 0 | 48 | out:2 in:0 | 0 | 11 DB functions |
| `wl_legacy_map` | wl: entity (inferred from name) | 15 | 91 | 80 | out:1 in:0 | 0 | 4 DB functions |
| `wl_locations` | wl: entity (inferred from name) | 20 | 64 | 104 | out:0 in:10 | 0 | 41 DB functions |
| `wl_moves` | wl: entity (inferred from name) | 19 | 860 | 1064 | out:4 in:1 | 0 | 10 DB functions |
| `wl_picks` | wl: entity (inferred from name) | 12 | 0 | 40 | out:2 in:0 | 0 | 13 DB functions |
| `wl_staff` | wl: entity (inferred from name) | 8 | 1 | 48 | out:0 in:0 | 0 | 4 DB functions |
| `wl_unknown_answers` | wl: entity (inferred from name) | 9 | 0 | 16 | out:0 in:0 | 0 | 2 DB functions |
| `wl_wh_answers` | wl: entity (inferred from name) | 14 | 0 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `wr_items` | Claimable maintenance cases in a claim pack. Only through public.wr_* functions. | 27 | 1063 | 728 | out:3 in:0 | 0 | 11 DB functions |
| `wr_log` | Who did what on a claim pack. | 8 | 28 | 48 | out:0 in:0 | 0 | 2 DB functions |
| `wr_packs` | Supplier warranty claim packs (one per brand per month). Only through public.wr_* functions (private.rpl_can gate). | 17 | 14 | 64 | out:1 in:2 | 0 | 11 DB functions |
| `wr_recoveries` | What a supplier paid back for a claim pack (credit note, units, cash, offset). Void, never delete. | 14 | 0 | 24 | out:1 in:0 | 0 | 6 DB functions |
| `wtb_abdullah_added` | wtb: entity (inferred from name) | 2 | 12 | 32 | out:0 in:0 | 0 | server-side only |
| `wtb_abdullah_backup` | wtb: snapshot/staging/backup copy (inferred from name) | 7 | 11 | 32 | out:0 in:0 | 0 | server-side only |
| `wtb_advertisers` | wtb: entity (inferred from name) | 10 | 0 | 24 | out:1 in:2 | 0 | 7 DB functions |
| `wtb_audit` | wtb: event/audit log (inferred from name) | 8 | 653 | 784 | out:0 in:0 | 0 | 2 DB functions |
| `wtb_auto_customers` | wtb: entity (inferred from name) | 12 | 29 | 64 | out:3 in:0 | 0 | 3 DB functions |
| `wtb_auto_runs` | wtb: run/job record (inferred from name) | 14 | 27 | 96 | out:0 in:0 | 0 | 2 DB functions |
| `wtb_boost2_backup` | wtb: snapshot/staging/backup copy (inferred from name) | 2 | 42 | 24 | out:0 in:0 | 0 | server-side only |
| `wtb_boost_backup` | wtb: snapshot/staging/backup copy (inferred from name) | 2 | 40 | 24 | out:0 in:0 | 0 | server-side only |
| `wtb_branch_models` | wtb: entity (inferred from name) | 9 | 289 | 168 | out:2 in:0 | 0 | 7 DB functions |
| `wtb_branches` | wtb: entity (inferred from name) | 30 | 80 | 152 | out:2 in:4 | 0 | 17 DB functions |
| `wtb_campaigns` | wtb: entity (inferred from name) | 10 | 1 | 48 | out:1 in:3 | 0 | 6 DB functions |
| `wtb_events` | wtb: event/audit log (inferred from name) | 22 | 608 | 360 | out:5 in:0 | 0 | 6 DB functions |
| `wtb_google_info` | wtb: entity (inferred from name) | 18 | 80 | 120 | out:1 in:0 | 0 | 6 DB functions |
| `wtb_google_probe` | wtb: entity (inferred from name) | 2 | 1 | 24 | out:0 in:0 | 0 | 1 DB functions |
| `wtb_google_runs` | wtb: run/job record (inferred from name) | 6 | 6 | 32 | out:0 in:0 | 0 | 5 DB functions |
| `wtb_google_usage` | wtb: entity (inferred from name) | 2 | 2 | 56 | out:0 in:0 | 0 | 2 DB functions |
| `wtb_model_content` | wtb: entity (inferred from name) | 12 | 4 | 136 | out:1 in:0 | 0 | 4 DB functions |
| `wtb_page_models` | wtb: entity (inferred from name) | 7 | 4 | 48 | out:2 in:0 | 0 | 9 DB functions |
| `wtb_pages` | wtb: entity (inferred from name) | 11 | 1 | 48 | out:1 in:4 | 0 | 13 DB functions |
| `wtb_pins_backup` | wtb: snapshot/staging/backup copy (inferred from name) | 6 | 26 | 32 | out:0 in:0 | 0 | server-side only |
| `wtb_sales` | wtb: entity (inferred from name) | 19 | 0 | 24 | out:5 in:0 | 0 | 6 DB functions |
| `wtb_settings` | wtb: settings/config (inferred from name) | 6 | 1 | 24 | out:0 in:0 | 0 | 4 DB functions |
| `wtb_store_links` | wtb: entity (inferred from name) | 8 | 40 | 32 | out:2 in:0 | 0 | 4 DB functions |
| `wtb_stores` | wtb: entity (inferred from name) | 14 | 11 | 32 | out:1 in:4 | 0 | 7 DB functions |
| `xs_candidates` | xs: entity (inferred from name) | 11 | 826 | 576 | out:2 in:0 | 0 | 5 DB functions |
| `xs_cust_pairs` | xs: entity (inferred from name) | 5 | 6902 | 2088 | out:0 in:0 | 0 | 2 DB functions |
| `xs_cust_products` | xs: entity (inferred from name) | 7 | 8759 | 2576 | out:0 in:0 | 0 | 2 DB functions |
| `xs_events` | xs: event/audit log (inferred from name) | 17 | 41 | 80 | out:0 in:0 | 0 | 4 DB functions |
| `xs_facets` | xs: entity (inferred from name) | 10 | 2355 | 784 | out:1 in:0 | 0 | 6 DB functions |
| `xs_gaps` | xs: entity (inferred from name) | 11 | 32 | 80 | out:0 in:0 | 0 | 3 DB functions |
| `xs_product_stats` | xs: entity (inferred from name) | 4 | 1041 | 264 | out:0 in:0 | 0 | 2 DB functions |
| `xs_rules` | xs: settings/config (inferred from name) | 12 | 10 | 48 | out:0 in:0 | 0 | 5 DB functions |
| `xs_settings` | xs: settings/config (inferred from name) | 5 | 22 | 32 | out:0 in:0 | 0 | 3 DB functions |
| `zz_dlv_dryrun` | zz: entity (inferred from name) | 2 | 0 | 120 | out:0 in:0 | 0 | server-side only |
