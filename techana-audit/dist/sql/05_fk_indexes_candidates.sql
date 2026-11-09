-- Candidate covering indexes for foreign-key columns on public tables with >= 500 live rows (from the 2026-11-09 catalog; advisor lint unindexed_foreign_keys).
-- PROPOSAL: create CONCURRENTLY, outside peak hours, one at a time; verify with pg_stat_user_indexes after 30 days and drop any that stay unused.
create index concurrently if not exists mnt_cases_unit_id_idx on public.mnt_cases (unit_id);  -- 11160 rows, FK -> public.mnt_units
create index concurrently if not exists mnt_cases_salesperson_id_idx on public.mnt_cases (salesperson_id);  -- 11160 rows, FK -> public.salespeople
create index concurrently if not exists mnt_cases_receipt_id_idx on public.mnt_cases (receipt_id);  -- 11160 rows, FK -> public.mnt_receipts
create index concurrently if not exists mnt_cases_product_id_idx on public.mnt_cases (product_id);  -- 11160 rows, FK -> public.products
create index concurrently if not exists mnt_cases_fault_code_idx on public.mnt_cases (fault_code);  -- 11160 rows, FK -> public.mnt_fault_codes
create index concurrently if not exists mnt_cases_assigned_tech_idx on public.mnt_cases (assigned_tech);  -- 11160 rows, FK -> public.ops_staff
create index concurrently if not exists dv_candidates_last_run_idx on public.dv_candidates (last_run);  -- 10359 rows, FK -> public.dv_discovery_runs
create index concurrently if not exists dv_candidates_first_run_idx on public.dv_candidates (first_run);  -- 10359 rows, FK -> public.dv_discovery_runs
create index concurrently if not exists dv_candidates_dup_of_idx on public.dv_candidates (dup_of);  -- 10359 rows, FK -> public.dv_candidates
create index concurrently if not exists dv_candidates_display_video_id_idx on public.dv_candidates (display_video_id);  -- 10359 rows, FK -> public.display_videos
create index concurrently if not exists wa_outbox_salesperson_id_idx on public.wa_outbox (salesperson_id);  -- 5195 rows, FK -> public.salespeople
create index concurrently if not exists wa_outbox_approval_id_idx on public.wa_outbox (approval_id);  -- 5195 rows, FK -> public.ai_approvals
create index concurrently if not exists pi_source_log_product_id_idx on public.pi_source_log (product_id);  -- 4361 rows, FK -> public.products
create index concurrently if not exists pi_source_log_item_id_idx on public.pi_source_log (item_id);  -- 4361 rows, FK -> public.pi_run_items
create index concurrently if not exists hh_leads_quotation_id_idx on public.hh_leads (quotation_id);  -- 3543 rows, FK -> public.quotations
create index concurrently if not exists hh_leads_possible_duplicate_of_idx on public.hh_leads (possible_duplicate_of);  -- 3543 rows, FK -> public.hh_leads
create index concurrently if not exists hh_leads_parent_id_idx on public.hh_leads (parent_id);  -- 3543 rows, FK -> public.hh_leads
create index concurrently if not exists hh_leads_owner_hint_salesperson_id_idx on public.hh_leads (owner_hint_salesperson_id);  -- 3543 rows, FK -> public.salespeople
create index concurrently if not exists hh_leads_existing_customer_id_idx on public.hh_leads (existing_customer_id);  -- 3543 rows, FK -> public.customers
create index concurrently if not exists hh_leads_duplicate_of_idx on public.hh_leads (duplicate_of);  -- 3543 rows, FK -> public.hh_leads
create index concurrently if not exists hh_leads_customer_match_candidate_id_idx on public.hh_leads (customer_match_candidate_id);  -- 3543 rows, FK -> public.customers
create index concurrently if not exists hh_leads_converted_customer_id_idx on public.hh_leads (converted_customer_id);  -- 3543 rows, FK -> public.customers
create index concurrently if not exists hh_leads_converted_by_idx on public.hh_leads (converted_by);  -- 3543 rows, FK -> public.salespeople
create index concurrently if not exists hh_leads_category_code_idx on public.hh_leads (category_code);  -- 3543 rows, FK -> public.hh_categories
create index concurrently if not exists hh_leads_assigned_by_idx on public.hh_leads (assigned_by);  -- 3543 rows, FK -> public.salespeople
create index concurrently if not exists customer_field_sources_field_idx on public.customer_field_sources (field);  -- 3095 rows, FK -> private.cdq_fields
create index concurrently if not exists ai_activity_log_run_id_idx on public.ai_activity_log (run_id);  -- 2179 rows, FK -> public.ai_agent_runs
create index concurrently if not exists mnt_movements_to_location_idx on public.mnt_movements (to_location);  -- 1850 rows, FK -> public.mnt_locations
create index concurrently if not exists mnt_movements_to_custodian_idx on public.mnt_movements (to_custodian);  -- 1850 rows, FK -> public.ops_staff
create index concurrently if not exists mnt_movements_reverses_idx on public.mnt_movements (reverses);  -- 1850 rows, FK -> public.mnt_movements
create index concurrently if not exists mnt_movements_from_location_idx on public.mnt_movements (from_location);  -- 1850 rows, FK -> public.mnt_locations
create index concurrently if not exists mnt_movements_from_custodian_idx on public.mnt_movements (from_custodian);  -- 1850 rows, FK -> public.ops_staff
create index concurrently if not exists partner_events_token_id_idx on public.partner_events (token_id);  -- 1691 rows, FK -> public.partner_portal_tokens
create index concurrently if not exists partner_events_partner_user_id_idx on public.partner_events (partner_user_id);  -- 1691 rows, FK -> public.partner_users
create index concurrently if not exists mkt_reviews_item_id_idx on public.mkt_reviews (item_id);  -- 1477 rows, FK -> public.mkt_items
create index concurrently if not exists mkt_reviews_asset_id_idx on public.mkt_reviews (asset_id);  -- 1477 rows, FK -> public.mkt_assets
create index concurrently if not exists ai_findings_salesperson_id_idx on public.ai_findings (salesperson_id);  -- 1170 rows, FK -> public.salespeople
create index concurrently if not exists ai_findings_product_id_idx on public.ai_findings (product_id);  -- 1170 rows, FK -> public.products
create index concurrently if not exists mnt_units_tested_by_idx on public.mnt_units (tested_by);  -- 1097 rows, FK -> public.ops_staff
create index concurrently if not exists mnt_units_product_id_idx on public.mnt_units (product_id);  -- 1097 rows, FK -> public.products
create index concurrently if not exists mnt_units_original_customer_id_idx on public.mnt_units (original_customer_id);  -- 1097 rows, FK -> public.customers
create index concurrently if not exists mnt_units_location_id_idx on public.mnt_units (location_id);  -- 1097 rows, FK -> public.mnt_locations
create index concurrently if not exists mnt_units_customer_id_idx on public.mnt_units (customer_id);  -- 1097 rows, FK -> public.customers
create index concurrently if not exists mnt_units_custodian_id_idx on public.mnt_units (custodian_id);  -- 1097 rows, FK -> public.ops_staff
create index concurrently if not exists pi_run_items_product_id_idx on public.pi_run_items (product_id);  -- 930 rows, FK -> public.products
create index concurrently if not exists ai_approvals_finding_id_idx on public.ai_approvals (finding_id);  -- 696 rows, FK -> public.ai_findings
create index concurrently if not exists mnt_risk_alerts_unit_id_idx on public.mnt_risk_alerts (unit_id);  -- 686 rows, FK -> public.mnt_units
create index concurrently if not exists mnt_risk_alerts_rule_code_idx on public.mnt_risk_alerts (rule_code);  -- 686 rows, FK -> public.mnt_risk_rules
create index concurrently if not exists mnt_risk_alerts_case_id_idx on public.mnt_risk_alerts (case_id);  -- 686 rows, FK -> public.mnt_cases
create index concurrently if not exists dsn_designs_run_id_idx on public.dsn_designs (run_id);  -- 685 rows, FK -> public.dsn_runs
create index concurrently if not exists dsn_designs_format_idx on public.dsn_designs (format);  -- 685 rows, FK -> public.dsn_formats
create index concurrently if not exists customers_created_by_idx on public.customers (created_by);  -- 625 rows, FK -> public.salespeople
create index concurrently if not exists display_videos_product_id_idx on public.display_videos (product_id);  -- 596 rows, FK -> public.products
create index concurrently if not exists product_reel_events_token_id_idx on public.product_reel_events (token_id);  -- 562 rows, FK -> public.partner_portal_tokens

-- Unique constraints that are missing today (apply only AFTER the duplicate groups are merged, see report 08 §5):
-- create unique index concurrently products_sku_norm_uq on public.products (upper(regexp_replace(sku, [^0-9A-Za-z], , ''g'')));
-- create unique index concurrently products_barcode_uq on public.products (barcode) where nullif(trim(barcode), ) is not null;
-- create unique index concurrently partner_ai_summaries_customer_uq on public.partner_ai_summaries (customer_id);

-- Missing foreign keys (NOT VALID first, VALIDATE later):
alter table public.sales_live_lines add constraint sales_live_lines_customer_id_fkey foreign key (customer_id) references public.customers(id) on delete set null not valid;  -- then: alter table public.sales_live_lines validate constraint sales_live_lines_customer_id_fkey;
alter table public.sales_live_lines add constraint sales_live_lines_product_id_fkey foreign key (product_id) references public.products(id) on delete set null not valid;  -- then: alter table public.sales_live_lines validate constraint sales_live_lines_product_id_fkey;
alter table public.dsn_designs add constraint dsn_designs_product_id_fkey foreign key (product_id) references public.products(id) on delete set null not valid;  -- then: alter table public.dsn_designs validate constraint dsn_designs_product_id_fkey;
alter table public.partner_points_ledger add constraint partner_points_ledger_product_id_fkey foreign key (product_id) references public.products(id) on delete set null not valid;  -- then: alter table public.partner_points_ledger validate constraint partner_points_ledger_product_id_fkey;
alter table public.order_approval_audit add constraint order_approval_audit_order_id_fkey foreign key (order_id) references public.orders(id) on delete set null not valid;  -- then: alter table public.order_approval_audit validate constraint order_approval_audit_order_id_fkey;
alter table public.order_approval_audit add constraint order_approval_audit_customer_id_fkey foreign key (customer_id) references public.customers(id) on delete set null not valid;  -- then: alter table public.order_approval_audit validate constraint order_approval_audit_customer_id_fkey;
alter table public.order_approval_audit add constraint order_approval_audit_salesperson_id_fkey foreign key (salesperson_id) references public.salespeople(id) on delete set null not valid;  -- then: alter table public.order_approval_audit validate constraint order_approval_audit_salesperson_id_fkey;
alter table public.collection_reminders add constraint collection_reminders_customer_id_fkey foreign key (customer_id) references public.customers(id) on delete set null not valid;  -- then: alter table public.collection_reminders validate constraint collection_reminders_customer_id_fkey;
alter table public.opp_message_drafts add constraint opp_message_drafts_customer_id_fkey foreign key (customer_id) references public.customers(id) on delete set null not valid;  -- then: alter table public.opp_message_drafts validate constraint opp_message_drafts_customer_id_fkey;
alter table public.opp_message_drafts add constraint opp_message_drafts_product_id_fkey foreign key (product_id) references public.products(id) on delete set null not valid;  -- then: alter table public.opp_message_drafts validate constraint opp_message_drafts_product_id_fkey;
alter table public.md_sales_lines add constraint md_sales_lines_salesperson_id_fkey foreign key (salesperson_id) references public.salespeople(id) on delete set null not valid;  -- then: alter table public.md_sales_lines validate constraint md_sales_lines_salesperson_id_fkey;
alter table public.sales_target_history add constraint sales_target_history_salesperson_id_fkey foreign key (salesperson_id) references public.salespeople(id) on delete set null not valid;  -- then: alter table public.sales_target_history validate constraint sales_target_history_salesperson_id_fkey;
alter table public.expense_anomalies add constraint expense_anomalies_salesperson_id_fkey foreign key (salesperson_id) references public.salespeople(id) on delete set null not valid;  -- then: alter table public.expense_anomalies validate constraint expense_anomalies_salesperson_id_fkey;
alter table public.partner_logos add constraint partner_logos_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.partner_logos validate constraint partner_logos_partner_user_id_fkey;
alter table public.partner_payment_claims add constraint partner_payment_claims_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.partner_payment_claims validate constraint partner_payment_claims_partner_user_id_fkey;
alter table public.mis_identities add constraint mis_identities_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.mis_identities validate constraint mis_identities_partner_user_id_fkey;
alter table public.mis_exports add constraint mis_exports_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.mis_exports validate constraint mis_exports_partner_user_id_fkey;
alter table public.pa_questions add constraint pa_questions_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.pa_questions validate constraint pa_questions_partner_user_id_fkey;
alter table public.pa_reports add constraint pa_reports_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.pa_reports validate constraint pa_reports_partner_user_id_fkey;
alter table public.pa_events add constraint pa_events_partner_user_id_fkey foreign key (partner_user_id) references public.partner_users(id) on delete set null not valid;  -- then: alter table public.pa_events validate constraint pa_events_partner_user_id_fkey;

-- Grant anomaly to correct (permission change, still a proposal):
-- revoke all on public.expense_cost_centers from anon;
-- Duplicate indexes to drop (advisor duplicate_index): item_tx_prod, mnt_cases_serial_upper_idx (keep mnt_cases_serial) , voice_orders_actor_recent, voice_orders_customer_recent -- verify definitions first.
