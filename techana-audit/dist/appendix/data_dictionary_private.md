# Data Dictionary — schema `private` (Techana Sales OS, production, inspected 2026-11-09)

Every application table with columns, keys, relationships, security and usage. Generated from `pg_catalog` / `information_schema`; no row data was read.


## `private.ads_campaigns`

- Rows ≈ 24 · size 176 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 8
- Primary key: `id` · Unique: (dedupe_key)
- Referenced by 1 tables: private.ads_pushes
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `week_of` | date | no |  |  |
| 3 | `theme` | text | no |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `bundle_id` | uuid | yes |  |  |
| 6 | `brand` | text | yes |  |  |
| 7 | `name_ar` | text | yes |  |  |
| 8 | `name_en` | text | yes |  |  |
| 9 | `reason_ar` | text | yes |  |  |
| 10 | `facts` | jsonb | no | '{}'::jsonb |  |
| 11 | `audience` | text | no | 'trade'::text |  |
| 12 | `objective` | text | no | 'traffic'::text |  |
| 13 | `landing_url` | text | yes |  |  |
| 14 | `age_min` | integer | no | 18 |  |
| 15 | `age_max` | integer | no | 45 |  |
| 16 | `copy` | jsonb | no | '{}'::jsonb |  |
| 17 | `copy_source` | text | no | 'template'::text |  |
| 18 | `creatives` | jsonb | no | '[]'::jsonb |  |
| 19 | `platforms` | jsonb | no | '{}'::jsonb |  |
| 20 | `days` | integer | no | 7 |  |
| 21 | `start_on` | date | yes |  |  |
| 22 | `status` | text | no | 'draft'::text |  |
| 23 | `status_note` | text | yes |  |  |
| 24 | `dedupe_key` | text | yes |  |  |
| 25 | `created_by` | text | no | 'system'::text |  |
| 26 | `created_at` | timestamp with time zone | no | now() |  |
| 27 | `updated_at` | timestamp with time zone | no | now() |  |
| 28 | `decided_by` | uuid | yes |  |  |
| 29 | `decided_label` | text | yes |  |  |
| 30 | `decided_at` | timestamp with time zone | yes |  |  |

## `private.ads_job_log`

- Rows ≈ 6 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ads_job_log_id_seq'::regclass) |  |
| 2 | `job` | text | no |  |  |
| 3 | `result` | jsonb | yes |  |  |
| 4 | `at` | timestamp with time zone | no | now() |  |

## `private.ads_oauth_states`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `state`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `state` | text | no |  |  |
| 2 | `platform` | text | no |  |  |
| 3 | `created_by` | uuid | yes |  |  |
| 4 | `created_at` | timestamp with time zone | no | now() |  |

## `private.ads_pushes`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `campaign_id` → `private.ads_campaigns` (on delete c)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `campaign_id` | uuid | no |  |  |
| 3 | `platform` | text | no |  |  |
| 4 | `status` | text | no | 'running'::text |  |
| 5 | `external` | jsonb | no | '{}'::jsonb |  |
| 6 | `steps` | jsonb | no | '[]'::jsonb |  |
| 7 | `error` | text | yes |  |  |
| 8 | `requested_by` | uuid | yes |  |  |
| 9 | `requested_label` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `finished_at` | timestamp with time zone | yes |  |  |

## `private.ads_settings`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `value` | jsonb | no | '{}'::jsonb |  |
| 3 | `updated_by` | text | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.aging_rounds`

- Rows ≈ 6 · size 96 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (round_day)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.aging_rounds_id_seq'::regclass) |  |
| 2 | `round_day` | date | no |  |  |
| 3 | `sent_at` | timestamp with time zone | no | now() |  |
| 4 | `people` | jsonb | no | '[]'::jsonb |  |
| 5 | `summary_sent_at` | timestamp with time zone | yes |  |  |

## `private.ai_api_calls`

- Rows ≈ 1085 · size 584 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ai_api_calls_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `fn` | text | no |  |  |
| 4 | `model` | text | yes |  |  |
| 5 | `input_tokens` | bigint | no | 0 |  |
| 6 | `output_tokens` | bigint | no | 0 |  |
| 7 | `cache_read_tokens` | bigint | no | 0 |  |
| 8 | `cache_write_tokens` | bigint | no | 0 |  |
| 9 | `searches` | integer | no | 0 |  |
| 10 | `cost_usd` | numeric | no | 0 |  |
| 11 | `status` | text | no |  |  |

## `private.ai_api_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `global_daily_cap_usd` | numeric | no | 2.00 |  |
| 3 | `monthly_cap_usd` | numeric | no | 30.00 |  |
| 4 | `search_usd_per_1000` | numeric | no | 10.00 |  |
| 5 | `baseline` | jsonb | no | '{}'::jsonb |  |
| 6 | `updated_by` | text | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.ai_feature_log`

- Rows ≈ 18 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ai_feature_log_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `fn` | text | yes |  |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `actor_name` | text | yes |  |  |
| 6 | `old_value` | jsonb | yes |  |  |
| 7 | `new_value` | jsonb | yes |  |  |

## `private.ai_features`

- Rows ≈ 34 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 7
- Primary key: `fn`
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `fn` | text | no |  |  |
| 2 | `label_ar` | text | no |  |  |
| 3 | `label_en` | text | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `mode` | text | no | 'off'::text |  |
| 6 | `model_override` | text | yes |  |  |
| 7 | `daily_cap_usd` | numeric | no | 0.50 |  |
| 8 | `claude_daily_max` | integer | no | 0 |  |
| 9 | `claude_ok` | boolean | no | false |  |
| 10 | `replay` | jsonb | no | '{"type": "none"}'::jsonb |  |
| 11 | `fallback_ar` | text | yes |  |  |
| 12 | `note_ar` | text | yes |  |  |
| 13 | `sort` | integer | no | 100 |  |
| 14 | `last_replay_at` | timestamp with time zone | yes |  |  |
| 15 | `updated_by` | text | yes |  |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.ai_gate_daily`

- Rows ≈ 210 · size 88 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `day, fn, outcome`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `fn` | text | no |  |  |
| 3 | `outcome` | text | no |  |  |
| 4 | `n` | integer | no | 0 |  |
| 5 | `last_at` | timestamp with time zone | no | now() |  |

## `private.ai_model_prices`

- Rows ≈ 11 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `model`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `model` | text | no |  |  |
| 2 | `input_per_m` | numeric | no |  |  |
| 3 | `output_per_m` | numeric | no |  |  |
| 4 | `cache_read_per_m` | numeric | no |  |  |

## `private.ai_run_statuses`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `sort` | integer | no |  |  |
| 3 | `label_ar` | text | no |  |  |
| 4 | `label_en` | text | no |  |  |
| 5 | `meaning_ar` | text | no |  |  |
| 6 | `tone` | text | no |  |  |
| 7 | `is_success` | boolean | no |  |  |
| 8 | `is_skip` | boolean | no |  |  |
| 9 | `is_legacy` | boolean | no | false |  |

## `private.arabic_copy_backup`

- Rows ≈ 1289 · size 2440 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `release, tbl, row_id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `release` | text | no |  |  |
| 2 | `tbl` | text | no |  |  |
| 3 | `row_id` | uuid | no |  |  |
| 4 | `old` | jsonb | no |  |  |
| 5 | `saved_at` | timestamp with time zone | no | now() |  |

## `private.aramex_jobs`

- Rows ≈ 105 · size 176 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 10
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete n), `order_id` → `public.orders` (on delete c), `shipper_customer_id` → `public.customers` (on delete n)
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_id` | uuid | yes |  |  |
| 3 | `mode` | text | no |  |  |
| 4 | `origin` | text | no |  |  |
| 5 | `party` | jsonb | no |  |  |
| 6 | `pieces` | integer | no | 1 |  |
| 7 | `weight_kg` | numeric | no | 1 |  |
| 8 | `status` | text | no | 'pending'::text |  |
| 9 | `awb` | text | yes |  |  |
| 10 | `label_path` | text | yes |  |  |
| 11 | `error` | text | yes |  |  |
| 12 | `created_by` | uuid | yes |  |  |
| 13 | `created_by_name` | text | yes |  |  |
| 14 | `created_at` | timestamp with time zone | no | now() |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |
| 16 | `customer_id` | uuid | yes |  |  |
| 17 | `reference` | text | yes |  |  |
| 18 | `request_id` | uuid | yes |  |  |
| 19 | `ship_from` | text | no | 'RUH'::text |  |
| 20 | `shipper_customer_id` | uuid | yes |  |  |
| 21 | `shipper_party` | jsonb | yes |  |  |
| 22 | `description` | text | yes |  |  |
| 23 | `remarks` | text | yes |  |  |

## `private.aramex_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 5
- Primary key: `id`
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | smallint | no | 1 |  |
| 2 | `enabled` | boolean | no | false |  |
| 3 | `auto_on_ready` | boolean | no | true |  |
| 4 | `mode` | text | no | 'live'::text |  |
| 5 | `product_group` | text | no | 'DOM'::text |  |
| 6 | `product_type` | text | no | 'ONP'::text |  |
| 7 | `payment_type` | text | no | 'P'::text |  |
| 8 | `shipper_name` | text | no | 'Techana'::text |  |
| 9 | `shipper_phone` | text | yes |  |  |
| 10 | `shipper_email` | text | yes |  |  |
| 11 | `shipper_city` | text | no | 'Riyadh'::text |  |
| 12 | `shipper_address1` | text | yes | '2889 Prince Saad Ibn Abdulrahman Street'::text |  |
| 13 | `shipper_address2` | text | yes | 'Al Fayha'::text |  |
| 14 | `shipper_postal` | text | yes | '14253'::text |  |
| 15 | `default_weight_kg` | numeric | no | 1 |  |
| 16 | `content_description` | text | no | 'Electronic equipment'::text |  |
| 17 | `last_test` | jsonb | yes |  |  |
| 18 | `last_test_at` | timestamp with time zone | yes |  |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_by` | uuid | yes |  |  |
| 21 | `jed_shipper_company` | text | no | 'Techana'::text |  |
| 22 | `jed_shipper_contact` | text | no | 'JEDDAH TECHANA'::text |  |
| 23 | `jed_shipper_phone` | text | yes | '966591911854'::text |  |
| 24 | `jed_shipper_email` | text | yes | '[email redacted]'::text |  |
| 25 | `jed_shipper_city` | text | no | 'Jeddah'::text |  |
| 26 | `jed_shipper_address1` | text | yes | 'بامحرز، الشرفية، جدة 22233، المملكة العربية السعودية'::text |  |
| 27 | `jed_shipper_address2` | text | yes | 'الشرفية'::text |  |
| 28 | `jed_shipper_postal` | text | yes | '55613'::text |  |
| 29 | `jed_payment_type` | text | no | '3'::text |  |
| 30 | `jed_third_party_account` | text | yes | '72470809'::text |  |

## `private.audit_access_log`

> Every call to public.audit_feed(): who, when, allowed or refused, and how long it took. Server-side only.

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `user_id` | uuid | yes |  |  |
| 4 | `allowed` | boolean | no |  |  |
| 5 | `reason` | text | yes |  |  |
| 6 | `duration_ms` | integer | yes |  |  |

## `private.audit_readers`

> Signed-in accounts allowed to call public.audit_feed() (the external auditor bot). Rows are added only on the owner's word. Server-side only.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `user_id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `user_id` | uuid | no |  |  |
| 2 | `label` | text | no |  |  |
| 3 | `active` | boolean | no | true |  |
| 4 | `added_at` | timestamp with time zone | no | now() |  |
| 5 | `added_by` | text | yes |  |  |

## `private.backorder_settings`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `allocation_requires_manager` | boolean | no | true |  |
| 3 | `manager_renotify_hours` | integer | no | 24 |  |
| 4 | `purchasing_window_days` | integer | no | 30 |  |
| 5 | `w_customer` | numeric | no | 25 |  |
| 6 | `w_value` | numeric | no | 20 |  |
| 7 | `w_missing` | numeric | no | 15 |  |
| 8 | `w_wait` | numeric | no | 15 |  |
| 9 | `w_promise` | numeric | no | 15 |  |
| 10 | `w_stock` | numeric | no | 10 |  |
| 11 | `value_cap` | numeric | no | 50000 |  |
| 12 | `missing_cap` | numeric | no | 50 |  |
| 13 | `wait_cap_days` | numeric | no | 21 |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.bak_20261018_customer_info_comm`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 0 · size 8 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | yes |  |  |
| 2 | `whatsapp_group` | text | yes |  |  |
| 3 | `whatsapp_phone` | text | yes |  |  |
| 4 | `email` | text | yes |  |  |
| 5 | `updated_by_name` | text | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | yes |  |  |

## `private.bak_20261018_customer_info_customers`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `customer_code` | text | yes |  |  |
| 3 | `name` | text | yes |  |  |
| 4 | `city` | text | yes |  |  |
| 5 | `channel` | text | yes |  |  |
| 6 | `salesperson_id` | uuid | yes |  |  |
| 7 | `credit_limit` | numeric | yes |  |  |
| 8 | `payment_terms_days` | integer | yes |  |  |
| 9 | `status` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | yes |  |  |
| 11 | `merged_into` | uuid | yes |  |  |
| 12 | `merged_reason` | text | yes |  |  |
| 13 | `national_address` | text | yes |  |  |
| 14 | `cr_number` | text | yes |  |  |
| 15 | `vat_number` | text | yes |  |  |
| 16 | `cr_doc_path` | text | yes |  |  |
| 17 | `vat_cert_path` | text | yes |  |  |
| 18 | `contact_phone` | text | yes |  |  |
| 19 | `default_delivery_address` | text | yes |  |  |
| 20 | `promissory_note_path` | text | yes |  |  |
| 21 | `promissory_note_amount` | numeric | yes |  |  |
| 22 | `id_doc_path` | text | yes |  |  |
| 23 | `absher_phone` | text | yes |  |  |
| 24 | `created_by` | uuid | yes |  |  |
| 25 | `erp_pending` | boolean | yes |  |  |
| 26 | `default_receiver_name` | text | yes |  |  |
| 27 | `default_receiver_phone` | text | yes |  |  |
| 28 | `erp_balance` | numeric | yes |  |  |
| 29 | `erp_balance_at` | timestamp with time zone | yes |  |  |
| 30 | `location_url` | text | yes |  |  |
| 31 | `location_lat` | numeric | yes |  |  |
| 32 | `location_lng` | numeric | yes |  |  |
| 33 | `promissory_due_at` | timestamp with time zone | yes |  |  |
| 34 | `validated_address` | text | yes |  |  |
| 35 | `delivery_notes` | text | yes |  |  |
| 36 | `access_notes` | text | yes |  |  |
| 37 | `district` | text | yes |  |  |
| 38 | `location_verified_at` | timestamp with time zone | yes |  |  |

## `private.bak_20261023120100_customers`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 0 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `customer_code` | text | yes |  |  |
| 3 | `name` | text | yes |  |  |
| 4 | `city` | text | yes |  |  |
| 5 | `channel` | text | yes |  |  |
| 6 | `salesperson_id` | uuid | yes |  |  |
| 7 | `credit_limit` | numeric | yes |  |  |
| 8 | `payment_terms_days` | integer | yes |  |  |
| 9 | `status` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | yes |  |  |
| 11 | `merged_into` | uuid | yes |  |  |
| 12 | `merged_reason` | text | yes |  |  |
| 13 | `national_address` | text | yes |  |  |
| 14 | `cr_number` | text | yes |  |  |
| 15 | `vat_number` | text | yes |  |  |
| 16 | `cr_doc_path` | text | yes |  |  |
| 17 | `vat_cert_path` | text | yes |  |  |
| 18 | `contact_phone` | text | yes |  |  |
| 19 | `default_delivery_address` | text | yes |  |  |
| 20 | `promissory_note_path` | text | yes |  |  |
| 21 | `promissory_note_amount` | numeric | yes |  |  |
| 22 | `id_doc_path` | text | yes |  |  |
| 23 | `absher_phone` | text | yes |  |  |
| 24 | `created_by` | uuid | yes |  |  |
| 25 | `erp_pending` | boolean | yes |  |  |
| 26 | `default_receiver_name` | text | yes |  |  |
| 27 | `default_receiver_phone` | text | yes |  |  |
| 28 | `erp_balance` | numeric | yes |  |  |
| 29 | `erp_balance_at` | timestamp with time zone | yes |  |  |
| 30 | `location_url` | text | yes |  |  |
| 31 | `location_lat` | numeric | yes |  |  |
| 32 | `location_lng` | numeric | yes |  |  |
| 33 | `promissory_due_at` | timestamp with time zone | yes |  |  |
| 34 | `validated_address` | text | yes |  |  |
| 35 | `delivery_notes` | text | yes |  |  |
| 36 | `access_notes` | text | yes |  |  |
| 37 | `district` | text | yes |  |  |
| 38 | `location_verified_at` | timestamp with time zone | yes |  |  |

## `private.bak_20261023120100_profiles`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | yes |  |  |
| 2 | `trade_name` | text | yes |  |  |
| 3 | `business_type` | text | yes |  |  |
| 4 | `branches_count` | integer | yes |  |  |
| 5 | `owner_name` | text | yes |  |  |
| 6 | `owner_phone` | text | yes |  |  |
| 7 | `purchasing_name` | text | yes |  |  |
| 8 | `purchasing_phone` | text | yes |  |  |
| 9 | `accountant_name` | text | yes |  |  |
| 10 | `accountant_phone` | text | yes |  |  |
| 11 | `returns_name` | text | yes |  |  |
| 12 | `returns_phone` | text | yes |  |  |
| 13 | `invoice_email` | text | yes |  |  |
| 14 | `website` | text | yes |  |  |
| 15 | `vat_registered` | boolean | yes |  |  |
| 16 | `receiving_from` | time without time zone | yes |  |  |
| 17 | `receiving_to` | time without time zone | yes |  |  |
| 18 | `closed_days` | text | yes |  |  |
| 19 | `preferred_delivery` | text | yes |  |  |
| 20 | `short_address` | text | yes |  |  |
| 21 | `building_no` | text | yes |  |  |
| 22 | `street` | text | yes |  |  |
| 23 | `postal_code` | text | yes |  |  |
| 24 | `additional_no` | text | yes |  |  |
| 25 | `landmark` | text | yes |  |  |
| 26 | `other_branches` | jsonb | yes |  |  |
| 27 | `customer_notes` | text | yes |  |  |
| 28 | `source` | text | yes |  |  |
| 29 | `submitted_at` | timestamp with time zone | yes |  |  |
| 30 | `updated_at` | timestamp with time zone | yes |  |  |
| 31 | `updated_by` | uuid | yes |  |  |

## `private.bak_20261027090000_customers`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `customer_code` | text | yes |  |  |
| 3 | `name` | text | yes |  |  |
| 4 | `city` | text | yes |  |  |
| 5 | `channel` | text | yes |  |  |
| 6 | `salesperson_id` | uuid | yes |  |  |
| 7 | `credit_limit` | numeric | yes |  |  |
| 8 | `payment_terms_days` | integer | yes |  |  |
| 9 | `status` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | yes |  |  |
| 11 | `merged_into` | uuid | yes |  |  |
| 12 | `merged_reason` | text | yes |  |  |
| 13 | `national_address` | text | yes |  |  |
| 14 | `cr_number` | text | yes |  |  |
| 15 | `vat_number` | text | yes |  |  |
| 16 | `cr_doc_path` | text | yes |  |  |
| 17 | `vat_cert_path` | text | yes |  |  |
| 18 | `contact_phone` | text | yes |  |  |
| 19 | `default_delivery_address` | text | yes |  |  |
| 20 | `promissory_note_path` | text | yes |  |  |
| 21 | `promissory_note_amount` | numeric | yes |  |  |
| 22 | `id_doc_path` | text | yes |  |  |
| 23 | `absher_phone` | text | yes |  |  |
| 24 | `created_by` | uuid | yes |  |  |
| 25 | `erp_pending` | boolean | yes |  |  |
| 26 | `default_receiver_name` | text | yes |  |  |
| 27 | `default_receiver_phone` | text | yes |  |  |
| 28 | `erp_balance` | numeric | yes |  |  |
| 29 | `erp_balance_at` | timestamp with time zone | yes |  |  |
| 30 | `location_url` | text | yes |  |  |
| 31 | `location_lat` | numeric | yes |  |  |
| 32 | `location_lng` | numeric | yes |  |  |
| 33 | `promissory_due_at` | timestamp with time zone | yes |  |  |
| 34 | `validated_address` | text | yes |  |  |
| 35 | `delivery_notes` | text | yes |  |  |
| 36 | `access_notes` | text | yes |  |  |
| 37 | `district` | text | yes |  |  |
| 38 | `location_verified_at` | timestamp with time zone | yes |  |  |

## `private.bak_20261031_sales_opportunities`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 0 · size 5672 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `product_key` | text | yes |  |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `type` | text | yes |  |  |
| 7 | `cycle_key` | text | yes |  |  |
| 8 | `status` | text | yes |  |  |
| 9 | `score` | integer | yes |  |  |
| 10 | `confidence` | text | yes |  |  |
| 11 | `title` | text | yes |  |  |
| 12 | `reason_text` | text | yes |  |  |
| 13 | `reasons` | jsonb | yes |  |  |
| 14 | `evidence` | jsonb | yes |  |  |
| 15 | `last_purchase_date` | date | yes |  |  |
| 16 | `expected_date` | date | yes |  |  |
| 17 | `historical_avg_qty` | numeric | yes |  |  |
| 18 | `recent_avg_qty` | numeric | yes |  |  |
| 19 | `suggested_qty` | numeric | yes |  |  |
| 20 | `suggested_qty_low` | numeric | yes |  |  |
| 21 | `suggested_qty_high` | numeric | yes |  |  |
| 22 | `days_overdue` | integer | yes |  |  |
| 23 | `frequency_days` | numeric | yes |  |  |
| 24 | `estimated_value` | numeric | yes |  |  |
| 25 | `stock_level` | text | yes |  |  |
| 26 | `next_followup_date` | date | yes |  |  |
| 27 | `outcome` | text | yes |  |  |
| 28 | `converted_value` | numeric | yes |  |  |
| 29 | `converted_at` | date | yes |  |  |
| 30 | `manager_review` | boolean | yes |  |  |
| 31 | `detected_at` | timestamp with time zone | yes |  |  |
| 32 | `updated_at` | timestamp with time zone | yes |  |  |
| 33 | `closed_at` | timestamp with time zone | yes |  |  |
| 34 | `priority` | smallint | yes |  |  |
| 35 | `rank_score` | numeric | yes |  |  |
| 36 | `surfaced_at` | date | yes |  |  |
| 37 | `expire_reason` | text | yes |  |  |
| 38 | `attribution_method` | text | yes |  |  |
| 39 | `attribution_verified_at` | timestamp with time zone | yes |  |  |
| 40 | `converted_qty` | numeric | yes |  |  |
| 41 | `converted_gross` | numeric | yes |  |  |
| 42 | `returned_value` | numeric | yes |  |  |
| 43 | `outcome_at` | timestamp with time zone | yes |  |  |

## `private.bak_20270419150000_engine`

- Rows ≈ 1 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `def` | text | yes |  |  |
| 2 | `at` | timestamp with time zone | yes |  |  |

## `private.bak_20270422090000_vat`

- Rows ≈ 625 · size 72 KB · RLS OFF · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `customer_code` | text | yes |  |  |
| 3 | `vat_number` | text | yes |  |  |

## `private.bak_20270422100000_sources`

- Rows ≈ 2541 · size 664 KB · RLS OFF · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | yes |  |  |
| 2 | `field` | text | yes |  |  |
| 3 | `source` | text | yes |  |  |
| 4 | `value` | text | yes |  |  |
| 5 | `status` | text | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `import_key` | text | yes |  |  |
| 8 | `recorded_at` | timestamp with time zone | yes |  |  |
| 9 | `recorded_by` | uuid | yes |  |  |
| 10 | `recorded_by_name` | text | yes |  |  |

## `private.barcode_review`

- Rows ≈ 0 · size 432 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `product_a` → `public.products` (on delete a), `product_b` → `public.products` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `product_a` | uuid | no |  |  |
| 4 | `product_b` | uuid | yes |  |  |
| 5 | `code` | text | yes |  |  |
| 6 | `code_key` | text | yes |  |  |
| 7 | `match_status` | text | no |  |  |
| 8 | `conflicts` | _text[] | no | '{}'::text[] |  |
| 9 | `evidence` | _text[] | no | '{}'::text[] |  |
| 10 | `detail` | jsonb | no | '{}'::jsonb |  |
| 11 | `decision` | text | no | 'pending'::text |  |
| 12 | `keep_product_id` | uuid | yes |  |  |
| 13 | `decided_by` | text | yes |  |  |
| 14 | `decided_at` | timestamp with time zone | yes |  |  |
| 15 | `note` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.bc2code`

- Rows ≈ 0 · size 120 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `bc`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `bc` | text | no |  |  |
| 2 | `code` | text | yes |  |  |

## `private.bk_assets`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 2157 · size 2760 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (brand_key, sha256)
- References: `brand_key` → `private.bk_brands` (on delete c)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `kind` | text | no | 'other'::text |  |
| 4 | `status` | text | no | 'visible'::text |  |
| 5 | `hidden_reason` | text | yes |  |  |
| 6 | `title` | text | yes |  |  |
| 7 | `caption_en` | text | yes |  |  |
| 8 | `caption_ar` | text | yes |  |  |
| 9 | `storage_path` | text | no |  |  |
| 10 | `mime` | text | no |  |  |
| 11 | `width` | integer | yes |  |  |
| 12 | `height` | integer | yes |  |  |
| 13 | `bytes` | integer | yes |  |  |
| 14 | `sha256` | text | no |  |  |
| 15 | `source_url` | text | yes |  |  |
| 16 | `page_url` | text | yes |  |  |
| 17 | `origin` | text | no |  |  |
| 18 | `license` | text | yes |  |  |
| 19 | `credit` | text | yes |  |  |
| 20 | `on_dark` | boolean | no | false |  |
| 21 | `is_primary` | boolean | no | false |  |
| 22 | `ai` | jsonb | yes |  |  |
| 23 | `ai_state` | text | no | 'pending'::text |  |
| 24 | `added_by` | text | yes |  |  |
| 25 | `created_at` | timestamp with time zone | no | now() |  |
| 26 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.bk_brands`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 39 · size 208 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `brand_key`
- Referenced by 2 tables: private.bk_assets, private.bk_candidates
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `display_name` | text | no |  |  |
| 3 | `website` | text | yes |  |  |
| 4 | `extra_pages` | _text[] | no | '{}'::text[] |  |
| 5 | `stage` | text | no | 'queued'::text |  |
| 6 | `priority` | integer | no | 100 |  |
| 7 | `next_due` | timestamp with time zone | no | now() |  |
| 8 | `lease_until` | timestamp with time zone | yes |  |  |
| 9 | `attempts` | integer | no | 0 |  |
| 10 | `last_error` | text | yes |  |  |
| 11 | `profile` | jsonb | no | '{}'::jsonb |  |
| 12 | `colors` | _text[] | no | '{}'::text[] |  |
| 13 | `notes` | text | yes |  |  |
| 14 | `harvested_at` | timestamp with time zone | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_by` | text | yes |  |  |

## `private.bk_candidates`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 195 · size 2872 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (brand_key, url_key)
- References: `brand_key` → `private.bk_brands` (on delete c)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.bk_candidates_id_seq'::regclass) |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `url` | text | no |  |  |
| 4 | `url_key` | text | no |  |  |
| 5 | `page_url` | text | yes |  |  |
| 6 | `origin` | text | no |  |  |
| 7 | `hint` | text | no | 'image'::text |  |
| 8 | `label` | text | yes |  |  |
| 9 | `license` | text | yes |  |  |
| 10 | `credit` | text | yes |  |  |
| 11 | `svg` | text | yes |  |  |
| 12 | `state` | text | no | 'new'::text |  |
| 13 | `reason` | text | yes |  |  |
| 14 | `asset_id` | uuid | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |

## `private.bk_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 941 · size 344 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.bk_runs_id_seq'::regclass) |  |
| 2 | `brand_key` | text | yes |  |  |
| 3 | `stage` | text | yes |  |  |
| 4 | `started_at` | timestamp with time zone | no | now() |  |
| 5 | `finished_at` | timestamp with time zone | yes |  |  |
| 6 | `ok` | boolean | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `usage` | jsonb | yes |  |  |

## `private.ca_acceptances`

- Rows ≈ 0 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 5 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (partner_user_id, client_request_id), (ref_no)
- References: `partner_user_id` → `public.partner_users` (on delete a), `version_id` → `private.ca_agreement_versions` (on delete a)
- Referenced by 1 tables: private.ca_signatures
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `ref_no` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `partner_user_id` | uuid | no |  |  |
| 5 | `version_id` | uuid | no |  |  |
| 6 | `version` | text | no |  |  |
| 7 | `content_sha256` | text | no |  |  |
| 8 | `company_name` | text | no |  |  |
| 9 | `customer_code` | text | yes |  |  |
| 10 | `cr_number` | text | yes |  |  |
| 11 | `vat_number` | text | yes |  |  |
| 12 | `user_name` | text | no |  |  |
| 13 | `job_title` | text | yes |  |  |
| 14 | `phone_masked` | text | yes |  |  |
| 15 | `email` | text | yes |  |  |
| 16 | `permission` | text | no |  |  |
| 17 | `verification_method` | text | no |  |  |
| 18 | `otp_ref` | text | yes |  |  |
| 19 | `token_id` | uuid | yes |  |  |
| 20 | `session_hint` | text | yes |  |  |
| 21 | `user_agent` | text | yes |  |  |
| 22 | `client_request_id` | text | yes |  |  |
| 23 | `accepted_at` | timestamp with time zone | no | now() |  |
| 24 | `record_sha256` | text | no |  |  |
| 25 | `status` | text | no | 'valid'::text |  |
| 26 | `status_at` | timestamp with time zone | yes |  |  |
| 27 | `status_by_name` | text | yes |  |  |
| 28 | `status_reason` | text | yes |  |  |

## `private.ca_agreement_versions`

- Rows ≈ 1 · size 120 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (code, version)
- Referenced by 1 tables: private.ca_acceptances
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no | 'account_orders'::text |  |
| 3 | `version` | text | no |  |  |
| 4 | `title_ar` | text | no |  |  |
| 5 | `title_en` | text | yes |  |  |
| 6 | `summary` | jsonb | no |  |  |
| 7 | `body_ar` | text | no |  |  |
| 8 | `body_en` | text | yes |  |  |
| 9 | `checkbox_ar` | text | no |  |  |
| 10 | `checkbox_en` | text | yes |  |  |
| 11 | `order_ack_ar` | text | no |  |  |
| 12 | `order_ack_en` | text | yes |  |  |
| 13 | `content_sha256` | text | no |  |  |
| 14 | `status` | text | no | 'draft'::text |  |
| 15 | `requires_reacceptance` | boolean | no | true |  |
| 16 | `change_note` | text | yes |  |  |
| 17 | `legal_reference` | text | yes |  |  |
| 18 | `created_by` | uuid | yes |  |  |
| 19 | `created_by_name` | text | yes |  |  |
| 20 | `created_at` | timestamp with time zone | no | now() |  |
| 21 | `submitted_by_name` | text | yes |  |  |
| 22 | `submitted_at` | timestamp with time zone | yes |  |  |
| 23 | `approved_by_name` | text | yes |  |  |
| 24 | `approved_at` | timestamp with time zone | yes |  |  |
| 25 | `activated_by_name` | text | yes |  |  |
| 26 | `activated_at` | timestamp with time zone | yes |  |  |
| 27 | `retired_by_name` | text | yes |  |  |
| 28 | `retired_at` | timestamp with time zone | yes |  |  |

## `private.ca_events`

- Rows ≈ 3 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ca_events_id_seq'::regclass) |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `partner_user_id` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `actor_kind` | text | no |  |  |
| 6 | `actor_name` | text | yes |  |  |
| 7 | `data` | jsonb | no | '{}'::jsonb |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `private.ca_order_disputes`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `claim` | text | no |  |  |
| 6 | `status` | text | no | 'open'::text |  |
| 7 | `opened_by_name` | text | yes |  |  |
| 8 | `opened_at` | timestamp with time zone | no | now() |  |
| 9 | `resolution` | text | yes |  |  |
| 10 | `resolved_by_name` | text | yes |  |  |
| 11 | `resolved_at` | timestamp with time zone | yes |  |  |

## `private.ca_order_evidence`

- Rows ≈ 2 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 1
- Primary key: `order_id` · Unique: (ref_no)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `order_id` | uuid | no |  |  |
| 2 | `ref_no` | text | no |  |  |
| 3 | `order_no` | text | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `partner_user_id` | uuid | yes |  |  |
| 6 | `token_id` | uuid | yes |  |  |
| 7 | `submitted_by_name` | text | yes |  |  |
| 8 | `submitted_by_permission` | text | yes |  |  |
| 9 | `authorization_status` | text | no |  |  |
| 10 | `acceptance_id` | uuid | yes |  |  |
| 11 | `agreement_ref` | text | yes |  |  |
| 12 | `agreement_version` | text | yes |  |  |
| 13 | `agreement_sha256` | text | yes |  |  |
| 14 | `order_terms_sha256` | text | yes |  |  |
| 15 | `confirmation_action` | text | no |  |  |
| 16 | `confirmation_text` | text | yes |  |  |
| 17 | `verification_method` | text | no |  |  |
| 18 | `otp_ref` | text | yes |  |  |
| 19 | `session_hint` | text | yes |  |  |
| 20 | `user_agent` | text | yes |  |  |
| 21 | `client_request_id` | text | yes |  |  |
| 22 | `high_value` | boolean | no | false |  |
| 23 | `high_value_status` | text | yes |  |  |
| 24 | `high_value_note` | text | yes |  |  |
| 25 | `high_value_by_name` | text | yes |  |  |
| 26 | `high_value_at` | timestamp with time zone | yes |  |  |
| 27 | `snapshot` | jsonb | no |  |  |
| 28 | `snapshot_sha256` | text | no |  |  |
| 29 | `submitted_at` | timestamp with time zone | no | now() |  |
| 30 | `order_deleted_at` | timestamp with time zone | yes |  |  |

## `private.ca_order_revisions`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (order_id, revision_no)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `revision_no` | integer | no |  |  |
| 4 | `changed_at` | timestamp with time zone | no | now() |  |
| 5 | `changed_by_name` | text | yes |  |  |
| 6 | `before_lines` | jsonb | no |  |  |
| 7 | `after_lines` | jsonb | no |  |  |
| 8 | `changes` | jsonb | no |  |  |
| 9 | `material` | boolean | no |  |  |
| 10 | `customer_status` | text | no |  |  |
| 11 | `customer_answer_at` | timestamp with time zone | yes |  |  |
| 12 | `customer_answer_by` | uuid | yes |  |  |
| 13 | `customer_answer_by_name` | text | yes |  |  |
| 14 | `customer_note` | text | yes |  |  |

## `private.ca_otp_log`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ca_otp_log_id_seq'::regclass) |  |
| 2 | `partner_user_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `purpose` | text | no |  |  |
| 5 | `otp_id` | text | no |  |  |
| 6 | `phone_masked` | text | yes |  |  |
| 7 | `delivery` | text | yes |  |  |
| 8 | `verified_at` | timestamp with time zone | yes |  |  |
| 9 | `failed_attempts` | integer | no | 0 |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `private.ca_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `gate_mode` | text | no | 'pilot'::text |  |
| 3 | `pilot_customers` | _uuid[] | no | '{}'::uuid[] |  |
| 4 | `otp_mode` | text | no | 'when_available'::text |  |
| 5 | `high_value_threshold` | numeric | yes |  |  |
| 6 | `high_value_action` | text | no | 'review'::text |  |
| 7 | `reconfirm_material_changes` | boolean | no | true |  |
| 8 | `reminder_days` | integer | no | 3 |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |
| 10 | `updated_by` | uuid | yes |  |  |
| 11 | `all_on_activation` | boolean | no | false |  |

## `private.ca_signatures`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 3
- Primary key: `acceptance_id`
- References: `acceptance_id` → `private.ca_acceptances` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `acceptance_id` | uuid | no |  |  |
| 2 | `png_base64` | text | no |  |  |
| 3 | `sha256` | text | no |  |  |
| 4 | `strokes` | integer | no |  |  |
| 5 | `points` | integer | no |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |

## `private.ca_users`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `partner_user_id`
- References: `partner_user_id` → `public.partner_users` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `partner_user_id` | uuid | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `job_title` | text | yes |  |  |
| 4 | `permission` | text | no |  |  |
| 5 | `identity_confirmed_at` | timestamp with time zone | yes |  |  |
| 6 | `reminded_at` | timestamp with time zone | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_by_name` | text | yes |  |  |

## `private.cat_tokens`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `token_hash`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `token_hash` | text | no |  |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `run_id` | uuid | yes |  |  |
| 4 | `expires_at` | timestamp with time zone | no |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `private.cc_lines`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (check_id, loc_key)
- References: `check_id` → `public.wh_checks` (on delete c), `location_id` → `private.wl_locations` (on delete a)
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cc_lines_id_seq'::regclass) |  |
| 2 | `check_id` | uuid | no |  |  |
| 3 | `location_id` | uuid | yes |  |  |
| 4 | `loc_key` | text | no |  |  |
| 5 | `qty` | numeric | no |  |  |
| 6 | `unexpected` | boolean | no | false |  |
| 7 | `by_uid` | uuid | yes | auth.uid() |  |
| 8 | `by_label` | text | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `private.cc_run_items`

- Rows ≈ 126 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `run_id, product_id`
- References: `product_id` → `public.products` (on delete a), `run_id` → `private.cc_runs` (on delete c)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `run_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `expected` | numeric | no |  |  |
| 4 | `snapshot_date` | date | yes |  |  |

## `private.cc_runs`

- Rows ≈ 28 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (kind, warehouse, run_date)
- Referenced by 3 tables: private.cc_run_items, private.ma_scans, public.wh_checks
- Used by: 20 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `warehouse` | text | no |  |  |
| 4 | `run_date` | date | no |  |  |
| 5 | `status` | text | no | 'open'::text |  |
| 6 | `target` | integer | no | 0 |  |
| 7 | `created` | integer | no | 0 |  |
| 8 | `plan` | jsonb | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `created_label` | text | yes |  |  |
| 11 | `responsible` | uuid | yes |  |  |
| 12 | `responsible_label` | text | yes |  |  |
| 13 | `snapshot_date` | date | yes |  |  |
| 14 | `scope` | jsonb | yes |  |  |
| 15 | `blind` | boolean | no | true |  |
| 16 | `started_at` | timestamp with time zone | yes |  |  |
| 17 | `started_label` | text | yes |  |  |
| 18 | `submitted_at` | timestamp with time zone | yes |  |  |
| 19 | `submitted_by` | uuid | yes |  |  |
| 20 | `submitted_label` | text | yes |  |  |
| 21 | `ready_at` | timestamp with time zone | yes |  |  |
| 22 | `approved_at` | timestamp with time zone | yes |  |  |
| 23 | `approved_by` | uuid | yes |  |  |
| 24 | `approved_label` | text | yes |  |  |
| 25 | `approve_note` | text | yes |  |  |

## `private.cdq_fields`

- Rows ≈ 1 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `key` · Unique: (label_ar)
- Referenced by 1 tables: public.customer_field_sources
- Used by: 22 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `tbl` | text | no |  |  |
| 3 | `label_ar` | text | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `required` | boolean | no | false |  |
| 6 | `sort` | integer | no |  |  |
| 7 | `max_len` | integer | no | 300 |  |

## `private.cdq_import_batches`

- Rows ≈ 3 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (rows_hash)
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `rows_hash` | text | no |  |  |
| 3 | `file_name` | text | yes |  |  |
| 4 | `uploaded_by` | uuid | yes |  |  |
| 5 | `uploaded_by_name` | text | yes |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |
| 7 | `summary` | jsonb | no |  |  |

## `private.cdq_info_links`

- Rows ≈ 1 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `token` · Unique: (customer_id)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `token` | text | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `created_by` | uuid | yes |  |  |
| 4 | `created_by_name` | text | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |
| 6 | `expires_at` | timestamp with time zone | no | (now() + '90 days'::interval) |  |
| 7 | `opened_at` | timestamp with time zone | yes |  |  |
| 8 | `submitted_at` | timestamp with time zone | yes |  |  |
| 9 | `submits` | jsonb | no | '[]'::jsonb |  |

## `private.cdq_rep_tasks`

- Rows ≈ 0 · size 40 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `task_id`
- References: `salesperson_id` → `public.salespeople` (on delete a), `task_id` → `public.tasks` (on delete c)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `task_id` | uuid | no |  |  |
| 2 | `salesperson_id` | uuid | no |  |  |
| 3 | `created_at` | timestamp with time zone | no | now() |  |

## `private.cdq_sheet_rows`

- Rows ≈ 0 · size 496 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `import_key`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `import_key` | text | no |  |  |
| 2 | `source` | text | no | 'warehouse_sheet'::text |  |
| 3 | `file_name` | text | no |  |  |
| 4 | `row_no` | integer | no |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `confidence` | text | no |  |  |
| 7 | `evidence` | _text[] | no | '{}'::text[] |  |
| 8 | `candidates` | jsonb | no | '[]'::jsonb |  |
| 9 | `data` | jsonb | no |  |  |
| 10 | `list_hints` | _text[] | no | '{}'::text[] |  |
| 11 | `review_status` | text | no | 'open'::text |  |
| 12 | `resolved_by` | uuid | yes |  |  |
| 13 | `resolved_by_name` | text | yes |  |  |
| 14 | `resolved_at` | timestamp with time zone | yes |  |  |
| 15 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.cert_log`

- Rows ≈ 67 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `cert_id` → `private.certificates` (on delete c)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cert_log_id_seq'::regclass) |  |
| 2 | `cert_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `by_label` | text | yes |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `private.cert_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 5
- Primary key: `id`
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `min_brand_sales` | numeric | no | 100000 |  |
| 3 | `months` | integer | no | 6 |  |
| 4 | `min_customer_sales` | numeric | no | 25000 |  |
| 5 | `renew_days` | integer | no | 45 |  |
| 6 | `website` | text | no | 'techana.net.sa'::text |  |
| 7 | `updated_by` | text | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.cert_templates`

- Rows ≈ 3 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (brand_key, name)
- Referenced by 1 tables: private.certificates
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `brand_key` | text | no | '*'::text |  |
| 3 | `name` | text | no |  |  |
| 4 | `style` | text | no |  |  |
| 5 | `title_ar` | text | no | 'شهادة نقطة بيع معتمدة'::text |  |
| 6 | `title_en` | text | no | 'Certificate of Authorized Point of Sale'::text |  |
| 7 | `lead_ar` | text | no | 'تشهد شركة تقانة، الموزّع المعتمد لعلامة {brand} في المملكة  |  |
| 8 | `lead_en` | text | no | 'Techana, the authorized distributor of {brand} in the Kingd |  |
| 9 | `body_ar` | text | no | 'نقطة بيع معتمدة لمنتجات {brand} الأصلية، ومخوّلة ببيعها وفق |  |
| 10 | `body_en` | text | no | 'is an Authorized Point of Sale for genuine {brand} products |  |
| 11 | `validity_months` | integer | no | 12 |  |
| 12 | `accent` | text | no | '#d72626'::text |  |
| 13 | `active` | boolean | no | true |  |
| 14 | `sort` | integer | no | 100 |  |
| 15 | `updated_by` | text | yes |  |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.certificates`

- Rows ≈ 66 · size 176 KB · RLS OFF · policies none (deny-by-default) · indexes 6 · triggers 0 · check constraints 8
- Primary key: `id` · Unique: (cert_no), (verify_token)
- References: `customer_id` → `public.customers` (on delete a), `renewal_of` → `private.certificates` (on delete a), `template_id` → `private.cert_templates` (on delete a)
- Referenced by 2 tables: private.cert_log, private.certificates
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `cert_no` | text | no |  |  |
| 3 | `verify_token` | text | no | "left"(replace((gen_random_uuid())::text, '-'::text, ''::tex |  |
| 4 | `brand_key` | text | no |  |  |
| 5 | `brand_name` | text | no |  |  |
| 6 | `customer_id` | uuid | no |  |  |
| 7 | `print_name` | text | no |  |  |
| 8 | `template_id` | uuid | yes |  |  |
| 9 | `style` | text | no |  |  |
| 10 | `year` | integer | no |  |  |
| 11 | `issue_date` | date | no |  |  |
| 12 | `valid_until` | date | no |  |  |
| 13 | `status` | text | no | 'requested'::text |  |
| 14 | `source` | text | no | 'manual'::text |  |
| 15 | `requested_by` | text | yes |  |  |
| 16 | `requested_by_sp` | uuid | yes |  |  |
| 17 | `requested_at` | timestamp with time zone | no | now() |  |
| 18 | `ready_at` | timestamp with time zone | yes |  |  |
| 19 | `sent_at` | timestamp with time zone | yes |  |  |
| 20 | `sent_via` | text | yes |  |  |
| 21 | `with_wall_kit` | boolean | no | true |  |
| 22 | `renewal_of` | uuid | yes |  |  |
| 23 | `renew_reminded_at` | timestamp with time zone | yes |  |  |
| 24 | `note` | text | yes |  |  |
| 25 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.ci_customer`

- Rows ≈ 9 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `customer_id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `sessions_30` | integer | yes |  |  |
| 4 | `visit_days_30` | integer | yes |  |  |
| 5 | `active_min_30` | numeric | yes |  |  |
| 6 | `last_visit` | timestamp with time zone | yes |  |  |
| 7 | `sessions_prev` | integer | yes |  |  |
| 8 | `searches_30` | integer | yes |  |  |
| 9 | `product_views_30` | integer | yes |  |  |
| 10 | `price_views_30` | integer | yes |  |  |
| 11 | `cart_adds_30` | integer | yes |  |  |
| 12 | `orders_30` | integer | yes |  |  |
| 13 | `top_score` | integer | yes |  |  |
| 14 | `top_level` | text | yes |  |  |
| 15 | `top_product` | uuid | yes |  |  |
| 16 | `hot_n` | integer | yes |  |  |
| 17 | `segments` | _text[] | no | '{}'::text[] |  |
| 18 | `computed_at` | timestamp with time zone | no | now() |  |

## `private.ci_interest`

- Rows ≈ 146 · size 264 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `customer_id, product_id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `views` | integer | yes |  |  |
| 5 | `sessions` | integer | yes |  |  |
| 6 | `days` | integer | yes |  |  |
| 7 | `dwell_ms` | bigint | yes |  |  |
| 8 | `price_views` | integer | yes |  |  |
| 9 | `spec_views` | integer | yes |  |  |
| 10 | `image_views` | integer | yes |  |  |
| 11 | `video_opens` | integer | yes |  |  |
| 12 | `video_pct` | integer | yes |  |  |
| 13 | `downloads` | integer | yes |  |  |
| 14 | `searches` | integer | yes |  |  |
| 15 | `search_q` | text | yes |  |  |
| 16 | `cart_adds` | integer | yes |  |  |
| 17 | `cart_qty` | integer | yes |  |  |
| 18 | `in_cart` | boolean | yes |  |  |
| 19 | `abandoned` | boolean | yes |  |  |
| 20 | `promo` | integer | yes |  |  |
| 21 | `quote_open` | boolean | yes |  |  |
| 22 | `ordered` | boolean | yes |  |  |
| 23 | `ordered_on` | date | yes |  |  |
| 24 | `bought_before` | boolean | yes |  |  |
| 25 | `last_purchase` | date | yes |  |  |
| 26 | `hist_qty` | numeric | yes |  |  |
| 27 | `expected_next` | date | yes |  |  |
| 28 | `kind` | text | yes |  |  |
| 29 | `score` | integer | yes |  |  |
| 30 | `level` | text | yes |  |  |
| 31 | `parts` | jsonb | yes |  |  |
| 32 | `first_at` | timestamp with time zone | yes |  |  |
| 33 | `last_at` | timestamp with time zone | yes |  |  |
| 34 | `views_7` | integer | yes |  |  |
| 35 | `views_prev_7` | integer | yes |  |  |
| 36 | `computed_at` | timestamp with time zone | no | now() |  |

## `private.ci_runs`

- Rows ≈ 438 · size 168 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ci_runs_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `kind` | text | no |  |  |
| 4 | `result` | jsonb | yes |  |  |

## `private.ci_signal_stats`

- Rows ≈ 9 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `signal`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `signal` | text | no |  |  |
| 2 | `label_ar` | text | yes |  |  |
| 3 | `with_n` | integer | yes |  |  |
| 4 | `with_ordered` | integer | yes |  |  |
| 5 | `without_n` | integer | yes |  |  |
| 6 | `without_ordered` | integer | yes |  |  |
| 7 | `rate_with` | numeric | yes |  |  |
| 8 | `rate_without` | numeric | yes |  |  |
| 9 | `lift` | numeric | yes |  |  |
| 10 | `suggestion` | text | yes |  |  |
| 11 | `computed_at` | timestamp with time zone | no | now() |  |

## `private.claude_calls`

- Rows ≈ 305 · size 1752 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `fn` | text | no |  |  |
| 3 | `req_hash` | text | no |  |  |
| 4 | `request` | jsonb | no |  |  |
| 5 | `context` | jsonb | no | '{}'::jsonb |  |
| 6 | `status` | text | no | 'queued'::text |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `claimed_at` | timestamp with time zone | yes |  |  |
| 9 | `attempts` | integer | no | 0 |  |
| 10 | `answered_at` | timestamp with time zone | yes |  |  |
| 11 | `answer` | jsonb | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `used_count` | integer | no | 0 |  |
| 14 | `last_used_at` | timestamp with time zone | yes |  |  |

## `private.cls_brands`

- Rows ≈ 39 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 4
- Primary key: `brand_key` · Unique: (slug)
- References: `brand_key` → `public.cat_brands` (on delete a)
- Referenced by 3 tables: private.cls_current, private.cls_state, private.cls_versions
- Used by: 16 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `paused` | boolean | no | false |  |
| 4 | `public` | boolean | no | true |  |
| 5 | `min_stock` | integer | yes |  |  |
| 6 | `slug` | text | no |  |  |
| 7 | `logo_url` | text | yes |  |  |
| 8 | `accent` | text | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_by` | text | yes |  |  |

## `private.cls_current`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `brand_key`
- References: `brand_key` → `private.cls_brands` (on delete a), `version_id` → `private.cls_versions` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `version_id` | uuid | no |  |  |
| 3 | `published_at` | timestamp with time zone | no | now() |  |
| 4 | `published_by` | text | yes |  |  |

## `private.cls_events`

- Rows ≈ 223 · size 152 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cls_events_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `brand_key` | text | yes |  |  |
| 4 | `version_id` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `actor` | uuid | yes |  |  |
| 7 | `actor_label` | text | yes |  |  |
| 8 | `detail` | jsonb | yes |  |  |

## `private.cls_jobs`

- Rows ≈ 42 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (run_date, stage)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cls_jobs_id_seq'::regclass) |  |
| 2 | `run_date` | date | no |  |  |
| 3 | `stage` | text | no |  |  |
| 4 | `status` | text | no |  |  |
| 5 | `attempts` | integer | no | 1 |  |
| 6 | `next_try_at` | timestamp with time zone | yes |  |  |
| 7 | `started_at` | timestamp with time zone | no | now() |  |
| 8 | `finished_at` | timestamp with time zone | yes |  |  |
| 9 | `detail` | jsonb | yes |  |  |

## `private.cls_messages`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `created_at` | timestamp with time zone | no | now() |  |
| 3 | `kind` | text | no |  |  |
| 4 | `brands` | _text[] | no |  |  |
| 5 | `text` | text | no |  |  |
| 6 | `changes` | jsonb | yes |  |  |

## `private.cls_page_events`

- Rows ≈ 0 · size 40 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cls_page_events_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `slug` | text | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `product` | text | yes |  |  |
| 6 | `session` | text | yes |  |  |
| 7 | `ref` | text | yes |  |  |

## `private.cls_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `min_stock` | integer | no | 1 |  |
| 4 | `auto_publish` | boolean | no | false |  |
| 5 | `auto_publish_price` | boolean | no | false |  |
| 6 | `validate_at` | time without time zone | no | '07:30:00'::time without time zone |  |
| 7 | `diff_at` | time without time zone | no | '08:00:00'::time without time zone |  |
| 8 | `render_at` | time without time zone | no | '08:30:00'::time without time zone |  |
| 9 | `notify_at` | time without time zone | no | '09:00:00'::time without time zone |  |
| 10 | `check_every_minutes` | integer | no | 60 |  |
| 11 | `max_sync_age_minutes` | integer | no | 90 |  |
| 12 | `max_drop_pct` | integer | no | 40 |  |
| 13 | `render_attempts` | integer | no | 3 |  |
| 14 | `public_access` | boolean | no | true |  |
| 15 | `notify_managers` | boolean | no | true |  |
| 16 | `page_base` | text | no | 'https://techana.io/catalog/'::text |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_by` | text | yes |  |  |

## `private.cls_state`

- Rows ≈ 39 · size 2456 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `brand_key`
- References: `brand_key` → `private.cls_brands` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `computed_at` | timestamp with time zone | no | now() |  |
| 3 | `health_ok` | boolean | no | false |  |
| 4 | `rows` | jsonb | no | '[]'::jsonb |  |
| 5 | `render_rows` | jsonb | no | '[]'::jsonb |  |
| 6 | `changes` | jsonb | no | '[]'::jsonb |  |
| 7 | `counts` | jsonb | no | '{}'::jsonb |  |
| 8 | `fingerprint` | text | yes |  |  |
| 9 | `needs_render` | boolean | no | false |  |
| 10 | `force_render` | boolean | no | false |  |
| 11 | `attempts_day` | date | yes |  |  |
| 12 | `attempts` | integer | no | 0 |  |
| 13 | `lease_until` | timestamp with time zone | yes |  |  |
| 14 | `claim` | jsonb | yes |  |  |
| 15 | `last_error` | text | yes |  |  |

## `private.cls_templates`

- Rows ≈ 1 · size 40 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `version`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `version` | integer | no |  |  |
| 2 | `name` | text | no |  |  |
| 3 | `status` | text | no | 'draft'::text |  |
| 4 | `spec` | jsonb | no |  |  |
| 5 | `reference` | text | yes |  |  |
| 6 | `sample_version` | uuid | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `approved_by` | uuid | yes |  |  |
| 9 | `approved_label` | text | yes |  |  |
| 10 | `approved_at` | timestamp with time zone | yes |  |  |

## `private.cls_tokens`

- Rows ≈ 92 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `token_hash`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `token_hash` | text | no |  |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `version` | integer | no |  |  |
| 4 | `expires_at` | timestamp with time zone | no |  |  |
| 5 | `used_at` | timestamp with time zone | yes |  |  |

## `private.cls_variant_labels`

- Rows ≈ 44 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 4
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `label_ar` | text | no |  |  |
| 3 | `title_ar` | text | yes |  |  |
| 4 | `short_ar` | text | yes |  |  |
| 5 | `features_ar` | jsonb | yes |  |  |
| 6 | `set_by` | text | no | 'agent'::text |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.cls_versions`

- Rows ≈ 68 · size 1504 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (brand_key, version)
- References: `brand_key` → `private.cls_brands` (on delete a)
- Referenced by 1 tables: private.cls_current
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `version` | integer | no |  |  |
| 4 | `status` | text | no |  |  |
| 5 | `template_version` | integer | no |  |  |
| 6 | `fingerprint` | text | no |  |  |
| 7 | `stock_as_of` | timestamp with time zone | yes |  |  |
| 8 | `rows` | jsonb | no |  |  |
| 9 | `changes` | jsonb | no | '[]'::jsonb |  |
| 10 | `excluded` | jsonb | no | '[]'::jsonb |  |
| 11 | `qa` | jsonb | yes |  |  |
| 12 | `files` | jsonb | no | '{}'::jsonb |  |
| 13 | `pages` | integer | yes |  |  |
| 14 | `size_bytes` | bigint | yes |  |  |
| 15 | `auto` | boolean | no | false |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `decided_by` | uuid | yes |  |  |
| 18 | `decided_label` | text | yes |  |  |
| 19 | `decided_at` | timestamp with time zone | yes |  |  |
| 20 | `decision_note` | text | yes |  |  |
| 21 | `published_at` | timestamp with time zone | yes |  |  |

## `private.company_calendar`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `weekend_days` | _int4[] | no | '{5,6}'::integer[] |  |
| 3 | `updated_by_name` | text | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.company_holidays`

- Rows ≈ 5 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `day`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `name` | text | no |  |  |
| 3 | `added_by_name` | text | yes |  |  |
| 4 | `added_at` | timestamp with time zone | no | now() |  |

## `private.cov_audit`

- Rows ≈ 5 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cov_audit_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `actor_name` | text | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `data` | jsonb | yes |  |  |

## `private.cov_candidates`

- Rows ≈ 1045 · size 1072 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 5
- Primary key: `id` · Unique: (customer_id, ukey)
- References: `city_code` → `private.cov_cities` (on delete a), `customer_id` → `public.customers` (on delete c)
- Referenced by 1 tables: private.cov_locations
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `source` | text | no |  |  |
| 4 | `place_id` | text | yes |  |  |
| 5 | `name` | text | yes |  |  |
| 6 | `address` | text | yes |  |  |
| 7 | `lat` | numeric | yes |  |  |
| 8 | `lng` | numeric | yes |  |  |
| 9 | `city_code` | text | yes |  |  |
| 10 | `business_status` | text | yes |  |  |
| 11 | `maps_uri` | text | yes |  |  |
| 12 | `types` | _text[] | yes |  |  |
| 13 | `phone_match` | boolean | yes |  |  |
| 14 | `from_headhunter` | boolean | no | false |  |
| 15 | `score` | integer | no | 0 |  |
| 16 | `reasons` | jsonb | no | '[]'::jsonb |  |
| 17 | `status` | text | no | 'open'::text |  |
| 18 | `fetched_at` | timestamp with time zone | no | now() |  |
| 19 | `expires_at` | timestamp with time zone | yes |  |  |
| 20 | `ukey` | text | yes |  |  |

## `private.cov_cities`

- Rows ≈ 45 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- Referenced by 2 tables: private.cov_candidates, private.cov_locations
- Used by: 14 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `region_ar` | text | no |  |  |
| 5 | `lat` | numeric | no |  |  |
| 6 | `lng` | numeric | no |  |  |
| 7 | `radius_km` | integer | no | 35 |  |
| 8 | `aliases` | _text[] | no | '{}'::text[] |  |

## `private.cov_form_links`

- Rows ≈ 604 · size 280 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (customer_id), (token_hash)
- References: `customer_id` → `public.customers` (on delete c)
- Referenced by 2 tables: private.cov_form_submissions, private.cov_form_tokens
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_hash` | bytea | no |  |  |
| 4 | `token_hint` | text | no |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |
| 6 | `created_by` | uuid | yes |  |  |
| 7 | `created_by_name` | text | yes |  |  |
| 8 | `expires_at` | timestamp with time zone | no |  |  |
| 9 | `revoked_at` | timestamp with time zone | yes |  |  |
| 10 | `copied_at` | timestamp with time zone | yes |  |  |
| 11 | `copied_by_name` | text | yes |  |  |
| 12 | `opens` | integer | no | 0 |  |
| 13 | `first_opened_at` | timestamp with time zone | yes |  |  |
| 14 | `last_opened_at` | timestamp with time zone | yes |  |  |
| 15 | `submissions` | integer | no | 0 |  |
| 16 | `submitted_at` | timestamp with time zone | yes |  |  |

## `private.cov_form_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 7
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `base_url` | text | no | 'https://techana.io/locations/'::text |  |
| 3 | `link_days` | integer | no | 120 |  |
| 4 | `open_per_hour` | integer | no | 120 |  |
| 5 | `submit_per_hour` | integer | no | 10 |  |
| 6 | `max_branches` | integer | no | 30 |  |
| 7 | `message` | text | no | 'السلام عليكم {customer}،
معك {rep} من تقانة.
نجهّز لحملات إ |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |
| 9 | `updated_by` | uuid | yes |  |  |

## `private.cov_form_submissions`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 7
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete c), `link_id` → `private.cov_form_links` (on delete c)
- Referenced by 1 tables: private.cov_locations
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `link_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `created_at` | timestamp with time zone | no | now() |  |
| 5 | `status` | text | no | 'new'::text |  |
| 6 | `contact_name` | text | yes |  |  |
| 7 | `whatsapp` | text | yes |  |  |
| 8 | `social` | text | yes |  |  |
| 9 | `consent_public` | boolean | no | false |  |
| 10 | `note` | text | yes |  |  |
| 11 | `branches` | jsonb | no |  |  |
| 12 | `reviewed_by` | uuid | yes |  |  |
| 13 | `reviewed_by_name` | text | yes |  |  |
| 14 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 15 | `review_note` | text | yes |  |  |
| 16 | `result` | jsonb | yes |  |  |

## `private.cov_form_tokens`

- Rows ≈ 604 · size 136 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `link_id`
- References: `link_id` → `private.cov_form_links` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `link_id` | uuid | no |  |  |
| 2 | `token` | text | no |  |  |

## `private.cov_jobs`

- Rows ≈ 604 · size 256 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `status` | text | no | 'queued'::text |  |
| 3 | `step` | text | no | 'locate'::text |  |
| 4 | `resume_status` | text | yes |  |  |
| 5 | `priority` | integer | no | 0 |  |
| 6 | `attempts` | integer | no | 0 |  |
| 7 | `last_error` | text | yes |  |  |
| 8 | `next_try_at` | timestamp with time zone | no | now() |  |
| 9 | `locked_until` | timestamp with time zone | yes |  |  |
| 10 | `query` | text | yes |  |  |
| 11 | `result_count` | integer | yes |  |  |
| 12 | `decided_by` | uuid | yes |  |  |
| 13 | `decided_by_name` | text | yes |  |  |
| 14 | `decided_at` | timestamp with time zone | yes |  |  |
| 15 | `finished_at` | timestamp with time zone | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.cov_locations`

- Rows ≈ 53 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 11
- Primary key: `id`
- References: `candidate_id` → `private.cov_candidates` (on delete n), `city_code` → `private.cov_cities` (on delete a), `customer_id` → `public.customers` (on delete c), `form_submission_id` → `private.cov_form_submissions` (on delete n)
- Used by: 14 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `kind` | text | no | 'main'::text |  |
| 4 | `label` | text | yes |  |  |
| 5 | `lat` | numeric | yes |  |  |
| 6 | `lng` | numeric | yes |  |  |
| 7 | `city_code` | text | yes |  |  |
| 8 | `district` | text | yes |  |  |
| 9 | `source` | text | no |  |  |
| 10 | `place_id` | text | yes |  |  |
| 11 | `maps_url` | text | yes |  |  |
| 12 | `relation` | text | no | 'trading'::text |  |
| 13 | `confirmed` | boolean | no | false |  |
| 14 | `verified_by` | uuid | yes |  |  |
| 15 | `verified_by_name` | text | yes |  |  |
| 16 | `verified_at` | timestamp with time zone | yes |  |  |
| 17 | `expires_at` | timestamp with time zone | yes |  |  |
| 18 | `candidate_id` | uuid | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |
| 21 | `form_submission_id` | uuid | yes |  |  |
| 22 | `phone` | text | yes |  |  |
| 23 | `hours_text` | text | yes |  |  |
| 24 | `installs` | boolean | yes |  |  |

## `private.cov_place_sites`

- Rows ≈ 9 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `customer_id, place_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `place_id` | text | no |  |  |
| 3 | `website` | text | no |  |  |
| 4 | `fetched_at` | timestamp with time zone | no | now() |  |
| 5 | `expires_at` | timestamp with time zone | no |  |  |

## `private.cov_runs`

- Rows ≈ 24 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cov_runs_id_seq'::regclass) |  |
| 2 | `started_at` | timestamp with time zone | no | now() |  |
| 3 | `finished_at` | timestamp with time zone | yes |  |  |
| 4 | `trigger` | text | yes |  |  |
| 5 | `stats` | jsonb | yes |  |  |
| 6 | `error` | text | yes |  |  |

## `private.cov_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 10
- Primary key: `id`
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `paused` | boolean | no | false |  |
| 3 | `daily_places_cap` | integer | no | 120 |  |
| 4 | `total_places_cap` | integer | no | 650 |  |
| 5 | `batch_size` | integer | no | 12 |  |
| 6 | `auto_accept_score` | integer | no | 85 |  |
| 7 | `max_attempts` | integer | no | 3 |  |
| 8 | `places_cache_days` | integer | no | 30 |  |
| 9 | `usd_per_1000` | numeric | no | 32 |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_by` | uuid | yes |  |  |
| 12 | `wtb_google_daily` | integer | no | 40 |  |
| 13 | `wtb_boost_day` | date | yes |  |  |
| 14 | `wtb_boost_calls` | integer | no | 0 |  |
| 15 | `wtb_boost_since` | timestamp with time zone | yes |  |  |

## `private.cov_usage`

- Rows ≈ 14 · size 56 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `day`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `places_search` | integer | no | 0 |  |
| 3 | `places_details` | integer | no | 0 |  |
| 4 | `link_resolve` | integer | no | 0 |  |

## `private.cp_candidates`

- Rows ≈ 1085 · size 2152 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (key)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `rule_id` → `private.cp_rules` (on delete a)
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `key` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `scope` | text | no |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `brand_key` | text | yes |  |  |
| 7 | `brand_label` | text | yes |  |  |
| 8 | `confidence` | text | no |  |  |
| 9 | `standard_price` | numeric | yes |  |  |
| 10 | `suggested_kind` | text | no |  |  |
| 11 | `suggested_value` | numeric | no |  |  |
| 12 | `modal_price` | numeric | yes |  |  |
| 13 | `avg_disc_pct` | numeric | yes |  |  |
| 14 | `docs_total` | integer | no | 0 |  |
| 15 | `docs_below` | integer | no | 0 |  |
| 16 | `docs_at_modal` | integer | no | 0 |  |
| 17 | `products_n` | integer | yes |  |  |
| 18 | `qty_total` | numeric | yes |  |  |
| 19 | `first_date` | date | yes |  |  |
| 20 | `last_date` | date | yes |  |  |
| 21 | `last_price` | numeric | yes |  |  |
| 22 | `quote_hits` | integer | no | 0 |  |
| 23 | `evidence` | jsonb | no | '[]'::jsonb |  |
| 24 | `explain_ar` | text | no |  |  |
| 25 | `status` | text | no | 'new'::text |  |
| 26 | `decided_by_name` | text | yes |  |  |
| 27 | `decided_at` | timestamp with time zone | yes |  |  |
| 28 | `decided_note` | text | yes |  |  |
| 29 | `rule_id` | uuid | yes |  |  |
| 30 | `refreshed_at` | timestamp with time zone | no | now() |  |
| 31 | `created_at` | timestamp with time zone | no | now() |  |

## `private.cp_exceptions`

- Rows ≈ 0 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (kind, doc_no, line_no)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `doc_no` | text | no |  |  |
| 7 | `line_no` | integer | no | 0 |  |
| 8 | `doc_date` | date | yes |  |  |
| 9 | `qty` | numeric | yes |  |  |
| 10 | `actual_price` | numeric | yes |  |  |
| 11 | `expected_price` | numeric | yes |  |  |
| 12 | `list_price` | numeric | yes |  |  |
| 13 | `diff` | numeric | yes |  |  |
| 14 | `rule_id` | uuid | yes |  |  |
| 15 | `rule_kind` | text | yes |  |  |
| 16 | `rule_label` | text | yes |  |  |
| 17 | `status` | text | no | 'open'::text |  |
| 18 | `edit_request_id` | uuid | yes |  |  |
| 19 | `note` | text | yes |  |  |
| 20 | `decided_by_name` | text | yes |  |  |
| 21 | `decided_at` | timestamp with time zone | yes |  |  |
| 22 | `created_at` | timestamp with time zone | no | now() |  |

## `private.cp_meta`

- Rows ≈ 1 · size 56 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `version` | bigint | no | 1 |  |
| 3 | `changed_at` | timestamp with time zone | no | now() |  |
| 4 | `last_discovery_at` | timestamp with time zone | yes |  |  |
| 5 | `last_invoice_scan_at` | timestamp with time zone | yes |  |  |

## `private.cp_offer_customers`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `offer_id, customer_id`
- References: `customer_id` → `public.customers` (on delete a), `offer_id` → `public.partner_offers` (on delete c)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `offer_id` | uuid | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `added_by_name` | text | yes |  |  |
| 4 | `added_at` | timestamp with time zone | no | now() |  |

## `private.cp_profiles`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `last_review_at` | timestamp with time zone | yes |  |  |
| 3 | `reviewed_by_name` | text | yes |  |  |
| 4 | `next_review_at` | date | yes |  |  |
| 5 | `review_note` | text | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.cp_rule_log`

- Rows ≈ 0 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `rule_id` → `private.cp_rules` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `rule_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `old` | jsonb | yes |  |  |
| 5 | `new` | jsonb | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `by_uid` | uuid | yes |  |  |
| 8 | `by_name` | text | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `private.cp_rules`

- Rows ≈ 0 · size 112 KB · RLS OFF · policies none (deny-by-default) · indexes 6 · triggers 1 · check constraints 11
- Primary key: `id` · Unique: (rule_no)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `supersedes` → `private.cp_rules` (on delete a)
- Referenced by 3 tables: private.cp_candidates, private.cp_rule_log, private.cp_rules
- Used by: 16 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `rule_no` | text | no | ('CP-'::text // lpad((nextval('private.cp_rule_seq'::regclas |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `scope` | text | no |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `brand_key` | text | yes |  |  |
| 7 | `brand_label` | text | yes |  |  |
| 8 | `category_key` | text | yes |  |  |
| 9 | `kind` | text | no |  |  |
| 10 | `value` | numeric | no |  |  |
| 11 | `currency` | text | no | 'SAR'::text |  |
| 12 | `is_promo` | boolean | no | false |  |
| 13 | `effective_from` | date | no |  |  |
| 14 | `effective_until` | date | yes |  |  |
| 15 | `status` | text | no | 'draft'::text |  |
| 16 | `voided` | boolean | no | false |  |
| 17 | `version` | integer | no | 1 |  |
| 18 | `lineage` | uuid | no |  |  |
| 19 | `supersedes` | uuid | yes |  |  |
| 20 | `source` | text | no | 'manual'::text |  |
| 21 | `candidate_id` | uuid | yes |  |  |
| 22 | `evidence` | jsonb | yes |  |  |
| 23 | `reason` | text | yes |  |  |
| 24 | `internal_note` | text | yes |  |  |
| 25 | `attachment_path` | text | yes |  |  |
| 26 | `needs_mgmt` | boolean | no | false |  |
| 27 | `requested_by` | uuid | yes |  |  |
| 28 | `requested_by_name` | text | yes |  |  |
| 29 | `requested_sp` | uuid | yes |  |  |
| 30 | `created_by` | uuid | yes |  |  |
| 31 | `created_by_name` | text | yes |  |  |
| 32 | `created_at` | timestamp with time zone | no | now() |  |
| 33 | `approved_by` | uuid | yes |  |  |
| 34 | `approved_by_name` | text | yes |  |  |
| 35 | `approved_at` | timestamp with time zone | yes |  |  |
| 36 | `decided_note` | text | yes |  |  |
| 37 | `ended_by_name` | text | yes |  |  |
| 38 | `ended_at` | timestamp with time zone | yes |  |  |
| 39 | `end_reason` | text | yes |  |  |
| 40 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.cp_settings`

- Rows ≈ 18 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 0
- Primary key: `key`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | no |  |  |
| 3 | `label_ar` | text | no |  |  |
| 4 | `updated_by_name` | text | yes |  |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.credit_limit_state`

- Rows ≈ 47 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `level` | text | no |  |  |
| 3 | `since` | timestamp with time zone | no | now() |  |
| 4 | `open_total` | numeric | yes |  |  |
| 5 | `credit_limit` | numeric | yes |  |  |
| 6 | `alerted_level` | text | yes |  |  |
| 7 | `alerted_at` | timestamp with time zone | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.credit_policy`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `order_limit_days` | integer | yes |  |  |
| 3 | `credit_limit` | numeric | yes |  |  |
| 4 | `limit_note` | text | yes |  |  |
| 5 | `credit_note` | text | yes |  |  |
| 6 | `updated_by` | uuid | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.credit_policy_log`

- Rows ≈ 0 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `field` | text | no |  |  |
| 4 | `old_value` | numeric | yes |  |  |
| 5 | `new_value` | numeric | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `by_salesperson` | uuid | yes |  |  |
| 8 | `by_user` | uuid | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `private.cs_terms`

- Rows ≈ 2610 · size 2200 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.cs_terms_id_seq'::regclass) |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `term` | text | no |  |  |
| 5 | `norm` | text | no |  |  |
| 6 | `akey` | text | yes |  |  |

## `private.cust_otp`

- Rows ≈ 0 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `purpose` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `subject_ref` | text | yes |  |  |
| 5 | `phone` | text | no |  |  |
| 6 | `code_hash` | bytea | no |  |  |
| 7 | `expires_at` | timestamp with time zone | no |  |  |
| 8 | `attempts` | integer | no | 0 |  |
| 9 | `max_attempts` | integer | no | 5 |  |
| 10 | `consumed_at` | timestamp with time zone | yes |  |  |
| 11 | `delivery` | text | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `dispatched_at` | timestamp with time zone | yes |  |  |
| 14 | `delivery_detail` | text | yes |  |  |

## `private.cust_otp_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `provider` | text | yes |  |  |
| 3 | `webhook_url` | text | yes |  |  |
| 4 | `sender` | text | yes |  |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |
| 6 | `choice` | text | yes |  |  |
| 7 | `wa_template` | text | yes |  |  |
| 8 | `wa_language` | text | no | 'ar'::text |  |
| 9 | `last_test` | text | yes |  |  |
| 10 | `last_test_at` | timestamp with time zone | yes |  |  |
| 11 | `updated_by_name` | text | yes |  |  |

## `private.customer_data_audit`

- Rows ≈ 2330 · size 976 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `field` | text | no |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `old_value` | text | yes |  |  |
| 6 | `new_value` | text | yes |  |  |
| 7 | `source` | text | no |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `import_key` | text | yes |  |  |
| 10 | `actor` | uuid | yes |  |  |
| 11 | `actor_name` | text | yes |  |  |
| 12 | `at` | timestamp with time zone | no | now() |  |

## `private.cw_alerts`

- Rows ≈ 10 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (dedupe_key)
- References: `run_id` → `private.cw_runs` (on delete n), `watch_id` → `private.cw_watch` (on delete c)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `dedupe_key` | text | no |  |  |
| 3 | `watch_id` | uuid | no |  |  |
| 4 | `run_id` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |
| 7 | `price` | numeric | yes |  |  |
| 8 | `ref_price` | numeric | yes |  |  |
| 9 | `pct` | numeric | yes |  |  |
| 10 | `seller` | text | yes |  |  |
| 11 | `url` | text | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `seen_at` | timestamp with time zone | yes |  |  |
| 14 | `seen_by` | text | yes |  |  |

## `private.cw_discovery`

- Rows ≈ 6 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `last_run` | timestamp with time zone | yes |  |  |
| 3 | `requested_at` | timestamp with time zone | yes |  |  |
| 4 | `found` | integer | no | 0 |  |

## `private.cw_prices`

- Rows ≈ 43 · size 128 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (watch_id, url_key, seen_on)
- References: `run_id` → `private.cw_runs` (on delete n), `watch_id` → `private.cw_watch` (on delete c)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `watch_id` | uuid | no |  |  |
| 3 | `run_id` | uuid | yes |  |  |
| 4 | `observed_at` | timestamp with time zone | no | now() |  |
| 5 | `seen_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 6 | `seller` | text | yes |  |  |
| 7 | `domain` | text | no |  |  |
| 8 | `url` | text | no |  |  |
| 9 | `url_key` | text | no |  |  |
| 10 | `title` | text | yes |  |  |
| 11 | `price` | numeric | no |  |  |
| 12 | `was_price` | numeric | yes |  |  |
| 13 | `currency` | text | no | 'SAR'::text |  |
| 14 | `in_stock` | boolean | yes |  |  |
| 15 | `promo` | text | yes |  |  |

## `private.cw_runs`

- Rows ≈ 218 · size 304 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `product_id` → `public.products` (on delete n)
- Referenced by 2 tables: private.cw_alerts, private.cw_prices
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `trigger` | text | no | 'schedule'::text |  |
| 4 | `started_by` | text | yes |  |  |
| 5 | `started_at` | timestamp with time zone | no | now() |  |
| 6 | `finished_at` | timestamp with time zone | yes |  |  |
| 7 | `status` | text | no | 'running'::text |  |
| 8 | `watch_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 9 | `product_id` | uuid | yes |  |  |
| 10 | `queries` | _text[] | no | '{}'::text[] |  |
| 11 | `limitations` | _text[] | no | '{}'::text[] |  |
| 12 | `usage` | jsonb | no | '{}'::jsonb |  |
| 13 | `prices` | integer | no | 0 |  |
| 14 | `new_watches` | integer | no | 0 |  |
| 15 | `alerts` | integer | no | 0 |  |
| 16 | `dropped` | integer | no | 0 |  |
| 17 | `error` | text | yes |  |  |

## `private.cw_watch`

- Rows ≈ 41 · size 136 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (dedupe_key)
- References: `finding_id` → `public.si_findings` (on delete n), `our_product_id` → `public.products` (on delete n)
- Referenced by 2 tables: private.cw_alerts, private.cw_prices
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `dedupe_key` | text | no |  |  |
| 3 | `label` | text | no |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `model` | text | yes |  |  |
| 6 | `variant` | text | yes |  |  |
| 7 | `category` | text | yes |  |  |
| 8 | `our_product_id` | uuid | yes |  |  |
| 9 | `finding_id` | uuid | yes |  |  |
| 10 | `source` | text | no | 'manual'::text |  |
| 11 | `match_note` | text | yes |  |  |
| 12 | `active` | boolean | no | true |  |
| 13 | `every_days` | integer | no | 3 |  |
| 14 | `next_due` | timestamp with time zone | no | now() |  |
| 15 | `last_checked` | timestamp with time zone | yes |  |  |
| 16 | `misses` | integer | no | 0 |  |
| 17 | `created_by` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.data_watermarks`

- Rows ≈ 2 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | text | yes |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |

## `private.demo_cleanup_backup`

- Rows ≈ 0 · size 192 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.demo_cleanup_backup_id_seq'::regclass) |  |
| 2 | `batch_id` | text | no |  |  |
| 3 | `table_name` | text | no |  |  |
| 4 | `pk` | jsonb | no |  |  |
| 5 | `row_data` | jsonb | no |  |  |
| 6 | `backed_up_at` | timestamp with time zone | no | now() |  |

## `private.deploy_functions`

- Rows ≈ 60 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `name`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `name` | text | no |  |  |
| 2 | `source_sha` | text | no |  |  |
| 3 | `git_sha` | text | no |  |  |
| 4 | `verify_jwt` | boolean | no |  |  |
| 5 | `deployed_at` | timestamp with time zone | yes |  |  |
| 6 | `run_id` | text | no |  |  |

## `private.deploy_runs`

- Rows ≈ 434 · size 352 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (run_id, run_attempt)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `run_id` | text | no |  |  |
| 3 | `run_attempt` | integer | no | 1 |  |
| 4 | `sha` | text | no |  |  |
| 5 | `pr` | text | yes |  |  |
| 6 | `trigger` | text | no |  |  |
| 7 | `actor` | text | yes |  |  |
| 8 | `started_at` | timestamp with time zone | no | now() |  |
| 9 | `finished_at` | timestamp with time zone | yes |  |  |
| 10 | `status` | text | no | 'running'::text |  |
| 11 | `stages` | jsonb | no | '{}'::jsonb |  |
| 12 | `migrations` | _text[] | no | '{}'::text[] |  |
| 13 | `functions` | _text[] | no | '{}'::text[] |  |
| 14 | `pending` | _text[] | no | '{}'::text[] |  |
| 15 | `error` | text | yes |  |  |

## `private.dv_blocklist`

- Rows ≈ 207 · size 96 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `platform, platform_id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `platform` | text | no |  |  |
| 2 | `platform_id` | text | no |  |  |
| 3 | `title` | text | yes |  |  |
| 4 | `channel` | text | yes |  |  |
| 5 | `channel_id` | text | yes |  |  |
| 6 | `brand_key` | text | yes |  |  |
| 7 | `video_type` | text | yes |  |  |
| 8 | `language` | text | yes |  |  |
| 9 | `reason` | text | yes |  |  |
| 10 | `by_label` | text | yes |  |  |
| 11 | `at` | timestamp with time zone | no | now() |  |

## `private.dv_bought_fn`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `fn`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `fn` | text | no |  |  |
| 2 | `def` | text | no |  |  |
| 3 | `saved_at` | timestamp with time zone | no | now() |  |

## `private.dv_brand_aliases`

- Rows ≈ 66 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `brand_key`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `alias_rx` | text | no |  |  |
| 3 | `is_catalog` | boolean | no | true |  |

## `private.dv_content_checks`

- Rows ≈ 338 · size 160 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `key`
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `verdict` | text | no |  |  |
| 3 | `note` | text | yes |  |  |
| 4 | `checked_by` | text | no | 'Claude — مراجعة لقطات'::text |  |
| 5 | `checked_at` | timestamp with time zone | no | now() |  |

## `private.dv_cta_fn`

- Rows ≈ 2 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `fn`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `fn` | text | no |  |  |
| 2 | `def` | text | no |  |  |

## `private.dv_lib_models`

- Rows ≈ 78 · size 144 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `key`
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `kind` | text | no | 'default'::text |  |
| 5 | `match_rx` | text | no |  |  |
| 6 | `prod_rx` | text | yes |  |  |
| 7 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |
| 10 | `specific_rx` | text | yes |  |  |
| 11 | `scope_hint` | text | no | 'model'::text |  |

## `private.dv_match_audit`

- Rows ≈ 9731 · size 11776 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.dv_match_audit_id_seq'::regclass) |  |
| 2 | `run` | text | no |  |  |
| 3 | `candidate_id` | uuid | yes |  |  |
| 4 | `platform_id` | text | yes |  |  |
| 5 | `title` | text | yes |  |  |
| 6 | `channel` | text | yes |  |  |
| 7 | `before` | jsonb | yes |  |  |
| 8 | `after` | jsonb | yes |  |  |
| 9 | `outcome` | text | no |  |  |
| 10 | `display_video_id` | uuid | yes |  |  |
| 11 | `tv_action` | text | yes |  |  |
| 12 | `at` | timestamp with time zone | no | now() |  |

## `private.dv_match_quarantine_log`

- Rows ≈ 54 · size 216 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.dv_match_quarantine_log_id_seq'::regclass) |  |
| 2 | `display_video_id` | uuid | yes |  |  |
| 3 | `candidate_id` | uuid | yes |  |  |
| 4 | `before` | jsonb | yes |  |  |
| 5 | `reason` | text | yes |  |  |
| 6 | `at` | timestamp with time zone | yes | now() |  |
| 7 | `by_label` | text | yes |  |  |

## `private.dv_playlist_backups`

- Rows ≈ 47 · size 112 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.dv_playlist_backups_id_seq'::regclass) |  |
| 2 | `playlist_id` | uuid | no |  |  |
| 3 | `video_ids` | _uuid[] | no |  |  |
| 4 | `release` | text | no |  |  |
| 5 | `saved_at` | timestamp with time zone | no | now() |  |

## `private.dv_product_device`

- Rows ≈ 590 · size 128 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `name` | text | yes |  |  |
| 3 | `device` | text | yes |  |  |

## `private.dv_review_log`

- Rows ≈ 209 · size 136 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.dv_review_log_id_seq'::regclass) |  |
| 2 | `candidate_id` | uuid | yes |  |  |
| 3 | `platform_id` | text | yes |  |  |
| 4 | `sig` | text | yes |  |  |
| 5 | `kind` | text | yes |  |  |
| 6 | `decision` | text | no |  |  |
| 7 | `reason` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `product_id` | uuid | yes |  |  |
| 10 | `channel_id` | text | yes |  |  |
| 11 | `brand_key` | text | yes |  |  |
| 12 | `video_type` | text | yes |  |  |
| 13 | `language` | text | yes |  |  |
| 14 | `orientation` | text | yes |  |  |
| 15 | `by_uid` | uuid | yes |  |  |
| 16 | `by_label` | text | yes |  |  |
| 17 | `at` | timestamp with time zone | no | now() |  |

## `private.dv_rule_excluded`

- Rows ≈ 20 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `video_id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `video_id` | uuid | no |  |  |
| 2 | `old_status` | text | no |  |  |
| 3 | `old_note` | text | yes |  |  |
| 4 | `rule` | text | no | 'over_2_min'::text |  |
| 5 | `excluded_at` | timestamp with time zone | no | now() |  |

## `private.dv_run_tokens`

- Rows ≈ 10 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (token_hash)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `token_hash` | text | no |  |  |
| 3 | `runner` | text | yes |  |  |
| 4 | `created_at` | timestamp with time zone | no | now() |  |
| 5 | `expires_at` | timestamp with time zone | no | (now() + '03:00:00'::interval) |  |
| 6 | `finished_at` | timestamp with time zone | yes |  |  |

## `private.dv_scout_brands`

> Brands whose official-store films the display scout may add and approve (Abdullah 2026-10-24). Remove a row to stop a brand.

- Rows ≈ 25 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `brand_key`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `auto_approve` | boolean | no | true |  |
| 3 | `basis` | text | no |  |  |
| 4 | `added_label` | text | no |  |  |
| 5 | `added_at` | timestamp with time zone | no | now() |  |

## `private.dv_settings`

- Rows ≈ 5 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | no |  |  |
| 3 | `updated_label` | text | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.dv_tv_misses`

- Rows ≈ 1 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `slot`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `slot` | timestamp with time zone | no |  |  |
| 2 | `n` | integer | no | 0 |  |

## `private.dv_twolinks_fn`

- Rows ≈ 8 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `fn`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `fn` | text | no |  |  |
| 2 | `def` | text | no |  |  |

## `private.dv_twolinks_rows`

- Rows ≈ 23 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `kind, id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `kind` | text | no |  |  |
| 2 | `id` | uuid | no |  |  |

## `private.dv_twolinks_videos`

- Rows ≈ 34 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `video_id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `video_id` | uuid | no |  |  |
| 2 | `old_status` | text | yes |  |  |
| 3 | `old_note` | text | yes |  |  |
| 4 | `old_process_status` | text | yes |  |  |
| 5 | `old_attempts` | integer | yes |  |  |
| 6 | `old_product` | uuid | yes |  |  |
| 7 | `old_brand` | text | yes |  |  |

## `private.erp_doc_exclusions`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `doc_no`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_no` | text | no |  |  |
| 2 | `account_number` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `amount` | numeric | no |  |  |
| 5 | `reason` | text | no |  |  |
| 6 | `decided_by` | text | no |  |  |
| 7 | `decided_at` | timestamp with time zone | no | now() |  |
| 8 | `receivable_backup` | jsonb | yes |  |  |

## `private.erp_item_sales_customer`

> Brains Item Sales exports aggregated per customer (net = invoice value - return value - discount). Feeds customer_sales_summary.report_* and the monthly reconciliation. Not read by the browser.

- Rows ≈ 0 · size 544 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `snapshot, customer_code`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `snapshot` | text | no |  |  |
| 2 | `period_from` | date | no |  |  |
| 3 | `period_to` | date | no |  |  |
| 4 | `customer_code` | text | no |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `invoice_units` | numeric | no | 0 |  |
| 7 | `invoice_value` | numeric | no | 0 |  |
| 8 | `return_units` | numeric | no | 0 |  |
| 9 | `return_value` | numeric | no | 0 |  |
| 10 | `discount` | numeric | no | 0 |  |
| 11 | `net_units` | numeric | no | 0 |  |
| 12 | `net_value` | numeric | no | 0 |  |
| 13 | `free_qty` | numeric | no | 0 |  |
| 14 | `sku_count` | integer | no | 0 |  |
| 15 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.erp_overlay_base`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 604 · size 208 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `receivable_id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `receivable_id` | uuid | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `existed` | boolean | no |  |  |
| 4 | `brains_outstanding` | numeric | yes |  |  |
| 5 | `brains_status` | text | yes |  |  |
| 6 | `set_outstanding` | numeric | no |  |  |
| 7 | `set_status` | text | no |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.erp_overlay_lines`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 464 · size 328 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.erp_overlay_lines_id_seq'::regclass) |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `account_number` | text | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `doc_type` | text | no |  |  |
| 6 | `doc_no` | text | no |  |  |
| 7 | `doc_date` | date | no |  |  |
| 8 | `debit` | numeric | no | 0 |  |
| 9 | `credit` | numeric | no | 0 |  |
| 10 | `details` | text | yes |  |  |
| 11 | `app_payment_id` | uuid | yes |  |  |
| 12 | `balance_at` | timestamp with time zone | no |  |  |
| 13 | `computed_at` | timestamp with time zone | no | now() |  |

## `private.erp_overlay_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 4033 · size 1992 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.erp_overlay_runs_id_seq'::regclass) |  |
| 2 | `ran_at` | timestamp with time zone | no | now() |  |
| 3 | `result` | jsonb | no |  |  |

## `private.erp_overlay_settings`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `balance_max_age` | interval | no | '36:00:00'::interval |  |
| 4 | `lookback_days` | integer | no | 7 |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.fin_ai_usage`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 9 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.fin_ai_usage_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `task` | text | no |  |  |
| 4 | `specialist` | text | no |  |  |
| 5 | `ref` | text | yes |  |  |
| 6 | `trigger` | text | no | 'schedule'::text |  |
| 7 | `model` | text | yes |  |  |
| 8 | `input_tokens` | integer | no | 0 |  |
| 9 | `output_tokens` | integer | no | 0 |  |
| 10 | `cost_usd` | numeric | no | 0 |  |
| 11 | `status` | text | no |  |  |
| 12 | `input_hash` | text | yes |  |  |
| 13 | `requested_by` | uuid | yes |  |  |
| 14 | `error` | text | yes |  |  |

## `private.fin_balance_snapshots`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 8279 · size 1248 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `as_of, gid`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `as_of` | date | no |  |  |
| 2 | `gid` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `total` | numeric | no | 0 |  |
| 5 | `overdue` | numeric | no | 0 |  |
| 6 | `d60` | numeric | no | 0 |  |
| 7 | `d90` | numeric | no | 0 |  |
| 8 | `credits` | numeric | no | 0 |  |
| 9 | `net` | numeric | no | 0 |  |
| 10 | `taken_at` | timestamp with time zone | no | now() |  |

## `private.fin_finding_events`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 104 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `finding_id` → `private.fin_findings` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.fin_finding_events_id_seq'::regclass) |  |
| 2 | `finding_id` | bigint | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `from_status` | text | yes |  |  |
| 7 | `to_status` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |

## `private.fin_findings`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 82 · size 208 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (dedup_key)
- Referenced by 1 tables: private.fin_finding_events
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.fin_findings_id_seq'::regclass) |  |
| 2 | `check_code` | text | no |  |  |
| 3 | `specialist` | text | no |  |  |
| 4 | `severity` | text | no |  |  |
| 5 | `basis` | text | no | 'fact'::text |  |
| 6 | `dedup_key` | text | no |  |  |
| 7 | `title_ar` | text | no |  |  |
| 8 | `detail_ar` | text | yes |  |  |
| 9 | `recommendation_ar` | text | yes |  |  |
| 10 | `amount_sar` | numeric | yes |  |  |
| 11 | `customer_id` | uuid | yes |  |  |
| 12 | `salesperson_id` | uuid | yes |  |  |
| 13 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 14 | `status` | text | no | 'open'::text |  |
| 15 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 16 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 17 | `seen_runs` | integer | no | 1 |  |
| 18 | `first_run_id` | bigint | yes |  |  |
| 19 | `last_run_id` | bigint | yes |  |  |
| 20 | `closed_at` | timestamp with time zone | yes |  |  |
| 21 | `closed_by` | uuid | yes |  |  |
| 22 | `close_note` | text | yes |  |  |
| 23 | `notified_at` | timestamp with time zone | yes |  |  |
| 24 | `ai_note` | jsonb | yes |  |  |
| 25 | `ai_at` | timestamp with time zone | yes |  |  |

## `private.fin_month_close`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `month`
- References: `recorded_by` → `public.salespeople` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `month` | date | no |  |  |
| 2 | `closed` | boolean | no | true |  |
| 3 | `confirmed_by` | text | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `recorded_by` | uuid | yes |  |  |
| 6 | `recorded_at` | timestamp with time zone | no | now() |  |

## `private.fin_reports`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 4 · size 112 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (kind, period_start)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.fin_reports_id_seq'::regclass) |  |
| 2 | `kind` | text | no |  |  |
| 3 | `period_start` | date | no |  |  |
| 4 | `period_end` | date | no |  |  |
| 5 | `status` | text | no | 'preliminary'::text |  |
| 6 | `metrics` | jsonb | no | '{}'::jsonb |  |
| 7 | `ai_summary` | jsonb | yes |  |  |
| 8 | `ai_at` | timestamp with time zone | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |
| 11 | `notified_at` | timestamp with time zone | yes |  |  |

## `private.fin_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 13 · size 120 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.fin_runs_id_seq'::regclass) |  |
| 2 | `kind` | text | no |  |  |
| 3 | `trigger` | text | no | 'schedule'::text |  |
| 4 | `as_of` | date | no |  |  |
| 5 | `started_at` | timestamp with time zone | no | now() |  |
| 6 | `finished_at` | timestamp with time zone | yes |  |  |
| 7 | `status` | text | no | 'running'::text |  |
| 8 | `freshness` | jsonb | no | '{}'::jsonb |  |
| 9 | `metrics` | jsonb | no | '{}'::jsonb |  |
| 10 | `checks` | jsonb | no | '{}'::jsonb |  |
| 11 | `new_findings` | integer | no | 0 |  |
| 12 | `reopened` | integer | no | 0 |  |
| 13 | `auto_closed` | integer | no | 0 |  |
| 14 | `open_findings` | integer | no | 0 |  |
| 15 | `notified` | boolean | no | false |  |
| 16 | `ai_note` | jsonb | yes |  |  |
| 17 | `ai_at` | timestamp with time zone | yes |  |  |
| 18 | `started_by` | uuid | yes |  |  |
| 19 | `error` | text | yes |  |  |

## `private.fin_settings`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- References: `updated_by` → `public.salespeople` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `daily_enabled` | boolean | no | true |  |
| 3 | `weekly_enabled` | boolean | no | true |  |
| 4 | `monthly_enabled` | boolean | no | true |  |
| 5 | `daily_hour` | integer | no | 9 |  |
| 6 | `work_days` | _int4[] | no | '{0,1,2,3,4}'::integer[] |  |
| 7 | `weekly_dow` | integer | no | 1 |  |
| 8 | `monthly_day` | integer | no | 3 |  |
| 9 | `notify_enabled` | boolean | no | true |  |
| 10 | `notify_severities` | _text[] | no | '{critical,high}'::text[] |  |
| 11 | `large_payment_sar` | numeric | no | 50000 |  |
| 12 | `high_overdue_sar` | numeric | no | 50000 |  |
| 13 | `debt_change_sar` | numeric | no | 50000 |  |
| 14 | `dup_payment_min_sar` | numeric | no | 5000 |  |
| 15 | `unapplied_credit_sar` | numeric | no | 5000 |  |
| 16 | `balance_tolerance_sar` | numeric | no | 1 |  |
| 17 | `discount_pct` | numeric | no | 10 |  |
| 18 | `concentration_top1_pct` | numeric | no | 15 |  |
| 19 | `concentration_top5_pct` | numeric | no | 45 |  |
| 20 | `excluded_accounts` | _text[] | no | '{4111000001}'::text[] |  |
| 21 | `ai_enabled` | boolean | no | true |  |
| 22 | `ai_monthly_budget_usd` | numeric | no | 25 |  |
| 23 | `ai_max_calls_per_day` | integer | no | 12 |  |
| 24 | `ai_confirm_above_usd` | numeric | no | 0.15 |  |
| 25 | `updated_by` | uuid | yes |  |  |
| 26 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.frappe_access_log`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | text | no |  |  |
| 4 | `user_id` | uuid | yes |  |  |
| 5 | `token_id` | uuid | yes |  |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `frappe_name` | text | yes |  |  |
| 8 | `action` | text | no |  |  |
| 9 | `result` | text | no | 'allowed'::text |  |

## `private.frappe_customer_map`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (frappe_customer, customer_id)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `frappe_customer` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `method` | text | no |  |  |
| 5 | `status` | text | no |  |  |
| 6 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 7 | `decided_by` | uuid | yes |  |  |
| 8 | `decided_at` | timestamp with time zone | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.frappe_customers`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `name`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `name` | text | no |  |  |
| 2 | `customer_name` | text | yes |  |  |
| 3 | `tax_id` | text | yes |  |  |
| 4 | `account_code` | text | yes |  |  |
| 5 | `disabled` | boolean | no | false |  |
| 6 | `modified` | text | yes |  |  |
| 7 | `synced_at` | timestamp with time zone | no | now() |  |

## `private.frappe_invoices`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `name`
- Used by: 17 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `name` | text | no |  |  |
| 2 | `doctype` | text | no | 'Sales Invoice'::text |  |
| 3 | `customer` | text | no |  |  |
| 4 | `customer_name` | text | yes |  |  |
| 5 | `posting_date` | date | yes |  |  |
| 6 | `due_date` | date | yes |  |  |
| 7 | `grand_total` | numeric | yes |  |  |
| 8 | `rounded_total` | numeric | yes |  |  |
| 9 | `outstanding_amount` | numeric | yes |  |  |
| 10 | `currency` | text | yes |  |  |
| 11 | `status` | text | yes |  |  |
| 12 | `docstatus` | integer | no |  |  |
| 13 | `is_return` | boolean | no | false |  |
| 14 | `return_against` | text | yes |  |  |
| 15 | `amended_from` | text | yes |  |  |
| 16 | `modified` | text | yes |  |  |
| 17 | `techana_key` | text | yes |  |  |
| 18 | `link_method` | text | yes |  |  |
| 19 | `synced_at` | timestamp with time zone | no | now() |  |
| 20 | `net_total` | numeric | yes |  |  |
| 21 | `total_taxes` | numeric | yes |  |  |
| 22 | `posting_time` | text | yes |  |  |
| 23 | `company` | text | yes |  |  |
| 24 | `buyer_tax_id` | text | yes |  |  |
| 25 | `einv` | jsonb | no | '{}'::jsonb |  |
| 26 | `qr_payload` | text | yes |  |  |
| 27 | `qr_sha256` | text | yes |  |  |
| 28 | `qr_source` | text | yes |  |  |
| 29 | `qr_status` | text | no | 'unverified'::text |  |
| 30 | `qr_check` | jsonb | yes |  |  |
| 31 | `qr_checked_at` | timestamp with time zone | yes |  |  |

## `private.frappe_issues`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (kind, ref)
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `ref` | text | no |  |  |
| 4 | `detail` | jsonb | no | '{}'::jsonb |  |
| 5 | `status` | text | no | 'open'::text |  |
| 6 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 7 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 8 | `resolved_by` | uuid | yes |  |  |
| 9 | `resolved_at` | timestamp with time zone | yes |  |  |

## `private.frappe_settings`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 17 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `integration_enabled` | boolean | no | false |  |
| 3 | `internal_viewer` | boolean | no | false |  |
| 4 | `customer_portal` | text | no | 'off'::text |  |
| 5 | `pilot_customer_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 6 | `invoice_doctype` | text | no | 'Sales Invoice'::text |  |
| 7 | `customer_doctype` | text | no | 'Customer'::text |  |
| 8 | `print_format` | text | yes |  |  |
| 9 | `letterhead` | text | yes |  |  |
| 10 | `customer_code_field` | text | yes |  |  |
| 11 | `discovery` | jsonb | yes |  |  |
| 12 | `discovered_at` | timestamp with time zone | yes |  |  |
| 13 | `pdf_test` | jsonb | yes |  |  |
| 14 | `pdf_tested_at` | timestamp with time zone | yes |  |  |
| 15 | `selftest` | jsonb | yes |  |  |
| 16 | `selftest_at` | timestamp with time zone | yes |  |  |
| 17 | `invoice_watermark` | text | yes |  |  |
| 18 | `customer_watermark` | text | yes |  |  |
| 19 | `last_sync` | jsonb | yes |  |  |
| 20 | `last_sync_at` | timestamp with time zone | yes |  |  |
| 21 | `last_sync_ok_at` | timestamp with time zone | yes |  |  |
| 22 | `consecutive_failures` | integer | no | 0 |  |
| 23 | `updated_at` | timestamp with time zone | no | now() |  |
| 24 | `updated_by` | uuid | yes |  |  |
| 25 | `qr_field` | text | yes |  |  |
| 26 | `qr_image_field` | text | yes |  |  |
| 27 | `zatca_status_field` | text | yes |  |  |
| 28 | `uuid_field` | text | yes |  |  |
| 29 | `hash_field` | text | yes |  |  |
| 30 | `xml_field` | text | yes |  |  |
| 31 | `xml_enabled` | boolean | no | false |  |
| 32 | `einvoice_start` | date | yes |  |  |
| 33 | `companies` | jsonb | yes |  |  |

## `private.hfd_jobs`

- Rows ≈ 96 · size 152 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (run_date, item_id, style)
- References: `design_id` → `public.dsn_designs` (on delete n), `item_id` → `public.mkt_items` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `run_date` | date | no |  |  |
| 3 | `item_id` | uuid | no |  |  |
| 4 | `style` | text | no |  |  |
| 5 | `status` | text | no | 'queued'::text |  |
| 6 | `rank` | integer | no | 0 |  |
| 7 | `trigger` | text | no | 'schedule'::text |  |
| 8 | `copy` | jsonb | no | '{}'::jsonb |  |
| 9 | `refs` | jsonb | no | '[]'::jsonb |  |
| 10 | `prompt` | text | yes |  |  |
| 11 | `hf_job_id` | text | yes |  |  |
| 12 | `hf_model` | text | yes |  |  |
| 13 | `scene_url` | text | yes |  |  |
| 14 | `attempts` | integer | no | 0 |  |
| 15 | `kicked_at` | timestamp with time zone | yes |  |  |
| 16 | `design_id` | uuid | yes |  |  |
| 17 | `error` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.hh_claude_rounds`

- Rows ≈ 623 · size 200 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `city_code` → `public.hh_cities` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.hh_claude_rounds_id_seq'::regclass) |  |
| 2 | `city_code` | text | no |  |  |
| 3 | `kind` | text | no | 'fill'::text |  |
| 4 | `ran_at` | timestamp with time zone | no | now() |  |
| 5 | `searches` | integer | no | 0 |  |
| 6 | `found` | integer | no | 0 |  |
| 7 | `added` | integer | no | 0 |  |
| 8 | `note` | text | yes |  |  |

## `private.hh_customer_review`

- Rows ≈ 3505 · size 688 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `lead_id`
- References: `lead_id` → `public.hh_leads` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `lead_id` | uuid | no |  |  |
| 2 | `match` | jsonb | yes |  |  |
| 3 | `checked_at` | timestamp with time zone | no | now() |  |
| 4 | `decision` | text | yes |  |  |
| 5 | `decided_at` | timestamp with time zone | yes |  |  |
| 6 | `decided_by` | text | yes |  |  |

## `private.hh_details_runs`

- Rows ≈ 5 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.hh_details_runs_id_seq'::regclass) |  |
| 2 | `ran_at` | timestamp with time zone | no | now() |  |
| 3 | `leads` | integer | no | 0 |  |
| 4 | `names` | integer | no | 0 |  |
| 5 | `phones` | integer | no | 0 |  |
| 6 | `addresses` | integer | no | 0 |  |
| 7 | `hours` | integer | no | 0 |  |
| 8 | `errors` | jsonb | no | '[]'::jsonb |  |
| 9 | `sample` | text | yes |  |  |

## `private.hh_media_runs`

- Rows ≈ 65 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.hh_media_runs_id_seq'::regclass) |  |
| 2 | `ran_at` | timestamp with time zone | no | now() |  |
| 3 | `leads` | integer | no | 0 |  |
| 4 | `photos` | integer | no | 0 |  |
| 5 | `logos` | integer | no | 0 |  |
| 6 | `websites` | integer | no | 0 |  |
| 7 | `errors` | jsonb | no | '[]'::jsonb |  |
| 8 | `sample` | text | yes |  |  |

## `private.hr_adjustments`

> Bonuses, additions, salary deductions, other deductions and advance repayments per payroll month. Void, never delete.

- Rows ≈ 0 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 8
- Primary key: `id`
- References: `advance_id` → `private.hr_advances` (on delete a), `employee_id` → `private.hr_employees` (on delete a)
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `employee_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `category` | text | no |  |  |
| 5 | `amount` | numeric | no |  |  |
| 6 | `entry_date` | date | no |  |  |
| 7 | `payroll_month` | date | no |  |  |
| 8 | `reason` | text | no |  |  |
| 9 | `notes` | text | yes |  |  |
| 10 | `advance_id` | uuid | yes |  |  |
| 11 | `status` | text | no | 'pending'::text |  |
| 12 | `corrects_id` | uuid | yes |  |  |
| 13 | `created_by` | uuid | yes |  |  |
| 14 | `created_by_name` | text | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_by_name` | text | yes |  |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |
| 18 | `approved_by_name` | text | yes |  |  |
| 19 | `approved_at` | timestamp with time zone | yes |  |  |
| 20 | `void_reason` | text | yes |  |  |
| 21 | `voided_by_name` | text | yes |  |  |
| 22 | `voided_at` | timestamp with time zone | yes |  |  |

## `private.hr_advances`

> Employee advances: original amount kept; the balance is the amount minus non-void repayments (hr_adjustments).

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 5
- Primary key: `id` · Unique: (advance_no)
- References: `employee_id` → `private.hr_employees` (on delete a)
- Referenced by 1 tables: private.hr_adjustments
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `advance_no` | text | no | ('ADV-'::text // lpad((nextval('private.hr_advance_seq'::reg |  |
| 3 | `employee_id` | uuid | no |  |  |
| 4 | `amount` | numeric | no |  |  |
| 5 | `given_on` | date | no |  |  |
| 6 | `repayment_method` | text | no |  |  |
| 7 | `monthly_amount` | numeric | yes |  |  |
| 8 | `start_month` | date | no |  |  |
| 9 | `status` | text | no | 'pending'::text |  |
| 10 | `notes` | text | yes |  |  |
| 11 | `created_by` | uuid | yes |  |  |
| 12 | `created_by_name` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_by_name` | text | yes |  |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |
| 16 | `approved_by_name` | text | yes |  |  |
| 17 | `approved_at` | timestamp with time zone | yes |  |  |
| 18 | `status_reason` | text | yes |  |  |

## `private.hr_employees`

> Payroll employee layer: one row per real person, linked to salespeople / ops_staff. Never deleted (status inactive / terminated keeps history).

- Rows ≈ 18 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 6
- Primary key: `id` · Unique: (ops_staff_id), (salesperson_id)
- References: `ops_staff_id` → `public.ops_staff` (on delete n), `salesperson_id` → `public.salespeople` (on delete n)
- Referenced by 5 tables: private.hr_adjustments, private.hr_advances, private.hr_files, private.hr_leaves, private.hr_payroll
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `ops_staff_id` | uuid | yes |  |  |
| 4 | `name_ar` | text | no |  |  |
| 5 | `name_en` | text | yes |  |  |
| 6 | `department` | text | no | 'other'::text |  |
| 7 | `job_title` | text | yes |  |  |
| 8 | `branch` | text | no | 'riyadh'::text |  |
| 9 | `employment_status` | text | no | 'active'::text |  |
| 10 | `hired_on` | date | yes |  |  |
| 11 | `left_on` | date | yes |  |  |
| 12 | `notes` | text | yes |  |  |
| 13 | `created_by_name` | text | yes |  |  |
| 14 | `created_at` | timestamp with time zone | no | now() |  |
| 15 | `updated_by_name` | text | yes |  |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |
| 17 | `restricted` | boolean | no | false | Seen only by this employee and the company owner (private.hr_owner_exclusions logins); hidden from accountants and other |
| 18 | `self_manage` | boolean | no | false | This employee may record, approve and move the month on their own record (Abdullah 2026-10-22). Default false. |

## `private.hr_files`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (entity_id, path)
- References: `employee_id` → `private.hr_employees` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | no |  |  |
| 4 | `employee_id` | uuid | no |  |  |
| 5 | `path` | text | no |  |  |
| 6 | `name` | text | yes |  |  |
| 7 | `mime` | text | yes |  |  |
| 8 | `size_bytes` | bigint | yes |  |  |
| 9 | `uploaded_by_name` | text | yes |  |  |
| 10 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 11 | `removed_at` | timestamp with time zone | yes |  |  |
| 12 | `removed_by_name` | text | yes |  |  |

## `private.hr_leaves`

> Leave entries: paid / unpaid and whether the salary is reduced (amount entered by accounting). Void, never delete.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 9
- Primary key: `id`
- References: `employee_id` → `private.hr_employees` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `employee_id` | uuid | no |  |  |
| 3 | `leave_type` | text | no |  |  |
| 4 | `start_date` | date | no |  |  |
| 5 | `end_date` | date | no |  |  |
| 6 | `days` | numeric | no |  |  |
| 7 | `paid` | boolean | no |  |  |
| 8 | `salary_effect` | text | no |  |  |
| 9 | `deduction_amount` | numeric | yes |  |  |
| 10 | `payroll_month` | date | no |  |  |
| 11 | `notes` | text | yes |  |  |
| 12 | `status` | text | no | 'pending'::text |  |
| 13 | `corrects_id` | uuid | yes |  |  |
| 14 | `created_by` | uuid | yes |  |  |
| 15 | `created_by_name` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_by_name` | text | yes |  |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |
| 19 | `approved_by_name` | text | yes |  |  |
| 20 | `approved_at` | timestamp with time zone | yes |  |  |
| 21 | `void_reason` | text | yes |  |  |
| 22 | `voided_by_name` | text | yes |  |  |
| 23 | `voided_at` | timestamp with time zone | yes |  |  |

## `private.hr_log`

> Append-only audit of «شؤون الموظفين» with previous and new values.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.hr_log_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | yes |  |  |
| 4 | `employee_id` | uuid | yes |  |  |
| 5 | `month` | date | yes |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `before` | jsonb | yes |  |  |
| 8 | `after` | jsonb | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `actor` | uuid | yes |  |  |
| 11 | `actor_name` | text | yes |  |  |
| 12 | `at` | timestamp with time zone | no | now() |  |

## `private.hr_owner_exclusions`

> People who must never be an employee subject in «شؤون الموظفين» (the company owner). Matched by salesperson / ops_staff id or login, never by name.

- Rows ≈ 1 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (auth_user_id), (ops_staff_id), (salesperson_id)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `ops_staff_id` | uuid | yes |  |  |
| 4 | `auth_user_id` | uuid | yes |  |  |
| 5 | `reason` | text | no |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |

## `private.hr_payroll`

> Per employee and payroll month: draft → review → approved → processed → locked.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `employee_id, month`
- References: `employee_id` → `private.hr_employees` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `employee_id` | uuid | no |  |  |
| 2 | `month` | date | no |  |  |
| 3 | `status` | text | no | 'draft'::text |  |
| 4 | `note` | text | yes |  |  |
| 5 | `updated_by_name` | text | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |
| 7 | `submitted_by_name` | text | yes |  |  |
| 8 | `submitted_at` | timestamp with time zone | yes |  |  |
| 9 | `approved_by_name` | text | yes |  |  |
| 10 | `approved_at` | timestamp with time zone | yes |  |  |
| 11 | `processed_by_name` | text | yes |  |  |
| 12 | `processed_at` | timestamp with time zone | yes |  |  |
| 13 | `locked_by_name` | text | yes |  |  |
| 14 | `locked_at` | timestamp with time zone | yes |  |  |

## `private.hs_new_customers`

- Rows ≈ 8 · size 128 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 4
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `fields` | jsonb | no | '{}'::jsonb |  |
| 4 | `note` | text | yes |  |  |
| 5 | `matches` | jsonb | no | '[]'::jsonb |  |
| 6 | `status` | text | no | 'open'::text |  |
| 7 | `customer_id` | uuid | yes |  |  |
| 8 | `submitted_by` | uuid | yes |  |  |
| 9 | `submitted_by_name` | text | yes |  |  |
| 10 | `submitted_at` | timestamp with time zone | no | now() |  |
| 11 | `resolved_by` | uuid | yes |  |  |
| 12 | `resolved_by_name` | text | yes |  |  |
| 13 | `resolved_at` | timestamp with time zone | yes |  |  |
| 14 | `resolve_note` | text | yes |  |  |
| 15 | `result` | jsonb | yes |  |  |
| 16 | `erp_account` | text | yes |  |  |

## `private.i18n_data`

- Rows ≈ 14759 · size 4472 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `src`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `src` | text | no |  |  |
| 2 | `en` | text | no |  |  |
| 3 | `translated_by` | text | no | 'claude'::text |  |
| 4 | `translated_at` | timestamp with time zone | no | now() |  |

## `private.icr_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `mgmt_discount_pct` | numeric | yes |  |  |
| 3 | `mgmt_below_cost` | boolean | no | true |  |
| 4 | `mgmt_impact_sar` | numeric | yes |  |  |
| 5 | `high_priority_sar` | numeric | yes |  |  |
| 6 | `sla_normal_hours` | integer | no | 48 |  |
| 7 | `sla_high_hours` | integer | no | 24 |  |
| 8 | `updated_by_name` | text | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.inv_backtest`

- Rows ≈ 528 · size 136 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.inv_backtest_id_seq'::regclass) |  |
| 2 | `run_at` | timestamp with time zone | no | now() |  |
| 3 | `phase` | text | no |  |  |
| 4 | `abc` | text | yes |  |  |
| 5 | `xyz` | text | yes |  |  |
| 6 | `method` | text | no |  |  |
| 7 | `n` | integer | yes |  |  |
| 8 | `actual` | numeric | yes |  |  |
| 9 | `wape` | numeric | yes |  |  |
| 10 | `bias` | numeric | yes |  |  |
| 11 | `mae` | numeric | yes |  |  |
| 12 | `chosen` | boolean | no | false |  |

## `private.inv_bt_items`

- Rows ≈ 748 · size 240 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `item_code`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `method` | text | yes |  |  |
| 3 | `origins` | integer | yes |  |  |
| 4 | `actual` | numeric | yes |  |  |
| 5 | `abs_err` | numeric | yes |  |  |
| 6 | `err` | numeric | yes |  |  |
| 7 | `wape` | numeric | yes |  |  |
| 8 | `run_at` | timestamp with time zone | no | now() |  |

## `private.inv_escalations`

- Rows ≈ 2 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `item_code, kind, day`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `day` | date | no |  |  |
| 4 | `sent_at` | timestamp with time zone | no | now() |  |

## `private.inv_inbound`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.inv_inbound_id_seq'::regclass) |  |
| 2 | `item_code` | text | no |  |  |
| 3 | `qty` | numeric | no |  |  |
| 4 | `eta` | date | yes |  |  |
| 5 | `order_date` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 6 | `supplier` | text | yes |  |  |
| 7 | `po_ref` | text | yes |  |  |
| 8 | `status` | text | no | 'ordered'::text |  |
| 9 | `received_at` | date | yes |  |  |
| 10 | `reco_id` | bigint | yes |  |  |
| 11 | `note` | text | yes |  |  |
| 12 | `created_by` | uuid | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_by` | uuid | yes |  |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.inv_items`

- Rows ≈ 8407 · size 26896 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `run_date, item_code`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `run_date` | date | no |  |  |
| 2 | `item_code` | text | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `name` | text | yes |  |  |
| 5 | `brand` | text | yes |  |  |
| 6 | `category` | text | yes |  |  |
| 7 | `supplier` | text | yes |  |  |
| 8 | `ryd` | numeric | no | 0 |  |
| 9 | `jed` | numeric | no | 0 |  |
| 10 | `other_qty` | numeric | no | 0 |  |
| 11 | `reserved` | numeric | no | 0 |  |
| 12 | `avail` | numeric | no | 0 |  |
| 13 | `committed` | numeric | no | 0 |  |
| 14 | `open_customers` | integer | no | 0 |  |
| 15 | `expected_orders` | numeric | no | 0 |  |
| 16 | `inbound_qty` | numeric | no | 0 |  |
| 17 | `inbound_eta` | date | yes |  |  |
| 18 | `inbound_lines` | integer | no | 0 |  |
| 19 | `inbound_overdue` | boolean | no | false |  |
| 20 | `inbound_eta_missing` | boolean | no | false |  |
| 21 | `approved_qty` | numeric | no | 0 |  |
| 22 | `s7` | numeric | yes |  |  |
| 23 | `s14` | numeric | yes |  |  |
| 24 | `s30` | numeric | yes |  |  |
| 25 | `s60` | numeric | yes |  |  |
| 26 | `s90` | numeric | yes |  |  |
| 27 | `s180` | numeric | yes |  |  |
| 28 | `cust90` | integer | yes |  |  |
| 29 | `first_sale` | date | yes |  |  |
| 30 | `last_sale` | date | yes |  |  |
| 31 | `last_receipt` | date | yes |  |  |
| 32 | `age_days` | integer | yes |  |  |
| 33 | `oos_days30` | integer | yes |  |  |
| 34 | `snap_days30` | integer | yes |  |  |
| 35 | `r14` | numeric | yes |  |  |
| 36 | `r_prev` | numeric | yes |  |  |
| 37 | `trend_pct` | numeric | yes |  |  |
| 38 | `daily` | numeric | yes |  |  |
| 39 | `method` | text | yes |  |  |
| 40 | `abc` | text | yes |  |  |
| 41 | `xyz` | text | yes |  |  |
| 42 | `cv` | numeric | yes |  |  |
| 43 | `sd_daily` | numeric | yes |  |  |
| 44 | `lead_days` | integer | yes |  |  |
| 45 | `lead_src` | text | yes |  |  |
| 46 | `lead_sd` | numeric | yes |  |  |
| 47 | `safety` | numeric | yes |  |  |
| 48 | `rop` | numeric | yes |  |  |
| 49 | `position` | numeric | yes |  |  |
| 50 | `cover_days` | numeric | yes |  |  |
| 51 | `position_cover` | numeric | yes |  |  |
| 52 | `stockout_date` | date | yes |  |  |
| 53 | `target_days` | integer | yes |  |  |
| 54 | `order_up_to` | numeric | yes |  |  |
| 55 | `raw_qty` | numeric | yes |  |  |
| 56 | `sug_qty` | numeric | yes |  |  |
| 57 | `qty_low` | numeric | yes |  |  |
| 58 | `qty_high` | numeric | yes |  |  |
| 59 | `moq` | numeric | yes |  |  |
| 60 | `carton` | numeric | yes |  |  |
| 61 | `cover_after_days` | numeric | yes |  |  |
| 62 | `inbound_cover_after` | numeric | yes |  |  |
| 63 | `inbound_gap_days` | numeric | yes |  |  |
| 64 | `inbound_short_qty` | numeric | yes |  |  |
| 65 | `transfer_qty` | numeric | yes |  |  |
| 66 | `priority` | text | no |  |  |
| 67 | `risk` | text | no |  |  |
| 68 | `flags` | _text[] | no | '{}'::text[] |  |
| 69 | `action` | text | yes |  |  |
| 70 | `action_ar` | text | yes |  |  |
| 71 | `root_cause` | text | yes |  |  |
| 72 | `confidence` | text | yes |  |  |
| 73 | `conf_notes` | _text[] | no | '{}'::text[] |  |
| 74 | `score` | numeric | yes |  |  |
| 75 | `score_parts` | jsonb | yes |  |  |
| 76 | `reasons` | jsonb | no | '[]'::jsonb |  |
| 77 | `plan_status` | text | yes |  |  |
| 78 | `strategic` | boolean | no | false |  |
| 79 | `value_at_cost` | numeric | yes |  |  |
| 80 | `alert_state` | text | yes |  |  |
| 81 | `first_flag` | date | yes |  |  |
| 82 | `prev_priority` | text | yes |  |  |
| 83 | `prev_cover` | numeric | yes |  |  |

## `private.inv_mail_log`

- Rows ≈ 6 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.inv_mail_log_id_seq'::regclass) |  |
| 2 | `run_date` | date | no |  |  |
| 3 | `channel` | text | no |  |  |
| 4 | `recipients` | _text[] | yes |  |  |
| 5 | `mail_id` | text | yes |  |  |
| 6 | `mailed_at` | timestamp with time zone | no | now() |  |

## `private.inv_methods`

- Rows ≈ 9 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `abc, xyz`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `abc` | text | no |  |  |
| 2 | `xyz` | text | no |  |  |
| 3 | `method` | text | no |  |  |
| 4 | `sel_wape` | numeric | yes |  |  |
| 5 | `sel_bias` | numeric | yes |  |  |
| 6 | `hold_wape` | numeric | yes |  |  |
| 7 | `hold_bias` | numeric | yes |  |  |
| 8 | `base_wape` | numeric | yes |  |  |
| 9 | `n` | integer | yes |  |  |
| 10 | `chosen_at` | timestamp with time zone | no | now() |  |

## `private.inv_notes`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.inv_notes_id_seq'::regclass) |  |
| 2 | `item_code` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `qty` | numeric | yes |  |  |
| 5 | `uplift_pct` | numeric | yes |  |  |
| 6 | `date_from` | date | yes |  |  |
| 7 | `date_to` | date | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `active` | boolean | no | true |  |
| 10 | `created_by` | uuid | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `private.inv_product_plan`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `item_code`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `lead_days` | integer | yes |  |  |
| 3 | `lead_sd_days` | integer | yes |  |  |
| 4 | `moq` | integer | yes |  |  |
| 5 | `carton_qty` | integer | yes |  |  |
| 6 | `status` | text | no | 'normal'::text |  |
| 7 | `strategic` | boolean | no | false |  |
| 8 | `successor_item` | text | yes |  |  |
| 9 | `launch_daily` | numeric | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `updated_by` | uuid | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.inv_reco`

- Rows ≈ 469 · size 312 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.inv_reco_id_seq'::regclass) |  |
| 2 | `item_code` | text | no |  |  |
| 3 | `status` | text | no | 'new'::text |  |
| 4 | `opened_run` | date | no |  |  |
| 5 | `last_run` | date | no |  |  |
| 6 | `priority` | text | yes |  |  |
| 7 | `sug_qty` | numeric | yes |  |  |
| 8 | `qty_low` | numeric | yes |  |  |
| 9 | `qty_high` | numeric | yes |  |  |
| 10 | `override_qty` | numeric | yes |  |  |
| 11 | `reason_kind` | text | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `decided_by` | uuid | yes |  |  |
| 14 | `decided_at` | timestamp with time zone | yes |  |  |
| 15 | `history` | jsonb | no | '[]'::jsonb |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |

## `private.inv_runs`

- Rows ≈ 9 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.inv_runs_id_seq'::regclass) |  |
| 2 | `run_date` | date | no |  |  |
| 3 | `kind` | text | no | 'nightly'::text |  |
| 4 | `status` | text | no | 'running'::text |  |
| 5 | `started_at` | timestamp with time zone | no | now() |  |
| 6 | `finished_at` | timestamp with time zone | yes |  |  |
| 7 | `items` | integer | yes |  |  |
| 8 | `counts` | jsonb | yes |  |  |
| 9 | `freshness` | jsonb | yes |  |  |
| 10 | `error` | text | yes |  |  |

## `private.inv_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 9
- Primary key: `id`
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `policy` | text | no | 'balanced'::text |  |
| 4 | `default_lead_days` | integer | no | 45 |  |
| 5 | `receiving_days` | integer | no | 3 |  |
| 6 | `review_days` | integer | no | 14 |  |
| 7 | `excess_days` | integer | no | 180 |  |
| 8 | `surge_ratio` | numeric | no | 1.6 |  |
| 9 | `drop_ratio` | numeric | no | 0.5 |  |
| 10 | `min_signal_units` | integer | no | 10 |  |
| 11 | `cc` | _text[] | no | '{}'::text[] |  |
| 12 | `dashboard_url` | text | no | 'https://techana.io/inventory-intel'::text |  |
| 13 | `escalate` | boolean | no | true |  |
| 14 | `updated_by` | uuid | yes |  |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.inv_supplier_plan`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `supplier`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `supplier` | text | no |  |  |
| 2 | `lead_days` | integer | yes |  |  |
| 3 | `lead_sd_days` | integer | yes |  |  |
| 4 | `moq_units` | integer | yes |  |  |
| 5 | `blocked` | boolean | no | false |  |
| 6 | `note` | text | yes |  |  |
| 7 | `updated_by` | uuid | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.invoice_access_log`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 10 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `user_id` | uuid | no |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `doc_key` | text | no |  |  |
| 6 | `action` | text | no |  |  |

## `private.invoice_numbers`

> Brains document number (SA/RI...) -> invoice number shown to users (AC...). Loaded from Brains exports only; never generated.

- Rows ≈ 23 · size 968 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 2
- Primary key: `source_no` · Unique: (display_no)
- Used by: 16 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `source_no` | text | no |  |  |
| 2 | `display_no` | text | no |  |  |
| 3 | `doc_type` | text | yes |  |  |
| 4 | `doc_date` | date | yes |  |  |
| 5 | `customer_code` | text | yes |  |  |
| 6 | `amount` | numeric | yes |  |  |
| 7 | `source` | text | no |  |  |
| 8 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.launch_campaigns`

- Rows ≈ 1 · size 104 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Referenced by 1 tables: private.launch_recipients
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `title` | text | no |  |  |
| 4 | `status` | text | no | 'draft'::text |  |
| 5 | `launch_date` | date | yes |  |  |
| 6 | `gift_line` | text | no |  |  |
| 7 | `gift_options` | jsonb | no | '[]'::jsonb |  |
| 8 | `message_ar` | text | yes |  |  |
| 9 | `scripts` | jsonb | no | '[]'::jsonb |  |
| 10 | `packaging` | jsonb | no | '[]'::jsonb |  |
| 11 | `tips` | jsonb | no | '[]'::jsonb |  |
| 12 | `ai_status` | text | no | 'none'::text |  |
| 13 | `ai_at` | timestamp with time zone | yes |  |  |
| 14 | `notes` | text | yes |  |  |
| 15 | `created_by` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.launch_recipients`

- Rows ≈ 12 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (campaign_id, customer_id)
- References: `campaign_id` → `private.launch_campaigns` (on delete c), `customer_id` → `public.customers` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `campaign_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `reason` | text | yes |  |  |
| 5 | `status` | text | no | 'planned'::text |  |
| 6 | `qty` | integer | no | 1 |  |
| 7 | `feedback` | text | yes |  |  |
| 8 | `sent_at` | timestamp with time zone | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.ma_pack_codes`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code_key`
- References: `product_id` → `public.products` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code_key` | text | no |  |  |
| 2 | `code` | text | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `pack_qty` | integer | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `verified_by` | uuid | yes | auth.uid() |  |
| 7 | `verified_label` | text | yes |  |  |
| 8 | `verified_at` | timestamp with time zone | no | now() |  |

## `private.ma_rules`

- Rows ≈ 2 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 5
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ma_rules_id_seq'::regclass) |  |
| 2 | `warehouse` | text | yes |  |  |
| 3 | `rule` | text | no |  |  |
| 4 | `mode` | text | no |  |  |
| 5 | `value` | text | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `created_label` | text | yes |  |  |

## `private.ma_scans`

- Rows ≈ 0 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (run_id, idem)
- References: `check_id` → `public.wh_checks` (on delete c), `location_id` → `private.wl_locations` (on delete a), `product_id` → `public.products` (on delete a), `run_id` → `private.cc_runs` (on delete c)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.ma_scans_id_seq'::regclass) |  |
| 2 | `run_id` | uuid | no |  |  |
| 3 | `check_id` | uuid | yes |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `code` | text | yes |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `qty` | integer | no | 0 |  |
| 8 | `serial_key` | text | yes |  |  |
| 9 | `location_id` | uuid | yes |  |  |
| 10 | `loc_key` | text | no | '-'::text |  |
| 11 | `unexpected` | boolean | no | false |  |
| 12 | `idem` | text | no |  |  |
| 13 | `by_uid` | uuid | yes | auth.uid() |  |
| 14 | `by_label` | text | yes |  |  |
| 15 | `at` | timestamp with time zone | no | now() |  |
| 16 | `voided_at` | timestamp with time zone | yes |  |  |
| 17 | `voided_label` | text | yes |  |  |
| 18 | `void_reason` | text | yes |  |  |

## `private.ma_settings`

- Rows ≈ 2 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `warehouse`
- References: `responsible` → `public.ops_staff` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `warehouse` | text | no |  |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `responsible` | uuid | yes |  |  |
| 4 | `blind` | boolean | no | true |  |
| 5 | `audit_day` | integer | no | 25 |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |
| 7 | `updated_label` | text | yes |  |  |

## `private.mgmt_brief_decisions`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `brief_id, idea_n, salesperson_id`
- References: `brief_id` → `private.mgmt_briefs` (on delete c), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brief_id` | bigint | no |  |  |
| 2 | `idea_n` | integer | no |  |  |
| 3 | `salesperson_id` | uuid | no |  |  |
| 4 | `decision` | text | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `decided_at` | timestamp with time zone | no | now() |  |

## `private.mgmt_briefs`

- Rows ≈ 18 · size 240 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (brief_date, kind)
- Referenced by 1 tables: private.mgmt_brief_decisions
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.mgmt_briefs_id_seq'::regclass) |  |
| 2 | `brief_date` | date | no |  |  |
| 3 | `kind` | text | no | 'daily'::text |  |
| 4 | `title_ar` | text | no |  |  |
| 5 | `title_en` | text | yes |  |  |
| 6 | `body_ar` | text | no |  |  |
| 7 | `body_en` | text | yes |  |  |
| 8 | `ideas` | jsonb | no | '[]'::jsonb |  |
| 9 | `data_as_of` | jsonb | no | '{}'::jsonb |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.mi_files`

> Files of a marketing entry (bucket mkt-invoices): invoice, payment proof, return proof. Removed = hidden, never deleted.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (invoice_id, path)
- References: `invoice_id` → `private.mi_invoices` (on delete a), `return_id` → `private.mi_returns` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `invoice_id` | uuid | no |  |  |
| 3 | `kind` | text | no | 'invoice'::text |  |
| 4 | `return_id` | uuid | yes |  |  |
| 5 | `path` | text | no |  |  |
| 6 | `name` | text | yes |  |  |
| 7 | `mime` | text | yes |  |  |
| 8 | `size_bytes` | bigint | yes |  |  |
| 9 | `uploaded_by_name` | text | yes |  |  |
| 10 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 11 | `removed_at` | timestamp with time zone | yes |  |  |
| 12 | `removed_by_name` | text | yes |  |  |

## `private.mi_invoices`

> Marketing invoices / sample entries charged to Techana or to a brand (claim status). Only through public.mi_* functions (private.rpl_can gate).

- Rows ≈ 0 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 5 · triggers 0 · check constraints 15
- Primary key: `id` · Unique: (invoice_no)
- References: `agency_order_id` → `public.hs_agency_orders` (on delete n), `customer_id` → `public.customers` (on delete n)
- Referenced by 3 tables: private.mi_files, private.mi_returns, private.mi_units
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `invoice_no` | text | no | ('MI-'::text // lpad((nextval('private.mi_invoice_seq'::regc |  |
| 3 | `entry_type` | text | no | 'invoice'::text |  |
| 4 | `invoice_date` | date | no |  |  |
| 5 | `vendor` | text | no |  |  |
| 6 | `vendor_invoice_no` | text | yes |  |  |
| 7 | `description` | text | no |  |  |
| 8 | `category` | text | no |  |  |
| 9 | `amount_net` | numeric | no | 0 |  |
| 10 | `vat_amount` | numeric | no | 0 |  |
| 11 | `total` | numeric | yes |  |  |
| 12 | `charge_to` | text | no |  |  |
| 13 | `brand` | text | yes |  |  |
| 14 | `brand_key` | text | yes |  |  |
| 15 | `charge_pct` | numeric | no | 100 |  |
| 16 | `claim_amount` | numeric | yes |  |  |
| 17 | `claim_status` | text | yes |  |  |
| 18 | `claimed_on` | date | yes |  |  |
| 19 | `claim_ref` | text | yes |  |  |
| 20 | `paid_on` | date | yes |  |  |
| 21 | `paid_amount` | numeric | yes |  |  |
| 22 | `paid_method` | text | yes |  |  |
| 23 | `paid_ref` | text | yes |  |  |
| 24 | `customer_id` | uuid | yes |  |  |
| 25 | `agency_order_id` | uuid | yes |  |  |
| 26 | `campaign` | text | yes |  |  |
| 27 | `notes` | text | yes |  |  |
| 28 | `status` | text | no | 'active'::text |  |
| 29 | `void_reason` | text | yes |  |  |
| 30 | `voided_by_name` | text | yes |  |  |
| 31 | `voided_at` | timestamp with time zone | yes |  |  |
| 32 | `created_by` | uuid | yes |  |  |
| 33 | `created_by_name` | text | yes |  |  |
| 34 | `created_at` | timestamp with time zone | no | now() |  |
| 35 | `updated_by_name` | text | yes |  |  |
| 36 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.mi_log`

> Who did what on a marketing entry.

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.mi_log_id_seq'::regclass) |  |
| 2 | `invoice_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `detail` | jsonb | yes |  |  |
| 5 | `actor` | uuid | yes |  |  |
| 6 | `actor_name` | text | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `private.mi_return_lines`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `return_id, unit_id`
- References: `return_id` → `private.mi_returns` (on delete a), `unit_id` → `private.mi_units` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `return_id` | uuid | no |  |  |
| 2 | `unit_id` | uuid | no |  |  |
| 3 | `qty` | integer | no |  |  |

## `private.mi_returns`

> One arrival of returned units with the warehouse photo as proof. Void, never delete.

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `invoice_id` → `private.mi_invoices` (on delete a)
- Referenced by 2 tables: private.mi_files, private.mi_return_lines
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `invoice_id` | uuid | no |  |  |
| 3 | `received_on` | date | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `recorded_by` | uuid | yes |  |  |
| 6 | `recorded_by_name` | text | yes |  |  |
| 7 | `recorded_at` | timestamp with time zone | no | now() |  |
| 8 | `voided_at` | timestamp with time zone | yes |  |  |
| 9 | `voided_by_name` | text | yes |  |  |
| 10 | `void_reason` | text | yes |  |  |

## `private.mi_units`

> Units taken from our stock for marketing that the brand must give back (model + qty).

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (invoice_id, line_no)
- References: `invoice_id` → `private.mi_invoices` (on delete a), `product_id` → `public.products` (on delete n)
- Referenced by 1 tables: private.mi_return_lines
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `invoice_id` | uuid | no |  |  |
| 3 | `line_no` | integer | no |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `model` | text | no |  |  |
| 6 | `qty` | integer | no |  |  |
| 7 | `note` | text | yes |  |  |

## `private.mis_settings`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `mode` | text | no | 'pilot'::text |  |
| 3 | `pilot` | _uuid[] | no | '{}'::uuid[] |  |
| 4 | `updated_by` | uuid | yes |  |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.mkt_publishers`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `staff_id`
- References: `staff_id` → `public.ops_staff` (on delete c)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `staff_id` | uuid | no |  |  |
| 2 | `granted_by` | text | no |  |  |
| 3 | `granted_at` | timestamp with time zone | no | now() |  |
| 4 | `note` | text | yes |  |  |

## `private.mkt_worklist`

- Rows ≈ 0 · size 352 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `brand_key` | text | yes |  |  |
| 3 | `mode` | text | no |  |  |
| 4 | `lot` | text | yes |  |  |
| 5 | `state` | text | no | 'todo'::text |  |
| 6 | `note` | text | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.mnt_credit_batches`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (batch_no)
- References: `customer_id` → `public.customers` (on delete a)
- Referenced by 1 tables: private.mnt_credit_items
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `batch_no` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `period_month` | date | yes |  |  |
| 5 | `status` | text | no | 'draft'::text |  |
| 6 | `credit_note_no` | text | yes |  |  |
| 7 | `credit_note_date` | date | yes |  |  |
| 8 | `amount` | numeric | yes |  |  |
| 9 | `notes` | text | yes |  |  |
| 10 | `created_by` | uuid | yes |  |  |
| 11 | `created_by_name` | text | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `issued_by` | uuid | yes |  |  |
| 14 | `issued_by_name` | text | yes |  |  |
| 15 | `issued_at` | timestamp with time zone | yes |  |  |
| 16 | `settled_by` | uuid | yes |  |  |
| 17 | `settled_by_name` | text | yes |  |  |
| 18 | `settled_at` | timestamp with time zone | yes |  |  |
| 19 | `settled_on` | date | yes |  |  |
| 20 | `cancelled_by` | uuid | yes |  |  |
| 21 | `cancelled_by_name` | text | yes |  |  |
| 22 | `cancelled_at` | timestamp with time zone | yes |  |  |
| 23 | `cancel_reason` | text | yes |  |  |

## `private.mnt_credit_items`

- Rows ≈ 123 · size 128 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 7
- Primary key: `id`
- References: `batch_id` → `private.mnt_credit_batches` (on delete a), `case_id` → `public.mnt_cases` (on delete a), `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 18 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `case_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `qty` | integer | no | 1 |  |
| 6 | `status` | text | no | 'eligible'::text |  |
| 7 | `batch_id` | uuid | yes |  |  |
| 8 | `unit_amount` | numeric | yes |  |  |
| 9 | `amount` | numeric | yes |  |  |
| 10 | `replaced_on` | date | no |  |  |
| 11 | `branch` | text | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `confirmed_by` | uuid | yes |  |  |
| 14 | `confirmed_by_name` | text | yes |  |  |
| 15 | `confirmed_at` | timestamp with time zone | no | now() |  |
| 16 | `reversed_by` | uuid | yes |  |  |
| 17 | `reversed_by_name` | text | yes |  |  |
| 18 | `reversed_at` | timestamp with time zone | yes |  |  |
| 19 | `reverse_reason` | text | yes |  |  |
| 20 | `kind` | text | no | 'self_replacement'::text |  |
| 21 | `reason` | text | yes |  |  |
| 22 | `ref_unit_price` | numeric | yes |  |  |
| 23 | `ref_source` | text | yes |  |  |
| 24 | `ref_doc` | text | yes |  |  |
| 25 | `ref_date` | date | yes |  |  |
| 26 | `stock_at_decision` | numeric | yes |  |  |

## `private.mnt_credit_log`

- Rows ≈ 124 · size 120 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.mnt_credit_log_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `actor_name` | text | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `batch_id` | uuid | yes |  |  |
| 8 | `item_id` | uuid | yes |  |  |
| 9 | `case_id` | uuid | yes |  |  |
| 10 | `detail` | jsonb | yes |  |  |

## `private.mnt_customer_aliases`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 2136 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 2
- Primary key: `alias_key`
- References: `customer_id` → `public.customers` (on delete a), `proposed_customer_id` → `public.customers` (on delete a)
- Used by: 14 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `alias_key` | text | no |  |  |
| 2 | `sample` | text | no |  |  |
| 3 | `group_label` | text | yes |  |  |
| 4 | `match_class` | text | yes |  |  |
| 5 | `decision` | text | no | 'pending'::text |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `proposed_customer_id` | uuid | yes |  |  |
| 8 | `candidates` | jsonb | no | '[]'::jsonb |  |
| 9 | `reason` | text | yes |  |  |
| 10 | `decided_by` | uuid | yes |  |  |
| 11 | `decided_by_name` | text | yes |  |  |
| 12 | `decided_at` | timestamp with time zone | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |
| 14 | `end_customer_of` | text | yes |  |  |

## `private.mnt_import_batches`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (file_sha256)
- Referenced by 1 tables: private.mnt_import_rows
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `file_name` | text | no |  |  |
| 3 | `file_sha256` | text | no |  |  |
| 4 | `source_kind` | text | no | 'returns_workbook'::text |  |
| 5 | `sheets` | jsonb | no | '[]'::jsonb |  |
| 6 | `status` | text | no | 'uploaded'::text |  |
| 7 | `stats` | jsonb | no | '{}'::jsonb |  |
| 8 | `uploaded_by` | uuid | yes |  |  |
| 9 | `uploaded_by_name` | text | yes |  |  |
| 10 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 11 | `analyzed_at` | timestamp with time zone | yes |  |  |
| 12 | `imported_by` | uuid | yes |  |  |
| 13 | `imported_by_name` | text | yes |  |  |
| 14 | `imported_at` | timestamp with time zone | yes |  |  |
| 15 | `rolled_back_by_name` | text | yes |  |  |
| 16 | `rolled_back_at` | timestamp with time zone | yes |  |  |
| 17 | `notes` | text | yes |  |  |

## `private.mnt_import_rows`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 6728 KB · RLS on · policies none (deny-by-default) · indexes 5 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (batch_id, sheet, row_no)
- References: `batch_id` → `private.mnt_import_batches` (on delete c)
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `batch_id` | uuid | no |  |  |
| 3 | `sheet` | text | no |  |  |
| 4 | `row_no` | integer | no |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `raw` | jsonb | no | '{}'::jsonb |  |
| 7 | `norm` | jsonb | no | '{}'::jsonb |  |
| 8 | `issues` | _text[] | no | '{}'::text[] |  |
| 9 | `alias_key` | text | yes |  |  |
| 10 | `product_id` | uuid | yes |  |  |
| 11 | `product_how` | text | yes |  |  |
| 12 | `status` | text | no | 'staged'::text |  |
| 13 | `case_id` | uuid | yes |  |  |
| 14 | `decided_by_name` | text | yes |  |  |
| 15 | `decided_at` | timestamp with time zone | yes |  |  |
| 16 | `note` | text | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |

## `private.mnt_open_unlisted`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `case_id` | uuid | no |  |  |
| 3 | `unit_id` | uuid | no |  |  |
| 4 | `replacement_id` | uuid | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `serial` | text | yes |  |  |
| 7 | `condition` | text | yes |  |  |
| 8 | `issued_by` | uuid | yes |  |  |
| 9 | `issued_by_name` | text | yes |  |  |
| 10 | `issued_at` | timestamp with time zone | no | now() |  |
| 11 | `reconciled_at` | timestamp with time zone | yes |  |  |
| 12 | `reconciled_note` | text | yes |  |  |

## `private.mnt_product_aliases`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `brand_key, model_key`
- References: `product_id` → `public.products` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `model_key` | text | no |  |  |
| 3 | `sample` | text | no |  |  |
| 4 | `decision` | text | no | 'pending'::text |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `candidates` | jsonb | no | '[]'::jsonb |  |
| 7 | `decided_by_name` | text | yes |  |  |
| 8 | `decided_at` | timestamp with time zone | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.mnt_report_access`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `ops_staff_id` → `public.ops_staff` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `ops_staff_id` | uuid | yes |  |  |
| 4 | `can_export` | boolean | no | false |  |
| 5 | `note` | text | yes |  |  |
| 6 | `granted_by` | uuid | yes |  |  |
| 7 | `granted_by_name` | text | yes |  |  |
| 8 | `granted_at` | timestamp with time zone | no | now() |  |
| 9 | `revoked_by` | uuid | yes |  |  |
| 10 | `revoked_at` | timestamp with time zone | yes |  |  |

## `private.mnt_report_exports`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `user_id` | uuid | yes |  |  |
| 3 | `user_name` | text | yes |  |  |
| 4 | `filters` | jsonb | no | '{}'::jsonb |  |
| 5 | `row_count` | integer | no |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `private.mnt_settlement_methods`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `method` | text | no |  |  |
| 3 | `note` | text | yes |  |  |
| 4 | `set_by` | uuid | yes |  |  |
| 5 | `set_by_name` | text | yes |  |  |
| 6 | `set_at` | timestamp with time zone | no | now() |  |

## `private.mwi_candidates`

- Rows ≈ 422 · size 592 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 9
- Primary key: `id` · Unique: (customer_id, url_key)
- References: `customer_id` → `private.mwi_customers` (on delete a)
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `url` | text | no |  |  |
| 4 | `url_key` | text | no |  |  |
| 5 | `page_url` | text | yes |  |  |
| 6 | `source` | text | no |  |  |
| 7 | `label` | text | yes |  |  |
| 8 | `svg` | text | yes |  |  |
| 9 | `state` | text | no | 'new'::text |  |
| 10 | `reason` | text | yes |  |  |
| 11 | `storage_path` | text | yes |  |  |
| 12 | `mime` | text | yes |  |  |
| 13 | `width` | integer | yes |  |  |
| 14 | `height` | integer | yes |  |  |
| 15 | `bytes` | integer | yes |  |  |
| 16 | `sha256` | text | yes |  |  |
| 17 | `ai` | jsonb | yes |  |  |
| 18 | `ai_state` | text | no | 'pending'::text |  |
| 19 | `confidence` | numeric | yes |  |  |
| 20 | `level` | text | yes |  |  |
| 21 | `flags` | _text[] | no | '{}'::text[] |  |
| 22 | `created_at` | timestamp with time zone | no | now() |  |

## `private.mwi_customers`

- Rows ≈ 573 · size 672 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 6
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a), `identity_id` → `public.mis_identities` (on delete a), `logo_id` → `public.partner_logos` (on delete a)
- Referenced by 1 tables: private.mwi_candidates
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `stage` | text | no | 'queued'::text |  |
| 3 | `rank` | integer | no | 100000 |  |
| 4 | `active` | boolean | no | true |  |
| 5 | `priority` | integer | no | 50 |  |
| 6 | `attempts` | integer | no | 0 |  |
| 7 | `lease_until` | timestamp with time zone | yes |  |  |
| 8 | `next_due` | timestamp with time zone | no | now() |  |
| 9 | `hints` | jsonb | no | '{}'::jsonb |  |
| 10 | `hints_by` | uuid | yes |  |  |
| 11 | `hints_at` | timestamp with time zone | yes |  |  |
| 12 | `profile` | jsonb | no | '{}'::jsonb |  |
| 13 | `confidence` | numeric | yes |  |  |
| 14 | `level` | text | yes |  |  |
| 15 | `missing` | _text[] | no | '{}'::text[] |  |
| 16 | `best_candidate` | bigint | yes |  |  |
| 17 | `approved_candidate` | bigint | yes |  |  |
| 18 | `approved_sha` | text | yes |  |  |
| 19 | `newer_found` | boolean | no | false |  |
| 20 | `reviewed_by` | uuid | yes |  |  |
| 21 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 22 | `review_note` | text | yes |  |  |
| 23 | `identity_id` | uuid | yes |  |  |
| 24 | `logo_id` | bigint | yes |  |  |
| 25 | `last_error` | text | yes |  |  |
| 26 | `researched_at` | timestamp with time zone | yes |  |  |
| 27 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.mwi_log`

- Rows ≈ 20 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `by_user` | uuid | yes |  |  |
| 5 | `candidate_id` | bigint | yes |  |  |
| 6 | `detail` | jsonb | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `private.mwi_owner_queue`

- Rows ≈ 19 · size 5392 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `original` | bytea | no |  |  |
| 3 | `original_mime` | text | no |  |  |
| 4 | `prepared` | bytea | no |  |  |
| 5 | `identity` | jsonb | no | '{}'::jsonb |  |
| 6 | `approved_by` | uuid | no |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `state` | text | no | 'pending'::text |  |
| 9 | `attempts` | integer | no | 0 |  |
| 10 | `lease_until` | timestamp with time zone | yes |  |  |
| 11 | `result` | text | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `done_at` | timestamp with time zone | yes |  |  |

## `private.mwi_runs`

- Rows ≈ 3865 · size 1760 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `stage` | text | no |  |  |
| 4 | `ok` | boolean | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `usage` | jsonb | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `private.mwi_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `paused` | boolean | no | false |  |
| 3 | `daily_research` | integer | no | 300 |  |
| 4 | `parallel` | integer | no | 5 |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |
| 6 | `provider_wait_until` | timestamp with time zone | yes |  |  |
| 7 | `provider_error` | text | yes |  |  |

## `private.na_announced`

- Rows ≈ 87 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `product_id, arrived_on`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `arrived_on` | date | no |  |  |
| 3 | `announced_at` | timestamp with time zone | no | now() |  |
| 4 | `source` | text | no | 'push'::text |  |

## `private.nc_categories_bak_20261031`

- Rows ≈ 0 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | yes |  |  |
| 2 | `department` | text | yes |  |  |
| 3 | `digest_group` | text | yes |  |  |
| 4 | `name_ar` | text | yes |  |  |
| 5 | `description_ar` | text | yes |  |  |
| 6 | `audience` | _text[] | yes |  |  |
| 7 | `kind` | text | yes |  |  |
| 8 | `status` | text | yes |  |  |
| 9 | `data_ready` | boolean | yes |  |  |
| 10 | `data_note` | text | yes |  |  |
| 11 | `times` | _time[] | yes |  |  |
| 12 | `days` | _int4[] | yes |  |  |
| 13 | `every_minutes` | integer | yes |  |  |
| 14 | `window_start` | time without time zone | yes |  |  |
| 15 | `window_end` | time without time zone | yes |  |  |
| 16 | `reminder_hours` | integer | yes |  |  |
| 17 | `escalate_hours` | integer | yes |  |  |
| 18 | `escalate_to` | _text[] | yes |  |  |
| 19 | `priority` | text | yes |  |  |
| 20 | `channels` | _text[] | yes |  |  |
| 21 | `quiet_exempt` | boolean | yes |  |  |
| 22 | `user_can_mute` | boolean | yes |  |  |
| 23 | `thresholds` | jsonb | yes |  |  |
| 24 | `title_tpl` | text | yes |  |  |
| 25 | `line_tpl` | text | yes |  |  |
| 26 | `push_tpl` | text | yes |  |  |
| 27 | `url_tpl` | text | yes |  |  |
| 28 | `vars_help` | jsonb | yes |  |  |
| 29 | `replaces` | text | yes |  |  |
| 30 | `sort` | integer | yes |  |  |
| 31 | `verified_at` | timestamp with time zone | yes |  |  |
| 32 | `verified_label` | text | yes |  |  |
| 33 | `updated_at` | timestamp with time zone | yes |  |  |
| 34 | `updated_label` | text | yes |  |  |

## `private.nc_departments_bak_20261031`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | yes |  |  |
| 2 | `name_ar` | text | yes |  |  |
| 3 | `enabled` | boolean | yes |  |  |
| 4 | `not_before` | time without time zone | yes |  |  |
| 5 | `sort` | integer | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | yes |  |  |
| 7 | `updated_label` | text | yes |  |  |

## `private.new_arrivals_settings`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `notify_sales` | boolean | no | false |  |
| 3 | `min_items` | integer | no | 3 |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |
| 5 | `active_from` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 6 | `min_arrival_qty` | integer | no | 100 |  |

## `private.of_money`

- Rows ≈ 200 · size 72 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `item_id`
- References: `item_id` → `public.of_items` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_id` | uuid | no |  |  |
| 2 | `cost` | numeric | yes |  |  |
| 3 | `cost_source` | text | yes |  |  |
| 4 | `cost_reliable` | boolean | no | false |  |
| 5 | `floor_price_vat` | numeric | yes |  |  |
| 6 | `set_label` | text | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.of_settings`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 14
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `max_items` | integer | no | 40 |  |
| 3 | `min_stock` | numeric | no | 3 |  |
| 4 | `dead_idle_days` | integer | no | 90 |  |
| 5 | `slow_cover_days` | integer | no | 180 |  |
| 6 | `over_cover_days` | integer | no | 120 |  |
| 7 | `new_arrival_days` | integer | no | 60 |  |
| 8 | `disc_dead_pct` | numeric | no | 25 |  |
| 9 | `disc_slow_pct` | numeric | no | 15 |  |
| 10 | `disc_over_pct` | numeric | no | 10 |  |
| 11 | `floor_dead_pct` | numeric | no | 5 |  |
| 12 | `floor_slow_pct` | numeric | no | 8 |  |
| 13 | `floor_over_pct` | numeric | no | 12 |  |
| 14 | `min_discount_pct` | numeric | no | 3 |  |
| 15 | `offer_days` | integer | no | 14 |  |
| 16 | `updated_by` | text | yes |  |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.offsite_backup_alerts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 8 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `level`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `level` | integer | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `usage_bytes` | bigint | yes |  |  |

## `private.offsite_backups`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 21 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 2 · check constraints 1
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.offsite_backups_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `status` | text | no |  |  |
| 4 | `size_bytes` | bigint | yes |  |  |
| 5 | `object_key` | text | yes |  |  |
| 6 | `run_id` | text | yes |  |  |
| 7 | `restored_counts` | jsonb | yes |  |  |
| 8 | `stored_bytes` | bigint | yes |  |  |

## `private.oi_alias_history`

- Rows ≈ 9 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.oi_alias_history_id_seq'::regclass) |  |
| 2 | `alias_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `detail` | jsonb | yes |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `private.oi_aliases`

- Rows ≈ 9 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 5
- Primary key: `id` · Unique: (alias_norm, product_id)
- References: `product_id` → `public.products` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `alias_text` | text | no |  |  |
| 4 | `alias_norm` | text | no |  |  |
| 5 | `lang` | text | yes |  |  |
| 6 | `source` | text | no | 'correction'::text |  |
| 7 | `status` | text | no | 'pending'::text |  |
| 8 | `suggestions` | integer | no | 1 |  |
| 9 | `suggested_by` | uuid | yes |  |  |
| 10 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 11 | `decided_by` | uuid | yes |  |  |
| 12 | `decided_at` | timestamp with time zone | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.oi_events`

- Rows ≈ 30 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.oi_events_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `source` | text | yes |  |  |
| 6 | `mode` | text | yes |  |  |
| 7 | `payload` | jsonb | no | '{}'::jsonb |  |

## `private.oi_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `mode` | text | no | 'on'::text |  |
| 3 | `updated_by` | uuid | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.opp_quality_history`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 3 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `label`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `label` | text | no |  |  |
| 2 | `as_of` | date | no |  |  |
| 3 | `metrics` | jsonb | no |  |  |
| 4 | `at` | timestamp with time zone | no | now() |  |

## `private.opp_suppression_log`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 3433 · size 776 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `day, salesperson_id, type, reason`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `salesperson_id` | uuid | no |  |  |
| 3 | `type` | text | no |  |  |
| 4 | `reason` | text | no |  |  |
| 5 | `n` | integer | no | 0 |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `private.opp_type_stats`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 14 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `type`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `type` | text | no |  |  |
| 2 | `surfaced` | integer | no | 0 |  |
| 3 | `converted` | integer | no | 0 |  |
| 4 | `rate` | numeric | yes |  |  |
| 5 | `learned_rate` | numeric | yes |  |  |
| 6 | `score` | integer | yes |  |  |
| 7 | `computed_at` | timestamp with time zone | no | now() |  |

## `private.opp_wa_backup`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `name`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `name` | text | no |  |  |
| 2 | `def` | text | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |

## `private.opp_wa_events`

- Rows ≈ 6 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.opp_wa_events_id_seq'::regclass) |  |
| 2 | `pack_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes | auth.uid() |  |
| 5 | `event` | text | no |  |  |
| 6 | `detail` | jsonb | no | '{}'::jsonb |  |

## `private.ops_alerts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Written by the failure-alert triggers and the ops-watch job (release 20261031121500).

- Rows ≈ 47 · size 88 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `cause` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `body` | text | no |  |  |
| 6 | `sent_to` | _uuid[] | no | '{}'::uuid[] |  |
| 7 | `sent_at` | timestamp with time zone | no | now() |  |
| 8 | `cleared_at` | timestamp with time zone | yes |  |  |

## `private.order_alerts_sent`

- Rows ≈ 5 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `order_id`
- References: `order_id` → `public.orders` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `order_id` | uuid | no |  |  |
| 2 | `sent_at` | timestamp with time zone | no | now() |  |
| 3 | `recipients` | integer | no | 0 |  |

## `private.order_flow`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `changed_by` → `public.salespeople` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `mode` | text | no | 'accountant_excel'::text |  |
| 3 | `changed_by` | uuid | yes |  |  |
| 4 | `changed_by_name` | text | yes |  |  |
| 5 | `changed_at` | timestamp with time zone | yes |  |  |

## `private.order_flow_log`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.order_flow_log_id_seq'::regclass) |  |
| 2 | `mode` | text | no |  |  |
| 3 | `prev_mode` | text | yes |  |  |
| 4 | `by_sp` | uuid | yes |  |  |
| 5 | `by_name` | text | yes |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `private.order_handoffs`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `order_id`
- References: `order_id` → `public.orders` (on delete c), `sent_by` → `public.salespeople` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `order_id` | uuid | no |  |  |
| 2 | `sent_at` | timestamp with time zone | yes |  |  |
| 3 | `sent_by` | uuid | yes |  |  |
| 4 | `sent_by_name` | text | yes |  |  |
| 5 | `times_sent` | integer | no | 0 |  |
| 6 | `undone_at` | timestamp with time zone | yes |  |  |
| 7 | `undone_by_name` | text | yes |  |  |

## `private.order_item_allocations`

- Rows ≈ 1 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `order_item_id` | uuid | no |  |  |
| 3 | `order_id` | uuid | yes |  |  |
| 4 | `requested_product_id` | uuid | yes |  |  |
| 5 | `product_id` | uuid | no |  |  |
| 6 | `source_product_id` | uuid | yes |  |  |
| 7 | `code` | text | yes |  |  |
| 8 | `qty` | numeric | no |  |  |
| 9 | `reason` | text | no |  |  |
| 10 | `snapshot_date` | date | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `private.order_tracking`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `order_id`
- References: `order_id` → `public.orders` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `order_id` | uuid | no |  |  |
| 2 | `courier` | text | no |  |  |
| 3 | `awb` | text | no |  |  |
| 4 | `status` | text | no | 'created'::text |  |
| 5 | `status_text` | text | yes |  |  |
| 6 | `location` | text | yes |  |  |
| 7 | `last_event_at` | timestamp with time zone | yes |  |  |
| 8 | `delivered_at` | timestamp with time zone | yes |  |  |
| 9 | `checked_at` | timestamp with time zone | yes |  |  |
| 10 | `error` | text | yes |  |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.order_tracking_events`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (order_id, awb, event_at, description)
- References: `order_id` → `public.orders` (on delete c)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.order_tracking_events_id_seq'::regclass) |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `awb` | text | no |  |  |
| 4 | `status` | text | no |  |  |
| 5 | `description` | text | no |  |  |
| 6 | `location` | text | yes |  |  |
| 7 | `event_at` | timestamp with time zone | no |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `private.osc_audit_locations`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `audit_id, location_id`
- References: `audit_id` → `private.osc_audits` (on delete a), `location_id` → `private.osc_locations` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `audit_id` | uuid | no |  |  |
| 2 | `location_id` | uuid | no |  |  |
| 3 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 4 | `reviewed_by_name` | text | yes |  |  |

## `private.osc_audits`

> One office samples count per month (unique period). Hussam counts, management approves.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (audit_no), (period)
- References: `baseline_audit_id` → `private.osc_audits` (on delete a), `run_id` → `public.hs_task_runs` (on delete n)
- Referenced by 5 tables: private.osc_audit_locations, private.osc_audits, private.osc_lines, private.osc_movements, private.osc_snapshots
- Used by: 17 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `audit_no` | text | no |  |  |
| 3 | `period` | date | no |  |  |
| 4 | `due_on` | date | no |  |  |
| 5 | `run_id` | uuid | yes |  |  |
| 6 | `assignee_staff_id` | uuid | no |  |  |
| 7 | `status` | text | no | 'not_started'::text |  |
| 8 | `baseline_audit_id` | uuid | yes |  |  |
| 9 | `source` | text | no | 'schedule'::text |  |
| 10 | `created_by_name` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `started_at` | timestamp with time zone | yes |  |  |
| 13 | `first_submitted_at` | timestamp with time zone | yes |  |  |
| 14 | `submitted_at` | timestamp with time zone | yes |  |  |
| 15 | `submitted_by` | uuid | yes |  |  |
| 16 | `submitted_staff_id` | uuid | yes |  |  |
| 17 | `submitted_by_name` | text | yes |  |  |
| 18 | `submit_count` | integer | no | 0 |  |
| 19 | `confirm_text` | text | yes |  |  |
| 20 | `employee_note` | text | yes |  |  |
| 21 | `review_started_at` | timestamp with time zone | yes |  |  |
| 22 | `review_started_by_name` | text | yes |  |  |
| 23 | `approved_at` | timestamp with time zone | yes |  |  |
| 24 | `approved_by` | uuid | yes |  |  |
| 25 | `approved_by_name` | text | yes |  |  |
| 26 | `correction_note` | text | yes |  |  |
| 27 | `corrections_at` | timestamp with time zone | yes |  |  |
| 28 | `corrections_by_name` | text | yes |  |  |
| 29 | `reminded_at` | timestamp with time zone | yes |  |  |
| 30 | `reminded_on` | date | yes |  |  |
| 31 | `remind_count` | integer | no | 0 |  |
| 32 | `escalated_at` | timestamp with time zone | yes |  |  |
| 33 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.osc_events`

> Append-only trail of every scan / quantity / photo / status change of an office count (client op ids).

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `audit_id` | uuid | yes |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `payload` | jsonb | no | '{}'::jsonb |  |
| 5 | `ok` | boolean | no |  |  |
| 6 | `result` | jsonb | yes |  |  |
| 7 | `client_at` | timestamp with time zone | yes |  |  |
| 8 | `actor` | uuid | yes |  |  |
| 9 | `actor_name` | text | yes |  |  |
| 10 | `at` | timestamp with time zone | no | now() |  |

## `private.osc_lines`

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 6
- Primary key: `id`
- References: `audit_id` → `private.osc_audits` (on delete a), `expected_location_id` → `private.osc_locations` (on delete a), `location_id` → `private.osc_locations` (on delete a), `product_id` → `public.products` (on delete n), `sample_id` → `private.osc_samples` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `audit_id` | uuid | no |  |  |
| 3 | `sample_id` | uuid | yes |  |  |
| 4 | `applied_sample_id` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `match_key` | text | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `barcode` | text | yes |  |  |
| 9 | `description` | text | yes |  |  |
| 10 | `photo_path` | text | yes |  |  |
| 11 | `expected_qty` | integer | yes |  |  |
| 12 | `expected_location_id` | uuid | yes |  |  |
| 13 | `expected_condition` | text | yes |  |  |
| 14 | `location_id` | uuid | no |  |  |
| 15 | `counted_qty` | integer | yes |  |  |
| 16 | `condition` | text | no | 'good'::text |  |
| 17 | `outcome` | text | no | 'pending'::text |  |
| 18 | `missing_reason` | text | yes |  |  |
| 19 | `reason_note` | text | yes |  |  |
| 20 | `evidence_path` | text | yes |  |  |
| 21 | `comment` | text | yes |  |  |
| 22 | `qty_confirmed` | boolean | no | false |  |
| 23 | `scans` | integer | no | 0 |  |
| 24 | `last_code` | text | yes |  |  |
| 25 | `last_scan_client_at` | timestamp with time zone | yes |  |  |
| 26 | `removed` | boolean | no | false |  |
| 27 | `review_state` | text | no | 'open'::text |  |
| 28 | `review_note` | text | yes |  |  |
| 29 | `reviewed_by_name` | text | yes |  |  |
| 30 | `updated_by_name` | text | yes |  |  |
| 31 | `created_at` | timestamp with time zone | no | now() |  |
| 32 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.osc_locations`

- Rows ≈ 7 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Referenced by 6 tables: private.osc_audit_locations, private.osc_lines, private.osc_movements, private.osc_samples
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `sort` | integer | no | 100 |  |
| 4 | `active` | boolean | no | true |  |
| 5 | `verified` | boolean | no | false |  |
| 6 | `created_by_name` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `private.osc_movements`

> Append-only office sample movements (filming, loans, returns, location moves).

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `audit_id` → `private.osc_audits` (on delete a), `from_location_id` → `private.osc_locations` (on delete a), `return_of` → `private.osc_movements` (on delete a), `sample_id` → `private.osc_samples` (on delete a), `to_location_id` → `private.osc_locations` (on delete a)
- Referenced by 1 tables: private.osc_movements
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `sample_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `qty` | integer | no |  |  |
| 5 | `from_location_id` | uuid | yes |  |  |
| 6 | `to_location_id` | uuid | yes |  |  |
| 7 | `custodian` | text | yes |  |  |
| 8 | `reason` | text | no |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `return_of` | uuid | yes |  |  |
| 11 | `audit_id` | uuid | yes |  |  |
| 12 | `photo_path` | text | yes |  |  |
| 13 | `by_user` | uuid | yes |  |  |
| 14 | `by_name` | text | yes |  |  |
| 15 | `at` | timestamp with time zone | no | now() |  |

## `private.osc_pack_codes`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `code_norm`
- References: `product_id` → `public.products` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code_norm` | text | no |  |  |
| 2 | `code` | text | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `units` | integer | no |  |  |
| 5 | `status` | text | no | 'counter_confirmed'::text |  |
| 6 | `created_by_name` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `approved_by_name` | text | yes |  |  |
| 9 | `approved_at` | timestamp with time zone | yes |  |  |

## `private.osc_samples`

> Office samples register (approved monthly counts). Separate from ERP / sellable / warehouse / maintenance stock. Only through public.osc_* functions.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 6
- Primary key: `id` · Unique: (sample_no)
- References: `location_id` → `private.osc_locations` (on delete a), `product_id` → `public.products` (on delete n)
- Referenced by 2 tables: private.osc_lines, private.osc_movements
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `sample_no` | text | no | ('OS-'::text // lpad((nextval('private.osc_sample_seq'::regc |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `barcode` | text | yes |  |  |
| 5 | `description` | text | yes |  |  |
| 6 | `photo_path` | text | yes |  |  |
| 7 | `qty` | integer | no | 0 |  |
| 8 | `out_qty` | integer | no | 0 |  |
| 9 | `location_id` | uuid | yes |  |  |
| 10 | `condition` | text | no | 'good'::text |  |
| 11 | `status` | text | no | 'active'::text |  |
| 12 | `display_unit_id` | uuid | yes |  |  |
| 13 | `notes` | text | yes |  |  |
| 14 | `last_count_at` | timestamp with time zone | yes |  |  |
| 15 | `last_counted_by_name` | text | yes |  |  |
| 16 | `last_audit_id` | uuid | yes |  |  |
| 17 | `created_audit_id` | uuid | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.osc_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `template_id` | uuid | no |  |  |
| 4 | `assignee_staff_id` | uuid | no |  |  |
| 5 | `notify_sp_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 6 | `escalate_sp_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 7 | `day_of_month` | integer | no | 20 |  |
| 8 | `first_period` | date | no | '2026-11-01'::date |  |
| 9 | `remind_after_days` | integer | no | 1 |  |
| 10 | `remind_max` | integer | no | 3 |  |
| 11 | `escalate_after_days` | integer | no | 2 |  |
| 12 | `dup_guard_ms` | integer | no | 700 |  |
| 13 | `updated_by_name` | text | yes |  |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.osc_snapshots`

> Append-only copies of a count as submitted / approved / reopened. Never edited.

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `audit_id` → `private.osc_audits` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.osc_snapshots_id_seq'::regclass) |  |
| 2 | `audit_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `data` | jsonb | no |  |  |
| 5 | `by_name` | text | yes |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `private.pag_accepted`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `case_id` → `private.pag_cases` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pag_accepted_id_seq'::regclass) |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `price` | numeric | no |  |  |
| 6 | `case_id` | uuid | yes |  |  |
| 7 | `how` | text | no |  |  |
| 8 | `reason` | text | yes |  |  |
| 9 | `by_name` | text | yes |  |  |
| 10 | `at` | timestamp with time zone | no | now() |  |

## `private.pag_baseline`

- Rows ≈ 1356 · size 480 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `product_id, side`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `side` | text | no |  |  |
| 3 | `n` | integer | no | 0 |  |
| 4 | `n30` | integer | no | 0 |  |
| 5 | `med180` | numeric | yes |  |  |
| 6 | `med30` | numeric | yes |  |  |
| 7 | `p25` | numeric | yes |  |  |
| 8 | `p75` | numeric | yes |  |  |
| 9 | `last_price` | numeric | yes |  |  |
| 10 | `last_date` | date | yes |  |  |
| 11 | `prev_price` | numeric | yes |  |  |
| 12 | `refreshed_at` | timestamp with time zone | no | now() |  |

## `private.pag_batches`

- Rows ≈ 34 · size 72 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Referenced by 2 tables: private.pag_cases, private.pag_events
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `source` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `label` | text | yes |  |  |
| 5 | `rows_checked` | integer | no | 0 |  |
| 6 | `n_normal` | integer | no | 0 |  |
| 7 | `n_info` | integer | no | 0 |  |
| 8 | `n_warning` | integer | no | 0 |  |
| 9 | `n_high` | integer | no | 0 |  |
| 10 | `n_critical` | integer | no | 0 |  |
| 11 | `entered_by_sp` | uuid | yes |  |  |
| 12 | `entered_by_name` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `notified_at` | timestamp with time zone | yes |  |  |
| 15 | `escalated_at` | timestamp with time zone | yes |  |  |
| 16 | `escalate_count` | integer | no | 0 |  |
| 17 | `task_id` | uuid | yes |  |  |

## `private.pag_cases`

- Rows ≈ 47 · size 304 KB · RLS OFF · policies none (deny-by-default) · indexes 6 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `batch_id` → `private.pag_batches` (on delete a)
- Referenced by 2 tables: private.pag_accepted, private.pag_events
- Used by: 16 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `case_no` | bigint | no | nextval('private.pag_case_seq'::regclass) |  |
| 3 | `kind` | text | no |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `entity_table` | text | yes |  |  |
| 8 | `entity_id` | text | yes |  |  |
| 9 | `entity_label` | text | yes |  |  |
| 10 | `entered_price` | numeric | yes |  |  |
| 11 | `ref_price` | numeric | yes |  |  |
| 12 | `ref_label` | text | yes |  |  |
| 13 | `ratio` | numeric | yes |  |  |
| 14 | `diff_pct` | numeric | yes |  |  |
| 15 | `severity` | text | no |  |  |
| 16 | `confidence` | text | no |  |  |
| 17 | `headline` | text | yes |  |  |
| 18 | `suggestion` | numeric | yes |  |  |
| 19 | `result` | jsonb | no | '{}'::jsonb |  |
| 20 | `reason_code` | text | yes |  |  |
| 21 | `reason_text` | text | yes |  |  |
| 22 | `entered_by_sp` | uuid | yes |  |  |
| 23 | `entered_by_name` | text | yes |  |  |
| 24 | `entered_at` | timestamp with time zone | no | now() |  |
| 25 | `batch_id` | uuid | yes |  |  |
| 26 | `status` | text | no | 'new'::text |  |
| 27 | `dedup_key` | text | no |  |  |
| 28 | `occurrences` | integer | no | 1 |  |
| 29 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 30 | `reviewer_sp` | uuid | yes |  |  |
| 31 | `reviewer_name` | text | yes |  |  |
| 32 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 33 | `corrected_value` | numeric | yes |  |  |
| 34 | `resolution_note` | text | yes |  |  |
| 35 | `resolved_by_sp` | uuid | yes |  |  |
| 36 | `resolved_by_name` | text | yes |  |  |
| 37 | `resolved_at` | timestamp with time zone | yes |  |  |
| 38 | `notify_pending` | boolean | no | true |  |
| 39 | `notified_at` | timestamp with time zone | yes |  |  |
| 40 | `escalated_at` | timestamp with time zone | yes |  |  |
| 41 | `escalate_count` | integer | no | 0 |  |
| 42 | `task_id` | uuid | yes |  |  |
| 43 | `created_at` | timestamp with time zone | no | now() |  |

## `private.pag_events`

- Rows ≈ 75 · size 112 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `batch_id` → `private.pag_batches` (on delete a), `case_id` → `private.pag_cases` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pag_events_id_seq'::regclass) |  |
| 2 | `case_id` | uuid | yes |  |  |
| 3 | `batch_id` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `detail` | jsonb | no | '{}'::jsonb |  |
| 6 | `actor_sp` | uuid | yes |  |  |
| 7 | `actor_name` | text | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `private.pag_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `cfg` | jsonb | no | '{}'::jsonb |  |
| 3 | `updated_at` | timestamp with time zone | no | now() |  |
| 4 | `updated_by_name` | text | yes |  |  |

## `private.partner_store_claims`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (state)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `platform` | text | no | 'salla'::text |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `branch_id` | uuid | no |  |  |
| 5 | `token_id` | uuid | yes |  |  |
| 6 | `state` | text | no | encode(gen_random_bytes(24), 'hex'::text) |  |
| 7 | `return_path` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `expires_at` | timestamp with time zone | no | (now() + '02:00:00'::interval) |  |
| 10 | `used_at` | timestamp with time zone | yes |  |  |

## `private.partner_store_links`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `customer_id, platform`
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `platform` | text | no |  |  |
| 3 | `merchant_id` | text | no |  |  |
| 4 | `store_name` | text | yes |  |  |
| 5 | `store_domain` | text | yes |  |  |
| 6 | `branch_id` | uuid | no |  |  |
| 7 | `token_expires_at` | timestamp with time zone | yes |  |  |
| 8 | `status` | text | no | 'active'::text |  |
| 9 | `sync_requested_at` | timestamp with time zone | yes |  |  |
| 10 | `last_sync_at` | timestamp with time zone | yes |  |  |
| 11 | `last_error` | text | yes |  |  |
| 12 | `last_counts` | jsonb | yes |  |  |
| 13 | `lease_until` | timestamp with time zone | yes |  |  |
| 14 | `connected_at` | timestamp with time zone | no | now() |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.partner_store_pending`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `platform, merchant_id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `platform` | text | no | 'salla'::text |  |
| 2 | `merchant_id` | text | no |  |  |
| 3 | `store_name` | text | yes |  |  |
| 4 | `store_domain` | text | yes |  |  |
| 5 | `store_email` | text | yes |  |  |
| 6 | `store_mobile` | text | yes |  |  |
| 7 | `token_expires_at` | timestamp with time zone | yes |  |  |
| 8 | `received_at` | timestamp with time zone | no | now() |  |
| 9 | `status` | text | no | 'pending'::text |  |

## `private.payment_behavior_settings`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 13
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `recent_days` | integer | no | 90 |  |
| 3 | `baseline_days` | integer | no | 180 |  |
| 4 | `min_recent_invoices` | integer | no | 3 |  |
| 5 | `min_baseline_invoices` | integer | no | 4 |  |
| 6 | `min_change_days` | numeric | no | 7 |  |
| 7 | `min_change_pct` | numeric | no | 20 |  |
| 8 | `significant_invoice_sar` | numeric | no | 25000 |  |
| 9 | `include_unpaid_in_recent` | boolean | no | true |  |
| 10 | `min_slice_sar` | numeric | no | 1 |  |
| 11 | `min_unpaid_sar` | numeric | no | 100 |  |
| 12 | `min_attention_days` | numeric | no | 30 |  |
| 13 | `alert_cooldown_days` | integer | no | 30 |  |
| 14 | `alert_max_per_rep_day` | integer | no | 3 |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_by` | uuid | yes |  |  |

## `private.payment_plan_watch`

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `starts_on` | date | no |  |  |
| 3 | `schedule` | jsonb | no |  |  |
| 4 | `notify_ids` | _uuid[] | no |  |  |
| 5 | `active` | boolean | no | true |  |
| 6 | `last_sent_on` | date | yes |  |  |
| 7 | `last_paid` | numeric | yes |  |  |
| 8 | `last_status` | jsonb | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `created_by` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pe_secret`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `secret` | text | no |  |  |

## `private.pi_errors`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pi_errors_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `context` | text | yes |  |  |
| 4 | `ref` | text | yes |  |  |
| 5 | `message` | text | yes |  |  |

## `private.pn_credit_seen`

- Rows ≈ 197 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `first_seen` | date | no |  |  |
| 3 | `last_seen` | date | no |  |  |

## `private.pn_customer_settings`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a), `set_by` → `public.salespeople` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `credit_mode` | text | no | 'auto'::text |  |
| 3 | `set_by` | uuid | yes |  |  |
| 4 | `set_by_name` | text | yes |  |  |
| 5 | `set_at` | timestamp with time zone | no | now() |  |
| 6 | `note` | text | yes |  |  |

## `private.pn_digests`

- Rows ≈ 94 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `recipient, kind, sent_on`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `recipient` | uuid | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `sent_on` | date | no |  |  |
| 4 | `sig` | text | yes |  |  |

## `private.pn_events`

- Rows ≈ 439 · size 216 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pn_events_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `actor_name` | text | yes |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `note_id` | uuid | yes |  |  |
| 7 | `exception_id` | uuid | yes |  |  |
| 8 | `task_id` | uuid | yes |  |  |
| 9 | `kind` | text | no |  |  |
| 10 | `detail` | jsonb | no | '{}'::jsonb |  |

## `private.pn_exceptions`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 5
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `decided_by` → `public.salespeople` (on delete a), `requested_by` → `public.salespeople` (on delete a)
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `kind` | text | no | 'temporary'::text |  |
| 4 | `status` | text | no |  |  |
| 5 | `reason` | text | no |  |  |
| 6 | `max_exposure` | numeric | yes |  |  |
| 7 | `effective_from` | date | yes |  |  |
| 8 | `expires_on` | date | yes |  |  |
| 9 | `requested_by` | uuid | yes |  |  |
| 10 | `requested_by_name` | text | yes |  |  |
| 11 | `requested_at` | timestamp with time zone | yes |  |  |
| 12 | `decided_by` | uuid | yes |  |  |
| 13 | `decided_by_name` | text | yes |  |  |
| 14 | `decided_at` | timestamp with time zone | yes |  |  |
| 15 | `decision_note` | text | yes |  |  |
| 16 | `internal_note` | text | yes |  |  |
| 17 | `attachment_path` | text | yes |  |  |
| 18 | `expiry_warned_at` | timestamp with time zone | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pn_import_batches`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `uploaded_by` → `public.salespeople` (on delete a)
- Referenced by 2 tables: private.pn_staging
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pn_import_batches_id_seq'::regclass) |  |
| 2 | `kind` | text | no |  |  |
| 3 | `file_name` | text | yes |  |  |
| 4 | `file_sha256` | text | yes |  |  |
| 5 | `uploaded_by` | uuid | yes |  |  |
| 6 | `uploaded_by_name` | text | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |
| 8 | `summary` | jsonb | no | '{}'::jsonb |  |

## `private.pn_name_aliases`

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 0
- Primary key: `source_type, name_norm`
- References: `confirmed_by` → `public.salespeople` (on delete a), `customer_id` → `public.customers` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `source_type` | text | no | 'NAFITH_PROMISSORY_NOTE'::text |  |
| 2 | `name_norm` | text | no |  |  |
| 3 | `source_name` | text | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `confidence` | text | no | 'CONFIRMED'::text |  |
| 6 | `confirmed_by` | uuid | yes |  |  |
| 7 | `confirmed_by_name` | text | yes |  |  |
| 8 | `confirmed_at` | timestamp with time zone | no | now() |  |
| 9 | `notes` | text | yes |  |  |

## `private.pn_notes`

- Rows ≈ 0 · size 120 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (import_key)
- References: `customer_id` → `public.customers` (on delete a), `submitted_by` → `public.salespeople` (on delete a), `superseded_by` → `private.pn_notes` (on delete a), `verified_by` → `public.salespeople` (on delete a)
- Referenced by 3 tables: private.pn_notes, private.pn_raise_requests, private.pn_staging
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `import_key` | text | yes |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `source_company_name` | text | yes |  |  |
| 6 | `note_number` | text | yes |  |  |
| 7 | `nafith_reference` | text | yes |  |  |
| 8 | `amount` | numeric | yes |  |  |
| 9 | `coverage_amount` | numeric | yes |  |  |
| 10 | `note_date` | date | yes |  |  |
| 11 | `note_date_hijri` | text | yes |  |  |
| 12 | `payable_text` | text | yes |  |  |
| 13 | `issuer_name` | text | yes |  |  |
| 14 | `nafith_status` | text | yes |  |  |
| 15 | `status` | text | no |  |  |
| 16 | `counts_toward_coverage` | boolean | no | true |  |
| 17 | `document_path` | text | yes |  |  |
| 18 | `expires_on` | date | yes |  |  |
| 19 | `superseded_by` | uuid | yes |  |  |
| 20 | `submitted_by` | uuid | yes |  |  |
| 21 | `submitted_by_name` | text | yes |  |  |
| 22 | `submitted_at` | timestamp with time zone | yes |  |  |
| 23 | `verified_by` | uuid | yes |  |  |
| 24 | `verified_by_name` | text | yes |  |  |
| 25 | `verified_at` | timestamp with time zone | yes |  |  |
| 26 | `review_note` | text | yes |  |  |
| 27 | `notes` | text | yes |  |  |
| 28 | `created_at` | timestamp with time zone | no | now() |  |
| 29 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pn_raise_requests`

- Rows ≈ 1 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `decided_by` → `public.salespeople` (on delete a), `fulfilled_note` → `private.pn_notes` (on delete a), `requested_by` → `public.salespeople` (on delete a)
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `status` | text | no |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `outstanding` | numeric | yes |  |  |
| 6 | `current_coverage` | numeric | yes |  |  |
| 7 | `suggested_amount` | numeric | yes |  |  |
| 8 | `approved_amount` | numeric | yes |  |  |
| 9 | `reason` | text | yes |  |  |
| 10 | `requested_by` | uuid | yes |  |  |
| 11 | `requested_by_name` | text | yes |  |  |
| 12 | `requested_at` | timestamp with time zone | no | now() |  |
| 13 | `decided_by` | uuid | yes |  |  |
| 14 | `decided_by_name` | text | yes |  |  |
| 15 | `decided_at` | timestamp with time zone | yes |  |  |
| 16 | `decision_note` | text | yes |  |  |
| 17 | `fulfilled_note` | uuid | yes |  |  |
| 18 | `fulfilled_at` | timestamp with time zone | yes |  |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pn_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 9
- Primary key: `id`
- References: `fallback_owner` → `public.salespeople` (on delete a), `updated_by` → `public.salespeople` (on delete a)
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `enforcement` | text | no | 'warn'::text |  |
| 3 | `near_limit_pct` | numeric | no | 85 |  |
| 4 | `credit_min_balance` | numeric | no | 1000 |  |
| 5 | `credit_window_days` | integer | no | 90 |  |
| 6 | `stale_hours` | integer | no | 6 |  |
| 7 | `task_due_days` | integer | no | 3 |  |
| 8 | `escalate_days` | integer | no | 7 |  |
| 9 | `digest_every_days` | integer | no | 3 |  |
| 10 | `tasks_enabled` | boolean | no | false |  |
| 11 | `fallback_owner` | uuid | no | '6d1fd423-c530-4dea-9a15-6dd6d10418f6'::uuid |  |
| 12 | `updated_by` | uuid | yes |  |  |
| 13 | `updated_by_name` | text | yes |  |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pn_staging`

- Rows ≈ 0 · size 224 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `import_key`
- References: `customer_id` → `public.customers` (on delete a), `first_batch` → `private.pn_import_batches` (on delete a), `last_batch` → `private.pn_import_batches` (on delete a), `note_id` → `private.pn_notes` (on delete a), `resolved_by` → `public.salespeople` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `import_key` | text | no |  |  |
| 2 | `first_batch` | bigint | yes |  |  |
| 3 | `last_batch` | bigint | yes |  |  |
| 4 | `sheet_row` | integer | yes |  |  |
| 5 | `row_no` | integer | yes |  |  |
| 6 | `source` | jsonb | no |  |  |
| 7 | `source_company_name` | text | yes |  |  |
| 8 | `account_ref` | text | yes |  |  |
| 9 | `note_number` | text | yes |  |  |
| 10 | `amount` | numeric | yes |  |  |
| 11 | `remaining` | numeric | yes |  |  |
| 12 | `note_date` | date | yes |  |  |
| 13 | `note_date_hijri` | text | yes |  |  |
| 14 | `payable_text` | text | yes |  |  |
| 15 | `issuer_name` | text | yes |  |  |
| 16 | `nafith_status` | text | yes |  |  |
| 17 | `note_status` | text | yes |  |  |
| 18 | `confidence` | text | no |  |  |
| 19 | `candidates` | jsonb | no | '[]'::jsonb |  |
| 20 | `issues` | _text[] | no | '{}'::text[] |  |
| 21 | `customer_id` | uuid | yes |  |  |
| 22 | `review_status` | text | no |  |  |
| 23 | `resolved_by` | uuid | yes |  |  |
| 24 | `resolved_by_name` | text | yes |  |  |
| 25 | `resolved_at` | timestamp with time zone | yes |  |  |
| 26 | `resolve_note` | text | yes |  |  |
| 27 | `note_id` | uuid | yes |  |  |
| 28 | `created_at` | timestamp with time zone | no | now() |  |
| 29 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pn_state`

- Rows ≈ 606 · size 136 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `state` | text | no |  |  |
| 3 | `since` | timestamp with time zone | no | now() |  |
| 4 | `prev_state` | text | yes |  |  |
| 5 | `outstanding` | numeric | yes |  |  |
| 6 | `coverage` | numeric | yes |  |  |
| 7 | `alerted_at` | timestamp with time zone | yes |  |  |
| 8 | `alerted_state` | text | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.portal_health_runs`

- Rows ≈ 314 · size 88 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.portal_health_runs_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `trigger` | text | no |  |  |
| 4 | `checked` | integer | no |  |  |
| 5 | `problems` | jsonb | no | '[]'::jsonb |  |
| 6 | `max_ms` | integer | yes |  |  |
| 7 | `signature` | text | yes |  |  |
| 8 | `alerted` | text | yes |  |  |

## `private.price_check_recipients`

- Rows ≈ 2 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `lang`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `lang` | text | no |  |  |
| 2 | `to_email` | _text[] | no |  |  |
| 3 | `bcc` | _text[] | no | '{}'::text[] |  |

## `private.price_check_runs`

- Rows ≈ 2 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (week_from, week_to)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `week_from` | date | no |  |  |
| 3 | `week_to` | date | no |  |  |
| 4 | `status` | text | no | 'waiting'::text |  |
| 5 | `sent` | _text[] | no | '{}'::text[] |  |
| 6 | `attempts` | integer | no | 0 |  |
| 7 | `last_kick` | timestamp with time zone | yes |  |  |
| 8 | `files` | jsonb | no | '{}'::jsonb |  |
| 9 | `sent_at` | timestamp with time zone | yes |  |  |
| 10 | `error` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `private.product_barcodes`

- Rows ≈ 0 · size 120 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `code` | text | no |  |  |
| 4 | `code_key` | text | no |  |  |
| 5 | `code_type` | text | no | 'barcode'::text |  |
| 6 | `status` | text | no | 'ACTIVE'::text |  |
| 7 | `verification` | text | no | 'VERIFIED'::text |  |
| 8 | `source` | text | no |  |  |
| 9 | `verified_by` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `verified_at` | timestamp with time zone | yes |  |  |

## `private.product_merge_moves`

- Rows ≈ 0 · size 120 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `merged_product_id` | uuid | no |  |  |
| 3 | `tbl` | text | no |  |  |
| 4 | `row_key` | jsonb | no |  |  |
| 5 | `old_value` | jsonb | no |  |  |
| 6 | `moved_at` | timestamp with time zone | no | now() |  |

## `private.product_merges`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `merged_product_id`
- References: `keep_product_id` → `public.products` (on delete a), `merged_product_id` → `public.products` (on delete a)
- Used by: 27 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `merged_product_id` | uuid | no |  |  |
| 2 | `keep_product_id` | uuid | no |  |  |
| 3 | `reason` | text | no |  |  |
| 4 | `decided_by` | text | no |  |  |
| 5 | `merged_at` | timestamp with time zone | no | now() |  |

## `private.product_primary`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a), `source_product_id` → `public.products` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `source_product_id` | uuid | no |  |  |
| 3 | `set_by` | text | yes |  |  |
| 4 | `set_at` | timestamp with time zone | no | now() |  |

## `private.product_stock_parts`

- Rows ≈ 0 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `snapshot_date, warehouse, product_id, source_product_id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `snapshot_date` | date | no |  |  |
| 2 | `warehouse` | text | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `source_product_id` | uuid | no |  |  |
| 5 | `qty` | numeric | no | 0 |  |
| 6 | `reserved` | numeric | no | 0 |  |
| 7 | `in_transit` | numeric | no | 0 |  |

## `private.ps_rows`

- Rows ≈ 1303 · size 360 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `study_date, brand, model`
- References: `product_id` → `public.products` (on delete n), `study_date` → `private.ps_studies` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `study_date` | date | no |  |  |
| 2 | `brand` | text | no |  |  |
| 3 | `model` | text | no |  |  |
| 4 | `barcode` | text | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `offers` | integer | no | 0 |  |
| 7 | `lowest` | numeric | yes |  |  |
| 8 | `median` | numeric | yes |  |  |
| 9 | `average` | numeric | yes |  |  |
| 10 | `highest` | numeric | yes |  |  |
| 11 | `prev_median` | numeric | yes |  |  |
| 12 | `change_pct` | numeric | yes |  |  |
| 13 | `confidence` | text | no |  |  |

## `private.ps_studies`

- Rows ≈ 14 · size 88 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `study_date`
- Referenced by 1 tables: private.ps_rows
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `study_date` | date | no |  |  |
| 2 | `title` | text | yes |  |  |
| 3 | `summary` | jsonb | no | '{}'::jsonb |  |
| 4 | `moves` | jsonb | no | '[]'::jsonb |  |
| 5 | `alerts` | jsonb | no | '[]'::jsonb |  |
| 6 | `review` | jsonb | no | '[]'::jsonb |  |
| 7 | `not_verified` | text | yes |  |  |
| 8 | `doc_url` | text | yes |  |  |
| 9 | `sheet_url` | text | yes |  |  |
| 10 | `ingested_at` | timestamp with time zone | no | now() |  |
| 11 | `ingested_by` | text | no | 'claude'::text |  |

## `private.pur_ai_notes`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pur_ai_notes_id_seq'::regclass) |  |
| 2 | `kind` | text | no |  |  |
| 3 | `question` | text | yes |  |  |
| 4 | `answer` | jsonb | no |  |  |
| 5 | `created_by` | uuid | yes |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |

## `private.pur_orders`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `supplier_code` | text | no |  |  |
| 3 | `supplier_name` | text | yes |  |  |
| 4 | `supplier_ref` | text | yes |  |  |
| 5 | `title` | text | yes |  |  |
| 6 | `order_date` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 7 | `amount_usd` | numeric | yes |  |  |
| 8 | `amount_sar` | numeric | yes |  |  |
| 9 | `deposit_sar` | numeric | yes |  |  |
| 10 | `ship_method` | text | yes |  |  |
| 11 | `etd` | date | yes |  |  |
| 12 | `eta` | date | yes |  |  |
| 13 | `status` | text | no | 'ordered'::text |  |
| 14 | `tracking` | text | yes |  |  |
| 15 | `notes` | text | yes |  |  |
| 16 | `created_by` | uuid | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_by` | uuid | yes |  |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.pur_receipt_batches`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `batch`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `batch` | text | no |  |  |
| 2 | `report_date` | date | yes |  |  |
| 3 | `lines` | integer | no |  |  |
| 4 | `docs` | integer | no |  |  |
| 5 | `max_doc_date` | date | yes |  |  |
| 6 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.pur_receipt_lines`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 1008 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 1
- Primary key: `doc_no, line_no`
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_no` | text | no |  |  |
| 2 | `line_no` | integer | no |  |  |
| 3 | `op` | text | no |  |  |
| 4 | `doc_date` | date | no |  |  |
| 5 | `supplier_code` | text | no |  |  |
| 6 | `supplier_name` | text | yes |  |  |
| 7 | `supplier_ref` | text | yes |  |  |
| 8 | `ref_note` | text | yes |  |  |
| 9 | `linked_doc` | text | yes |  |  |
| 10 | `warehouse` | text | yes |  |  |
| 11 | `item_code` | text | no |  |  |
| 12 | `item_name` | text | yes |  |  |
| 13 | `product_id` | uuid | yes |  |  |
| 14 | `qty` | numeric | no |  |  |
| 15 | `unit_price` | numeric | yes |  |  |
| 16 | `total_price` | numeric | yes |  |  |
| 17 | `landed_unit` | numeric | yes |  |  |
| 18 | `landed_total` | numeric | yes |  |  |
| 19 | `batch` | text | no |  |  |
| 20 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.pur_restock_eta`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c), `set_by` → `public.salespeople` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `eta_date` | date | yes |  |  |
| 3 | `qty` | integer | yes |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `set_by` | uuid | yes |  |  |
| 6 | `set_at` | timestamp with time zone | no | now() |  |

## `private.pur_supplier_accounts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 123 · size 112 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `account_number` · Unique: (account_code)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `account_number` | text | no |  |  |
| 2 | `account_code` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `name` | text | yes |  |  |
| 5 | `balance_sar` | numeric | no | 0 |  |
| 6 | `balance_usd` | numeric | yes |  |  |
| 7 | `source_status` | text | no | 'active'::text |  |
| 8 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 9 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 10 | `changed_at` | timestamp with time zone | no | now() |  |

## `private.pur_supplier_payments`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 155 · size 128 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `doc_key, line_no`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `line_no` | integer | no |  |  |
| 3 | `doc_type` | text | no |  |  |
| 4 | `doc_number` | text | yes |  |  |
| 5 | `payment_date` | date | no |  |  |
| 6 | `account_number` | text | no |  |  |
| 7 | `account_code` | text | yes |  |  |
| 8 | `supplier_name` | text | yes |  |  |
| 9 | `dbcr` | text | no |  |  |
| 10 | `amount` | numeric | no |  |  |
| 11 | `currency` | text | yes |  |  |
| 12 | `reference` | text | yes |  |  |
| 13 | `description` | text | yes |  |  |
| 14 | `paid_from` | text | yes |  |  |
| 15 | `source_status` | text | no | 'active'::text |  |
| 16 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 17 | `last_seen_at` | timestamp with time zone | no | now() |  |

## `private.pur_sync_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1333 · size 336 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.pur_sync_runs_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `kind` | text | no | 'hourly'::text |  |
| 4 | `window_from` | date | yes |  |  |
| 5 | `window_to` | date | yes |  |  |
| 6 | `request_id` | bigint | yes |  |  |
| 7 | `status` | text | no | 'fetching'::text |  |
| 8 | `http_status` | integer | yes |  |  |
| 9 | `received` | integer | yes |  |  |
| 10 | `stored` | integer | yes |  |  |
| 11 | `error` | text | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `finished_at` | timestamp with time zone | yes |  |  |

## `private.pur_viewers`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `salesperson_id`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `salesperson_id` | uuid | no |  |  |
| 2 | `label` | text | no |  |  |
| 3 | `added_at` | timestamp with time zone | no | now() |  |

## `private.push_sent`

- Rows ≈ 7 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.push_sent_id_seq'::regclass) |  |
| 2 | `kind` | text | no |  |  |
| 3 | `sp_id` | uuid | yes |  |  |
| 4 | `sent_at` | timestamp with time zone | no | now() |  |

## `private.pv_cost_history`

- Rows ≈ 0 · size 248 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `item_code, from_date`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `from_date` | date | no |  |  |
| 3 | `avg_cost` | numeric | no |  |  |

## `private.pv_meta`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `cost_through` | date | yes |  |  |
| 3 | `stock_as_of` | date | yes |  |  |
| 4 | `source` | text | yes |  |  |
| 5 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.pv_reports`

- Rows ≈ 1 · size 152 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `month`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `month` | date | no |  |  |
| 2 | `data` | jsonb | no |  |  |
| 3 | `created_at` | timestamp with time zone | no | now() |  |
| 4 | `created_by` | text | no | 'cron'::text |  |
| 5 | `notified_at` | timestamp with time zone | yes |  |  |

## `private.pv_stock`

- Rows ≈ 0 · size 192 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `item_code, warehouse`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `warehouse` | text | no |  |  |
| 3 | `qty` | numeric | no |  |  |
| 4 | `unit_cost` | numeric | no |  |  |
| 5 | `last_purchase` | date | yes |  |  |
| 6 | `last_invoice` | date | yes |  |  |

## `private.pva_run_tokens`

- Rows ≈ 2 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `run_id`
- References: `run_id` → `public.pva_runs` (on delete c)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `run_id` | uuid | no |  |  |
| 2 | `token_hash` | text | no |  |  |
| 3 | `expires_at` | timestamp with time zone | no |  |  |

## `private.pva_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `priority_brands` | _text[] | no | ARRAY['MOMAX'::text, 'LEVOIT'::text] |  |
| 4 | `best_sellers` | integer | no | 20 |  |
| 5 | `new_arrival_days` | integer | no | 45 |  |
| 6 | `max_file_checks` | integer | no | 30 |  |
| 7 | `ai_searches` | integer | no | 6 |  |
| 8 | `min_quality` | numeric | no | 7 |  |
| 9 | `updated_by` | uuid | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.px_conversations`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `focus_product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 2 tables: private.px_escalations, private.px_messages
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `title` | text | yes |  |  |
| 6 | `focus_product_id` | uuid | yes |  |  |
| 7 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 8 | `message_count` | integer | no | 0 |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.px_escalations`

- Rows ≈ 0 · size 40 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (ref_no)
- References: `conversation_id` → `private.px_conversations` (on delete n), `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `ref_no` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `token_id` | uuid | yes |  |  |
| 5 | `partner_user_id` | uuid | yes |  |  |
| 6 | `conversation_id` | uuid | yes |  |  |
| 7 | `category` | text | no |  |  |
| 8 | `product_id` | uuid | yes |  |  |
| 9 | `summary` | text | no |  |  |
| 10 | `customer_note` | text | yes |  |  |
| 11 | `status` | text | no | 'open'::text |  |
| 12 | `answer` | text | yes |  |  |
| 13 | `handled_by` | uuid | yes |  |  |
| 14 | `handled_label` | text | yes |  |  |
| 15 | `answered_at` | timestamp with time zone | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.px_feedback`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 7
- Primary key: `id` · Unique: (message_id)
- References: `customer_id` → `public.customers` (on delete a), `message_id` → `private.px_messages` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `message_id` | bigint | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `rating` | text | no |  |  |
| 5 | `reason` | text | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `question` | text | yes |  |  |
| 8 | `answer` | text | yes |  |  |
| 9 | `product_id` | uuid | yes |  |  |
| 10 | `status` | text | no | 'open'::text |  |
| 11 | `reviewed_by` | uuid | yes |  |  |
| 12 | `reviewed_label` | text | yes |  |  |
| 13 | `review_note` | text | yes |  |  |
| 14 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |

## `private.px_knowledge`

- Rows ≈ 0 · size 40 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 9
- Primary key: `id`
- Referenced by 1 tables: private.px_knowledge_history
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_ids` | _uuid[] | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `question` | text | yes |  |  |
| 6 | `body` | text | no |  |  |
| 7 | `steps` | jsonb | no | '[]'::jsonb |  |
| 8 | `source` | text | no |  |  |
| 9 | `source_url` | text | yes |  |  |
| 10 | `version` | integer | no | 1 |  |
| 11 | `status` | text | no | 'draft'::text |  |
| 12 | `author_id` | uuid | yes |  |  |
| 13 | `author_label` | text | yes |  |  |
| 14 | `approved_by` | uuid | yes |  |  |
| 15 | `approved_label` | text | yes |  |  |
| 16 | `approved_at` | timestamp with time zone | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.px_knowledge_history`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `knowledge_id` → `private.px_knowledge` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `knowledge_id` | uuid | no |  |  |
| 3 | `version` | integer | no |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `snapshot` | jsonb | no |  |  |
| 6 | `by_id` | uuid | yes |  |  |
| 7 | `by_label` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `private.px_messages`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 7
- Primary key: `id`
- References: `conversation_id` → `private.px_conversations` (on delete c), `customer_id` → `public.customers` (on delete a)
- Referenced by 1 tables: private.px_feedback
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `conversation_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `role` | text | no |  |  |
| 5 | `input` | text | yes |  |  |
| 6 | `content` | text | no | ''::text |  |
| 7 | `payload` | jsonb | no | '{}'::jsonb |  |
| 8 | `status` | text | yes |  |  |
| 9 | `intent` | text | yes |  |  |
| 10 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 11 | `model` | text | yes |  |  |
| 12 | `ms` | integer | yes |  |  |
| 13 | `tokens_in` | integer | yes |  |  |
| 14 | `tokens_out` | integer | yes |  |  |
| 15 | `at` | timestamp with time zone | no | now() |  |

## `private.px_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `mode` | text | no | 'pilot'::text |  |
| 3 | `pilot` | _uuid[] | no | '{}'::uuid[] |  |
| 4 | `updated_by` | uuid | yes |  |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.rb_adjustments`

> Manual rebate eligibility change for one product on one document; original status kept; management approval above rb_settings.adjust_auto_limit.

- Rows ≈ 0 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 5
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `doc_no` | text | no |  |  |
| 3 | `item_code` | text | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `txn_date` | date | no |  |  |
| 6 | `line_value` | numeric | no |  |  |
| 7 | `original_status` | text | no |  |  |
| 8 | `new_status` | text | no |  |  |
| 9 | `reason` | text | no |  |  |
| 10 | `status` | text | no |  |  |
| 11 | `requested_by` | uuid | yes |  |  |
| 12 | `requested_by_name` | text | yes |  |  |
| 13 | `requested_at` | timestamp with time zone | no | now() |  |
| 14 | `decided_by` | uuid | yes |  |  |
| 15 | `decided_by_name` | text | yes |  |  |
| 16 | `decided_at` | timestamp with time zone | yes |  |  |
| 17 | `decision_note` | text | yes |  |  |

## `private.rb_log`

> Rebate audit trail (append only).

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.rb_log_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | text | no |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `detail` | jsonb | yes |  |  |
| 6 | `actor` | uuid | yes |  |  |
| 7 | `actor_name` | text | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `private.rb_program_versions`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `program_id` → `private.rb_programs` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.rb_program_versions_id_seq'::regclass) |  |
| 2 | `program_id` | uuid | no |  |  |
| 3 | `version` | integer | no |  |  |
| 4 | `status` | text | no |  |  |
| 5 | `snapshot` | jsonb | no |  |  |
| 6 | `reason` | text | yes |  |  |
| 7 | `actor` | uuid | yes |  |  |
| 8 | `actor_name` | text | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `private.rb_programs`

> Yearly rebate agreement per group customer (target, VAT / paid basis, rebate % or tiers). Only through public.rb_* (private.rpl_can).

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 8
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Referenced by 1 tables: private.rb_program_versions
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `year` | integer | no |  |  |
| 4 | `period_from` | date | no |  |  |
| 5 | `period_to` | date | no |  |  |
| 6 | `annual_target` | numeric | no |  |  |
| 7 | `vat_basis` | text | no |  |  |
| 8 | `sales_basis` | text | no |  |  |
| 9 | `rebate_pct` | numeric | yes |  |  |
| 10 | `tiers` | jsonb | no | '[]'::jsonb |  |
| 11 | `agreement_ref` | text | yes |  |  |
| 12 | `notes` | text | yes |  |  |
| 13 | `status` | text | no |  |  |
| 14 | `version` | integer | no | 1 |  |
| 15 | `created_by` | uuid | yes |  |  |
| 16 | `created_by_name` | text | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `approved_by` | uuid | yes |  |  |
| 19 | `approved_by_name` | text | yes |  |  |
| 20 | `approved_at` | timestamp with time zone | yes |  |  |
| 21 | `decision_note` | text | yes |  |  |
| 22 | `updated_by_name` | text | yes |  |  |
| 23 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.rb_promo_decisions`

> Rebate decision per promotion (offer / customer promo rule), versioned by applies_from. Pricing stays in partner_offers / cp_rules.

- Rows ≈ 0 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (source_kind, source_id, version)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `source_kind` | text | no |  |  |
| 3 | `source_id` | uuid | no |  |  |
| 4 | `version` | integer | no |  |  |
| 5 | `rebate_eligible` | boolean | no |  |  |
| 6 | `reason` | text | no |  |  |
| 7 | `applies_from` | date | no |  |  |
| 8 | `status` | text | no |  |  |
| 9 | `requested_by` | uuid | yes |  |  |
| 10 | `requested_by_name` | text | yes |  |  |
| 11 | `requested_at` | timestamp with time zone | no | now() |  |
| 12 | `approved_by` | uuid | yes |  |  |
| 13 | `approved_by_name` | text | yes |  |  |
| 14 | `approved_at` | timestamp with time zone | yes |  |  |
| 15 | `decision_note` | text | yes |  |  |

## `private.rb_settings`

- Rows ≈ 4 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `key`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | no |  |  |
| 3 | `updated_by_name` | text | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.rcpt_events`

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.rcpt_events_id_seq'::regclass) |  |
| 2 | `read_id` | uuid | yes |  |  |
| 3 | `payment_id` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `detail` | jsonb | yes |  |  |
| 6 | `actor` | uuid | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `private.rcpt_payer_map`

- Rows ≈ 0 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (key_kind, key, customer_id)
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `key_kind` | text | no |  |  |
| 3 | `key` | text | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `status` | text | no | 'pending'::text |  |
| 6 | `source` | text | no |  |  |
| 7 | `sample` | text | yes |  |  |
| 8 | `read_id` | uuid | yes |  |  |
| 9 | `confirmations` | integer | no | 0 |  |
| 10 | `created_by` | uuid | yes |  |  |
| 11 | `verified_at` | timestamp with time zone | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.rcpt_reads`

- Rows ≈ 1 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 5 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (file_path)
- References: `payment_id` → `public.payments` (on delete n)
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `created_by` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `file_path` | text | no |  |  |
| 5 | `read_path` | text | yes |  |  |
| 6 | `mime` | text | yes |  |  |
| 7 | `size_bytes` | bigint | yes |  |  |
| 8 | `file_hash` | text | yes |  |  |
| 9 | `status` | text | no | 'queued'::text |  |
| 10 | `attempts` | integer | no | 0 |  |
| 11 | `started_at` | timestamp with time zone | yes |  |  |
| 12 | `finished_at` | timestamp with time zone | yes |  |  |
| 13 | `ai` | jsonb | yes |  |  |
| 14 | `error` | text | yes |  |  |
| 15 | `model` | text | yes |  |  |
| 16 | `pick` | integer | no | 0 |  |
| 17 | `suggested_customer` | uuid | yes |  |  |
| 18 | `suggested_level` | text | yes |  |  |
| 19 | `outside_match` | jsonb | yes |  |  |
| 20 | `payment_id` | uuid | yes |  |  |
| 21 | `final` | jsonb | yes |  |  |
| 22 | `flags` | jsonb | no | '[]'::jsonb |  |
| 23 | `created_at` | timestamp with time zone | no | now() |  |
| 24 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.receivables_history`

> Open items that dropped off a Brains SOA snapshot (paid/closed). Kept for audit; not read by the app.

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `invoice_no` | text | yes |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `invoice_date` | date | yes |  |  |
| 6 | `due_date` | date | yes |  |  |
| 7 | `original_amount` | numeric | yes |  |  |
| 8 | `outstanding_amount` | numeric | yes |  |  |
| 9 | `status` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no |  |  |
| 11 | `last_reminder_day` | integer | yes |  |  |
| 12 | `last_reminder_at` | timestamp with time zone | yes |  |  |
| 13 | `verified` | boolean | no |  |  |
| 14 | `entry_type` | text | no |  |  |
| 15 | `source` | text | yes |  |  |
| 16 | `as_of` | date | yes |  |  |
| 17 | `details` | text | yes |  |  |
| 18 | `archived_at` | timestamp with time zone | no | now() |  |
| 19 | `archived_batch` | text | no |  |  |
| 20 | `archive_reason` | text | no |  |  |

## `private.reel_drive_job_tokens`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `job_id` · Unique: (token_hash)
- References: `job_id` → `public.reel_drive_jobs` (on delete c)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `job_id` | uuid | no |  |  |
| 2 | `token_hash` | text | no |  |  |
| 3 | `expires_at` | timestamp with time zone | no |  |  |

## `private.release_fn_backup`

> Backup copy kept before a data refresh or release (may hold customer, balance or cost data). Server-side only: RLS on, no policy, no browser grants. Archive candidate — the owner decides; never exposed to the auditor.

- Rows ≈ 10 · size 192 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `release, fn`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `release` | text | no |  |  |
| 2 | `fn` | text | no |  |  |
| 3 | `def` | text | no |  |  |
| 4 | `saved_at` | timestamp with time zone | no | now() |  |

## `private.request_approvers`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `salesperson_id`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `salesperson_id` | uuid | no |  |  |
| 2 | `label` | text | no |  |  |
| 3 | `added_at` | timestamp with time zone | no | now() |  |

## `private.rpl_batches`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (batch_no)
- Referenced by 2 tables: private.rpl_items, private.wr_packs
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `batch_no` | text | no |  |  |
| 3 | `supplier` | text | yes |  |  |
| 4 | `report_ref` | text | yes |  |  |
| 5 | `report_date` | date | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `status` | text | no | 'open'::text |  |
| 8 | `created_by` | uuid | yes |  |  |
| 9 | `created_by_name` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.rpl_items`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 40 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (batch_id, serial_norm)
- References: `batch_id` → `private.rpl_batches` (on delete a), `case_id` → `public.mnt_cases` (on delete n), `ds_unit_id` → `public.display_sample_units` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `batch_id` | uuid | no |  |  |
| 3 | `line_no` | integer | no |  |  |
| 4 | `serial_raw` | text | no |  |  |
| 5 | `serial_norm` | text | no |  |  |
| 6 | `case_id` | uuid | yes |  |  |
| 7 | `match_kind` | text | no | 'none'::text |  |
| 8 | `other_cases` | integer | no | 0 |  |
| 9 | `product_id` | uuid | yes |  |  |
| 10 | `state` | text | no | 'requested'::text |  |
| 11 | `condition` | text | yes |  |  |
| 12 | `reason` | text | yes |  |  |
| 13 | `note` | text | yes |  |  |
| 14 | `ds_unit_id` | uuid | yes |  |  |
| 15 | `moved_at` | timestamp with time zone | yes |  |  |
| 16 | `updated_by_name` | text | yes |  |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.rpl_log`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.rpl_log_id_seq'::regclass) |  |
| 2 | `batch_id` | uuid | yes |  |  |
| 3 | `item_id` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `detail` | jsonb | yes |  |  |
| 6 | `actor` | uuid | yes |  |  |
| 7 | `actor_name` | text | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `private.sales_adjustments_log`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.sales_adjustments_log_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `tbl` | text | no |  |  |
| 4 | `row_key` | text | no |  |  |
| 5 | `old_net_sales` | numeric | yes |  |  |
| 6 | `new_net_sales` | numeric | yes |  |  |
| 7 | `old_net_units` | numeric | yes |  |  |
| 8 | `new_net_units` | numeric | yes |  |  |
| 9 | `reason` | text | no |  |  |

## `private.shp_extra`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (awb)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `courier` | text | no |  |  |
| 3 | `awb` | text | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `receiver` | text | yes |  |  |
| 6 | `city` | text | yes |  |  |
| 7 | `branch` | text | no | 'RIYADH'::text |  |
| 8 | `note` | text | yes |  |  |
| 9 | `created_by` | uuid | yes |  |  |
| 10 | `created_by_name` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `private.shp_track`

> «حالة الشحنات»: latest state of each airway bill (any courier); written by shp_job (courier API) or shp_set_manual (release 20270403090000)

- Rows ≈ 86 · size 112 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `awb`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `awb` | text | no |  |  |
| 2 | `courier` | text | no |  |  |
| 3 | `status` | text | no | 'created'::text |  |
| 4 | `status_text` | text | yes |  |  |
| 5 | `location` | text | yes |  |  |
| 6 | `last_event_at` | timestamp with time zone | yes |  |  |
| 7 | `delivered_at` | timestamp with time zone | yes |  |  |
| 8 | `received_by` | text | yes |  |  |
| 9 | `delivered_by` | text | yes |  |  |
| 10 | `manual` | boolean | no | false |  |
| 11 | `manual_by` | uuid | yes |  |  |
| 12 | `manual_by_name` | text | yes |  |  |
| 13 | `manual_note` | text | yes |  |  |
| 14 | `not_found` | boolean | no | false |  |
| 15 | `checked_at` | timestamp with time zone | yes |  |  |
| 16 | `error` | text | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.shp_track_events`

- Rows ≈ 552 · size 312 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (awb, event_at, description)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.shp_track_events_id_seq'::regclass) |  |
| 2 | `awb` | text | no |  |  |
| 3 | `status` | text | no |  |  |
| 4 | `code` | text | yes |  |  |
| 5 | `description` | text | no |  |  |
| 6 | `location` | text | yes |  |  |
| 7 | `event_at` | timestamp with time zone | no |  |  |
| 8 | `manual` | boolean | no | false |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `private.si_bundle_pricing`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `bundle_id`
- References: `bundle_id` → `public.si_bundles` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `bundle_id` | uuid | no |  |  |
| 2 | `strategy` | text | yes |  |  |
| 3 | `proposed_price_vat` | numeric | yes |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `set_by` | text | yes |  |  |
| 6 | `set_at` | timestamp with time zone | no | now() |  |

## `private.si_bundle_pricing_log`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `bundle_id` | uuid | no |  |  |
| 3 | `strategy` | text | yes |  |  |
| 4 | `proposed_price_vat` | numeric | yes |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `set_by` | text | yes |  |  |
| 7 | `set_at` | timestamp with time zone | no | now() |  |

## `private.si_finance_viewers`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `salesperson_id`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 14 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `salesperson_id` | uuid | no |  |  |
| 2 | `label` | text | no |  |  |
| 3 | `added_at` | timestamp with time zone | no | now() |  |

## `private.si_finding_price`

- Rows ≈ 3 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `finding_id`
- References: `finding_id` → `public.si_findings` (on delete c)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `finding_id` | uuid | no |  |  |
| 2 | `observed_price` | numeric | no |  |  |
| 3 | `observed_currency` | text | yes |  |  |
| 4 | `observed_price_url` | text | no |  |  |
| 5 | `seen_on` | date | no |  |  |

## `private.si_job_log`

- Rows ≈ 403 · size 88 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `job` | text | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `result` | jsonb | yes |  |  |

## `private.si_notify_log`

- Rows ≈ 19 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `recipients` | jsonb | yes |  |  |

## `private.si_opportunity_finance`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `opportunity_id`
- References: `opportunity_id` → `public.si_opportunities` (on delete c)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `opportunity_id` | uuid | no |  |  |
| 2 | `target_landed_cost` | numeric | yes |  |  |
| 3 | `target_rrp_vat` | numeric | yes |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `set_by` | text | yes |  |  |
| 6 | `set_at` | timestamp with time zone | no | now() |  |

## `private.si_settings`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | no |  |  |

## `private.signup_allowlist`

- Rows ≈ 2 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `email`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `email` | text | no |  |  |
| 2 | `added_at` | timestamp with time zone | no | now() |  |
| 3 | `note` | text | yes |  |  |

## `private.smsa_jobs`

- Rows ≈ 0 · size 40 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 6
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `request_id` → `public.mnt_requests` (on delete a), `shipment_id` → `public.mnt_shipments` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `dedupe_key` | text | no |  |  |
| 3 | `request_id` | uuid | yes |  |  |
| 4 | `case_id` | uuid | yes |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `direction` | text | no |  |  |
| 7 | `origin` | text | no |  |  |
| 8 | `mode` | text | no |  |  |
| 9 | `party` | jsonb | no |  |  |
| 10 | `parcels` | integer | no | 1 |  |
| 11 | `weight_kg` | numeric | no |  |  |
| 12 | `status` | text | no | 'pending'::text |  |
| 13 | `shipment_id` | uuid | yes |  |  |
| 14 | `awb` | text | yes |  |  |
| 15 | `error` | text | yes |  |  |
| 16 | `created_by` | uuid | yes |  |  |
| 17 | `partner_user_id` | uuid | yes |  |  |
| 18 | `token_id` | uuid | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `finished_at` | timestamp with time zone | yes |  |  |

## `private.smsa_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | false |  |
| 3 | `mode` | text | no | 'production'::text |  |
| 4 | `portal_self_service` | text | no | 'off'::text |  |
| 5 | `pilot_customer_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 6 | `portal_daily_cap` | integer | no | 5 |  |
| 7 | `shipper_name` | text | no | 'Taqana'::text |  |
| 8 | `shipper_contact` | text | yes |  |  |
| 9 | `shipper_phone` | text | yes |  |  |
| 10 | `shipper_city` | text | no | 'Riyadh'::text |  |
| 11 | `shipper_district` | text | yes |  |  |
| 12 | `shipper_address1` | text | yes |  |  |
| 13 | `shipper_address2` | text | yes |  |  |
| 14 | `shipper_postal` | text | yes |  |  |
| 15 | `shipper_short_code` | text | yes |  |  |
| 16 | `default_weight_kg` | numeric | no | 1 |  |
| 17 | `declared_value` | numeric | no | 100 |  |
| 18 | `content_description` | text | no | 'Electronics — warranty / repair'::text |  |
| 19 | `service_code_outbound` | text | yes |  |  |
| 20 | `service_code_return` | text | yes |  |  |
| 21 | `last_test` | jsonb | yes |  |  |
| 22 | `last_test_at` | timestamp with time zone | yes |  |  |
| 23 | `updated_at` | timestamp with time zone | no | now() |  |
| 24 | `updated_by` | uuid | yes |  |  |

## `private.sn_corrections`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `unit_id` → `private.sn_units` (on delete a)
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.sn_corrections_id_seq'::regclass) |  |
| 2 | `unit_id` | uuid | no |  |  |
| 3 | `old_serial` | text | no |  |  |
| 4 | `new_serial` | text | no |  |  |
| 5 | `reason` | text | no |  |  |
| 6 | `by_user` | uuid | yes |  |  |
| 7 | `by_label` | text | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `private.sn_events`

- Rows ≈ 169 · size 120 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `unit_id` → `private.sn_units` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.sn_events_id_seq'::regclass) |  |
| 2 | `unit_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `actor_name` | text | yes |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `from_status` | text | yes |  |  |
| 8 | `to_status` | text | yes |  |  |
| 9 | `warehouse` | text | yes |  |  |
| 10 | `from_location` | text | yes |  |  |
| 11 | `to_location` | text | yes |  |  |
| 12 | `ref_kind` | text | yes |  |  |
| 13 | `ref_id` | uuid | yes |  |  |
| 14 | `ref_no` | text | yes |  |  |
| 15 | `session_id` | uuid | yes |  |  |
| 16 | `note` | text | yes |  |  |
| 17 | `data` | jsonb | no | '{}'::jsonb |  |

## `private.sn_exceptions`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (kind, dedupe_key)
- References: `unit_id` → `private.sn_units` (on delete a)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `dedupe_key` | text | no |  |  |
| 4 | `unit_id` | uuid | yes |  |  |
| 5 | `serial` | text | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `mnt_case_id` | uuid | yes |  |  |
| 8 | `session_id` | uuid | yes |  |  |
| 9 | `detail` | jsonb | no | '{}'::jsonb |  |
| 10 | `status` | text | no | 'open'::text |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `resolved_by` | uuid | yes |  |  |
| 13 | `resolved_label` | text | yes |  |  |
| 14 | `resolved_at` | timestamp with time zone | yes |  |  |
| 15 | `resolution_note` | text | yes |  |  |

## `private.sn_expected`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `session_id, brand_key, serial_key`
- References: `product_id` → `public.products` (on delete a), `session_id` → `private.sn_sessions` (on delete a), `unit_id` → `private.sn_units` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `session_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `brand_key` | text | no | ''::text |  |
| 4 | `serial` | text | no |  |  |
| 5 | `serial_key` | text | no |  |  |
| 6 | `source` | text | no |  |  |
| 7 | `unit_id` | uuid | yes |  |  |
| 8 | `location_code` | text | yes |  |  |
| 9 | `created_by` | uuid | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `private.sn_links`

- Rows ≈ 272 · size 192 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (source_ref)
- References: `new_unit_id` → `private.sn_units` (on delete a), `old_unit_id` → `private.sn_units` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `old_unit_id` | uuid | yes |  |  |
| 4 | `old_serial` | text | no |  |  |
| 5 | `new_unit_id` | uuid | yes |  |  |
| 6 | `new_serial` | text | yes |  |  |
| 7 | `mnt_case_id` | uuid | yes |  |  |
| 8 | `rma_id` | uuid | yes |  |  |
| 9 | `source_ref` | text | no |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `created_by` | uuid | yes |  |  |
| 12 | `created_label` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |

## `private.sn_patterns`

- Rows ≈ 0 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 7
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `scope` | text | no |  |  |
| 3 | `brand_key` | text | yes |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `prefix` | text | yes |  |  |
| 6 | `min_len` | integer | yes |  |  |
| 7 | `max_len` | integer | yes |  |  |
| 8 | `charset` | text | no | 'ANY'::text |  |
| 9 | `regex` | text | yes |  |  |
| 10 | `qr_rule` | text | yes |  |  |
| 11 | `status` | text | no | 'suggested'::text |  |
| 12 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 13 | `note` | text | yes |  |  |
| 14 | `created_by` | uuid | yes |  |  |
| 15 | `created_label` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `decided_by` | uuid | yes |  |  |
| 18 | `decided_label` | text | yes |  |  |
| 19 | `decided_at` | timestamp with time zone | yes |  |  |

## `private.sn_policy`

- Rows ≈ 91 · size 96 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `tracking` | text | no | 'NONE'::text |  |
| 3 | `scan_method` | text | no | 'BARCODE'::text |  |
| 4 | `allow_manual` | boolean | no | true |  |
| 5 | `note` | text | yes |  |  |
| 6 | `updated_by` | uuid | yes |  |  |
| 7 | `updated_label` | text | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.sn_rma`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (rma_no)
- Referenced by 1 tables: private.sn_rma_items
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `rma_no` | text | no |  |  |
| 3 | `supplier` | text | no |  |  |
| 4 | `status` | text | no | 'draft'::text |  |
| 5 | `note` | text | yes |  |  |
| 6 | `created_by` | uuid | yes |  |  |
| 7 | `created_label` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `sent_at` | timestamp with time zone | yes |  |  |
| 10 | `supplier_received_at` | timestamp with time zone | yes |  |  |
| 11 | `returned_at` | timestamp with time zone | yes |  |  |
| 12 | `closed_at` | timestamp with time zone | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.sn_rma_items`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (rma_id, unit_id)
- References: `replacement_unit_id` → `private.sn_units` (on delete a), `rma_id` → `private.sn_rma` (on delete a), `unit_id` → `private.sn_units` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `rma_id` | uuid | no |  |  |
| 3 | `unit_id` | uuid | no |  |  |
| 4 | `supplier_claim_id` | uuid | yes |  |  |
| 5 | `status_before` | text | yes |  |  |
| 6 | `outcome` | text | no | 'pending'::text |  |
| 7 | `replacement_unit_id` | uuid | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `decided_at` | timestamp with time zone | yes |  |  |

## `private.sn_scans`

- Rows ≈ 0 · size 40 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `session_id` → `private.sn_sessions` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.sn_scans_id_seq'::regclass) |  |
| 2 | `session_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `actor_label` | text | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `raw` | text | yes |  |  |
| 8 | `serial` | text | yes |  |  |
| 9 | `serial_key` | text | yes |  |  |
| 10 | `brand_key` | text | yes |  |  |
| 11 | `code` | text | no |  |  |
| 12 | `ok` | boolean | no |  |  |
| 13 | `voided` | boolean | no | false |  |
| 14 | `unit_id` | uuid | yes |  |  |
| 15 | `location_code` | text | yes |  |  |
| 16 | `input` | text | no | 'scanner'::text |  |
| 17 | `data` | jsonb | no | '{}'::jsonb |  |

## `private.sn_session_lines`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `session_id, product_id`
- References: `product_id` → `public.products` (on delete a), `session_id` → `private.sn_sessions` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `session_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `qty_expected` | numeric | yes |  |  |
| 4 | `location_code` | text | yes |  |  |

## `private.sn_sessions`

- Rows ≈ 0 · size 40 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (session_no)
- References: `parent_id` → `private.sn_sessions` (on delete a)
- Referenced by 6 tables: private.sn_expected, private.sn_scans, private.sn_session_lines, private.sn_sessions, private.sn_units
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `session_no` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `ref_kind` | text | no | 'manual'::text |  |
| 5 | `ref_id` | uuid | yes |  |  |
| 6 | `ref_no` | text | yes |  |  |
| 7 | `warehouse` | text | no |  |  |
| 8 | `parent_id` | uuid | yes |  |  |
| 9 | `customer_id` | uuid | yes |  |  |
| 10 | `status` | text | no | 'open'::text |  |
| 11 | `blind` | boolean | no | false |  |
| 12 | `opened_by` | uuid | yes |  |  |
| 13 | `opened_label` | text | yes |  |  |
| 14 | `opened_at` | timestamp with time zone | no | now() |  |
| 15 | `completed_by` | uuid | yes |  |  |
| 16 | `completed_label` | text | yes |  |  |
| 17 | `completed_at` | timestamp with time zone | yes |  |  |
| 18 | `close_reason` | text | yes |  |  |
| 19 | `result` | jsonb | yes |  |  |

## `private.sn_sync_state`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `last_run_at` | timestamp with time zone | yes |  |  |
| 3 | `last_cases_at` | timestamp with time zone | yes |  |  |
| 4 | `last_result` | jsonb | yes |  |  |

## `private.sn_units`

- Rows ≈ 168 · size 208 KB · RLS OFF · policies none (deny-by-default) · indexes 10 · triggers 2 · check constraints 5
- Primary key: `id`
- References: `pick_session_id` → `private.sn_sessions` (on delete a), `product_id` → `public.products` (on delete a), `receiving_session_id` → `private.sn_sessions` (on delete a)
- Referenced by 8 tables: private.sn_corrections, private.sn_events, private.sn_exceptions, private.sn_expected, private.sn_links, private.sn_rma_items
- Used by: 30 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `brand_key` | text | no | ''::text |  |
| 4 | `serial` | text | no |  |  |
| 5 | `serial_key` | text | no |  |  |
| 6 | `serial_match` | text | yes |  |  |
| 7 | `status` | text | no |  |  |
| 8 | `origin` | text | no |  |  |
| 9 | `warehouse` | text | yes |  |  |
| 10 | `location_code` | text | yes |  |  |
| 11 | `location_id` | uuid | yes |  |  |
| 12 | `receiving_session_id` | uuid | yes |  |  |
| 13 | `receiving_ref` | text | yes |  |  |
| 14 | `received_at` | timestamp with time zone | yes |  |  |
| 15 | `supplier` | text | yes |  |  |
| 16 | `reserved_ref` | text | yes |  |  |
| 17 | `wave_ref` | text | yes |  |  |
| 18 | `pick_session_id` | uuid | yes |  |  |
| 19 | `picked_at` | timestamp with time zone | yes |  |  |
| 20 | `order_id` | uuid | yes |  |  |
| 21 | `customer_id` | uuid | yes |  |  |
| 22 | `salesperson_id` | uuid | yes |  |  |
| 23 | `invoice_no` | text | yes |  |  |
| 24 | `packed_at` | timestamp with time zone | yes |  |  |
| 25 | `dispatched_at` | timestamp with time zone | yes |  |  |
| 26 | `delivered_at` | timestamp with time zone | yes |  |  |
| 27 | `return_ref` | text | yes |  |  |
| 28 | `mnt_case_id` | uuid | yes |  |  |
| 29 | `rma_id` | uuid | yes |  |  |
| 30 | `status_reason` | text | yes |  |  |
| 31 | `created_by` | uuid | yes |  |  |
| 32 | `created_at` | timestamp with time zone | no | now() |  |
| 33 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.soa_ledger`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 4240 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (account_code, line_no)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.soa_ledger_id_seq'::regclass) |  |
| 2 | `account_code` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `line_no` | integer | no |  |  |
| 5 | `doc_date` | date | no |  |  |
| 6 | `doc_no` | text | yes |  |  |
| 7 | `doc_type` | text | no |  |  |
| 8 | `details` | text | yes |  |  |
| 9 | `due_date` | date | yes |  |  |
| 10 | `debit` | numeric | no | 0 |  |
| 11 | `credit` | numeric | no | 0 |  |
| 12 | `brains_balance` | numeric | yes |  |  |
| 13 | `batch` | text | no |  |  |
| 14 | `as_of` | date | no |  |  |
| 15 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.soa_stage`

- Rows ≈ 0 · size 96 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `batch, chunk`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `batch` | text | no |  |  |
| 2 | `chunk` | integer | no |  |  |
| 3 | `payload` | jsonb | no |  |  |
| 4 | `loaded_at` | timestamp with time zone | no | now() |  |

## `private.sol_alerts`

- Rows ≈ 2 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `link_id, kind, scope, window_key`
- References: `link_id` → `public.sol_links` (on delete c)
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `link_id` | uuid | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `scope` | text | no | ''::text |  |
| 4 | `window_key` | text | no |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `private.sol_link_tokens`

- Rows ≈ 3 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `link_id`
- References: `link_id` → `public.sol_links` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `link_id` | uuid | no |  |  |
| 2 | `token` | text | no |  |  |

## `private.sol_rate`

- Rows ≈ 5 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key, bucket`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `bucket` | timestamp with time zone | no |  |  |
| 3 | `n` | integer | no | 0 |  |

## `private.sol_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `contact_phone` | text | yes |  |  |
| 3 | `verified_hours` | integer | no | 12 |  |
| 4 | `open_per_hour` | integer | no | 240 |  |
| 5 | `track_per_hour` | integer | no | 900 |  |
| 6 | `submit_per_hour` | integer | no | 12 |  |
| 7 | `otp_per_hour` | integer | no | 6 |  |
| 8 | `max_links_per_cust` | integer | no | 30 |  |
| 9 | `followup_open_hours` | integer | no | 24 |  |
| 10 | `abandon_hours` | integer | no | 6 |  |
| 11 | `repeat_view_sessions` | integer | no | 3 |  |

## `private.sol_verified`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `token_hash`
- References: `link_id` → `public.sol_links` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `token_hash` | bytea | no |  |  |
| 2 | `link_id` | uuid | no |  |  |
| 3 | `otp_id` | uuid | yes |  |  |
| 4 | `expires_at` | timestamp with time zone | no |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `private.sr_checks`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `request_id`
- References: `submission_id` → `public.sr_submissions` (on delete c)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `request_id` | bigint | no |  |  |
| 2 | `submission_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |
| 6 | `processed_at` | timestamp with time zone | yes |  |  |

## `private.stock_mail_runs`

- Rows ≈ 35 · size 104 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `slot` | timestamp with time zone | yes |  |  |
| 4 | `attempt` | integer | no | 1 |  |
| 5 | `status` | text | no | 'queued'::text |  |
| 6 | `recipients` | _text[] | no |  |  |
| 7 | `requested_by` | uuid | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `finished_at` | timestamp with time zone | yes |  |  |
| 10 | `items` | integer | yes |  |  |
| 11 | `total_qty` | numeric | yes |  |  |
| 12 | `file_name` | text | yes |  |  |
| 13 | `file_bytes` | integer | yes |  |  |
| 14 | `error` | text | yes |  |  |
| 15 | `link_url` | text | yes |  |  |
| 16 | `link_expires` | timestamp with time zone | yes |  |  |
| 17 | `mailed_at` | timestamp with time zone | yes |  |  |
| 18 | `mail_id` | text | yes |  |  |

## `private.stock_mail_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `recipients` | _text[] | no | '{}'::text[] |  |
| 4 | `send_time` | time without time zone | no | '23:55:00'::time without time zone |  |
| 5 | `sender_email` | text | no | '[email redacted]'::text |  |
| 6 | `sender_name` | text | no | 'Techana Stock'::text |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_by` | uuid | yes |  |  |

## `private.transfer_reco_items`

- Rows ≈ 1096 · size 480 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `snapshot_date` | date | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `sku` | text | no |  |  |
| 5 | `barcode` | text | yes |  |  |
| 6 | `name` | text | no |  |  |
| 7 | `brand` | text | no |  |  |
| 8 | `price` | numeric | no |  |  |
| 9 | `price_src` | text | no |  |  |
| 10 | `ryd` | numeric | no |  |  |
| 11 | `res` | numeric | no |  |  |
| 12 | `avail` | numeric | no |  |  |
| 13 | `jed` | numeric | no |  |  |
| 14 | `q90` | numeric | no |  |  |
| 15 | `q30` | numeric | no |  |  |
| 16 | `daily` | double precision | no |  |  |
| 17 | `serial` | text | no |  |  |
| 18 | `val` | numeric | no |  |  |
| 19 | `tier` | text | no |  |  |
| 20 | `cons_qty` | integer | no |  |  |
| 21 | `cons_why` | text | no |  |  |
| 22 | `large_qty` | integer | no |  |  |
| 23 | `large_why` | text | no |  |  |

## `private.transfer_reco_mail`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `recipients` | _text[] | no |  |  |
| 3 | `status` | text | no | 'waiting'::text |  |
| 4 | `attempts` | integer | no | 0 |  |
| 5 | `last_kick` | timestamp with time zone | yes |  |  |
| 6 | `built_at` | timestamp with time zone | yes |  |  |
| 7 | `file_path` | text | yes |  |  |
| 8 | `file_name` | text | yes |  |  |
| 9 | `file_bytes` | integer | yes |  |  |
| 10 | `file_check` | jsonb | yes |  |  |
| 11 | `sent_at` | timestamp with time zone | yes |  |  |
| 12 | `error` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_access`

- Rows ≈ 1 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 3
- Primary key: `user_id`
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `user_id` | uuid | no |  |  |
| 2 | `kind` | text | no | 'delegate'::text |  |
| 3 | `enabled` | boolean | no | false |  |
| 4 | `note` | text | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_audit`

- Rows ≈ 7 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wa_ai_audit_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `user_id` | uuid | yes |  |  |
| 4 | `actor` | text | no |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `allowed` | boolean | no |  |  |
| 7 | `contact_id` | uuid | yes |  |  |
| 8 | `campaign_id` | uuid | yes |  |  |
| 9 | `detail` | jsonb | no | '{}'::jsonb |  |

## `private.wa_ai_campaigns`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 9
- Primary key: `id`
- Referenced by 1 tables: private.wa_ai_recipients
- Used by: 14 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `title` | text | no |  |  |
| 4 | `status` | text | no | 'draft'::text |  |
| 5 | `category` | text | no |  |  |
| 6 | `template_name` | text | yes |  |  |
| 7 | `message_original` | text | yes |  |  |
| 8 | `message_final` | text | no |  |  |
| 9 | `params` | jsonb | no | '{}'::jsonb |  |
| 10 | `warnings` | jsonb | no | '[]'::jsonb |  |
| 11 | `approved_hash` | text | yes |  |  |
| 12 | `approved_at` | timestamp with time zone | yes |  |  |
| 13 | `approved_by` | uuid | yes |  |  |
| 14 | `approval_expires_at` | timestamp with time zone | yes |  |  |
| 15 | `created_by` | text | no | 'dashboard'::text |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_contacts`

- Rows ≈ 0 · size 56 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 10
- Primary key: `id` · Unique: (wa_id)
- References: `customer_id` → `public.customers` (on delete n)
- Referenced by 5 tables: private.wa_ai_facts, private.wa_ai_followups, private.wa_ai_messages, private.wa_ai_recipients, private.wa_ai_signals
- Used by: 29 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `wa_id` | text | no |  |  |
| 3 | `contact_name` | text | yes |  |  |
| 4 | `tag` | text | yes |  |  |
| 5 | `source` | text | no |  |  |
| 6 | `status` | text | no | 'eligible'::text |  |
| 7 | `removed_reason` | text | yes |  |  |
| 8 | `ai_enabled` | boolean | no | true |  |
| 9 | `customer_id` | uuid | yes |  |  |
| 10 | `match_method` | text | yes |  |  |
| 11 | `match_verified_at` | timestamp with time zone | yes |  |  |
| 12 | `statement_ok` | boolean | no | false |  |
| 13 | `marketing_ok` | boolean | no | false |  |
| 14 | `opted_out_at` | timestamp with time zone | yes |  |  |
| 15 | `priority` | text | no | 'normal'::text |  |
| 16 | `last_verified_at` | timestamp with time zone | no | now() |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_dropped`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `day, kind`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `n` | bigint | no | 0 |  |

## `private.wa_ai_facts`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `contact_id` → `private.wa_ai_contacts` (on delete c), `message_id` → `private.wa_ai_messages` (on delete n)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `contact_id` | uuid | no |  |  |
| 3 | `fact` | text | no |  |  |
| 4 | `message_id` | uuid | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_followups`

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 5 · triggers 0 · check constraints 6
- Primary key: `id` · Unique: (signal_id)
- References: `contact_id` → `private.wa_ai_contacts` (on delete c), `customer_id` → `public.customers` (on delete n), `message_id` → `private.wa_ai_messages` (on delete n), `signal_id` → `private.wa_ai_signals` (on delete c)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `contact_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `signal_id` | uuid | yes |  |  |
| 5 | `message_id` | uuid | yes |  |  |
| 6 | `source` | text | no |  |  |
| 7 | `promised_date` | date | yes |  |  |
| 8 | `amount` | numeric | yes |  |  |
| 9 | `said_at` | timestamp with time zone | no | now() |  |
| 10 | `due_at` | timestamp with time zone | no |  |  |
| 11 | `basis` | jsonb | no | '{}'::jsonb |  |
| 12 | `said_paid` | boolean | no | false |  |
| 13 | `status` | text | no | 'scheduled'::text |  |
| 14 | `closed_reason` | text | yes |  |  |
| 15 | `notified_at` | timestamp with time zone | yes |  |  |
| 16 | `snoozed` | integer | no | 0 |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_messages`

- Rows ≈ 0 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 9
- Primary key: `id` · Unique: (wa_message_id)
- References: `contact_id` → `private.wa_ai_contacts` (on delete c)
- Referenced by 3 tables: private.wa_ai_facts, private.wa_ai_followups, private.wa_ai_signals
- Used by: 18 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `contact_id` | uuid | no |  |  |
| 3 | `wa_message_id` | text | no |  |  |
| 4 | `direction` | text | no |  |  |
| 5 | `origin` | text | no |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `body` | text | yes |  |  |
| 8 | `media_id` | text | yes |  |  |
| 9 | `media_path` | text | yes |  |  |
| 10 | `media_mime` | text | yes |  |  |
| 11 | `media_status` | text | no | 'none'::text |  |
| 12 | `transcript` | text | yes |  |  |
| 13 | `transcript_status` | text | no | 'none'::text |  |
| 14 | `style_ok` | boolean | no | false |  |
| 15 | `sent_at` | timestamp with time zone | no |  |  |
| 16 | `received_at` | timestamp with time zone | no | now() |  |
| 17 | `handled_at` | timestamp with time zone | yes |  |  |

## `private.wa_ai_recipients`

- Rows ≈ 0 · size 80 KB · RLS on · policies none (deny-by-default) · indexes 4 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (campaign_id, contact_id), (provider_message_id)
- References: `campaign_id` → `private.wa_ai_campaigns` (on delete c), `contact_id` → `private.wa_ai_contacts` (on delete a), `customer_id` → `public.customers` (on delete n)
- Used by: 14 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `campaign_id` | uuid | no |  |  |
| 3 | `contact_id` | uuid | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `body` | text | no |  |  |
| 6 | `attachment` | jsonb | yes |  |  |
| 7 | `file_path` | text | yes |  |  |
| 8 | `file_sha256` | text | yes |  |  |
| 9 | `status` | text | no | 'ready'::text |  |
| 10 | `exclusion_reason` | text | yes |  |  |
| 11 | `provider_message_id` | text | yes |  |  |
| 12 | `error_code` | text | yes |  |  |
| 13 | `error_text` | text | yes |  |  |
| 14 | `attempts` | integer | no | 0 |  |
| 15 | `status_at` | timestamp with time zone | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |

## `private.wa_ai_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 14
- Primary key: `id`
- Used by: 12 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `connection_status` | text | no | 'not_connected'::text |  |
| 3 | `connection_method` | text | yes |  |  |
| 4 | `phone_number_id` | text | yes |  |  |
| 5 | `waba_id` | text | yes |  |  |
| 6 | `display_phone` | text | yes |  |  |
| 7 | `connected_at` | timestamp with time zone | yes |  |  |
| 8 | `last_webhook_at` | timestamp with time zone | yes |  |  |
| 9 | `disconnect_reason` | text | yes |  |  |
| 10 | `history_import_enabled` | boolean | no | false |  |
| 11 | `sending_enabled` | boolean | no | false |  |
| 12 | `ai_processing` | text | no | 'rules'::text |  |
| 13 | `transcription` | text | no | 'off'::text |  |
| 14 | `approval_minutes` | integer | no | 30 |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |
| 16 | `meta_app_id` | text | yes |  |  |
| 17 | `meta_config_id` | text | yes |  |  |
| 18 | `business_id` | text | yes |  |  |
| 19 | `contacts_sync_status` | text | yes |  |  |
| 20 | `contacts_sync_at` | timestamp with time zone | yes |  |  |
| 21 | `connect_error` | text | yes |  |  |

## `private.wa_ai_signals`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 1 · check constraints 6
- Primary key: `id` · Unique: (message_id, kind)
- References: `contact_id` → `private.wa_ai_contacts` (on delete c), `message_id` → `private.wa_ai_messages` (on delete c)
- Referenced by 1 tables: private.wa_ai_followups
- Used by: 9 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `message_id` | uuid | no |  |  |
| 3 | `contact_id` | uuid | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `items` | jsonb | no | '[]'::jsonb |  |
| 6 | `amount` | numeric | yes |  |  |
| 7 | `promised_date` | date | yes |  |  |
| 8 | `date_text` | text | yes |  |  |
| 9 | `evidence` | text | yes |  |  |
| 10 | `confidence` | text | no | 'medium'::text |  |
| 11 | `status` | text | no | 'open'::text |  |
| 12 | `reminder_id` | uuid | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wl_balances`

- Rows ≈ 860 · size 360 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `location_id, product_id`
- References: `location_id` → `private.wl_locations` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 29 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `location_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `qty` | numeric | no | 0 |  |
| 4 | `verified` | boolean | no | true |  |
| 5 | `legacy_qty` | numeric | yes |  |  |
| 6 | `source_import` | uuid | yes |  |  |
| 7 | `counted_at` | timestamp with time zone | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wl_count_lines`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (count_id, product_id)
- References: `count_id` → `private.wl_counts` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `expected` | numeric | yes |  |  |
| 5 | `counted` | numeric | no |  |  |
| 6 | `diff` | numeric | yes |  |  |
| 7 | `was_verified` | boolean | no |  |  |
| 8 | `status` | text | no |  |  |
| 9 | `decided_by` | uuid | yes |  |  |
| 10 | `decided_label` | text | yes |  |  |
| 11 | `decided_at` | timestamp with time zone | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `move_id` | bigint | yes |  |  |

## `private.wl_counts`

- Rows ≈ 59 · size 136 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (count_no), (submit_idem)
- References: `location_id` → `private.wl_locations` (on delete a)
- Referenced by 1 tables: private.wl_count_lines
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_no` | text | no | ('LC-'::text // lpad((nextval('private.wl_count_seq'::regcla |  |
| 3 | `location_id` | uuid | no |  |  |
| 4 | `kind` | text | no | 'cycle'::text |  |
| 5 | `blind` | boolean | no | true |  |
| 6 | `status` | text | no | 'open'::text |  |
| 7 | `note` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `created_by` | uuid | yes | auth.uid() |  |
| 10 | `created_label` | text | yes |  |  |
| 11 | `submitted_at` | timestamp with time zone | yes |  |  |
| 12 | `submitted_by` | uuid | yes |  |  |
| 13 | `submitted_label` | text | yes |  |  |
| 14 | `submit_idem` | text | yes |  |  |

## `private.wl_errors`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wl_errors_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `source` | text | no |  |  |
| 4 | `message` | text | yes |  |  |
| 5 | `data` | jsonb | yes |  |  |

## `private.wl_import_rows`

- Rows ≈ 1352 · size 2432 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (import_id, sheet, row_no)
- References: `import_id` → `private.wl_imports` (on delete a), `location_id` → `private.wl_locations` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 8 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wl_import_rows_id_seq'::regclass) |  |
| 2 | `import_id` | uuid | no |  |  |
| 3 | `sheet` | text | no |  |  |
| 4 | `row_no` | integer | no |  |  |
| 5 | `brand` | text | yes |  |  |
| 6 | `raw_barcode` | text | yes |  |  |
| 7 | `barcode` | text | yes |  |  |
| 8 | `barcode_note` | text | yes |  |  |
| 9 | `legacy_location` | text | yes |  |  |
| 10 | `legacy_qty` | numeric | yes |  |  |
| 11 | `legacy_qty_raw` | text | yes |  |  |
| 12 | `legacy_returns` | text | yes |  |  |
| 13 | `extra` | text | yes |  |  |
| 14 | `dated` | jsonb | yes |  |  |
| 15 | `product_id` | uuid | yes |  |  |
| 16 | `match_level` | text | yes |  |  |
| 17 | `location_id` | uuid | yes |  |  |
| 18 | `status` | text | no | 'new'::text |  |
| 19 | `note` | text | yes |  |  |
| 20 | `committed_at` | timestamp with time zone | yes |  |  |

## `private.wl_imports`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Referenced by 1 tables: private.wl_import_rows
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `name` | text | no |  |  |
| 3 | `file_name` | text | yes |  |  |
| 4 | `file_sha256` | text | yes |  |  |
| 5 | `source_note` | text | yes |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |
| 7 | `status` | text | no | 'preview'::text |  |
| 8 | `committed_at` | timestamp with time zone | yes |  |  |
| 9 | `committed_rows` | integer | no | 0 |  |
| 10 | `summary` | jsonb | yes |  |  |

## `private.wl_issues`

- Rows ≈ 0 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `location_id` → `private.wl_locations` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `status` | text | no | 'open'::text |  |
| 4 | `location_id` | uuid | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `order_id` | uuid | yes |  |  |
| 7 | `pick_id` | uuid | yes |  |  |
| 8 | `count_line_id` | uuid | yes |  |  |
| 9 | `qty` | numeric | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `reported_by` | uuid | yes | auth.uid() |  |
| 12 | `reported_label` | text | yes |  |  |
| 13 | `reported_at` | timestamp with time zone | no | now() |  |
| 14 | `resolved_by` | uuid | yes |  |  |
| 15 | `resolved_label` | text | yes |  |  |
| 16 | `resolved_at` | timestamp with time zone | yes |  |  |
| 17 | `resolution` | text | yes |  |  |
| 18 | `resolution_note` | text | yes |  |  |

## `private.wl_legacy_map`

- Rows ≈ 91 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `label`
- References: `location_id` → `private.wl_locations` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `label` | text | no |  |  |
| 2 | `normalized` | text | yes |  |  |
| 3 | `suggested_code` | text | yes |  |  |
| 4 | `suggested_short` | text | yes |  |  |
| 5 | `zone` | text | yes |  |  |
| 6 | `rack` | text | yes |  |  |
| 7 | `bin` | text | yes |  |  |
| 8 | `notes` | text | yes |  |  |
| 9 | `confidence` | text | no |  |  |
| 10 | `status` | text | no |  |  |
| 11 | `reason` | text | yes |  |  |
| 12 | `location_id` | uuid | yes |  |  |
| 13 | `decided_by` | uuid | yes |  |  |
| 14 | `decided_label` | text | yes |  |  |
| 15 | `decided_at` | timestamp with time zone | yes |  |  |

## `private.wl_locations`

- Rows ≈ 64 · size 104 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 6
- Primary key: `id` · Unique: (code), (warehouse, short_code)
- Referenced by 10 tables: private.cc_lines, private.ma_scans, private.wl_balances, private.wl_counts, private.wl_import_rows, private.wl_issues, private.wl_legacy_map, private.wl_moves, private.wl_picks
- Used by: 41 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `warehouse` | text | no | 'RIYADH'::text |  |
| 3 | `code` | text | no |  |  |
| 4 | `short_code` | text | no |  |  |
| 5 | `zone` | text | yes |  |  |
| 6 | `rack` | text | yes |  |  |
| 7 | `shelf` | text | yes |  |  |
| 8 | `bin` | text | yes |  |  |
| 9 | `display_name` | text | yes |  |  |
| 10 | `loc_type` | text | no | 'PICK'::text |  |
| 11 | `active` | boolean | no | true |  |
| 12 | `pick_priority` | integer | no | 100 |  |
| 13 | `seq` | integer | no | 1000 |  |
| 14 | `fast_pick` | boolean | no | false |  |
| 15 | `is_system` | boolean | no | false |  |
| 16 | `legacy_label` | text | yes |  |  |
| 17 | `notes` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `created_by` | uuid | yes | auth.uid() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wl_moves`

- Rows ≈ 860 · size 1064 KB · RLS OFF · policies none (deny-by-default) · indexes 5 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (idem)
- References: `from_location` → `private.wl_locations` (on delete a), `product_id` → `public.products` (on delete a), `reverses` → `private.wl_moves` (on delete a), `to_location` → `private.wl_locations` (on delete a)
- Referenced by 1 tables: private.wl_moves
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wl_moves_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes | auth.uid() |  |
| 4 | `actor_label` | text | yes |  |  |
| 5 | `move_type` | text | no |  |  |
| 6 | `product_id` | uuid | no |  |  |
| 7 | `barcode` | text | yes |  |  |
| 8 | `qty` | numeric | no |  |  |
| 9 | `from_location` | uuid | yes |  |  |
| 10 | `to_location` | uuid | yes |  |  |
| 11 | `order_id` | uuid | yes |  |  |
| 12 | `pick_id` | uuid | yes |  |  |
| 13 | `count_id` | uuid | yes |  |  |
| 14 | `import_id` | uuid | yes |  |  |
| 15 | `return_item_id` | uuid | yes |  |  |
| 16 | `reverses` | bigint | yes |  |  |
| 17 | `ref` | text | yes |  |  |
| 18 | `note` | text | yes |  |  |
| 19 | `idem` | text | yes |  |  |

## `private.wl_picks`

- Rows ≈ 0 · size 40 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `location_id` → `private.wl_locations` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `line_id` | uuid | yes |  |  |
| 4 | `product_id` | uuid | no |  |  |
| 5 | `location_id` | uuid | yes |  |  |
| 6 | `qty_planned` | numeric | no | 0 |  |
| 7 | `qty_picked` | numeric | no | 0 |  |
| 8 | `status` | text | no | 'open'::text |  |
| 9 | `problem` | text | yes |  |  |
| 10 | `dispatched_at` | timestamp with time zone | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wl_staff`

- Rows ≈ 1 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (auth_user_id, warehouse)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `auth_user_id` | uuid | no |  |  |
| 3 | `warehouse` | text | no | 'RIYADH'::text |  |
| 4 | `role` | text | no | 'operator'::text |  |
| 5 | `active` | boolean | no | true |  |
| 6 | `note` | text | yes |  |  |
| 7 | `added_by` | uuid | yes | auth.uid() |  |
| 8 | `added_at` | timestamp with time zone | no | now() |  |

## `private.wl_unknown_answers`

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `item_key`
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_key` | text | no |  |  |
| 2 | `action` | text | no |  |  |
| 3 | `product_name` | text | yes |  |  |
| 4 | `item_code` | text | yes |  |  |
| 5 | `correct_barcode` | text | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `answered_by` | uuid | yes | auth.uid() |  |
| 8 | `answered_label` | text | yes |  |  |
| 9 | `answered_at` | timestamp with time zone | no | now() |  |

## `private.wl_wh_answers`

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `item_key`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_key` | text | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `location_text` | text | yes |  |  |
| 4 | `answer` | text | yes |  |  |
| 5 | `units_per_carton` | integer | yes |  |  |
| 6 | `carton_barcode` | text | yes |  |  |
| 7 | `serial_label` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `answered_by` | uuid | yes | auth.uid() |  |
| 10 | `answered_label` | text | yes |  |  |
| 11 | `answered_at` | timestamp with time zone | no | now() |  |
| 12 | `applied_at` | timestamp with time zone | yes |  |  |
| 13 | `applied_label` | text | yes |  |  |
| 14 | `applied_location` | text | yes |  |  |

## `private.wr_items`

> Claimable maintenance cases in a claim pack. Only through public.wr_* functions.

- Rows ≈ 1063 · size 728 KB · RLS on · policies none (deny-by-default) · indexes 5 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (pack_id, case_id)
- References: `case_id` → `public.mnt_cases` (on delete n), `pack_id` → `private.wr_packs` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `pack_id` | uuid | no |  |  |
| 3 | `line_no` | integer | no |  |  |
| 4 | `case_id` | uuid | yes |  |  |
| 5 | `case_no` | text | yes |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `model` | text | yes |  |  |
| 9 | `serial` | text | yes |  |  |
| 10 | `serial_norm` | text | yes |  |  |
| 11 | `qty` | integer | no | 1 |  |
| 12 | `received_on` | date | yes |  |  |
| 13 | `issue` | text | yes |  |  |
| 14 | `issue_ar` | text | yes |  |  |
| 15 | `media_file` | text | yes |  |  |
| 16 | `media_link` | text | yes |  |  |
| 17 | `replacement_serial` | text | yes |  |  |
| 18 | `prior_claim_no` | text | yes |  |  |
| 19 | `flags` | _text[] | no | '{}'::text[] |  |
| 20 | `est_unit_price` | numeric | yes |  |  |
| 21 | `state` | text | no | 'included'::text |  |
| 22 | `sent_on` | date | yes |  |  |
| 23 | `decision_note` | text | yes |  |  |
| 24 | `decided_at` | timestamp with time zone | yes |  |  |
| 25 | `decided_by_name` | text | yes |  |  |
| 26 | `updated_by_name` | text | yes |  |  |
| 27 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wr_log`

> Who did what on a claim pack.

- Rows ≈ 28 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wr_log_id_seq'::regclass) |  |
| 2 | `pack_id` | uuid | yes |  |  |
| 3 | `item_id` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `detail` | jsonb | yes |  |  |
| 6 | `actor` | uuid | yes |  |  |
| 7 | `actor_name` | text | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `private.wr_packs`

> Supplier warranty claim packs (one per brand per month). Only through public.wr_* functions (private.rpl_can gate).

- Rows ≈ 14 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (pack_no)
- References: `collection_batch_id` → `private.rpl_batches` (on delete a)
- Referenced by 2 tables: private.wr_items, private.wr_recoveries
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `pack_no` | text | no |  |  |
| 3 | `supplier` | text | no |  |  |
| 4 | `supplier_key` | text | no |  |  |
| 5 | `period` | date | no |  |  |
| 6 | `status` | text | no | 'draft'::text |  |
| 7 | `note` | text | yes |  |  |
| 8 | `sent_on` | date | yes |  |  |
| 9 | `sent_channel` | text | yes |  |  |
| 10 | `sent_by_name` | text | yes |  |  |
| 11 | `cancel_reason` | text | yes |  |  |
| 12 | `collection_batch_id` | uuid | yes |  |  |
| 13 | `auto_created` | boolean | no | false |  |
| 14 | `created_by` | uuid | yes |  |  |
| 15 | `created_by_name` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wr_recoveries`

> What a supplier paid back for a claim pack (credit note, units, cash, offset). Void, never delete.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `pack_id` → `private.wr_packs` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `pack_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `amount_sar` | numeric | no | 0 |  |
| 5 | `qty` | integer | yes |  |  |
| 6 | `reference` | text | yes |  |  |
| 7 | `received_on` | date | no |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `recorded_by` | uuid | yes |  |  |
| 10 | `recorded_by_name` | text | yes |  |  |
| 11 | `recorded_at` | timestamp with time zone | no | now() |  |
| 12 | `voided_at` | timestamp with time zone | yes |  |  |
| 13 | `voided_by_name` | text | yes |  |  |
| 14 | `void_reason` | text | yes |  |  |

## `private.wtb_abdullah_added`

- Rows ≈ 12 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `kind` | text | no |  |  |
| 2 | `id` | uuid | no |  |  |

## `private.wtb_abdullah_backup`

- Rows ≈ 11 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `branch_id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `lat` | numeric | yes |  |  |
| 3 | `lng` | numeric | yes |  |  |
| 4 | `location_source` | text | yes |  |  |
| 5 | `maps_url` | text | yes |  |  |
| 6 | `offers_install` | boolean | yes |  |  |
| 7 | `saved_at` | timestamp with time zone | no | now() |  |

## `private.wtb_advertisers`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (code)
- References: `campaign_id` → `private.wtb_campaigns` (on delete a)
- Referenced by 2 tables: private.wtb_events, private.wtb_sales
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `display_name` | text | no |  |  |
| 4 | `platform` | text | no | 'other'::text |  |
| 5 | `campaign_id` | uuid | no |  |  |
| 6 | `status` | text | no | 'active'::text |  |
| 7 | `note` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `created_by` | uuid | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wtb_audit`

- Rows ≈ 653 · size 784 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wtb_audit_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `actor_name` | text | yes |  |  |
| 5 | `entity` | text | no |  |  |
| 6 | `entity_id` | text | yes |  |  |
| 7 | `action` | text | no |  |  |
| 8 | `data` | jsonb | yes |  |  |

## `private.wtb_auto_customers`

- Rows ≈ 29 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c), `page_id` → `private.wtb_pages` (on delete c), `store_id` → `private.wtb_stores` (on delete n)
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `page_id` | uuid | no |  |  |
| 3 | `state` | text | no | 'new'::text |  |
| 4 | `models` | _uuid[] | no | '{}'::uuid[] |  |
| 5 | `first_doc` | date | yes |  |  |
| 6 | `last_doc` | date | yes |  |  |
| 7 | `branches` | integer | no | 0 |  |
| 8 | `store_id` | uuid | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `alerted_at` | timestamp with time zone | yes |  |  |
| 11 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wtb_auto_runs`

- Rows ≈ 27 · size 96 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wtb_auto_runs_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `trigger` | text | no |  |  |
| 4 | `buyers` | integer | no | 0 |  |
| 5 | `new_buyers` | integer | no | 0 |  |
| 6 | `queued` | integer | no | 0 |  |
| 7 | `added_branches` | integer | no | 0 |  |
| 8 | `added_stores` | integer | no | 0 |  |
| 9 | `models_linked` | integer | no | 0 |  |
| 10 | `waiting` | integer | no | 0 |  |
| 11 | `unresolved` | integer | no | 0 |  |
| 12 | `alerted` | boolean | no | false |  |
| 13 | `details` | jsonb | no | '[]'::jsonb |  |
| 14 | `error` | text | yes |  |  |

## `private.wtb_boost2_backup`

- Rows ≈ 42 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `branch_id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `expires_at` | timestamp with time zone | no |  |  |

## `private.wtb_boost_backup`

- Rows ≈ 40 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `branch_id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `expires_at` | timestamp with time zone | no |  |  |

## `private.wtb_branch_models`

- Rows ≈ 289 · size 168 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 2
- Primary key: `branch_id, product_id`
- References: `branch_id` → `private.wtb_branches` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `installs` | boolean | no | false |  |
| 4 | `availability` | text | no | 'unknown'::text |  |
| 5 | `confirmed_at` | timestamp with time zone | yes |  |  |
| 6 | `confirmed_by` | uuid | yes |  |  |
| 7 | `confirmed_by_name` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wtb_branches`

- Rows ≈ 80 · size 152 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 19
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `partner_branch_id` → `public.partner_branches` (on delete a)
- Referenced by 4 tables: private.wtb_branch_models, private.wtb_events, private.wtb_google_info, private.wtb_sales
- Used by: 17 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `partner_branch_id` | uuid | yes |  |  |
| 4 | `display_name` | text | no |  |  |
| 5 | `branch_name` | text | yes |  |  |
| 6 | `logo_url` | text | yes |  |  |
| 7 | `photo_url` | text | yes |  |  |
| 8 | `city` | text | no |  |  |
| 9 | `district` | text | yes |  |  |
| 10 | `address` | text | yes |  |  |
| 11 | `lat` | numeric | yes |  |  |
| 12 | `lng` | numeric | yes |  |  |
| 13 | `location_source` | text | yes |  |  |
| 14 | `maps_url` | text | yes |  |  |
| 15 | `phone` | text | yes |  |  |
| 16 | `whatsapp` | text | yes |  |  |
| 17 | `hours_text` | text | yes |  |  |
| 18 | `offers_install` | boolean | no | false |  |
| 19 | `install_note` | text | yes |  |  |
| 20 | `relation` | text | no | 'trading'::text |  |
| 21 | `published` | boolean | no | false |  |
| 22 | `active` | boolean | no | true |  |
| 23 | `is_test` | boolean | no | false |  |
| 24 | `internal_note` | text | yes |  |  |
| 25 | `created_at` | timestamp with time zone | no | now() |  |
| 26 | `created_by` | uuid | yes |  |  |
| 27 | `updated_at` | timestamp with time zone | no | now() |  |
| 28 | `updated_by` | uuid | yes |  |  |
| 29 | `published_at` | timestamp with time zone | yes |  |  |
| 30 | `published_by` | uuid | yes |  |  |

## `private.wtb_campaigns`

- Rows ≈ 1 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (code)
- References: `page_id` → `private.wtb_pages` (on delete a)
- Referenced by 3 tables: private.wtb_advertisers, private.wtb_events, private.wtb_sales
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `page_id` | uuid | no |  |  |
| 5 | `starts_on` | date | yes |  |  |
| 6 | `ends_on` | date | yes |  |  |
| 7 | `status` | text | no | 'active'::text |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `created_by` | uuid | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.wtb_events`

- Rows ≈ 608 · size 360 KB · RLS on · policies none (deny-by-default) · indexes 6 · triggers 0 · check constraints 6
- Primary key: `id` · Unique: (event_id)
- References: `advertiser_id` → `private.wtb_advertisers` (on delete a), `branch_id` → `private.wtb_branches` (on delete a), `campaign_id` → `private.wtb_campaigns` (on delete a), `page_id` → `private.wtb_pages` (on delete a), `store_id` → `private.wtb_stores` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wtb_events_id_seq'::regclass) |  |
| 2 | `event_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `kind` | text | no |  |  |
| 5 | `session_id` | text | no |  |  |
| 6 | `ref_token` | text | yes |  |  |
| 7 | `page_id` | uuid | no |  |  |
| 8 | `product_id` | uuid | no |  |  |
| 9 | `campaign_id` | uuid | yes |  |  |
| 10 | `advertiser_id` | uuid | yes |  |  |
| 11 | `ref_invalid` | boolean | no | false |  |
| 12 | `branch_id` | uuid | yes |  |  |
| 13 | `store_id` | uuid | yes |  |  |
| 14 | `city` | text | yes |  |  |
| 15 | `mode` | text | yes |  |  |
| 16 | `result_count` | integer | yes |  |  |
| 17 | `utm_source` | text | yes |  |  |
| 18 | `utm_medium` | text | yes |  |  |
| 19 | `utm_campaign` | text | yes |  |  |
| 20 | `device` | text | yes |  |  |
| 21 | `in_app` | text | yes |  |  |
| 22 | `is_staff` | boolean | no | false |  |

## `private.wtb_google_info`

- Rows ≈ 80 · size 120 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 14
- Primary key: `branch_id`
- References: `branch_id` → `private.wtb_branches` (on delete c)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `status` | text | no |  |  |
| 3 | `place_id` | text | yes |  |  |
| 4 | `place_name` | text | yes |  |  |
| 5 | `maps_uri` | text | yes |  |  |
| 6 | `rating` | numeric | yes |  |  |
| 7 | `rating_count` | integer | yes |  |  |
| 8 | `reviews` | jsonb | no | '[]'::jsonb |  |
| 9 | `photo_uri` | text | yes |  |  |
| 10 | `photo_author` | text | yes |  |  |
| 11 | `photo_author_uri` | text | yes |  |  |
| 12 | `match_score` | integer | yes |  |  |
| 13 | `reason` | text | yes |  |  |
| 14 | `attempts` | integer | no | 0 |  |
| 15 | `fetched_at` | timestamp with time zone | no | now() |  |
| 16 | `expires_at` | timestamp with time zone | no |  |  |
| 17 | `near_lat` | numeric | yes |  |  |
| 18 | `near_lng` | numeric | yes |  |  |

## `private.wtb_google_probe`

- Rows ≈ 1 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no |  |  |
| 2 | `since` | timestamp with time zone | no |  |  |

## `private.wtb_google_runs`

- Rows ≈ 6 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.wtb_google_runs_id_seq'::regclass) |  |
| 2 | `started_at` | timestamp with time zone | no | now() |  |
| 3 | `finished_at` | timestamp with time zone | yes |  |  |
| 4 | `trigger` | text | no |  |  |
| 5 | `stats` | jsonb | yes |  |  |
| 6 | `error` | text | yes |  |  |

## `private.wtb_google_usage`

- Rows ≈ 2 · size 56 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `day`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `calls` | integer | no | 0 |  |

## `private.wtb_model_content`

- Rows ≈ 4 · size 136 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 7
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `tagline_ar` | text | yes |  |  |
| 3 | `short_ar` | text | yes |  |  |
| 4 | `highlights` | jsonb | no | '[]'::jsonb |  |
| 5 | `specs` | jsonb | no | '[]'::jsonb |  |
| 6 | `notes` | jsonb | no | '[]'::jsonb |  |
| 7 | `in_box` | jsonb | no | '[]'::jsonb |  |
| 8 | `sources` | jsonb | no | '[]'::jsonb |  |
| 9 | `approved` | boolean | no | false |  |
| 10 | `approved_label` | text | yes |  |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_by` | uuid | yes |  |  |

## `private.wtb_page_models`

- Rows ≈ 4 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 3
- Primary key: `page_id, product_id` · Unique: (page_id, model_key)
- References: `page_id` → `private.wtb_pages` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 9 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `page_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `model_key` | text | no |  |  |
| 4 | `label` | text | no |  |  |
| 5 | `sort` | integer | no | 10 |  |
| 6 | `hero_url` | text | yes |  |  |
| 7 | `active` | boolean | no | true |  |

## `private.wtb_pages`

- Rows ≈ 1 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 6
- Primary key: `id` · Unique: (slug)
- References: `product_id` → `public.products` (on delete a)
- Referenced by 4 tables: private.wtb_auto_customers, private.wtb_campaigns, private.wtb_events, private.wtb_page_models
- Used by: 13 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `slug` | text | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `brand_logo` | text | yes |  |  |
| 5 | `title_ar` | text | no |  |  |
| 6 | `subtitle_ar` | text | yes |  |  |
| 7 | `image_url` | text | yes |  |  |
| 8 | `status` | text | no | 'draft'::text |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_by` | uuid | yes |  |  |

## `private.wtb_pins_backup`

- Rows ≈ 26 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `branch_id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `lat` | numeric | yes |  |  |
| 3 | `lng` | numeric | yes |  |  |
| 4 | `location_source` | text | yes |  |  |
| 5 | `maps_url` | text | yes |  |  |
| 6 | `saved_at` | timestamp with time zone | no | now() |  |

## `private.wtb_sales`

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 6
- Primary key: `id`
- References: `advertiser_id` → `private.wtb_advertisers` (on delete a), `branch_id` → `private.wtb_branches` (on delete a), `campaign_id` → `private.wtb_campaigns` (on delete a), `product_id` → `public.products` (on delete a), `store_id` → `private.wtb_stores` (on delete a)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `ref_token` | text | yes |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `branch_id` | uuid | yes |  |  |
| 5 | `store_id` | uuid | yes |  |  |
| 6 | `campaign_id` | uuid | yes |  |  |
| 7 | `advertiser_id` | uuid | yes |  |  |
| 8 | `matched` | boolean | no | false |  |
| 9 | `qty` | integer | no | 1 |  |
| 10 | `source` | text | no |  |  |
| 11 | `evidence` | text | no |  |  |
| 12 | `sold_on` | date | no |  |  |
| 13 | `duplicate_reason` | text | yes |  |  |
| 14 | `recorded_by` | uuid | yes |  |  |
| 15 | `recorded_by_name` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `voided_at` | timestamp with time zone | yes |  |  |
| 18 | `voided_by` | uuid | yes |  |  |
| 19 | `void_reason` | text | yes |  |  |

## `private.wtb_settings`

- Rows ≈ 1 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 4
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `availability_ttl_days` | integer | no | 14 |  |
| 3 | `first_results` | integer | no | 3 |  |
| 4 | `near_km` | integer | no | 50 |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |
| 6 | `updated_by` | uuid | yes |  |  |

## `private.wtb_store_links`

- Rows ≈ 40 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 2
- Primary key: `store_id, product_id`
- References: `product_id` → `public.products` (on delete a), `store_id` → `private.wtb_stores` (on delete c)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `store_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `url` | text | no |  |  |
| 4 | `service_note` | text | yes |  |  |
| 5 | `active` | boolean | no | true |  |
| 6 | `checked_at` | timestamp with time zone | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_by` | uuid | yes |  |  |

## `private.wtb_stores`

- Rows ≈ 11 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 1 · check constraints 5
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Referenced by 4 tables: private.wtb_auto_customers, private.wtb_events, private.wtb_sales, private.wtb_store_links
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `display_name` | text | no |  |  |
| 4 | `logo_url` | text | yes |  |  |
| 5 | `domain` | text | no |  |  |
| 6 | `service_note` | text | yes |  |  |
| 7 | `published` | boolean | no | false |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `is_test` | boolean | no | false |  |
| 10 | `internal_note` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `created_by` | uuid | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_by` | uuid | yes |  |  |

## `private.xs_candidates`

- Rows ≈ 826 · size 576 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (product_id, related_product_id)
- References: `product_id` → `public.products` (on delete c), `related_product_id` → `public.products` (on delete c)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `related_product_id` | uuid | no |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `status` | text | no | 'pending'::text |  |
| 6 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 7 | `decided_by` | uuid | yes |  |  |
| 8 | `decided_at` | timestamp with time zone | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.xs_cust_pairs`

- Rows ≈ 6902 · size 2088 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `gid, a, b`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `gid` | uuid | no |  |  |
| 2 | `a` | uuid | no |  |  |
| 3 | `b` | uuid | no |  |  |
| 4 | `days_together` | integer | no |  |  |
| 5 | `last_date` | date | yes |  |  |

## `private.xs_cust_products`

- Rows ≈ 8759 · size 2576 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `gid, product_id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `gid` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `units_365` | numeric | no | 0 |  |
| 4 | `days_365` | integer | no | 0 |  |
| 5 | `units_recent` | numeric | no | 0 |  |
| 6 | `units_all` | numeric | no | 0 |  |
| 7 | `last_date` | date | yes |  |  |

## `private.xs_events`

- Rows ≈ 41 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('private.xs_events_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `gid` | uuid | no |  |  |
| 4 | `actor` | text | no |  |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `user_id` | uuid | yes |  |  |
| 7 | `token_id` | uuid | yes |  |  |
| 8 | `product_id` | uuid | no |  |  |
| 9 | `trigger_product_id` | uuid | yes |  |  |
| 10 | `sig` | text | yes |  |  |
| 11 | `event` | text | no |  |  |
| 12 | `rec_type` | text | yes |  |  |
| 13 | `reason` | text | yes |  |  |
| 14 | `ctx` | text | yes |  |  |
| 15 | `qty` | numeric | yes |  |  |
| 16 | `order_id` | uuid | yes |  |  |
| 17 | `ref_event` | bigint | yes |  |  |

## `private.xs_facets`

- Rows ≈ 2355 · size 784 KB · RLS OFF · policies none (deny-by-default) · indexes 4 · triggers 0 · check constraints 0
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `devices` | _text[] | no | '{}'::text[] |  |
| 4 | `cam_brand` | text | yes |  |  |
| 5 | `model` | text | yes |  |  |
| 6 | `fits` | _text[] | no | '{}'::text[] |  |
| 7 | `features` | _text[] | no | '{}'::text[] |  |
| 8 | `cap_gb` | integer | yes |  |  |
| 9 | `src` | text | no |  |  |
| 10 | `parsed_at` | timestamp with time zone | no | now() |  |

## `private.xs_gaps`

- Rows ≈ 32 · size 80 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `gid, sig, to_kind`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `gid` | uuid | no |  |  |
| 2 | `sig` | text | no |  |  |
| 3 | `from_kind` | text | no |  |  |
| 4 | `to_kind` | text | no |  |  |
| 5 | `label` | text | no |  |  |
| 6 | `from_units` | numeric | no |  |  |
| 7 | `from_days` | integer | no |  |  |
| 8 | `last_date` | date | yes |  |  |
| 9 | `target_product` | uuid | yes |  |  |
| 10 | `opportunity_id` | uuid | yes |  |  |
| 11 | `computed_at` | timestamp with time zone | no | now() |  |

## `private.xs_product_stats`

- Rows ≈ 1041 · size 264 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- Used by: 2 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `units_90` | numeric | no | 0 |  |
| 3 | `customers_90` | integer | no | 0 |  |
| 4 | `units_365` | numeric | no | 0 |  |

## `private.xs_rules`

- Rows ≈ 10 · size 48 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (from_kind, to_kind, match)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | smallint | no | nextval('private.xs_rules_id_seq'::regclass) |  |
| 2 | `from_kind` | text | no |  |  |
| 3 | `to_kind` | text | no |  |  |
| 4 | `match` | text | no |  |  |
| 5 | `strength` | text | no |  |  |
| 6 | `ratio` | numeric | no | 1 |  |
| 7 | `reason` | text | no |  |  |
| 8 | `priority` | integer | no | 50 |  |
| 9 | `active` | boolean | no | true |  |
| 10 | `note` | text | yes |  |  |
| 11 | `updated_by` | uuid | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.xs_settings`

- Rows ≈ 22 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | numeric | no |  |  |
| 3 | `label_ar` | text | no |  |  |
| 4 | `updated_by` | uuid | yes |  |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `private.zz_dlv_dryrun`

- Rows ≈ 0 · size 120 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `n`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `n` | integer | no |  |  |
| 2 | `part` | text | no |  |  |
