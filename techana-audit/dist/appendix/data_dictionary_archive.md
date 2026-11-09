# Data Dictionary — schema `archive` (Techana Sales OS, production, inspected 2026-11-09)

Every application table with columns, keys, relationships, security and usage. Generated from `pg_catalog` / `information_schema`; no row data was read.


## `archive.notifications_demo`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `severity` | text | yes |  |  |
| 4 | `category` | text | yes |  |  |
| 5 | `title` | text | yes |  |  |
| 6 | `body` | text | yes |  |  |
| 7 | `action_type` | text | yes |  |  |
| 8 | `action_ref` | uuid | yes |  |  |
| 9 | `read_at` | timestamp with time zone | yes |  |  |
| 10 | `created_at` | timestamp with time zone | yes |  |  |
| 11 | `archived_at` | timestamp with time zone | yes |  |  |

## `archive.product_brand_changes`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | yes |  |  |
| 2 | `sku` | text | yes |  |  |
| 3 | `old_brand` | text | yes |  |  |
| 4 | `new_brand` | text | yes |  |  |
| 5 | `changed_at` | timestamp with time zone | yes | now() |  |

## `archive.receivables_demo`

- Rows ≈ 0 · size 16 KB · RLS OFF · policies none (deny-by-default) · indexes 0 · triggers 0 · check constraints 0
- Primary key: `(none)`
- Used by: server-side only

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | yes |  |  |
| 2 | `invoice_no` | text | yes |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `invoice_date` | date | yes |  |  |
| 6 | `due_date` | date | yes |  |  |
| 7 | `original_amount` | numeric | yes |  |  |
| 8 | `outstanding_amount` | numeric | yes |  |  |
| 9 | `status` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | yes |  |  |
| 11 | `last_reminder_day` | integer | yes |  |  |
| 12 | `last_reminder_at` | timestamp with time zone | yes |  |  |
| 13 | `verified` | boolean | yes |  |  |
| 14 | `archived_at` | timestamp with time zone | yes |  |  |
