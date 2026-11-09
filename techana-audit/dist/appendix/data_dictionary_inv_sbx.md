# Data Dictionary — schema `inv_sbx` (Techana Sales OS, production, inspected 2026-11-09)

Every application table with columns, keys, relationships, security and usage. Generated from `pg_catalog` / `information_schema`; no row data was read.


## `inv_sbx.inv_backtest`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('inv_sbx.inv_backtest_id_seq'::regclass) |  |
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

## `inv_sbx.inv_bt_items`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `item_code`
- Used by: server-side only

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

## `inv_sbx.inv_inbound`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('inv_sbx.inv_inbound_id_seq'::regclass) |  |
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

## `inv_sbx.inv_items`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `run_date, item_code`
- Used by: server-side only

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

## `inv_sbx.inv_methods`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `abc, xyz`
- Used by: server-side only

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

## `inv_sbx.inv_notes`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('inv_sbx.inv_notes_id_seq'::regclass) |  |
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

## `inv_sbx.inv_product_plan`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `item_code`
- Used by: server-side only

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

## `inv_sbx.inv_reco`

- Rows ≈ 0 · size 24 KB · RLS OFF · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('inv_sbx.inv_reco_id_seq'::regclass) |  |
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

## `inv_sbx.inv_runs`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('inv_sbx.inv_runs_id_seq'::regclass) |  |
| 2 | `run_date` | date | no |  |  |
| 3 | `kind` | text | no | 'nightly'::text |  |
| 4 | `status` | text | no | 'running'::text |  |
| 5 | `started_at` | timestamp with time zone | no | now() |  |
| 6 | `finished_at` | timestamp with time zone | yes |  |  |
| 7 | `items` | integer | yes |  |  |
| 8 | `counts` | jsonb | yes |  |  |
| 9 | `freshness` | jsonb | yes |  |  |
| 10 | `error` | text | yes |  |  |

## `inv_sbx.inv_settings`

- Rows ≈ 1 · size 32 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: server-side only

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

## `inv_sbx.inv_supplier_plan`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `supplier`
- Used by: server-side only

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
