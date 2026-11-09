# Data Dictionary — schema `erp_audit` (Techana Sales OS, production, inspected 2026-11-09)

Every application table with columns, keys, relationships, security and usage. Generated from `pg_catalog` / `information_schema`; no row data was read.


## `erp_audit.docs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies none (deny-by-default) · indexes 2 · triggers 0 · check constraints 0
- Primary key: `doctype, name`
- Used by: 6 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doctype` | text | no |  |  |
| 2 | `name` | text | no |  |  |
| 3 | `docstatus` | integer | yes |  |  |
| 4 | `modified` | timestamp without time zone | yes |  |  |
| 5 | `full_doc` | boolean | no | false |  |
| 6 | `payload` | jsonb | no |  |  |
| 7 | `fetched_at` | timestamp with time zone | no | now() |  |

## `erp_audit.doctypes`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `doctype`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doctype` | text | no |  |  |
| 2 | `accessible` | boolean | yes |  |  |
| 3 | `doc_count` | bigint | yes |  |  |
| 4 | `is_child` | boolean | yes |  |  |
| 5 | `is_custom` | boolean | yes |  |  |
| 6 | `is_submittable` | boolean | yes |  |  |
| 7 | `module` | text | yes |  |  |
| 8 | `http_status` | integer | yes |  |  |
| 9 | `error` | text | yes |  |  |
| 10 | `probed_at` | timestamp with time zone | no | now() |  |

## `erp_audit.fields`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `doctype, fieldname`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doctype` | text | no |  |  |
| 2 | `fieldname` | text | no |  |  |
| 3 | `label` | text | yes |  |  |
| 4 | `fieldtype` | text | yes |  |  |
| 5 | `options` | text | yes |  |  |
| 6 | `reqd` | boolean | yes |  |  |
| 7 | `is_custom` | boolean | yes |  |  |
| 8 | `idx` | integer | yes |  |  |
| 9 | `probed_at` | timestamp with time zone | no | now() |  |

## `erp_audit.runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies none (deny-by-default) · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('erp_audit.runs_id_seq'::regclass) |  |
| 2 | `action` | text | no |  |  |
| 3 | `params` | jsonb | yes |  |  |
| 4 | `status` | text | no | 'started'::text |  |
| 5 | `summary` | jsonb | yes |  |  |
| 6 | `error` | text | yes |  |  |
| 7 | `started_at` | timestamp with time zone | no | now() |  |
| 8 | `finished_at` | timestamp with time zone | yes |  |  |
