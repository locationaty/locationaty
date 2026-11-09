# Data Dictionary — schema `erp` (Techana Sales OS, production, inspected 2026-11-09)

Every application table with columns, keys, relationships, security and usage. Generated from `pg_catalog` / `information_schema`; no row data was read.


## `erp.accounts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 622 · size 552 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `account_number`
- Used by: 14 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `account_number` | text | no |  |  |
| 2 | `account_code` | text | no |  |  |
| 3 | `account_type` | text | yes |  |  |
| 4 | `name` | text | yes |  |  |
| 5 | `name2` | text | yes |  |  |
| 6 | `address` | text | yes |  |  |
| 7 | `area` | text | yes |  |  |
| 8 | `building` | text | yes |  |  |
| 9 | `country` | text | yes |  |  |
| 10 | `email` | text | yes |  |  |
| 11 | `telephone` | text | yes |  |  |
| 12 | `balance_sar` | numeric | yes |  |  |
| 13 | `balance_alt` | numeric | yes |  |  |
| 14 | `row_hash` | text | no |  |  |
| 15 | `source_status` | text | no | 'active'::text |  |
| 16 | `source_system` | text | no | 'NEW_ERP'::text |  |
| 17 | `source_endpoint` | text | no | '/api/accounts'::text |  |
| 18 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 19 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 20 | `last_changed_at` | timestamp with time zone | yes |  |  |
| 21 | `sync_run_id` | bigint | yes |  |  |

## `erp.alerts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1692 · size 496 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.alerts_id_seq'::regclass) |  |
| 2 | `alert_key` | text | no |  |  |
| 3 | `severity` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `detail` | text | yes |  |  |
| 6 | `notified` | boolean | no | false |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `acknowledged_by` | uuid | yes |  |  |
| 9 | `acknowledged_at` | timestamp with time zone | yes |  |  |

## `erp.backfill_queue`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (entity, window_from, window_to)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.backfill_queue_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `window_from` | date | no |  |  |
| 4 | `window_to` | date | no |  |  |
| 5 | `status` | text | no | 'pending'::text |  |
| 6 | `run_id` | bigint | yes |  |  |
| 7 | `attempts` | integer | no | 0 |  |
| 8 | `created_by` | uuid | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `erp.cardex_items`

- Rows ≈ 3074 · size 840 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 0
- Primary key: `item_code`
- Used by: 7 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `hot` | boolean | no | false |  |
| 3 | `next_due_at` | timestamp with time zone | no | now() |  |
| 4 | `request_id` | bigint | yes |  |  |
| 5 | `requested_at` | timestamp with time zone | yes |  |  |
| 6 | `last_attempt_at` | timestamp with time zone | yes |  |  |
| 7 | `last_ok_at` | timestamp with time zone | yes |  |  |
| 8 | `content_md5` | text | yes |  |  |
| 9 | `lines` | integer | yes |  |  |
| 10 | `bytes` | integer | yes |  |  |
| 11 | `duration_ms` | integer | yes |  |  |
| 12 | `attempts` | integer | no | 0 |  |
| 13 | `last_error` | text | yes |  |  |

## `erp.cardex_lines`

- Rows ≈ 37277 · size 16504 KB · RLS OFF · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `item_code, doc_type, doc_number, line_no`
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `doc_type` | text | no |  |  |
| 3 | `doc_number` | text | no |  |  |
| 4 | `line_no` | integer | no |  |  |
| 5 | `doc_key` | text | yes |  |  |
| 6 | `doc_date` | date | no |  |  |
| 7 | `customer_code` | text | yes |  |  |
| 8 | `customer_name` | text | yes |  |  |
| 9 | `currency_code` | text | yes |  |  |
| 10 | `doc_total` | numeric | yes |  |  |
| 11 | `doc_discount` | numeric | yes |  |  |
| 12 | `doc_vat` | numeric | yes |  |  |
| 13 | `doc_net_total` | numeric | yes |  |  |
| 14 | `item_description` | text | yes |  |  |
| 15 | `qty` | numeric | no |  |  |
| 16 | `unit_price` | numeric | yes |  |  |
| 17 | `line_discount` | numeric | yes |  |  |
| 18 | `line_total` | numeric | yes |  |  |
| 19 | `row_hash` | text | no |  |  |
| 20 | `source_status` | text | no | 'active'::text |  |
| 21 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 22 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 23 | `last_changed_at` | timestamp with time zone | yes |  |  |

## `erp.cardex_state`

- Rows ≈ 1 · size 64 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `max_in_flight` | integer | no | 3 |  |
| 4 | `hot_days` | integer | no | 90 |  |
| 5 | `hot_every` | interval | no | '1 day'::interval |  |
| 6 | `cold_every` | interval | no | '7 days'::interval |  |
| 7 | `consecutive_failures` | integer | no | 0 |  |
| 8 | `paused_until` | timestamp with time zone | yes |  |  |
| 9 | `last_ok_at` | timestamp with time zone | yes |  |  |
| 10 | `last_attempt_at` | timestamp with time zone | yes |  |  |
| 11 | `last_error` | text | yes |  |  |
| 12 | `last_error_at` | timestamp with time zone | yes |  |  |
| 13 | `members_refreshed_at` | timestamp with time zone | yes |  |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |
| 15 | `updated_by` | uuid | yes |  |  |

## `erp.change_log`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 2095 · size 480 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.change_log_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `source_key` | text | no |  |  |
| 4 | `field` | text | no |  |  |
| 5 | `old_value` | text | yes |  |  |
| 6 | `new_value` | text | yes |  |  |
| 7 | `sync_run_id` | bigint | yes |  |  |
| 8 | `changed_at` | timestamp with time zone | no | now() |  |

## `erp.credit_doc_lines`

- Rows ≈ 181 · size 464 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `doc_key, line_no`
- References: `doc_key` → `erp.credit_docs` (on delete a)
- Used by: 4 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `line_no` | integer | no |  |  |
| 3 | `item_code` | text | no |  |  |
| 4 | `item_description` | text | yes |  |  |
| 5 | `qty` | numeric | no |  |  |
| 6 | `unit_price` | numeric | no |  |  |
| 7 | `line_discount` | numeric | no |  |  |
| 8 | `line_total` | numeric | no |  |  |

## `erp.credit_docs`

- Rows ≈ 614 · size 352 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `doc_key`
- Referenced by 1 tables: erp.credit_doc_lines
- Used by: 11 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `doc_type` | text | no |  |  |
| 3 | `doc_number` | text | no |  |  |
| 4 | `doc_date` | date | no |  |  |
| 5 | `customer_code` | text | no |  |  |
| 6 | `customer_name` | text | yes |  |  |
| 7 | `currency_code` | text | yes |  |  |
| 8 | `total` | numeric | no |  |  |
| 9 | `discount` | numeric | no |  |  |
| 10 | `vat` | numeric | no |  |  |
| 11 | `net_total` | numeric | no |  |  |
| 12 | `line_count` | integer | no |  |  |
| 13 | `qty_total` | numeric | no |  |  |
| 14 | `doc_hash` | text | no |  |  |
| 15 | `source_status` | text | no | 'active'::text |  |
| 16 | `source_system` | text | no | 'NEW_ERP'::text |  |
| 17 | `source_endpoint` | text | no |  |  |
| 18 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 19 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 20 | `last_changed_at` | timestamp with time zone | yes |  |  |
| 21 | `sync_run_id` | bigint | yes |  |  |

## `erp.customer_map`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 5 · size 184 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `account_number`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 36 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `account_number` | text | no |  |  |
| 2 | `account_code` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `method` | text | no |  |  |
| 5 | `status` | text | no |  |  |
| 6 | `suggestions` | jsonb | yes |  |  |
| 7 | `decided_by` | uuid | yes |  |  |
| 8 | `decided_at` | timestamp with time zone | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `erp.dead_letters`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 10 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.dead_letters_id_seq'::regclass) |  |
| 2 | `sync_run_id` | bigint | yes |  |  |
| 3 | `entity` | text | no |  |  |
| 4 | `source_key` | text | no |  |  |
| 5 | `error_code` | text | no |  |  |
| 6 | `error` | text | yes |  |  |
| 7 | `retry_status` | text | no | 'pending'::text |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `resolved_at` | timestamp with time zone | yes |  |  |

## `erp.invoice_lines`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1001 · size 2608 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 1 · check constraints 0
- Primary key: `doc_key, line_no`
- References: `doc_key` → `erp.invoices` (on delete a)
- Used by: 25 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `line_no` | integer | no |  |  |
| 3 | `item_code` | text | no |  |  |
| 4 | `item_description` | text | yes |  |  |
| 5 | `qty` | numeric | no |  |  |
| 6 | `unit_price` | numeric | no |  |  |
| 7 | `line_discount` | numeric | no |  |  |
| 8 | `line_total` | numeric | no |  |  |

## `erp.invoices`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 3461 · size 1424 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 1
- Primary key: `doc_key`
- Referenced by 1 tables: erp.invoice_lines
- Used by: 51 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `doc_type` | text | no |  |  |
| 3 | `doc_number` | text | no |  |  |
| 4 | `invoice_date` | date | no |  |  |
| 5 | `customer_code` | text | no |  |  |
| 6 | `customer_name` | text | yes |  |  |
| 7 | `currency_code` | text | yes |  |  |
| 8 | `total` | numeric | no |  |  |
| 9 | `discount` | numeric | no |  |  |
| 10 | `vat` | numeric | no |  |  |
| 11 | `net_total` | numeric | no |  |  |
| 12 | `line_count` | integer | no |  |  |
| 13 | `qty_total` | numeric | no |  |  |
| 14 | `doc_hash` | text | no |  |  |
| 15 | `source_status` | text | no | 'active'::text |  |
| 16 | `source_system` | text | no | 'NEW_ERP'::text |  |
| 17 | `source_endpoint` | text | no | '/api/invoices'::text |  |
| 18 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 19 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 20 | `last_changed_at` | timestamp with time zone | yes |  |  |
| 21 | `sync_run_id` | bigint | yes |  |  |

## `erp.issues`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 38 · size 64 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (kind, entity, source_key)
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.issues_id_seq'::regclass) |  |
| 2 | `kind` | text | no |  |  |
| 3 | `entity` | text | no |  |  |
| 4 | `source_key` | text | no |  |  |
| 5 | `severity` | text | no | 'warning'::text |  |
| 6 | `detail` | jsonb | yes |  |  |
| 7 | `status` | text | no | 'open'::text |  |
| 8 | `resolution` | text | yes |  |  |
| 9 | `resolved_by` | uuid | yes |  |  |
| 10 | `resolved_at` | timestamp with time zone | yes |  |  |
| 11 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 12 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 13 | `sync_run_id` | bigint | yes |  |  |

## `erp.item_map`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 18 · size 480 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 2
- Primary key: `item_code`
- References: `product_id` → `public.products` (on delete a)
- Used by: 30 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `product_id` | uuid | yes |  |  |
| 3 | `method` | text | no |  |  |
| 4 | `status` | text | no |  |  |
| 5 | `decided_by` | uuid | yes |  |  |
| 6 | `decided_at` | timestamp with time zone | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `erp.items`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 3072 · size 2184 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 2 · check constraints 1
- Primary key: `item_code`
- Used by: 30 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `description` | text | yes |  |  |
| 3 | `description2` | text | yes |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `item_group` | text | yes |  |  |
| 6 | `sub_group` | text | yes |  |  |
| 7 | `category` | text | yes |  |  |
| 8 | `supplier` | text | yes |  |  |
| 9 | `supplier_item_no` | text | yes |  |  |
| 10 | `country` | text | yes |  |  |
| 11 | `unit` | text | yes |  |  |
| 12 | `pack` | numeric | yes |  |  |
| 13 | `sale_price` | numeric | yes |  |  |
| 14 | `sale_price2` | numeric | yes |  |  |
| 15 | `price_currency` | text | yes |  |  |
| 16 | `remarks` | text | yes |  |  |
| 17 | `barcodes` | _text[] | no | '{}'::text[] |  |
| 18 | `row_hash` | text | no |  |  |
| 19 | `source_status` | text | no | 'active'::text |  |
| 20 | `source_system` | text | no | 'NEW_ERP'::text |  |
| 21 | `source_endpoint` | text | no | '/api/items'::text |  |
| 22 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 23 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 24 | `last_changed_at` | timestamp with time zone | yes |  |  |
| 25 | `sync_run_id` | bigint | yes |  |  |

## `erp.payment_lines`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 302 · size 544 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `doc_key, line_no`
- References: `doc_key` → `erp.payments` (on delete a)
- Used by: 5 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `line_no` | integer | no |  |  |
| 3 | `line_account` | text | no |  |  |
| 4 | `dbcr` | text | no |  |  |
| 5 | `line_amount` | numeric | no |  |  |
| 6 | `line_description` | text | yes |  |  |

## `erp.payments`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 2078 · size 880 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 2
- Primary key: `doc_key`
- Referenced by 1 tables: erp.payment_lines
- Used by: 22 DB functions; edge fn: agent-chat

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_key` | text | no |  |  |
| 2 | `doc_type` | text | no |  |  |
| 3 | `doc_number` | text | no |  |  |
| 4 | `payment_date` | date | no |  |  |
| 5 | `account_code` | text | yes |  |  |
| 6 | `account_name` | text | yes |  |  |
| 7 | `customer_account` | text | yes |  |  |
| 8 | `currency_code` | text | yes |  |  |
| 9 | `amount` | numeric | no |  |  |
| 10 | `customer_credit` | numeric | no |  |  |
| 11 | `reference` | text | yes |  |  |
| 12 | `allocation_status` | text | no | 'unallocated'::text |  |
| 13 | `doc_hash` | text | no |  |  |
| 14 | `source_status` | text | no | 'active'::text |  |
| 15 | `source_system` | text | no | 'NEW_ERP'::text |  |
| 16 | `source_endpoint` | text | no | '/api/payments'::text |  |
| 17 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 18 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 19 | `last_changed_at` | timestamp with time zone | yes |  |  |
| 20 | `sync_run_id` | bigint | yes |  |  |

## `erp.recon_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.recon_runs_id_seq'::regclass) |  |
| 2 | `period_from` | date | no |  |  |
| 3 | `period_to` | date | no |  |  |
| 4 | `result` | jsonb | no |  |  |
| 5 | `invoices_verdict` | text | no |  |  |
| 6 | `payments_verdict` | text | no |  |  |
| 7 | `created_by` | uuid | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `erp.schedule`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 7 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `entity`
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `entity` | text | no |  |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `every` | interval | no |  |  |
| 4 | `overlap_days` | integer | no | 3 |  |
| 5 | `deep_overlap_days` | integer | no | 35 |  |
| 6 | `stale_after` | interval | no |  |  |
| 7 | `next_run_at` | timestamp with time zone | no | now() |  |
| 8 | `last_deep_at` | timestamp with time zone | yes |  |  |
| 9 | `last_ok_at` | timestamp with time zone | yes |  |  |
| 10 | `last_ok_run` | bigint | yes |  |  |
| 11 | `last_attempt_at` | timestamp with time zone | yes |  |  |
| 12 | `last_manual_at` | timestamp with time zone | yes |  |  |
| 13 | `consecutive_failures` | integer | no | 0 |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `erp.schema_baseline`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 72 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `entity, field`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `entity` | text | no |  |  |
| 2 | `field` | text | no |  |  |
| 3 | `json_type` | text | no |  |  |
| 4 | `required` | boolean | no | true |  |

## `erp.settings`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 15 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `max_concurrent` | integer | no | 2 |  |
| 3 | `request_timeout_ms` | integer | no | 60000 |  |
| 4 | `customer_account_prefix` | text | no | '4111'::text |  |
| 5 | `history_start` | date | no | '2026-01-01'::date |  |
| 6 | `currency_map` | jsonb | no | '{"01": "SAR"}'::jsonb |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_by` | uuid | yes |  |  |

## `erp.source_flags`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `domain`
- Used by: 3 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `domain` | text | no |  |  |
| 2 | `source` | text | no | 'BRAINS_UPLOAD'::text |  |
| 3 | `note` | text | yes |  |  |
| 4 | `changed_by` | uuid | yes |  |  |
| 5 | `changed_at` | timestamp with time zone | no | now() |  |

## `erp.stock`

- Rows ≈ 3614 · size 1376 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 1
- Primary key: `item_code, dept_code`
- Used by: 18 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_code` | text | no |  |  |
| 2 | `dept_code` | text | no |  |  |
| 3 | `dept_name` | text | yes |  |  |
| 4 | `description` | text | yes |  |  |
| 5 | `qty` | numeric | no |  |  |
| 6 | `source_status` | text | no | 'active'::text |  |
| 7 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 8 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 9 | `last_changed_at` | timestamp with time zone | yes |  |  |
| 10 | `sync_run_id` | bigint | yes |  |  |

## `erp.sync_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 24404 · size 9616 KB · RLS on · policies none (deny-by-default) · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 12 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp.sync_runs_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `window_from` | date | yes |  |  |
| 5 | `window_to` | date | yes |  |  |
| 6 | `doc_key` | text | yes |  |  |
| 7 | `request_id` | bigint | yes |  |  |
| 8 | `status` | text | no | 'queued'::text |  |
| 9 | `http_status` | integer | yes |  |  |
| 10 | `duration_ms` | integer | yes |  |  |
| 11 | `bytes` | integer | yes |  |  |
| 12 | `received` | integer | no | 0 |  |
| 13 | `docs` | integer | no | 0 |  |
| 14 | `inserted` | integer | no | 0 |  |
| 15 | `updated` | integer | no | 0 |  |
| 16 | `unchanged` | integer | no | 0 |  |
| 17 | `failed` | integer | no | 0 |  |
| 18 | `skipped` | integer | no | 0 |  |
| 19 | `missing` | integer | no | 0 |  |
| 20 | `error_category` | text | yes |  |  |
| 21 | `error` | text | yes |  |  |
| 22 | `detail` | jsonb | yes |  |  |
| 23 | `requested_by` | uuid | yes |  |  |
| 24 | `created_at` | timestamp with time zone | no | now() |  |
| 25 | `started_at` | timestamp with time zone | yes |  |  |
| 26 | `finished_at` | timestamp with time zone | yes |  |  |
