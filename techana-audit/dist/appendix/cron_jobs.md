# Scheduled jobs (pg_cron) — production, 2026-11-09

138 jobs, all active. "Runs/day" is derived from the schedule. Jobs that call Edge Functions do so through `pg_net` with a shared hook secret from Vault.

| # | Job | Schedule | Runs/day | Kind | Target |
|---:|---|---|---:|---|---|
| 1 | `weekly-customer-docs` | `0 12 * * 0` |  | db function | `private.weekly_customer_docs_tasks` |
| 2 | `daily-push-digest` | `0 6 * * *` |  | db function | `private.push_daily_digest` |
| 4 | `brains-sync` | `11,26,41,56 * * * *` | 96 | edge-function via pg_net | `brains-sync` |
| 7 | `ai-sales-opportunity` | `0 2 * * *` |  | db function | `private.ai_run` |
| 8 | `ai-maintenance` | `17 * * * *` |  | db function | `private.ai_run` |
| 9 | `ai-data-health` | `0 3 * * *` |  | db function | `private.ai_run` |
| 10 | `ai-receivables` | `30 3 * * *` |  | db function | `private.ai_run` |
| 11 | `ai-inventory` | `10 3 * * *` |  | db function | `private.ai_run` |
| 26 | `ai-quality` | `40 3 * * *` |  | db function | `private.ai_run` |
| 27 | `ai-supplier` | `50 3 * * *` |  | db function | `private.ai_run` |
| 28 | `ai-customer` | `20 2 * * *` |  | db function | `private.ai_run` |
| 29 | `ai-anomaly` | `30 4 * * *` |  | db function | `private.ai_run` |
| 30 | `ai-purchasing` | `0 4 * * *` |  | db function | `private.ai_run` |
| 31 | `ai-marketing` | `15 4 * * *` |  | db function | `private.ai_run` |
| 32 | `ai-pricing` | `0 5,11 * * *` |  | db function | `private.ai_run` |
| 33 | `ai-competitors` | `0 5 * * 3` |  | db function | `private.ai_run` |
| 34 | `ai-trends` | `0 5 * * 1` |  | db function | `private.ai_run` |
| 35 | `ai-executive` | `45 4 * * 0-4` |  | db function | `private.ai_run` |
| 36 | `hh-daily-alerts` | `0 5 * * 0-4` |  | db function | `private.hh_daily_alerts` |
| 37 | `ai-headhunter` | `0 1 * * *` |  | db function | `private.ai_run` |
| 38 | `sales-live-refresh` | `4-59/5 * * * *` |  | db function | `private.sales_live_tick` |
| 39 | `partner-display-tick` | `12,27,42,57 * * * *` | 96 | db function | `private.partner_display_tick` |
| 40 | `partner-count-tick` | `4,9,14,19,24,29,34,39,44,49,54,59 * * * *` | 288 | db function | `private.partner_count_tick` |
| 41 | `partner-count-video` | `6,16,26,36,46,56 * * * *` | 144 | db function | `private.partner_count_video_cron` |
| 44 | `partner-categories-fill` | `17,47 * * * *` | 48 | db function | `private.partner_fill_categories` |
| 46 | `ai-workbench-cleanup` | `40 0 * * *` |  | edge-function via pg_net | `agent-chat` |
| 47 | `partner-replenish` | `30 2 * * *` |  | db function | `private.partner_replenish_due` |
| 48 | `partner-points-sync` | `30 23 * * *` |  | db function | `public.partner_points_sync` |
| 49 | `partner-rep-followups` | `0 6 * * *` |  | db function | `private.partner_rep_tick` |
| 53 | `product-categories-refresh` | `7,37 * * * *` | 48 | matview refresh | `refresh materialized view concurrently private.product_categories` |
| 54 | `new-arrivals-digest` | `10,40 5-18 * * 0-4` |  | db function | `private.new_arrivals_digest` |
| 55 | `fv-daily` | `30 1 * * *` |  | db function | `private.fv_daily` |
| 56 | `backorder-tick` | `22,52 * * * *` | 48 | db function | `private.backorder_tick` |
| 57 | `catalog-refresh` | `40 1 * * *` |  | db function | `private.cat_refresh_brands` |
| 58 | `ai-designer-tick` | `1,3,5,7,9,11,13,15,17,19,21,23,25,27,29,31,33,35,37,39,41,43,45,47,49,51,53,55,57,59 * * * *` | 720 | db function | `private.dsn_tick` |
| 59 | `pi-recover` | `9,29,49 * * * *` | 72 | db function | `private.pi_recover` |
| 60 | `ai-payment-behavior` | `5 5 * * *` |  | db function | `private.ai_run` |
| 61 | `secretary-reminders` | `*/5 * * * *` | 288 | db function | `private.sec_push_due` |
| 62 | `sr-checks` | `* * * * *` | 1440 | db function | `private.sr_process_checks` |
| 63 | `sr-nightly` | `15 0 * * *` |  | db function | `private.sr_generate_all` |
| 64 | `sr-recheck` | `45 0 * * *` |  | db function | `private.sr_recheck_due` |
| 65 | `erp-sync-tick` | `* * * * *` | 1440 | db function | `erp.tick` |
| 68 | `creative-month-close` | `0 3 1 * *` |  | db function | `private.cr_month_close` |
| 75 | `partner-owner-dues` | `0 6 * * *` |  | db function | `private.partner_owner_dues_tick` |
| 76 | `nc-tick` | `3,8,13,18,23,28,33,38,43,48,53,58 * * * *` | 288 | db function | `private.nc_tick` |
| 77 | `partner-salla-sync` | `13,28,43,58 * * * *` | 96 | db function | `private.partner_salla_cron` |
| 81 | `frappe-invoice-sync` | `17 * * * *` |  | db function | `private.frappe_cron_tick` |
| 86 | `si-daily` | `20 2 * * *` |  | db function | `private.si_daily` |
| 87 | `si-weekly` | `40 2 * * 0` |  | db function | `private.si_weekly` |
| 88 | `si-monthly` | `0 4 1 * *` |  | db function | `private.si_monthly` |
| 89 | `si-radar` | `15 3 * * *` |  | db function | `private.si_radar_dispatch` |
| 92 | `erp-live-overlay` | `1,6,11,16,21,26,31,36,41,46,51,56 * * * *` | 288 | db function | `private.erp_overlay_refresh` |
| 95 | `cg-daily` | `0 5 * * *` |  | db function | `private.cg_daily` |
| 97 | `wa-collections-dry-run` | `3 * * * *` |  | db function | `private.wa_daily_dry_run` |
| 99 | `pur-supplier-sync` | `8,18,28,38,48,58 * * * *` | 144 | db function | `private.pur_sync_tick` |
| 101 | `cw-dispatch` | `*/20 2-5 * * *` |  | db function | `private.cw_dispatch` |
| 103 | `ads-weekly` | `30 3 * * 0` |  | db function | `private.ads_weekly` |
| 110 | `offer-sheet-weekly` | `0 3 * * 0` |  | db function | `private.of_generate` |
| 111 | `offer-sheet-daily` | `5 21 * * *` |  | db function | `private.of_daily` |
| 115 | `wa-number-tasks-check` | `2,12,22,32,42,52 * * * *` | 144 | db function | `private.wa_number_tasks_check` |
| 117 | `fin-tick` | `5 * * * *` |  | db function | `private.fin_tick` |
| 119 | `coach-daily` | `5 6 * * 0-4` |  | db function | `private.coach_daily_push` |
| 122 | `brand-kit-tick` | `* * * * *` | 1440 | db function | `private.bk_dispatch` |
| 165 | `opp-attribution` | `20 */3 * * *` |  | db function | `private.opp_attribute` |
| 166 | `opp-type-learning` | `30 1 * * 0` |  | db function | `private.opp_weekly` |
| 179 | `ai-provider-probe` | `*/10 * * * *` | 144 | db function | `private.ai_provider_tick` |
| 180 | `ai-run-watchdog` | `*/10 * * * *` | 144 | db function | `private.ai_run_watchdog` |
| 181 | `ops-watch` | `10 6 * * *` |  | db function | `private.ops_watch` |
| 182 | `orders-tick` | `*/5 * * * *` | 288 | db function | `private.orders_tick` |
| 183 | `wr-monthly` | `0 5 1 * *` |  | db function | `private.wr_monthly_tick` |
| 184 | `erp-customer-balance` | `2,7,12,17,22,27,32,37,42,47,52,57 * * * *` | 288 | db function | `private.erp_customer_balance_sync` |
| 185 | `pv-monthly` | `30 4 1 * *` |  | db function | `private.pv_monthly_tick` |
| 186 | `collections-sender` | `*/10 * * * *` | 144 | db function | `private.collections_send_tick` |
| 187 | `collections-outcomes` | `20 4 * * *` |  | db function | `private.collections_outcomes_refresh` |
| 195 | `pn-tick` | `7,37 * * * *` | 48 | db function | `private.pn_tick` |
| 196 | `pn-morning` | `10 5 * * 0-4` |  | db function | `private.pn_morning` |
| 198 | `pa-daily` | `30 2 * * *` |  | db function | `private.pa_daily` |
| 200 | `smsa-tracking` | `23 */2 * * *` |  | db function | `private.smsa_cron_tick` |
| 202 | `aging-review-tick` | `0 13 * * *` |  | db function | `private.aging_round_tick` |
| 204 | `credit-limit-tick` | `22,52 * * * *` | 48 | db function | `private.credit_limit_tick` |
| 206 | `payment-plan-watch` | `0 10 * * *` |  | db function | `private.payment_plan_tick` |
| 209 | `aramex-bills` | `*/10 * * * *` | 144 | db function | `private.couriers_cron_tick` |
| 210 | `order-tracking` | `41 */2 * * *` |  | db function | `private.couriers_cron_tick` |
| 213 | `pva-daily` | `0 10 * * *` |  | db function | `private.pva_schedule_tick` |
| 215 | `cdq-tasks-check` | `17 * * * *` |  | db function | `private.cdq_tasks_check` |
| 219 | `customer-identity-tick` | `* * * * *` | 1440 | db function | `private.mwi_dispatch` |
| 221 | `erp-new-customers` | `7-59/10 * * * *` |  | db function | `private.erp_nc_sync` |
| 225 | `opp-wa-housekeeping` | `20 0 * * *` |  | db function | `private.opp_wa_housekeeping` |
| 230 | `sol-followups` | `17 * * * *` |  | db function | `private.sol_followups` |
| 232 | `pe-tick` | `3,13,23,33,43,53 * * * *` | 144 | db function | `private.pe_tick` |
| 234 | `xs-daily` | `40 2 * * *` |  | db function | `private.xs_daily` |
| 236 | `sn-sync` | `*/10 * * * *` | 144 | db function | `private.sn_sync` |
| 248 | `cp-daily` | `5 21 * * *` |  | db function | `private.cp_daily` |
| 249 | `cp-discover` | `40 0 * * *` |  | db function | `private.cp_discover` |
| 250 | `cp-invoices` | `9-59/15 * * * *` |  | db function | `private.cp_invoice_scan` |
| 251 | `expense-intel-scan` | `13,43 * * * *` | 48 | db function | `private.exp_scan` |
| 253 | `osc-tick` | `0 4 * * *` |  | db function | `private.osc_tick` |
| 255 | `cc-daily` | `30 2 * * *` |  | db function | `private.cc_generate` |
| 257 | `ma-monthly` | `0 3 * * *` |  | db function | `private.ma_tick` |
| 259 | `hr-month-reminder` | `0 6 25 * *` |  | db function | `private.hr_month_reminder` |
| 267 | `dv-sync` | `*/30 * * * *` | 48 | db function | `private.dv_cron` |
| 276 | `px-retention` | `20 1 * * *` |  | db function | `private.px_retention` |
| 277 | `ci-refresh` | `1,16,31,46 * * * *` | 96 | db function | `private.ci_refresh` |
| 278 | `ci-daily` | `40 2 * * *` |  | db function | `private.ci_daily` |
| 281 | `pag-tick` | `*/15 * * * *` | 96 | db function | `private.pag_tick` |
| 282 | `pag-baseline` | `20 23 * * *` |  | db function | `private.pag_refresh_baseline` |
| 289 | `cert-expiry` | `15 5 * * *` |  | db function | `private.cert_expiry_tick` |
| 293 | `partner-rewards-tick` | `15 5 * * *` |  | db function | `private.pr_tick` |
| 295 | `shipments-tracking` | `17 * * * *` |  | db function | `private.shp_cron_tick` |
| 297 | `stock-sheet-email` | `* * * * *` | 1440 | db function | `private.stock_mail_tick` |
| 299 | `coverage-locate` | `*/3 * * * *` | 480 | db function | `private.cov_tick` |
| 308 | `portal-health` | `33 * * * *` |  | db function | `private.portal_health_check` |
| 309 | `transfer-reco-mail` | `*/5 * * * *` | 288 | db function | `private.transfer_reco_tick` |
| 312 | `wtb-auto-sync` | `0 21 * * *` |  | db function | `private.wtb_auto_sync` |
| 313 | `wtb-auto-sync-finish` | `40 21 * * *` |  | db function | `private.wtb_auto_sync` |
| 315 | `stock-catalog-tick` | `*/5 * * * *` | 288 | db function | `private.cls_tick` |
| 317 | `wtb-google-info` | `2-59/15 21-22 * * *` |  | db function | `private.wtb_google_kick` |
| 327 | `task-board-tick` | `* * * * *` | 1440 | db function | `private.tb_tick` |
| 328 | `hh-customer-recheck` | `17 * * * *` |  | db function | `private.hh_customer_recheck` |
| 332 | `hh-media` | `4-59/10 * * * *` |  | db function | `private.hh_media_tick` |
| 334 | `wa-ai-followups` | `*/5 * * * *` | 288 | db function | `private.wa_ai_followup_tick` |
| 339 | `mnt-daily-report` | `0 14 * * *` |  | db function | `private.mnt_daily_report_send` |
| 341 | `hf-designs-tick` | `*/5 * * * *` | 288 | db function | `private.hfd_tick` |
| 343 | `dv-discovery-weekly` | `0 4 * * 1` |  | sql | `insert into public.dv_discovery_requests(scope, note, requested_label)   select ` |
| 345 | `customer-identity-owner-logos` | `* * * * *` | 1440 | db function | `private.mwi_owner_dispatch` |
| 348 | `finance-lock` | `*/10 * * * *` | 144 | db function | `private.finance_lock_apply` |
| 352 | `dv-promote-certain` | `30 2 * * *` |  | db function | `private.dv_promote_certain` |
| 354 | `dv-translatable-daily` | `40 2 * * *` |  | db function | `private.dv_mark_translatable` |
| 357 | `dv-match-daily` | `10 2 * * *` |  | db function | `private.dv_match_daily` |
| 358 | `dv-review-notify` | `5 6 * * *` |  | db function | `private.dv_review_notify` |
| 359 | `hussam-display-samples-daily` | `0 10 * * *` |  | sql | `do $b$ declare v_note text := 'display-samples-daily:' || current_date::text; be` |
| 362 | `price-check-weekly` | `0 9 * * 1` |  | db function | `private.price_check_new_week` |
| 363 | `price-check-mail` | `*/5 * * * *` | 288 | db function | `private.price_check_tick` |
| 368 | `inv-intel-nightly` | `35 20 * * *` |  | db function | `private.inv_nightly` |
| 369 | `inv-intel-retry` | `47 20 * * *` |  | db function | `private.inv_nightly` |
| 370 | `inv-intel-backtest` | `10 20 * * 4` |  | db function | `private.inv_backtest_weekly` |
| 371 | `inv-intel-escalate` | `41 * * * *` |  | db function | `private.inv_escalate` |
| 375 | `tech-lock` | `*/2 * * * *` | 720 | db function | `private.tech_lock_apply` |
