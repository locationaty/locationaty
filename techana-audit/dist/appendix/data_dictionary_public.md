# Data Dictionary — schema `public` (Techana Sales OS, production, inspected 2026-11-09)

Every application table with columns, keys, relationships, security and usage. Generated from `pg_catalog` / `information_schema`; no row data was read.


## `public.aging_activity`

- Rows ≈ 300 · size 208 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete n)
- Used by: 2 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `owner_salesperson_id` | uuid | yes |  |  |
| 5 | `actor_user_id` | uuid | no |  |  |
| 6 | `actor_salesperson_id` | uuid | yes |  |  |
| 7 | `tone` | text | yes |  |  |
| 8 | `tier` | text | yes |  |  |
| 9 | `amount` | numeric | yes |  |  |
| 10 | `round_id` | bigint | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `public.aging_templates`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `user_id, tone`
- Used by: 1 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `user_id` | uuid | no |  |  |
| 2 | `tone` | text | no |  |  |
| 3 | `body` | text | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.ai_activity_log`

- Rows ≈ 2179 · size 1584 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `agent_code` → `public.ai_agents` (on delete a), `run_id` → `public.ai_agent_runs` (on delete n)
- Used by: 4 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `agent_code` | text | yes |  |  |
| 4 | `run_id` | uuid | yes |  |  |
| 5 | `level` | text | no | 'info'::text |  |
| 6 | `event` | text | no |  |  |
| 7 | `message` | text | no |  |  |
| 8 | `actor` | uuid | yes |  |  |
| 9 | `actor_label` | text | yes |  |  |
| 10 | `details` | jsonb | no | '{}'::jsonb |  |

## `public.ai_agent_runs`

- Rows ≈ 1815 · size 2520 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `agent_code` → `public.ai_agents` (on delete a)
- Referenced by 10 tables: public.ai_activity_log, public.ai_approvals, public.ai_findings, public.competitor_events, public.dsn_runs, public.executive_briefs, public.market_price_observations, public.pi_runs, public.product_discoveries
- Used by: 11 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `agent_code` | text | no |  |  |
| 3 | `trigger` | text | no | 'schedule'::text |  |
| 4 | `triggered_by` | uuid | yes |  |  |
| 5 | `status` | text | no | 'running'::text |  |
| 6 | `started_at` | timestamp with time zone | no | now() |  |
| 7 | `finished_at` | timestamp with time zone | yes |  |  |
| 8 | `duration_ms` | integer | yes |  |  |
| 9 | `rows_scanned` | integer | no | 0 |  |
| 10 | `findings_created` | integer | no | 0 |  |
| 11 | `findings_closed` | integer | no | 0 |  |
| 12 | `actions_created` | integer | no | 0 |  |
| 13 | `summary` | jsonb | no | '{}'::jsonb |  |
| 14 | `error` | text | yes |  |  |
| 15 | `outcome_class` | text | yes |  |  |
| 16 | `items_failed` | integer | no | 0 |  |
| 17 | `findings_reopened` | integer | no | 0 |  |
| 18 | `findings_refreshed` | integer | no | 0 |  |

## `public.ai_agents`

- Rows ≈ 21 · size 176 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code`
- Referenced by 6 tables: public.ai_activity_log, public.ai_agent_runs, public.ai_approvals, public.ai_chat_threads, public.ai_findings, public.ai_settings
- Used by: 27 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `icon` | text | no | 'Sparkles'::text |  |
| 5 | `mission` | text | no |  |  |
| 6 | `phase` | integer | no |  |  |
| 7 | `sort_order` | integer | no | 100 |  |
| 8 | `status` | text | no | 'planned'::text |  |
| 9 | `version` | text | no | '0.1'::text |  |
| 10 | `owner` | text | yes |  |  |
| 11 | `schedule_cron` | text | yes |  |  |
| 12 | `cron_jobname` | text | yes |  |  |
| 13 | `run_function` | text | yes |  |  |
| 14 | `inputs` | _text[] | no | '{}'::text[] |  |
| 15 | `outputs` | _text[] | no | '{}'::text[] |  |
| 16 | `data_sources` | _text[] | no | '{}'::text[] |  |
| 17 | `depends_on` | _text[] | no | '{}'::text[] |  |
| 18 | `feeds` | _text[] | no | '{}'::text[] |  |
| 19 | `audience` | _text[] | no | '{management}'::text[] |  |
| 20 | `permissions` | jsonb | no | '{}'::jsonb |  |
| 21 | `business_value` | text | yes |  |  |
| 22 | `uses_llm` | boolean | no | false |  |
| 23 | `last_run_at` | timestamp with time zone | yes |  |  |
| 24 | `last_success_at` | timestamp with time zone | yes |  |  |
| 25 | `last_error` | text | yes |  |  |
| 26 | `next_run_at` | timestamp with time zone | yes |  |  |
| 27 | `created_at` | timestamp with time zone | no | now() |  |
| 28 | `updated_at` | timestamp with time zone | no | now() |  |
| 29 | `persona_name_ar` | text | yes |  |  |
| 30 | `persona_name_en` | text | yes |  |  |
| 31 | `persona_title_ar` | text | yes |  |  |
| 32 | `persona_intro_ar` | text | yes |  |  |
| 33 | `chat_enabled` | boolean | no | false |  |
| 34 | `chat_roles` | _text[] | no | '{manager,admin}'::text[] |  |
| 35 | `chat_tools` | _text[] | no | '{}'::text[] |  |
| 36 | `chat_starters` | _text[] | no | '{}'::text[] |  |
| 37 | `current_task` | text | yes |  |  |
| 38 | `data_freshness_at` | timestamp with time zone | yes |  |  |
| 39 | `last_insight` | text | yes |  |  |
| 40 | `max_run_minutes` | integer | no | 20 |  |
| 41 | `idle_alert_days` | integer | no | 3 |  |
| 42 | `last_outcome` | text | yes |  |  |
| 43 | `last_productive_at` | timestamp with time zone | yes |  |  |
| 44 | `findings_store` | text | no | 'public.ai_findings'::text |  |

## `public.ai_approvals`

- Rows ≈ 696 · size 2216 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 8 · triggers 2 · check constraints 4
- Primary key: `id`
- References: `agent_code` → `public.ai_agents` (on delete a), `customer_id` → `public.customers` (on delete n), `finding_id` → `public.ai_findings` (on delete n), `requested_for` → `public.salespeople` (on delete n), `run_id` → `public.ai_agent_runs` (on delete n)
- Referenced by 2 tables: public.collection_reminders, public.wa_outbox
- Used by: 18 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `agent_code` | text | no |  |  |
| 3 | `finding_id` | uuid | yes |  |  |
| 4 | `action_type` | text | no |  |  |
| 5 | `title` | text | no |  |  |
| 6 | `body` | text | yes |  |  |
| 7 | `payload` | jsonb | no | '{}'::jsonb |  |
| 8 | `approver_roles` | _text[] | no | '{manager,admin}'::text[] |  |
| 9 | `requested_for` | uuid | yes |  |  |
| 10 | `status` | text | no | 'pending'::text |  |
| 11 | `decided_by` | uuid | yes |  |  |
| 12 | `decided_at` | timestamp with time zone | yes |  |  |
| 13 | `decision_note` | text | yes |  |  |
| 14 | `executed_at` | timestamp with time zone | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `dedup_key` | text | yes |  |  |
| 17 | `customer_id` | uuid | yes |  |  |
| 18 | `run_id` | uuid | yes |  |  |
| 19 | `stage` | integer | yes |  |  |
| 20 | `cycle_key` | text | yes |  |  |
| 21 | `proposed_at` | timestamp with time zone | yes | now() |  |
| 22 | `snoozed_until` | date | yes |  |  |
| 23 | `reject_reason` | text | yes |  |  |
| 24 | `promise_broken` | boolean | no | false |  |
| 25 | `send_state` | text | yes |  |  |
| 26 | `send_channel` | text | yes |  |  |
| 27 | `send_attempts` | integer | no | 0 |  |
| 28 | `next_attempt_at` | timestamp with time zone | yes |  |  |
| 29 | `send_error` | text | yes |  |  |

## `public.ai_chat_messages`

- Rows ≈ 0 · size 232 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `thread_id` → `public.ai_chat_threads` (on delete c)
- Used by: 2 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `thread_id` | uuid | no |  |  |
| 3 | `role` | text | no |  |  |
| 4 | `content` | text | no |  |  |
| 5 | `tools_used` | _text[] | no | '{}'::text[] |  |
| 6 | `model` | text | yes |  |  |
| 7 | `input_tokens` | integer | yes |  |  |
| 8 | `output_tokens` | integer | yes |  |  |
| 9 | `feedback` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `attachments` | jsonb | yes |  |  |
| 12 | `cards` | jsonb | yes |  |  |
| 13 | `request_id` | text | yes |  |  |

## `public.ai_chat_runs`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `request_id`
- References: `user_id` → `auth.users` (on delete c)
- Used by: frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `request_id` | text | no |  |  |
| 2 | `user_id` | uuid | no |  |  |
| 3 | `thread_id` | uuid | yes |  |  |
| 4 | `agent_code` | text | yes |  |  |
| 5 | `status` | text | no | 'reading'::text |  |
| 6 | `step` | text | yes |  |  |
| 7 | `started_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.ai_chat_threads`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `agent_code` → `public.ai_agents` (on delete a)
- Referenced by 4 tables: public.ai_chat_messages, public.ai_datasets, public.ai_files, public.ai_reports
- Used by: 3 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `user_id` | uuid | no | auth.uid() |  |
| 3 | `agent_code` | text | no |  |  |
| 4 | `title` | text | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |
| 7 | `archived` | boolean | no | false |  |

## `public.ai_data_sources`

- Rows ≈ 13 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `code`
- Used by: 2 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `table_ref` | text | yes |  |  |
| 6 | `freshness_sla_hours` | integer | yes |  |  |
| 7 | `last_refreshed_at` | timestamp with time zone | yes |  |  |
| 8 | `row_count` | integer | yes |  |  |
| 9 | `quality_pct` | integer | yes |  |  |
| 10 | `health` | text | no | 'unknown'::text |  |
| 11 | `issues` | jsonb | no | '[]'::jsonb |  |
| 12 | `notes` | text | yes |  |  |
| 13 | `checked_at` | timestamp with time zone | yes |  |  |

## `public.ai_datasets`

- Rows ≈ 0 · size 1872 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `parent_id` → `public.ai_datasets` (on delete n), `thread_id` → `public.ai_chat_threads` (on delete n), `user_id` → `auth.users` (on delete c)
- Referenced by 1 tables: public.ai_datasets
- Used by: edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `user_id` | uuid | no |  |  |
| 3 | `thread_id` | uuid | yes |  |  |
| 4 | `agent_code` | text | yes |  |  |
| 5 | `parent_id` | uuid | yes |  |  |
| 6 | `title` | text | no |  |  |
| 7 | `spec` | jsonb | no |  |  |
| 8 | `columns` | jsonb | no |  |  |
| 9 | `rows` | jsonb | no |  |  |
| 10 | `row_count` | integer | no |  |  |
| 11 | `truncated` | boolean | no | false |  |
| 12 | `summary` | jsonb | yes |  |  |
| 13 | `sources` | _text[] | no | '{}'::text[] |  |
| 14 | `assumptions` | _text[] | no | '{}'::text[] |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |

## `public.ai_feedback`

- Rows ≈ 10 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `finding_id` → `public.ai_findings` (on delete c), `salesperson_id` → `public.salespeople` (on delete n)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `finding_id` | uuid | no |  |  |
| 3 | `user_id` | uuid | no |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `verdict` | text | no |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.ai_files`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (storage_path)
- References: `thread_id` → `public.ai_chat_threads` (on delete n), `user_id` → `auth.users` (on delete c)
- Used by: edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `user_id` | uuid | no |  |  |
| 3 | `thread_id` | uuid | yes |  |  |
| 4 | `agent_code` | text | yes |  |  |
| 5 | `name` | text | no |  |  |
| 6 | `ext` | text | no |  |  |
| 7 | `mime` | text | yes |  |  |
| 8 | `size_bytes` | bigint | no |  |  |
| 9 | `sha256` | text | yes |  |  |
| 10 | `storage_path` | text | no |  |  |
| 11 | `parsed_path` | text | yes |  |  |
| 12 | `kind` | text | no |  |  |
| 13 | `status` | text | no | 'uploaded'::text |  |
| 14 | `error` | text | yes |  |  |
| 15 | `profile` | jsonb | yes |  |  |
| 16 | `row_count` | integer | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `expires_at` | timestamp with time zone | no | (now() + '30 days'::interval) |  |
| 19 | `deleted_at` | timestamp with time zone | yes |  |  |

## `public.ai_findings`

- Rows ≈ 1170 · size 2024 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 9 · triggers 4 · check constraints 6
- Primary key: `id`
- References: `agent_code` → `public.ai_agents` (on delete a), `customer_id` → `public.customers` (on delete n), `first_run_id` → `public.ai_agent_runs` (on delete n), `product_id` → `public.products` (on delete n), `run_id` → `public.ai_agent_runs` (on delete n), `salesperson_id` → `public.salespeople` (on delete n)
- Referenced by 2 tables: public.ai_approvals, public.ai_feedback
- Used by: 22 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `agent_code` | text | no |  |  |
| 3 | `run_id` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `severity` | text | no | 'medium'::text |  |
| 6 | `title` | text | no |  |  |
| 7 | `body` | text | yes |  |  |
| 8 | `recommended_action` | text | yes |  |  |
| 9 | `entity_type` | text | yes |  |  |
| 10 | `entity_id` | uuid | yes |  |  |
| 11 | `entity_label` | text | yes |  |  |
| 12 | `customer_id` | uuid | yes |  |  |
| 13 | `product_id` | uuid | yes |  |  |
| 14 | `salesperson_id` | uuid | yes |  |  |
| 15 | `audience` | _text[] | no | '{management}'::text[] |  |
| 16 | `confidence_pct` | integer | yes |  |  |
| 17 | `confidence_level` | text | yes |  |  |
| 18 | `est_value_sar` | numeric | yes |  |  |
| 19 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 20 | `link_to` | text | yes |  |  |
| 21 | `source_table` | text | yes |  |  |
| 22 | `source_id` | uuid | yes |  |  |
| 23 | `dedup_key` | text | no |  |  |
| 24 | `status` | text | no | 'open'::text |  |
| 25 | `expires_at` | timestamp with time zone | yes |  |  |
| 26 | `created_at` | timestamp with time zone | no | now() |  |
| 27 | `updated_at` | timestamp with time zone | no | now() |  |
| 28 | `resolved_at` | timestamp with time zone | yes |  |  |
| 29 | `resolved_by` | uuid | yes |  |  |
| 30 | `priority` | text | yes |  |  |
| 31 | `why_it_matters` | text | yes |  |  |
| 32 | `data_period` | text | yes |  |  |
| 33 | `owner_label` | text | yes |  |  |
| 34 | `topic_key` | text | yes |  |  |
| 35 | `notified_at` | timestamp with time zone | yes |  |  |
| 36 | `first_run_id` | uuid | yes |  |  |
| 37 | `reopened_at` | timestamp with time zone | yes |  |  |
| 38 | `evidence_complete` | boolean | yes |  |  |

## `public.ai_provider_health`

> AI provider circuit breaker. Written only by security-definer functions (edge functions via service role, pg_cron); management reads it with ai_provider_status(). No client policies on purpose.

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `provider`
- Used by: 7 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `provider` | text | no |  |  |
| 2 | `state` | text | no | 'up'::text |  |
| 3 | `reason_class` | text | yes |  |  |
| 4 | `reason` | text | yes |  |  |
| 5 | `since` | timestamp with time zone | no | now() |  |
| 6 | `last_ok_at` | timestamp with time zone | yes |  |  |
| 7 | `last_error_at` | timestamp with time zone | yes |  |  |
| 8 | `last_probe_at` | timestamp with time zone | yes |  |  |
| 9 | `probe_count` | integer | no | 0 |  |
| 10 | `affected_agents` | _text[] | no | '{}'::text[] |  |
| 11 | `down_alert_at` | timestamp with time zone | yes |  |  |
| 12 | `up_alert_at` | timestamp with time zone | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.ai_reports`

- Rows ≈ 0 · size 184 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `regenerated_from` → `public.ai_reports` (on delete n), `thread_id` → `public.ai_chat_threads` (on delete n), `user_id` → `auth.users` (on delete c)
- Referenced by 1 tables: public.ai_reports
- Used by: 1 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `user_id` | uuid | no |  |  |
| 3 | `thread_id` | uuid | yes |  |  |
| 4 | `agent_code` | text | yes |  |  |
| 5 | `title` | text | no |  |  |
| 6 | `report_type` | text | no | 'custom'::text |  |
| 7 | `file_name` | text | no |  |  |
| 8 | `file_type` | text | no | 'xlsx'::text |  |
| 9 | `storage_path` | text | yes |  |  |
| 10 | `size_bytes` | bigint | yes |  |  |
| 11 | `row_count` | integer | yes |  |  |
| 12 | `sheet_count` | integer | yes |  |  |
| 13 | `status` | text | no | 'generating'::text |  |
| 14 | `error` | text | yes |  |  |
| 15 | `dataset_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 16 | `spec` | jsonb | no |  |  |
| 17 | `filters` | jsonb | yes |  |  |
| 18 | `period` | jsonb | yes |  |  |
| 19 | `sources` | _text[] | no | '{}'::text[] |  |
| 20 | `assumptions` | _text[] | no | '{}'::text[] |  |
| 21 | `totals` | jsonb | yes |  |  |
| 22 | `regenerated_from` | uuid | yes |  |  |
| 23 | `created_at` | timestamp with time zone | no | now() |  |
| 24 | `expires_at` | timestamp with time zone | no | (now() + '180 days'::interval) |  |
| 25 | `deleted_at` | timestamp with time zone | yes |  |  |

## `public.ai_settings`

- Rows ≈ 111 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `agent_code` → `public.ai_agents` (on delete a)
- Used by: 4 DB functions; frontend direct (PostgREST); edge fn: agent-chat,market-intel,partner-insights,secretary; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `agent_code` | text | yes |  |  |
| 3 | `key` | text | no |  |  |
| 4 | `value` | jsonb | no |  |  |
| 5 | `value_type` | text | no | 'number'::text |  |
| 6 | `label_ar` | text | no |  |  |
| 7 | `label_en` | text | no |  |  |
| 8 | `help_ar` | text | yes |  |  |
| 9 | `min_value` | numeric | yes |  |  |
| 10 | `max_value` | numeric | yes |  |  |
| 11 | `updated_by` | uuid | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.backorder_events`

- Rows ≈ 2 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `backorder_id` → `public.backorders` (on delete c)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `backorder_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `actor_label` | text | yes |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `qty` | numeric | yes |  |  |
| 8 | `reason` | text | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `data` | jsonb | yes |  |  |

## `public.backorder_incidents`

- Rows ≈ 7 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `status` | text | no | 'open'::text |  |
| 4 | `opened_at` | timestamp with time zone | no | now() |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |
| 6 | `closed_at` | timestamp with time zone | yes |  |  |
| 7 | `open_lines` | integer | no | 0 |  |
| 8 | `open_units` | numeric | no | 0 |  |
| 9 | `customers` | integer | no | 0 |  |
| 10 | `mgr_notified_at` | timestamp with time zone | yes |  |  |
| 11 | `mgr_notify_count` | integer | no | 0 |  |
| 12 | `eta_date` | date | yes |  |  |
| 13 | `eta_note` | text | yes |  |  |
| 14 | `eta_set_by` | uuid | yes |  |  |
| 15 | `eta_set_at` | timestamp with time zone | yes |  |  |
| 16 | `last_stock_notice` | date | yes |  |  |
| 17 | `last_free` | numeric | yes |  |  |

## `public.backorder_releases`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `backorder_id` → `public.backorders` (on delete c), `order_id` → `public.orders` (on delete n)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `backorder_id` | uuid | no |  |  |
| 3 | `order_id` | uuid | yes |  |  |
| 4 | `qty` | numeric | no |  |  |
| 5 | `fulfilled_qty` | numeric | no | 0 |  |
| 6 | `status` | text | no | 'open'::text |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `created_by` | uuid | yes |  |  |
| 9 | `closed_at` | timestamp with time zone | yes |  |  |

## `public.backorders`

- Rows ≈ 8 · size 152 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 7 · triggers 1 · check constraints 7
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `order_id` → `public.orders` (on delete n), `order_item_id` → `public.order_items` (on delete n), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 2 tables: public.backorder_events, public.backorder_releases
- Used by: 33 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `bo_no` | bigint | no |  |  |
| 3 | `request_ref` | uuid | no |  |  |
| 4 | `order_id` | uuid | yes |  |  |
| 5 | `order_item_id` | uuid | yes |  |  |
| 6 | `order_no` | text | yes |  |  |
| 7 | `customer_id` | uuid | no |  |  |
| 8 | `salesperson_id` | uuid | yes |  |  |
| 9 | `product_id` | uuid | no |  |  |
| 10 | `unit_price` | numeric | no | 0 |  |
| 11 | `warehouse` | text | yes |  |  |
| 12 | `source` | text | no |  |  |
| 13 | `ordered_qty` | numeric | no |  |  |
| 14 | `shipped_now_qty` | numeric | no | 0 |  |
| 15 | `backordered_qty` | numeric | no |  |  |
| 16 | `available_at_request` | numeric | yes |  |  |
| 17 | `allocated_qty` | numeric | no | 0 |  |
| 18 | `released_qty` | numeric | no | 0 |  |
| 19 | `fulfilled_qty` | numeric | no | 0 |  |
| 20 | `cancelled_qty` | numeric | no | 0 |  |
| 21 | `open_qty` | numeric | yes |  |  |
| 22 | `status` | text | no | 'waiting'::text |  |
| 23 | `priority_score` | integer | no | 0 |  |
| 24 | `priority` | text | no | 'low'::text |  |
| 25 | `priority_reasons` | jsonb | no | '[]'::jsonb |  |
| 26 | `promised_date` | date | yes |  |  |
| 27 | `note` | text | yes |  |  |
| 28 | `requested_at` | timestamp with time zone | no | now() |  |
| 29 | `created_by` | uuid | yes |  |  |
| 30 | `allocation_requested_at` | timestamp with time zone | yes |  |  |
| 31 | `allocation_requested_by` | uuid | yes |  |  |
| 32 | `updated_at` | timestamp with time zone | no | now() |  |
| 33 | `closed_at` | timestamp with time zone | yes |  |  |

## `public.brains_raw`

- Rows ≈ 0 · size 1344 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `endpoint, key`
- Used by: 1 DB functions; edge fn: brains-sync; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `endpoint` | text | no |  |  |
| 2 | `key` | text | no |  |  |
| 3 | `payload` | jsonb | no |  |  |
| 4 | `fetched_at` | timestamp with time zone | no | now() |  |

## `public.brains_sync_runs`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 1 DB functions; edge fn: brains-sync; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('brains_sync_runs_id_seq'::regclass) |  |
| 2 | `started_at` | timestamp with time zone | no | now() |  |
| 3 | `finished_at` | timestamp with time zone | yes |  |  |
| 4 | `status` | text | no | 'running'::text |  |
| 5 | `summary` | jsonb | yes |  |  |
| 6 | `error` | text | yes |  |  |

## `public.cat_bestseller_runs`

- Rows ≈ 1 · size 296 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (version)
- Used by: 12 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `version` | integer | no |  |  |
| 3 | `version_label` | text | no |  |  |
| 4 | `status` | text | no | 'draft_analysis'::text |  |
| 5 | `sales_cutoff` | date | no |  |  |
| 6 | `analyzed_at` | timestamp with time zone | no | now() |  |
| 7 | `analyzed_by` | text | yes |  |  |
| 8 | `rows` | jsonb | no | '[]'::jsonb |  |
| 9 | `summary` | jsonb | no | '{}'::jsonb |  |
| 10 | `excel_generated_at` | timestamp with time zone | yes |  |  |
| 11 | `excel_by` | text | yes |  |  |
| 12 | `decisions` | jsonb | no | '{}'::jsonb |  |
| 13 | `approved_items` | jsonb | yes |  |  |
| 14 | `approved_at` | timestamp with time zone | yes |  |  |
| 15 | `approved_by` | uuid | yes |  |  |
| 16 | `approved_label` | text | yes |  |  |
| 17 | `approval_note` | text | yes |  |  |
| 18 | `design_requested_at` | timestamp with time zone | yes |  |  |
| 19 | `design_requested_by` | text | yes |  |  |
| 20 | `catalog_path` | text | yes |  |  |
| 21 | `catalog_pages` | integer | yes |  |  |
| 22 | `catalog_size_bytes` | bigint | yes |  |  |
| 23 | `catalog_generated_at` | timestamp with time zone | yes |  |  |
| 24 | `published_at` | timestamp with time zone | yes |  |  |
| 25 | `published_by` | text | yes |  |  |
| 26 | `history` | jsonb | no | '[]'::jsonb |  |
| 27 | `created_at` | timestamp with time zone | no | now() |  |
| 28 | `cat_key` | text | yes |  |  |
| 29 | `cat_version_id` | uuid | yes |  |  |

## `public.cat_brands`

- Rows ≈ 40 · size 88 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `brand_key`
- Referenced by 3 tables: private.cls_brands, public.cat_product_meta, public.cat_versions
- Used by: 25 DB functions; edge fn: catalog-files; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `display_name` | text | no |  |  |
| 3 | `selected` | boolean | no | true |  |
| 4 | `priority` | integer | no | 100 |  |
| 5 | `status` | text | no | 'waiting'::text |  |
| 6 | `status_note` | text | yes |  |  |
| 7 | `legacy_doc` | boolean | no | false |  |
| 8 | `theme` | jsonb | no | '{}'::jsonb |  |
| 9 | `intro` | jsonb | yes |  |  |
| 10 | `price_mode` | text | no | 'wholesale_rpp'::text |  |
| 11 | `candidate_count` | integer | yes |  |  |
| 12 | `eligible_count` | integer | yes |  |  |
| 13 | `pending_changes` | jsonb | yes |  |  |
| 14 | `last_generated_at` | timestamp with time zone | yes |  |  |
| 15 | `last_checked_at` | timestamp with time zone | yes |  |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cat_product_meta`

- Rows ≈ 7 · size 184 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `brand_key, model_key`
- References: `brand_key` → `public.cat_brands` (on delete a)
- Used by: 3 DB functions; edge fn: catalog-files; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand_key` | text | no |  |  |
| 2 | `model_key` | text | no |  |  |
| 3 | `section_ar` | text | yes |  |  |
| 4 | `section_en` | text | yes |  |  |
| 5 | `section_sort` | integer | yes |  |  |
| 6 | `sort` | integer | yes |  |  |
| 7 | `title_ar` | text | yes |  |  |
| 8 | `include` | text | no | 'auto'::text |  |
| 9 | `strategic` | boolean | no | false |  |
| 10 | `rpp_vat` | numeric | yes |  |  |
| 11 | `note` | text | yes |  |  |
| 12 | `set_by` | text | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cat_runs`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Referenced by 1 tables: public.cat_versions
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `run_date` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 3 | `brands` | _text[] | no | '{}'::text[] |  |
| 4 | `status` | text | no | 'running'::text |  |
| 5 | `note` | text | yes |  |  |
| 6 | `log` | jsonb | no | '[]'::jsonb |  |
| 7 | `started_at` | timestamp with time zone | no | now() |  |
| 8 | `finished_at` | timestamp with time zone | yes |  |  |

## `public.cat_settings`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `min_stock` | integer | no | 5 |  |
| 3 | `max_models` | integer | no | 36 |  |
| 4 | `min_models` | integer | no | 3 |  |
| 5 | `brands_per_day` | integer | no | 2 |  |
| 6 | `min_image_px` | integer | no | 700 |  |
| 7 | `new_days` | integer | no | 90 |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cat_versions`

- Rows ≈ 1 · size 752 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 3 · check constraints 1
- Primary key: `id` · Unique: (brand_key, version)
- References: `brand_key` → `public.cat_brands` (on delete a), `run_id` → `public.cat_runs` (on delete a)
- Used by: 12 DB functions; edge fn: catalog-files; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `version` | integer | no |  |  |
| 4 | `version_label` | text | yes |  |  |
| 5 | `status` | text | no | 'needs_review'::text |  |
| 6 | `run_id` | uuid | yes |  |  |
| 7 | `generated_at` | timestamp with time zone | no | now() |  |
| 8 | `products_included` | jsonb | no | '[]'::jsonb |  |
| 9 | `products_excluded` | jsonb | no | '[]'::jsonb |  |
| 10 | `fingerprints` | jsonb | no | '{}'::jsonb |  |
| 11 | `change_summary` | jsonb | yes |  |  |
| 12 | `qa` | jsonb | yes |  |  |
| 13 | `source` | jsonb | yes |  |  |
| 14 | `pdf_path` | text | yes |  |  |
| 15 | `cover_path` | text | yes |  |  |
| 16 | `preview_paths` | jsonb | no | '[]'::jsonb |  |
| 17 | `pages` | integer | yes |  |  |
| 18 | `size_bytes` | bigint | yes |  |  |
| 19 | `decided_by` | uuid | yes |  |  |
| 20 | `decided_label` | text | yes |  |  |
| 21 | `decided_at` | timestamp with time zone | yes |  |  |
| 22 | `decision_note` | text | yes |  |  |
| 23 | `published_doc_id` | uuid | yes |  |  |

## `public.cg_churn`

- Rows ≈ 122 · size 440 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (customer_id, last_purchase)
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.cg_churn_events
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `last_purchase` | date | no |  |  |
| 5 | `status` | text | no | 'open'::text |  |
| 6 | `level` | text | no |  |  |
| 7 | `usual_gap` | integer | no |  |  |
| 8 | `days_quiet` | integer | no |  |  |
| 9 | `expected_date` | date | no |  |  |
| 10 | `avg_monthly_value` | numeric | yes |  |  |
| 11 | `value_90` | numeric | yes |  |  |
| 12 | `value_prev_90` | numeric | yes |  |  |
| 13 | `usual_products` | jsonb | no | '[]'::jsonb |  |
| 14 | `offer` | jsonb | no | '{}'::jsonb |  |
| 15 | `snooze_until` | date | yes |  |  |
| 16 | `note` | text | yes |  |  |
| 17 | `detected_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |
| 19 | `last_action_at` | timestamp with time zone | yes |  |  |
| 20 | `resolved_at` | timestamp with time zone | yes |  |  |
| 21 | `resolved_reason` | text | yes |  |  |

## `public.cg_churn_events`

- Rows ≈ 3 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `churn_id` → `public.cg_churn` (on delete a)
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `churn_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `by_user` | uuid | yes |  |  |
| 6 | `by_salesperson` | uuid | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `public.cg_lowstock_alerts`

- Rows ≈ 33 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (customer_id, product_id, alert_day)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `alert_day` | date | no |  |  |
| 6 | `mode` | text | no |  |  |
| 7 | `notification_id` | uuid | yes |  |  |
| 8 | `reason` | jsonb | no | '{}'::jsonb |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cg_runs`

- Rows ≈ 38 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `started_at` | timestamp with time zone | no | now() |  |
| 4 | `result` | jsonb | no | '{}'::jsonb |  |

## `public.cg_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `churn_min_orders` | integer | no | 4 |  |
| 3 | `churn_min_gap` | integer | no | 2 |  |
| 4 | `churn_max_gap` | integer | no | 60 |  |
| 5 | `churn_factor` | numeric | no | 1.5 |  |
| 6 | `churn_min_extra_days` | integer | no | 7 |  |
| 7 | `churn_max_days` | integer | no | 180 |  |
| 8 | `churn_min_monthly` | numeric | no | 500 |  |
| 9 | `churn_stale_days` | integer | no | 5 |  |
| 10 | `lowstock_mode` | text | no | 'preview'::text |  |
| 11 | `lowstock_days` | numeric | no | 10 |  |
| 12 | `lowstock_max_qty` | numeric | no | 50 |  |
| 13 | `lowstock_min_buyers` | integer | no | 3 |  |
| 14 | `lowstock_per_customer_day` | integer | no | 2 |  |
| 15 | `lowstock_repeat_days` | integer | no | 21 |  |
| 16 | `reorder_max` | integer | no | 8 |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_by` | uuid | yes |  |  |
| 19 | `lowstock_pct` | numeric | no | 20 |  |

## `public.coach_store_checks`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (idempotency_key)
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.coach_support_requests
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `checked_on` | date | no | business_today() |  |
| 5 | `items` | jsonb | no | '{}'::jsonb |  |
| 6 | `missing` | _text[] | no | '{}'::text[] |  |
| 7 | `note` | text | yes |  |  |
| 8 | `by_user` | uuid | yes | auth.uid() |  |
| 9 | `by_label` | text | yes |  |  |
| 10 | `idempotency_key` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `public.coach_support_events`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `request_id` → `public.coach_support_requests` (on delete a)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `request_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `by_user` | uuid | yes | auth.uid() |  |
| 5 | `by_label` | text | yes |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `note` | text | yes |  |  |

## `public.coach_support_requests`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 96 KB · RLS on · policies {'ALL': 1} · indexes 5 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (idempotency_key), (req_no)
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a), `store_check_id` → `public.coach_store_checks` (on delete a)
- Referenced by 1 tables: public.coach_support_events
- Used by: 8 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `req_no` | text | no | ('MSR-'::text // lpad((nextval('coach_support_seq'::regclass |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `source` | text | no | 'manual'::text |  |
| 6 | `needs` | _text[] | no |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `reasons` | jsonb | no | '{}'::jsonb |  |
| 9 | `store_check_id` | uuid | yes |  |  |
| 10 | `status` | text | no | 'new'::text |  |
| 11 | `outcome_note` | text | yes |  |  |
| 12 | `requested_by` | uuid | yes | auth.uid() |  |
| 13 | `requested_label` | text | yes |  |  |
| 14 | `handled_label` | text | yes |  |  |
| 15 | `started_at` | timestamp with time zone | yes |  |  |
| 16 | `closed_at` | timestamp with time zone | yes |  |  |
| 17 | `idempotency_key` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.collection_reminders`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (approval_id), (customer_id, stage, cycle_key)
- References: `approval_id` → `public.ai_approvals` (on delete a), `promise_id` → `public.payment_promises` (on delete n)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `approval_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `stage` | integer | no |  |  |
| 5 | `cycle_key` | text | no |  |  |
| 6 | `channel` | text | no |  |  |
| 7 | `template` | text | no | 'ai_receivables_v2'::text |  |
| 8 | `phone` | text | yes |  |  |
| 9 | `message` | text | yes |  |  |
| 10 | `amount` | numeric | yes |  |  |
| 11 | `amount_label` | text | no | 'overdue'::text |  |
| 12 | `invoice_nos` | _text[] | no | '{}'::text[] |  |
| 13 | `owner_salesperson_id` | uuid | yes |  |  |
| 14 | `approved_by` | uuid | yes |  |  |
| 15 | `approved_at` | timestamp with time zone | yes |  |  |
| 16 | `sent_by` | uuid | yes |  |  |
| 17 | `sent_at` | timestamp with time zone | no | now() |  |
| 18 | `provider_message_id` | text | yes |  |  |
| 19 | `outbox_id` | uuid | yes |  |  |
| 20 | `promise_broken` | boolean | no | false |  |
| 21 | `response` | text | yes |  |  |
| 22 | `response_at` | timestamp with time zone | yes |  |  |
| 23 | `response_by` | uuid | yes |  |  |
| 24 | `promise_id` | uuid | yes |  |  |
| 25 | `paid_7d` | numeric | yes |  |  |
| 26 | `paid_14d` | numeric | yes |  |  |
| 27 | `outcome` | text | no | 'pending'::text |  |
| 28 | `outcome_at` | timestamp with time zone | yes |  |  |
| 29 | `created_at` | timestamp with time zone | no | now() |  |

## `public.company_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 3 DB functions; frontend direct (PostgREST); edge fn: catalog-files; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `legal_name_ar` | text | yes |  |  |
| 3 | `legal_name_en` | text | yes |  |  |
| 4 | `vat_number` | text | yes |  |  |
| 5 | `cr_number` | text | yes |  |  |
| 6 | `address_ar` | text | yes |  |  |
| 7 | `address_en` | text | yes |  |  |
| 8 | `phone` | text | yes |  |  |
| 9 | `email` | text | yes |  |  |
| 10 | `website` | text | yes |  |  |
| 11 | `logo_path` | text | yes |  |  |
| 12 | `zero_balance_mode` | text | no | 'confirm'::text |  |
| 13 | `updated_at` | timestamp with time zone | yes | now() |  |
| 14 | `updated_by` | uuid | yes |  |  |
| 15 | `bank_accounts` | jsonb | no | '[]'::jsonb | Array of {bank_name, account_name, account_number, iban, swift}; printed on quotations and statements |
| 16 | `bank_on_quotes` | boolean | no | true |  |
| 17 | `bank_on_statements` | boolean | no | true |  |

## `public.competitor_events`

- Rows ≈ 3 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (dedup_hash)
- References: `run_id` → `public.ai_agent_runs` (on delete n)
- Used by: 2 DB functions; edge fn: agent-chat,market-intel; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `run_id` | uuid | yes |  |  |
| 3 | `competitor` | text | no |  |  |
| 4 | `event_type` | text | no |  |  |
| 5 | `title` | text | no |  |  |
| 6 | `detail` | text | yes |  |  |
| 7 | `source_url` | text | yes |  |  |
| 8 | `event_date` | date | yes |  |  |
| 9 | `importance` | text | yes |  |  |
| 10 | `related_brand` | text | yes |  |  |
| 11 | `dedup_hash` | text | yes |  |  |
| 12 | `observed_at` | timestamp with time zone | no | now() |  |

## `public.cr_ai_runs`

- Rows ≈ 7 · size 152 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `package_id` | uuid | yes |  |  |
| 3 | `task_id` | uuid | yes |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `trend_id` | uuid | yes |  |  |
| 6 | `agent` | text | no |  |  |
| 7 | `step` | integer | no | 0 |  |
| 8 | `input` | jsonb | no | '{}'::jsonb |  |
| 9 | `output` | jsonb | yes |  |  |
| 10 | `status` | text | no | 'running'::text |  |
| 11 | `error` | text | yes |  |  |
| 12 | `model` | text | yes |  |  |
| 13 | `usage` | jsonb | no | '{}'::jsonb |  |
| 14 | `sources` | jsonb | no | '[]'::jsonb |  |
| 15 | `feedback` | text | yes |  |  |
| 16 | `feedback_note` | text | yes |  |  |
| 17 | `created_by` | uuid | yes | auth.uid() |  |
| 18 | `created_label` | text | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `finished_at` | timestamp with time zone | yes |  |  |

## `public.cr_assets`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (bucket, path)
- References: `duplicate_of` → `public.cr_assets` (on delete a), `product_id` → `public.products` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Referenced by 3 tables: public.cr_assets, public.cr_comments, public.cr_info_requests
- Used by: 10 DB functions; edge fn: creative-ai; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `bucket` | text | no |  |  |
| 6 | `path` | text | no |  |  |
| 7 | `mime` | text | yes |  |  |
| 8 | `size_bytes` | bigint | yes |  |  |
| 9 | `duration_s` | numeric | yes |  |  |
| 10 | `width` | integer | yes |  |  |
| 11 | `height` | integer | yes |  |  |
| 12 | `version` | integer | no | 1 |  |
| 13 | `platform` | text | yes |  |  |
| 14 | `language` | text | yes |  |  |
| 15 | `sha256` | text | yes |  |  |
| 16 | `duplicate_of` | uuid | yes |  |  |
| 17 | `note` | text | yes |  |  |
| 18 | `archived` | boolean | no | false |  |
| 19 | `uploaded_by` | uuid | yes | auth.uid() |  |
| 20 | `uploaded_label` | text | yes |  |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_banners`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 7
- Primary key: `id`
- References: `campaign_id` → `public.cr_campaigns` (on delete a), `cta_product_id` → `public.products` (on delete a)
- Used by: 14 DB functions; edge fn: portal-banner-seed; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `subtitle` | text | yes |  |  |
| 4 | `cta_label` | text | yes |  |  |
| 5 | `cta_kind` | text | no | 'none'::text |  |
| 6 | `cta_product_id` | uuid | yes |  |  |
| 7 | `cta_url` | text | yes |  |  |
| 8 | `campaign_id` | uuid | yes |  |  |
| 9 | `kind` | text | no | 'static'::text |  |
| 10 | `media` | jsonb | no | '[]'::jsonb |  |
| 11 | `theme` | text | no | 'dark'::text |  |
| 12 | `starts_on` | date | yes |  |  |
| 13 | `ends_on` | date | yes |  |  |
| 14 | `sort` | integer | no | 0 |  |
| 15 | `status` | text | no | 'draft'::text |  |
| 16 | `created_by` | uuid | yes | auth.uid() |  |
| 17 | `created_label` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |
| 20 | `decided_by` | uuid | yes |  |  |
| 21 | `decided_label` | text | yes |  |  |
| 22 | `decided_at` | timestamp with time zone | yes |  |  |
| 23 | `decision_note` | text | yes |  |  |

## `public.cr_campaigns`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Referenced by 3 tables: public.cr_banners, public.cr_costs, public.cr_tasks
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `status` | text | no | 'planning'::text |  |
| 4 | `objective` | text | yes |  |  |
| 5 | `message` | text | yes |  |  |
| 6 | `hook` | text | yes |  |  |
| 7 | `visual_language` | text | yes |  |  |
| 8 | `product_story` | text | yes |  |  |
| 9 | `audience` | text | yes |  |  |
| 10 | `deliverables` | text | yes |  |  |
| 11 | `platforms` | _text[] | no | '{}'::text[] |  |
| 12 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 13 | `priority` | text | no | 'normal'::text |  |
| 14 | `starts_on` | date | yes |  |  |
| 15 | `ends_on` | date | yes |  |  |
| 16 | `brief` | text | yes |  |  |
| 17 | `created_by` | uuid | yes | auth.uid() |  |
| 18 | `created_label` | text | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cr_comments`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `asset_id` → `public.cr_assets` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `asset_id` | uuid | yes |  |  |
| 4 | `at_seconds` | numeric | yes |  |  |
| 5 | `kind` | text | no | 'comment'::text |  |
| 6 | `body` | text | no |  |  |
| 7 | `author` | uuid | yes | auth.uid() |  |
| 8 | `author_label` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `resolved_at` | timestamp with time zone | yes |  |  |

## `public.cr_commission_runs`

- Rows ≈ 1 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `staff_id` → `public.ops_staff` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `staff_id` | uuid | no |  |  |
| 3 | `month` | date | no |  |  |
| 4 | `status` | text | no |  |  |
| 5 | `points` | numeric | no | 0 |  |
| 6 | `qualified_points` | numeric | no | 0 |  |
| 7 | `target_points` | numeric | yes |  |  |
| 8 | `calculated_amount` | numeric | yes |  |  |
| 9 | `adjustment` | numeric | yes |  |  |
| 10 | `final_amount` | numeric | yes |  |  |
| 11 | `reason` | text | yes |  |  |
| 12 | `snapshot` | jsonb | no | '{}'::jsonb |  |
| 13 | `created_by` | uuid | yes | auth.uid() |  |
| 14 | `created_label` | text | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_costs`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `campaign_id` → `public.cr_campaigns` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | yes |  |  |
| 3 | `campaign_id` | uuid | yes |  |  |
| 4 | `category` | text | no |  |  |
| 5 | `amount` | numeric | no |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `spent_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 8 | `created_by` | uuid | yes | auth.uid() |  |
| 9 | `created_label` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_events`

- Rows ≈ 4 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `task_id` → `public.cr_tasks` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `task_id` | uuid | yes |  |  |
| 3 | `campaign_id` | uuid | yes |  |  |
| 4 | `banner_id` | uuid | yes |  |  |
| 5 | `actor` | uuid | yes | auth.uid() |  |
| 6 | `actor_label` | text | yes |  |  |
| 7 | `action` | text | no |  |  |
| 8 | `from_status` | text | yes |  |  |
| 9 | `to_status` | text | yes |  |  |
| 10 | `details` | jsonb | no | '{}'::jsonb |  |
| 11 | `at` | timestamp with time zone | no | now() |  |

## `public.cr_info_requests`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `asset_id` → `public.cr_assets` (on delete a), `product_id` → `public.products` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | yes |  |  |
| 3 | `task_id` | uuid | yes |  |  |
| 4 | `asset_id` | uuid | yes |  |  |
| 5 | `missing` | _text[] | no | '{}'::text[] |  |
| 6 | `note` | text | yes |  |  |
| 7 | `priority` | text | no | 'normal'::text |  |
| 8 | `status` | text | no | 'open'::text |  |
| 9 | `requested_by` | uuid | yes | auth.uid() |  |
| 10 | `requested_label` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `answered_by` | uuid | yes |  |  |
| 13 | `answered_label` | text | yes |  |  |
| 14 | `answered_at` | timestamp with time zone | yes |  |  |
| 15 | `answer_note` | text | yes |  |  |

## `public.cr_mgmt_log`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `actor` | uuid | yes | auth.uid() |  |
| 3 | `actor_label` | text | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `entity_id` | text | yes |  |  |
| 6 | `details` | jsonb | no | '{}'::jsonb |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `public.cr_points_adjustments`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `staff_id` → `public.ops_staff` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `staff_id` | uuid | no |  |  |
| 3 | `month` | date | no |  |  |
| 4 | `task_id` | uuid | yes |  |  |
| 5 | `delta` | numeric | no |  |  |
| 6 | `reason` | text | no |  |  |
| 7 | `created_by` | uuid | yes | auth.uid() |  |
| 8 | `created_label` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_private_notes`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `staff_id` → `public.ops_staff` (on delete a), `task_id` → `public.cr_tasks` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `staff_id` | uuid | yes |  |  |
| 3 | `task_id` | uuid | yes |  |  |
| 4 | `body` | text | no |  |  |
| 5 | `author` | uuid | yes | auth.uid() |  |
| 6 | `author_label` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_product_facts`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `field` | text | no |  |  |
| 4 | `value` | text | no |  |  |
| 5 | `source_name` | text | yes |  |  |
| 6 | `source_url` | text | yes |  |  |
| 7 | `verification` | text | no |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `set_by` | uuid | yes | auth.uid() |  |
| 10 | `set_label` | text | yes |  |  |
| 11 | `set_at` | timestamp with time zone | no | now() |  |
| 12 | `superseded_at` | timestamp with time zone | yes |  |  |

## `public.cr_product_flags`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `marketing_priority` | text | no | 'high'::text |  |
| 3 | `bonus_pct` | numeric | yes |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `until` | date | yes |  |  |
| 6 | `set_by` | uuid | yes | auth.uid() |  |
| 7 | `set_label` | text | yes |  |  |
| 8 | `set_at` | timestamp with time zone | no | now() |  |
| 9 | `manual_boost` | numeric | no | 0 |  |
| 10 | `boost_label` | text | yes |  |  |
| 11 | `boost_at` | timestamp with time zone | yes |  |  |

## `public.cr_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | no |  |  |
| 3 | `updated_by` | uuid | yes | auth.uid() |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cr_social_metrics`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `task_id` → `public.cr_tasks` (on delete a)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `platform` | text | no |  |  |
| 4 | `url` | text | yes |  |  |
| 5 | `captured_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 6 | `views` | bigint | yes |  |  |
| 7 | `likes` | bigint | yes |  |  |
| 8 | `comments` | bigint | yes |  |  |
| 9 | `shares` | bigint | yes |  |  |
| 10 | `saves` | bigint | yes |  |  |
| 11 | `clicks` | bigint | yes |  |  |
| 12 | `watch_time_s` | numeric | yes |  |  |
| 13 | `avg_watch_s` | numeric | yes |  |  |
| 14 | `completion_pct` | numeric | yes |  |  |
| 15 | `followers_gained` | bigint | yes |  |  |
| 16 | `source` | text | no | 'manual'::text |  |
| 17 | `entered_by` | uuid | yes | auth.uid() |  |
| 18 | `entered_label` | text | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_targets`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (staff_id, month, version)
- References: `staff_id` → `public.ops_staff` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `staff_id` | uuid | no |  |  |
| 3 | `month` | date | no |  |  |
| 4 | `version` | integer | no |  |  |
| 5 | `weekly` | jsonb | no | '{}'::jsonb |  |
| 6 | `monthly_pieces` | integer | yes |  |  |
| 7 | `target_points` | numeric | yes |  |  |
| 8 | `min_first_pass_pct` | numeric | yes |  |  |
| 9 | `commission` | jsonb | no | '{}'::jsonb |  |
| 10 | `note` | text | yes |  |  |
| 11 | `created_by` | uuid | yes | auth.uid() |  |
| 12 | `created_label` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |

## `public.cr_task_mgmt`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `task_id`
- References: `task_id` → `public.cr_tasks` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `task_id` | uuid | no |  |  |
| 2 | `difficulty` | text | no | 'standard'::text |  |
| 3 | `rating` | smallint | yes |  |  |
| 4 | `exclude` | boolean | no | false |  |
| 5 | `exclude_reason` | text | yes |  |  |
| 6 | `points_override` | numeric | yes |  |  |
| 7 | `override_reason` | text | yes |  |  |
| 8 | `updated_by` | uuid | yes | auth.uid() |  |
| 9 | `updated_label` | text | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cr_tasks`

- Rows ≈ 3 · size 144 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 7
- Primary key: `id`
- References: `assignee` → `public.ops_staff` (on delete a), `campaign_id` → `public.cr_campaigns` (on delete a), `customer_id` → `public.customers` (on delete a), `parent_id` → `public.cr_tasks` (on delete a), `product_id` → `public.products` (on delete a)
- Referenced by 11 tables: public.cr_ai_runs, public.cr_assets, public.cr_comments, public.cr_costs, public.cr_events, public.cr_info_requests, public.cr_points_adjustments, public.cr_private_notes, public.cr_social_metrics, public.cr_task_mgmt, public.cr_tasks
- Used by: 40 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `concept` | text | yes |  |  |
| 4 | `content_type` | text | no |  |  |
| 5 | `category` | text | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `extra_product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 8 | `campaign_id` | uuid | yes |  |  |
| 9 | `customer_id` | uuid | yes |  |  |
| 10 | `parent_id` | uuid | yes |  |  |
| 11 | `platforms` | _text[] | no | '{}'::text[] |  |
| 12 | `language` | text | no | 'ar'::text |  |
| 13 | `priority` | text | no | 'normal'::text |  |
| 14 | `status` | text | no | 'planned'::text |  |
| 15 | `assignee` | uuid | yes |  |  |
| 16 | `source` | text | no | 'self'::text |  |
| 17 | `requested_by` | uuid | yes |  |  |
| 18 | `requested_label` | text | yes |  |  |
| 19 | `request_team` | text | yes |  |  |
| 20 | `reference_links` | _text[] | no | '{}'::text[] |  |
| 21 | `deadline` | date | yes |  |  |
| 22 | `shoot_date` | date | yes |  |  |
| 23 | `scheduled_at` | timestamp with time zone | yes |  |  |
| 24 | `published_at` | timestamp with time zone | yes |  |  |
| 25 | `published_urls` | jsonb | no | '[]'::jsonb |  |
| 26 | `caption_ar` | text | yes |  |  |
| 27 | `caption_en` | text | yes |  |  |
| 28 | `hashtags` | text | yes |  |  |
| 29 | `portal` | jsonb | no | '{}'::jsonb |  |
| 30 | `shots` | jsonb | no | '[]'::jsonb |  |
| 31 | `checklist` | jsonb | no | '[]'::jsonb |  |
| 32 | `brief` | jsonb | no | '{}'::jsonb |  |
| 33 | `accepted_at` | timestamp with time zone | yes |  |  |
| 34 | `first_submitted_at` | timestamp with time zone | yes |  |  |
| 35 | `submitted_at` | timestamp with time zone | yes |  |  |
| 36 | `submit_count` | integer | no | 0 |  |
| 37 | `revision_count` | integer | no | 0 |  |
| 38 | `approved_at` | timestamp with time zone | yes |  |  |
| 39 | `approved_by` | uuid | yes |  |  |
| 40 | `approved_label` | text | yes |  |  |
| 41 | `approved_first_pass` | boolean | yes |  |  |
| 42 | `rejected_at` | timestamp with time zone | yes |  |  |
| 43 | `reel_id` | uuid | yes |  |  |
| 44 | `mkt_asset_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 45 | `created_by` | uuid | yes | auth.uid() |  |
| 46 | `created_label` | text | yes |  |  |
| 47 | `created_at` | timestamp with time zone | no | now() |  |
| 48 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.cr_trends`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 5
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `platform` | text | no |  |  |
| 4 | `url` | text | yes |  |  |
| 5 | `example` | text | yes |  |  |
| 6 | `category` | text | yes |  |  |
| 7 | `status` | text | no | 'new'::text |  |
| 8 | `velocity` | text | yes |  |  |
| 9 | `why_trending` | text | yes |  |  |
| 10 | `why_relevant` | text | yes |  |  |
| 11 | `adaptation` | text | yes |  |  |
| 12 | `effort_level` | text | yes |  |  |
| 13 | `priority` | text | no | 'normal'::text |  |
| 14 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 15 | `sources` | jsonb | no | '[]'::jsonb |  |
| 16 | `first_seen` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 17 | `last_seen` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 18 | `archived` | boolean | no | false |  |
| 19 | `run_id` | uuid | yes |  |  |
| 20 | `created_at` | timestamp with time zone | no | now() |  |
| 21 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.credit_note_requests`

- Rows ≈ 0 · size 120 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 7 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (idempotency_key), (request_no)
- References: `customer_id` → `public.customers` (on delete a), `decided_by` → `public.salespeople` (on delete a), `duplicate_of` → `public.credit_note_requests` (on delete a), `product_id` → `public.products` (on delete a), `related_order_id` → `public.orders` (on delete a), `review_started_by` → `public.salespeople` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.credit_note_requests
- Used by: 12 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_no` | text | yes |  |  |
| 3 | `reason` | text | no |  |  |
| 4 | `status` | text | no | 'draft'::text |  |
| 5 | `customer_id` | uuid | no |  |  |
| 6 | `salesperson_id` | uuid | yes |  |  |
| 7 | `requested_by` | uuid | no | auth.uid() |  |
| 8 | `product_id` | uuid | yes |  |  |
| 9 | `model` | text | yes |  |  |
| 10 | `barcode` | text | yes |  |  |
| 11 | `quantity` | integer | yes |  |  |
| 12 | `related_order_id` | uuid | yes |  |  |
| 13 | `related_invoice_ref` | text | yes |  |  |
| 14 | `store_name` | text | yes |  |  |
| 15 | `brand` | text | yes |  |  |
| 16 | `amount` | numeric | yes |  |  |
| 17 | `other_reason` | text | yes |  |  |
| 18 | `description` | text | yes |  |  |
| 19 | `notes` | text | yes |  |  |
| 20 | `submitted_at` | timestamp with time zone | yes |  |  |
| 21 | `review_started_at` | timestamp with time zone | yes |  |  |
| 22 | `review_started_by` | uuid | yes |  |  |
| 23 | `approved_at` | timestamp with time zone | yes |  |  |
| 24 | `decided_by` | uuid | yes |  |  |
| 25 | `decided_by_name` | text | yes |  |  |
| 26 | `decided_at` | timestamp with time zone | yes |  |  |
| 27 | `decision_comment` | text | yes |  |  |
| 28 | `rejection_reason` | text | yes |  |  |
| 29 | `processed_at` | timestamp with time zone | yes |  |  |
| 30 | `processed_by` | uuid | yes |  |  |
| 31 | `processed_by_name` | text | yes |  |  |
| 32 | `erp_credit_note_no` | text | yes |  |  |
| 33 | `processed_amount` | numeric | yes |  |  |
| 34 | `processing_note` | text | yes |  |  |
| 35 | `cancelled_at` | timestamp with time zone | yes |  |  |
| 36 | `cancel_reason` | text | yes |  |  |
| 37 | `duplicate_of` | uuid | yes |  |  |
| 38 | `idempotency_key` | text | yes |  |  |
| 39 | `created_at` | timestamp with time zone | no | now() |  |
| 40 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.custody_events`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `proof_id` → `public.logistics_proofs` (on delete n), `return_id` → `public.wh_returns` (on delete n), `return_item_id` → `public.wh_return_items` (on delete n), `task_id` → `public.logistics_tasks` (on delete c)
- Used by: 3 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `order_id` | uuid | yes |  |  |
| 4 | `case_id` | uuid | yes |  |  |
| 5 | `request_id` | uuid | yes |  |  |
| 6 | `from_party` | text | no |  |  |
| 7 | `to_party` | text | no |  |  |
| 8 | `by_user` | uuid | yes | auth.uid() |  |
| 9 | `by_label` | text | yes |  |  |
| 10 | `at` | timestamp with time zone | no | now() |  |
| 11 | `qty` | integer | yes |  |  |
| 12 | `packages` | integer | yes |  |  |
| 13 | `proof_id` | uuid | yes |  |  |
| 14 | `note` | text | yes |  |  |
| 15 | `return_id` | uuid | yes |  |  |
| 16 | `return_item_id` | uuid | yes |  |  |
| 17 | `product_id` | uuid | yes |  |  |

## `public.customer_account_health`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `status` | text | no |  |  |
| 3 | `reason` | text | yes |  |  |
| 4 | `set_by` | uuid | yes | auth.uid() |  |
| 5 | `set_by_name` | text | yes |  |  |
| 6 | `set_at` | timestamp with time zone | no | now() |  |

## `public.customer_account_health_log`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `old_status` | text | yes |  |  |
| 4 | `new_status` | text | yes |  |  |
| 5 | `reason` | text | yes |  |  |
| 6 | `set_by` | uuid | yes | auth.uid() |  |
| 7 | `set_by_name` | text | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `public.customer_assignment_history`

- Rows ≈ 0 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `from_salesperson_id` → `public.salespeople` (on delete a), `to_salesperson_id` → `public.salespeople` (on delete a)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('customer_assignment_history_id_seq'::regclass) |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `from_salesperson_id` | uuid | yes |  |  |
| 4 | `to_salesperson_id` | uuid | yes |  |  |
| 5 | `changed_at` | timestamp with time zone | no | now() |  |
| 6 | `changed_by` | uuid | yes | auth.uid() |  |
| 7 | `reason` | text | yes |  |  |

## `public.customer_brief_views`

- Rows ≈ 1 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `user_id` | uuid | no | auth.uid() |  |
| 5 | `mode` | text | yes |  |  |
| 6 | `opened_at` | timestamp with time zone | no | now() |  |

## `public.customer_comm_links`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `whatsapp_group` | text | yes |  |  |
| 3 | `whatsapp_phone` | text | yes |  |  |
| 4 | `email` | text | yes |  |  |
| 5 | `updated_by_name` | text | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.customer_field_sources`

> Where each customer field value came from and whether it is confirmed (release 20261023120000). Written only by private.cdq_merge.

- Rows ≈ 3095 · size 1392 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `customer_id, field, source`
- References: `customer_id` → `public.customers` (on delete c), `field` → `private.cdq_fields` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `field` | text | no |  |  |
| 3 | `source` | text | no |  |  |
| 4 | `value` | text | yes |  |  |
| 5 | `status` | text | no |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `import_key` | text | yes |  |  |
| 8 | `recorded_at` | timestamp with time zone | no | now() |  |
| 9 | `recorded_by` | uuid | yes |  |  |
| 10 | `recorded_by_name` | text | yes |  |  |

## `public.customer_intel_profiles`

- Rows ≈ 316 · size 312 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c), `salesperson_id` → `public.salespeople` (on delete n)
- Used by: 6 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `status` | text | no |  |  |
| 4 | `status_reason` | text | yes |  |  |
| 5 | `value_90` | numeric | yes |  |  |
| 6 | `value_prev_90` | numeric | yes |  |  |
| 7 | `trend_pct` | numeric | yes |  |  |
| 8 | `days_since` | integer | yes |  |  |
| 9 | `median_gap` | numeric | yes |  |  |
| 10 | `avg_monthly_value` | numeric | yes |  |  |
| 11 | `peak_month_value` | numeric | yes |  |  |
| 12 | `top_brand` | text | yes |  |  |
| 13 | `brands_bought` | integer | yes |  |  |
| 14 | `overdue` | numeric | yes |  |  |
| 15 | `oldest_invoice_days` | integer | yes |  |  |
| 16 | `payment_behavior` | text | yes |  |  |
| 17 | `peer_basis` | text | yes |  |  |
| 18 | `peer_gap_brands` | jsonb | yes |  |  |
| 19 | `open_opportunities` | integer | yes |  |  |
| 20 | `opportunity_value` | numeric | yes |  |  |
| 21 | `is_current` | boolean | no | true |  |
| 22 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.customer_profiles`

> Customer details beyond public.customers (contacts, receiving hours, trade name, branches). Same visibility as customers.

- Rows ≈ 307 · size 192 KB · RLS on · policies {'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 1 · triggers 2 · check constraints 24
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 15 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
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
| 26 | `other_branches` | jsonb | no | '[]'::jsonb |  |
| 27 | `customer_notes` | text | yes |  |  |
| 28 | `source` | text | no | 'manual'::text |  |
| 29 | `submitted_at` | timestamp with time zone | yes |  |  |
| 30 | `updated_at` | timestamp with time zone | no | now() |  |
| 31 | `updated_by` | uuid | yes |  |  |
| 32 | `legal_name` | text | yes |  |  |

## `public.customer_push_log`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `title` | text | no |  |  |
| 4 | `body` | text | yes |  |  |
| 5 | `url` | text | yes |  |  |
| 6 | `customer_ids` | _uuid[] | yes |  |  |
| 7 | `devices` | integer | no | 0 |  |
| 8 | `sent_by` | uuid | yes | auth.uid() |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.customer_receipts`

- Rows ≈ 0 · size 896 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (account_code, voucher_no, receipt_date, amount)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 17 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('customer_receipts_id_seq'::regclass) |  |
| 2 | `account_code` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `receipt_date` | date | no |  |  |
| 5 | `voucher_no` | text | no |  |  |
| 6 | `amount` | numeric | no |  |  |
| 7 | `source` | text | no | 'Brains SOA 2026-09-30'::text |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.customer_sales_metrics`

- Rows ≈ 316 · size 328 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 21 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `first_date` | date | yes |  |  |
| 4 | `last_date` | date | yes |  |  |
| 5 | `n_order_days` | integer | yes |  |  |
| 6 | `median_gap` | numeric | yes |  |  |
| 7 | `total_value` | numeric | yes |  |  |
| 8 | `total_units` | numeric | yes |  |  |
| 9 | `avg_monthly_value` | numeric | yes |  |  |
| 10 | `avg_monthly_units` | numeric | yes |  |  |
| 11 | `active_skus_90` | integer | yes |  |  |
| 12 | `total_skus` | integer | yes |  |  |
| 13 | `value_30` | numeric | yes |  |  |
| 14 | `value_prev_30` | numeric | yes |  |  |
| 15 | `value_60` | numeric | yes |  |  |
| 16 | `value_prev_60` | numeric | yes |  |  |
| 17 | `value_90` | numeric | yes |  |  |
| 18 | `value_prev_90` | numeric | yes |  |  |
| 19 | `units_30` | numeric | yes |  |  |
| 20 | `units_prev_30` | numeric | yes |  |  |
| 21 | `orders_30` | integer | yes |  |  |
| 22 | `orders_prev_30` | integer | yes |  |  |
| 23 | `top_brand` | text | yes |  |  |
| 24 | `top_brand_share` | numeric | yes |  |  |
| 25 | `segments` | _text[] | yes |  |  |
| 26 | `days_since` | integer | yes |  |  |
| 27 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.customer_sales_summary`

> AUTHORITATIVE yearly net sales per customer. Sums reconcile with sales_monthly_summary per salesperson.

- Rows ≈ 619 · size 432 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 2 · triggers 2 · check constraints 0
- Primary key: `customer_id, year`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `year` | integer | no |  |  |
| 3 | `customer_code` | text | no |  |  |
| 4 | `sku_count` | integer | no | 0 |  |
| 5 | `net_units` | numeric | no | 0 |  |
| 6 | `net_sales` | numeric | no | 0 |  |
| 7 | `last_positive_month` | date | yes |  |  |
| 8 | `verified` | boolean | no | true |  |
| 9 | `source` | text | no |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |
| 11 | `report_net_sales` | numeric | yes |  |  |
| 12 | `report_net_units` | numeric | yes |  |  |
| 13 | `report_last_month` | date | yes |  |  |
| 14 | `report_cutoff` | date | yes |  |  |
| 15 | `after_report_sales` | numeric | no | 0 |  |
| 16 | `after_report_units` | numeric | no | 0 |  |
| 17 | `last_purchase_date` | date | yes |  |  |
| 18 | `last_invoice_no` | text | yes |  |  |
| 19 | `live_refreshed_at` | timestamp with time zone | yes |  |  |
| 20 | `last_invoice_display_no` | text | yes |  |  |

## `public.customer_site_checks`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `url` | text | no |  |  |
| 4 | `platform` | text | yes |  |  |
| 5 | `status` | text | no |  |  |
| 6 | `pages_scanned` | integer | no | 0 |  |
| 7 | `products_found` | integer | no | 0 |  |
| 8 | `summary` | jsonb | no | '{}'::jsonb |  |
| 9 | `results` | jsonb | no | '[]'::jsonb |  |
| 10 | `error` | text | yes |  |  |
| 11 | `checked_by` | uuid | yes |  |  |
| 12 | `checked_by_name` | text | yes |  |  |
| 13 | `checked_at` | timestamp with time zone | no | now() |  |

## `public.customer_sku_metrics`

- Rows ≈ 8005 · size 9648 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 0
- Primary key: `customer_id, product_id`
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 36 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `n_orders` | integer | no |  |  |
| 5 | `first_date` | date | yes |  |  |
| 6 | `last_date` | date | yes |  |  |
| 7 | `total_units` | numeric | yes |  |  |
| 8 | `net_units` | numeric | yes |  |  |
| 9 | `total_value` | numeric | yes |  |  |
| 10 | `avg_qty` | numeric | yes |  |  |
| 11 | `median_qty` | numeric | yes |  |  |
| 12 | `p25_qty` | numeric | yes |  |  |
| 13 | `p75_qty` | numeric | yes |  |  |
| 14 | `max_qty` | numeric | yes |  |  |
| 15 | `last_qty` | numeric | yes |  |  |
| 16 | `recent_avg_qty` | numeric | yes |  |  |
| 17 | `prior_avg_qty` | numeric | yes |  |  |
| 18 | `avg_gap` | numeric | yes |  |  |
| 19 | `median_gap` | numeric | yes |  |  |
| 20 | `gap_cv` | numeric | yes |  |  |
| 21 | `orders_30` | integer | yes |  |  |
| 22 | `orders_prev_30` | integer | yes |  |  |
| 23 | `orders_60` | integer | yes |  |  |
| 24 | `orders_prev_60` | integer | yes |  |  |
| 25 | `orders_90` | integer | yes |  |  |
| 26 | `orders_prev_90` | integer | yes |  |  |
| 27 | `units_90` | numeric | yes |  |  |
| 28 | `units_prev_90` | numeric | yes |  |  |
| 29 | `value_90` | numeric | yes |  |  |
| 30 | `value_prev_90` | numeric | yes |  |  |
| 31 | `days_since` | integer | yes |  |  |
| 32 | `expected_next` | date | yes |  |  |
| 33 | `days_overdue` | integer | yes |  |  |
| 34 | `confidence` | text | yes |  |  |
| 35 | `status` | text | yes |  |  |
| 36 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.customer_touchpoints`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 3 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 13 DB functions; edge fn: secretary; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `user_id` | uuid | no | auth.uid() |  |
| 5 | `mode` | text | no | 'call'::text |  |
| 6 | `outcome` | text | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `qty` | numeric | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `next_date` | date | yes |  |  |
| 11 | `recommended` | jsonb | yes |  |  |
| 12 | `opportunity_id` | uuid | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |

## `public.customers`

- Rows ≈ 625 · size 1160 KB · RLS on · policies {'SELECT': 2, 'UPDATE': 3, 'DELETE': 1, 'INSERT': 2, 'ALL': 1} · indexes 6 · triggers 9 · check constraints 0
- Primary key: `id` · Unique: (customer_code)
- References: `created_by` → `public.salespeople` (on delete a), `merged_into` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete n)
- Referenced by 151 tables: erp.customer_map, private.aramex_jobs, private.cdq_info_links, private.cdq_sheet_rows, private.certificates, private.cov_candidates, private.cov_form_links, private.cov_form_submissions, private.cov_jobs, private.cov_locations, private.cov_place_sites, private.cp_candidates, private.cp_exceptions, private.cp_offer_customers, private.cp_profiles, private.cp_rules, private.credit_limit_state, private.credit_policy, private.cust_otp, private.erp_item_sales_customer, private.frappe_customer_map, private.hs_new_customers, private.launch_recipients, private.mi_invoices, private.mnt_credit_batches, p
- Used by: 585 DB functions; frontend direct (PostgREST); edge fn: agent-chat,opp-message,secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_code` | text | yes |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `city` | text | yes |  |  |
| 5 | `channel` | text | yes |  |  |
| 6 | `salesperson_id` | uuid | yes |  | CURRENT owner of the customer (source of truth for access, receivables and follow-up). Brains invoice-level salesperson  |
| 7 | `credit_limit` | numeric | yes | 0 |  |
| 8 | `payment_terms_days` | integer | yes | 30 |  |
| 9 | `status` | text | no | 'active'::text |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `merged_into` | uuid | yes |  | Set on an OLD ERP account when the customer opened a new account (e.g. tax ID change). Points to the latest account, whi |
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
| 25 | `erp_pending` | boolean | no | false | true = added in the app, accounting still has to open the account in the ERP and set customer_code |
| 26 | `default_receiver_name` | text | yes |  |  |
| 27 | `default_receiver_phone` | text | yes |  |  |
| 28 | `erp_balance` | numeric | yes |  |  |
| 29 | `erp_balance_at` | timestamp with time zone | yes |  |  |
| 30 | `location_url` | text | yes |  | Google Maps link of the delivery location (from the rep: pasted link or phone GPS). |
| 31 | `location_lat` | numeric | yes |  |  |
| 32 | `location_lng` | numeric | yes |  |  |
| 33 | `promissory_due_at` | timestamp with time zone | yes |  |  |
| 34 | `validated_address` | text | yes |  |  |
| 35 | `delivery_notes` | text | yes |  |  |
| 36 | `access_notes` | text | yes |  |  |
| 37 | `district` | text | yes |  |  |
| 38 | `location_verified_at` | timestamp with time zone | yes |  |  |

## `public.delivery_city_aliases`

> City spellings (Arabic/English, normalised by private.dlv_norm) → city. zone_code set = local delivery zone (RIYADH/JEDDAH); null = courier city. Management edits via dlv_city_save. Unknown spelling → ADDRESS_REVIEW_REQUIRED. · Server-side 

- Rows ≈ 0 · size 80 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `alias_norm`
- References: `zone_code` → `public.delivery_zones` (on delete a)
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `alias_norm` | text | no |  |  |
| 2 | `alias` | text | no |  |  |
| 3 | `city_code` | text | no |  |  |
| 4 | `city_ar` | text | no |  |  |
| 5 | `city_en` | text | yes |  |  |
| 6 | `zone_code` | text | yes |  |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `note` | text | yes |  |  |
| 9 | `updated_by` | uuid | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.delivery_zones`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- References: `default_driver` → `public.ops_staff` (on delete a)
- Referenced by 2 tables: public.delivery_city_aliases, public.ops_staff
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | yes |  |  |
| 4 | `match_pattern` | text | no |  |  |
| 5 | `default_driver` | uuid | yes |  |  |
| 6 | `start_label` | text | yes |  |  |
| 7 | `start_url` | text | yes |  |  |
| 8 | `start_lat` | double precision | yes |  |  |
| 9 | `start_lng` | double precision | yes |  |  |
| 10 | `work_start` | time without time zone | no | '08:00:00'::time without time zone |  |
| 11 | `work_end` | time without time zone | no | '17:00:00'::time without time zone |  |
| 12 | `avg_speed_kmh` | numeric | no | 28 |  |
| 13 | `active` | boolean | no | true |  |
| 14 | `sort` | integer | no | 0 |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.display_links`

- Rows ≈ 44 · size 128 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (token)
- References: `customer_id` → `public.customers` (on delete c), `playlist_id` → `public.display_playlists` (on delete c)
- Used by: 19 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `token` | text | no |  |  |
| 3 | `playlist_id` | uuid | no |  |  |
| 4 | `label` | text | yes |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `created_by` | uuid | yes |  |  |
| 7 | `created_label` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `expires_at` | timestamp with time zone | yes |  |  |
| 10 | `revoked_at` | timestamp with time zone | yes |  |  |
| 11 | `revoked_label` | text | yes |  |  |
| 12 | `last_opened_at` | timestamp with time zone | yes |  |  |
| 13 | `opens` | integer | no | 0 |  |
| 14 | `tv_code` | text | yes |  |  |
| 15 | `screen` | text | yes |  |  |

## `public.display_playlists`

- Rows ≈ 23 · size 1696 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 0 · check constraints 13
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete c), `for_customer_id` → `public.customers` (on delete n)
- Referenced by 1 tables: public.display_links
- Used by: 26 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `owner_kind` | text | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `staff_user` | uuid | yes |  |  |
| 6 | `mode` | text | no | 'videos'::text |  |
| 7 | `brands` | _text[] | no | '{}'::text[] |  |
| 8 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 9 | `video_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 10 | `shuffle` | boolean | no | false |  |
| 11 | `loop_play` | boolean | no | true |  |
| 12 | `muted` | boolean | no | true |  |
| 13 | `archived` | boolean | no | false |  |
| 14 | `created_label` | text | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |
| 17 | `kind` | text | no | 'playlist'::text |  |
| 18 | `logo_path` | text | yes |  |  |
| 19 | `for_customer_id` | uuid | yes |  |  |
| 20 | `logo_data` | text | yes |  |  |
| 21 | `screen` | text | no | 'landscape'::text |  |
| 22 | `screen_rotate` | integer | no | 90 |  |
| 23 | `cta_url` | text | yes |  |  |
| 24 | `cta_title` | text | yes |  |  |
| 25 | `cta_text` | text | yes |  |  |
| 26 | `cta_button` | text | yes |  |  |
| 27 | `cta_tags` | _text[] | yes |  |  |
| 28 | `cta_idle_s` | integer | yes |  |  |

## `public.display_sample_movements`

- Rows ≈ 21 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `request_id` → `public.display_sample_requests` (on delete a), `salesperson_id` → `public.salespeople` (on delete a), `unit_id` → `public.display_sample_units` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `unit_id` | uuid | no |  |  |
| 3 | `request_id` | uuid | yes |  |  |
| 4 | `at` | timestamp with time zone | no | now() |  |
| 5 | `actor` | uuid | yes | auth.uid() |  |
| 6 | `actor_name` | text | yes |  |  |
| 7 | `action` | text | no |  |  |
| 8 | `from_status` | text | yes |  |  |
| 9 | `to_status` | text | yes |  |  |
| 10 | `from_location` | text | yes |  |  |
| 11 | `to_location` | text | yes |  |  |
| 12 | `customer_id` | uuid | yes |  |  |
| 13 | `salesperson_id` | uuid | yes |  |  |
| 14 | `note` | text | yes |  |  |
| 15 | `data` | jsonb | yes |  |  |

## `public.display_sample_request_items`

- Rows ≈ 7 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (request_id, line_no), (request_id, product_id)
- References: `product_id` → `public.products` (on delete a), `request_id` → `public.display_sample_requests` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_id` | uuid | no |  |  |
| 3 | `line_no` | integer | no |  |  |
| 4 | `product_id` | uuid | no |  |  |
| 5 | `model` | text | yes |  |  |
| 6 | `barcode` | text | yes |  |  |
| 7 | `quantity` | integer | no |  |  |
| 8 | `transferred_qty` | integer | no | 0 |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.display_sample_requests`

- Rows ≈ 2 · size 128 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 7 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (idempotency_key), (request_no)
- References: `customer_id` → `public.customers` (on delete a), `decided_by` → `public.salespeople` (on delete a), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a), `wh_task_id` → `public.logistics_tasks` (on delete a)
- Referenced by 3 tables: public.display_sample_movements, public.display_sample_request_items, public.display_sample_units
- Used by: 14 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_no` | text | yes |  |  |
| 3 | `status` | text | no | 'submitted'::text |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `requested_by` | uuid | no | auth.uid() |  |
| 7 | `product_id` | uuid | no |  |  |
| 8 | `model` | text | yes |  |  |
| 9 | `barcode` | text | yes |  |  |
| 10 | `quantity` | integer | no |  |  |
| 11 | `reason` | text | no |  |  |
| 12 | `needed_date` | date | yes |  |  |
| 13 | `branch` | text | yes |  |  |
| 14 | `expected_return_date` | date | yes |  |  |
| 15 | `notes` | text | yes |  |  |
| 16 | `decided_by` | uuid | yes |  |  |
| 17 | `decided_by_name` | text | yes |  |  |
| 18 | `decided_at` | timestamp with time zone | yes |  |  |
| 19 | `decision_comment` | text | yes |  |  |
| 20 | `rejection_reason` | text | yes |  |  |
| 21 | `transferred_qty` | integer | no | 0 |  |
| 22 | `wh_task_id` | uuid | yes |  |  |
| 23 | `ready_at` | timestamp with time zone | yes |  |  |
| 24 | `issued_at` | timestamp with time zone | yes |  |  |
| 25 | `issued_to` | text | yes |  |  |
| 26 | `cancelled_at` | timestamp with time zone | yes |  |  |
| 27 | `cancel_reason` | text | yes |  |  |
| 28 | `idempotency_key` | text | yes |  |  |
| 29 | `created_at` | timestamp with time zone | no | now() |  |
| 30 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.display_sample_units`

- Rows ≈ 7 · size 136 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 8 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (sample_no)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `request_id` → `public.display_sample_requests` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 2 tables: private.rpl_items, public.display_sample_movements
- Used by: 26 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `sample_no` | text | yes |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `model` | text | yes |  |  |
| 5 | `sku` | text | yes |  |  |
| 6 | `barcode` | text | yes |  |  |
| 7 | `serial_no` | text | yes |  |  |
| 8 | `condition` | text | no | 'new'::text |  |
| 9 | `status` | text | no | 'available'::text |  |
| 10 | `warehouse` | text | no | 'RIYADH'::text |  |
| 11 | `location` | text | yes |  |  |
| 12 | `customer_id` | uuid | yes |  |  |
| 13 | `salesperson_id` | uuid | yes |  |  |
| 14 | `request_id` | uuid | yes |  |  |
| 15 | `issued_at` | timestamp with time zone | yes |  |  |
| 16 | `at_customer_at` | timestamp with time zone | yes |  |  |
| 17 | `expected_return_date` | date | yes |  |  |
| 18 | `returned_at` | timestamp with time zone | yes |  |  |
| 19 | `source` | text | no | 'sellable_transfer'::text |  |
| 20 | `erp_transfer_ref` | text | yes |  |  |
| 21 | `notes` | text | yes |  |  |
| 22 | `created_by` | uuid | yes | auth.uid() |  |
| 23 | `created_at` | timestamp with time zone | no | now() |  |
| 24 | `updated_at` | timestamp with time zone | no | now() |  |
| 25 | `work_state` | text | no | 'working'::text | يعمل / يعمل بعطل / لا يعمل نهائياً (release 20261201090000) |
| 26 | `faults` | _text[] | no | '{}'::text[] | Fault codes for a faulty piece: mic, gps, screen, recording, rear_camera, wifi, power, memory_card, buttons, speaker, ot |
| 27 | `fault_note` | text | yes |  |  |

## `public.display_video_events`

- Rows ≈ 2734 · size 848 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (video_id, kind, who, slot)
- References: `video_id` → `public.display_videos` (on delete c)
- Used by: 1 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('display_video_events_id_seq'::regclass) |  |
| 2 | `video_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `who` | text | no |  |  |
| 5 | `slot` | timestamp with time zone | no |  |  |
| 6 | `link_id` | uuid | yes |  |  |
| 7 | `customer_id` | uuid | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `public.display_videos`

> In-store display videos («فيديوهات شاشات العرض»): landscape only, measured from the real media; RPC only (dv_*, portal_dv_*, portal_display_*).

- Rows ≈ 596 · size 992 KB · RLS on · policies {'ALL': 1} · indexes 8 · triggers 0 · check constraints 23
- Primary key: `id`
- References: `product_id` → `public.products` (on delete n)
- Referenced by 4 tables: public.display_video_events, public.dv_candidates, public.dv_translations
- Used by: 42 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `source_kind` | text | no |  |  |
| 3 | `source_table` | text | yes |  |  |
| 4 | `source_ref` | uuid | yes |  |  |
| 5 | `source_url` | text | no |  |  |
| 6 | `fetch_url` | text | yes |  |  |
| 7 | `rights` | text | no | 'unknown'::text |  |
| 8 | `rights_note` | text | yes |  |  |
| 9 | `brand_key` | text | yes |  |  |
| 10 | `product_id` | uuid | yes |  |  |
| 11 | `title_ar` | text | yes |  |  |
| 12 | `title_en` | text | yes |  |  |
| 13 | `description_ar` | text | yes |  |  |
| 14 | `width` | integer | yes |  |  |
| 15 | `height` | integer | yes |  |  |
| 16 | `duration_s` | numeric | yes |  |  |
| 17 | `fps` | numeric | yes |  |  |
| 18 | `codec` | text | yes |  |  |
| 19 | `container` | text | yes |  |  |
| 20 | `has_audio` | boolean | yes |  |  |
| 21 | `file_bytes` | bigint | yes |  |  |
| 22 | `sha256` | text | yes |  |  |
| 23 | `orientation` | text | no | 'unknown'::text |  |
| 24 | `measured_by` | text | yes |  |  |
| 25 | `measured_at` | timestamp with time zone | yes |  |  |
| 26 | `original_path` | text | yes |  |  |
| 27 | `play_path` | text | yes |  |  |
| 28 | `play_width` | integer | yes |  |  |
| 29 | `play_height` | integer | yes |  |  |
| 30 | `play_bytes` | bigint | yes |  |  |
| 31 | `poster_path` | text | yes |  |  |
| 32 | `process_status` | text | no | 'queued'::text |  |
| 33 | `process_error` | text | yes |  |  |
| 34 | `process_attempts` | integer | no | 0 |  |
| 35 | `process_token` | uuid | yes |  |  |
| 36 | `process_started_at` | timestamp with time zone | yes |  |  |
| 37 | `processed_at` | timestamp with time zone | yes |  |  |
| 38 | `status` | text | no | 'review'::text |  |
| 39 | `status_note` | text | yes |  |  |
| 40 | `priority` | integer | no | 0 |  |
| 41 | `playlist_eligible` | boolean | no | true |  |
| 42 | `plays` | integer | no | 0 |  |
| 43 | `downloads` | integer | no | 0 |  |
| 44 | `errors` | integer | no | 0 |  |
| 45 | `last_error_at` | timestamp with time zone | yes |  |  |
| 46 | `created_by` | uuid | yes |  |  |
| 47 | `created_label` | text | yes |  |  |
| 48 | `created_at` | timestamp with time zone | no | now() |  |
| 49 | `updated_at` | timestamp with time zone | no | now() |  |
| 50 | `approved_by` | uuid | yes |  |  |
| 51 | `approved_label` | text | yes |  |  |
| 52 | `approved_at` | timestamp with time zone | yes |  |  |
| 53 | `deleted_from` | text | yes |  |  |
| 54 | `deleted_at` | timestamp with time zone | yes |  |  |
| 55 | `deleted_by` | uuid | yes |  |  |
| 56 | `deleted_label` | text | yes |  |  |
| 57 | `youtube_id` | text | yes |  |  |
| 58 | `reel_id` | uuid | yes |  |  |

## `public.doc_dispatch`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Referenced by 1 tables: public.doc_dispatch_events
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `doc_type` | text | no |  |  |
| 4 | `doc_no` | text | yes |  |  |
| 5 | `doc_date` | date | yes |  |  |
| 6 | `file_path` | text | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `status` | text | no | 'ready'::text |  |
| 9 | `assigned_by` | uuid | yes | auth.uid() |  |
| 10 | `assigned_by_name` | text | yes |  |  |
| 11 | `sent_by` | uuid | yes |  |  |
| 12 | `sent_by_name` | text | yes |  |  |
| 13 | `sent_at` | timestamp with time zone | yes |  |  |
| 14 | `channel` | text | yes |  |  |
| 15 | `proof_path` | text | yes |  |  |
| 16 | `last_note` | text | yes |  |  |
| 17 | `attempts` | integer | no | 0 |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.doc_dispatch_events`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `dispatch_id` → `public.doc_dispatch` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `dispatch_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes | auth.uid() |  |
| 5 | `actor_name` | text | yes |  |  |
| 6 | `status` | text | no |  |  |
| 7 | `channel` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `proof_path` | text | yes |  |  |

## `public.dsn_asset_prep`

- Rows ≈ 51 · size 120 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `asset_id`
- References: `asset_id` → `public.mkt_assets` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `asset_id` | uuid | no |  |  |
| 2 | `url` | text | no |  |  |
| 3 | `ok` | boolean | no |  |  |
| 4 | `reason` | text | yes |  |  |
| 5 | `src_w` | integer | yes |  |  |
| 6 | `src_h` | integer | yes |  |  |
| 7 | `bbox` | jsonb | yes |  |  |
| 8 | `white_edge` | numeric | yes |  |  |
| 9 | `touches_edge` | boolean | yes |  |  |
| 10 | `prep_path` | text | yes |  |  |
| 11 | `prep_w` | integer | yes |  |  |
| 12 | `prep_h` | integer | yes |  |  |
| 13 | `prepared_at` | timestamp with time zone | no | now() |  |

## `public.dsn_designs`

- Rows ≈ 685 · size 2624 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (design_date, format, item_id)
- References: `format` → `public.dsn_formats` (on delete a), `item_id` → `public.mkt_items` (on delete a), `run_id` → `public.dsn_runs` (on delete n)
- Referenced by 2 tables: private.hfd_jobs, public.dsn_events
- Used by: 19 DB functions; edge fn: ai-designer; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `run_id` | uuid | yes |  |  |
| 3 | `design_date` | date | no |  |  |
| 4 | `format` | text | no |  |  |
| 5 | `item_id` | uuid | no |  |  |
| 6 | `product_id` | uuid | no |  |  |
| 7 | `brand_key` | text | no |  |  |
| 8 | `model` | text | yes |  |  |
| 9 | `name_en` | text | yes |  |  |
| 10 | `name_ar` | text | yes |  |  |
| 11 | `sku` | text | yes |  |  |
| 12 | `barcode` | text | yes |  |  |
| 13 | `slot` | text | no |  |  |
| 14 | `rank` | integer | yes |  |  |
| 15 | `score` | numeric | yes |  |  |
| 16 | `reasons` | jsonb | no | '[]'::jsonb |  |
| 17 | `metrics` | jsonb | no | '{}'::jsonb |  |
| 18 | `badge` | text | yes |  |  |
| 19 | `badge_label_ar` | text | yes |  |  |
| 20 | `source_asset_id` | uuid | yes |  |  |
| 21 | `source_url` | text | yes |  |  |
| 22 | `source_info` | jsonb | yes |  |  |
| 23 | `concept` | jsonb | yes |  |  |
| 24 | `headline_ar` | text | yes |  |  |
| 25 | `hero_word` | text | yes |  |  |
| 26 | `features_ar` | jsonb | no | '[]'::jsonb |  |
| 27 | `caption_ar` | text | yes |  |  |
| 28 | `copy_source` | text | yes |  |  |
| 29 | `image_path` | text | yes |  |  |
| 30 | `width` | integer | yes |  |  |
| 31 | `height` | integer | yes |  |  |
| 32 | `bytes` | integer | yes |  |  |
| 33 | `status` | text | no | 'planned'::text |  |
| 34 | `qc` | jsonb | no | '{}'::jsonb |  |
| 35 | `qc_score` | integer | yes |  |  |
| 36 | `qc_flags` | _text[] | no | '{}'::text[] |  |
| 37 | `auto_rejected` | boolean | no | false |  |
| 38 | `attempts` | integer | no | 0 |  |
| 39 | `last_error` | text | yes |  |  |
| 40 | `claimed_at` | timestamp with time zone | yes |  |  |
| 41 | `generated_at` | timestamp with time zone | yes |  |  |
| 42 | `reviewed_by` | uuid | yes |  |  |
| 43 | `reviewed_label` | text | yes |  |  |
| 44 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 45 | `review_note` | text | yes |  |  |
| 46 | `created_at` | timestamp with time zone | no | now() |  |
| 47 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.dsn_events`

- Rows ≈ 1 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `design_id` → `public.dsn_designs` (on delete c)
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `design_id` | uuid | no |  |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `at` | timestamp with time zone | no | now() |  |

## `public.dsn_formats`

- Rows ≈ 2 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `code`
- Referenced by 2 tables: public.dsn_designs, public.dsn_runs
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `label_ar` | text | no |  |  |
| 3 | `width` | integer | no |  |  |
| 4 | `height` | integer | no |  |  |
| 5 | `aspect` | text | no |  |  |
| 6 | `active` | boolean | no | true |  |
| 7 | `sort` | integer | no | 0 |  |

## `public.dsn_product_flags`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `item_id`
- References: `item_id` → `public.mkt_items` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_id` | uuid | no |  |  |
| 2 | `priority` | integer | no | 0 |  |
| 3 | `promo_label_ar` | text | yes |  |  |
| 4 | `promo_until` | date | yes |  |  |
| 5 | `preorder` | boolean | no | false |  |
| 6 | `new_until` | date | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `updated_by` | uuid | yes |  |  |
| 9 | `updated_label` | text | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.dsn_runs`

- Rows ≈ 29 · size 88 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (run_date, format)
- References: `ai_run_id` → `public.ai_agent_runs` (on delete n), `format` → `public.dsn_formats` (on delete a)
- Referenced by 1 tables: public.dsn_designs
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `run_date` | date | no |  |  |
| 3 | `format` | text | no |  |  |
| 4 | `status` | text | no | 'rendering'::text |  |
| 5 | `trigger` | text | no | 'schedule'::text |  |
| 6 | `planned` | integer | no | 0 |  |
| 7 | `replans` | integer | no | 0 |  |
| 8 | `summary` | jsonb | no | '{}'::jsonb |  |
| 9 | `error` | text | yes |  |  |
| 10 | `started_at` | timestamp with time zone | no | now() |  |
| 11 | `finished_at` | timestamp with time zone | yes |  |  |
| 12 | `created_by` | uuid | yes |  |  |
| 13 | `ai_run_id` | uuid | yes |  |  |

## `public.dsn_settings`

- Rows ≈ 4 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | no |  |  |
| 3 | `updated_at` | timestamp with time zone | no | now() |  |
| 4 | `updated_by` | uuid | yes |  |  |

## `public.dv_brand_channels`

> Verified video channels → brand. official / regional_official = strong evidence for THAT brand only; retailer = several brands, content evidence needed; blocked = never used. RPC only (dv_brand_channels_list / dv_brand_channel_save).

- Rows ≈ 49 · size 88 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (platform, channel_id)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `platform` | text | no | 'youtube'::text |  |
| 3 | `channel_id` | text | yes |  |  |
| 4 | `channel_name` | text | no |  |  |
| 5 | `brand_key` | text | no |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `verified_how` | text | no | 'reviewed list'::text |  |
| 8 | `note` | text | yes |  |  |
| 9 | `active` | boolean | no | true |  |
| 10 | `updated_label` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.dv_candidates`

- Rows ≈ 10359 · size 112072 KB · RLS on · policies {'ALL': 1} · indexes 8 · triggers 1 · check constraints 17
- Primary key: `id` · Unique: (platform, platform_id)
- References: `display_video_id` → `public.display_videos` (on delete n), `dup_of` → `public.dv_candidates` (on delete n), `first_run` → `public.dv_discovery_runs` (on delete n), `last_run` → `public.dv_discovery_runs` (on delete n)
- Referenced by 1 tables: public.dv_candidates
- Used by: 25 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `platform` | text | no |  |  |
| 3 | `platform_id` | text | no |  |  |
| 4 | `url` | text | no |  |  |
| 5 | `title` | text | yes |  |  |
| 6 | `description` | text | yes |  |  |
| 7 | `channel` | text | yes |  |  |
| 8 | `channel_id` | text | yes |  |  |
| 9 | `channel_verified` | boolean | yes |  |  |
| 10 | `source_class` | text | no | 'third_party'::text |  |
| 11 | `brand_key` | text | yes |  |  |
| 12 | `model_keys` | _text[] | no | '{}'::text[] |  |
| 13 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 14 | `model_confidence` | text | no | 'verification_required'::text |  |
| 15 | `model_basis` | text | yes |  |  |
| 16 | `language` | text | yes |  |  |
| 17 | `langs` | _text[] | no | '{}'::text[] |  |
| 18 | `published_on` | date | yes |  |  |
| 19 | `discovered_at` | timestamp with time zone | no | now() |  |
| 20 | `duration_s` | numeric | yes |  |  |
| 21 | `width` | integer | yes |  |  |
| 22 | `height` | integer | yes |  |  |
| 23 | `fps` | numeric | yes |  |  |
| 24 | `orientation` | text | no | 'unknown'::text |  |
| 25 | `is_short` | boolean | no | false |  |
| 26 | `thumb_url` | text | yes |  |  |
| 27 | `views` | bigint | yes |  |  |
| 28 | `license` | text | yes |  |  |
| 29 | `video_type` | text | no | 'other_review'::text |  |
| 30 | `tv_ready` | boolean | no | false |  |
| 31 | `quality_score` | integer | yes |  |  |
| 32 | `score_parts` | jsonb | no | '{}'::jsonb |  |
| 33 | `rights_status` | text | no | 'permission_required'::text |  |
| 34 | `rights_note` | text | yes |  |  |
| 35 | `playback_status` | text | no | 'unverified'::text |  |
| 36 | `dup_of` | uuid | yes |  |  |
| 37 | `dup_kind` | text | yes |  |  |
| 38 | `approval` | text | no | 'candidate'::text |  |
| 39 | `decision_note` | text | yes |  |  |
| 40 | `decided_by` | uuid | yes |  |  |
| 41 | `decided_label` | text | yes |  |  |
| 42 | `decided_at` | timestamp with time zone | yes |  |  |
| 43 | `display_video_id` | uuid | yes |  |  |
| 44 | `found_by` | _text[] | no | '{}'::text[] |  |
| 45 | `first_run` | uuid | yes |  |  |
| 46 | `last_run` | uuid | yes |  |  |
| 47 | `last_verified_at` | timestamp with time zone | yes |  |  |
| 48 | `updated_at` | timestamp with time zone | no | now() |  |
| 49 | `match_state` | text | no | 'discovered'::text |  |
| 50 | `match_scope` | text | yes |  |  |
| 51 | `resolved_brand` | text | yes |  |  |
| 52 | `brand_evidence` | text | yes |  |  |
| 53 | `model_evidence` | text | yes |  |  |
| 54 | `sku_evidence` | text | yes |  |  |
| 55 | `language_evidence` | text | yes |  |  |
| 56 | `lang_meta` | text | yes |  |  |
| 57 | `family_key` | text | yes |  |  |
| 58 | `conflicts` | _text[] | no | '{}'::text[] |  |
| 59 | `match_evidence` | jsonb | yes |  |  |
| 60 | `match_version` | text | yes |  |  |
| 61 | `matched_at` | timestamp with time zone | yes |  |  |
| 62 | `review_kind` | text | yes |  |  |
| 63 | `review_reason` | text | yes |  |  |
| 64 | `archive_kind` | text | yes |  |  |
| 65 | `archive_reason` | text | yes |  |  |
| 66 | `archived_at` | timestamp with time zone | yes |  |  |
| 67 | `archived_had_stock` | boolean | yes |  |  |
| 68 | `resurfaced_at` | timestamp with time zone | yes |  |  |
| 69 | `pre_v2` | jsonb | yes |  |  |

## `public.dv_discovery_requests`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `run_id` → `public.dv_discovery_runs` (on delete a)
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `scope` | text | no |  |  |
| 3 | `brand_key` | text | yes |  |  |
| 4 | `model_key` | text | yes |  |  |
| 5 | `category` | text | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `status` | text | no | 'queued'::text |  |
| 8 | `requested_by` | uuid | yes |  |  |
| 9 | `requested_label` | text | yes |  |  |
| 10 | `requested_at` | timestamp with time zone | no | now() |  |
| 11 | `started_at` | timestamp with time zone | yes |  |  |
| 12 | `finished_at` | timestamp with time zone | yes |  |  |
| 13 | `run_id` | uuid | yes |  |  |
| 14 | `result` | jsonb | yes |  |  |

## `public.dv_discovery_runs`

- Rows ≈ 2 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Referenced by 3 tables: public.dv_candidates, public.dv_discovery_requests
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `runner` | text | yes |  |  |
| 4 | `scope` | jsonb | no | '{}'::jsonb |  |
| 5 | `status` | text | no | 'running'::text |  |
| 6 | `started_at` | timestamp with time zone | no | now() |  |
| 7 | `finished_at` | timestamp with time zone | yes |  |  |
| 8 | `searches` | integer | no | 0 |  |
| 9 | `results` | integer | no | 0 |  |
| 10 | `candidates` | integer | no | 0 |  |
| 11 | `new_candidates` | integer | no | 0 |  |
| 12 | `sources` | jsonb | no | '[]'::jsonb |  |
| 13 | `note` | text | yes |  |  |

## `public.dv_translations`

> «قابل للترجمة»: TV films with foreign on-screen text; Arabic re-made only after a person's OK (RPC only: dv_translation*).

- Rows ≈ 5 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 5
- Primary key: `id` · Unique: (video_id)
- References: `result_video_id` → `public.display_videos` (on delete n), `video_id` → `public.display_videos` (on delete c)
- Used by: 16 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `video_id` | uuid | no |  |  |
| 3 | `lang` | text | no |  |  |
| 4 | `reason` | text | yes |  |  |
| 5 | `state` | text | no | 'waiting_ok'::text |  |
| 6 | `source_path` | text | yes |  |  |
| 7 | `source_label` | text | yes |  |  |
| 8 | `go_live_direct` | boolean | no | false |  |
| 9 | `ok_by` | uuid | yes |  |  |
| 10 | `ok_label` | text | yes |  |  |
| 11 | `ok_at` | timestamp with time zone | yes |  |  |
| 12 | `cues` | jsonb | yes |  |  |
| 13 | `frames_ref` | text | yes |  |  |
| 14 | `result_video_id` | uuid | yes |  |  |
| 15 | `credits_used` | numeric | no | 0 |  |
| 16 | `note` | text | yes |  |  |
| 17 | `attempts` | integer | no | 0 |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.executive_briefs`

- Rows ≈ 13 · size 264 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (period, brief_date)
- References: `run_id` → `public.ai_agent_runs` (on delete n)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `run_id` | uuid | yes |  |  |
| 3 | `period` | text | no |  |  |
| 4 | `brief_date` | date | no |  |  |
| 5 | `headline` | text | yes |  |  |
| 6 | `kpis` | jsonb | no | '{}'::jsonb |  |
| 7 | `top_actions` | jsonb | no | '[]'::jsonb |  |
| 8 | `risks` | jsonb | no | '[]'::jsonb |  |
| 9 | `opportunities` | jsonb | no | '[]'::jsonb |  |
| 10 | `sections` | jsonb | no | '[]'::jsonb |  |
| 11 | `data_notes` | jsonb | no | '[]'::jsonb |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |

## `public.expense_anomalies`

- Rows ≈ 2 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (dedup_key)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('expense_anomalies_id_seq'::regclass) |  |
| 2 | `dedup_key` | text | no |  |  |
| 3 | `code` | text | no |  |  |
| 4 | `severity` | text | no |  |  |
| 5 | `confidence` | text | no |  |  |
| 6 | `month` | date | no |  |  |
| 7 | `subject_type` | text | no |  |  |
| 8 | `subject_key` | text | yes |  |  |
| 9 | `subject_label` | text | yes |  |  |
| 10 | `subject_user` | uuid | yes |  |  |
| 11 | `salesperson_id` | uuid | yes |  |  |
| 12 | `title_ar` | text | no |  |  |
| 13 | `detail_ar` | text | no |  |  |
| 14 | `amount` | numeric | yes |  |  |
| 15 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 16 | `expense_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 17 | `context_note` | text | yes |  |  |
| 18 | `status` | text | no | 'open'::text |  |
| 19 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 20 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 21 | `last_scan` | bigint | yes |  |  |
| 22 | `reviewed_by` | uuid | yes |  |  |
| 23 | `reviewed_by_name` | text | yes |  |  |
| 24 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 25 | `review_note` | text | yes |  |  |

## `public.expense_approval_rules`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `category_id` → `public.expense_categories` (on delete a)
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `min_amount` | numeric | no | 0 |  |
| 4 | `category_id` | uuid | yes |  |  |
| 5 | `department` | text | yes |  |  |
| 6 | `requires` | text | no | 'management'::text |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `created_by` | uuid | yes | auth.uid() |  |
| 9 | `created_by_name` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expense_budgets`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id`
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `scope` | text | no |  |  |
| 3 | `scope_key` | text | yes |  |  |
| 4 | `month` | date | yes |  |  |
| 5 | `amount` | numeric | no |  |  |
| 6 | `thresholds` | _int4[] | no | '{70,90,100}'::integer[] |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `note` | text | yes |  |  |
| 9 | `created_by` | uuid | yes | auth.uid() |  |
| 10 | `created_by_name` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expense_categories`

- Rows ≈ 59 · size 104 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (code)
- References: `parent_id` → `public.expense_categories` (on delete a)
- Referenced by 5 tables: public.expense_approval_rules, public.expense_categories, public.expense_merchant_rules, public.expense_recurring, public.expenses
- Used by: 15 DB functions; frontend direct (PostgREST); edge fn: expense-ocr; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `name_ar` | text | no |  |  |
| 4 | `name_en` | text | yes |  |  |
| 5 | `active` | boolean | no | true |  |
| 6 | `sort` | integer | no | 100 |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |
| 9 | `parent_id` | uuid | yes |  |  |
| 10 | `is_group` | boolean | no | false |  |
| 11 | `default_cost_type` | text | no | 'variable'::text |  |

## `public.expense_context`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `month` | date | no |  |  |
| 3 | `scope` | text | no |  |  |
| 4 | `scope_key` | text | yes |  |  |
| 5 | `note` | text | no |  |  |
| 6 | `created_by` | uuid | yes | auth.uid() |  |
| 7 | `created_by_name` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.expense_cost_centers`

- Rows ≈ 9 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (code)
- Referenced by 3 tables: public.expense_recurring, public.expense_staff_defaults, public.expenses
- Used by: 11 DB functions; frontend direct (PostgREST); grant:authenticated; grant:anon
- Grants: anon: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `name_ar` | text | no |  |  |
| 4 | `name_en` | text | yes |  |  |
| 5 | `kind` | text | no | 'department'::text |  |
| 6 | `branch` | text | yes |  |  |
| 7 | `department` | text | yes |  |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `sort` | integer | no | 100 |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expense_events`

- Rows ≈ 23 · size 88 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `expense_id` → `public.expenses` (on delete c)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `expense_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `by_user` | uuid | yes | auth.uid() |  |
| 5 | `by_name` | text | yes |  |  |
| 6 | `at` | timestamp with time zone | no | now() |  |
| 7 | `note` | text | yes |  |  |
| 8 | `changes` | jsonb | yes |  |  |

## `public.expense_intel_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `materiality_sar` | numeric | no | 100 |  |
| 3 | `dimension_materiality_sar` | numeric | no | 500 |  |
| 4 | `spike_pct` | numeric | no | 30 |  |
| 5 | `sd_k` | numeric | no | 2 |  |
| 6 | `late_days` | integer | no | 30 |  |
| 7 | `new_merchant_min_sar` | numeric | no | 500 |  |
| 8 | `high_single_x` | numeric | no | 3 |  |
| 9 | `to_finance_center` | boolean | no | true |  |
| 10 | `updated_by` | uuid | yes |  |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expense_merchant_rules`

- Rows ≈ 18 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (merchant_norm, category_id)
- References: `category_id` → `public.expense_categories` (on delete c)
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `merchant_norm` | text | no |  |  |
| 3 | `merchant_label` | text | yes |  |  |
| 4 | `category_id` | uuid | no |  |  |
| 5 | `source` | text | no |  |  |
| 6 | `hits` | integer | no | 1 |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expense_month_close`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `month`
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `month` | date | no |  |  |
| 2 | `closed` | boolean | no | true |  |
| 3 | `note` | text | yes |  |  |
| 4 | `snapshot` | jsonb | no | '{}'::jsonb |  |
| 5 | `closed_by` | uuid | yes |  |  |
| 6 | `closed_by_name` | text | yes |  |  |
| 7 | `closed_at` | timestamp with time zone | no | now() |  |

## `public.expense_receipts`

- Rows ≈ 3 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (file_path)
- References: `expense_id` → `public.expenses` (on delete c)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `expense_id` | uuid | no |  |  |
| 3 | `file_path` | text | no |  |  |
| 4 | `mime` | text | yes |  |  |
| 5 | `sha256` | text | yes |  |  |
| 6 | `phash` | text | yes |  |  |
| 7 | `uploaded_by` | uuid | no | auth.uid() |  |
| 8 | `uploaded_at` | timestamp with time zone | no | now() |  |

## `public.expense_recurring`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 8
- Primary key: `id`
- References: `category_id` → `public.expense_categories` (on delete a), `cost_center_id` → `public.expense_cost_centers` (on delete a)
- Referenced by 1 tables: public.expenses
- Used by: 8 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | yes |  |  |
| 4 | `category_id` | uuid | no |  |  |
| 5 | `cost_center_id` | uuid | yes |  |  |
| 6 | `merchant_hint` | text | yes |  |  |
| 7 | `expected_amount` | numeric | no |  |  |
| 8 | `tolerance_pct` | numeric | no | 10 |  |
| 9 | `frequency` | text | no | 'monthly'::text |  |
| 10 | `due_day_from` | integer | no | 1 |  |
| 11 | `due_day_to` | integer | no | 5 |  |
| 12 | `start_month` | date | no | (date_trunc('month'::text, (private.exp_today())::timestamp  |  |
| 13 | `end_month` | date | yes |  |  |
| 14 | `active` | boolean | no | true |  |
| 15 | `note` | text | yes |  |  |
| 16 | `created_by` | uuid | yes | auth.uid() |  |
| 17 | `created_by_name` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expense_staff_defaults`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (ops_staff_id), (salesperson_id)
- References: `cost_center_id` → `public.expense_cost_centers` (on delete a), `ops_staff_id` → `public.ops_staff` (on delete c), `salesperson_id` → `public.salespeople` (on delete c)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `ops_staff_id` | uuid | yes |  |  |
| 4 | `department` | text | yes |  |  |
| 5 | `branch` | text | yes |  |  |
| 6 | `cost_center_id` | uuid | yes |  |  |
| 7 | `updated_by` | uuid | yes | auth.uid() |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.expenses`

- Rows ≈ 3 · size 208 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 9 · triggers 5 · check constraints 9
- Primary key: `id` · Unique: (expense_no)
- References: `category_id` → `public.expense_categories` (on delete a), `cost_center_id` → `public.expense_cost_centers` (on delete a), `customer_id` → `public.customers` (on delete n), `logistics_task_id` → `public.logistics_tasks` (on delete n), `mnt_case_id` → `public.mnt_cases` (on delete n), `ops_staff_id` → `public.ops_staff` (on delete n), `order_id` → `public.orders` (on delete n), `recurring_id` → `public.expense_recurring` (on delete n), `salesperson_id` → `public.salespeople` (on delete n)
- Referenced by 2 tables: public.expense_events, public.expense_receipts
- Used by: 26 DB functions; frontend direct (PostgREST); edge fn: expense-ocr; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `expense_no` | text | no | ('EXP-'::text // lpad((nextval('expense_no_seq'::regclass)): |  |
| 3 | `employee_user` | uuid | no | auth.uid() |  |
| 4 | `employee_name` | text | no |  |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `ops_staff_id` | uuid | yes |  |  |
| 7 | `amount` | numeric | yes |  |  |
| 8 | `vat_amount` | numeric | yes |  |  |
| 9 | `category_id` | uuid | yes |  |  |
| 10 | `purpose` | text | yes |  |  |
| 11 | `expense_date` | date | no | private.exp_today() |  |
| 12 | `merchant` | text | yes |  |  |
| 13 | `invoice_no` | text | yes |  |  |
| 14 | `has_invoice` | boolean | no | true |  |
| 15 | `no_invoice_reason` | text | yes |  |  |
| 16 | `note` | text | yes |  |  |
| 17 | `link_type` | text | no | 'none'::text |  |
| 18 | `customer_id` | uuid | yes |  |  |
| 19 | `order_id` | uuid | yes |  |  |
| 20 | `logistics_task_id` | uuid | yes |  |  |
| 21 | `mnt_case_id` | uuid | yes |  |  |
| 22 | `project_name` | text | yes |  |  |
| 23 | `link_label` | text | yes |  |  |
| 24 | `status` | text | no | 'draft'::text |  |
| 25 | `ocr` | jsonb | yes |  |  |
| 26 | `ocr_at` | timestamp with time zone | yes |  |  |
| 27 | `duplicate_flag` | boolean | no | false |  |
| 28 | `duplicate_info` | jsonb | no | '[]'::jsonb |  |
| 29 | `duplicate_cleared_by` | uuid | yes |  |  |
| 30 | `duplicate_cleared_name` | text | yes |  |  |
| 31 | `duplicate_cleared_at` | timestamp with time zone | yes |  |  |
| 32 | `submitted_at` | timestamp with time zone | yes |  |  |
| 33 | `last_submitted_at` | timestamp with time zone | yes |  |  |
| 34 | `review_started_by` | uuid | yes |  |  |
| 35 | `review_started_at` | timestamp with time zone | yes |  |  |
| 36 | `clarification_question` | text | yes |  |  |
| 37 | `decided_by` | uuid | yes |  |  |
| 38 | `decided_by_name` | text | yes |  |  |
| 39 | `decided_at` | timestamp with time zone | yes |  |  |
| 40 | `decision_note` | text | yes |  |  |
| 41 | `paid_by` | uuid | yes |  |  |
| 42 | `paid_by_name` | text | yes |  |  |
| 43 | `paid_at` | timestamp with time zone | yes |  |  |
| 44 | `paid_date` | date | yes |  |  |
| 45 | `payment_method` | text | yes |  |  |
| 46 | `payment_ref` | text | yes |  |  |
| 47 | `created_at` | timestamp with time zone | no | now() |  |
| 48 | `updated_at` | timestamp with time zone | no | now() |  |
| 49 | `updated_by` | uuid | yes | auth.uid() |  |
| 50 | `source` | text | no | 'employee'::text |  |
| 51 | `employee_role` | text | yes |  |  |
| 52 | `department` | text | yes |  |  |
| 53 | `branch` | text | yes |  |  |
| 54 | `cost_center_id` | uuid | yes |  |  |
| 55 | `cost_type` | text | yes |  |  |
| 56 | `recurring_id` | uuid | yes |  |  |
| 57 | `needs_classification` | boolean | no | false |  |
| 58 | `snapshot_at` | timestamp with time zone | yes |  |  |
| 59 | `mgmt_approval_required` | boolean | no | false |  |
| 60 | `first_approved_by` | uuid | yes |  |  |
| 61 | `first_approved_by_name` | text | yes |  |  |
| 62 | `first_approved_at` | timestamp with time zone | yes |  |  |

## `public.field_report_events`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `report_id` → `public.field_reports` (on delete c)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `report_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor_name` | text | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `status` | text | yes |  |  |
| 7 | `body` | text | yes |  |  |

## `public.field_report_media`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (path)
- References: `report_id` → `public.field_reports` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `report_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `path` | text | no |  |  |
| 5 | `mime` | text | yes |  |  |
| 6 | `size_bytes` | bigint | yes |  |  |
| 7 | `duration_s` | integer | yes |  |  |
| 8 | `added_by_name` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.field_reports`

> Field reports «بلاغ من الميدان»: shortages in returns / maintenance items and other store problems. Writes only via fr_* RPCs.

- Rows ≈ 0 · size 128 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 7 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (idempotency_key), (ref_no)
- References: `customer_id` → `public.customers` (on delete n), `mnt_request_id` → `public.mnt_requests` (on delete n), `reporter_sp_id` → `public.salespeople` (on delete a), `reporter_staff_id` → `public.ops_staff` (on delete a), `task_id` → `public.logistics_tasks` (on delete n)
- Referenced by 2 tables: public.field_report_events, public.field_report_media
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `ref_no` | bigint | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `note` | text | no | ''::text |  |
| 5 | `missing_items` | _text[] | no | '{}'::text[] |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `customer_name` | text | yes |  |  |
| 8 | `task_id` | uuid | yes |  |  |
| 9 | `mnt_request_id` | uuid | yes |  |  |
| 10 | `urgent` | boolean | no | false |  |
| 11 | `status` | text | no | 'new'::text |  |
| 12 | `reporter_staff_id` | uuid | yes |  |  |
| 13 | `reporter_sp_id` | uuid | yes |  |  |
| 14 | `reporter_name` | text | no |  |  |
| 15 | `taken_by_name` | text | yes |  |  |
| 16 | `taken_at` | timestamp with time zone | yes |  |  |
| 17 | `resolved_by_name` | text | yes |  |  |
| 18 | `resolved_at` | timestamp with time zone | yes |  |  |
| 19 | `resolution` | text | yes |  |  |
| 20 | `idempotency_key` | text | yes |  |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |
| 22 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.followups`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `lead_id` → `public.hh_leads` (on delete c), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 13 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `type` | text | yes |  |  |
| 5 | `due_at` | timestamp with time zone | yes |  |  |
| 6 | `status` | text | yes | 'open'::text |  |
| 7 | `notes` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `lead_id` | uuid | yes |  |  |

## `public.fv_customer_sites`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 2
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `site_kind` | text | no | 'standard'::text |  |
| 3 | `radius_m` | integer | yes |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `updated_by` | uuid | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.fv_events`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `plan_id` → `public.fv_plans` (on delete c), `visit_id` → `public.fv_visits` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `visit_id` | uuid | yes |  |  |
| 3 | `plan_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `at` | timestamp with time zone | no | now() |  |
| 6 | `by_user` | uuid | yes | auth.uid() |  |
| 7 | `action` | text | no |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `data` | jsonb | yes |  |  |

## `public.fv_photos`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (path)
- References: `duplicate_of` → `public.fv_photos` (on delete n), `salesperson_id` → `public.salespeople` (on delete a), `visit_id` → `public.fv_visits` (on delete c)
- Referenced by 1 tables: public.fv_photos
- Used by: 6 DB functions; edge fn: fv-photo; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `visit_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | no |  |  |
| 4 | `path` | text | no |  |  |
| 5 | `mime` | text | yes |  |  |
| 6 | `size_bytes` | integer | yes |  |  |
| 7 | `sha256` | text | yes |  |  |
| 8 | `ahash` | text | yes |  |  |
| 9 | `taken_at` | timestamp with time zone | yes |  |  |
| 10 | `exif_lat` | double precision | yes |  |  |
| 11 | `exif_lng` | double precision | yes |  |  |
| 12 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 13 | `duplicate_of` | uuid | yes |  |  |
| 14 | `duplicate_kind` | text | yes |  |  |
| 15 | `ai_status` | text | no | 'pending'::text |  |
| 16 | `ai_result` | jsonb | yes |  |  |
| 17 | `ai_at` | timestamp with time zone | yes |  |  |

## `public.fv_plans`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (salesperson_id, plan_date)
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 2 tables: public.fv_events, public.fv_visits
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | no |  |  |
| 3 | `plan_date` | date | no |  |  |
| 4 | `area` | text | yes |  |  |
| 5 | `source` | text | no | 'manual'::text |  |
| 6 | `note` | text | yes |  |  |
| 7 | `est_km` | numeric | yes |  |  |
| 8 | `est_finish` | time without time zone | yes |  |  |
| 9 | `generated_at` | timestamp with time zone | no | now() |  |
| 10 | `generated_by` | uuid | yes |  |  |

## `public.fv_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 14
- Primary key: `id`
- Used by: 9 DB functions; edge fn: fv-photo; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `min_visits` | integer | no | 4 |  |
| 3 | `max_visits` | integer | no | 7 |  |
| 4 | `visit_minutes` | integer | no | 40 |  |
| 5 | `travel_kmh` | numeric | no | 25 |  |
| 6 | `road_factor` | numeric | no | 1.35 |  |
| 7 | `work_start` | time without time zone | no | '09:00:00'::time without time zone |  |
| 8 | `work_end` | time without time zone | no | '17:00:00'::time without time zone |  |
| 9 | `working_days` | _int4[] | no | '{0,1,2,3,4}'::integer[] |  |
| 10 | `cluster_km` | numeric | no | 10 |  |
| 11 | `min_score` | integer | no | 25 |  |
| 12 | `floor_score` | integer | no | 12 |  |
| 13 | `check_in_radius_m` | integer | no | 300 |  |
| 14 | `review_radius_m` | integer | no | 1500 |  |
| 15 | `max_accuracy_credit_m` | integer | no | 150 |  |
| 16 | `photo_policy` | text | no | 'recommended'::text |  |
| 17 | `ai_photo_review` | boolean | no | true |  |
| 18 | `auto_generate` | boolean | no | false |  |
| 19 | `gps_retention_days` | integer | no | 180 |  |
| 20 | `start_lat` | double precision | yes |  |  |
| 21 | `start_lng` | double precision | yes |  |  |
| 22 | `start_label` | text | yes |  |  |
| 23 | `updated_at` | timestamp with time zone | no | now() |  |
| 24 | `updated_by` | uuid | yes |  |  |

## `public.fv_visits`

- Rows ≈ 0 · size 136 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 6
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `moved_to` → `public.fv_visits` (on delete n), `opportunity_id` → `public.sales_opportunities` (on delete n), `plan_id` → `public.fv_plans` (on delete n), `replaced_by` → `public.fv_visits` (on delete n), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 4 tables: public.fv_events, public.fv_photos, public.fv_visits
- Used by: 30 DB functions; edge fn: secretary; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `plan_id` | uuid | yes |  |  |
| 3 | `salesperson_id` | uuid | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `plan_date` | date | no |  |  |
| 6 | `seq` | integer | no | 0 |  |
| 7 | `planned_time` | time without time zone | yes |  |  |
| 8 | `travel_km` | numeric | yes |  |  |
| 9 | `source` | text | no | 'plan'::text |  |
| 10 | `status` | text | no | 'planned'::text |  |
| 11 | `score` | integer | yes |  |  |
| 12 | `reasons` | jsonb | no | '[]'::jsonb |  |
| 13 | `area` | text | yes |  |  |
| 14 | `talking_point` | text | yes |  |  |
| 15 | `opportunity_id` | uuid | yes |  |  |
| 16 | `replaced_by` | uuid | yes |  |  |
| 17 | `moved_to` | uuid | yes |  |  |
| 18 | `cancel_reason` | text | yes |  |  |
| 19 | `check_in_at` | timestamp with time zone | yes |  |  |
| 20 | `check_in_lat` | double precision | yes |  |  |
| 21 | `check_in_lng` | double precision | yes |  |  |
| 22 | `check_in_accuracy_m` | numeric | yes |  |  |
| 23 | `check_in_distance_m` | numeric | yes |  |  |
| 24 | `check_in_note` | text | yes |  |  |
| 25 | `check_out_at` | timestamp with time zone | yes |  |  |
| 26 | `check_out_lat` | double precision | yes |  |  |
| 27 | `check_out_lng` | double precision | yes |  |  |
| 28 | `check_out_accuracy_m` | numeric | yes |  |  |
| 29 | `outcomes` | _text[] | no | '{}'::text[] |  |
| 30 | `met_decision_maker` | boolean | yes |  |  |
| 31 | `note` | text | yes |  |  |
| 32 | `voice_path` | text | yes |  |  |
| 33 | `next_action` | text | yes |  |  |
| 34 | `next_date` | date | yes |  |  |
| 35 | `followup_id` | uuid | yes |  |  |
| 36 | `new_opportunity` | boolean | no | false |  |
| 37 | `quote_requested` | boolean | no | false |  |
| 38 | `evidence_status` | text | no | 'pending'::text |  |
| 39 | `evidence_reasons` | jsonb | no | '[]'::jsonb |  |
| 40 | `review_decision` | text | yes |  |  |
| 41 | `reviewed_by` | uuid | yes |  |  |
| 42 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 43 | `review_note` | text | yes |  |  |
| 44 | `created_by` | uuid | yes | auth.uid() |  |
| 45 | `created_at` | timestamp with time zone | no | now() |  |
| 46 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.hh_api_usage`

- Rows ≈ 80 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `day, kind`
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 2 | `kind` | text | no |  |  |
| 3 | `calls` | integer | no | 0 |  |

## `public.hh_categories`

- Rows ≈ 0 · size 72 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `code`
- Referenced by 2 tables: public.hh_leads, public.hh_searches
- Used by: 8 DB functions; frontend direct (PostgREST); edge fn: headhunter; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `group_code` | text | no |  |  |
| 3 | `name_ar` | text | no |  |  |
| 4 | `name_en` | text | no |  |  |
| 5 | `queries` | _text[] | no | '{}'::text[] |  |
| 6 | `google_types` | _text[] | no | '{}'::text[] |  |
| 7 | `techana_categories` | _text[] | no | '{}'::text[] |  |
| 8 | `brands` | _text[] | no | '{}'::text[] |  |
| 9 | `sales_angle_ar` | text | yes |  |  |
| 10 | `opening_ar` | text | yes |  |  |
| 11 | `objection_ar` | text | yes |  |  |
| 12 | `base_fit` | integer | no | 20 |  |
| 13 | `active` | boolean | no | true |  |
| 14 | `sort_order` | integer | no | 100 |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |
| 16 | `discovery_mode` | text | no | 'places'::text |  |

## `public.hh_cities`

- Rows ≈ 24 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- Referenced by 3 tables: private.hh_claude_rounds, public.hh_leads, public.hh_searches
- Used by: 10 DB functions; frontend direct (PostgREST); edge fn: headhunter; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `lat` | numeric | no |  |  |
| 5 | `lng` | numeric | no |  |  |
| 6 | `radius_km` | integer | no | 25 |  |
| 7 | `tier` | integer | no | 2 |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `sort_order` | integer | no | 100 |  |

## `public.hh_events`

- Rows ≈ 5368 · size 1528 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `lead_id` → `public.hh_leads` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `lead_id` | uuid | no |  |  |
| 3 | `event` | text | no |  |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `actor_label` | text | yes |  |  |
| 6 | `outcome` | text | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `from_state` | jsonb | yes |  |  |
| 9 | `to_state` | jsonb | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `public.hh_evidence`

- Rows ≈ 7313 · size 2576 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `lead_id` → `public.hh_leads` (on delete c)
- Used by: 9 DB functions; edge fn: headhunter; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `lead_id` | uuid | no |  |  |
| 3 | `source` | text | no |  |  |
| 4 | `url` | text | yes |  |  |
| 5 | `finding` | text | no |  |  |
| 6 | `kind` | text | yes |  |  |
| 7 | `retrieved_at` | timestamp with time zone | no | now() |  |
| 8 | `created_by` | uuid | yes |  |  |

## `public.hh_leads`

- Rows ≈ 3543 · size 14888 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 18 · triggers 4 · check constraints 5
- Primary key: `id` · Unique: (place_id)
- References: `assigned_by` → `public.salespeople` (on delete n), `assigned_to` → `public.salespeople` (on delete n), `category_code` → `public.hh_categories` (on delete a), `city_code` → `public.hh_cities` (on delete a), `converted_by` → `public.salespeople` (on delete n), `converted_customer_id` → `public.customers` (on delete n), `customer_match_candidate_id` → `public.customers` (on delete n), `duplicate_of` → `public.hh_leads` (on delete n), `existing_customer_id` → `public.customers` (on delete n), `owner_hint_salesperson_id` → `public.salespeople` (on delete n), `parent_id` → `public.hh_leads` (on delete n), `possible_duplicate_of` → `public.hh_leads` (on delete n), `quotation_id` → `public.quotations` (on delete n)
- Referenced by 7 tables: private.hh_customer_review, public.followups, public.hh_events, public.hh_evidence, public.hh_leads
- Used by: 29 DB functions; edge fn: headhunter; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `parent_id` | uuid | yes |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `name_ar` | text | yes |  |  |
| 5 | `name_en` | text | yes |  |  |
| 6 | `name_norm` | text | yes |  |  |
| 7 | `category_code` | text | yes |  |  |
| 8 | `subcategory` | text | yes |  |  |
| 9 | `google_types` | _text[] | no | '{}'::text[] |  |
| 10 | `city_code` | text | yes |  |  |
| 11 | `city` | text | yes |  |  |
| 12 | `district` | text | yes |  |  |
| 13 | `address` | text | yes |  |  |
| 14 | `lat` | numeric | yes |  |  |
| 15 | `lng` | numeric | yes |  |  |
| 16 | `place_id` | text | yes |  |  |
| 17 | `maps_url` | text | yes |  |  |
| 18 | `business_status` | text | yes |  |  |
| 19 | `phone` | text | yes |  |  |
| 20 | `phone_norm` | text | yes |  |  |
| 21 | `whatsapp` | text | yes |  |  |
| 22 | `email` | text | yes |  |  |
| 23 | `procurement_email` | text | yes |  |  |
| 24 | `website` | text | yes |  |  |
| 25 | `website_domain` | text | yes |  |  |
| 26 | `instagram` | text | yes |  |  |
| 27 | `tiktok` | text | yes |  |  |
| 28 | `x_url` | text | yes |  |  |
| 29 | `other_links` | jsonb | no | '[]'::jsonb |  |
| 30 | `description` | text | yes |  |  |
| 31 | `business_type` | text | yes |  |  |
| 32 | `likely_size` | text | yes |  |  |
| 33 | `branches_count` | integer | yes |  |  |
| 34 | `rating` | numeric | yes |  |  |
| 35 | `review_count` | integer | yes |  |  |
| 36 | `website_quality` | text | yes |  |  |
| 37 | `online_presence` | text | yes |  |  |
| 38 | `brands_detected` | _text[] | no | '{}'::text[] |  |
| 39 | `categories_detected` | _text[] | no | '{}'::text[] |  |
| 40 | `rec_categories` | _text[] | no | '{}'::text[] |  |
| 41 | `rec_brands` | _text[] | no | '{}'::text[] |  |
| 42 | `rec_products` | jsonb | no | '[]'::jsonb |  |
| 43 | `opportunity_ar` | text | yes |  |  |
| 44 | `why_ar` | text | yes |  |  |
| 45 | `sales_angle_ar` | text | yes |  |  |
| 46 | `objection_ar` | text | yes |  |  |
| 47 | `opening_ar` | text | yes |  |  |
| 48 | `next_action_ar` | text | yes |  |  |
| 49 | `cross_sell_ar` | text | yes |  |  |
| 50 | `est_value_sar` | numeric | yes |  |  |
| 51 | `score` | integer | no | 0 |  |
| 52 | `priority` | text | no | 'low'::text |  |
| 53 | `priority_locked` | boolean | no | false |  |
| 54 | `priority_reasons` | jsonb | no | '[]'::jsonb |  |
| 55 | `confidence` | text | no | 'insufficient'::text |  |
| 56 | `contact_verified` | boolean | no | false |  |
| 57 | `website_verified` | boolean | no | false |  |
| 58 | `social_verified` | boolean | no | false |  |
| 59 | `type_verified` | boolean | no | false |  |
| 60 | `fit_verified` | boolean | no | false |  |
| 61 | `research_stage` | text | no | 'discovered'::text |  |
| 62 | `last_enriched_at` | timestamp with time zone | yes |  |  |
| 63 | `last_researched_at` | timestamp with time zone | yes |  |  |
| 64 | `last_verified_at` | timestamp with time zone | yes |  |  |
| 65 | `status` | text | no | 'new'::text |  |
| 66 | `status_reason` | text | yes |  |  |
| 67 | `existing_customer_id` | uuid | yes |  |  |
| 68 | `customer_match_candidate_id` | uuid | yes |  |  |
| 69 | `customer_match_score` | numeric | yes |  |  |
| 70 | `possible_duplicate_of` | uuid | yes |  |  |
| 71 | `duplicate_of` | uuid | yes |  |  |
| 72 | `owner_hint_salesperson_id` | uuid | yes |  |  |
| 73 | `ownership_note` | text | yes |  |  |
| 74 | `assigned_to` | uuid | yes |  |  |
| 75 | `assigned_by` | uuid | yes |  |  |
| 76 | `assigned_at` | timestamp with time zone | yes |  |  |
| 77 | `next_followup_at` | timestamp with time zone | yes |  |  |
| 78 | `last_contact_at` | timestamp with time zone | yes |  |  |
| 79 | `last_contact_result` | text | yes |  |  |
| 80 | `contact_attempts` | integer | no | 0 |  |
| 81 | `quotation_id` | uuid | yes |  |  |
| 82 | `converted_customer_id` | uuid | yes |  |  |
| 83 | `converted_at` | timestamp with time zone | yes |  |  |
| 84 | `converted_by` | uuid | yes |  |  |
| 85 | `first_order_at` | date | yes |  |  |
| 86 | `first_order_value` | numeric | yes |  |  |
| 87 | `revenue_attributed` | numeric | no | 0 |  |
| 88 | `attribution_updated_at` | timestamp with time zone | yes |  |  |
| 89 | `outcome_tag` | text | yes |  |  |
| 90 | `discovery_source` | text | no | 'google_places'::text |  |
| 91 | `search_id` | uuid | yes |  |  |
| 92 | `notes` | text | yes |  |  |
| 93 | `created_at` | timestamp with time zone | no | now() |  |
| 94 | `updated_at` | timestamp with time zone | no | now() |  |
| 95 | `research_failures` | integer | no | 0 |  |
| 96 | `research_failed_reason` | text | yes |  |  |
| 97 | `research_failed_at` | timestamp with time zone | yes |  |  |
| 98 | `new_entry_at` | timestamp with time zone | yes |  |  |
| 99 | `opened_note` | text | yes |  |  |
| 100 | `photo_url` | text | yes |  |  |
| 101 | `photo_source` | text | yes |  |  |
| 102 | `logo_url` | text | yes |  |  |
| 103 | `logo_source` | text | yes |  |  |
| 104 | `media_checked_at` | timestamp with time zone | yes |  |  |
| 105 | `media_claimed_at` | timestamp with time zone | yes |  |  |
| 106 | `media_note` | text | yes |  |  |
| 107 | `grade` | text | yes |  |  |
| 108 | `grade_points` | integer | yes |  |  |
| 109 | `grade_reasons` | jsonb | yes |  |  |
| 110 | `hours_text` | text | yes |  |  |
| 111 | `details_checked_at` | timestamp with time zone | yes |  |  |
| 112 | `details_claimed_at` | timestamp with time zone | yes |  |  |
| 113 | `details_note` | text | yes |  |  |

## `public.hh_searches`

- Rows ≈ 36 · size 176 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (city_code, category_code, query)
- References: `category_code` → `public.hh_categories` (on delete a), `city_code` → `public.hh_cities` (on delete a), `requested_by` → `public.salespeople` (on delete n)
- Used by: 2 DB functions; edge fn: headhunter; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `city_code` | text | yes |  |  |
| 3 | `category_code` | text | yes |  |  |
| 4 | `query` | text | no |  |  |
| 5 | `radius_km` | integer | no | 25 |  |
| 6 | `status` | text | no | 'pending'::text |  |
| 7 | `trigger` | text | no | 'manual'::text |  |
| 8 | `requested_by` | uuid | yes |  |  |
| 9 | `next_page_token` | text | yes |  |  |
| 10 | `pages_fetched` | integer | no | 0 |  |
| 11 | `results_found` | integer | no | 0 |  |
| 12 | `new_leads` | integer | no | 0 |  |
| 13 | `duplicates` | integer | no | 0 |  |
| 14 | `existing_customers` | integer | no | 0 |  |
| 15 | `irrelevant` | integer | no | 0 |  |
| 16 | `api_calls` | integer | no | 0 |  |
| 17 | `error` | text | yes |  |  |
| 18 | `last_run_at` | timestamp with time zone | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.hs_agency_order_events`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `order_id` → `public.hs_agency_orders` (on delete c)
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `kind` | text | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `by_label` | text | yes |  |  |

## `public.hs_agency_orders`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (order_no)
- Referenced by 2 tables: private.mi_invoices, public.hs_agency_order_events
- Used by: 11 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `order_no` | text | no | ('AG-'::text // lpad((nextval('hs_agency_order_seq'::regclas |  |
| 3 | `agency` | text | no | 'شركة الدعاية والإعلان'::text |  |
| 4 | `title` | text | no |  |  |
| 5 | `items` | jsonb | no | '[]'::jsonb |  |
| 6 | `ordered_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 7 | `expected_on` | date | yes |  |  |
| 8 | `status` | text | no | 'ordered'::text |  |
| 9 | `photos` | _text[] | no | '{}'::text[] |  |
| 10 | `invoice_path` | text | yes |  |  |
| 11 | `invoice_no` | text | yes |  |  |
| 12 | `invoice_at` | timestamp with time zone | yes |  |  |
| 13 | `notes` | text | yes |  |  |
| 14 | `created_by` | uuid | yes | auth.uid() |  |
| 15 | `created_label` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |
| 18 | `received_at` | timestamp with time zone | yes |  |  |

## `public.hs_audit`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes | auth.uid() |  |
| 4 | `actor_name` | text | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `entity` | text | no |  |  |
| 7 | `entity_id` | text | yes |  |  |
| 8 | `before` | jsonb | yes |  |  |
| 9 | `after` | jsonb | yes |  |  |

## `public.hs_opp_scope`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 24 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `salesperson_id`
- References: `salesperson_id` → `public.salespeople` (on delete c)
- Used by: 1 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `salesperson_id` | uuid | no |  |  |
| 2 | `added_at` | timestamp with time zone | no | now() |  |

## `public.hs_order_captures`

- Rows ≈ 2 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `order_id` → `public.orders` (on delete a)
- Used by: 6 DB functions; edge fn: hs-order-read; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no |  |  |
| 2 | `source` | text | no |  |  |
| 3 | `created_by` | uuid | no | auth.uid() |  |
| 4 | `created_by_name` | text | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |
| 6 | `status` | text | no | 'draft'::text |  |
| 7 | `extracted` | jsonb | yes |  |  |
| 8 | `extracted_at` | timestamp with time zone | yes |  |  |
| 9 | `verified` | jsonb | yes |  |  |
| 10 | `order_id` | uuid | yes |  |  |
| 11 | `submitted_at` | timestamp with time zone | yes |  |  |

## `public.hs_sample_count_lines`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (count_id, product_id)
- References: `count_id` → `public.hs_sample_counts` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `method` | text | no |  |  |
| 5 | `qty` | integer | no |  |  |
| 6 | `barcode` | text | yes |  |  |
| 7 | `photo_path` | text | yes |  |  |
| 8 | `updated_by_name` | text | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.hs_sample_counts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 80 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- Referenced by 1 tables: public.hs_sample_count_lines
- Used by: 10 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_no` | text | yes |  |  |
| 3 | `status` | text | no | 'open'::text |  |
| 4 | `location` | text | no | 'عرض المكتب'::text |  |
| 5 | `note` | text | yes |  |  |
| 6 | `started_by` | uuid | yes | auth.uid() |  |
| 7 | `started_by_name` | text | yes |  |  |
| 8 | `started_at` | timestamp with time zone | no | now() |  |
| 9 | `submitted_at` | timestamp with time zone | yes |  |  |
| 10 | `reviewed_by_name` | text | yes |  |  |
| 11 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 12 | `review_note` | text | yes |  |  |

## `public.hs_task_runs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (template_id, period_start)
- References: `template_id` → `public.hs_task_templates` (on delete c)
- Referenced by 1 tables: private.osc_audits
- Used by: 8 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `template_id` | uuid | no |  |  |
| 3 | `period_start` | date | no |  |  |
| 4 | `due_on` | date | no |  |  |
| 5 | `status` | text | no | 'in_progress'::text |  |
| 6 | `note` | text | yes |  |  |
| 7 | `evidence_paths` | _text[] | no | '{}'::text[] |  |
| 8 | `started_at` | timestamp with time zone | no | now() |  |
| 9 | `done_at` | timestamp with time zone | yes |  |  |
| 10 | `done_by` | uuid | yes |  |  |
| 11 | `done_label` | text | yes |  |  |
| 12 | `on_time` | boolean | yes |  |  |
| 13 | `points` | integer | no | 0 |  |
| 14 | `quality_bonus` | integer | no | 0 |  |
| 15 | `reviewed_label` | text | yes |  |  |
| 16 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 17 | `review_note` | text | yes |  |  |

## `public.hs_task_templates`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 9
- Primary key: `id`
- Referenced by 1 tables: public.hs_task_runs
- Used by: 10 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `details` | text | yes |  |  |
| 4 | `cadence` | text | no |  |  |
| 5 | `weekday` | integer | yes |  |  |
| 6 | `due_on` | date | yes |  |  |
| 7 | `starts_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 8 | `evidence` | text | no | 'photo'::text |  |
| 9 | `base_points` | integer | no | 10 |  |
| 10 | `ontime_bonus` | integer | no | 5 |  |
| 11 | `max_quality` | integer | no | 5 |  |
| 12 | `big` | boolean | no | true |  |
| 13 | `active` | boolean | no | true |  |
| 14 | `sort` | integer | no | 100 |  |
| 15 | `created_label` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |
| 18 | `day_of_month` | integer | yes |  | monthly: due day of the month (Asia/Riyadh); weekend / holidays move it (private.osc_due_date) |

## `public.import_runs`

- Rows ≈ 0 · size 88 KB · RLS on · policies {'ALL': 2} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `created_by` → `public.salespeople` (on delete a)
- Used by: grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `import_type` | text | no |  |  |
| 3 | `file_name` | text | yes |  |  |
| 4 | `status` | text | yes | 'pending'::text |  |
| 5 | `rows_total` | integer | yes | 0 |  |
| 6 | `rows_success` | integer | yes | 0 |  |
| 7 | `rows_failed` | integer | yes | 0 |  |
| 8 | `error_summary` | text | yes |  |  |
| 9 | `created_by` | uuid | yes |  |  |
| 10 | `created_at` | timestamp with time zone | yes | now() |  |
| 11 | `completed_at` | timestamp with time zone | yes |  |  |

## `public.inventory_by_warehouse`

- Rows ≈ 40794 · size 6832 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `snapshot_date, product_id, warehouse`
- References: `product_id` → `public.products` (on delete a)
- Used by: 43 DB functions; edge fn: secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `snapshot_date` | date | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `warehouse` | text | no |  |  |
| 4 | `qty` | numeric | no | 0 |  |
| 5 | `reserved` | numeric | no | 0 |  |
| 6 | `in_transit` | numeric | no | 0 |  |
| 7 | `source` | text | yes |  |  |

## `public.inventory_snapshots`

- Rows ≈ 36944 · size 7672 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id` · Unique: (snapshot_date, product_id)
- References: `product_id` → `public.products` (on delete a)
- Used by: 28 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `snapshot_date` | date | no | CURRENT_DATE |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `physical_qty` | numeric | yes | 0 |  |
| 5 | `reserved_qty` | numeric | yes | 0 |  |
| 6 | `incoming_qty` | numeric | yes | 0 |  |

## `public.invoice_edit_requests`

- Rows ≈ 0 · size 160 KB · RLS on · policies {'UPDATE': 1, 'INSERT': 2, 'SELECT': 1, 'ALL': 1} · indexes 7 · triggers 3 · check constraints 6
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `handled_by` → `public.salespeople` (on delete a), `invoice_id` → `public.invoices` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 16 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `invoice_no` | text | no |  |  |
| 3 | `invoice_id` | uuid | yes |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `salesperson_id` | uuid | no |  |  |
| 6 | `change_types` | _text[] | no | '{}'::text[] |  |
| 7 | `requested_change` | text | no |  |  |
| 8 | `notes` | text | yes |  |  |
| 9 | `attachment_path` | text | yes |  |  |
| 10 | `status` | text | no | 'open'::text |  |
| 11 | `accountant_note` | text | yes |  |  |
| 12 | `handled_by` | uuid | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |
| 15 | `display_invoice_no` | text | yes |  |  |
| 16 | `request_no` | bigint | no |  |  |
| 17 | `doc_key` | text | yes |  |  |
| 18 | `invoice_date` | date | yes |  |  |
| 19 | `invoice_total` | numeric | yes |  |  |
| 20 | `invoice_subtotal` | numeric | yes |  |  |
| 21 | `issue_type` | text | yes |  |  |
| 22 | `line_no` | integer | yes |  |  |
| 23 | `line` | jsonb | yes |  |  |
| 24 | `discount_mode` | text | yes |  |  |
| 25 | `current_value` | numeric | yes |  |  |
| 26 | `requested_value` | numeric | yes |  |  |
| 27 | `requested_text` | text | yes |  |  |
| 28 | `impact_sar` | numeric | yes |  |  |
| 29 | `priority` | text | no | 'normal'::text |  |
| 30 | `mgmt_required` | boolean | no | false |  |
| 31 | `mgmt_reasons` | _text[] | no | '{}'::text[] |  |
| 32 | `mgmt_status` | text | no | 'not_required'::text |  |
| 33 | `mgmt_by_name` | text | yes |  |  |
| 34 | `mgmt_at` | timestamp with time zone | yes |  |  |
| 35 | `mgmt_note` | text | yes |  |  |
| 36 | `evidence` | jsonb | yes |  |  |
| 37 | `source` | text | no | 'manual'::text |  |
| 38 | `submitted_by` | uuid | yes |  |  |
| 39 | `submitted_by_name` | text | yes |  |  |
| 40 | `reviewer_name` | text | yes |  |  |
| 41 | `first_response_at` | timestamp with time zone | yes |  |  |
| 42 | `info_question` | text | yes |  |  |
| 43 | `info_requested_at` | timestamp with time zone | yes |  |  |
| 44 | `info_answer` | text | yes |  |  |
| 45 | `info_answered_at` | timestamp with time zone | yes |  |  |
| 46 | `info_rounds` | integer | no | 0 |  |
| 47 | `info_wait_seconds` | bigint | no | 0 |  |
| 48 | `approved_by_name` | text | yes |  |  |
| 49 | `approved_at` | timestamp with time zone | yes |  |  |
| 50 | `corrected_by_name` | text | yes |  |  |
| 51 | `corrected_at` | timestamp with time zone | yes |  |  |
| 52 | `correction_ref` | text | yes |  |  |
| 53 | `rejected_by_name` | text | yes |  |  |
| 54 | `rejected_at` | timestamp with time zone | yes |  |  |
| 55 | `rejection_reason` | text | yes |  |  |
| 56 | `cancelled_at` | timestamp with time zone | yes |  |  |
| 57 | `cancel_reason` | text | yes |  |  |
| 58 | `closed_at` | timestamp with time zone | yes |  |  |

## `public.invoices`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'ALL': 2, 'SELECT': 1} · indexes 4 · triggers 4 · check constraints 0
- Primary key: `id` · Unique: (invoice_no)
- References: `customer_id` → `public.customers` (on delete a), `order_id` → `public.orders` (on delete a), `salesperson_id` → `public.salespeople` (on delete a), `uploaded_by` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.invoice_edit_requests
- Used by: 4 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `invoice_no` | text | no |  |  |
| 3 | `barcode` | text | yes |  |  |
| 4 | `order_id` | uuid | yes |  |  |
| 5 | `customer_id` | uuid | no |  |  |
| 6 | `salesperson_id` | uuid | yes |  |  |
| 7 | `invoice_date` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 8 | `amount` | numeric | yes |  |  |
| 9 | `file_path` | text | yes |  |  |
| 10 | `uploaded_by` | uuid | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `display_invoice_no` | text | yes |  |  |

## `public.item_transactions`

- Rows ≈ 0 · size 18416 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 8 · triggers 4 · check constraints 1
- Primary key: `id` · Unique: (doc_no, item_code, customer_code, qty, value, line_no)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 122 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('item_transactions_id_seq'::regclass) |  |
| 2 | `txn_date` | date | no |  |  |
| 3 | `doc_no` | text | no |  |  |
| 4 | `op` | text | no |  |  |
| 5 | `customer_code` | text | no |  |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `item_code` | text | no |  |  |
| 8 | `item_name` | text | yes |  |  |
| 9 | `product_id` | uuid | yes |  |  |
| 10 | `qty` | numeric | no |  |  |
| 11 | `value` | numeric | no |  |  |
| 12 | `unit_price` | numeric | yes |  |  |
| 13 | `salesperson_code` | text | yes |  |  |
| 14 | `warehouse_code` | text | yes |  |  |
| 15 | `is_sample` | boolean | no | false |  |
| 16 | `source` | text | no | 'Brains Item Cardex 2026'::text |  |
| 17 | `line_no` | smallint | no | 1 |  |
| 18 | `display_doc_no` | text | yes |  | Document number shown to users (AC...) from private.invoice_numbers; null = no mapping yet, show doc_no. |

## `public.logistics_events`

- Rows ≈ 5 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `task_id` → `public.logistics_tasks` (on delete c)
- Used by: 16 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('logistics_events_id_seq'::regclass) |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `by_user` | uuid | yes | auth.uid() |  |
| 5 | `by_label` | text | yes |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `old_status` | text | yes |  |  |
| 8 | `new_status` | text | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `reason` | text | yes |  |  |
| 11 | `lat` | double precision | yes |  |  |
| 12 | `lng` | double precision | yes |  |  |
| 13 | `proof_ids` | _uuid[] | yes |  |  |

## `public.logistics_proofs`

- Rows ≈ 3 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (idempotency_key)
- References: `task_id` → `public.logistics_tasks` (on delete c)
- Referenced by 1 tables: public.custody_events
- Used by: 6 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `file_path` | text | no |  |  |
| 5 | `mime` | text | yes |  |  |
| 6 | `uploaded_by` | uuid | no | auth.uid() |  |
| 7 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 8 | `lat` | double precision | yes |  |  |
| 9 | `lng` | double precision | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `idempotency_key` | text | yes |  |  |

## `public.logistics_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `service_delivery_min` | integer | no | 10 |  |
| 3 | `service_inventory_min` | integer | no | 45 |  |
| 4 | `service_pickup_min` | integer | no | 15 |  |
| 5 | `service_errand_min` | integer | no | 15 |  |
| 6 | `inventory_photo_default` | text | no | 'recommended'::text |  |
| 7 | `start_location` | text | yes | 'مستودع تقانة — الرياض'::text |  |
| 8 | `start_location_url` | text | yes |  |  |
| 9 | `end_location` | text | yes | 'مستودع تقانة — الرياض'::text |  |
| 10 | `routing_provider` | text | no | 'manual'::text |  |
| 11 | `day_end_warning` | time without time zone | no | '17:00:00'::time without time zone |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.logistics_tasks`

- Rows ≈ 11 · size 144 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 6 · triggers 7 · check constraints 6
- Primary key: `id`
- References: `assigned_to` → `public.ops_staff` (on delete a), `case_id` → `public.mnt_cases` (on delete a), `customer_id` → `public.customers` (on delete a), `depends_on_task` → `public.logistics_tasks` (on delete n), `order_id` → `public.orders` (on delete a), `request_id` → `public.mnt_requests` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 13 tables: public.custody_events, public.display_sample_requests, public.expenses, public.field_reports, public.logistics_events, public.logistics_proofs, public.logistics_tasks, public.mnt_receipts, public.orders, public.route_stops, public.wh_custody_events, public.wh_issues, public.wh_returns
- Used by: 72 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_type` | text | no |  |  |
| 3 | `request_id` | uuid | yes |  |  |
| 4 | `case_id` | uuid | yes |  |  |
| 5 | `order_id` | uuid | yes |  |  |
| 6 | `customer_id` | uuid | yes |  |  |
| 7 | `customer_name` | text | yes |  |  |
| 8 | `city` | text | yes |  |  |
| 9 | `address` | text | yes |  |  |
| 10 | `contact_name` | text | yes |  |  |
| 11 | `phone` | text | yes |  |  |
| 12 | `salesperson_id` | uuid | yes |  |  |
| 13 | `assigned_to` | uuid | yes |  |  |
| 14 | `status` | text | no | 'pending'::text |  |
| 15 | `scheduled_for` | date | yes |  |  |
| 16 | `notes` | text | yes |  |  |
| 17 | `fail_reason` | text | yes |  |  |
| 18 | `qty_picked` | integer | yes |  |  |
| 19 | `picked_up_at` | timestamp with time zone | yes |  |  |
| 20 | `delivered_at` | timestamp with time zone | yes |  |  |
| 21 | `handed_over_at` | timestamp with time zone | yes |  |  |
| 22 | `handed_over_to` | uuid | yes |  |  |
| 23 | `created_at` | timestamp with time zone | no | now() |  |
| 24 | `updated_at` | timestamp with time zone | no | now() |  |
| 25 | `location_url` | text | yes |  |  |
| 26 | `title` | text | yes |  |  |
| 27 | `description` | text | yes |  |  |
| 28 | `priority` | text | no | 'normal'::text |  |
| 29 | `deadline_at` | timestamp with time zone | yes |  |  |
| 30 | `window_from` | time without time zone | yes |  |  |
| 31 | `window_to` | time without time zone | yes |  |  |
| 32 | `service_minutes` | integer | yes |  |  |
| 33 | `pickup_location` | text | yes |  |  |
| 34 | `pickup_location_url` | text | yes |  |  |
| 35 | `destination` | text | yes |  |  |
| 36 | `warehouse` | text | yes |  |  |
| 37 | `packages_count` | integer | yes |  |  |
| 38 | `items_summary` | text | yes |  |  |
| 39 | `proof_required` | boolean | no | true |  |
| 40 | `signature_required` | boolean | no | false |  |
| 41 | `inventory_required` | boolean | no | false |  |
| 42 | `inventory_photo_mode` | text | no | 'recommended'::text |  |
| 43 | `inventory_result` | text | yes |  |  |
| 44 | `inventory_reason` | text | yes |  |  |
| 45 | `inventory_note` | text | yes |  |  |
| 46 | `inventory_at` | timestamp with time zone | yes |  |  |
| 47 | `recipient_name` | text | yes |  |  |
| 48 | `recipient_phone` | text | yes |  |  |
| 49 | `lat` | double precision | yes |  |  |
| 50 | `lng` | double precision | yes |  |  |
| 51 | `earliest_arrival` | timestamp with time zone | yes |  |  |
| 52 | `latest_arrival` | timestamp with time zone | yes |  |  |
| 53 | `depends_on_task` | uuid | yes |  |  |
| 54 | `warehouse_picked_at` | timestamp with time zone | yes |  |  |
| 55 | `started_at` | timestamp with time zone | yes |  |  |
| 56 | `arrived_at` | timestamp with time zone | yes |  |  |
| 57 | `done_at` | timestamp with time zone | yes |  |  |
| 58 | `failed_at` | timestamp with time zone | yes |  |  |
| 59 | `mnt_received_at` | timestamp with time zone | yes |  |  |
| 60 | `mnt_received_by` | uuid | yes |  |  |
| 61 | `created_by` | uuid | yes | auth.uid() |  |
| 62 | `idempotency_key` | text | yes |  |  |
| 63 | `wh_handed_at` | timestamp with time zone | yes |  |  |
| 64 | `wh_kind` | text | yes |  |  |
| 65 | `zone` | text | yes |  |  |
| 66 | `district` | text | yes |  |  |

## `public.market_price_observations`

- Rows ≈ 50 · size 656 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 3 · check constraints 3
- Primary key: `id`
- References: `product_id` → `public.products` (on delete n), `run_id` → `public.ai_agent_runs` (on delete n)
- Used by: 13 DB functions; edge fn: agent-chat,market-intel; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `run_id` | uuid | yes |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `market` | text | no | 'SA'::text |  |
| 5 | `source_domain` | text | yes |  |  |
| 6 | `seller` | text | yes |  |  |
| 7 | `url` | text | yes |  |  |
| 8 | `listing_title` | text | yes |  |  |
| 9 | `price` | numeric | no |  |  |
| 10 | `old_price` | numeric | yes |  |  |
| 11 | `currency` | text | no | 'SAR'::text |  |
| 12 | `in_stock` | boolean | yes |  |  |
| 13 | `promo` | text | yes |  |  |
| 14 | `match_confidence` | text | yes |  |  |
| 15 | `observed_at` | timestamp with time zone | no | now() |  |
| 16 | `brand` | text | yes |  |  |
| 17 | `model_seen` | text | yes |  |  |
| 18 | `sku_seen` | text | yes |  |  |
| 19 | `barcode_seen` | text | yes |  |  |
| 20 | `promo_price` | numeric | yes |  |  |
| 21 | `vat_status` | text | no | 'unknown'::text |  |
| 22 | `availability` | text | no | 'unknown'::text |  |
| 23 | `bundle_note` | text | yes |  |  |
| 24 | `source_kind` | text | yes |  |  |
| 25 | `pi_run_id` | uuid | yes |  |  |
| 26 | `url_key` | text | yes |  |  |
| 27 | `seller_id` | uuid | yes |  |  |
| 28 | `match_level` | text | yes |  |  |
| 29 | `confidence` | text | yes |  |  |
| 30 | `match_reasons` | _text[] | no | '{}'::text[] |  |

## `public.marketing_recommendations`

- Rows ≈ 376 · size 656 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: 4 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `play` | text | no |  |  |
| 3 | `objective` | text | yes |  |  |
| 4 | `target_audience` | text | yes |  |  |
| 5 | `target_customers` | integer | yes |  |  |
| 6 | `channels` | _text[] | yes |  |  |
| 7 | `message_ar` | text | yes |  |  |
| 8 | `message_source` | text | yes |  |  |
| 9 | `offer_concept` | text | yes |  |  |
| 10 | `creative_concept` | text | yes |  |  |
| 11 | `reason` | text | yes |  |  |
| 12 | `priority` | integer | yes |  |  |
| 13 | `confidence` | text | yes |  |  |
| 14 | `evidence` | jsonb | yes |  |  |
| 15 | `is_current` | boolean | no | true |  |
| 16 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.md_column_maps`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `kind, fingerprint`
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `kind` | text | no |  |  |
| 2 | `fingerprint` | text | no |  |  |
| 3 | `mapping` | jsonb | no |  |  |
| 4 | `updated_by` | uuid | yes | auth.uid() |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.md_sales_lines`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 3464 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id` · Unique: (invoice_no, line_key)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `run_id` → `public.md_upload_runs` (on delete a)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `invoice_no` | text | no |  |  |
| 3 | `line_key` | text | no |  |  |
| 4 | `txn_date` | date | no |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `salesperson_id` | uuid | yes |  |  |
| 8 | `qty` | numeric | no |  |  |
| 9 | `value` | numeric | no |  |  |
| 10 | `branch` | text | yes |  |  |
| 11 | `run_id` | uuid | yes |  |  |

## `public.md_staging_rows`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 13256 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `run_id, n`
- References: `run_id` → `public.md_upload_runs` (on delete c)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `run_id` | uuid | no |  |  |
| 2 | `n` | integer | no |  |  |
| 3 | `data` | jsonb | no |  |  |

## `public.md_upload_runs`

- Rows ≈ 0 · size 136 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- Referenced by 2 tables: public.md_sales_lines, public.md_staging_rows
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `file_name` | text | no |  |  |
| 4 | `file_path` | text | yes |  |  |
| 5 | `uploaded_by` | uuid | yes | auth.uid() |  |
| 6 | `uploaded_by_name` | text | yes |  |  |
| 7 | `status` | text | no | 'processing'::text |  |
| 8 | `rows_total` | integer | no | 0 |  |
| 9 | `summary` | jsonb | yes |  |  |
| 10 | `error` | text | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `applied_at` | timestamp with time zone | yes |  |  |

## `public.mis_asset_rules`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `kind, ref`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `kind` | text | no |  |  |
| 2 | `ref` | text | no |  |  |
| 3 | `allow_branding` | boolean | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `updated_by` | uuid | yes | auth.uid() |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mis_exports`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 1 · check constraints 12
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `identity_id` → `public.mis_identities` (on delete a), `product_id` → `public.products` (on delete a), `reel_id` → `public.product_reels` (on delete n), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `identity_id` | uuid | yes |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `reel_id` | uuid | yes |  |  |
| 9 | `asset_ref` | text | yes |  |  |
| 10 | `style` | text | yes |  |  |
| 11 | `intensity` | text | yes |  |  |
| 12 | `placement` | text | yes |  |  |
| 13 | `placed_by` | text | yes |  |  |
| 14 | `cache_key` | text | yes |  |  |
| 15 | `from_cache` | boolean | no | false |  |
| 16 | `status` | text | no |  |  |
| 17 | `render_ms` | integer | yes |  |  |
| 18 | `bytes` | bigint | yes |  |  |
| 19 | `width` | integer | yes |  |  |
| 20 | `height` | integer | yes |  |  |
| 21 | `duration_s` | numeric | yes |  |  |
| 22 | `error` | text | yes |  |  |
| 23 | `at` | timestamp with time zone | no | now() |  |

## `public.mis_identities`

- Rows ≈ 20 · size 104 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 1 · check constraints 13
- Primary key: `id` · Unique: (customer_id, version)
- References: `customer_id` → `public.customers` (on delete a), `logo_id` → `public.partner_logos` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 2 tables: private.mwi_customers, public.mis_exports
- Used by: 11 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `version` | integer | no |  |  |
| 4 | `logo_id` | bigint | yes |  |  |
| 5 | `logo_path` | text | no |  |  |
| 6 | `logo_w` | integer | yes |  |  |
| 7 | `logo_h` | integer | yes |  |  |
| 8 | `background` | text | no |  |  |
| 9 | `shape` | text | no |  |  |
| 10 | `script` | text | yes |  |  |
| 11 | `palette` | jsonb | no | '[]'::jsonb |  |
| 12 | `quality` | jsonb | no | '{}'::jsonb |  |
| 13 | `prefs` | jsonb | no | '{}'::jsonb |  |
| 14 | `suggestions` | jsonb | no | '{}'::jsonb |  |
| 15 | `status` | text | no | 'approved'::text |  |
| 16 | `token_id` | uuid | yes |  |  |
| 17 | `partner_user_id` | uuid | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `source` | text | no | 'customer'::text |  |
| 20 | `reviewed_by` | uuid | yes |  |  |

## `public.mis_scene_cache`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 1 · check constraints 2
- Primary key: `customer_id, asset_key`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `asset_key` | text | no |  |  |
| 3 | `analysis` | jsonb | no |  |  |
| 4 | `model` | text | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `public.mkt_assets`

- Rows ≈ 152 · size 4776 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (item_id, kind, url)
- References: `item_id` → `public.mkt_items` (on delete c)
- Referenced by 2 tables: public.dsn_asset_prep, public.mkt_reviews
- Used by: 43 DB functions; frontend direct (PostgREST); edge fn: mkt,video-agent; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `item_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `url` | text | no |  |  |
| 5 | `storage_path` | text | yes |  |  |
| 6 | `title` | text | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `source_page` | text | yes |  |  |
| 9 | `source_type` | text | yes |  |  |
| 10 | `rights` | text | yes |  |  |
| 11 | `confidence` | text | yes |  |  |
| 12 | `approval` | text | no | 'needs_review'::text |  |
| 13 | `white_bg` | boolean | yes |  |  |
| 14 | `platform` | text | yes |  |  |
| 15 | `creator` | text | yes |  |  |
| 16 | `video_type` | text | yes |  |  |
| 17 | `language` | text | yes |  |  |
| 18 | `duration` | text | yes |  |  |
| 19 | `has_watermark` | boolean | yes |  |  |
| 20 | `has_retailer_logo` | boolean | yes |  |  |
| 21 | `customer_usable` | boolean | yes |  |  |
| 22 | `rank` | text | yes |  |  |
| 23 | `sort` | integer | no | 100 |  |
| 24 | `retrieved_at` | timestamp with time zone | yes | now() |  |
| 25 | `approved_by` | uuid | yes |  |  |
| 26 | `approved_label` | text | yes |  |  |
| 27 | `approved_at` | timestamp with time zone | yes |  |  |
| 28 | `created_at` | timestamp with time zone | no | now() |  |
| 29 | `updated_at` | timestamp with time zone | no | now() |  |
| 30 | `drive_file_id` | text | yes |  |  |

## `public.mkt_brand_docs`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 3 DB functions; frontend direct (PostgREST); edge fn: catalog-files; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `brand_key` | text | no |  |  |
| 3 | `kind` | text | no | 'catalog'::text |  |
| 4 | `title_ar` | text | no |  |  |
| 5 | `title_en` | text | yes |  |  |
| 6 | `subtitle_ar` | text | yes |  |  |
| 7 | `file_path` | text | no |  |  |
| 8 | `cover_path` | text | yes |  |  |
| 9 | `pages` | integer | yes |  |  |
| 10 | `size_bytes` | bigint | yes |  |  |
| 11 | `products_count` | integer | yes |  |  |
| 12 | `version_label` | text | yes |  |  |
| 13 | `accent` | text | yes |  |  |
| 14 | `is_current` | boolean | no | true |  |
| 15 | `sort` | integer | no | 0 |  |
| 16 | `created_by` | uuid | yes | auth.uid() |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mkt_items`

- Rows ≈ 2329 · size 2552 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 6 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (product_id), (share_token)
- References: `product_id` → `public.products` (on delete a)
- Referenced by 7 tables: private.hfd_jobs, public.dsn_designs, public.dsn_product_flags, public.mkt_assets, public.mkt_log, public.mkt_reviews, public.mkt_texts
- Used by: 77 DB functions; frontend direct (PostgREST); edge fn: mkt,opp-message,video-agent; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `brand_key` | text | no |  |  |
| 4 | `model` | text | yes |  |  |
| 5 | `name_en` | text | yes |  |  |
| 6 | `name_ar` | text | yes |  |  |
| 7 | `variant` | text | yes |  |  |
| 8 | `identity_confidence` | text | yes |  |  |
| 9 | `matched_by` | text | yes |  |  |
| 10 | `official_page` | text | yes |  |  |
| 11 | `status` | text | no | 'no_media'::text |  |
| 12 | `share_token` | text | no | replace(replace(encode(gen_random_bytes(9), 'base64'::text), |  |
| 13 | `drive_folder_id` | text | yes |  |  |
| 14 | `drive_folder_url` | text | yes |  |  |
| 15 | `drive_synced_at` | timestamp with time zone | yes |  |  |
| 16 | `last_verified_at` | timestamp with time zone | yes |  |  |
| 17 | `archived` | boolean | no | false |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |
| 20 | `sku` | text | yes |  |  |
| 21 | `barcode` | text | yes |  |  |
| 22 | `db_name` | text | yes |  |  |
| 23 | `category` | text | yes |  |  |
| 24 | `drive_meta` | jsonb | no | '{}'::jsonb |  |
| 25 | `drive_sync_status` | text | yes |  |  |
| 26 | `drive_content_count` | integer | yes |  |  |

## `public.mkt_log`

- Rows ≈ 0 · size 120 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `item_id` → `public.mkt_items` (on delete n)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mkt_log_id_seq'::regclass) |  |
| 2 | `item_id` | uuid | yes |  |  |
| 3 | `actor` | uuid | yes |  |  |
| 4 | `actor_label` | text | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `details` | jsonb | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `public.mkt_packs`

- Rows ≈ 4 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (token)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `token` | text | no | replace(replace(encode(gen_random_bytes(9), 'base64'::text), |  |
| 3 | `title` | text | no |  |  |
| 4 | `item_ids` | _uuid[] | no |  |  |
| 5 | `created_by` | uuid | yes |  |  |
| 6 | `created_label` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `expires_at` | timestamp with time zone | yes |  |  |
| 9 | `show_wholesale` | boolean | no | false |  |
| 10 | `rrp` | jsonb | yes |  |  |

## `public.mkt_reviews`

- Rows ≈ 1477 · size 800 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `asset_id` → `public.mkt_assets` (on delete n), `item_id` → `public.mkt_items` (on delete c)
- Used by: 7 DB functions; frontend direct (PostgREST); edge fn: mkt; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `item_id` | uuid | no |  |  |
| 3 | `asset_id` | uuid | yes |  |  |
| 4 | `category` | text | no |  |  |
| 5 | `question` | text | no |  |  |
| 6 | `candidate_url` | text | yes |  |  |
| 7 | `candidate_source` | text | yes |  |  |
| 8 | `why` | text | yes |  |  |
| 9 | `status` | text | no | 'open'::text |  |
| 10 | `resolution_note` | text | yes |  |  |
| 11 | `resolved_by` | uuid | yes |  |  |
| 12 | `resolved_label` | text | yes |  |  |
| 13 | `resolved_at` | timestamp with time zone | yes |  |  |
| 14 | `created_at` | timestamp with time zone | no | now() |  |

## `public.mkt_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: edge fn: mkt; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | jsonb | yes |  |  |
| 3 | `updated_at` | timestamp with time zone | yes | now() |  |

## `public.mkt_texts`

- Rows ≈ 1726 · size 8256 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `item_id`
- References: `item_id` → `public.mkt_items` (on delete c)
- Used by: 33 DB functions; frontend direct (PostgREST); edge fn: mkt,opp-message; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `item_id` | uuid | no |  |  |
| 2 | `short_ar` | text | yes |  |  |
| 3 | `features_ar` | jsonb | no | '[]'::jsonb |  |
| 4 | `for_whom_ar` | text | yes |  |  |
| 5 | `box_contents_ar` | jsonb | no | '[]'::jsonb |  |
| 6 | `specs` | jsonb | no | '[]'::jsonb |  |
| 7 | `whatsapp_ar` | text | yes |  |  |
| 8 | `store_ar` | text | yes |  |  |
| 9 | `sources` | jsonb | no | '[]'::jsonb |  |
| 10 | `confidence` | text | yes |  |  |
| 11 | `approval` | text | no | 'needs_review'::text |  |
| 12 | `approved_by` | uuid | yes |  |  |
| 13 | `approved_label` | text | yes |  |  |
| 14 | `approved_at` | timestamp with time zone | yes |  |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mnt_adjustments`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (adjustment_no)
- References: `product_id` → `public.products` (on delete a), `unit_id` → `public.mnt_units` (on delete a), `variance_id` → `public.mnt_variances` (on delete a)
- Used by: 4 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `adjustment_no` | text | no |  |  |
| 3 | `variance_id` | uuid | yes |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `unit_id` | uuid | yes |  |  |
| 6 | `pool` | text | no |  |  |
| 7 | `serial` | text | yes |  |  |
| 8 | `system_qty` | numeric | yes |  |  |
| 9 | `physical_qty` | numeric | yes |  |  |
| 10 | `delta` | numeric | no |  |  |
| 11 | `reason` | text | no |  |  |
| 12 | `evidence_path` | text | yes |  |  |
| 13 | `requested_by` | uuid | no |  |  |
| 14 | `requested_by_name` | text | yes |  |  |
| 15 | `requested_at` | timestamp with time zone | no | now() |  |
| 16 | `status` | text | no | 'pending'::text |  |
| 17 | `decided_by` | uuid | yes |  |  |
| 18 | `decided_by_name` | text | yes |  |  |
| 19 | `decided_at` | timestamp with time zone | yes |  |  |
| 20 | `decision_note` | text | yes |  |  |

## `public.mnt_alert_comments`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `alert_id` → `public.mnt_risk_alerts` (on delete a)
- Used by: 3 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mnt_alert_comments_id_seq'::regclass) |  |
| 2 | `alert_id` | uuid | no |  |  |
| 3 | `body` | text | no |  |  |
| 4 | `kind` | text | no | 'comment'::text |  |
| 5 | `author` | uuid | yes |  |  |
| 6 | `author_name` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.mnt_attachments`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `claim_id` → `public.supplier_claims` (on delete a), `count_id` → `public.mnt_counts` (on delete a), `receipt_id` → `public.mnt_receipts` (on delete a), `request_id` → `public.mnt_requests` (on delete a), `unit_id` → `public.mnt_units` (on delete a)
- Used by: 8 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `case_id` | uuid | yes |  |  |
| 3 | `request_id` | uuid | yes |  |  |
| 4 | `unit_id` | uuid | yes |  |  |
| 5 | `claim_id` | uuid | yes |  |  |
| 6 | `receipt_id` | uuid | yes |  |  |
| 7 | `count_id` | uuid | yes |  |  |
| 8 | `serial` | text | yes |  |  |
| 9 | `storage_path` | text | yes |  |  |
| 10 | `external_url` | text | yes |  |  |
| 11 | `file_name` | text | yes |  |  |
| 12 | `file_type` | text | yes |  |  |
| 13 | `category` | text | no | 'evidence'::text |  |
| 14 | `uploaded_by` | uuid | yes |  |  |
| 15 | `uploaded_by_name` | text | yes |  |  |
| 16 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 17 | `report_tag` | text | yes |  |  |

## `public.mnt_case_reports`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 4
- Primary key: `case_id`
- References: `case_id` → `public.mnt_cases` (on delete a)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `case_id` | uuid | no |  |  |
| 2 | `repair_result` | text | yes |  |  |
| 3 | `work_actions` | _text[] | no | '{}'::text[] |  |
| 4 | `work_notes` | text | yes |  |  |
| 5 | `tests` | jsonb | no | '{}'::jsonb |  |
| 6 | `final_note` | text | yes |  |  |
| 7 | `completed_by` | uuid | yes |  |  |
| 8 | `completed_by_name` | text | yes |  |  |
| 9 | `completed_at` | timestamp with time zone | yes |  |  |
| 10 | `updated_by` | uuid | yes |  |  |
| 11 | `updated_by_name` | text | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |
| 13 | `version` | integer | no | 1 |  |

## `public.mnt_cases`

- Rows ≈ 11160 · size 45456 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 21 · triggers 4 · check constraints 3
- Primary key: `id` · Unique: (case_no)
- References: `assigned_tech` → `public.ops_staff` (on delete a), `customer_id` → `public.customers` (on delete a), `fault_code` → `public.mnt_fault_codes` (on delete a), `product_id` → `public.products` (on delete a), `receipt_id` → `public.mnt_receipts` (on delete a), `request_id` → `public.mnt_requests` (on delete a), `salesperson_id` → `public.salespeople` (on delete a), `unit_id` → `public.mnt_units` (on delete a)
- Referenced by 15 tables: private.mnt_credit_items, private.rpl_items, private.smsa_jobs, private.wr_items, public.expenses, public.logistics_tasks, public.mnt_attachments, public.mnt_case_reports, public.mnt_movements, public.mnt_part_issues, public.mnt_replacements, public.mnt_risk_alerts, public.mnt_shipments, public.supplier_claims, public.wh_transfer_items
- Used by: 120 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `case_no` | text | no |  |  |
| 3 | `request_id` | uuid | yes |  |  |
| 4 | `receipt_id` | uuid | yes |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `customer_name` | text | yes |  |  |
| 7 | `city` | text | yes |  |  |
| 8 | `phone` | text | yes |  |  |
| 9 | `salesperson_id` | uuid | yes |  |  |
| 10 | `unit_id` | uuid | yes |  |  |
| 11 | `product_id` | uuid | yes |  |  |
| 12 | `brand` | text | yes |  |  |
| 13 | `product_name` | text | yes |  |  |
| 14 | `model` | text | yes |  |  |
| 15 | `sku` | text | yes |  |  |
| 16 | `qty` | integer | no | 1 |  |
| 17 | `serial` | text | yes |  |  |
| 18 | `barcode` | text | yes |  |  |
| 19 | `no_serial_reason` | text | yes |  |  |
| 20 | `invoice_no` | text | yes |  |  |
| 21 | `purchase_date` | date | yes |  |  |
| 22 | `warranty` | text | no | 'unknown'::text |  |
| 23 | `accessories` | text | yes |  |  |
| 24 | `complaint` | text | yes |  |  |
| 25 | `physical_condition` | text | yes |  |  |
| 26 | `shipping_damage` | boolean | no | false |  |
| 27 | `shipping_damage_note` | text | yes |  |  |
| 28 | `received_by` | uuid | yes |  |  |
| 29 | `received_at` | timestamp with time zone | yes |  |  |
| 30 | `assigned_tech` | uuid | yes |  |  |
| 31 | `status` | text | no | 'received'::text |  |
| 32 | `fault_code` | text | yes |  |  |
| 33 | `diagnosis` | text | yes |  |  |
| 34 | `internal_notes` | text | yes |  |  |
| 35 | `supplier_issue` | text | yes |  |  |
| 36 | `resolution` | text | yes |  |  |
| 37 | `replacement_requested_by` | uuid | yes |  |  |
| 38 | `replacement_approved_by` | uuid | yes |  |  |
| 39 | `replacement_approved_at` | timestamp with time zone | yes |  |  |
| 40 | `customer_update` | text | yes |  |  |
| 41 | `due_at` | timestamp with time zone | yes |  |  |
| 42 | `completed_at` | timestamp with time zone | yes |  |  |
| 43 | `delivered_at` | timestamp with time zone | yes |  |  |
| 44 | `closed_at` | timestamp with time zone | yes |  |  |
| 45 | `is_historical` | boolean | no | false |  |
| 46 | `legacy` | jsonb | yes |  |  |
| 47 | `source_ref` | text | yes |  |  |
| 48 | `created_by` | uuid | yes |  |  |
| 49 | `created_at` | timestamp with time zone | no | now() |  |
| 50 | `updated_at` | timestamp with time zone | no | now() |  |
| 51 | `display_invoice_no` | text | yes |  |  |
| 52 | `customer_alias` | text | yes |  |  |
| 53 | `customer_link` | text | yes |  |  |
| 54 | `product_link` | text | yes |  |  |
| 55 | `import_batch_id` | uuid | yes |  |  |

## `public.mnt_corrections`

- Rows ≈ 6 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 4 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | no |  |  |
| 4 | `field` | text | no |  |  |
| 5 | `old_value` | text | yes |  |  |
| 6 | `new_value` | text | yes |  |  |
| 7 | `reason` | text | no |  |  |
| 8 | `requested_by` | uuid | no |  |  |
| 9 | `requested_by_name` | text | yes |  |  |
| 10 | `requested_at` | timestamp with time zone | no | now() |  |
| 11 | `status` | text | no | 'pending'::text |  |
| 12 | `decided_by` | uuid | yes |  |  |
| 13 | `decided_at` | timestamp with time zone | yes |  |  |
| 14 | `decision_note` | text | yes |  |  |

## `public.mnt_count_expected`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `(none)`
- References: `count_id` → `public.mnt_counts` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 2 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `count_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | yes |  |  |
| 3 | `pool` | text | no |  |  |
| 4 | `expected_qty` | numeric | no |  |  |
| 5 | `serials` | _text[] | no | '{}'::text[] |  |
| 6 | `units` | jsonb | no | '[]'::jsonb |  |

## `public.mnt_count_lines`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `count_id` → `public.mnt_counts` (on delete a), `location_id` → `public.mnt_locations` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 6 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `pool` | text | yes |  |  |
| 5 | `location_id` | uuid | yes |  |  |
| 6 | `counted_qty` | numeric | no | 0 |  |
| 7 | `serials` | _text[] | no | '{}'::text[] |  |
| 8 | `photo_path` | text | yes |  |  |
| 9 | `counted_by` | uuid | yes |  |  |
| 10 | `counted_at` | timestamp with time zone | no | now() |  |
| 11 | `note` | text | yes |  |  |

## `public.mnt_counters`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 6 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `kind, yr`
- Used by: 1 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `kind` | text | no |  |  |
| 2 | `yr` | integer | no |  |  |
| 3 | `last` | bigint | no | 0 |  |

## `public.mnt_counts`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (count_no)
- Referenced by 4 tables: public.mnt_attachments, public.mnt_count_expected, public.mnt_count_lines, public.mnt_variances
- Used by: 7 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_no` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `scope` | text | no | 'all'::text |  |
| 5 | `scope_value` | text | yes |  |  |
| 6 | `status` | text | no | 'open'::text |  |
| 7 | `blind` | boolean | no | true |  |
| 8 | `started_by` | uuid | yes |  |  |
| 9 | `started_by_name` | text | yes |  |  |
| 10 | `started_at` | timestamp with time zone | no | now() |  |
| 11 | `submitted_by` | uuid | yes |  |  |
| 12 | `submitted_at` | timestamp with time zone | yes |  |  |
| 13 | `reviewed_by` | uuid | yes |  |  |
| 14 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 15 | `snapshot` | jsonb | yes |  |  |
| 16 | `notes` | text | yes |  |  |

## `public.mnt_erp_workshop_balance`

- Rows ≈ 0 · size 72 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `snapshot_date, code`
- References: `product_id` → `public.products` (on delete a)
- Used by: 1 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `snapshot_date` | date | no |  |  |
| 2 | `code` | text | no |  |  |
| 3 | `description` | text | yes |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `book_qty` | numeric | yes |  |  |
| 6 | `cost_sar` | numeric | yes |  |  |

## `public.mnt_events`

- Rows ≈ 10168 · size 5800 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 0
- Primary key: `id`
- Used by: 15 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mnt_events_id_seq'::regclass) |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | yes |  |  |
| 4 | `case_id` | uuid | yes |  |  |
| 5 | `request_id` | uuid | yes |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `old_value` | jsonb | yes |  |  |
| 8 | `new_value` | jsonb | yes |  |  |
| 9 | `reason` | text | yes |  |  |
| 10 | `customer_safe` | boolean | no | false |  |
| 11 | `actor` | uuid | yes |  |  |
| 12 | `actor_name` | text | yes |  |  |
| 13 | `actor_role` | text | yes |  |  |
| 14 | `at` | timestamp with time zone | no | now() |  |
| 15 | `effective_at` | timestamp with time zone | yes |  |  |
| 16 | `client_info` | text | yes |  |  |

## `public.mnt_fault_codes`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- Referenced by 2 tables: public.mnt_cases, public.supplier_claims
- Used by: 12 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `supplier_desc` | text | no |  |  |
| 5 | `sort` | integer | no | 100 |  |
| 6 | `active` | boolean | no | true |  |

## `public.mnt_legacy_parts`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mnt_legacy_parts_id_seq'::regclass) |  |
| 2 | `customer_name` | text | yes |  |  |
| 3 | `part_desc` | text | yes |  |  |
| 4 | `qty` | numeric | yes |  |  |
| 5 | `delivered_on` | date | yes |  |  |
| 6 | `waybill` | text | yes |  |  |
| 7 | `customer_id` | uuid | yes |  |  |

## `public.mnt_locations`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (code)
- References: `custodian_id` → `public.ops_staff` (on delete a)
- Referenced by 4 tables: public.mnt_count_lines, public.mnt_movements, public.mnt_units
- Used by: 3 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `kind` | text | no | 'shelf'::text |  |
| 5 | `custodian_id` | uuid | yes |  |  |
| 6 | `active` | boolean | no | true |  |
| 7 | `sort` | integer | no | 100 |  |

## `public.mnt_movements`

- Rows ≈ 1850 · size 1056 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `from_custodian` → `public.ops_staff` (on delete a), `from_location` → `public.mnt_locations` (on delete a), `product_id` → `public.products` (on delete a), `reverses` → `public.mnt_movements` (on delete a), `to_custodian` → `public.ops_staff` (on delete a), `to_location` → `public.mnt_locations` (on delete a), `unit_id` → `public.mnt_units` (on delete a)
- Referenced by 1 tables: public.mnt_movements
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mnt_movements_id_seq'::regclass) |  |
| 2 | `movement_type` | text | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `unit_id` | uuid | yes |  |  |
| 5 | `qty` | numeric | no |  |  |
| 6 | `from_pool` | text | yes |  |  |
| 7 | `to_pool` | text | yes |  |  |
| 8 | `from_location` | uuid | yes |  |  |
| 9 | `to_location` | uuid | yes |  |  |
| 10 | `from_custodian` | uuid | yes |  |  |
| 11 | `to_custodian` | uuid | yes |  |  |
| 12 | `case_id` | uuid | yes |  |  |
| 13 | `transfer_id` | uuid | yes |  |  |
| 14 | `adjustment_id` | uuid | yes |  |  |
| 15 | `count_id` | uuid | yes |  |  |
| 16 | `claim_id` | uuid | yes |  |  |
| 17 | `reason` | text | yes |  |  |
| 18 | `performed_by` | uuid | yes |  |  |
| 19 | `performed_by_name` | text | yes |  |  |
| 20 | `performed_at` | timestamp with time zone | no | now() |  |
| 21 | `effective_at` | timestamp with time zone | no | now() |  |
| 22 | `reverses` | bigint | yes |  |  |

## `public.mnt_part_issues`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `product_id` → `public.products` (on delete a), `technician_id` → `public.ops_staff` (on delete a)
- Used by: 8 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `technician_id` | uuid | no |  |  |
| 4 | `case_id` | uuid | yes |  |  |
| 5 | `qty_issued` | numeric | no |  |  |
| 6 | `qty_used` | numeric | no | 0 |  |
| 7 | `qty_returned` | numeric | no | 0 |  |
| 8 | `reason` | text | yes |  |  |
| 9 | `authorized_without_case_by` | uuid | yes |  |  |
| 10 | `issued_by` | uuid | yes |  |  |
| 11 | `issued_at` | timestamp with time zone | no | now() |  |
| 12 | `closed_at` | timestamp with time zone | yes |  |  |

## `public.mnt_product_config`

- Rows ≈ 9 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 5 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `tracking` | text | no | 'serialized'::text |  |
| 3 | `is_spare_part` | boolean | no | false |  |
| 4 | `serial_required` | boolean | no | true |  |
| 5 | `barcode_accepted` | boolean | no | true |  |
| 6 | `media_required` | boolean | no | true |  |
| 7 | `photo_required` | boolean | no | false |  |
| 8 | `video_required` | boolean | no | false |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |
| 10 | `updated_by` | uuid | yes |  |  |

## `public.mnt_receipts`

- Rows ≈ 283 · size 160 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `logistics_task_id` → `public.logistics_tasks` (on delete a), `request_id` → `public.mnt_requests` (on delete a), `shipment_id` → `public.mnt_shipments` (on delete a)
- Referenced by 3 tables: public.mnt_attachments, public.mnt_cases, public.mnt_variances
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_id` | uuid | yes |  |  |
| 3 | `logistics_task_id` | uuid | yes |  |  |
| 4 | `shipment_id` | uuid | yes |  |  |
| 5 | `expected_qty` | integer | yes |  |  |
| 6 | `received_qty` | integer | no |  |  |
| 7 | `package_condition` | text | yes |  |  |
| 8 | `shipping_damage` | boolean | no | false |  |
| 9 | `shipping_damage_note` | text | yes |  |  |
| 10 | `notes` | text | yes |  |  |
| 11 | `received_by` | uuid | no |  |  |
| 12 | `received_by_name` | text | yes |  |  |
| 13 | `received_at` | timestamp with time zone | no | now() |  |

## `public.mnt_replacements`

- Rows ≈ 342 · size 312 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `new_unit_id` → `public.mnt_units` (on delete a), `old_unit_id` → `public.mnt_units` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 16 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `case_id` | uuid | no |  |  |
| 3 | `replacement_type` | text | no |  |  |
| 4 | `part_kind` | text | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `qty` | numeric | no | 1 |  |
| 7 | `old_unit_id` | uuid | yes |  |  |
| 8 | `new_unit_id` | uuid | yes |  |  |
| 9 | `source_pool` | text | no |  |  |
| 10 | `old_unit_destination` | text | yes |  |  |
| 11 | `old_unit_received` | boolean | no | false |  |
| 12 | `requested_by` | uuid | yes |  |  |
| 13 | `approved_by` | uuid | yes |  |  |
| 14 | `approved_at` | timestamp with time zone | yes |  |  |
| 15 | `issued_by` | uuid | yes |  |  |
| 16 | `issued_by_name` | text | yes |  |  |
| 17 | `issued_at` | timestamp with time zone | no | now() |  |
| 18 | `status` | text | no | 'issued'::text |  |
| 19 | `notes` | text | yes |  |  |

## `public.mnt_requests`

- Rows ≈ 294 · size 320 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 2 · check constraints 5
- Primary key: `id` · Unique: (request_no)
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 8 tables: private.smsa_jobs, public.field_reports, public.logistics_tasks, public.mnt_attachments, public.mnt_cases, public.mnt_receipts, public.mnt_shipments, public.wh_returns
- Used by: 43 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_no` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `created_by` | uuid | yes |  |  |
| 6 | `created_by_name` | text | yes |  |  |
| 7 | `notes` | text | yes |  |  |
| 8 | `customer_name` | text | yes |  |  |
| 9 | `customer_code` | text | yes |  |  |
| 10 | `city` | text | yes |  |  |
| 11 | `address` | text | yes |  |  |
| 12 | `phone` | text | yes |  |  |
| 13 | `route` | text | no |  |  |
| 14 | `status` | text | no | 'open'::text |  |
| 15 | `expected_qty` | integer | yes |  |  |
| 16 | `maintenance_notes` | text | yes |  |  |
| 17 | `customer_update` | text | yes |  |  |
| 18 | `last_update_at` | timestamp with time zone | no | now() |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `closed_at` | timestamp with time zone | yes |  |  |
| 21 | `cancelled_reason` | text | yes |  |  |
| 22 | `location_url` | text | yes |  |  |
| 23 | `route_confirmed` | boolean | no | true |  |
| 24 | `opened_via` | text | no | 'sales'::text |  |
| 25 | `walkin_contact` | text | yes |  |  |
| 26 | `portal_client_request_id` | text | yes |  |  |

## `public.mnt_risk_alerts`

- Rows ≈ 686 · size 800 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (dedup_key)
- References: `case_id` → `public.mnt_cases` (on delete a), `rule_code` → `public.mnt_risk_rules` (on delete a), `unit_id` → `public.mnt_units` (on delete a)
- Referenced by 1 tables: public.mnt_alert_comments
- Used by: 8 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `rule_code` | text | no |  |  |
| 3 | `severity` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `reasons` | _text[] | no | '{}'::text[] |  |
| 6 | `details` | jsonb | no | '{}'::jsonb |  |
| 7 | `score` | integer | no | 0 |  |
| 8 | `case_id` | uuid | yes |  |  |
| 9 | `unit_id` | uuid | yes |  |  |
| 10 | `involved_user_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 11 | `involved_names` | _text[] | no | '{}'::text[] |  |
| 12 | `financial` | boolean | no | false |  |
| 13 | `dedup_key` | text | yes |  |  |
| 14 | `status` | text | no | 'new'::text |  |
| 15 | `reviewer` | uuid | yes |  |  |
| 16 | `reviewer_name` | text | yes |  |  |
| 17 | `resolution` | text | yes |  |  |
| 18 | `closed_by` | uuid | yes |  |  |
| 19 | `closed_at` | timestamp with time zone | yes |  |  |
| 20 | `created_at` | timestamp with time zone | no | now() |  |
| 21 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mnt_risk_rules`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code`
- Referenced by 1 tables: public.mnt_risk_alerts
- Used by: 10 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `title` | text | no |  |  |
| 3 | `severity` | text | no |  |  |
| 4 | `threshold` | numeric | yes |  |  |
| 5 | `window_days` | integer | yes |  |  |
| 6 | `financial` | boolean | no | false |  |
| 7 | `enabled` | boolean | no | true |  |
| 8 | `description` | text | yes |  |  |
| 9 | `updated_by` | uuid | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |
| 11 | `check_hint` | text | yes |  |  |

## `public.mnt_shipment_events`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `shipment_id` → `public.mnt_shipments` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mnt_shipment_events_id_seq'::regclass) |  |
| 2 | `shipment_id` | uuid | no |  |  |
| 3 | `status` | text | yes |  |  |
| 4 | `description` | text | yes |  |  |
| 5 | `location` | text | yes |  |  |
| 6 | `event_at` | timestamp with time zone | no | now() |  |
| 7 | `source` | text | no | 'manual'::text |  |
| 8 | `created_by` | uuid | yes |  |  |

## `public.mnt_shipments`

- Rows ≈ 156 · size 120 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `request_id` → `public.mnt_requests` (on delete a)
- Referenced by 3 tables: private.smsa_jobs, public.mnt_receipts, public.mnt_shipment_events
- Used by: 19 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_id` | uuid | yes |  |  |
| 3 | `case_id` | uuid | yes |  |  |
| 4 | `direction` | text | no |  |  |
| 5 | `courier` | text | no |  |  |
| 6 | `waybill_no` | text | yes |  |  |
| 7 | `tracking_no` | text | yes |  |  |
| 8 | `label_path` | text | yes |  |  |
| 9 | `pickup_address` | text | yes |  |  |
| 10 | `delivery_address` | text | yes |  |  |
| 11 | `status` | text | no | 'created'::text |  |
| 12 | `last_event` | text | yes |  |  |
| 13 | `last_event_at` | timestamp with time zone | yes |  |  |
| 14 | `expected_qty` | integer | yes |  |  |
| 15 | `created_by` | uuid | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `delivered_at` | timestamp with time zone | yes |  |  |

## `public.mnt_test_checks`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code`
- Used by: 3 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | yes |  |  |
| 4 | `applies_to` | _text[] | yes |  |  |
| 5 | `sort` | integer | no | 100 |  |
| 6 | `active` | boolean | no | true |  |

## `public.mnt_units`

- Rows ≈ 1097 · size 632 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (asset_no)
- References: `custodian_id` → `public.ops_staff` (on delete a), `customer_id` → `public.customers` (on delete a), `location_id` → `public.mnt_locations` (on delete a), `original_customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `tested_by` → `public.ops_staff` (on delete a)
- Referenced by 9 tables: public.mnt_adjustments, public.mnt_attachments, public.mnt_cases, public.mnt_movements, public.mnt_replacements, public.mnt_risk_alerts, public.mnt_variances, public.supplier_claims
- Used by: 38 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `asset_no` | text | yes |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `product_name` | text | yes |  |  |
| 5 | `brand` | text | yes |  |  |
| 6 | `sku` | text | yes |  |  |
| 7 | `serial` | text | yes |  |  |
| 8 | `barcode` | text | yes |  |  |
| 9 | `no_serial_reason` | text | yes |  |  |
| 10 | `pool` | text | no |  |  |
| 11 | `sub_status` | text | yes |  |  |
| 12 | `condition` | text | yes |  |  |
| 13 | `source` | text | yes |  |  |
| 14 | `location_id` | uuid | yes |  |  |
| 15 | `custodian_id` | uuid | yes |  |  |
| 16 | `customer_id` | uuid | yes |  |  |
| 17 | `original_customer_id` | uuid | yes |  |  |
| 18 | `original_case_id` | uuid | yes |  |  |
| 19 | `current_case_id` | uuid | yes |  |  |
| 20 | `tested_by` | uuid | yes |  |  |
| 21 | `test_result` | text | yes |  |  |
| 22 | `tested_at` | timestamp with time zone | yes |  |  |
| 23 | `approved_for_reuse` | boolean | no | false |  |
| 24 | `approved_by` | uuid | yes |  |  |
| 25 | `notes` | text | yes |  |  |
| 26 | `is_legacy` | boolean | no | false |  |
| 27 | `created_by` | uuid | yes |  |  |
| 28 | `created_at` | timestamp with time zone | no | now() |  |
| 29 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mnt_variances`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `count_id` → `public.mnt_counts` (on delete a), `product_id` → `public.products` (on delete a), `receipt_id` → `public.mnt_receipts` (on delete a), `transfer_id` → `public.wh_transfers` (on delete a), `unit_id` → `public.mnt_units` (on delete a)
- Referenced by 1 tables: public.mnt_adjustments
- Used by: 7 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `count_id` | uuid | yes |  |  |
| 3 | `transfer_id` | uuid | yes |  |  |
| 4 | `receipt_id` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `pool` | text | yes |  |  |
| 8 | `serial` | text | yes |  |  |
| 9 | `unit_id` | uuid | yes |  |  |
| 10 | `expected` | numeric | yes |  |  |
| 11 | `actual` | numeric | yes |  |  |
| 12 | `difference` | numeric | yes |  |  |
| 13 | `last_location` | text | yes |  |  |
| 14 | `last_custodian` | text | yes |  |  |
| 15 | `last_movement_at` | timestamp with time zone | yes |  |  |
| 16 | `last_case` | text | yes |  |  |
| 17 | `status` | text | no | 'open'::text |  |
| 18 | `resolution_note` | text | yes |  |  |
| 19 | `resolved_by` | uuid | yes |  |  |
| 20 | `resolved_at` | timestamp with time zone | yes |  |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |
| 22 | `item_name` | text | yes |  | Unlisted item of a stock request line (no product_id) — release 20270404090000 |

## `public.mnt_work_actions`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code`
- Used by: 4 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | yes |  |  |
| 4 | `sort` | integer | no | 100 |  |
| 5 | `active` | boolean | no | true |  |

## `public.mpm_incident_events`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `actor` → `public.salespeople` (on delete a), `incident_id` → `public.mpm_incidents` (on delete c)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mpm_incident_events_id_seq'::regclass) |  |
| 2 | `incident_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `kind` | text | no |  |  |
| 5 | `price` | numeric | yes |  |  |
| 6 | `previous_price` | numeric | yes |  |  |
| 7 | `from_status` | text | yes |  |  |
| 8 | `to_status` | text | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `observation_id` | bigint | yes |  |  |
| 11 | `actor` | uuid | yes |  |  |
| 12 | `actor_name` | text | yes |  |  |

## `public.mpm_incidents`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (incident_no)
- References: `assigned_to` → `public.salespeople` (on delete a), `product_id` → `public.products` (on delete a), `resolved_by` → `public.salespeople` (on delete a), `rule_id` → `public.mpm_price_rules` (on delete a), `seller_id` → `public.pi_sellers` (on delete a), `status_changed_by` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.mpm_incident_events
- Used by: 14 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `incident_no` | bigint | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `seller_id` | uuid | no |  |  |
| 5 | `rule_id` | uuid | yes |  |  |
| 6 | `url` | text | yes |  |  |
| 7 | `url_key` | text | yes |  |  |
| 8 | `listing_title` | text | yes |  |  |
| 9 | `source_domain` | text | yes |  |  |
| 10 | `match_level` | text | no |  |  |
| 11 | `match_reasons` | _text[] | no | '{}'::text[] |  |
| 12 | `min_price` | numeric | no |  |  |
| 13 | `detected_price` | numeric | no |  |  |
| 14 | `previous_price` | numeric | yes |  |  |
| 15 | `lowest_price` | numeric | yes |  |  |
| 16 | `diff_sar` | numeric | no |  |  |
| 17 | `diff_pct` | numeric | no |  |  |
| 18 | `severity` | text | no |  |  |
| 19 | `violation_active` | boolean | no | true |  |
| 20 | `status` | text | no | 'open'::text |  |
| 21 | `auto_resolved` | boolean | no | false |  |
| 22 | `suppress_until` | date | yes |  |  |
| 23 | `suppress_below` | numeric | yes |  |  |
| 24 | `assigned_to` | uuid | yes |  |  |
| 25 | `follow_up_at` | date | yes |  |  |
| 26 | `first_detected_at` | timestamp with time zone | no |  |  |
| 27 | `last_detected_at` | timestamp with time zone | no |  |  |
| 28 | `last_seen_at` | timestamp with time zone | no |  |  |
| 29 | `last_price_change_at` | timestamp with time zone | yes |  |  |
| 30 | `times_seen` | integer | no | 1 |  |
| 31 | `reopen_count` | integer | no | 0 |  |
| 32 | `last_observation_id` | bigint | yes |  |  |
| 33 | `status_changed_at` | timestamp with time zone | yes |  |  |
| 34 | `status_changed_by` | uuid | yes |  |  |
| 35 | `resolved_at` | timestamp with time zone | yes |  |  |
| 36 | `resolved_by` | uuid | yes |  |  |
| 37 | `created_at` | timestamp with time zone | no | now() |  |
| 38 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mpm_price_rules`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `approved_by` → `public.salespeople` (on delete a), `created_by` → `public.salespeople` (on delete a), `product_id` → `public.products` (on delete a), `superseded_by` → `public.mpm_price_rules` (on delete a)
- Referenced by 3 tables: public.mpm_incidents, public.mpm_price_rules, public.mpm_rule_log
- Used by: 10 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `sku` | text | yes |  |  |
| 4 | `barcode` | text | yes |  |  |
| 5 | `min_price` | numeric | no |  |  |
| 6 | `effective_from` | date | no |  |  |
| 7 | `effective_to` | date | yes |  |  |
| 8 | `notes` | text | yes |  |  |
| 9 | `approved_by` | uuid | yes |  |  |
| 10 | `approved_by_name` | text | no |  |  |
| 11 | `status` | text | no | 'active'::text |  |
| 12 | `superseded_by` | uuid | yes |  |  |
| 13 | `cancel_reason` | text | yes |  |  |
| 14 | `created_by` | uuid | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.mpm_rule_log`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `rule_id` → `public.mpm_price_rules` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('mpm_rule_log_id_seq'::regclass) |  |
| 2 | `rule_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `before` | jsonb | yes |  |  |
| 6 | `after` | jsonb | yes |  |  |
| 7 | `actor` | uuid | yes |  |  |
| 8 | `actor_name` | text | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `public.mpm_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 6 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `important_from_pct` | numeric | no | 5 |  |
| 3 | `critical_from_pct` | numeric | no | 10 |  |
| 4 | `important_from_sar` | numeric | yes |  |  |
| 5 | `critical_from_sar` | numeric | yes | 100 |  |
| 6 | `reevaluate_days` | integer | no | 7 |  |
| 7 | `promo_default_days` | integer | no | 14 |  |
| 8 | `classification_complete` | boolean | no | false |  |
| 9 | `classification_completed_at` | timestamp with time zone | yes |  |  |
| 10 | `classification_completed_by` | uuid | yes |  |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_by` | uuid | yes |  |  |

## `public.nc_audit`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes | auth.uid() |  |
| 4 | `actor_label` | text | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `entity` | text | no |  |  |
| 7 | `entity_key` | text | yes |  |  |
| 8 | `before` | jsonb | yes |  |  |
| 9 | `after` | jsonb | yes |  |  |

## `public.nc_categories`

- Rows ≈ 59 · size 192 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 6
- Primary key: `code`
- References: `department` → `public.nc_departments` (on delete a), `digest_group` → `public.nc_groups` (on delete a)
- Referenced by 2 tables: public.nc_overrides, public.nc_user_prefs
- Used by: 14 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `department` | text | no |  |  |
| 3 | `digest_group` | text | no |  |  |
| 4 | `name_ar` | text | no |  |  |
| 5 | `description_ar` | text | no | ''::text |  |
| 6 | `audience` | _text[] | no | '{}'::text[] |  |
| 7 | `kind` | text | no |  |  |
| 8 | `status` | text | no | 'preview'::text |  |
| 9 | `data_ready` | boolean | no | true |  |
| 10 | `data_note` | text | yes |  |  |
| 11 | `times` | _time[] | no | '{}'::time without time zone[] |  |
| 12 | `days` | _int4[] | no | '{0,1,2,3,4}'::integer[] |  |
| 13 | `every_minutes` | integer | yes |  |  |
| 14 | `window_start` | time without time zone | yes |  |  |
| 15 | `window_end` | time without time zone | yes |  |  |
| 16 | `reminder_hours` | integer | no | 24 |  |
| 17 | `escalate_hours` | integer | yes |  |  |
| 18 | `escalate_to` | _text[] | no | '{management}'::text[] |  |
| 19 | `priority` | text | no | 'normal'::text |  |
| 20 | `channels` | _text[] | no | '{inapp,push}'::text[] |  |
| 21 | `quiet_exempt` | boolean | no | false |  |
| 22 | `user_can_mute` | boolean | no | true |  |
| 23 | `thresholds` | jsonb | no | '{}'::jsonb |  |
| 24 | `title_tpl` | text | no | ''::text |  |
| 25 | `line_tpl` | text | no | ''::text |  |
| 26 | `push_tpl` | text | no | ''::text |  |
| 27 | `url_tpl` | text | no | '/notifications'::text |  |
| 28 | `vars_help` | jsonb | no | '{}'::jsonb |  |
| 29 | `replaces` | text | yes |  |  |
| 30 | `sort` | integer | no | 0 |  |
| 31 | `verified_at` | timestamp with time zone | yes |  |  |
| 32 | `verified_label` | text | yes |  |  |
| 33 | `updated_at` | timestamp with time zone | no | now() |  |
| 34 | `updated_label` | text | yes |  |  |

## `public.nc_conditions`

- Rows ≈ 59 · size 144 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (category, rcpt, cond_key)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `category` | text | no |  |  |
| 3 | `rcpt` | text | no |  |  |
| 4 | `cond_key` | text | no |  |  |
| 5 | `first_seen_at` | timestamp with time zone | no | now() |  |
| 6 | `last_seen_at` | timestamp with time zone | no | now() |  |
| 7 | `last_sig` | text | yes |  |  |
| 8 | `last_notified_at` | timestamp with time zone | yes |  |  |
| 9 | `notify_count` | integer | no | 0 |  |
| 10 | `last_inbox_id` | uuid | yes |  |  |
| 11 | `resolved_at` | timestamp with time zone | yes |  |  |
| 12 | `escalated_at` | timestamp with time zone | yes |  |  |
| 13 | `escalate_count` | integer | no | 0 |  |
| 14 | `last_vars` | jsonb | yes |  |  |

## `public.nc_deliveries`

- Rows ≈ 5006 · size 1792 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `inbox_id` → `public.nc_inbox` (on delete c)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `inbox_id` | uuid | no |  |  |
| 3 | `sp_id` | uuid | yes |  |  |
| 4 | `staff_id` | uuid | yes |  |  |
| 5 | `category` | text | yes |  |  |
| 6 | `channel` | text | no | 'push'::text |  |
| 7 | `status` | text | no |  |  |
| 8 | `reason` | text | yes |  |  |
| 9 | `request_id` | bigint | yes |  |  |
| 10 | `attempts` | integer | no | 0 |  |
| 11 | `http_status` | integer | yes |  |  |
| 12 | `response` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `submitted_at` | timestamp with time zone | yes |  |  |
| 15 | `finished_at` | timestamp with time zone | yes |  |  |

## `public.nc_departments`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- Referenced by 1 tables: public.nc_categories
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `enabled` | boolean | no | true |  |
| 4 | `not_before` | time without time zone | yes |  | no push to people of this department before this Riyadh time (sales: 12:00) |
| 5 | `sort` | integer | no | 0 |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |
| 7 | `updated_label` | text | yes |  |  |

## `public.nc_groups`

- Rows ≈ 2 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- Referenced by 1 tables: public.nc_categories
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `push_title` | text | no |  |  |
| 4 | `sort` | integer | no | 0 |  |

## `public.nc_inbox`

- Rows ≈ 4614 · size 6272 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 6 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `sp_id` → `public.salespeople` (on delete c), `staff_id` → `public.ops_staff` (on delete c)
- Referenced by 1 tables: public.nc_deliveries
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `sp_id` | uuid | yes |  |  |
| 3 | `staff_id` | uuid | yes |  |  |
| 4 | `category` | text | no |  |  |
| 5 | `digest_group` | text | yes |  |  |
| 6 | `department` | text | yes |  |  |
| 7 | `kind` | text | no | 'new'::text |  |
| 8 | `priority` | text | no | 'normal'::text |  |
| 9 | `title` | text | no |  |  |
| 10 | `body` | text | no | ''::text |  |
| 11 | `push_title` | text | yes |  |  |
| 12 | `push_body` | text | yes |  |  |
| 13 | `url` | text | no | '/notifications'::text |  |
| 14 | `sections` | jsonb | no | '[]'::jsonb |  |
| 15 | `cond_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 16 | `state` | text | no | 'new'::text |  |
| 17 | `read_at` | timestamp with time zone | yes |  |  |
| 18 | `opened_at` | timestamp with time zone | yes |  |  |
| 19 | `snoozed_until` | timestamp with time zone | yes |  |  |
| 20 | `resolved_at` | timestamp with time zone | yes |  |  |
| 21 | `resolved_reason` | text | yes |  |  |
| 22 | `is_preview` | boolean | no | false |  |
| 23 | `is_test` | boolean | no | false |  |
| 24 | `run_id` | bigint | yes |  |  |
| 25 | `created_at` | timestamp with time zone | no | now() |  |

## `public.nc_metrics`

- Rows ≈ 19 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `day, key`
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `day` | date | no |  |  |
| 2 | `key` | text | no |  |  |
| 3 | `value` | numeric | yes |  |  |

## `public.nc_overrides`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `category` → `public.nc_categories` (on delete c), `sp_id` → `public.salespeople` (on delete c), `staff_id` → `public.ops_staff` (on delete c)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `scope` | text | no |  |  |
| 3 | `role_key` | text | yes |  |  |
| 4 | `sp_id` | uuid | yes |  |  |
| 5 | `staff_id` | uuid | yes |  |  |
| 6 | `category` | text | yes |  |  |
| 7 | `enabled` | boolean | yes |  |  |
| 8 | `channels` | _text[] | yes |  |  |
| 9 | `times` | _time[] | yes |  |  |
| 10 | `quiet_start` | time without time zone | yes |  |  |
| 11 | `quiet_end` | time without time zone | yes |  |  |
| 12 | `daily_limit` | integer | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_label` | text | yes |  |  |

## `public.nc_runs`

- Rows ≈ 803 · size 408 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (slot_key)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `slot_key` | text | no |  |  |
| 3 | `digest_group` | text | yes |  |  |
| 4 | `categories` | _text[] | no | '{}'::text[] |  |
| 5 | `mode` | text | no | 'scheduled'::text |  |
| 6 | `started_at` | timestamp with time zone | no | now() |  |
| 7 | `finished_at` | timestamp with time zone | yes |  |  |
| 8 | `status` | text | no | 'running'::text |  |
| 9 | `stats` | jsonb | no | '{}'::jsonb |  |
| 10 | `error` | text | yes |  |  |

## `public.nc_settings`

> Master Notifications: global switch, pause, quiet hours, daily push limit. One row.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `paused_until` | timestamp with time zone | yes |  |  |
| 4 | `quiet_start` | time without time zone | no | '22:00:00'::time without time zone |  |
| 5 | `quiet_end` | time without time zone | no | '08:00:00'::time without time zone |  |
| 6 | `daily_limit` | integer | no | 6 |  |
| 7 | `catchup_hours` | integer | no | 3 |  |
| 8 | `send_empty` | boolean | no | false |  |
| 9 | `push_hide_amounts` | boolean | no | true |  |
| 10 | `preview_recipients` | _uuid[] | no | '{}'::uuid[] | salespeople ids that receive preview copies; empty = every administrator with a login |
| 11 | `admin_ids` | _uuid[] | no | '{}'::uuid[] | salespeople ids allowed to manage notifications besides management (manager/admin roles) |
| 12 | `enabled_changed_at` | timestamp with time zone | yes |  |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |
| 14 | `updated_label` | text | yes |  |  |

## `public.nc_user_prefs`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `category` → `public.nc_categories` (on delete c), `sp_id` → `public.salespeople` (on delete c), `staff_id` → `public.ops_staff` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `sp_id` | uuid | yes |  |  |
| 3 | `staff_id` | uuid | yes |  |  |
| 4 | `category` | text | yes |  |  |
| 5 | `muted` | boolean | no | false |  |
| 6 | `push_off` | boolean | no | false |  |
| 7 | `quiet_start` | time without time zone | yes |  |  |
| 8 | `quiet_end` | time without time zone | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.notifications`

- Rows ≈ 85 · size 96 KB · RLS on · policies {'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `severity` | text | no | 'info'::text |  |
| 4 | `category` | text | yes |  |  |
| 5 | `title` | text | no |  |  |
| 6 | `body` | text | yes |  |  |
| 7 | `action_type` | text | yes |  |  |
| 8 | `action_ref` | uuid | yes |  |  |
| 9 | `read_at` | timestamp with time zone | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `public.of_items`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 200 · size 152 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (sheet_id, product_id)
- References: `product_id` → `public.products` (on delete a), `sheet_id` → `public.of_sheets` (on delete c)
- Referenced by 1 tables: private.of_money
- Used by: 9 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `sheet_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `rank` | integer | no |  |  |
| 5 | `tier` | text | no |  |  |
| 6 | `stock` | numeric | no |  |  |
| 7 | `units_90` | numeric | no | 0 |  |
| 8 | `units_180` | numeric | no | 0 |  |
| 9 | `last_sale` | date | yes |  |  |
| 10 | `days_idle` | integer | yes |  |  |
| 11 | `cover_days` | integer | yes |  |  |
| 12 | `never_sold` | boolean | no | false |  |
| 13 | `regular_price_vat` | numeric | no |  |  |
| 14 | `suggested_discount_pct` | numeric | yes |  |  |
| 15 | `offer_price_vat` | numeric | yes |  |  |
| 16 | `status` | text | no | 'proposed'::text |  |
| 17 | `selected` | boolean | no | false |  |
| 18 | `catalog_ready` | boolean | no | false |  |
| 19 | `has_reel` | boolean | no | false |  |
| 20 | `reel_ready` | boolean | no | false |  |
| 21 | `note` | text | yes |  |  |
| 22 | `decided_label` | text | yes |  |  |
| 23 | `decided_at` | timestamp with time zone | yes |  |  |
| 24 | `actions` | jsonb | yes |  |  |

## `public.of_sheets`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 3 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (week_start)
- References: `partner_offer_id` → `public.partner_offers` (on delete a)
- Referenced by 1 tables: public.of_items
- Used by: 12 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `week_start` | date | no |  |  |
| 3 | `status` | text | no | 'draft'::text |  |
| 4 | `stock_date` | date | yes |  |  |
| 5 | `generated_at` | timestamp with time zone | no | now() |  |
| 6 | `generated_label` | text | yes |  |  |
| 7 | `summary` | jsonb | yes |  |  |
| 8 | `confirmed_by` | uuid | yes |  |  |
| 9 | `confirmed_label` | text | yes |  |  |
| 10 | `confirmed_at` | timestamp with time zone | yes |  |  |
| 11 | `offer_starts` | date | yes |  |  |
| 12 | `offer_ends` | date | yes |  |  |
| 13 | `partner_offer_id` | uuid | yes |  |  |
| 14 | `cat_brand_key` | text | yes |  |  |
| 15 | `cr_campaign_id` | uuid | yes |  |  |
| 16 | `result` | jsonb | yes |  |  |
| 17 | `closed_at` | timestamp with time zone | yes |  |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.opp_message_drafts`

- Rows ≈ 1 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `opportunity_id` → `public.sales_opportunities` (on delete c), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 3 DB functions; edge fn: opp-message; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `opportunity_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `variant` | text | no | 'base'::text |  |
| 7 | `with_image` | boolean | no | false |  |
| 8 | `design_id` | uuid | yes |  |  |
| 9 | `address_as` | text | yes |  |  |
| 10 | `text` | text | no |  |  |
| 11 | `final_text` | text | yes |  |  |
| 12 | `source` | text | no | 'ai'::text |  |
| 13 | `used_profile` | boolean | no | false |  |
| 14 | `action` | text | no | 'prepared'::text |  |
| 15 | `acted_at` | timestamp with time zone | yes |  |  |
| 16 | `created_by` | uuid | yes | auth.uid() |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |

## `public.opp_style_examples`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `salesperson_id` → `public.salespeople` (on delete c)
- Used by: 3 DB functions; frontend direct (PostgREST); edge fn: opp-message; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | no |  |  |
| 3 | `title` | text | no | ''::text |  |
| 4 | `messages` | jsonb | no | '[]'::jsonb |  |
| 5 | `n_messages` | integer | no | 0 |  |
| 6 | `n_dropped` | integer | no | 0 |  |
| 7 | `uploaded_by` | uuid | yes | auth.uid() |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.opp_style_profiles`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `salesperson_id`
- References: `salesperson_id` → `public.salespeople` (on delete c)
- Used by: 4 DB functions; frontend direct (PostgREST); edge fn: opp-message; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER,TRUNCATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `salesperson_id` | uuid | no |  |  |
| 2 | `profile` | jsonb | no | '{}'::jsonb |  |
| 3 | `summary_ar` | text | yes |  |  |
| 4 | `n_examples` | integer | no | 0 |  |
| 5 | `n_messages` | integer | no | 0 |  |
| 6 | `source` | text | no | 'ai'::text |  |
| 7 | `built_at` | timestamp with time zone | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |
| 9 | `updated_by` | uuid | yes | auth.uid() |  |

## `public.opp_wa_packs`

- Rows ≈ 6 · size 168 KB · RLS on · policies {'ALL': 1} · indexes 5 · triggers 0 · check constraints 8
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 11 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `opportunity_ids` | _uuid[] | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 6 | `wa_types` | _text[] | no | '{}'::text[] |  |
| 7 | `buyer_kind` | text | no |  |  |
| 8 | `template` | text | no |  |  |
| 9 | `facts` | jsonb | no | '{}'::jsonb |  |
| 10 | `price_hash` | text | yes |  |  |
| 11 | `price_status` | text | no | 'not_needed'::text |  |
| 12 | `media` | jsonb | no | '[]'::jsonb |  |
| 13 | `media_missing` | boolean | no | false |  |
| 14 | `address_as` | text | yes |  |  |
| 15 | `contact_kind` | text | yes |  |  |
| 16 | `contact_phone` | text | yes |  |  |
| 17 | `style` | text | yes |  |  |
| 18 | `source` | text | no | 'template'::text |  |
| 19 | `generated_text` | text | yes |  |  |
| 20 | `final_text` | text | yes |  |  |
| 21 | `edited` | boolean | yes |  |  |
| 22 | `with_image` | boolean | yes |  |  |
| 23 | `with_price` | boolean | yes |  |  |
| 24 | `qty_offered` | numeric | yes |  |  |
| 25 | `state` | text | no | 'prepared'::text |  |
| 26 | `blocked_reason` | text | yes |  |  |
| 27 | `attempts` | integer | no | 0 |  |
| 28 | `channel` | text | yes |  |  |
| 29 | `delivery_state` | text | yes |  |  |
| 30 | `sent_at` | timestamp with time zone | yes |  |  |
| 31 | `outcome` | text | yes |  |  |
| 32 | `outcome_at` | timestamp with time zone | yes |  |  |
| 33 | `outcome_note` | text | yes |  |  |
| 34 | `follow_up_on` | date | yes |  |  |
| 35 | `text_purged_at` | timestamp with time zone | yes |  |  |
| 36 | `created_by` | uuid | yes | auth.uid() |  |
| 37 | `created_at` | timestamp with time zone | no | now() |  |
| 38 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.opportunity_activities`

- Rows ≈ 51 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `opportunity_id` → `public.sales_opportunities` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 15 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `opportunity_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `channel` | text | yes |  |  |
| 6 | `outcome` | text | yes |  |  |
| 7 | `notes` | text | yes |  |  |
| 8 | `next_followup_date` | date | yes |  |  |
| 9 | `expected_qty` | numeric | yes |  |  |
| 10 | `expected_value` | numeric | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `public.ops_staff`

> Maintenance / logistics / warehouse employees (not sales reps). Mahmoud Anbar here is the MAINTENANCE manager — different person from Mahmoud (company management, salespeople table).

- Rows ≈ 10 · size 104 KB · RLS on · policies {'SELECT': 2} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (auth_user_id), (email)
- References: `auth_user_id` → `auth.users` (on delete a), `home_zone` → `public.delivery_zones` (on delete a)
- Referenced by 35 tables: private.hr_employees, private.ma_settings, private.mkt_publishers, private.mnt_report_access, public.cr_commission_runs, public.cr_points_adjustments, public.cr_private_notes, public.cr_targets, public.cr_tasks, public.delivery_zones, public.expense_staff_defaults, public.expenses, public.field_reports, public.logistics_tasks, public.mnt_cases, public.mnt_locations, public.mnt_movements, public.mnt_part_issues, public.mnt_units, public.nc_inbox, public.nc_overrides, public.nc_user_prefs, public.push_subscriptions, public.route_plans, public.task_lists, public.task_prefs, public.task_recurrence
- Used by: 155 DB functions; frontend direct (PostgREST); edge fn: agent-chat,ai-order,order-read,secretary; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `name_en` | text | yes |  |  |
| 4 | `email` | text | yes |  |  |
| 5 | `phone` | text | yes |  |  |
| 6 | `ops_role` | text | no |  |  |
| 7 | `auth_user_id` | uuid | yes |  |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `home_zone` | text | yes |  |  |
| 11 | `vehicle_capacity` | integer | yes |  |  |
| 12 | `work_start` | time without time zone | yes |  |  |
| 13 | `work_end` | time without time zone | yes |  |  |

## `public.order_approval_audit`

- Rows ≈ 5 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- Used by: 1 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `order_no` | text | yes |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `salesperson_name` | text | yes |  |  |
| 7 | `decision` | text | no |  |  |
| 8 | `decided_by` | uuid | yes |  |  |
| 9 | `decided_by_name` | text | yes |  |  |
| 10 | `decided_by_role` | text | yes |  |  |
| 11 | `decided_by_user` | uuid | yes |  |  |
| 12 | `decided_at` | timestamp with time zone | no | now() |  |
| 13 | `d45_59` | numeric | no | 0 |  |
| 14 | `d60_89` | numeric | no | 0 |  |
| 15 | `d90_plus` | numeric | no | 0 |  |
| 16 | `total_overdue` | numeric | no | 0 |  |
| 17 | `note` | text | yes |  |  |

## `public.order_fulfillment`

> Routing decision per order (one row). Written only by private.dlv_apply and the dlv_* RPCs; read via dlv_order / dlv_board / dlv_jeddah_queue / wh_order_card. · Server-side only: RLS on with no policy, so browsers (anon/authenticated) get n

- Rows ≈ 13 · size 88 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `order_id`
- References: `order_id` → `public.orders` (on delete c)
- Used by: 21 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `order_id` | uuid | no |  |  |
| 2 | `delivery_method` | text | yes |  |  |
| 3 | `routing_status` | text | no | 'ROUTED'::text |  |
| 4 | `destination_city` | text | yes |  |  |
| 5 | `city_code` | text | yes |  |  |
| 6 | `city_ar` | text | yes |  |  |
| 7 | `city_source` | text | yes |  |  |
| 8 | `service_zone` | text | yes |  |  |
| 9 | `assigned_branch` | text | yes |  |  |
| 10 | `pickup_branch` | text | yes |  |  |
| 11 | `owner_staff_id` | uuid | yes |  |  |
| 12 | `owner_name` | text | yes |  |  |
| 13 | `courier_required` | boolean | no | false |  |
| 14 | `routing_reason` | text | yes |  |  |
| 15 | `override_method` | text | yes |  |  |
| 16 | `override_zone` | text | yes |  |  |
| 17 | `override_reason` | text | yes |  |  |
| 18 | `override_by` | uuid | yes |  |  |
| 19 | `override_by_name` | text | yes |  |  |
| 20 | `override_at` | timestamp with time zone | yes |  |  |
| 21 | `original_routing` | jsonb | yes |  |  |
| 22 | `branch_sent_at` | timestamp with time zone | yes |  |  |
| 23 | `branch_sent_by` | text | yes |  |  |
| 24 | `branch_received_at` | timestamp with time zone | yes |  |  |
| 25 | `branch_received_by` | text | yes |  |  |
| 26 | `notified_ready_at` | timestamp with time zone | yes |  |  |
| 27 | `routed_at` | timestamp with time zone | no | now() |  |
| 28 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.order_fulfillment_events`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 16 · size 88 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `order_id` → `public.orders` (on delete c)
- Used by: 8 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('order_fulfillment_events_id_seq'::regclass) |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor` | uuid | yes |  |  |
| 5 | `actor_label` | text | yes |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `before` | jsonb | yes |  |  |
| 8 | `after` | jsonb | yes |  |  |
| 9 | `note` | text | yes |  |  |

## `public.order_invoice_links`

> Deny-by-default (RLS on, no policy): Brains/ERP invoices matched to app orders. Read via order_stuck_list(); written by private.order_autoclose_run() / order_stuck_action().

- Rows ≈ 11 · size 96 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (order_id, doc_key)
- References: `linked_by` → `public.salespeople` (on delete a), `order_id` → `public.orders` (on delete c)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('order_invoice_links_id_seq'::regclass) |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `doc_key` | text | no |  |  |
| 4 | `doc_number` | text | no |  |  |
| 5 | `display_no` | text | yes |  |  |
| 6 | `invoice_date` | date | yes |  |  |
| 7 | `net_total` | numeric | yes |  |  |
| 8 | `coverage` | text | no |  |  |
| 9 | `method` | text | no |  |  |
| 10 | `active` | boolean | no | true |  |
| 11 | `linked_by` | uuid | yes |  |  |
| 12 | `linked_at` | timestamp with time zone | no | now() |  |
| 13 | `released_at` | timestamp with time zone | yes |  |  |

## `public.order_items`

- Rows ≈ 19 · size 96 KB · RLS on · policies {'SELECT': 2, 'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 3 · triggers 7 · check constraints 0
- Primary key: `id`
- References: `gift_by` → `public.salespeople` (on delete a), `order_id` → `public.orders` (on delete c), `product_id` → `public.products` (on delete a)
- Referenced by 2 tables: public.backorders, public.wh_order_lines
- Used by: 55 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_id` | uuid | yes |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `qty` | numeric | no |  |  |
| 5 | `unit_price` | numeric | no |  |  |
| 6 | `line_total` | numeric | no |  |  |
| 7 | `is_gift` | boolean | no | false |  |
| 8 | `gift_by` | uuid | yes |  |  |
| 9 | `gift_by_name` | text | yes |  |  |
| 10 | `gift_at` | timestamp with time zone | yes |  |  |
| 11 | `gift_note` | text | yes |  |  |
| 12 | `price_source` | text | yes |  |  |
| 13 | `price_rule_id` | uuid | yes |  |  |
| 14 | `price_list` | numeric | yes |  |  |

## `public.order_ops_events`

> Deny-by-default (RLS on, no policy): append-only log of stuck-order actions, gifts, auto-closes and warehouse alerts. Read via order_stuck_list().

- Rows ≈ 11 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `by_sp` → `public.salespeople` (on delete a), `order_id` → `public.orders` (on delete c)
- Used by: 7 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('order_ops_events_id_seq'::regclass) |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `order_item_id` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `detail` | jsonb | no | '{}'::jsonb |  |
| 6 | `note` | text | yes |  |  |
| 7 | `by_sp` | uuid | yes |  |  |
| 8 | `by_name` | text | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |

## `public.orders`

- Rows ≈ 13 · size 160 KB · RLS on · policies {'SELECT': 2, 'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 7 · triggers 20 · check constraints 6
- Primary key: `id` · Unique: (order_no)
- References: `approved_by` → `public.salespeople` (on delete a), `closed_by` → `public.salespeople` (on delete a), `customer_id` → `public.customers` (on delete a), `driver_task_id` → `public.logistics_tasks` (on delete n), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 29 tables: private.aramex_jobs, private.order_alerts_sent, private.order_handoffs, private.order_tracking, private.order_tracking_events, public.backorder_releases, public.backorders, public.credit_note_requests, public.expenses, public.hs_order_captures, public.invoices, public.logistics_tasks, public.order_fulfillment, public.order_fulfillment_events, public.order_invoice_links, public.order_items, public.order_ops_events, public.partner_carts, public.partner_offer_claims, public.partner_orders, public.partner_points_ledger, public.partner_reward_redemptions, public.sol_requests, public.tasks, public.v
- Used by: 174 DB functions; frontend direct (PostgREST); edge fn: agent-chat,secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_no` | text | yes |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `status` | text | no | 'new'::text |  |
| 6 | `subtotal` | numeric | yes | 0 |  |
| 7 | `vat` | numeric | yes | 0 |  |
| 8 | `total` | numeric | yes | 0 |  |
| 9 | `notes` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |
| 12 | `payment_method` | text | yes |  |  |
| 13 | `delivery_address` | text | yes |  |  |
| 14 | `receiver_name` | text | yes |  |  |
| 15 | `receiver_phone` | text | yes |  |  |
| 16 | `invoice_status` | text | no | 'not_invoiced'::text |  |
| 17 | `overdue_warning_ack` | boolean | no | false |  |
| 18 | `approval_status` | text | no | 'not_required'::text |  |
| 19 | `approval_note` | text | yes |  |  |
| 20 | `approved_by` | uuid | yes |  |  |
| 21 | `approved_at` | timestamp with time zone | yes |  |  |
| 22 | `inventory_check_required` | boolean | no | false |  |
| 23 | `delivery_status` | text | yes |  |  |
| 24 | `driver_task_id` | uuid | yes |  |  |
| 25 | `warehouse` | text | no | 'RIYADH'::text |  |
| 26 | `shipping_method` | text | yes |  |  |
| 27 | `wh_priority` | text | no | 'normal'::text |  |
| 28 | `must_leave_by` | timestamp with time zone | yes |  |  |
| 29 | `wh_note` | text | yes |  |  |
| 30 | `prep_started_at` | timestamp with time zone | yes |  |  |
| 31 | `prep_started_by` | text | yes |  |  |
| 32 | `prepared_at` | timestamp with time zone | yes |  |  |
| 33 | `prepared_by` | text | yes |  |  |
| 34 | `handed_at` | timestamp with time zone | yes |  |  |
| 35 | `handed_by` | text | yes |  |  |
| 36 | `courier` | text | yes |  |  |
| 37 | `tracking_no` | text | yes |  |  |
| 38 | `shipped_at` | timestamp with time zone | yes |  |  |
| 39 | `shipped_by` | text | yes |  |  |
| 40 | `delivered_at` | timestamp with time zone | yes |  |  |
| 41 | `packages_count` | integer | yes |  |  |
| 42 | `wh_issue_open` | boolean | no | false |  |
| 43 | `delivery_city` | text | yes |  | Delivery city for this order when it differs from the customer's city (set at order creation or via dlv_set_city). Routi |
| 44 | `fulfillment_state` | text | yes |  | Derived by trigger orders_zz_fulfillment_state (private.dlv_state_of): PREPARING / ADDRESS_REVIEW_REQUIRED / AWAITING_BR |
| 45 | `fulfillment_route` | text | yes |  | Derived: LOCAL:<zone> / COURIER / PICKUP / REVIEW. |
| 46 | `closed_at` | timestamp with time zone | yes |  |  |
| 47 | `closed_reason` | text | yes |  |  |
| 48 | `closed_note` | text | yes |  |  |
| 49 | `closed_by` | uuid | yes |  |  |

## `public.owner_decisions`

> «قراراتي»: questions waiting on Abdullah / Mahmoud. Add with private.od_add, answered on /my-decisions, followed up with private.od_followups + od_mark_handled.

- Rows ≈ 20 · size 104 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 12
- Primary key: `id` · Unique: (dedupe_key)
- Used by: 9 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `dedupe_key` | text | no |  |  |
| 3 | `kind` | text | no | 'decision'::text |  |
| 4 | `title` | text | no |  |  |
| 5 | `body` | text | yes |  |  |
| 6 | `source` | text | no | 'claude'::text |  |
| 7 | `source_label` | text | yes |  |  |
| 8 | `thread_id` | text | yes |  |  |
| 9 | `link` | text | yes |  |  |
| 10 | `options` | jsonb | no | '[{"key": "yes", "label": "موافق"}, {"key": "no", "label": " |  |
| 11 | `recommended` | text | yes |  |  |
| 12 | `priority` | smallint | no | 2 |  |
| 13 | `deadline` | date | yes |  |  |
| 14 | `for_whom` | text | no | 'abdullah'::text |  |
| 15 | `status` | text | no | 'open'::text |  |
| 16 | `decision` | text | yes |  |  |
| 17 | `decision_label` | text | yes |  |  |
| 18 | `note` | text | yes |  |  |
| 19 | `decided_at` | timestamp with time zone | yes |  |  |
| 20 | `decided_by` | uuid | yes |  |  |
| 21 | `decided_by_name` | text | yes |  |  |
| 22 | `handled_at` | timestamp with time zone | yes |  |  |
| 23 | `handled_note` | text | yes |  |  |
| 24 | `payload` | jsonb | no | '{}'::jsonb |  |
| 25 | `created_at` | timestamp with time zone | no | now() |  |
| 26 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pa_content_gaps`

- Rows ≈ 1527 · size 632 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `missing` | _text[] | no | '{}'::text[] |  |
| 3 | `score` | integer | no | 0 |  |
| 4 | `demand_30d` | integer | no | 0 |  |
| 5 | `unanswered_30d` | integer | no | 0 |  |
| 6 | `is_new` | boolean | no | false |  |
| 7 | `review_id` | uuid | yes |  |  |
| 8 | `first_seen` | timestamp with time zone | no | now() |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |
| 10 | `resolved_at` | timestamp with time zone | yes |  |  |

## `public.pa_events`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `surface` | text | no |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `query` | text | yes |  |  |
| 9 | `data` | jsonb | no | '{}'::jsonb |  |
| 10 | `at` | timestamp with time zone | no | now() |  |

## `public.pa_questions`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 5 · triggers 1 · check constraints 5
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `surface` | text | no |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `kind` | text | no |  |  |
| 8 | `question` | text | yes |  |  |
| 9 | `answer` | text | yes |  |  |
| 10 | `status` | text | no |  |  |
| 11 | `model` | text | yes |  |  |
| 12 | `ms` | integer | yes |  |  |
| 13 | `at` | timestamp with time zone | no | now() |  |

## `public.pa_reports`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 1 · check constraints 6
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `resolved_product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 4 DB functions; edge fn: product-assistant
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `surface` | text | no |  |  |
| 6 | `code` | text | yes |  |  |
| 7 | `model_text` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `photo_path` | text | yes |  |  |
| 10 | `status` | text | no | 'open'::text |  |
| 11 | `resolved_product_id` | uuid | yes |  |  |
| 12 | `resolved_by` | uuid | yes |  |  |
| 13 | `resolved_label` | text | yes |  |  |
| 14 | `resolved_at` | timestamp with time zone | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_accounts`

> Smart Partner OS: one row per customer that has the partner portal. Pixel is the pilot.

- Rows ≈ 1 · size 64 KB · RLS on · policies {'ALL': 2, 'SELECT': 1} · indexes 1 · triggers 1 · check constraints 2
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Referenced by 50 tables: private.partner_store_claims, private.partner_store_links, public.partner_branches, public.partner_buyback_requests, public.partner_carts, public.partner_count_cases, public.partner_count_exclusions, public.partner_count_schedules, public.partner_count_sessions, public.partner_count_videos, public.partner_count_zones, public.partner_customer_discounts, public.partner_display_awards, public.partner_display_missions, public.partner_display_photos, public.partner_display_tasks, public.partner_display_zones, public.partner_events, public.partner_notifications, public.partner_offer_claims, public.p
- Used by: 112 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `display_name` | text | no |  |  |
| 3 | `status` | text | no | 'pilot'::text |  |
| 4 | `portal_enabled` | boolean | no | false |  |
| 5 | `pickup_enabled` | boolean | no | false |  |
| 6 | `delivery_enabled` | boolean | no | true |  |
| 7 | `show_credit` | boolean | no | false |  |
| 8 | `price_tier` | text | yes |  |  |
| 9 | `settings` | jsonb | no | '{}'::jsonb |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_ai_summaries`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete c)
- Used by: 1 DB functions; edge fn: partner-insights
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `input_hash` | text | no |  |  |
| 3 | `summary` | jsonb | no |  |  |
| 4 | `model` | text | yes |  |  |
| 5 | `created_by` | uuid | yes |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_branches`

- Rows ≈ 1 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 2} · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id` · Unique: (customer_id, code)
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Referenced by 29 tables: private.partner_store_claims, private.partner_store_links, private.wtb_branches, public.partner_buyback_requests, public.partner_carts, public.partner_count_cases, public.partner_count_exclusions, public.partner_count_schedules, public.partner_count_sessions, public.partner_count_zones, public.partner_display_awards, public.partner_display_tasks, public.partner_display_zones, public.partner_orders, public.partner_return_requests, public.partner_reward_lost_sales, public.partner_reward_redemptions, public.partner_reward_sales, public.partner_reward_targets, public.partner_staff_wallet_ledger, p
- Used by: 57 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `code` | text | yes |  |  |
| 4 | `name` | text | no |  |  |
| 5 | `city` | text | yes |  |  |
| 6 | `address` | text | yes |  |  |
| 7 | `location_url` | text | yes |  |  |
| 8 | `is_main` | boolean | no | false |  |
| 9 | `active` | boolean | no | true |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `confirmed_at` | timestamp with time zone | yes |  |  |
| 12 | `notes` | text | yes |  |  |

## `public.partner_buyback_lines`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 5
- Primary key: `id` · Unique: (request_id, product_id)
- References: `product_id` → `public.products` (on delete a), `request_id` → `public.partner_buyback_requests` (on delete c), `swap_product_id` → `public.products` (on delete a), `target_product_id` → `public.products` (on delete a)
- Referenced by 1 tables: public.partner_offers
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `qty` | integer | no |  |  |
| 5 | `condition` | text | no | 'sealed'::text |  |
| 6 | `swap_product_id` | uuid | yes |  |  |
| 7 | `eligible_qty` | numeric | no |  |  |
| 8 | `original_unit_price` | numeric | yes |  |  |
| 9 | `original_invoice_date` | date | yes |  |  |
| 10 | `resolution` | text | yes |  |  |
| 11 | `offer_unit_price` | numeric | yes |  |  |
| 12 | `offer_qty` | integer | yes |  |  |
| 13 | `target_product_id` | uuid | yes |  |  |
| 14 | `economics` | jsonb | yes |  |  |

## `public.partner_buyback_requests`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (client_request_id), (request_no)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a), `wh_return_id` → `public.wh_returns` (on delete a)
- Referenced by 1 tables: public.partner_buyback_lines
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_no` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `branch_id` | uuid | yes |  |  |
| 5 | `kind` | text | no | 'sell'::text |  |
| 6 | `status` | text | no | 'submitted'::text |  |
| 7 | `note` | text | yes |  |  |
| 8 | `client_request_id` | text | no |  |  |
| 9 | `token_id` | uuid | yes |  |  |
| 10 | `decided_by` | uuid | yes |  |  |
| 11 | `decided_at` | timestamp with time zone | yes |  |  |
| 12 | `decision_note` | text | yes |  |  |
| 13 | `responded_at` | timestamp with time zone | yes |  |  |
| 14 | `wh_return_id` | uuid | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_cart_lines`

- Rows ≈ 42 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 2 · check constraints 1
- Primary key: `cart_id, product_id`
- References: `cart_id` → `public.partner_carts` (on delete c), `product_id` → `public.products` (on delete a), `reel_id` → `public.product_reels` (on delete n)
- Used by: 25 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `cart_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `qty` | integer | no |  |  |
| 4 | `added_at` | timestamp with time zone | no | now() |  |
| 5 | `reel_id` | uuid | yes |  |  |

## `public.partner_carton_import_rows`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `import_id, row_no`
- References: `import_id` → `public.partner_carton_imports` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `import_id` | uuid | no |  |  |
| 2 | `row_no` | integer | no |  |  |
| 3 | `brand` | text | yes |  |  |
| 4 | `model` | text | yes |  |  |
| 5 | `sku` | text | yes |  |  |
| 6 | `barcode` | text | yes |  |  |
| 7 | `units_raw` | text | yes |  |  |
| 8 | `units` | integer | yes |  |  |
| 9 | `product_id` | uuid | yes |  |  |
| 10 | `existing_qty` | integer | yes |  |  |
| 11 | `status` | text | no |  |  |
| 12 | `message` | text | yes |  |  |
| 13 | `applied` | boolean | no | false |  |

## `public.partner_carton_imports`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Referenced by 1 tables: public.partner_carton_import_rows
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `file_name` | text | yes |  |  |
| 3 | `status` | text | no | 'staged'::text |  |
| 4 | `rows_total` | integer | no | 0 |  |
| 5 | `rows_ok` | integer | no | 0 |  |
| 6 | `rows_flagged` | integer | no | 0 |  |
| 7 | `rows_applied` | integer | yes |  |  |
| 8 | `uploaded_by` | uuid | yes | auth.uid() |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `applied_by` | uuid | yes |  |  |
| 11 | `applied_at` | timestamp with time zone | yes |  |  |

## `public.partner_carts`

- Rows ≈ 14 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `order_id` → `public.orders` (on delete a), `suggested_by` → `public.salespeople` (on delete a)
- Referenced by 3 tables: public.partner_cart_lines, public.partner_orders, public.partner_replenishment_runs
- Used by: 24 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `kind` | text | no | 'customer'::text |  |
| 4 | `status` | text | no | 'open'::text |  |
| 5 | `title` | text | yes |  |  |
| 6 | `note` | text | yes |  |  |
| 7 | `suggested_by` | uuid | yes |  |  |
| 8 | `branch_id` | uuid | yes |  |  |
| 9 | `order_id` | uuid | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_commercial_settings`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | smallint | no | 1 |  |
| 2 | `margin_threshold_pct` | numeric | yes |  |  |
| 3 | `return_window_days` | integer | yes |  |  |
| 4 | `buyback_open_box_haircut_pct` | numeric | yes |  |  |
| 5 | `risk_low_days` | integer | no | 30 |  |
| 6 | `risk_high_days` | integer | no | 90 |  |
| 7 | `offer_max_targets` | integer | no | 25 |  |
| 8 | `updated_by` | uuid | yes | auth.uid() |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_count_cases`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `first_session_id` → `public.partner_count_sessions` (on delete a), `last_session_id` → `public.partner_count_sessions` (on delete a), `product_id` → `public.products` (on delete a), `resolved_by` → `public.salespeople` (on delete a), `resolved_by_partner` → `public.partner_users` (on delete a)
- Referenced by 1 tables: public.partner_count_results
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | no |  |  |
| 4 | `product_id` | uuid | no |  |  |
| 5 | `status` | text | no | 'open'::text |  |
| 6 | `opened_reason` | text | no |  |  |
| 7 | `occurrences` | integer | no | 1 |  |
| 8 | `net_difference` | integer | no | 0 |  |
| 9 | `first_session_id` | uuid | yes |  |  |
| 10 | `last_session_id` | uuid | yes |  |  |
| 11 | `resolution` | text | yes |  |  |
| 12 | `resolution_note` | text | yes |  |  |
| 13 | `resolved_by` | uuid | yes |  |  |
| 14 | `resolved_by_partner` | uuid | yes |  |  |
| 15 | `resolved_at` | timestamp with time zone | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_count_events`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 7
- Primary key: `id` · Unique: (client_event_id)
- References: `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a), `session_id` → `public.partner_count_sessions` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a), `zone_id` → `public.partner_count_zones` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `session_id` | uuid | no |  |  |
| 3 | `client_event_id` | text | no |  |  |
| 4 | `client_seq` | integer | no | 0 |  |
| 5 | `kind` | text | no |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `code` | text | yes |  |  |
| 8 | `zone_id` | uuid | yes |  |  |
| 9 | `mode` | text | yes |  |  |
| 10 | `qty` | integer | yes |  |  |
| 11 | `carton_qty` | integer | yes |  |  |
| 12 | `voids_event` | text | yes |  |  |
| 13 | `video_ms` | integer | yes |  |  |
| 14 | `scanned_at` | timestamp with time zone | no |  |  |
| 15 | `received_at` | timestamp with time zone | no | now() |  |
| 16 | `partner_user_id` | uuid | yes |  |  |
| 17 | `token_id` | uuid | yes |  |  |

## `public.partner_count_exclusions`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `branch_id, count_type, product_id`
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `product_id` → `public.products` (on delete a), `session_id` → `public.partner_count_sessions` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `branch_id` | uuid | no |  |  |
| 2 | `count_type` | text | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `session_id` | uuid | yes |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_count_expected`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `session_id, product_id`
- References: `product_id` → `public.products` (on delete a), `resolved_by` → `public.partner_users` (on delete a), `session_id` → `public.partner_count_sessions` (on delete c)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `session_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `source` | text | no |  |  |
| 4 | `previous_qty` | integer | yes |  |  |
| 5 | `resolution` | text | yes |  |  |
| 6 | `resolution_note` | text | yes |  |  |
| 7 | `resolved_at` | timestamp with time zone | yes |  |  |
| 8 | `resolved_by` | uuid | yes |  |  |

## `public.partner_count_results`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `session_id, product_id`
- References: `case_id` → `public.partner_count_cases` (on delete a), `product_id` → `public.products` (on delete a), `session_id` → `public.partner_count_sessions` (on delete c)
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `session_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `counted` | integer | yes |  |  |
| 4 | `previous_qty` | integer | yes |  |  |
| 5 | `expected` | integer | yes |  |  |
| 6 | `movements` | jsonb | yes |  |  |
| 7 | `difference` | integer | yes |  |  |
| 8 | `status` | text | no |  |  |
| 9 | `explanation` | text | yes |  |  |
| 10 | `explanation_note` | text | yes |  |  |
| 11 | `explained_at` | timestamp with time zone | yes |  |  |
| 12 | `case_id` | uuid | yes |  |  |

## `public.partner_count_schedules`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 12
- Primary key: `id`
- References: `assignee_user_id` → `public.partner_users` (on delete a), `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a)
- Referenced by 1 tables: public.partner_count_sessions
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | no |  |  |
| 4 | `name` | text | no |  |  |
| 5 | `count_type` | text | no |  |  |
| 6 | `frequency` | text | no |  |  |
| 7 | `interval_days` | integer | yes |  |  |
| 8 | `weekdays` | _int2[] | yes |  |  |
| 9 | `day_of_month` | smallint | yes |  |  |
| 10 | `due_time` | time without time zone | no | '18:00:00'::time without time zone |  |
| 11 | `starts_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 12 | `brands` | _text[] | yes |  |  |
| 13 | `product_ids` | _uuid[] | yes |  |  |
| 14 | `assignee_user_id` | uuid | yes |  |  |
| 15 | `require_video` | boolean | no | false |  |
| 16 | `video_retention_days` | smallint | no | 7 |  |
| 17 | `nudge_after_min` | smallint | no | 15 |  |
| 18 | `overdue_after_min` | smallint | no | 60 |  |
| 19 | `escalate_after_min` | smallint | no | 120 |  |
| 20 | `reward_on_time` | integer | no | 0 |  |
| 21 | `reward_accurate` | integer | no | 0 |  |
| 22 | `active` | boolean | no | true |  |
| 23 | `created_by` | uuid | yes | auth.uid() |  |
| 24 | `created_at` | timestamp with time zone | no | now() |  |
| 25 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_count_sessions`

- Rows ≈ 0 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (client_start_id), (schedule_id, due_date)
- References: `approved_by_partner` → `public.partner_users` (on delete a), `approved_by_staff` → `public.salespeople` (on delete a), `assignee_user_id` → `public.partner_users` (on delete a), `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `schedule_id` → `public.partner_count_schedules` (on delete a), `started_by` → `public.partner_users` (on delete a), `started_token` → `public.partner_portal_tokens` (on delete a), `submitted_by` → `public.partner_users` (on delete a)
- Referenced by 7 tables: public.partner_count_cases, public.partner_count_events, public.partner_count_exclusions, public.partner_count_expected, public.partner_count_results, public.partner_count_videos
- Used by: 37 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | no |  |  |
| 4 | `schedule_id` | uuid | yes |  |  |
| 5 | `count_type` | text | no |  |  |
| 6 | `title` | text | no |  |  |
| 7 | `due_date` | date | yes |  |  |
| 8 | `due_at` | timestamp with time zone | yes |  |  |
| 9 | `assignee_user_id` | uuid | yes |  |  |
| 10 | `require_video` | boolean | no | false |  |
| 11 | `status` | text | no | 'scheduled'::text |  |
| 12 | `needs_review` | boolean | no | false |  |
| 13 | `review_reasons` | _text[] | no | '{}'::text[] |  |
| 14 | `client_start_id` | text | yes |  |  |
| 15 | `started_at` | timestamp with time zone | yes |  |  |
| 16 | `started_by` | uuid | yes |  |  |
| 17 | `started_token` | uuid | yes |  |  |
| 18 | `submitted_at` | timestamp with time zone | yes |  |  |
| 19 | `submitted_by` | uuid | yes |  |  |
| 20 | `approved_at` | timestamp with time zone | yes |  |  |
| 21 | `approved_by_staff` | uuid | yes |  |  |
| 22 | `approved_by_partner` | uuid | yes |  |  |
| 23 | `baseline` | boolean | no | false |  |
| 24 | `summary` | jsonb | yes |  |  |
| 25 | `stock_publish` | jsonb | yes |  |  |
| 26 | `reward` | jsonb | yes |  |  |
| 27 | `created_by` | uuid | yes | auth.uid() |  |
| 28 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_count_videos`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (storage_path)
- References: `consent_user_id` → `public.partner_users` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `human_by` → `public.salespeople` (on delete a), `human_by_partner` → `public.partner_users` (on delete a), `session_id` → `public.partner_count_sessions` (on delete a)
- Used by: 19 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `session_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `storage_path` | text | no |  |  |
| 5 | `frames_prefix` | text | no |  |  |
| 6 | `notice_text` | text | no |  |  |
| 7 | `consent_at` | timestamp with time zone | no |  |  |
| 8 | `consent_user_id` | uuid | yes |  |  |
| 9 | `status` | text | no | 'recording'::text |  |
| 10 | `duration_s` | integer | yes |  |  |
| 11 | `size_bytes` | bigint | yes |  |  |
| 12 | `frame_count` | integer | yes |  |  |
| 13 | `uploaded_at` | timestamp with time zone | yes |  |  |
| 14 | `retention_until` | timestamp with time zone | no |  |  |
| 15 | `deleted_at` | timestamp with time zone | yes |  |  |
| 16 | `ai_status` | text | no | 'pending'::text |  |
| 17 | `ai_summary` | text | yes |  |  |
| 18 | `ai_segments` | jsonb | yes |  |  |
| 19 | `ai_signals` | jsonb | yes |  |  |
| 20 | `ai_model` | text | yes |  |  |
| 21 | `ai_at` | timestamp with time zone | yes |  |  |
| 22 | `human_decision` | text | yes |  |  |
| 23 | `human_note` | text | yes |  |  |
| 24 | `human_by` | uuid | yes |  |  |
| 25 | `human_by_partner` | uuid | yes |  |  |
| 26 | `human_at` | timestamp with time zone | yes |  |  |
| 27 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_count_zones`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (branch_id, code)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a)
- Referenced by 1 tables: public.partner_count_events
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | no |  |  |
| 4 | `code` | text | no |  |  |
| 5 | `name` | text | no |  |  |
| 6 | `count_type` | text | no | 'branch'::text |  |
| 7 | `sort` | integer | no | 0 |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_customer_discounts`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 5
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `class` | text | no |  |  |
| 4 | `pct` | numeric | no |  |  |
| 5 | `starts_on` | date | no |  |  |
| 6 | `ends_on` | date | no |  |  |
| 7 | `reason` | text | no |  |  |
| 8 | `approver` | text | no |  |  |
| 9 | `over_ceiling_reason` | text | yes |  |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `revoked_at` | timestamp with time zone | yes |  |  |
| 13 | `revoked_by` | uuid | yes |  |  |

## `public.partner_display_awards`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (idempotency_key)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `task_id` → `public.partner_display_tasks` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | no |  |  |
| 5 | `task_id` | uuid | no |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `points` | integer | no |  |  |
| 8 | `reason` | text | no |  |  |
| 9 | `idempotency_key` | text | no |  |  |
| 10 | `status` | text | no | 'pending'::text |  |
| 11 | `ledger_ref` | uuid | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `posted_at` | timestamp with time zone | yes |  |  |

## `public.partner_display_expected`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a), `zone_id` → `public.partner_display_zones` (on delete c)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `zone_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `brand` | text | yes |  |  |
| 6 | `label` | text | no |  |  |
| 7 | `qty` | integer | no | 1 |  |
| 8 | `sort` | integer | no | 0 |  |
| 9 | `active` | boolean | no | true |  |

## `public.partner_display_missions`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 6
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `zone_id` → `public.partner_display_zones` (on delete a)
- Referenced by 1 tables: public.partner_display_tasks
- Used by: 12 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `zone_id` | uuid | yes |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `instructions` | text | yes |  |  |
| 6 | `points` | integer | no | 0 |  |
| 7 | `cadence` | text | no | 'weekly'::text |  |
| 8 | `weekday` | integer | yes |  |  |
| 9 | `due_time` | time without time zone | no | '18:00:00'::time without time zone |  |
| 10 | `starts_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 11 | `ends_on` | date | yes |  |  |
| 12 | `requires_qr` | boolean | no | true |  |
| 13 | `compare_previous` | boolean | no | true |  |
| 14 | `streak_length` | integer | yes |  |  |
| 15 | `streak_bonus` | integer | no | 0 |  |
| 16 | `campaign_id` | uuid | yes |  |  |
| 17 | `active` | boolean | no | true |  |
| 18 | `created_by` | uuid | yes | auth.uid() |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_display_photos`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (storage_path), (task_id, attempt)
- References: `compared_photo_id` → `public.partner_display_photos` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `task_id` → `public.partner_display_tasks` (on delete c), `uploaded_by` → `public.partner_users` (on delete a)
- Referenced by 2 tables: public.partner_display_photos, public.partner_display_tasks
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `attempt` | integer | no |  |  |
| 5 | `storage_path` | text | no |  |  |
| 6 | `sha256` | text | no |  |  |
| 7 | `bytes` | integer | yes |  |  |
| 8 | `uploaded_by` | uuid | yes |  |  |
| 9 | `helper_note` | text | yes |  |  |
| 10 | `ai_status` | text | no | 'pending'::text |  |
| 11 | `ai_model` | text | yes |  |  |
| 12 | `ai_raw` | jsonb | yes |  |  |
| 13 | `ai_at` | timestamp with time zone | yes |  |  |
| 14 | `result` | text | yes |  |  |
| 15 | `score` | integer | yes |  |  |
| 16 | `summary` | text | yes |  |  |
| 17 | `fixes` | jsonb | no | '[]'::jsonb |  |
| 18 | `checks` | jsonb | yes |  |  |
| 19 | `expected_check` | jsonb | yes |  |  |
| 20 | `compared_photo_id` | uuid | yes |  |  |
| 21 | `comparison` | jsonb | yes |  |  |
| 22 | `comparison_overall` | text | yes |  |  |
| 23 | `review_decision` | text | yes |  |  |
| 24 | `review_note` | text | yes |  |  |
| 25 | `reviewed_by` | uuid | yes |  |  |
| 26 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 27 | `is_test` | boolean | no | false |  |
| 28 | `created_at` | timestamp with time zone | no | now() |  |
| 29 | `voided` | boolean | no | false |  |

## `public.partner_display_tasks`

- Rows ≈ 0 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (mission_id, zone_id, period_key)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `mission_id` → `public.partner_display_missions` (on delete a), `passed_photo_id` → `public.partner_display_photos` (on delete a), `qr_verified_by` → `public.partner_users` (on delete a), `supervisor_id` → `public.partner_users` (on delete a), `zone_id` → `public.partner_display_zones` (on delete a)
- Referenced by 2 tables: public.partner_display_awards, public.partner_display_photos
- Used by: 22 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `mission_id` | uuid | no |  |  |
| 3 | `zone_id` | uuid | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `branch_id` | uuid | no |  |  |
| 6 | `period_key` | text | no |  |  |
| 7 | `opens_at` | timestamp with time zone | no |  |  |
| 8 | `due_at` | timestamp with time zone | no |  |  |
| 9 | `closes_at` | timestamp with time zone | no |  |  |
| 10 | `supervisor_id` | uuid | yes |  |  |
| 11 | `points` | integer | no | 0 |  |
| 12 | `status` | text | no | 'open'::text |  |
| 13 | `result` | text | yes |  |  |
| 14 | `qr_verified_at` | timestamp with time zone | yes |  |  |
| 15 | `qr_verified_by` | uuid | yes |  |  |
| 16 | `attempts` | integer | no | 0 |  |
| 17 | `passed_at` | timestamp with time zone | yes |  |  |
| 18 | `passed_photo_id` | uuid | yes |  |  |
| 19 | `passed_by` | text | yes |  |  |
| 20 | `is_test` | boolean | no | false |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |
| 22 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_display_zones`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 0
- Primary key: `id` · Unique: (qr_code)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `supervisor_id` → `public.partner_users` (on delete a)
- Referenced by 3 tables: public.partner_display_expected, public.partner_display_missions, public.partner_display_tasks
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | no |  |  |
| 4 | `name` | text | no |  |  |
| 5 | `notes` | text | yes |  |  |
| 6 | `supervisor_id` | uuid | yes |  |  |
| 7 | `qr_code` | text | no |  |  |
| 8 | `qr_rotated_at` | timestamp with time zone | yes |  |  |
| 9 | `active` | boolean | no | true |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_events`

- Rows ≈ 1691 · size 976 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 56 DB functions; edge fn: portal-media; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `order_id` | uuid | yes |  |  |
| 8 | `data` | jsonb | yes |  |  |
| 9 | `at` | timestamp with time zone | no | now() |  |
| 10 | `session_id` | uuid | yes |  | Portal tab session (random id from the browser tab; no device data). Sessions in analytics are also cut at 30 idle minut |
| 11 | `ms` | integer | yes |  | Active milliseconds: counted only while the page is visible, focused and the customer interacted in the last minute. |

## `public.partner_logins`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `partner_user_id`
- References: `partner_user_id` → `public.partner_users` (on delete c)
- Used by: 11 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `partner_user_id` | uuid | no |  |  |
| 2 | `email` | text | no |  |  |
| 3 | `password_hash` | text | yes |  |  |
| 4 | `password_set_at` | timestamp with time zone | yes |  |  |
| 5 | `failed_count` | integer | no | 0 |  |
| 6 | `locked_until` | timestamp with time zone | yes |  |  |
| 7 | `last_login_at` | timestamp with time zone | yes |  |  |
| 8 | `created_by` | uuid | yes | auth.uid() |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_logos`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 20 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Referenced by 2 tables: private.mwi_customers, public.mis_identities
- Used by: 13 DB functions; edge fn: portal-media
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `storage_path` | text | yes |  |  |
| 4 | `mime` | text | yes |  |  |
| 5 | `size_bytes` | integer | yes |  |  |
| 6 | `width` | integer | yes |  |  |
| 7 | `height` | integer | yes |  |  |
| 8 | `token_id` | uuid | yes |  |  |
| 9 | `partner_user_id` | uuid | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_notification_prefs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `audience, recipient_id`
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `audience` | text | no |  |  |
| 2 | `recipient_id` | uuid | no |  |  |
| 3 | `muted_categories` | _text[] | no | '{}'::text[] |  |
| 4 | `quiet_start` | time without time zone | yes |  |  |
| 5 | `quiet_end` | time without time zone | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_notifications`

- Rows ≈ 280 · size 272 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 4
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `audience` | text | no |  |  |
| 4 | `recipient_id` | uuid | yes |  |  |
| 5 | `channel` | text | no | 'in_app'::text |  |
| 6 | `category` | text | no |  |  |
| 7 | `priority` | text | no | 'info'::text |  |
| 8 | `title` | text | no |  |  |
| 9 | `body` | text | yes |  |  |
| 10 | `action_url` | text | yes |  |  |
| 11 | `entity_type` | text | yes |  |  |
| 12 | `entity_id` | uuid | yes |  |  |
| 13 | `dedupe_key` | text | yes |  |  |
| 14 | `status` | text | no | 'queued'::text |  |
| 15 | `suppressed_reason` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `sent_at` | timestamp with time zone | yes |  |  |
| 18 | `read_at` | timestamp with time zone | yes |  |  |

## `public.partner_offer_claims`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (client_request_id)
- References: `customer_id` → `public.partner_accounts` (on delete a), `offer_id` → `public.partner_offers` (on delete a), `order_id` → `public.orders` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `offer_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `lines` | jsonb | no |  |  |
| 5 | `units` | integer | no |  |  |
| 6 | `subtotal` | numeric | no |  |  |
| 7 | `fulfillment` | text | no |  |  |
| 8 | `status` | text | no | 'requested'::text |  |
| 9 | `points_expected` | integer | no | 0 |  |
| 10 | `order_id` | uuid | yes |  |  |
| 11 | `cash_received_at` | timestamp with time zone | yes |  |  |
| 12 | `cash_confirmed_by` | uuid | yes |  |  |
| 13 | `client_request_id` | text | no |  |  |
| 14 | `token_id` | uuid | yes |  |  |
| 15 | `decided_by` | uuid | yes |  |  |
| 16 | `decided_at` | timestamp with time zone | yes |  |  |
| 17 | `decision_note` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_offer_lines`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 2 · check constraints 2
- Primary key: `offer_id, product_id`
- References: `offer_id` → `public.partner_offers` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 21 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `offer_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `deal_price` | numeric | no |  |  |
| 4 | `qty_limit` | integer | yes |  |  |

## `public.partner_offer_targets`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 0
- Primary key: `offer_id, customer_id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `offer_id` → `public.partner_offers` (on delete c)
- Used by: 17 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `offer_id` | uuid | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `score` | numeric | yes |  |  |
| 4 | `reasons` | jsonb | yes |  |  |
| 5 | `notified_at` | timestamp with time zone | yes |  |  |
| 6 | `viewed_at` | timestamp with time zone | yes |  |  |
| 7 | `dismissed_at` | timestamp with time zone | yes |  |  |
| 8 | `added_by` | uuid | yes | auth.uid() |  |
| 9 | `added_at` | timestamp with time zone | no | now() |  |

## `public.partner_offers`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 2 · check constraints 9
- Primary key: `id` · Unique: (offer_no)
- References: `source_buyback_line_id` → `public.partner_buyback_lines` (on delete a)
- Referenced by 5 tables: private.cp_offer_customers, public.of_sheets, public.partner_offer_claims, public.partner_offer_lines, public.partner_offer_targets
- Used by: 38 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `offer_no` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `body` | text | yes |  |  |
| 6 | `status` | text | no | 'draft'::text |  |
| 7 | `audience` | text | no | 'targeted'::text |  |
| 8 | `starts_at` | timestamp with time zone | yes |  |  |
| 9 | `ends_at` | timestamp with time zone | yes |  |  |
| 10 | `payment` | text | no | 'any'::text |  |
| 11 | `min_qty` | integer | yes |  |  |
| 12 | `max_qty_per_customer` | integer | yes |  |  |
| 13 | `bonus_points_per_100` | numeric | yes |  |  |
| 14 | `source_buyback_line_id` | uuid | yes |  |  |
| 15 | `internal_note` | text | yes |  |  |
| 16 | `economics` | jsonb | yes |  |  |
| 17 | `below_margin` | boolean | yes |  |  |
| 18 | `below_margin_ack` | boolean | no | false |  |
| 19 | `created_by` | uuid | yes | auth.uid() |  |
| 20 | `created_at` | timestamp with time zone | no | now() |  |
| 21 | `approved_by` | uuid | yes |  |  |
| 22 | `approved_at` | timestamp with time zone | yes |  |  |
| 23 | `published_at` | timestamp with time zone | yes |  |  |
| 24 | `updated_at` | timestamp with time zone | no | now() |  |
| 25 | `price_mode` | text | no | 'price'::text |  |
| 26 | `eligible_channels` | _text[] | yes |  |  |

## `public.partner_orders`

- Rows ≈ 2 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 3 · check constraints 2
- Primary key: `order_id` · Unique: (client_request_id)
- References: `branch_id` → `public.partner_branches` (on delete a), `cart_id` → `public.partner_carts` (on delete a), `confirmed_by` → `public.salespeople` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `order_id` → `public.orders` (on delete c), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 23 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `order_id` | uuid | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `cart_id` | uuid | yes |  |  |
| 4 | `token_id` | uuid | yes |  |  |
| 5 | `branch_id` | uuid | yes |  |  |
| 6 | `fulfillment` | text | no |  |  |
| 7 | `source` | text | no | 'portal'::text |  |
| 8 | `client_request_id` | text | no |  |  |
| 9 | `customer_note` | text | yes |  |  |
| 10 | `submitted_at` | timestamp with time zone | no | now() |  |
| 11 | `confirmed_at` | timestamp with time zone | yes |  |  |
| 12 | `confirmed_by` | uuid | yes |  |  |
| 13 | `collected_at` | timestamp with time zone | yes |  |  |
| 14 | `is_test` | boolean | no | false |  |

## `public.partner_payment_claims`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 80 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (customer_id, client_request_id), (receipt_path)
- References: `customer_id` → `public.customers` (on delete a), `payment_id` → `public.payments` (on delete a)
- Used by: 13 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `client_request_id` | text | no |  |  |
| 6 | `receipt_path` | text | no |  |  |
| 7 | `status` | text | no | 'uploading'::text |  |
| 8 | `payment_id` | uuid | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `submitted_at` | timestamp with time zone | yes |  |  |
| 11 | `ai` | jsonb | yes |  |  |
| 12 | `ai_at` | timestamp with time zone | yes |  |  |

## `public.partner_perk_redemptions`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (client_request_id)
- References: `customer_id` → `public.partner_accounts` (on delete a), `ledger_id` → `public.partner_points_ledger` (on delete a), `perk_id` → `public.partner_perks` (on delete a), `reversal_id` → `public.partner_points_ledger` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `perk_id` | uuid | no |  |  |
| 4 | `points` | integer | no |  |  |
| 5 | `status` | text | no | 'requested'::text |  |
| 6 | `ledger_id` | uuid | yes |  |  |
| 7 | `reversal_id` | uuid | yes |  |  |
| 8 | `client_request_id` | text | no |  |  |
| 9 | `token_id` | uuid | yes |  |  |
| 10 | `decided_by` | uuid | yes |  |  |
| 11 | `decided_at` | timestamp with time zone | yes |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_perks`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 4
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `product_id` → `public.products` (on delete a)
- Referenced by 1 tables: public.partner_perk_redemptions
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `description` | text | yes |  |  |
| 6 | `points_cost` | integer | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `qty` | integer | yes |  |  |
| 9 | `techana_cost_sar` | numeric | yes |  |  |
| 10 | `active` | boolean | no | true |  |
| 11 | `created_by` | uuid | yes | auth.uid() |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `perceived_value_sar` | numeric | yes |  |  |
| 14 | `stock_qty` | integer | yes |  |  |
| 15 | `app_only` | boolean | no | false |  |
| 16 | `starts_on` | date | yes |  |  |
| 17 | `ends_on` | date | yes |  |  |
| 18 | `high_cost_ack` | text | yes |  |  |

## `public.partner_points_ledger`

- Rows ≈ 0 · size 88 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 2 · check constraints 1
- Primary key: `id` · Unique: (idempotency_key)
- References: `customer_id` → `public.partner_accounts` (on delete a), `order_id` → `public.orders` (on delete a), `reverses_id` → `public.partner_points_ledger` (on delete a)
- Referenced by 3 tables: public.partner_perk_redemptions, public.partner_points_ledger
- Used by: 19 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `points_delta` | integer | no |  |  |
| 4 | `reason` | text | no |  |  |
| 5 | `source_type` | text | no |  |  |
| 6 | `source_ref` | text | yes |  |  |
| 7 | `order_id` | uuid | yes |  |  |
| 8 | `invoice_ref` | text | yes |  |  |
| 9 | `campaign_id` | uuid | yes |  |  |
| 10 | `earned_at` | timestamp with time zone | no | now() |  |
| 11 | `expires_at` | timestamp with time zone | yes |  |  |
| 12 | `reverses_id` | uuid | yes |  |  |
| 13 | `idempotency_key` | text | no |  |  |
| 14 | `note` | text | yes |  |  |
| 15 | `created_by` | uuid | yes | auth.uid() |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `earning_type` | text | yes |  |  |
| 18 | `payment_ref` | text | yes |  |  |
| 19 | `product_id` | uuid | yes |  |  |
| 20 | `mission_ref` | text | yes |  |  |
| 21 | `redemption_id` | uuid | yes |  |  |
| 22 | `available_at` | timestamp with time zone | yes |  |  |
| 23 | `eligible_value_sar` | numeric | yes |  |  |
| 24 | `rate_pct` | numeric | yes |  |  |
| 25 | `approved_by` | text | yes |  |  |

## `public.partner_points_programs`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 10
- Primary key: `id` · Unique: (customer_id)
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `active` | boolean | no | false |  |
| 4 | `starts_on` | date | yes |  |  |
| 5 | `point_value_sar` | numeric | yes |  |  |
| 6 | `early_days` | integer | yes |  |  |
| 7 | `early_rate` | numeric | yes |  |  |
| 8 | `on_time_rate` | numeric | yes |  |  |
| 9 | `cash_rate` | numeric | yes |  |  |
| 10 | `min_invoice_sar` | numeric | no | 0 |  |
| 11 | `expiry_months` | integer | yes |  |  |
| 12 | `monthly_cap_points` | integer | yes |  |  |
| 13 | `consistent_months` | integer | yes |  |  |
| 14 | `consistent_points` | integer | yes |  |  |
| 15 | `stock_sync_points` | integer | yes |  |  |
| 16 | `note` | text | yes |  |  |
| 17 | `updated_by` | uuid | yes | auth.uid() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_portal_tokens`

- Rows ≈ 95 · size 136 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (token_hash)
- References: `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a)
- Referenced by 25 tables: private.px_conversations, private.px_escalations, public.mis_exports, public.mis_identities, public.pa_events, public.pa_questions, public.pa_reports, public.partner_buyback_requests, public.partner_count_events, public.partner_count_sessions, public.partner_events, public.partner_offer_claims, public.partner_orders, public.partner_perk_redemptions, public.partner_replenishment_runs, public.partner_return_requests, public.partner_reward_sales, public.partner_stock_imports, public.partner_stock_movements, public.partner_stock_requests, public.partner_stock_transfers, public.pe_submissions, publ
- Used by: 260 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `partner_user_id` | uuid | yes |  |  |
| 4 | `token_hash` | bytea | no |  |  |
| 5 | `token_hint` | text | no |  |  |
| 6 | `label` | text | yes |  |  |
| 7 | `scope` | text | no | 'buyer'::text |  |
| 8 | `expires_at` | timestamp with time zone | yes |  |  |
| 9 | `revoked_at` | timestamp with time zone | yes |  |  |
| 10 | `revoked_by` | uuid | yes |  |  |
| 11 | `revoke_reason` | text | yes |  |  |
| 12 | `last_used_at` | timestamp with time zone | yes |  |  |
| 13 | `use_count` | integer | no | 0 |  |
| 14 | `created_by` | uuid | yes | auth.uid() |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `is_preview` | boolean | no | false | Internal preview link: browse + cart only, never submits a real order. Works while the partner portal is not yet publish |

## `public.partner_prices`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'ALL': 2, 'SELECT': 1} · indexes 2 · triggers 2 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `unit_price` | numeric | no |  |  |
| 5 | `valid_from` | date | no | CURRENT_DATE |  |
| 6 | `valid_to` | date | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `approved_by` | uuid | yes | auth.uid() |  |
| 9 | `approved_at` | timestamp with time zone | no | now() |  |

## `public.partner_product_aliases`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `customer_id, code`
- References: `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `code` | text | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `source` | text | no | 'import'::text |  |
| 5 | `created_by` | uuid | yes | auth.uid() |  |
| 6 | `partner_user_id` | uuid | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_product_settings`

- Rows ≈ 13 · size 320 KB · RLS on · policies {'ALL': 2, 'SELECT': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 38 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `category_ar` | text | yes |  |  |
| 3 | `carton_qty` | integer | yes |  |  |
| 4 | `moq` | integer | yes |  |  |
| 5 | `portal_visible` | boolean | no | true |  |
| 6 | `sort` | integer | yes |  |  |
| 7 | `updated_by` | uuid | yes | auth.uid() |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |
| 9 | `carton_verified_at` | timestamp with time zone | yes |  |  |
| 10 | `carton_verified_by` | uuid | yes |  |  |
| 11 | `carton_source` | text | yes |  |  |
| 12 | `carton_barcode` | text | yes |  |  |

## `public.partner_replenishment_lines`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `run_id, product_id`
- References: `product_id` → `public.products` (on delete a), `run_id` → `public.partner_replenishment_runs` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `run_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `on_hand` | integer | no |  |  |
| 4 | `incoming` | integer | no |  |  |
| 5 | `daily_rate` | numeric | no |  |  |
| 6 | `basis` | text | no |  |  |
| 7 | `cover_days` | numeric | yes |  |  |
| 8 | `target_qty` | integer | no |  |  |
| 9 | `transfer_qty` | integer | no | 0 |  |
| 10 | `need_qty` | integer | no |  |  |
| 11 | `buy_qty` | integer | no |  |  |
| 12 | `carton_qty` | integer | yes |  |  |
| 13 | `outcome` | text | no |  |  |

## `public.partner_replenishment_runs`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `cart_id` → `public.partner_carts` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 1 tables: public.partner_replenishment_lines
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `trigger` | text | no |  |  |
| 4 | `cart_id` | uuid | yes |  |  |
| 5 | `summary` | jsonb | yes |  |  |
| 6 | `created_by` | uuid | yes | auth.uid() |  |
| 7 | `token_id` | uuid | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_replenishment_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 7
- Primary key: `customer_id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `updated_partner_user` → `public.partner_users` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `frequency` | text | no | 'manual'::text |  |
| 3 | `very_low_days` | integer | no | 7 |  |
| 4 | `low_days` | integer | no | 14 |  |
| 5 | `high_days` | integer | no | 45 |  |
| 6 | `lead_days` | integer | no | 2 |  |
| 7 | `safety_days` | integer | no | 7 |  |
| 8 | `last_run_at` | timestamp with time zone | yes |  |  |
| 9 | `next_run_at` | timestamp with time zone | yes |  |  |
| 10 | `updated_by` | uuid | yes | auth.uid() |  |
| 11 | `updated_partner_user` | uuid | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_return_lines`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (request_id, product_id)
- References: `product_id` → `public.products` (on delete a), `request_id` → `public.partner_return_requests` (on delete c)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `qty` | integer | no |  |  |
| 5 | `approved_qty` | integer | yes |  |  |
| 6 | `bought_qty` | numeric | no |  |  |
| 7 | `returned_qty` | numeric | no |  |  |
| 8 | `pending_qty` | numeric | no |  |  |
| 9 | `eligible_qty` | numeric | no |  |  |
| 10 | `last_invoice` | text | yes |  |  |
| 11 | `last_invoice_date` | date | yes |  |  |
| 12 | `last_unit_price` | numeric | yes |  |  |

## `public.partner_return_requests`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (client_request_id), (request_no)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a), `wh_return_id` → `public.wh_returns` (on delete a)
- Referenced by 1 tables: public.partner_return_lines
- Used by: 14 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_no` | text | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `branch_id` | uuid | yes |  |  |
| 5 | `status` | text | no | 'submitted'::text |  |
| 6 | `reason` | text | no |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `photo_paths` | _text[] | no | '{}'::text[] |  |
| 9 | `client_request_id` | text | no |  |  |
| 10 | `token_id` | uuid | yes |  |  |
| 11 | `pickup` | text | yes |  |  |
| 12 | `wh_return_id` | uuid | yes |  |  |
| 13 | `decided_by` | uuid | yes |  |  |
| 14 | `decided_at` | timestamp with time zone | yes |  |  |
| 15 | `decision_note` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_campaigns`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 8
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Referenced by 2 tables: public.partner_reward_targets, public.partner_staff_wallet_ledger
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | yes |  |  |
| 3 | `title_ar` | text | no |  |  |
| 4 | `description_ar` | text | yes |  |  |
| 5 | `brand` | text | yes |  |  |
| 6 | `product_ids` | _uuid[] | yes |  |  |
| 7 | `category_ar` | text | yes |  |  |
| 8 | `points_per_unit` | integer | no | 0 |  |
| 9 | `multiplier` | numeric | no | 1 |  |
| 10 | `starts_at` | timestamp with time zone | no |  |  |
| 11 | `ends_at` | timestamp with time zone | yes |  |  |
| 12 | `status` | text | no | 'draft'::text |  |
| 13 | `budget_points` | integer | yes |  |  |
| 14 | `sponsor_brand` | text | yes |  |  |
| 15 | `sponsor_share_pct` | numeric | no | 0 |  |
| 16 | `sponsor_note` | text | yes |  |  |
| 17 | `reversal_rule` | text | no | 'reverse'::text |  |
| 18 | `pitch_ar` | text | yes |  |  |
| 19 | `bundle_product_ids` | _uuid[] | yes |  |  |
| 20 | `bundle_multiplier` | numeric | no | 1 |  |
| 21 | `created_by` | uuid | yes | auth.uid() |  |
| 22 | `created_at` | timestamp with time zone | no | now() |  |
| 23 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_catalog`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 4
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `retail_value_sar` | numeric | no |  |  |
| 3 | `retail_value_source` | text | no |  |  |
| 4 | `boost_pct` | numeric | no | 0 |  |
| 5 | `reward_price_sar` | numeric | no |  |  |
| 6 | `active` | boolean | no | true |  |
| 7 | `featured` | boolean | no | false |  |
| 8 | `sort` | integer | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `approved_by` | uuid | yes | auth.uid() |  |
| 11 | `approved_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_exceptions`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 10
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `scope_kind` | text | no | 'all'::text |  |
| 4 | `scope_value` | text | yes |  |  |
| 5 | `earning_type` | text | no |  |  |
| 6 | `action` | text | no |  |  |
| 7 | `value` | numeric | yes |  |  |
| 8 | `starts_on` | date | no |  |  |
| 9 | `ends_on` | date | no |  |  |
| 10 | `reason` | text | no |  |  |
| 11 | `approver` | text | no |  |  |
| 12 | `created_by` | uuid | yes | auth.uid() |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `revoked_at` | timestamp with time zone | yes |  |  |
| 15 | `revoked_by` | uuid | yes |  |  |
| 16 | `revoke_reason` | text | yes |  |  |
| 17 | `expiry_alerted_at` | timestamp with time zone | yes |  |  |

## `public.partner_reward_goals`

- Rows ≈ 0 · size 8 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `partner_user_id`
- References: `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `partner_user_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `set_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_lost_sales`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (client_request_id)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `product_id` | uuid | yes |  |  |
| 6 | `query_text` | text | yes |  |  |
| 7 | `reason` | text | no |  |  |
| 8 | `qty` | integer | no | 1 |  |
| 9 | `note` | text | yes |  |  |
| 10 | `client_request_id` | text | no |  |  |
| 11 | `at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_program`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `max_cost_ratio` | numeric | yes |  |  |
| 3 | `max_boost_pct` | numeric | no | 0 |  |
| 4 | `updated_by` | uuid | yes | auth.uid() |  |
| 5 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_redemptions`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (client_request_id)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `order_id` → `public.orders` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a), `store_paid_by` → `public.partner_users` (on delete a)
- Referenced by 1 tables: public.partner_staff_wallet_ledger
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | no |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `points` | integer | no |  |  |
| 8 | `cash_sar` | numeric | yes |  |  |
| 9 | `retail_value_sar` | numeric | yes |  |  |
| 10 | `reward_price_sar` | numeric | yes |  |  |
| 11 | `boost_pct` | numeric | yes |  |  |
| 12 | `techana_cost_sar` | numeric | yes |  |  |
| 13 | `status` | text | no | 'requested'::text |  |
| 14 | `client_request_id` | text | no |  |  |
| 15 | `order_id` | uuid | yes |  |  |
| 16 | `decided_by` | uuid | yes |  |  |
| 17 | `decided_at` | timestamp with time zone | yes |  |  |
| 18 | `decision_note` | text | yes |  |  |
| 19 | `store_paid_at` | timestamp with time zone | yes |  |  |
| 20 | `store_paid_by` | uuid | yes |  |  |
| 21 | `store_paid_note` | text | yes |  |  |
| 22 | `acc_treatment` | text | yes |  |  |
| 23 | `acc_reference` | text | yes |  |  |
| 24 | `acc_note` | text | yes |  |  |
| 25 | `acc_posted_by` | uuid | yes |  |  |
| 26 | `acc_posted_at` | timestamp with time zone | yes |  |  |
| 27 | `created_at` | timestamp with time zone | no | now() |  |
| 28 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_sales`

- Rows ≈ 0 · size 56 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 6 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (client_request_id)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 1 tables: public.partner_staff_wallet_ledger
- Used by: 23 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | no |  |  |
| 5 | `token_id` | uuid | yes |  |  |
| 6 | `product_id` | uuid | no |  |  |
| 7 | `serial` | text | no |  |  |
| 8 | `serial_check` | text | no |  |  |
| 9 | `status` | text | no | 'awaiting_invoice'::text |  |
| 10 | `verification_level` | text | yes |  |  |
| 11 | `consent_at` | timestamp with time zone | yes |  |  |
| 12 | `invoice_path` | text | yes |  |  |
| 13 | `invoice_redacted_path` | text | yes |  |  |
| 14 | `invoice_sha256` | text | yes |  |  |
| 15 | `ocr_status` | text | no | 'none'::text |  |
| 16 | `ocr` | jsonb | yes |  |  |
| 17 | `ocr_flags` | _text[] | no | '{}'::text[] |  |
| 18 | `invoice_no` | text | yes |  |  |
| 19 | `invoice_date` | date | yes |  |  |
| 20 | `client_request_id` | text | no |  |  |
| 21 | `sold_at` | timestamp with time zone | no | now() |  |
| 22 | `reviewed_by` | uuid | yes |  |  |
| 23 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 24 | `review_note` | text | yes |  |  |
| 25 | `returned_at` | timestamp with time zone | yes |  |  |
| 26 | `return_reason` | text | yes |  |  |
| 27 | `created_at` | timestamp with time zone | no | now() |  |
| 28 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_serials`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `serial`
- References: `product_id` → `public.products` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `serial` | text | no |  |  |
| 2 | `product_id` | uuid | yes |  |  |
| 3 | `model_label` | text | yes |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `source` | text | no |  |  |
| 6 | `supplier_ref` | text | yes |  |  |
| 7 | `supplier_date` | text | yes |  |  |
| 8 | `imported_by` | uuid | yes | auth.uid() |  |
| 9 | `imported_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_settings`

- Rows ≈ 0 · size 8 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 5
- Primary key: `customer_id`
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `active` | boolean | no | false |  |
| 3 | `point_value_sar` | numeric | no | 1 |  |
| 4 | `monthly_budget_points` | integer | yes |  |  |
| 5 | `cash_enabled` | boolean | no | false |  |
| 6 | `cash_min_points` | integer | no | 0 |  |
| 7 | `invoice_required` | boolean | no | true |  |
| 8 | `invoice_max_age_days` | integer | no | 7 |  |
| 9 | `auto_verify` | boolean | no | true |  |
| 10 | `points_expire_days` | integer | yes |  |  |
| 11 | `updated_by` | uuid | yes | auth.uid() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_reward_targets`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 5
- Primary key: `id`
- References: `branch_id` → `public.partner_branches` (on delete a), `campaign_id` → `public.partner_reward_campaigns` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a)
- Referenced by 1 tables: public.partner_staff_wallet_ledger
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `title_ar` | text | no |  |  |
| 6 | `period` | text | no |  |  |
| 7 | `starts_on` | date | no |  |  |
| 8 | `ends_on` | date | yes |  |  |
| 9 | `brand` | text | yes |  |  |
| 10 | `product_ids` | _uuid[] | yes |  |  |
| 11 | `category_ar` | text | yes |  |  |
| 12 | `unit_label_ar` | text | no | 'قطعة'::text |  |
| 13 | `target_units` | integer | no |  |  |
| 14 | `bonus_points` | integer | no | 0 |  |
| 15 | `campaign_id` | uuid | yes |  |  |
| 16 | `active` | boolean | no | true |  |
| 17 | `created_by` | uuid | yes | auth.uid() |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_rewards_log`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `by_user` | uuid | yes | auth.uid() |  |
| 4 | `area` | text | no |  |  |
| 5 | `ref` | text | yes |  |  |
| 6 | `before` | jsonb | yes |  |  |
| 7 | `after` | jsonb | yes |  |  |
| 8 | `note` | text | yes |  |  |

## `public.partner_rewards_policy`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 15
- Primary key: `id`
- Used by: 17 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `mode` | text | no | 'off'::text |  |
| 3 | `pilot_customers` | _uuid[] | no | '{}'::uuid[] |  |
| 4 | `starts_on` | date | yes |  |  |
| 5 | `point_value_sar` | numeric | no | 0.10 |  |
| 6 | `base_rate_dashcam` | numeric | no | 1.00 |  |
| 7 | `base_rate_accessory` | numeric | no | 2.00 |  |
| 8 | `dashcam_categories` | _text[] | no | ARRAY['كاميرات السيارة'::text, 'CarPlay / شاشات السيارة'::te |  |
| 9 | `excluded_categories` | _text[] | no | '{}'::text[] |  |
| 10 | `exclude_uncategorized` | boolean | no | true |  |
| 11 | `fastpay_basis` | text | no | 'invoice_days'::text |  |
| 12 | `fastpay_tiers` | jsonb | no | '[{"pct": 2.0, "max_days": 0}, {"pct": 1.5, "max_days": 7},  |  |
| 13 | `carton_bonus_pct` | numeric | no | 1.00 |  |
| 14 | `carton_status` | text | no | 'waiting_for_pack_data'::text |  |
| 15 | `hold_days` | integer | no | 0 |  |
| 16 | `expiry_months` | integer | no | 12 |  |
| 17 | `expiry_warn_days` | _int4[] | no | ARRAY[60, 30, 7] |  |
| 18 | `ceiling_dashcam_pct` | numeric | no | 5.00 |  |
| 19 | `ceiling_accessory_pct` | numeric | no | 10.00 |  |
| 20 | `max_reward_cost_ratio` | numeric | no | 0.600 |  |
| 21 | `planning_redemption_rate` | numeric | no | 0.700 |  |
| 22 | `planning_cost_ratio` | numeric | no | 0.500 |  |
| 23 | `monthly_budget_sar` | numeric | yes |  |  |
| 24 | `customer_month_cap_points` | integer | yes |  |  |
| 25 | `staff_bonus_min_sar` | numeric | no | 300 |  |
| 26 | `staff_bonus_max_sar` | numeric | no | 900 |  |
| 27 | `approved_note` | text | yes |  |  |
| 28 | `approved_by` | uuid | yes |  |  |
| 29 | `approved_at` | timestamp with time zone | yes |  |  |
| 30 | `updated_by` | uuid | yes | auth.uid() |  |
| 31 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_staff_wallet_ledger`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 2 · check constraints 2
- Primary key: `id` · Unique: (idempotency_key)
- References: `branch_id` → `public.partner_branches` (on delete a), `campaign_id` → `public.partner_reward_campaigns` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `redemption_id` → `public.partner_reward_redemptions` (on delete a), `reverses_id` → `public.partner_staff_wallet_ledger` (on delete a), `sale_id` → `public.partner_reward_sales` (on delete a), `target_id` → `public.partner_reward_targets` (on delete a)
- Referenced by 1 tables: public.partner_staff_wallet_ledger
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `partner_user_id` | uuid | no |  |  |
| 4 | `branch_id` | uuid | yes |  |  |
| 5 | `points_delta` | integer | no |  |  |
| 6 | `reason` | text | no |  |  |
| 7 | `source_type` | text | no |  |  |
| 8 | `source_ref` | text | yes |  |  |
| 9 | `sale_id` | uuid | yes |  |  |
| 10 | `campaign_id` | uuid | yes |  |  |
| 11 | `target_id` | uuid | yes |  |  |
| 12 | `redemption_id` | uuid | yes |  |  |
| 13 | `count_ref` | uuid | yes |  |  |
| 14 | `display_ref` | uuid | yes |  |  |
| 15 | `bundle_sale_ids` | _uuid[] | yes |  |  |
| 16 | `sponsor_brand` | text | yes |  |  |
| 17 | `sponsor_points` | numeric | no | 0 |  |
| 18 | `earned_at` | timestamp with time zone | no | now() |  |
| 19 | `expires_at` | timestamp with time zone | yes |  |  |
| 20 | `reverses_id` | uuid | yes |  |  |
| 21 | `idempotency_key` | text | no |  |  |
| 22 | `approved_by` | uuid | yes |  |  |
| 23 | `note` | text | yes |  |  |
| 24 | `created_by` | uuid | yes | auth.uid() |  |
| 25 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_stock_import_rows`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 4
- Primary key: `import_id, row_no, stock_type`
- References: `branch_id` → `public.partner_branches` (on delete a), `import_id` → `public.partner_stock_imports` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `import_id` | uuid | no |  |  |
| 2 | `row_no` | integer | no |  |  |
| 3 | `stock_type` | text | no |  |  |
| 4 | `code` | text | yes |  |  |
| 5 | `name` | text | yes |  |  |
| 6 | `branch_text` | text | yes |  |  |
| 7 | `qty_text` | text | yes |  |  |
| 8 | `qty` | integer | yes |  |  |
| 9 | `branch_id` | uuid | yes |  |  |
| 10 | `product_id` | uuid | yes |  |  |
| 11 | `status` | text | no |  |  |
| 12 | `message` | text | yes |  |  |
| 13 | `resolution` | text | yes |  |  |
| 14 | `resolved_qty` | integer | yes |  |  |

## `public.partner_stock_imports`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `default_branch_id` → `public.partner_branches` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 1 tables: public.partner_stock_import_rows
- Used by: 14 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `default_branch_id` | uuid | yes |  |  |
| 4 | `default_stock_type` | text | no | 'branch'::text |  |
| 5 | `file_name` | text | yes |  |  |
| 6 | `as_of` | timestamp with time zone | no | now() |  |
| 7 | `status` | text | no | 'preview'::text |  |
| 8 | `summary` | jsonb | yes |  |  |
| 9 | `token_id` | uuid | yes |  |  |
| 10 | `partner_user_id` | uuid | yes |  |  |
| 11 | `created_by` | uuid | yes | auth.uid() |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `applied_at` | timestamp with time zone | yes |  |  |
| 14 | `applied_movements` | integer | yes |  |  |

## `public.partner_stock_levels`

> Partner stock: current quantity per branch × product × stock type. Cache maintained by private.partner_stock_post only.

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 2
- Primary key: `branch_id, product_id, stock_type`
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 12 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `branch_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `stock_type` | text | no |  |  |
| 5 | `qty` | integer | no | 0 |  |
| 6 | `as_of` | timestamp with time zone | yes |  |  |
| 7 | `last_set_at` | timestamp with time zone | yes |  |  |
| 8 | `last_set_source` | text | yes |  |  |
| 9 | `last_movement_id` | uuid | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_stock_movements`

> Partner stock: append-only movements (counts, imports, API syncs, transfers, sales, returns). Write only via private.partner_stock_post.

- Rows ≈ 0 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 2 · check constraints 6
- Primary key: `id` · Unique: (idempotency_key)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | no |  |  |
| 4 | `product_id` | uuid | no |  |  |
| 5 | `stock_type` | text | no |  |  |
| 6 | `mode` | text | no |  |  |
| 7 | `kind` | text | no |  |  |
| 8 | `qty_set` | integer | yes |  |  |
| 9 | `qty_delta` | integer | yes |  |  |
| 10 | `qty_before` | integer | yes |  |  |
| 11 | `qty_after` | integer | no |  |  |
| 12 | `applied` | boolean | no | true |  |
| 13 | `source_type` | text | no |  |  |
| 14 | `source_id` | uuid | yes |  |  |
| 15 | `source_ref` | text | yes |  |  |
| 16 | `occurred_at` | timestamp with time zone | no | now() |  |
| 17 | `idempotency_key` | text | no |  |  |
| 18 | `partner_user_id` | uuid | yes |  |  |
| 19 | `token_id` | uuid | yes |  |  |
| 20 | `created_by` | uuid | yes | auth.uid() |  |
| 21 | `note` | text | yes |  |  |
| 22 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_stock_request_files`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `request_id`
- References: `request_id` → `public.partner_stock_requests` (on delete c)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `request_id` | uuid | no |  |  |
| 2 | `mime` | text | no |  |  |
| 3 | `data` | bytea | no |  |  |
| 4 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_stock_requests`

> Partner stock: help and integration requests from the customer portal (inventory connection). Write only via portal_stock_request / partner_stock_request_set.

- Rows ≈ 0 · size 40 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (request_no)
- References: `branch_id` → `public.partner_branches` (on delete a), `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 1 tables: public.partner_stock_request_files
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `request_no` | text | no | ('INV-'::text // upper(substr(replace((gen_random_uuid())::t |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `platform` | text | yes |  |  |
| 6 | `system_name` | text | yes |  |  |
| 7 | `website` | text | yes |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `barcode` | text | yes |  |  |
| 10 | `model_text` | text | yes |  |  |
| 11 | `qty` | integer | yes |  |  |
| 12 | `branch_id` | uuid | yes |  |  |
| 13 | `has_file` | boolean | no | false |  |
| 14 | `status` | text | no | 'open'::text |  |
| 15 | `staff_note` | text | yes |  |  |
| 16 | `token_id` | uuid | yes |  |  |
| 17 | `partner_user_id` | uuid | yes |  |  |
| 18 | `handled_by` | uuid | yes |  |  |
| 19 | `created_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_stock_sources`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 2 · check constraints 2
- Primary key: `customer_id, method`
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `method` | text | no |  |  |
| 3 | `status` | text | no | 'pending'::text |  |
| 4 | `settings` | jsonb | no | '{}'::jsonb |  |
| 5 | `note` | text | yes |  |  |
| 6 | `last_sync_at` | timestamp with time zone | yes |  |  |
| 7 | `last_error` | text | yes |  |  |
| 8 | `updated_by` | uuid | yes | auth.uid() |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.partner_stock_transfers`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 4
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `from_branch_id` → `public.partner_branches` (on delete a), `product_id` → `public.products` (on delete a), `to_branch_id` → `public.partner_branches` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `from_branch_id` | uuid | no |  |  |
| 5 | `to_branch_id` | uuid | no |  |  |
| 6 | `qty` | integer | no |  |  |
| 7 | `status` | text | no | 'suggested'::text |  |
| 8 | `reason` | jsonb | yes |  |  |
| 9 | `run_id` | uuid | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `decided_at` | timestamp with time zone | yes |  |  |
| 12 | `done_at` | timestamp with time zone | yes |  |  |
| 13 | `done_qty` | integer | yes |  |  |
| 14 | `token_id` | uuid | yes |  |  |
| 15 | `created_by` | uuid | yes | auth.uid() |  |

## `public.partner_tier_prices`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 2, 'SELECT': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `tier, product_id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `tier` | text | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `unit_price` | numeric | no |  |  |
| 4 | `approved_by` | uuid | yes | auth.uid() |  |
| 5 | `approved_at` | timestamp with time zone | no | now() |  |

## `public.partner_user_roles`

- Rows ≈ 64 · size 88 KB · RLS on · policies {'SELECT': 1, 'ALL': 2} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (partner_user_id, role, branch_id)
- References: `branch_id` → `public.partner_branches` (on delete a), `partner_user_id` → `public.partner_users` (on delete c)
- Used by: 34 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `partner_user_id` | uuid | no |  |  |
| 3 | `role` | text | no |  |  |
| 4 | `branch_id` | uuid | yes |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `public.partner_users`

- Rows ≈ 11 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 2} · indexes 3 · triggers 3 · check constraints 0
- Primary key: `id` · Unique: (auth_user_id)
- References: `customer_id` → `public.partner_accounts` (on delete a)
- Referenced by 37 tables: private.ca_acceptances, private.ca_users, public.partner_count_cases, public.partner_count_events, public.partner_count_expected, public.partner_count_schedules, public.partner_count_sessions, public.partner_count_videos, public.partner_display_awards, public.partner_display_photos, public.partner_display_tasks, public.partner_display_zones, public.partner_events, public.partner_logins, public.partner_portal_tokens, public.partner_product_aliases, public.partner_replenishment_settings, public.partner_reward_goals, public.partner_reward_lost_sales, public.partner_reward_redemptions, public.part
- Used by: 82 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `phone` | text | yes |  |  |
| 5 | `auth_user_id` | uuid | yes |  |  |
| 6 | `active` | boolean | no | true |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.payment_behavior_alerts`

- Rows ≈ 24 · size 136 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete c), `salesperson_id` → `public.salespeople` (on delete n)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `direction` | text | no |  |  |
| 5 | `baseline_days` | numeric | no |  |  |
| 6 | `recent_days` | numeric | no |  |  |
| 7 | `change_days` | numeric | no |  |  |
| 8 | `recent_invoices` | integer | no |  |  |
| 9 | `baseline_invoices` | integer | no |  |  |
| 10 | `message` | text | no |  |  |
| 11 | `evidence` | jsonb | no | '{}'::jsonb |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `pushed_at` | timestamp with time zone | yes |  |  |

## `public.payment_events`

- Rows ≈ 18 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `actor_id` → `public.salespeople` (on delete a), `payment_id` → `public.payments` (on delete c)
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('payment_events_id_seq'::regclass) |  |
| 2 | `payment_id` | uuid | no |  |  |
| 3 | `at` | timestamp with time zone | no | now() |  |
| 4 | `actor_id` | uuid | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `note` | text | yes |  |  |

## `public.payment_promises`

- Rows ≈ 34 · size 120 KB · RLS on · policies {'SELECT': 2, 'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `receivable_id` → `public.receivables` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.collection_reminders
- Used by: 19 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `receivable_id` | uuid | yes |  |  |
| 5 | `promised_date` | date | no |  |  |
| 6 | `amount` | numeric | yes |  |  |
| 7 | `status` | text | yes | 'pending'::text |  |
| 8 | `note` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | yes | now() |  |
| 10 | `completed_at` | timestamp with time zone | yes |  |  |
| 11 | `history` | jsonb | no | '[]'::jsonb |  |
| 12 | `contacted_at` | timestamp with time zone | yes |  |  |

## `public.payments`

- Rows ≈ 9 · size 96 KB · RLS on · policies {'INSERT': 2, 'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 6 · check constraints 4
- Primary key: `id`
- References: `confirmed_by` → `public.salespeople` (on delete a), `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 3 tables: private.rcpt_reads, public.partner_payment_claims, public.payment_events
- Used by: 28 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | no |  |  |
| 4 | `amount` | numeric | no |  |  |
| 5 | `method` | text | no |  |  |
| 6 | `paid_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 7 | `reference` | text | yes |  |  |
| 8 | `invoice_refs` | _text[] | yes |  |  |
| 9 | `receipt_path` | text | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `status` | text | no |  |  |
| 12 | `confirmed_by` | uuid | yes |  |  |
| 13 | `confirmed_at` | timestamp with time zone | yes |  |  |
| 14 | `created_at` | timestamp with time zone | no | now() |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |
| 16 | `display_invoice_refs` | _text[] | yes |  |  |

## `public.pe_campaigns`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 12
- Primary key: `id`
- Referenced by 1 tables: public.pe_submissions
- Used by: 17 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no | 'campaign'::text |  |
| 3 | `title_ar` | text | no |  |  |
| 4 | `brief_ar` | text | yes |  |  |
| 5 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 6 | `brand` | text | yes |  |  |
| 7 | `platforms` | _text[] | yes |  |  |
| 8 | `post_types` | _text[] | yes |  |  |
| 9 | `content_kinds` | _text[] | yes |  |  |
| 10 | `starts_at` | timestamp with time zone | no |  |  |
| 11 | `ends_at` | timestamp with time zone | yes |  |  |
| 12 | `status` | text | no | 'draft'::text |  |
| 13 | `bonus_points` | integer | yes |  |  |
| 14 | `budget_points` | integer | yes |  |  |
| 15 | `user_max` | integer | yes |  |  |
| 16 | `customer_max` | integer | yes |  |  |
| 17 | `audience` | text | no | 'all'::text |  |
| 18 | `customer_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 19 | `min_live_hours` | integer | yes |  |  |
| 20 | `consent_required` | boolean | no | false |  |
| 21 | `manual_review` | boolean | no | false |  |
| 22 | `budget_alerted_at` | timestamp with time zone | yes |  |  |
| 23 | `created_by` | uuid | yes | auth.uid() |  |
| 24 | `created_at` | timestamp with time zone | no | now() |  |
| 25 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pe_config_log`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `id`
- Used by: 7 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `by_user` | uuid | yes | auth.uid() |  |
| 4 | `what` | text | no |  |  |
| 5 | `data` | jsonb | no | '{}'::jsonb |  |

## `public.pe_content_kinds`

- Rows ≈ 3 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `code`
- Referenced by 1 tables: public.pe_submissions
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `hint_ar` | text | yes |  |  |
| 5 | `active` | boolean | no | true |  |
| 6 | `bonus` | integer | yes |  |  |
| 7 | `sort` | integer | no | 100 |  |

## `public.pe_customer_prefs`

- Rows ≈ 0 · size 8 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `staff_enabled` | boolean | no | true |  |
| 3 | `updated_by_partner_user` | uuid | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pe_events`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `submission_id` → `public.pe_submissions` (on delete a)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `submission_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `at` | timestamp with time zone | no | now() |  |
| 5 | `actor` | text | no |  |  |
| 6 | `staff_user` | uuid | yes |  |  |
| 7 | `action` | text | no |  |  |
| 8 | `from_status` | text | yes |  |  |
| 9 | `to_status` | text | yes |  |  |
| 10 | `note` | text | yes |  |  |

## `public.pe_media`

- Rows ≈ 0 · size 56 KB · RLS on · policies {'ALL': 1} · indexes 6 · triggers 1 · check constraints 5
- Primary key: `id` · Unique: (path)
- References: `customer_id` → `public.customers` (on delete a), `submission_id` → `public.pe_submissions` (on delete a)
- Used by: 10 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `submission_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `round` | integer | no | 1 |  |
| 5 | `kind` | text | no |  |  |
| 6 | `path` | text | no |  |  |
| 7 | `mime` | text | no |  |  |
| 8 | `bytes` | bigint | no |  |  |
| 9 | `sha256` | text | yes |  |  |
| 10 | `client_sha256` | text | yes |  |  |
| 11 | `dhash` | text | yes |  |  |
| 12 | `width` | integer | yes |  |  |
| 13 | `height` | integer | yes |  |  |
| 14 | `created_at` | timestamp with time zone | no | now() |  |
| 15 | `purged_at` | timestamp with time zone | yes |  |  |

## `public.pe_platforms`

- Rows ≈ 3 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `code`
- Referenced by 2 tables: public.pe_post_types, public.pe_submissions
- Used by: 9 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_ar` | text | no |  |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `active` | boolean | no | true |  |
| 5 | `sort` | integer | no | 100 |  |

## `public.pe_post_types`

- Rows ≈ 6 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 5
- Primary key: `code`
- References: `platform` → `public.pe_platforms` (on delete a)
- Referenced by 1 tables: public.pe_submissions
- Used by: 11 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `platform` | text | no |  |  |
| 3 | `name_ar` | text | no |  |  |
| 4 | `name_en` | text | no |  |  |
| 5 | `proofs` | _text[] | no |  |  |
| 6 | `preferred` | text | no |  |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `points` | integer | yes |  |  |
| 9 | `sort` | integer | no | 100 |  |

## `public.pe_settings`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 26
- Primary key: `id`
- Used by: 17 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | boolean | no | true |  |
| 2 | `rollout` | text | no | 'pilot'::text |  |
| 3 | `pilot` | _uuid[] | no | '{}'::uuid[] |  |
| 4 | `eligible_roles` | _text[] | no | ARRAY['company'::text, 'owner_manager'::text, 'store_manager |  |
| 5 | `account_policy` | text | no | 'both'::text |  |
| 6 | `cross_platform` | text | no | 'each'::text |  |
| 7 | `user_day` | integer | yes |  |  |
| 8 | `user_week` | integer | yes |  |  |
| 9 | `user_product_day` | integer | yes |  |  |
| 10 | `user_product_week` | integer | yes |  |  |
| 11 | `user_platform_day` | integer | yes |  |  |
| 12 | `branch_day` | integer | yes |  |  |
| 13 | `customer_day` | integer | yes |  |  |
| 14 | `customer_week` | integer | yes |  |  |
| 15 | `repeat_media_max` | integer | yes |  |  |
| 16 | `points_day_cap` | integer | yes |  |  |
| 17 | `points_week_cap` | integer | yes |  |  |
| 18 | `customer_month_cap` | integer | yes |  |  |
| 19 | `user_month_cap` | integer | yes |  |  |
| 20 | `new_product_bonus` | integer | yes |  |  |
| 21 | `new_product_days` | integer | yes |  |  |
| 22 | `auto_approve` | boolean | no | false |  |
| 23 | `auto_min_confidence` | numeric | yes |  |  |
| 24 | `review_above_points` | integer | yes |  |  |
| 25 | `max_post_age_hours` | integer | yes |  |  |
| 26 | `min_live_hours` | integer | yes |  |  |
| 27 | `submit_per_day` | integer | no | 20 |  |
| 28 | `ai_review` | boolean | no | true |  |
| 29 | `retention_days` | integer | no | 90 |  |
| 30 | `rules_ar` | text | yes |  |  |
| 31 | `updated_by` | uuid | yes |  |  |
| 32 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pe_submissions`

- Rows ≈ 0 · size 152 KB · RLS on · policies {'ALL': 1} · indexes 9 · triggers 1 · check constraints 15
- Primary key: `id` · Unique: (customer_id, client_request_id)
- References: `branch_id` → `public.partner_branches` (on delete a), `campaign_id` → `public.pe_campaigns` (on delete a), `content_kind` → `public.pe_content_kinds` (on delete a), `customer_id` → `public.customers` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `platform` → `public.pe_platforms` (on delete a), `post_type` → `public.pe_post_types` (on delete a), `product_id` → `public.products` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Referenced by 2 tables: public.pe_events, public.pe_media
- Used by: 31 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `branch_id` | uuid | yes |  |  |
| 4 | `partner_user_id` | uuid | yes |  |  |
| 5 | `token_id` | uuid | yes |  |  |
| 6 | `surface` | text | no |  |  |
| 7 | `product_id` | uuid | no |  |  |
| 8 | `campaign_id` | uuid | yes |  |  |
| 9 | `platform` | text | no |  |  |
| 10 | `post_type` | text | no |  |  |
| 11 | `content_kind` | text | no |  |  |
| 12 | `account_kind` | text | yes |  |  |
| 13 | `proof_kind` | text | no |  |  |
| 14 | `url` | text | yes |  |  |
| 15 | `url_canonical` | text | yes |  |  |
| 16 | `post_ref` | text | yes |  |  |
| 17 | `post_handle` | text | yes |  |  |
| 18 | `posted_at` | timestamp with time zone | yes |  |  |
| 19 | `note` | text | yes |  |  |
| 20 | `consent_reuse` | boolean | no | false |  |
| 21 | `consent_at` | timestamp with time zone | yes |  |  |
| 22 | `status` | text | no | 'pending'::text |  |
| 23 | `reason_code` | text | yes |  |  |
| 24 | `proof_request_ar` | text | yes |  |  |
| 25 | `flags` | _text[] | no | '{}'::text[] |  |
| 26 | `checks` | jsonb | no | '{}'::jsonb |  |
| 27 | `link_status` | text | no | 'none'::text |  |
| 28 | `ai_status` | text | no | 'none'::text |  |
| 29 | `ai` | jsonb | yes |  |  |
| 30 | `ai_confidence` | numeric | yes |  |  |
| 31 | `ai_model` | text | yes |  |  |
| 32 | `metrics` | jsonb | yes |  |  |
| 33 | `points` | integer | yes |  |  |
| 34 | `points_parts` | jsonb | yes |  |  |
| 35 | `reward_to` | text | yes |  |  |
| 36 | `reward_status` | text | no | 'none'::text |  |
| 37 | `ledger_id` | uuid | yes |  |  |
| 38 | `reversal_ledger_id` | uuid | yes |  |  |
| 39 | `reversed_reason` | text | yes |  |  |
| 40 | `reversed_at` | timestamp with time zone | yes |  |  |
| 41 | `rounds` | integer | no | 1 |  |
| 42 | `round_at` | timestamp with time zone | no | now() |  |
| 43 | `client_request_id` | text | no |  |  |
| 44 | `review_note` | text | yes |  |  |
| 45 | `decided_at` | timestamp with time zone | yes |  |  |
| 46 | `decided_by` | uuid | yes |  |  |
| 47 | `decided_how` | text | yes |  |  |
| 48 | `processed_at` | timestamp with time zone | yes |  |  |
| 49 | `created_at` | timestamp with time zone | no | now() |  |
| 50 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.personal_tasks`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 3 · triggers 3 · check constraints 2
- Primary key: `id`
- References: `created_by` → `public.salespeople` (on delete a), `customer_id` → `public.customers` (on delete a), `owner_id` → `public.salespeople` (on delete a)
- Used by: 6 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `owner_id` | uuid | no |  |  |
| 3 | `created_by` | uuid | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `due_date` | date | yes |  |  |
| 7 | `priority` | text | no | 'normal'::text |  |
| 8 | `done` | boolean | no | false |  |
| 9 | `done_at` | timestamp with time zone | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |
| 12 | `customer_id` | uuid | yes |  |  |
| 13 | `auto_kind` | text | yes |  |  |

## `public.pi_brands`

- Rows ≈ 29 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `brand`
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `brand` | text | no |  |  |
| 2 | `enabled` | boolean | no | true |  |
| 3 | `sort_order` | integer | no | 100 |  |
| 4 | `max_products` | integer | yes |  |  |
| 5 | `last_run_date` | date | yes |  |  |
| 6 | `last_run_id` | uuid | yes |  |  |
| 7 | `notes` | text | yes |  |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pi_listings`

- Rows ≈ 35 · size 520 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (product_id, url_key)
- References: `decided_by` → `public.salespeople` (on delete a), `product_id` → `public.products` (on delete a), `seller_id` → `public.pi_sellers` (on delete a)
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `url_key` | text | no |  |  |
| 4 | `url` | text | yes |  |  |
| 5 | `seller_id` | uuid | yes |  |  |
| 6 | `source_domain` | text | yes |  |  |
| 7 | `listing_title` | text | yes |  |  |
| 8 | `price` | numeric | yes |  |  |
| 9 | `old_price` | numeric | yes |  |  |
| 10 | `availability` | text | yes |  |  |
| 11 | `vat_status` | text | yes |  |  |
| 12 | `match_level` | text | yes |  |  |
| 13 | `confidence` | text | yes |  |  |
| 14 | `match_reasons` | _text[] | no | '{}'::text[] |  |
| 15 | `ai_match` | text | yes |  |  |
| 16 | `decision` | text | yes |  |  |
| 17 | `decision_note` | text | yes |  |  |
| 18 | `decided_by` | uuid | yes |  |  |
| 19 | `decided_at` | timestamp with time zone | yes |  |  |
| 20 | `first_seen_at` | timestamp with time zone | yes |  |  |
| 21 | `last_observed_at` | timestamp with time zone | yes |  |  |
| 22 | `last_observation_id` | bigint | yes |  |  |

## `public.pi_product_identity`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c), `verified_by` → `public.salespeople` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `model` | text | no |  |  |
| 3 | `variant_code` | text | yes |  |  |
| 4 | `required_terms` | _text[] | no | '{}'::text[] |  |
| 5 | `excluded_terms` | _text[] | no | '{}'::text[] |  |
| 6 | `generation` | text | yes |  |  |
| 7 | `bundle_note` | text | yes |  |  |
| 8 | `included_accessories` | text | yes |  |  |
| 9 | `verified` | boolean | no | false |  |
| 10 | `verified_by` | uuid | yes |  |  |
| 11 | `verified_at` | timestamp with time zone | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pi_run_items`

- Rows ≈ 930 · size 320 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (run_id, product_id)
- References: `product_id` → `public.products` (on delete a), `run_id` → `public.pi_runs` (on delete c)
- Referenced by 1 tables: public.pi_source_log
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('pi_run_items_id_seq'::regclass) |  |
| 2 | `run_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `status` | text | no | 'pending'::text |  |
| 6 | `attempts` | integer | no | 0 |  |
| 7 | `claimed_at` | timestamp with time zone | yes |  |  |
| 8 | `finished_at` | timestamp with time zone | yes |  |  |
| 9 | `listings` | integer | no | 0 |  |
| 10 | `matched` | integer | no | 0 |  |
| 11 | `sources` | integer | no | 0 |  |
| 12 | `error` | text | yes |  |  |

## `public.pi_runs`

- Rows ≈ 35 · size 104 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `ai_run_id` → `public.ai_agent_runs` (on delete n), `created_by` → `public.salespeople` (on delete a)
- Referenced by 2 tables: public.pi_run_items, public.pi_source_log
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `ai_run_id` | uuid | yes |  |  |
| 3 | `run_date` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 4 | `trigger` | text | no |  |  |
| 5 | `scope` | jsonb | no | '{}'::jsonb |  |
| 6 | `brands` | _text[] | no | '{}'::text[] |  |
| 7 | `status` | text | no | 'running'::text |  |
| 8 | `created_by` | uuid | yes |  |  |
| 9 | `started_at` | timestamp with time zone | no | now() |  |
| 10 | `finished_at` | timestamp with time zone | yes |  |  |
| 11 | `last_heartbeat_at` | timestamp with time zone | no | now() |  |
| 12 | `products_total` | integer | no | 0 |  |
| 13 | `products_checked` | integer | no | 0 |  |
| 14 | `products_failed` | integer | no | 0 |  |
| 15 | `sources_checked` | integer | no | 0 |  |
| 16 | `listings_found` | integer | no | 0 |  |
| 17 | `valid_matches` | integer | no | 0 |  |
| 18 | `review_count` | integer | no | 0 |  |
| 19 | `errors` | integer | no | 0 |  |
| 20 | `important_changes` | integer | no | 0 |  |
| 21 | `main_findings` | _text[] | no | '{}'::text[] |  |
| 22 | `report_path` | text | yes |  |  |
| 23 | `report_generated_at` | timestamp with time zone | yes |  |  |
| 24 | `error` | text | yes |  |  |
| 25 | `usage` | jsonb | no | '{}'::jsonb |  |

## `public.pi_sellers`

- Rows ≈ 9 · size 152 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (seller_key)
- References: `classified_by` → `public.salespeople` (on delete a), `customer_id` → `public.customers` (on delete a), `merged_into` → `public.pi_sellers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 3 tables: public.mpm_incidents, public.pi_listings, public.pi_sellers
- Used by: 18 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `seller_key` | text | no |  |  |
| 3 | `display_name` | text | no |  |  |
| 4 | `domain` | text | no |  |  |
| 5 | `channel` | text | no |  |  |
| 6 | `classification` | text | no | 'unknown'::text |  |
| 7 | `classification_source` | text | no | 'default'::text |  |
| 8 | `customer_id` | uuid | yes |  |  |
| 9 | `salesperson_id` | uuid | yes |  |  |
| 10 | `key_account` | boolean | no | false |  |
| 11 | `contact_name` | text | yes |  |  |
| 12 | `contact_phone` | text | yes |  |  |
| 13 | `contact_email` | text | yes |  |  |
| 14 | `website_url` | text | yes |  |  |
| 15 | `notes` | text | yes |  |  |
| 16 | `name_variants` | _text[] | no | '{}'::text[] |  |
| 17 | `merged_into` | uuid | yes |  |  |
| 18 | `classified_by` | uuid | yes |  |  |
| 19 | `classified_at` | timestamp with time zone | yes |  |  |
| 20 | `first_seen_at` | timestamp with time zone | yes |  |  |
| 21 | `last_seen_at` | timestamp with time zone | yes |  |  |
| 22 | `created_at` | timestamp with time zone | no | now() |  |
| 23 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pi_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 13 DB functions; edge fn: market-intel; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `brands_per_day` | integer | no | 2 |  |
| 3 | `max_products_per_brand` | integer | no | 20 |  |
| 4 | `items_per_invocation` | integer | no | 3 |  |
| 5 | `searches_per_product` | integer | no | 5 |  |
| 6 | `max_attempts` | integer | no | 3 |  |
| 7 | `stale_days` | integer | no | 30 |  |
| 8 | `min_sellers_for_median` | integer | no | 3 |  |
| 9 | `drop_pct` | numeric | no | 10 |  |
| 10 | `new_low_min_pct` | numeric | no | 3 |  |
| 11 | `multi_seller_drop_count` | integer | no | 3 |  |
| 12 | `multi_seller_window_days` | integer | no | 7 |  |
| 13 | `spread_pct` | numeric | no | 40 |  |
| 14 | `pressure_below_rrp_pct` | numeric | no | 10 |  |
| 15 | `promo_pct` | numeric | no | 20 |  |
| 16 | `availability_drop_pct` | numeric | no | 50 |  |
| 17 | `suspicious_low_pct` | numeric | no | 50 |  |
| 18 | `marketplace_domains` | _text[] | no | '{amazon.sa,noon.com,saudi.microless.com,salla.sa,zid.store, |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |
| 20 | `updated_by` | uuid | yes |  |  |

## `public.pi_source_log`

- Rows ≈ 4361 · size 2896 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `item_id` → `public.pi_run_items` (on delete c), `product_id` → `public.products` (on delete a), `run_id` → `public.pi_runs` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('pi_source_log_id_seq'::regclass) |  |
| 2 | `run_id` | uuid | no |  |  |
| 3 | `item_id` | bigint | yes |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `at` | timestamp with time zone | no | now() |  |
| 6 | `source` | text | yes |  |  |
| 7 | `url` | text | yes |  |  |
| 8 | `searched` | text | yes |  |  |
| 9 | `method` | text | yes |  |  |
| 10 | `result` | text | yes |  |  |
| 11 | `status` | text | no |  |  |
| 12 | `failure_reason` | text | yes |  |  |

## `public.portal_push_subscriptions`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 1 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (endpoint)
- References: `customer_id` → `public.partner_accounts` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete n)
- Used by: 5 DB functions; edge fn: send-push
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `partner_user_id` | uuid | yes |  |  |
| 4 | `token_id` | uuid | yes |  |  |
| 5 | `endpoint` | text | no |  |  |
| 6 | `p256dh` | text | no |  |  |
| 7 | `auth` | text | no |  |  |
| 8 | `user_agent` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `last_used_at` | timestamp with time zone | yes |  |  |

## `public.pricing_targets`

- Rows ≈ 387 · size 184 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `priority` | integer | no | 50 |  |
| 3 | `active` | boolean | no | true |  |
| 4 | `last_checked_at` | timestamp with time zone | yes |  |  |
| 5 | `last_result` | text | yes |  |  |

## `public.product_discoveries`

- Rows ≈ 29 · size 368 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (dedup_key)
- References: `run_id` → `public.ai_agent_runs` (on delete n)
- Used by: 2 DB functions; edge fn: agent-chat,market-intel; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `run_id` | uuid | yes |  |  |
| 3 | `dedup_key` | text | no |  |  |
| 4 | `name` | text | no |  |  |
| 5 | `category` | text | yes |  |  |
| 6 | `brand` | text | yes |  |  |
| 7 | `source_urls` | jsonb | no | '[]'::jsonb |  |
| 8 | `image_url` | text | yes |  |  |
| 9 | `est_price_sar` | numeric | yes |  |  |
| 10 | `seller_count` | integer | yes |  |  |
| 11 | `competition` | text | yes |  |  |
| 12 | `demand_signals` | text | yes |  |  |
| 13 | `trend` | text | yes |  |  |
| 14 | `countries` | text | yes |  |  |
| 15 | `why` | text | yes |  |  |
| 16 | `risks` | text | yes |  |  |
| 17 | `potential_customers` | text | yes |  |  |
| 18 | `channels` | text | yes |  |  |
| 19 | `next_step` | text | yes |  |  |
| 20 | `score` | integer | yes |  |  |
| 21 | `score_breakdown` | jsonb | yes |  |  |
| 22 | `bucket` | text | no |  |  |
| 23 | `status` | text | no | 'new'::text |  |
| 24 | `first_seen` | timestamp with time zone | no | now() |  |
| 25 | `last_seen` | timestamp with time zone | no | now() |  |

## `public.product_gift_offers`

> Free gift offers shown with products («هدية مع المنتج»). Display only; read through portal_gift_offers / gift_offers. · Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFI

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (code)
- References: `gift_product_id` → `public.products` (on delete a)
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `title_ar` | text | no |  |  |
| 4 | `title_en` | text | yes |  |  |
| 5 | `buy_brand` | text | yes |  |  |
| 6 | `buy_pattern` | text | yes |  |  |
| 7 | `buy_product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 8 | `gift_product_id` | uuid | no |  |  |
| 9 | `gift_qty` | integer | no | 1 |  |
| 10 | `active` | boolean | no | true |  |
| 11 | `starts_at` | timestamp with time zone | no | now() |  |
| 12 | `ends_at` | timestamp with time zone | yes |  |  |
| 13 | `note` | text | yes |  |  |
| 14 | `created_label` | text | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.product_price_log`

> Deny-by-default (RLS on, no policy): every change of products.selling_price / price_vat, whoever made it. Read via pricing_log() (management + accountants).

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `changed_by` → `public.salespeople` (on delete a), `product_id` → `public.products` (on delete c)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('product_price_log_id_seq'::regclass) |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `old_price` | numeric | yes |  |  |
| 4 | `new_price` | numeric | yes |  |  |
| 5 | `old_vat` | numeric | yes |  |  |
| 6 | `new_vat` | numeric | yes |  |  |
| 7 | `source` | text | no |  |  |
| 8 | `note` | text | yes |  |  |
| 9 | `changed_by` | uuid | yes |  |  |
| 10 | `changed_by_name` | text | yes |  |  |
| 11 | `changed_at` | timestamp with time zone | no | now() |  |

## `public.product_push_blocks`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `note` | text | yes |  |  |
| 3 | `blocked_by` | uuid | yes |  |  |
| 4 | `blocked_by_name` | text | yes |  |  |
| 5 | `blocked_at` | timestamp with time zone | no | now() |  |

## `public.product_quality`

- Rows ≈ 265 · size 256 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `key`
- References: `product_id` → `public.products` (on delete c)
- Used by: 7 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `level` | text | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `label` | text | no |  |  |
| 6 | `units_sold` | numeric | no | 0 |  |
| 7 | `cases` | integer | no | 0 |  |
| 8 | `rate_per_100` | numeric | yes |  |  |
| 9 | `units_90` | numeric | yes |  |  |
| 10 | `cases_90` | integer | yes |  |  |
| 11 | `rate_90` | numeric | yes |  |  |
| 12 | `units_prev` | numeric | yes |  |  |
| 13 | `cases_prev` | integer | yes |  |  |
| 14 | `rate_prev` | numeric | yes |  |  |
| 15 | `replacements` | integer | yes |  |  |
| 16 | `no_fault` | integer | yes |  |  |
| 17 | `repeat_serials` | integer | yes |  |  |
| 18 | `top_faults` | jsonb | no | '[]'::jsonb |  |
| 19 | `status` | text | no |  |  |
| 20 | `confidence` | text | no |  |  |
| 21 | `period_from` | date | yes |  |  |
| 22 | `period_to` | date | yes |  |  |
| 23 | `is_current` | boolean | no | true |  |
| 24 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.product_reel_events`

- Rows ≈ 562 · size 304 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `reel_id` → `public.product_reels` (on delete c), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 10 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `reel_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `token_id` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `qty` | integer | yes |  |  |
| 8 | `watch_ms` | integer | yes |  |  |
| 9 | `pct` | numeric | yes |  |  |
| 10 | `channel` | text | yes |  |  |
| 11 | `at` | timestamp with time zone | no | now() |  |

## `public.product_reel_products`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `reel_id, product_id`
- References: `product_id` → `public.products` (on delete a), `reel_id` → `public.product_reels` (on delete c)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `reel_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `sort` | integer | no | 0 |  |

## `public.product_reel_saves`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `customer_id, reel_id`
- References: `customer_id` → `public.partner_accounts` (on delete a), `reel_id` → `public.product_reels` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `reel_id` | uuid | no |  |  |
| 3 | `saved_at` | timestamp with time zone | no | now() |  |

## `public.product_reel_variants`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'ALL': 2} · indexes 2 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (reel_id, customer_id)
- References: `customer_id` → `public.customers` (on delete a), `reel_id` → `public.product_reels` (on delete c)
- Used by: 4 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `reel_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `video_path` | text | yes |  |  |
| 5 | `share_path` | text | yes |  |  |
| 6 | `poster_path` | text | yes |  |  |
| 7 | `source` | text | no | 'manual'::text |  |
| 8 | `status` | text | no | 'ready'::text |  |
| 9 | `error` | text | yes |  |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.product_reels`

- Rows ≈ 14 · size 104 KB · RLS on · policies {'ALL': 2} · indexes 3 · triggers 2 · check constraints 6
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Referenced by 9 tables: public.mis_exports, public.partner_cart_lines, public.product_reel_events, public.product_reel_products, public.product_reel_saves, public.product_reel_variants, public.pva_candidates, public.reel_drive_assets, public.reel_playback_events
- Used by: 47 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `title_ar` | text | no |  |  |
| 4 | `title_en` | text | yes |  |  |
| 5 | `feature_ar` | text | yes |  |  |
| 6 | `feature_en` | text | yes |  |  |
| 7 | `rrp_vat` | numeric | yes |  |  |
| 8 | `campaign` | text | yes |  |  |
| 9 | `priority` | text | no | 'normal'::text |  |
| 10 | `starts_on` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 11 | `ends_on` | date | yes |  |  |
| 12 | `status` | text | no | 'draft'::text |  |
| 13 | `audience` | jsonb | no | '{"all": true}'::jsonb |  |
| 14 | `video_path` | text | yes |  |  |
| 15 | `poster_path` | text | yes |  |  |
| 16 | `share_path` | text | yes |  |  |
| 17 | `master_path` | text | yes |  |  |
| 18 | `duration_s` | numeric | yes |  |  |
| 19 | `mkt_item_id` | uuid | yes |  |  |
| 20 | `created_by` | uuid | yes | auth.uid() |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |
| 22 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.product_relationships`

- Rows ≈ 136 · size 208 KB · RLS on · policies {'DELETE': 1, 'SELECT': 1, 'UPDATE': 1, 'INSERT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 6
- Primary key: `id` · Unique: (product_id, related_product_id, relation)
- References: `created_by` → `public.salespeople` (on delete a), `product_id` → `public.products` (on delete a), `related_product_id` → `public.products` (on delete a)
- Used by: 17 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `related_product_id` | uuid | no |  |  |
| 4 | `relation` | text | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `created_by` | uuid | yes | current_salesperson_id() |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `strength` | text | no | 'recommended'::text |  |
| 9 | `source` | text | no | 'manual'::text |  |
| 10 | `priority` | smallint | no | 50 |  |
| 11 | `qty_ratio` | numeric | yes |  |  |
| 12 | `verified_by` | uuid | yes |  |  |
| 13 | `verified_at` | timestamp with time zone | yes | now() |  |
| 14 | `evidence` | jsonb | yes |  |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.product_rrp_versions`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 24 · size 88 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 9 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `rrp_vat` | numeric | yes |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `set_by` | uuid | yes |  |  |
| 6 | `set_label` | text | yes |  |  |
| 7 | `set_at` | timestamp with time zone | no | now() |  |

## `public.products`

- Rows ≈ 20 · size 1504 KB · RLS on · policies {'SELECT': 3, 'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 8 · triggers 5 · check constraints 0
- Primary key: `id` · Unique: (sku)
- Referenced by 173 tables: erp.item_map, private.barcode_review, private.cc_run_items, private.cls_variant_labels, private.cp_candidates, private.cp_exceptions, private.cp_rules, private.cw_discovery, private.cw_runs, private.cw_watch, private.launch_campaigns, private.ma_pack_codes, private.ma_rules, private.ma_scans, private.mi_units, private.mkt_worklist, private.mnt_credit_items, private.mnt_product_aliases, private.oi_aliases, private.osc_lines, private.osc_pack_codes, private.osc_samples, private.product_barcodes, private.product_merges, private.product_primary, private.ps_rows, private.pur_restock_eta, private.px
- Used by: 586 DB functions; frontend direct (PostgREST); edge fn: agent-chat,ai-order,opp-message,secretary,video-agent,voice-order; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `sku` | text | no |  |  |
| 3 | `name` | text | no |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `category` | text | yes |  |  |
| 6 | `cost` | numeric | yes |  |  |
| 7 | `selling_price` | numeric | yes |  |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `barcode` | text | yes |  | Product barcode (EAN/UPC) shown on order Excel export |
| 11 | `price_vat` | numeric | yes |  |  |
| 12 | `price_list` | text | yes |  |  |
| 13 | `selling_price_before_list` | numeric | yes |  |  |

## `public.purchase_recommendations`

- Rows ≈ 1301 · size 928 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 1
- Primary key: `product_id`
- References: `product_id` → `public.products` (on delete c)
- Used by: 15 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_id` | uuid | no |  |  |
| 2 | `decision` | text | no |  |  |
| 3 | `stock` | numeric | yes |  |  |
| 4 | `daily_forecast` | numeric | yes |  |  |
| 5 | `cover_days` | integer | yes |  |  |
| 6 | `units_30` | numeric | yes |  |  |
| 7 | `units_90` | numeric | yes |  |  |
| 8 | `trend_ratio` | numeric | yes |  |  |
| 9 | `pipeline_units` | numeric | yes |  |  |
| 10 | `suggested_qty` | integer | yes |  |  |
| 11 | `cash_exposure` | numeric | yes |  |  |
| 12 | `quality_status` | text | yes |  |  |
| 13 | `market_median` | numeric | yes |  |  |
| 14 | `rrp` | numeric | yes |  |  |
| 15 | `lifecycle` | text | yes |  |  |
| 16 | `confidence` | text | yes |  |  |
| 17 | `main_reason` | text | yes |  |  |
| 18 | `risks` | _text[] | yes |  |  |
| 19 | `is_current` | boolean | no | true |  |
| 20 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.push_log`

- Rows ≈ 2593 · size 1056 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('push_log_id_seq'::regclass) |  |
| 2 | `salesperson_ids` | _uuid[] | no |  |  |
| 3 | `title` | text | no |  |  |
| 4 | `body` | text | yes |  |  |
| 5 | `url` | text | yes |  |  |
| 6 | `kind` | text | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.push_subscriptions`

- Rows ≈ 15 · size 152 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1} · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id` · Unique: (endpoint)
- References: `auth_user_id` → `auth.users` (on delete c), `salesperson_id` → `public.salespeople` (on delete a), `staff_id` → `public.ops_staff` (on delete a)
- Used by: 7 DB functions; frontend direct (PostgREST); edge fn: send-push; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `auth_user_id` | uuid | no | auth.uid() |  |
| 3 | `salesperson_id` | uuid | yes | current_salesperson_id() |  |
| 4 | `endpoint` | text | no |  |  |
| 5 | `p256dh` | text | no |  |  |
| 6 | `auth` | text | no |  |  |
| 7 | `user_agent` | text | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `last_used_at` | timestamp with time zone | yes |  |  |
| 10 | `staff_id` | uuid | yes |  |  |

## `public.pva_candidates`

- Rows ≈ 30 · size 184 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 0 · check constraints 21
- Primary key: `id` · Unique: (media_key)
- References: `last_run_id` → `public.pva_runs` (on delete a), `product_id` → `public.products` (on delete a), `reel_id` → `public.product_reels` (on delete a), `run_id` → `public.pva_runs` (on delete a), `source_id` → `public.pva_sources` (on delete a), `watch_id` → `public.pva_watch` (on delete a)
- Referenced by 1 tables: public.pva_events
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `media_key` | text | no |  |  |
| 3 | `run_id` | uuid | yes |  |  |
| 4 | `last_run_id` | uuid | yes |  |  |
| 5 | `seen_count` | integer | no | 1 |  |
| 6 | `source_id` | text | yes |  |  |
| 7 | `platform` | text | no |  |  |
| 8 | `source_url` | text | no |  |  |
| 9 | `media_url` | text | yes |  |  |
| 10 | `creator` | text | yes |  |  |
| 11 | `official` | boolean | no | false |  |
| 12 | `brand` | text | yes |  |  |
| 13 | `product_id` | uuid | yes |  |  |
| 14 | `watch_id` | uuid | yes |  |  |
| 15 | `match_basis` | text | yes |  |  |
| 16 | `match_note` | text | yes |  |  |
| 17 | `priority_reasons` | _text[] | no | '{}'::text[] |  |
| 18 | `width` | integer | yes |  |  |
| 19 | `height` | integer | yes |  |  |
| 20 | `duration_s` | numeric | yes |  |  |
| 21 | `fps` | numeric | yes |  |  |
| 22 | `bitrate_kbps` | integer | yes |  |  |
| 23 | `codec` | text | yes |  |  |
| 24 | `file_bytes` | bigint | yes |  |  |
| 25 | `has_audio` | boolean | yes |  |  |
| 26 | `speech` | text | no | 'unknown'::text |  |
| 27 | `on_screen_text` | text | no | 'unknown'::text |  |
| 28 | `added_logo` | text | no | 'unknown'::text |  |
| 29 | `watermark` | text | no | 'unknown'::text |  |
| 30 | `printed_branding_only` | boolean | yes |  |  |
| 31 | `black_bars` | boolean | yes |  |  |
| 32 | `quality_score` | numeric | yes |  |  |
| 33 | `quality` | jsonb | no | '{}'::jsonb |  |
| 34 | `ai` | jsonb | no | '{}'::jsonb |  |
| 35 | `reason_ar` | text | yes |  |  |
| 36 | `compromises_ar` | text | yes |  |  |
| 37 | `status` | text | no | 'discovered'::text |  |
| 38 | `status_note` | text | yes |  |  |
| 39 | `attempts` | integer | no | 0 |  |
| 40 | `download_status` | text | no | 'not_attempted'::text |  |
| 41 | `video_path` | text | yes |  |  |
| 42 | `poster_path` | text | yes |  |  |
| 43 | `share_path` | text | yes |  |  |
| 44 | `master_path` | text | yes |  |  |
| 45 | `reuse_status` | text | no | 'unknown'::text |  |
| 46 | `reuse_note` | text | yes |  |  |
| 47 | `attribution` | text | yes |  |  |
| 48 | `reviewed_by` | uuid | yes |  |  |
| 49 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 50 | `review_note` | text | yes |  |  |
| 51 | `reel_id` | uuid | yes |  |  |
| 52 | `publish_blockers` | _text[] | no | '{}'::text[] |  |
| 53 | `published_at` | timestamp with time zone | yes |  |  |
| 54 | `created_at` | timestamp with time zone | no | now() |  |
| 55 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.pva_events`

- Rows ≈ 180 · size 104 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `candidate_id` → `public.pva_candidates` (on delete c), `run_id` → `public.pva_runs` (on delete c)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `candidate_id` | uuid | yes |  |  |
| 3 | `run_id` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `actor` | uuid | yes |  |  |
| 6 | `detail` | jsonb | no | '{}'::jsonb |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `public.pva_runs`

- Rows ≈ 23 · size 304 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 0 · check constraints 5
- Primary key: `id`
- Referenced by 4 tables: private.pva_run_tokens, public.pva_candidates, public.pva_events
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `trigger` | text | no |  |  |
| 3 | `run_date` | date | no |  |  |
| 4 | `status` | text | no | 'queued'::text |  |
| 5 | `requested_by` | uuid | yes |  |  |
| 6 | `requested_at` | timestamp with time zone | no | now() |  |
| 7 | `started_at` | timestamp with time zone | yes |  |  |
| 8 | `heartbeat_at` | timestamp with time zone | yes |  |  |
| 9 | `finished_at` | timestamp with time zone | yes |  |  |
| 10 | `runner` | text | yes |  |  |
| 11 | `stats` | jsonb | no | '{}'::jsonb |  |
| 12 | `blockers` | jsonb | no | '[]'::jsonb |  |
| 13 | `log` | jsonb | no | '[]'::jsonb |  |
| 14 | `error` | text | yes |  |  |

## `public.pva_sources`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Referenced by 1 tables: public.pva_candidates
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | text | no |  |  |
| 2 | `brand` | text | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `base_url` | text | yes |  |  |
| 5 | `label` | text | no |  |  |
| 6 | `official` | boolean | no | true |  |
| 7 | `reuse_default` | text | no | 'unknown'::text |  |
| 8 | `active` | boolean | no | true |  |
| 9 | `note` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `public.pva_watch`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (supplier_sku)
- References: `product_id` → `public.products` (on delete a)
- Referenced by 1 tables: public.pva_candidates
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `brand` | text | no |  |  |
| 3 | `model` | text | no |  |  |
| 4 | `supplier_sku` | text | no |  |  |
| 5 | `keywords` | _text[] | no | '{}'::text[] |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `note` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.quotation_items`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a), `quotation_id` → `public.quotations` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `quotation_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `description` | text | yes |  |  |
| 5 | `qty` | numeric | no | 1 |  |
| 6 | `unit_price` | numeric | no | 0 |  |
| 7 | `discount` | numeric | yes | 0 |  |
| 8 | `vat` | numeric | yes | 0 |  |
| 9 | `line_total` | numeric | yes | 0 |  |

## `public.quotations`

- Rows ≈ 0 · size 40 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'SELECT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (quote_no)
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 2 tables: public.hh_leads, public.quotation_items
- Used by: 9 DB functions; edge fn: secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `quote_no` | text | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `issue_date` | date | yes | CURRENT_DATE |  |
| 6 | `valid_until` | date | yes |  |  |
| 7 | `status` | text | yes | 'draft'::text |  |
| 8 | `payment_terms` | text | no | 'cash'::text |  |
| 9 | `subtotal` | numeric | yes | 0 |  |
| 10 | `discount_total` | numeric | yes | 0 |  |
| 11 | `vat` | numeric | yes | 0 |  |
| 12 | `total` | numeric | yes | 0 |  |
| 13 | `delivery_terms` | text | yes |  |  |
| 14 | `notes` | text | yes |  |  |
| 15 | `internal_note` | text | yes |  |  |
| 16 | `followup_at` | timestamp with time zone | yes |  |  |
| 17 | `created_at` | timestamp with time zone | yes | now() |  |
| 18 | `updated_at` | timestamp with time zone | yes | now() |  |

## `public.receivables`

- Rows ≈ 1552 · size 1472 KB · RLS on · policies {'SELECT': 2, 'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'ALL': 1} · indexes 5 · triggers 3 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 1 tables: public.payment_promises
- Used by: 52 DB functions; edge fn: agent-chat,secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `invoice_no` | text | yes |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `salesperson_id` | uuid | yes |  | Always the customer's CURRENT owner (customers.salesperson_id), not the rep printed on the original invoice. |
| 5 | `invoice_date` | date | yes |  |  |
| 6 | `due_date` | date | yes |  |  |
| 7 | `original_amount` | numeric | yes | 0 |  |
| 8 | `outstanding_amount` | numeric | yes | 0 |  |
| 9 | `status` | text | yes | 'open'::text |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `last_reminder_day` | integer | yes |  |  |
| 12 | `last_reminder_at` | timestamp with time zone | yes |  |  |
| 13 | `verified` | boolean | no | false |  |
| 14 | `entry_type` | text | no | 'invoice'::text | invoice = open invoice/debit after FIFO allocation; opening = unpaid part of 1-Jan opening balance; credit = unapplied c |
| 15 | `source` | text | yes |  |  |
| 16 | `as_of` | date | yes |  |  |
| 17 | `details` | text | yes |  |  |
| 18 | `display_invoice_no` | text | yes |  | Invoice number shown to users (AC...) from private.invoice_numbers; null = no mapping yet, show invoice_no. |

## `public.reel_drive_asset_products`

- Rows ≈ 0 · size 72 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `asset_id, product_id`
- References: `asset_id` → `public.reel_drive_assets` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `asset_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `role` | text | no |  |  |
| 4 | `source` | text | no |  |  |
| 5 | `sort` | integer | no | 0 |  |

## `public.reel_drive_assets`

- Rows ≈ 87 · size 1216 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 0 · check constraints 7
- Primary key: `id` · Unique: (drive_file_id)
- References: `duplicate_of` → `public.reel_drive_assets` (on delete a), `first_import_id` → `public.reel_drive_imports` (on delete a), `job_id` → `public.reel_drive_jobs` (on delete a), `last_import_id` → `public.reel_drive_imports` (on delete a), `product_id` → `public.products` (on delete a), `reel_id` → `public.product_reels` (on delete a), `source_id` → `public.reel_drive_sources` (on delete a)
- Referenced by 5 tables: public.reel_drive_asset_products, public.reel_drive_assets, public.reel_drive_events, public.reel_drive_import_files, public.reel_match_hints
- Used by: 37 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `source_id` | uuid | no |  |  |
| 3 | `drive_file_id` | text | no |  |  |
| 4 | `drive_name` | text | no |  |  |
| 5 | `drive_folder_id` | text | yes |  |  |
| 6 | `drive_folder_path` | text | yes |  |  |
| 7 | `drive_mime` | text | yes |  |  |
| 8 | `drive_size` | bigint | yes |  |  |
| 9 | `drive_modified_at` | timestamp with time zone | yes |  |  |
| 10 | `drive_md5` | text | yes |  |  |
| 11 | `version` | integer | no | 1 |  |
| 12 | `content_sha256` | text | yes |  |  |
| 13 | `duplicate_of` | uuid | yes |  |  |
| 14 | `status` | text | no | 'imported'::text |  |
| 15 | `level` | text | yes |  |  |
| 16 | `scores` | jsonb | no | '{}'::jsonb |  |
| 17 | `analysis` | jsonb | yes |  |  |
| 18 | `validation` | jsonb | yes |  |  |
| 19 | `reason` | text | yes |  |  |
| 20 | `product_id` | uuid | yes |  |  |
| 21 | `multi_product` | boolean | no | false |  |
| 22 | `quality` | jsonb | yes |  |  |
| 23 | `quality_ok` | boolean | yes |  |  |
| 24 | `video_path` | text | yes |  |  |
| 25 | `poster_path` | text | yes |  |  |
| 26 | `duration_s` | numeric | yes |  |  |
| 27 | `width` | integer | yes |  |  |
| 28 | `height` | integer | yes |  |  |
| 29 | `reel_id` | uuid | yes |  |  |
| 30 | `priority` | integer | no | 2 |  |
| 31 | `attempts` | integer | no | 0 |  |
| 32 | `error` | text | yes |  |  |
| 33 | `first_import_id` | uuid | yes |  |  |
| 34 | `last_import_id` | uuid | yes |  |  |
| 35 | `imported_by` | uuid | yes |  |  |
| 36 | `imported_label` | text | yes |  |  |
| 37 | `imported_at` | timestamp with time zone | no | now() |  |
| 38 | `processed_at` | timestamp with time zone | yes |  |  |
| 39 | `identified_by` | uuid | yes |  |  |
| 40 | `identified_label` | text | yes |  |  |
| 41 | `identified_at` | timestamp with time zone | yes |  |  |
| 42 | `reviewed_by` | uuid | yes |  |  |
| 43 | `reviewed_label` | text | yes |  |  |
| 44 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 45 | `approved_by` | uuid | yes |  |  |
| 46 | `approved_label` | text | yes |  |  |
| 47 | `approved_at` | timestamp with time zone | yes |  |  |
| 48 | `published_by` | uuid | yes |  |  |
| 49 | `published_label` | text | yes |  |  |
| 50 | `published_at` | timestamp with time zone | yes |  |  |
| 51 | `task_notified_at` | timestamp with time zone | yes |  |  |
| 52 | `done_notified_at` | timestamp with time zone | yes |  |  |
| 53 | `created_at` | timestamp with time zone | no | now() |  |
| 54 | `updated_at` | timestamp with time zone | no | now() |  |
| 55 | `stage` | text | yes |  |  |
| 56 | `stage_at` | timestamp with time zone | yes |  |  |
| 57 | `fail_kind` | text | yes |  |  |
| 58 | `job_id` | uuid | yes |  |  |
| 59 | `passes` | jsonb | no | '[]'::jsonb |  |
| 60 | `auto_retries` | integer | no | 0 |  |

## `public.reel_drive_events`

- Rows ≈ 32 · size 576 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `asset_id` → `public.reel_drive_assets` (on delete c), `import_id` → `public.reel_drive_imports` (on delete c)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `asset_id` | uuid | yes |  |  |
| 3 | `import_id` | uuid | yes |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `actor` | uuid | yes | auth.uid() |  |
| 6 | `actor_label` | text | yes |  |  |
| 7 | `detail` | jsonb | yes |  |  |
| 8 | `at` | timestamp with time zone | no | now() |  |

## `public.reel_drive_import_files`

- Rows ≈ 29 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `import_id, drive_file_id`
- References: `asset_id` → `public.reel_drive_assets` (on delete a), `import_id` → `public.reel_drive_imports` (on delete c)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `import_id` | uuid | no |  |  |
| 2 | `drive_file_id` | text | no |  |  |
| 3 | `name` | text | yes |  |  |
| 4 | `folder_path` | text | yes |  |  |
| 5 | `mime` | text | yes |  |  |
| 6 | `size` | bigint | yes |  |  |
| 7 | `asset_id` | uuid | yes |  |  |
| 8 | `scan_result` | text | no |  |  |

## `public.reel_drive_imports`

- Rows ≈ 1 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `source_id` → `public.reel_drive_sources` (on delete a)
- Referenced by 5 tables: public.reel_drive_assets, public.reel_drive_events, public.reel_drive_import_files, public.reel_drive_jobs
- Used by: 8 DB functions; edge fn: reels-drive; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `source_id` | uuid | no |  |  |
| 3 | `kind` | text | no | 'import'::text |  |
| 4 | `status` | text | no | 'scanning'::text |  |
| 5 | `started_by` | uuid | yes | auth.uid() |  |
| 6 | `started_label` | text | yes |  |  |
| 7 | `started_at` | timestamp with time zone | no | now() |  |
| 8 | `heartbeat_at` | timestamp with time zone | no | now() |  |
| 9 | `scanned_at` | timestamp with time zone | yes |  |  |
| 10 | `finished_at` | timestamp with time zone | yes |  |  |
| 11 | `error` | text | yes |  |  |
| 12 | `counts` | jsonb | no | '{}'::jsonb |  |

## `public.reel_drive_jobs`

- Rows ≈ 20 · size 152 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `import_id` → `public.reel_drive_imports` (on delete a), `source_id` → `public.reel_drive_sources` (on delete a)
- Referenced by 2 tables: private.reel_drive_job_tokens, public.reel_drive_assets
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `source_id` | uuid | yes |  |  |
| 4 | `import_id` | uuid | yes |  |  |
| 5 | `status` | text | no | 'queued'::text |  |
| 6 | `total` | integer | no | 0 |  |
| 7 | `requested_by` | uuid | yes | auth.uid() |  |
| 8 | `requested_label` | text | yes |  |  |
| 9 | `requested_at` | timestamp with time zone | no | now() |  |
| 10 | `claimed_at` | timestamp with time zone | yes |  |  |
| 11 | `heartbeat_at` | timestamp with time zone | yes |  |  |
| 12 | `finished_at` | timestamp with time zone | yes |  |  |
| 13 | `runner` | text | yes |  |  |
| 14 | `error` | text | yes |  |  |
| 15 | `report` | jsonb | yes |  |  |

## `public.reel_drive_photo_rules`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (source_id, path_prefix)
- References: `source_id` → `public.reel_drive_sources` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `source_id` | uuid | no |  |  |
| 3 | `path_prefix` | text | no | ''::text |  |
| 4 | `products` | _uuid[] | no | '{}'::uuid[] |  |
| 5 | `note` | text | yes |  |  |

## `public.reel_drive_picks`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `drive_file_id`
- References: `product_id` → `public.products` (on delete a), `source_id` → `public.reel_drive_sources` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `drive_file_id` | text | no |  |  |
| 2 | `source_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `related` | _uuid[] | no | '{}'::uuid[] |  |
| 5 | `note` | text | yes |  |  |
| 6 | `decided_label` | text | no |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.reel_drive_sources`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (drive_folder_id)
- Referenced by 5 tables: public.reel_drive_assets, public.reel_drive_imports, public.reel_drive_jobs, public.reel_drive_photo_rules, public.reel_drive_picks
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `drive_folder_id` | text | no |  |  |
| 4 | `active` | boolean | no | true |  |
| 5 | `auto_publish` | boolean | no | false |  |
| 6 | `sync_schedule` | text | no | 'manual'::text |  |
| 7 | `last_scan_at` | timestamp with time zone | yes |  |  |
| 8 | `last_scan_status` | text | yes |  |  |
| 9 | `last_scan_error` | text | yes |  |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_by` | uuid | yes |  |  |
| 13 | `updated_label` | text | yes |  |  |
| 14 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.reel_match_hints`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (product_id, signal, value)
- References: `asset_id` → `public.reel_drive_assets` (on delete n), `product_id` → `public.products` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `signal` | text | no |  |  |
| 4 | `value` | text | no |  |  |
| 5 | `asset_id` | uuid | yes |  |  |
| 6 | `confirmed_by` | uuid | yes | auth.uid() |  |
| 7 | `confirmed_label` | text | yes |  |  |
| 8 | `uses` | integer | no | 1 |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |

## `public.reel_playback_events`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 295 · size 152 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `reel_id` → `public.product_reels` (on delete c)
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('reel_playback_events_id_seq'::regclass) |  |
| 2 | `reel_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `token_id` | uuid | yes |  |  |
| 5 | `session` | text | no |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `ms` | integer | yes |  |  |
| 8 | `code` | text | yes |  |  |
| 9 | `device` | text | yes |  |  |
| 10 | `at` | timestamp with time zone | no | now() |  |

## `public.request_attachments`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (file_path)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | no |  |  |
| 4 | `kind` | text | no | 'photo'::text |  |
| 5 | `file_path` | text | no |  |  |
| 6 | `mime` | text | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `uploaded_by` | uuid | yes | auth.uid() |  |
| 9 | `uploaded_by_name` | text | yes |  |  |
| 10 | `uploaded_at` | timestamp with time zone | no | now() |  |

## `public.request_events`

- Rows ≈ 6 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | no |  |  |
| 4 | `at` | timestamp with time zone | no | now() |  |
| 5 | `actor` | uuid | yes | auth.uid() |  |
| 6 | `actor_name` | text | yes |  |  |
| 7 | `action` | text | no |  |  |
| 8 | `from_status` | text | yes |  |  |
| 9 | `to_status` | text | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `data` | jsonb | yes |  |  |

## `public.route_plans`

- Rows ≈ 2 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (driver_id, plan_date)
- References: `driver_id` → `public.ops_staff` (on delete a)
- Referenced by 1 tables: public.route_stops
- Used by: 7 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `driver_id` | uuid | no |  |  |
| 3 | `plan_date` | date | no |  |  |
| 4 | `start_location` | text | yes |  |  |
| 5 | `end_location` | text | yes |  |  |
| 6 | `provider` | text | no | 'manual'::text |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |
| 8 | `zone` | text | yes |  |  |
| 9 | `started_at` | timestamp with time zone | yes |  |  |
| 10 | `optimized_at` | timestamp with time zone | yes |  |  |
| 11 | `est_finish` | timestamp with time zone | yes |  |  |
| 12 | `est_km` | numeric | yes |  |  |
| 13 | `est_drive_min` | integer | yes |  |  |
| 14 | `version` | integer | no | 0 |  |

## `public.route_stops`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (plan_id, task_id)
- References: `plan_id` → `public.route_plans` (on delete c), `task_id` → `public.logistics_tasks` (on delete c)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `plan_id` | uuid | no |  |  |
| 3 | `task_id` | uuid | no |  |  |
| 4 | `seq` | integer | no |  |  |
| 5 | `locked` | boolean | no | false |  |
| 6 | `skipped` | boolean | no | false |  |
| 7 | `reason_text` | text | yes |  |  |
| 8 | `eta` | timestamp with time zone | yes |  |  |
| 9 | `critical` | boolean | no | false |  |
| 10 | `skip_reason` | text | yes |  |  |
| 11 | `eta_source` | text | no | 'estimate'::text |  |

## `public.sales`

> PARTIAL: January-2026 customer x SKU aggregates, truncated at 1000 rows, invoice_date is a placeholder (month start). Do NOT use for dated or total KPIs. Authoritative: sales_monthly_summary (salesperson x month) and customer_sales_summary 

- Rows ≈ 0 · size 472 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `invoice_no` | text | yes |  |  |
| 3 | `invoice_date` | date | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `qty` | numeric | no | 0 |  |
| 8 | `unit_price` | numeric | no | 0 |  |
| 9 | `discount` | numeric | no | 0 |  |
| 10 | `net_sales` | numeric | no | 0 |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `public.sales_live_lines`

> ERP API sales invoices, returns and credit notes dated after the Brains Item Sales cutoff and not yet in the Brains cardex. Derived copy, refreshed by private.sales_live_tick(); never edit by hand.

- Rows ≈ 1580 · size 384 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `doc_no, line_no`
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `doc_no` | text | no |  |  |
| 2 | `line_no` | integer | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `txn_date` | date | no |  |  |
| 5 | `item_code` | text | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `qty` | numeric | no | 0 |  |
| 8 | `value` | numeric | no | 0 |  |
| 9 | `erp_account` | text | yes |  |  |
| 10 | `source` | text | no | 'ERP API'::text |  |
| 11 | `refreshed_at` | timestamp with time zone | no | now() |  |
| 12 | `op` | text | no | 'Invoice'::text |  |

## `public.sales_monthly_summary`

> AUTHORITATIVE monthly net sales per salesperson (owner of the customer at the time of sale). Jan-Aug: pricing report; Sep: Item Sales Sep export; Jul restated and Oct computed from the Item Sales YTD export of 2026-10-04 and the Brains card

- Rows ≈ 69 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `month, source_salesperson`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 25 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `month` | date | no |  |  |
| 2 | `source_salesperson` | text | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `net_units` | numeric | no | 0 |  |
| 5 | `net_sales` | numeric | no | 0 |  |
| 6 | `source` | text | no | 'Techana_Pricing_Report_2026-09-30'::text |  |
| 7 | `report_net_sales` | numeric | yes |  |  |
| 8 | `report_net_units` | numeric | yes |  |  |
| 9 | `report_cutoff` | date | yes |  | Set only on live rows (open month): net = report part (exports up to this date) + Brains cardex lines after it. |
| 10 | `after_report_sales` | numeric | no | 0 |  |
| 11 | `after_report_units` | numeric | no | 0 |  |
| 12 | `live_refreshed_at` | timestamp with time zone | yes |  |  |

## `public.sales_monthly_top_products`

- Rows ≈ 187 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `month, scope_name, rank`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `month` | date | no |  |  |
| 2 | `scope_name` | text | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `rank` | integer | no |  |  |
| 5 | `sku` | text | no |  |  |
| 6 | `net_units` | numeric | no | 0 |  |
| 7 | `net_sales` | numeric | no | 0 |  |
| 8 | `source` | text | no | 'Techana_Pricing_Report_2026-09-30'::text |  |

## `public.sales_opportunities`

- Rows ≈ 5395 · size 17696 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 8 · triggers 3 · check constraints 1
- Primary key: `id` · Unique: (customer_id, product_key, type, cycle_key)
- References: `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 3 tables: public.fv_visits, public.opp_message_drafts, public.opportunity_activities
- Used by: 61 DB functions; frontend direct (PostgREST); edge fn: agent-chat,opp-message,secretary; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `product_key` | text | no | ''::text |  |
| 5 | `salesperson_id` | uuid | yes |  |  |
| 6 | `type` | text | no |  |  |
| 7 | `cycle_key` | text | no |  |  |
| 8 | `status` | text | no | 'new'::text |  |
| 9 | `score` | integer | no | 0 |  |
| 10 | `confidence` | text | yes |  |  |
| 11 | `title` | text | yes |  |  |
| 12 | `reason_text` | text | yes |  |  |
| 13 | `reasons` | jsonb | no | '[]'::jsonb |  |
| 14 | `evidence` | jsonb | no | '{}'::jsonb |  |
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
| 30 | `manager_review` | boolean | no | false |  |
| 31 | `detected_at` | timestamp with time zone | no | now() |  |
| 32 | `updated_at` | timestamp with time zone | no | now() |  |
| 33 | `closed_at` | timestamp with time zone | yes |  |  |
| 34 | `priority` | smallint | yes |  |  |
| 35 | `rank_score` | numeric | yes |  |  |
| 36 | `surfaced_at` | date | yes | business_today() |  |
| 37 | `expire_reason` | text | yes |  |  |
| 38 | `attribution_method` | text | yes |  |  |
| 39 | `attribution_verified_at` | timestamp with time zone | yes |  |  |
| 40 | `converted_qty` | numeric | yes |  |  |
| 41 | `converted_gross` | numeric | yes |  |  |
| 42 | `returned_value` | numeric | yes |  |  |
| 43 | `outcome_at` | timestamp with time zone | yes |  |  |

## `public.sales_target_history`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 1 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `target_id` | uuid | no |  |  |
| 3 | `salesperson_id` | uuid | no |  |  |
| 4 | `month` | date | no |  |  |
| 5 | `old_revenue` | numeric | yes |  |  |
| 6 | `new_revenue` | numeric | yes |  |  |
| 7 | `old_collection` | numeric | yes |  |  |
| 8 | `new_collection` | numeric | yes |  |  |
| 9 | `old_verified` | boolean | yes |  |  |
| 10 | `new_verified` | boolean | yes |  |  |
| 11 | `reason` | text | yes |  |  |
| 12 | `changed_by` | uuid | yes |  |  |
| 13 | `changed_at` | timestamp with time zone | no | now() |  |

## `public.sales_targets`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'DELETE': 1, 'INSERT': 1, 'UPDATE': 1, 'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 3 · check constraints 0
- Primary key: `id` · Unique: (salesperson_id, month)
- References: `approved_by` → `public.salespeople` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 4 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | yes |  |  |
| 3 | `month` | date | no |  |  |
| 4 | `revenue_target` | numeric | yes | 0 |  |
| 5 | `collection_target` | numeric | yes | 0 |  |
| 6 | `verified` | boolean | no | false |  |
| 7 | `change_reason` | text | yes |  |  |
| 8 | `approved_by` | uuid | yes |  |  |
| 9 | `approved_at` | timestamp with time zone | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | yes | now() |  |

## `public.salespeople`

- Rows ≈ 17 · size 104 KB · RLS on · policies {'SELECT': 4} · indexes 3 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (auth_user_id), (email)
- References: `auth_user_id` → `auth.users` (on delete n), `portfolio_salesperson_id` → `public.salespeople` (on delete a)
- Referenced by 137 tables: private.cdq_rep_tasks, private.fin_month_close, private.fin_settings, private.hr_employees, private.mgmt_brief_decisions, private.mnt_report_access, private.order_flow, private.order_handoffs, private.pn_customer_settings, private.pn_exceptions, private.pn_import_batches, private.pn_name_aliases, private.pn_notes, private.pn_raise_requests, private.pn_settings, private.pn_staging, private.pur_restock_eta, private.pur_viewers, private.request_approvers, private.si_finance_viewers, public.ai_approvals, public.ai_feedback, public.ai_findings, public.backorders, public.cg_churn, public.cg_lowstock
- Used by: 384 DB functions; frontend direct (PostgREST); edge fn: agent-chat,ai-order,brains-sync,coverage-locate,fv-photo,headhunter,market-intel; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `email` | text | yes |  |  |
| 4 | `role` | text | no | 'salesperson'::text | salesperson / manager / admin / accountant / tech (technical only: no sales, customers or finance — Abdullah 2026-11-03) |
| 5 | `active` | boolean | no | true |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |
| 7 | `auth_user_id` | uuid | yes |  |  |
| 8 | `can_see_stock` | boolean | no | false |  |
| 9 | `can_manage_marketing` | boolean | no | false |  |
| 10 | `is_house_account` | boolean | no | false | Company/house portfolio (e.g. Key Accounts). Its customers are visible to management only. |
| 11 | `portfolio_salesperson_id` | uuid | yes |  | Operational portfolio this person works (e.g. a manager running the Key Accounts house account). Display only; never wid |
| 12 | `warehouse_scope` | text | yes |  |  |
| 13 | `hide_finance` | boolean | no | false | Finance lock (Abdullah 2026-11-02): true = this login never sees statements, profit/margins or cost prices |

## `public.sec_item_state`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `user_id, item_key`
- References: `user_id` → `auth.users` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `user_id` | uuid | no |  |  |
| 2 | `item_key` | text | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `hidden_until` | date | no |  |  |
| 5 | `created_at` | timestamp with time zone | no | now() |  |

## `public.sec_messages`

- Rows ≈ 26 · size 304 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `user_id` → `auth.users` (on delete c)
- Used by: 2 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `user_id` | uuid | no |  |  |
| 3 | `role` | text | no |  |  |
| 4 | `content` | text | no |  |  |
| 5 | `cards` | jsonb | yes |  |  |
| 6 | `tools_used` | _text[] | yes |  |  |
| 7 | `model` | text | yes |  |  |
| 8 | `input_tokens` | integer | yes |  |  |
| 9 | `output_tokens` | integer | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `request_id` | text | yes |  |  |
| 12 | `context` | jsonb | yes |  |  |
| 13 | `trace` | jsonb | yes |  |  |
| 14 | `latency_ms` | integer | yes |  |  |
| 15 | `feedback` | smallint | yes |  |  |
| 16 | `feedback_note` | text | yes |  |  |
| 17 | `feedback_at` | timestamp with time zone | yes |  |  |

## `public.sec_reminders`

- Rows ≈ 7 · size 112 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 1 · check constraints 6
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete n), `product_id` → `public.products` (on delete n), `user_id` → `auth.users` (on delete c)
- Used by: 6 DB functions; frontend direct (PostgREST); edge fn: secretary; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `user_id` | uuid | no |  |  |
| 3 | `title` | text | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `due_at` | timestamp with time zone | no |  |  |
| 6 | `status` | text | no | 'open'::text |  |
| 7 | `done_at` | timestamp with time zone | yes |  |  |
| 8 | `link_type` | text | yes |  |  |
| 9 | `link_id` | uuid | yes |  |  |
| 10 | `link_label` | text | yes |  |  |
| 11 | `customer_id` | uuid | yes |  |  |
| 12 | `product_id` | uuid | yes |  |  |
| 13 | `source` | text | no | 'manual'::text |  |
| 14 | `notified_at` | timestamp with time zone | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `updated_at` | timestamp with time zone | no | now() |  |
| 17 | `idem_key` | text | yes |  |  |

## `public.security_audit_log`

- Rows ≈ 1698 · size 1488 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor_uid` | uuid | yes | auth.uid() |  |
| 4 | `actor_salesperson_id` | uuid | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `entity` | text | no |  |  |
| 7 | `entity_id` | uuid | yes |  |  |
| 8 | `old_values` | jsonb | yes |  |  |
| 9 | `new_values` | jsonb | yes |  |  |

## `public.si_bundle_items`

- Rows ≈ 264 · size 120 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `bundle_id, product_id`
- References: `bundle_id` → `public.si_bundles` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 13 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `bundle_id` | uuid | no |  |  |
| 2 | `product_id` | uuid | no |  |  |
| 3 | `qty` | integer | no | 1 |  |
| 4 | `slot` | text | yes |  |  |
| 5 | `sort` | integer | no | 0 |  |

## `public.si_bundle_templates`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `code`
- Referenced by 1 tables: public.si_bundles
- Used by: 1 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `code` | text | no |  |  |
| 2 | `name_en` | text | no |  |  |
| 3 | `name_ar` | text | no |  |  |
| 4 | `season_codes` | _text[] | no | '{}'::text[] |  |
| 5 | `slots` | jsonb | no |  |  |
| 6 | `active` | boolean | no | true |  |

## `public.si_bundles`

- Rows ≈ 88 · size 344 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (code), (dedupe_key)
- References: `season_id` → `public.si_seasons` (on delete n), `template_code` → `public.si_bundle_templates` (on delete a)
- Referenced by 3 tables: private.si_bundle_pricing, public.si_bundle_items, public.si_tasks
- Used by: 17 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no | ('B-'::text // nextval('si_bundle_no_seq'::regclass)) |  |
| 3 | `name_en` | text | no |  |  |
| 4 | `name_ar` | text | no |  |  |
| 5 | `season_id` | uuid | yes |  |  |
| 6 | `template_code` | text | yes |  |  |
| 7 | `status` | text | no | 'draft'::text |  |
| 8 | `source` | text | no | 'ai_rule'::text |  |
| 9 | `rationale` | text | yes |  |  |
| 10 | `compat_status` | text | no | 'review_required'::text |  |
| 11 | `compat_checks` | jsonb | no | '[]'::jsonb |  |
| 12 | `launch_date` | date | yes |  |  |
| 13 | `content_deadline` | date | yes |  |  |
| 14 | `required_assets` | jsonb | no | '[]'::jsonb |  |
| 15 | `content` | jsonb | no | '{}'::jsonb |  |
| 16 | `confidence` | text | no | 'medium'::text |  |
| 17 | `dedupe_key` | text | yes |  |  |
| 18 | `stock_note` | text | yes |  |  |
| 19 | `decided_by` | text | yes |  |  |
| 20 | `decided_at` | timestamp with time zone | yes |  |  |
| 21 | `decision_note` | text | yes |  |  |
| 22 | `cr_campaign_id` | uuid | yes |  |  |
| 23 | `created_by` | text | yes |  |  |
| 24 | `created_at` | timestamp with time zone | no | now() |  |
| 25 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.si_compat_reviews`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `product_a, product_b`
- References: `product_a` → `public.products` (on delete a), `product_b` → `public.products` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `product_a` | uuid | no |  |  |
| 2 | `product_b` | uuid | no |  |  |
| 3 | `result` | text | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `source_url` | text | yes |  |  |
| 6 | `decided_by` | text | yes |  |  |
| 7 | `decided_at` | timestamp with time zone | no | now() |  |

## `public.si_finding_history`

- Rows ≈ 17 · size 80 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `finding_id` → `public.si_findings` (on delete c), `run_id` → `public.si_radar_runs` (on delete n)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `finding_id` | uuid | no |  |  |
| 3 | `run_id` | uuid | yes |  |  |
| 4 | `at` | timestamp with time zone | no | now() |  |
| 5 | `kind` | text | no |  |  |
| 6 | `actor` | text | yes |  |  |
| 7 | `changes` | jsonb | no | '{}'::jsonb |  |

## `public.si_findings`

- Rows ≈ 49 · size 432 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (dedupe_key)
- References: `match_product_id` → `public.products` (on delete n), `run_id` → `public.si_radar_runs` (on delete n)
- Referenced by 5 tables: private.cw_watch, private.si_finding_price, public.si_finding_history, public.si_opportunities, public.si_tasks
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `dedupe_key` | text | no |  |  |
| 3 | `product_name` | text | no |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `model` | text | yes |  |  |
| 6 | `category` | text | yes |  |  |
| 7 | `countries` | _text[] | no | '{}'::text[] |  |
| 8 | `competitor` | text | yes |  |  |
| 9 | `competitor_url` | text | yes |  |  |
| 10 | `official_url` | text | yes |  |  |
| 11 | `image_url` | text | yes |  |  |
| 12 | `launch_date` | date | yes |  |  |
| 13 | `social_links` | jsonb | no | '[]'::jsonb |  |
| 14 | `engagement` | jsonb | no | '[]'::jsonb |  |
| 15 | `key_features` | _text[] | no | '{}'::text[] |  |
| 16 | `seasonal_relevance` | text | yes |  |  |
| 17 | `why_it_matters` | text | yes |  |  |
| 18 | `saudi_potential` | text | yes |  |  |
| 19 | `own_brand_potential` | text | no | 'none'::text |  |
| 20 | `own_brand_brief` | jsonb | no | '{}'::jsonb |  |
| 21 | `suggested_action` | text | yes |  |  |
| 22 | `finding_types` | _text[] | no | '{}'::text[] |  |
| 23 | `evidence` | jsonb | no | '[]'::jsonb |  |
| 24 | `sources` | jsonb | no | '[]'::jsonb |  |
| 25 | `ratings` | jsonb | no | '{}'::jsonb |  |
| 26 | `confidence` | text | no | 'low'::text |  |
| 27 | `score` | integer | no | 0 |  |
| 28 | `score_breakdown` | jsonb | no | '[]'::jsonb |  |
| 29 | `match` | jsonb | no | '{}'::jsonb |  |
| 30 | `match_product_id` | uuid | yes |  |  |
| 31 | `season_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 32 | `status` | text | no | 'new'::text |  |
| 33 | `creative_reference` | boolean | no | false |  |
| 34 | `decided_by` | text | yes |  |  |
| 35 | `decided_at` | timestamp with time zone | yes |  |  |
| 36 | `decision_note` | text | yes |  |  |
| 37 | `first_seen` | timestamp with time zone | no | now() |  |
| 38 | `last_seen` | timestamp with time zone | no | now() |  |
| 39 | `last_checked` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 40 | `sig` | text | yes |  |  |
| 41 | `run_id` | uuid | yes |  |  |

## `public.si_opportunities`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `finding_id` → `public.si_findings` (on delete n), `season_id` → `public.si_seasons` (on delete n)
- Referenced by 2 tables: private.si_opportunity_finance, public.si_tasks
- Used by: 10 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `finding_id` | uuid | yes |  |  |
| 3 | `season_id` | uuid | yes |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `target_customer` | text | yes |  |  |
| 6 | `concept` | text | yes |  |  |
| 7 | `selling_features` | _text[] | no | '{}'::text[] |  |
| 8 | `differentiation` | _text[] | no | '{}'::text[] |  |
| 9 | `potential_suppliers` | jsonb | no | '[]'::jsonb |  |
| 10 | `seasonal_deadline` | date | yes |  |  |
| 11 | `timeline_note` | text | yes |  |  |
| 12 | `risks` | _text[] | no | '{}'::text[] |  |
| 13 | `sources` | jsonb | no | '[]'::jsonb |  |
| 14 | `next_step` | text | yes |  |  |
| 15 | `status` | text | no | 'management_review'::text |  |
| 16 | `decided_by` | text | yes |  |  |
| 17 | `decided_at` | timestamp with time zone | yes |  |  |
| 18 | `decision_note` | text | yes |  |  |
| 19 | `created_by` | text | yes |  |  |
| 20 | `created_at` | timestamp with time zone | no | now() |  |
| 21 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.si_radar_runs`

- Rows ≈ 42 · size 104 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `season_id` → `public.si_seasons` (on delete n)
- Referenced by 2 tables: public.si_finding_history, public.si_findings
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no | 'research'::text |  |
| 3 | `trigger` | text | no | 'schedule'::text |  |
| 4 | `season_id` | uuid | yes |  |  |
| 5 | `status` | text | no | 'running'::text |  |
| 6 | `started_at` | timestamp with time zone | no | now() |  |
| 7 | `finished_at` | timestamp with time zone | yes |  |  |
| 8 | `findings_new` | integer | no | 0 |  |
| 9 | `findings_updated` | integer | no | 0 |  |
| 10 | `dropped_unsourced` | integer | no | 0 |  |
| 11 | `queries` | _text[] | no | '{}'::text[] |  |
| 12 | `limitations` | _text[] | no | '{}'::text[] |  |
| 13 | `usage` | jsonb | no | '{}'::jsonb |  |
| 14 | `error` | text | yes |  |  |
| 15 | `started_by` | text | yes |  |  |

## `public.si_reports`

- Rows ≈ 4 · size 104 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (kind, period_from)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `period_from` | date | no |  |  |
| 4 | `period_to` | date | no |  |  |
| 5 | `body` | jsonb | no |  |  |
| 6 | `created_at` | timestamp with time zone | no | now() |  |

## `public.si_seasons`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 2, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 6
- Primary key: `id` · Unique: (code)
- Referenced by 4 tables: public.si_bundles, public.si_opportunities, public.si_radar_runs, public.si_tasks
- Used by: 20 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `code` | text | no |  |  |
| 3 | `name_ar` | text | no |  |  |
| 4 | `name_en` | text | no |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `markets` | _text[] | no | '{SA}'::text[] |  |
| 7 | `date_basis` | text | no |  |  |
| 8 | `next_start` | date | no |  |  |
| 9 | `next_end` | date | no |  |  |
| 10 | `peak_date` | date | yes |  |  |
| 11 | `date_confidence` | text | no | 'estimated'::text |  |
| 12 | `date_note` | text | yes |  |  |
| 13 | `lead_days` | integer | no | 90 |  |
| 14 | `dev_lead_days` | integer | no | 180 |  |
| 15 | `categories` | _text[] | no | '{}'::text[] |  |
| 16 | `research_focus` | text | yes |  |  |
| 17 | `active` | boolean | no | true |  |
| 18 | `updated_by` | text | yes |  |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.si_tasks`

- Rows ≈ 0 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (dedupe_key)
- References: `bundle_id` → `public.si_bundles` (on delete c), `finding_id` → `public.si_findings` (on delete c), `opportunity_id` → `public.si_opportunities` (on delete c), `season_id` → `public.si_seasons` (on delete n)
- Used by: 12 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `dedupe_key` | text | yes |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `detail` | text | yes |  |  |
| 6 | `assignee_role` | text | no |  |  |
| 7 | `season_id` | uuid | yes |  |  |
| 8 | `bundle_id` | uuid | yes |  |  |
| 9 | `finding_id` | uuid | yes |  |  |
| 10 | `opportunity_id` | uuid | yes |  |  |
| 11 | `product_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 12 | `cr_task_id` | uuid | yes |  |  |
| 13 | `priority` | text | no | 'normal'::text |  |
| 14 | `due_date` | date | yes |  |  |
| 15 | `status` | text | no | 'open'::text |  |
| 16 | `status_note` | text | yes |  |  |
| 17 | `created_by` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |
| 20 | `done_at` | timestamp with time zone | yes |  |  |
| 21 | `done_by` | text | yes |  |  |

## `public.sol_campaigns`

- Rows ≈ 5 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 9
- Primary key: `id`
- References: `created_by` → `public.salespeople` (on delete a), `featured_product` → `public.products` (on delete a)
- Referenced by 2 tables: public.sol_links, public.sol_requests
- Used by: 13 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `title` | text | yes |  |  |
| 4 | `intro` | text | yes |  |  |
| 5 | `cta` | text | yes |  |  |
| 6 | `theme` | text | no | 'techana'::text |  |
| 7 | `brand_logo` | text | yes |  |  |
| 8 | `banner_url` | text | yes |  |  |
| 9 | `featured_product` | uuid | yes |  |  |
| 10 | `sort_mode` | text | no | 'smart'::text |  |
| 11 | `product_order` | _uuid[] | no | '{}'::uuid[] |  |
| 12 | `filters` | jsonb | no | '{}'::jsonb |  |
| 13 | `recommendations` | boolean | no | true |  |
| 14 | `expires_at` | timestamp with time zone | yes |  |  |
| 15 | `archived` | boolean | no | false |  |
| 16 | `created_by` | uuid | yes |  |  |
| 17 | `created_by_name` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |
| 20 | `layout` | text | yes |  |  |
| 21 | `product_copy` | jsonb | yes |  |  |

## `public.sol_events`

- Rows ≈ 5 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `link_id` → `public.sol_links` (on delete c)
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `link_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `campaign_id` | uuid | no |  |  |
| 5 | `session_id` | text | yes |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `qty` | integer | yes |  |  |
| 9 | `is_bot` | boolean | no | false |  |
| 10 | `at` | timestamp with time zone | no | now() |  |

## `public.sol_links`

- Rows ≈ 3 · size 80 KB · RLS on · policies {'ALL': 1} · indexes 4 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (token_hash)
- References: `campaign_id` → `public.sol_campaigns` (on delete a), `created_by` → `public.salespeople` (on delete a), `customer_id` → `public.customers` (on delete a)
- Referenced by 5 tables: private.sol_alerts, private.sol_link_tokens, private.sol_verified, public.sol_events, public.sol_requests
- Used by: 17 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `campaign_id` | uuid | no |  |  |
| 4 | `token_hash` | bytea | no |  |  |
| 5 | `token_hint` | text | no |  |  |
| 6 | `status` | text | no | 'active'::text |  |
| 7 | `expires_at` | timestamp with time zone | yes |  |  |
| 8 | `batch_id` | uuid | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `created_by` | uuid | yes |  |  |
| 11 | `created_by_name` | text | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `updated_at` | timestamp with time zone | no | now() |  |
| 14 | `paused_at` | timestamp with time zone | yes |  |  |
| 15 | `revoked_at` | timestamp with time zone | yes |  |  |
| 16 | `revoked_by_name` | text | yes |  |  |
| 17 | `revoke_reason` | text | yes |  |  |
| 18 | `rotated_at` | timestamp with time zone | yes |  |  |
| 19 | `last_opened_at` | timestamp with time zone | yes |  |  |
| 20 | `opens` | integer | no | 0 |  |
| 21 | `last_request_at` | timestamp with time zone | yes |  |  |
| 22 | `show_prices` | boolean | no | false |  |

## `public.sol_requests`

- Rows ≈ 0 · size 104 KB · RLS on · policies {'ALL': 1} · indexes 6 · triggers 0 · check constraints 3
- Primary key: `id` · Unique: (link_id, idem_key), (ref)
- References: `campaign_id` → `public.sol_campaigns` (on delete a), `customer_id` → `public.customers` (on delete a), `decided_by` → `public.salespeople` (on delete a), `link_id` → `public.sol_links` (on delete a), `order_id` → `public.orders` (on delete a)
- Used by: 10 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `ref` | text | no |  |  |
| 3 | `link_id` | uuid | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `campaign_id` | uuid | no |  |  |
| 6 | `kind` | text | no |  |  |
| 7 | `status` | text | no |  |  |
| 8 | `verification` | text | no | 'none'::text |  |
| 9 | `lines` | jsonb | no |  |  |
| 10 | `units` | integer | no |  |  |
| 11 | `line_count` | integer | no |  |  |
| 12 | `note` | text | yes |  |  |
| 13 | `contact_name` | text | yes |  |  |
| 14 | `contact_phone` | text | yes |  |  |
| 15 | `order_id` | uuid | yes |  |  |
| 16 | `idem_key` | text | no |  |  |
| 17 | `session_id` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `decided_by` | uuid | yes |  |  |
| 20 | `decided_by_name` | text | yes |  |  |
| 21 | `decided_at` | timestamp with time zone | yes |  |  |
| 22 | `decline_reason` | text | yes |  |  |

## `public.sr_blocked_attempts`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `campaign_id` | uuid | yes |  |  |
| 4 | `url` | text | no |  |  |
| 5 | `reason` | text | no |  |  |
| 6 | `other_submission_id` | uuid | yes |  |  |
| 7 | `at` | timestamp with time zone | no | now() |  |

## `public.sr_campaigns`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 8
- Primary key: `id`
- Referenced by 3 tables: public.sr_missions, public.sr_points_ledger, public.sr_submissions
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title_ar` | text | no |  |  |
| 3 | `description` | text | yes |  |  |
| 4 | `kind` | text | no | 'standard'::text |  |
| 5 | `brand` | text | yes |  |  |
| 6 | `product_ids` | _uuid[] | yes |  |  |
| 7 | `category` | text | yes |  |  |
| 8 | `platforms` | _text[] | no | '{tiktok,instagram,snapchat,youtube,x,facebook}'::text[] |  |
| 9 | `reward_points` | integer | no |  |  |
| 10 | `task_text_ar` | text | no |  |  |
| 11 | `requirements_ar` | _text[] | no | '{}'::text[] |  |
| 12 | `starts_at` | timestamp with time zone | no | now() |  |
| 13 | `ends_at` | timestamp with time zone | no |  |  |
| 14 | `max_submissions_per_customer` | integer | no | 1 |  |
| 15 | `allow_same_content_across_missions` | boolean | no | false |  |
| 16 | `auto_approve` | boolean | no | false |  |
| 17 | `eligibility` | text | no | 'buyers_of_brand'::text |  |
| 18 | `eligible_customer_ids` | _uuid[] | no | '{}'::uuid[] |  |
| 19 | `status` | text | no | 'draft'::text |  |
| 20 | `created_by` | uuid | yes | auth.uid() |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |
| 22 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.sr_customer_links`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 1 · check constraints 0
- Primary key: `id` · Unique: (token_hash)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 12 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `token_hash` | bytea | no |  |  |
| 4 | `token_hint` | text | no |  |  |
| 5 | `expires_at` | timestamp with time zone | yes |  |  |
| 6 | `revoked_at` | timestamp with time zone | yes |  |  |
| 7 | `revoked_by` | uuid | yes |  |  |
| 8 | `last_used_at` | timestamp with time zone | yes |  |  |
| 9 | `use_count` | integer | no | 0 |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `public.sr_customer_socials`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (customer_id, platform, handle)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `platform` | text | no |  |  |
| 4 | `handle` | text | no |  |  |
| 5 | `verified` | boolean | no | false |  |
| 6 | `verified_by` | uuid | yes |  |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |

## `public.sr_missions`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (campaign_id, customer_id)
- References: `campaign_id` → `public.sr_campaigns` (on delete c), `customer_id` → `public.customers` (on delete a), `product_id` → `public.products` (on delete a)
- Referenced by 2 tables: public.sr_points_ledger, public.sr_submissions
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `campaign_id` | uuid | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `score` | numeric | no | 0 |  |
| 6 | `status` | text | no | 'available'::text |  |
| 7 | `created_at` | timestamp with time zone | no | now() |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.sr_points_ledger`

- Rows ≈ 0 · size 24 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 3 · check constraints 2
- Primary key: `id`
- References: `campaign_id` → `public.sr_campaigns` (on delete a), `customer_id` → `public.customers` (on delete a), `mission_id` → `public.sr_missions` (on delete a), `redemption_id` → `public.sr_redemptions` (on delete a), `submission_id` → `public.sr_submissions` (on delete a)
- Used by: 8 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `points` | integer | no |  |  |
| 4 | `reason_ar` | text | no |  |  |
| 5 | `campaign_id` | uuid | yes |  |  |
| 6 | `mission_id` | uuid | yes |  |  |
| 7 | `submission_id` | uuid | yes |  |  |
| 8 | `redemption_id` | uuid | yes |  |  |
| 9 | `status` | text | no |  |  |
| 10 | `created_by` | uuid | yes | auth.uid() |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |
| 12 | `expires_at` | timestamp with time zone | yes |  |  |

## `public.sr_redemption_events`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `redemption_id` → `public.sr_redemptions` (on delete c)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `redemption_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `note` | text | yes |  |  |
| 5 | `by_user` | uuid | yes | auth.uid() |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `public.sr_redemptions`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `reward_id` → `public.sr_rewards` (on delete a)
- Referenced by 2 tables: public.sr_points_ledger, public.sr_redemption_events
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `reward_id` | uuid | no |  |  |
| 4 | `points` | integer | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `status` | text | no | 'requested'::text |  |
| 7 | `decided_by` | uuid | yes |  |  |
| 8 | `decided_at` | timestamp with time zone | yes |  |  |
| 9 | `decision_note` | text | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |

## `public.sr_rewards`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 4
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Referenced by 1 tables: public.sr_redemptions
- Used by: 5 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title_ar` | text | no |  |  |
| 3 | `type` | text | no |  |  |
| 4 | `points_cost` | integer | no |  |  |
| 5 | `description` | text | yes |  |  |
| 6 | `terms` | text | yes |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `stock` | integer | yes |  |  |
| 9 | `per_customer_limit` | integer | yes |  |  |
| 10 | `active` | boolean | no | true |  |
| 11 | `valid_from` | date | yes |  |  |
| 12 | `valid_to` | date | yes |  |  |
| 13 | `created_by` | uuid | yes | auth.uid() |  |
| 14 | `created_at` | timestamp with time zone | no | now() |  |
| 15 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.sr_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `id`
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `points_expiry_days` | integer | yes |  |  |
| 3 | `recheck_days` | _int4[] | no | '{7,30}'::integer[] |  |
| 4 | `max_submissions_per_hour` | integer | no | 20 |  |
| 5 | `burst_window_minutes` | integer | no | 10 |  |
| 6 | `burst_count` | integer | no | 5 |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.sr_submission_events`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `submission_id` → `public.sr_submissions` (on delete c)
- Used by: 3 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `submission_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `data` | jsonb | yes |  |  |
| 5 | `by_user` | uuid | yes | auth.uid() |  |
| 6 | `at` | timestamp with time zone | no | now() |  |

## `public.sr_submissions`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 5 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (canonical_url)
- References: `campaign_id` → `public.sr_campaigns` (on delete a), `customer_id` → `public.customers` (on delete a), `mission_id` → `public.sr_missions` (on delete a)
- Referenced by 3 tables: private.sr_checks, public.sr_points_ledger, public.sr_submission_events
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `mission_id` | uuid | no |  |  |
| 3 | `campaign_id` | uuid | no |  |  |
| 4 | `customer_id` | uuid | no |  |  |
| 5 | `url` | text | no |  |  |
| 6 | `canonical_url` | text | no |  |  |
| 7 | `platform` | text | no |  |  |
| 8 | `platform_post_id` | text | yes |  |  |
| 9 | `author_handle` | text | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `validation` | jsonb | no | '{}'::jsonb |  |
| 12 | `verification_level` | text | no | 'needs_review'::text |  |
| 13 | `status` | text | no | 'pending_review'::text |  |
| 14 | `flags` | _text[] | no | '{}'::text[] |  |
| 15 | `submitted_via` | text | no | 'customer'::text |  |
| 16 | `submitted_by` | uuid | yes |  |  |
| 17 | `reviewer` | uuid | yes |  |  |
| 18 | `review_note` | text | yes |  |  |
| 19 | `reviewed_at` | timestamp with time zone | yes |  |  |
| 20 | `posted_at` | timestamp with time zone | yes |  |  |
| 21 | `created_at` | timestamp with time zone | no | now() |  |
| 22 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.statement_exports`

- Rows ≈ 435 · size 208 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 2 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `pdf_type` | text | no |  |  |
| 4 | `generated_by` | uuid | no | auth.uid() |  |
| 5 | `generated_at` | timestamp with time zone | no | now() |  |
| 6 | `statement_date` | date | no |  |  |
| 7 | `period_from` | date | yes |  |  |
| 8 | `period_to` | date | yes |  |  |
| 9 | `total_balance` | numeric | yes |  |  |
| 10 | `total_due` | numeric | yes |  |  |
| 11 | `total_overdue` | numeric | yes |  |  |
| 12 | `language` | text | no | 'ar'::text |  |
| 13 | `file_hash` | text | yes |  |  |
| 14 | `data_as_of` | date | yes |  |  |

## `public.supplier_claims`

- Rows ≈ 332 · size 344 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (claim_no)
- References: `case_id` → `public.mnt_cases` (on delete a), `fault_code` → `public.mnt_fault_codes` (on delete a), `product_id` → `public.products` (on delete a), `unit_id` → `public.mnt_units` (on delete a)
- Referenced by 2 tables: public.mnt_attachments, public.supplier_recoveries
- Used by: 21 DB functions; frontend direct (PostgREST); edge fn: agent-chat; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `claim_no` | text | no |  |  |
| 3 | `supplier` | text | no |  |  |
| 4 | `case_id` | uuid | no |  |  |
| 5 | `unit_id` | uuid | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `supplier_model` | text | yes |  |  |
| 8 | `serial` | text | yes |  |  |
| 9 | `barcode` | text | yes |  |  |
| 10 | `fault_code` | text | yes |  |  |
| 11 | `issue_description` | text | yes |  |  |
| 12 | `media_file` | text | yes |  |  |
| 13 | `media_link` | text | yes |  |  |
| 14 | `report_month` | date | no |  |  |
| 15 | `claim_date` | date | no | ((now() AT TIME ZONE 'Asia/Riyadh'::text))::date |  |
| 16 | `status` | text | no | 'potentially_eligible'::text |  |
| 17 | `physical_unit_present` | boolean | no | true |  |
| 18 | `report_id` | uuid | yes |  |  |
| 19 | `supplier_response` | text | yes |  |  |
| 20 | `response_at` | timestamp with time zone | yes |  |  |
| 21 | `recovery_type` | text | yes |  |  |
| 22 | `recovered_qty` | numeric | yes |  |  |
| 23 | `credit_amount` | numeric | yes |  |  |
| 24 | `recovered_at` | timestamp with time zone | yes |  |  |
| 25 | `is_historical` | boolean | no | false |  |
| 26 | `created_by` | uuid | yes |  |  |
| 27 | `created_at` | timestamp with time zone | no | now() |  |
| 28 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.supplier_model_mapping`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a)
- Used by: 6 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `supplier` | text | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `internal_sku` | text | yes |  |  |
| 5 | `supplier_model_name` | text | no |  |  |
| 6 | `supplier_model_code` | text | yes |  |  |
| 7 | `serialized` | boolean | no | true |  |
| 8 | `media_required` | boolean | no | true |  |
| 9 | `active` | boolean | no | true |  |
| 10 | `effective_from` | date | no | CURRENT_DATE |  |
| 11 | `effective_to` | date | yes |  |  |
| 12 | `created_at` | timestamp with time zone | no | now() |  |
| 13 | `created_by` | uuid | yes |  |  |

## `public.supplier_recoveries`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 1 · check constraints 2
- Primary key: `id`
- References: `claim_id` → `public.supplier_claims` (on delete a), `product_id` → `public.products` (on delete a)
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `claim_id` | uuid | no |  |  |
| 3 | `kind` | text | no |  |  |
| 4 | `qty` | numeric | yes |  |  |
| 5 | `amount` | numeric | yes |  |  |
| 6 | `product_id` | uuid | yes |  |  |
| 7 | `serials` | _text[] | yes |  |  |
| 8 | `received_into` | text | no | 'main_warehouse'::text |  |
| 9 | `reference` | text | yes |  |  |
| 10 | `recorded_by` | uuid | yes |  |  |
| 11 | `recorded_by_name` | text | yes |  |  |
| 12 | `recorded_at` | timestamp with time zone | no | now() |  |

## `public.supplier_reports`

- Rows ≈ 0 · size 104 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 2 · triggers 1 · check constraints 1
- Primary key: `id` · Unique: (supplier, period, version)
- Used by: 5 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `report_code` | text | no |  |  |
| 3 | `supplier` | text | no |  |  |
| 4 | `period` | date | no |  |  |
| 5 | `version` | integer | no |  |  |
| 6 | `generated_by` | uuid | yes |  |  |
| 7 | `generated_by_name` | text | yes |  |  |
| 8 | `generated_at` | timestamp with time zone | no | now() |  |
| 9 | `eligible_count` | integer | no |  |  |
| 10 | `row_count` | integer | no |  |  |
| 11 | `claim_ids` | _uuid[] | no |  |  |
| 12 | `rows` | jsonb | no |  |  |
| 13 | `checksum` | text | no |  |  |
| 14 | `file_path` | text | yes |  |  |
| 15 | `status` | text | no | 'generated'::text |  |
| 16 | `reconciled` | boolean | no | false |  |
| 17 | `change_reason` | text | yes |  |  |
| 18 | `approved_by` | uuid | yes |  |  |
| 19 | `diff` | jsonb | yes |  |  |
| 20 | `is_historical` | boolean | no | false |  |

## `public.supplier_scorecards`

- Rows ≈ 29 · size 96 KB · RLS on · policies {'SELECT': 1, 'ALL': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `supplier`
- Used by: 1 DB functions; edge fn: agent-chat; grant:authenticated
- Grants: authenticated: REFERENCES,SELECT,TRIGGER, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `supplier` | text | no |  |  |
| 2 | `basis` | text | no |  |  |
| 3 | `units_sold` | numeric | yes |  |  |
| 4 | `sales_value` | numeric | yes |  |  |
| 5 | `products_selling` | integer | yes |  |  |
| 6 | `cases` | integer | yes |  |  |
| 7 | `case_rate` | numeric | yes |  |  |
| 8 | `replacement_share` | numeric | yes |  |  |
| 9 | `claims_total` | integer | yes |  |  |
| 10 | `claims_open` | integer | yes |  |  |
| 11 | `claims_recovered` | integer | yes |  |  |
| 12 | `recovery_value` | numeric | yes |  |  |
| 13 | `quality_score` | integer | yes |  |  |
| 14 | `after_sales_score` | integer | yes |  |  |
| 15 | `delivery_score` | integer | yes |  |  |
| 16 | `commercial_score` | integer | yes |  |  |
| 17 | `overall_score` | integer | yes |  |  |
| 18 | `health` | text | no |  |  |
| 19 | `best_models` | jsonb | yes |  |  |
| 20 | `worst_models` | jsonb | yes |  |  |
| 21 | `data_gaps` | _text[] | yes |  |  |
| 22 | `is_current` | boolean | no | true |  |
| 23 | `computed_at` | timestamp with time zone | no | now() |  |

## `public.task_activity`

- Rows ≈ 12 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `task_id` → `public.tasks` (on delete c)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `actor_kind` | text | no | 'system'::text |  |
| 4 | `actor_id` | uuid | yes |  |  |
| 5 | `actor_name` | text | no | ''::text |  |
| 6 | `action` | text | no |  |  |
| 7 | `detail` | jsonb | no | '{}'::jsonb |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.task_activity_legacy`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'INSERT': 1, 'SELECT': 1, 'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `actor_id` → `public.salespeople` (on delete a), `task_id` → `public.tasks` (on delete c)
- Used by: server-side only
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `actor_id` | uuid | yes |  |  |
| 4 | `action` | text | no |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `created_at` | timestamp with time zone | yes | now() |  |

## `public.task_attachments`

- Rows ≈ 4 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (path)
- References: `task_id` → `public.tasks` (on delete c)
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `path` | text | no |  |  |
| 4 | `name` | text | no |  |  |
| 5 | `mime` | text | yes |  |  |
| 6 | `size_bytes` | bigint | yes |  |  |
| 7 | `uploaded_by_name` | text | yes |  |  |
| 8 | `uploaded_sp` | uuid | yes |  |  |
| 9 | `uploaded_staff` | uuid | yes |  |  |
| 10 | `removed_at` | timestamp with time zone | yes |  |  |
| 11 | `created_at` | timestamp with time zone | no | now() |  |

## `public.task_checklist`

- Rows ≈ 9 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `task_id` → `public.tasks` (on delete c)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `body` | text | no |  |  |
| 4 | `done` | boolean | no | false |  |
| 5 | `done_at` | timestamp with time zone | yes |  |  |
| 6 | `done_by_name` | text | yes |  |  |
| 7 | `position` | double precision | no | 0 |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.task_lists`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- References: `owner_sp` → `public.salespeople` (on delete a), `owner_staff` → `public.ops_staff` (on delete a)
- Referenced by 1 tables: public.tasks
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `owner_sp` | uuid | yes |  |  |
| 3 | `owner_staff` | uuid | yes |  |  |
| 4 | `name` | text | no |  |  |
| 5 | `base_status` | text | no | 'new'::text |  |
| 6 | `position` | double precision | no | 0 |  |
| 7 | `archived_at` | timestamp with time zone | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.task_messages`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 29 · size 112 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `task_id` → `public.tasks` (on delete c)
- Used by: 14 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `author_kind` | text | no |  |  |
| 4 | `author_id` | uuid | yes |  |  |
| 5 | `author_name` | text | no | ''::text |  |
| 6 | `kind` | text | no | 'note'::text |  |
| 7 | `body` | text | no | ''::text |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.task_prefs`

- Rows ≈ 1 · size 56 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 1
- Primary key: `id` · Unique: (person_sp), (person_staff)
- References: `person_sp` → `public.salespeople` (on delete a), `person_staff` → `public.ops_staff` (on delete a)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `person_sp` | uuid | yes |  |  |
| 3 | `person_staff` | uuid | yes |  |  |
| 4 | `daily_brief` | boolean | no | false |  |
| 5 | `brief_time` | time without time zone | no | '08:00:00'::time without time zone |  |
| 6 | `last_brief_on` | date | yes |  |  |
| 7 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.task_recurrences`

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 5
- Primary key: `id`
- References: `assignee_sp` → `public.salespeople` (on delete a), `assignee_staff` → `public.ops_staff` (on delete a), `created_by_sp` → `public.salespeople` (on delete a), `created_by_staff` → `public.ops_staff` (on delete a)
- Referenced by 1 tables: public.tasks
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `freq` | text | no |  |  |
| 3 | `interval_days` | integer | yes |  |  |
| 4 | `weekdays` | _int4[] | no | '{}'::integer[] |  |
| 5 | `month_day` | integer | yes |  |  |
| 6 | `due_time` | time without time zone | yes |  |  |
| 7 | `starts_on` | date | no |  |  |
| 8 | `ends_on` | date | yes |  |  |
| 9 | `next_on` | date | yes |  |  |
| 10 | `active` | boolean | no | true |  |
| 11 | `template` | jsonb | no | '{}'::jsonb |  |
| 12 | `assignee_sp` | uuid | yes |  |  |
| 13 | `assignee_staff` | uuid | yes |  |  |
| 14 | `created_by_sp` | uuid | yes |  |  |
| 15 | `created_by_staff` | uuid | yes |  |  |
| 16 | `last_task_id` | uuid | yes |  |  |
| 17 | `created_at` | timestamp with time zone | no | now() |  |
| 18 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.task_reminders`

- Rows ≈ 4 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 0 · check constraints 5
- Primary key: `id`
- References: `recipient_sp` → `public.salespeople` (on delete a), `recipient_staff` → `public.ops_staff` (on delete a), `task_id` → `public.tasks` (on delete c)
- Used by: 9 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `task_id` | uuid | no |  |  |
| 3 | `recipient_sp` | uuid | yes |  |  |
| 4 | `recipient_staff` | uuid | yes |  |  |
| 5 | `kind` | text | no |  |  |
| 6 | `offset_min` | integer | yes |  |  |
| 7 | `remind_at` | timestamp with time zone | yes |  |  |
| 8 | `state` | text | no | 'scheduled'::text |  |
| 9 | `sent_at` | timestamp with time zone | yes |  |  |
| 10 | `attempts` | integer | no | 0 |  |
| 11 | `last_error` | text | yes |  |  |
| 12 | `created_by_name` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |

## `public.task_templates`

- Rows ≈ 1 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `owner_sp` → `public.salespeople` (on delete a), `owner_staff` → `public.ops_staff` (on delete a)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `name` | text | no |  |  |
| 3 | `body` | jsonb | no | '{}'::jsonb |  |
| 4 | `owner_sp` | uuid | yes |  |  |
| 5 | `owner_staff` | uuid | yes |  |  |
| 6 | `shared` | boolean | no | false |  |
| 7 | `archived_at` | timestamp with time zone | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |

## `public.tasks`

- Rows ≈ 313 · size 584 KB · RLS on · policies {'UPDATE': 1, 'INSERT': 1, 'SELECT': 1, 'ALL': 1} · indexes 17 · triggers 5 · check constraints 8
- Primary key: `id`
- References: `assigned_by` → `public.salespeople` (on delete a), `assigned_staff_id` → `public.ops_staff` (on delete a), `assigned_to` → `public.salespeople` (on delete a), `assignee_customer_id` → `public.customers` (on delete a), `assignee_partner_user_id` → `public.partner_users` (on delete a), `board_list_id` → `public.task_lists` (on delete n), `created_by_staff_id` → `public.ops_staff` (on delete a), `customer_id` → `public.customers` (on delete a), `order_id` → `public.orders` (on delete a), `parent_id` → `public.tasks` (on delete a), `product_id` → `public.products` (on delete a), `recurrence_id` → `public.task_recurrences` (on delete n)
- Referenced by 8 tables: private.cdq_rep_tasks, public.task_activity, public.task_activity_legacy, public.task_attachments, public.task_checklist, public.task_messages, public.task_reminders, public.tasks
- Used by: 57 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: DELETE,INSERT,SELECT,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `instructions` | text | yes |  |  |
| 4 | `assigned_by` | uuid | yes |  |  |
| 5 | `assigned_to` | uuid | yes |  |  |
| 6 | `priority` | text | no | 'normal'::text |  |
| 7 | `category` | text | yes |  |  |
| 8 | `due_at` | timestamp with time zone | yes |  |  |
| 9 | `status` | text | no | 'new'::text |  |
| 10 | `customer_id` | uuid | yes |  |  |
| 11 | `product_id` | uuid | yes |  |  |
| 12 | `order_id` | uuid | yes |  |  |
| 13 | `target_value` | numeric | yes |  |  |
| 14 | `result_note` | text | yes |  |  |
| 15 | `original_due_at` | timestamp with time zone | yes |  |  |
| 16 | `postponement_requested_at` | timestamp with time zone | yes |  |  |
| 17 | `created_at` | timestamp with time zone | yes | now() |  |
| 18 | `updated_at` | timestamp with time zone | yes | now() |  |
| 19 | `auto_kind` | text | yes |  |  |
| 20 | `assigned_staff_id` | uuid | yes |  |  |
| 21 | `assignee_customer_id` | uuid | yes |  |  |
| 22 | `assignee_partner_user_id` | uuid | yes |  |  |
| 23 | `answer_type` | text | yes |  |  |
| 24 | `answer` | text | yes |  |  |
| 25 | `answered_at` | timestamp with time zone | yes |  |  |
| 26 | `viewed_at` | timestamp with time zone | yes |  |  |
| 27 | `source` | text | yes |  |  |
| 28 | `source_note` | text | yes |  |  |
| 29 | `reminded_at` | timestamp with time zone | yes |  |  |
| 30 | `remind_count` | integer | no | 0 |  |
| 31 | `ref_no` | bigint | yes |  |  |
| 32 | `created_by_staff_id` | uuid | yes |  |  |
| 33 | `board_list_id` | uuid | yes |  |  |
| 34 | `position` | double precision | yes |  |  |
| 35 | `due_has_time` | boolean | yes |  |  |
| 36 | `waiting_kind` | text | yes |  |  |
| 37 | `waiting_on` | text | yes |  |  |
| 38 | `follow_up_at` | timestamp with time zone | yes |  |  |
| 39 | `visibility` | text | no | 'team'::text |  |
| 40 | `department` | text | yes |  |  |
| 41 | `tags` | _text[] | no | '{}'::text[] |  |
| 42 | `pinned_at` | timestamp with time zone | yes |  |  |
| 43 | `archived_at` | timestamp with time zone | yes |  |  |
| 44 | `completed_at` | timestamp with time zone | yes |  |  |
| 45 | `completed_by_name` | text | yes |  |  |
| 46 | `recurrence_id` | uuid | yes |  |  |
| 47 | `occurrence_date` | date | yes |  |  |
| 48 | `parent_id` | uuid | yes |  |  |
| 49 | `link_kind` | text | yes |  |  |
| 50 | `link_ref` | text | yes |  |  |
| 51 | `link_label` | text | yes |  |  |
| 52 | `assign_notify_at` | timestamp with time zone | yes |  |  |
| 53 | `overdue_notified_at` | timestamp with time zone | yes |  |  |

## `public.voice_orders`

> Audit of voice orders: audio (where allowed), transcript, AI interpretation, final confirmed items, changes, user, time. Orders themselves live in orders/order_items only.

- Rows ≈ 0 · size 168 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 5 · triggers 1 · check constraints 3
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `order_id` → `public.orders` (on delete a), `partner_user_id` → `public.partner_users` (on delete a), `token_id` → `public.partner_portal_tokens` (on delete a)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `created_at` | timestamp with time zone | no | now() |  |
| 3 | `channel` | text | no |  |  |
| 4 | `customer_id` | uuid | yes |  |  |
| 5 | `actor_user_id` | uuid | yes |  |  |
| 6 | `token_id` | uuid | yes |  |  |
| 7 | `partner_user_id` | uuid | yes |  |  |
| 8 | `is_preview` | boolean | no | false |  |
| 9 | `audio_path` | text | yes |  |  |
| 10 | `audio_mime` | text | yes |  |  |
| 11 | `audio_seconds` | numeric | yes |  |  |
| 12 | `stt_source` | text | no |  |  |
| 13 | `transcript` | text | no |  |  |
| 14 | `interpretation` | jsonb | no | '{}'::jsonb |  |
| 15 | `model` | text | yes |  |  |
| 16 | `latency_ms` | integer | yes |  |  |
| 17 | `status` | text | no | 'interpreted'::text |  |
| 18 | `confirmed_at` | timestamp with time zone | yes |  |  |
| 19 | `confirmed_lines` | jsonb | yes |  |  |
| 20 | `changes` | jsonb | yes |  |  |
| 21 | `order_id` | uuid | yes |  |  |
| 22 | `error` | text | yes |  |  |

## `public.wa_broadcasts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 3
- Primary key: `id`
- Used by: 2 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `title` | text | no |  |  |
| 3 | `body` | text | no |  |  |
| 4 | `segment` | jsonb | no | '{}'::jsonb |  |
| 5 | `status` | text | no | 'draft'::text |  |
| 6 | `audience_count` | integer | yes |  |  |
| 7 | `reachable_count` | integer | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `created_by_name` | text | yes |  |  |
| 10 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.wa_contact_prefs`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 1 · check constraints 0
- Primary key: `customer_id`
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `customer_id` | uuid | no |  |  |
| 2 | `opted_out` | boolean | no | false |  |
| 3 | `opted_out_at` | timestamp with time zone | yes |  |  |
| 4 | `paused_until` | date | yes |  |  |
| 5 | `note` | text | yes |  |  |
| 6 | `updated_at` | timestamp with time zone | no | now() |  |
| 7 | `updated_by_name` | text | yes |  |  |
| 8 | `included` | boolean | no | false |  |

## `public.wa_customer_contacts`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 3 · triggers 1 · check constraints 2
- Primary key: `id` · Unique: (customer_id, phone)
- References: `customer_id` → `public.customers` (on delete a)
- Used by: 8 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `customer_id` | uuid | no |  |  |
| 3 | `name` | text | yes |  |  |
| 4 | `phone` | text | no |  |  |
| 5 | `role` | text | no |  |  |
| 6 | `gets_statements` | boolean | no | false |  |
| 7 | `gets_offers` | boolean | no | false |  |
| 8 | `note` | text | yes |  |  |
| 9 | `created_at` | timestamp with time zone | no | now() |  |
| 10 | `created_by_name` | text | yes |  |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_by_name` | text | yes |  |  |

## `public.wa_number_tasks`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1} · indexes 2 · triggers 0 · check constraints 0
- Primary key: `id` · Unique: (salesperson_id, due_date)
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `salesperson_id` | uuid | no |  |  |
| 3 | `title` | text | no |  |  |
| 4 | `due_date` | date | no |  |  |
| 5 | `assigned_by_name` | text | yes |  |  |
| 6 | `total_start` | integer | yes |  |  |
| 7 | `missing_start` | integer | yes |  |  |
| 8 | `created_at` | timestamp with time zone | no | now() |  |
| 9 | `done_at` | timestamp with time zone | yes |  |  |

## `public.wa_outbox`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 5195 · size 4368 KB · RLS on · policies {'ALL': 1} · indexes 5 · triggers 2 · check constraints 1
- Primary key: `id` · Unique: (customer_id, plan_date, stage)
- References: `approval_id` → `public.ai_approvals` (on delete a), `customer_id` → `public.customers` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 6 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `plan_date` | date | no |  |  |
| 3 | `customer_id` | uuid | no |  |  |
| 4 | `salesperson_id` | uuid | yes |  |  |
| 5 | `stage` | text | no |  |  |
| 6 | `template_key` | text | yes |  |  |
| 7 | `phone` | text | yes |  |  |
| 8 | `body` | text | yes |  |  |
| 9 | `attach` | text | yes |  |  |
| 10 | `balance` | numeric | yes |  |  |
| 11 | `overdue` | numeric | yes |  |  |
| 12 | `status` | text | no |  |  |
| 13 | `skip_reason` | text | yes |  |  |
| 14 | `provider_id` | text | yes |  |  |
| 15 | `created_at` | timestamp with time zone | no | now() |  |
| 16 | `recipients` | jsonb | yes |  |  |
| 17 | `approval_id` | uuid | yes |  |  |
| 18 | `error` | text | yes |  |  |

## `public.wa_rep_profiles`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 16 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 1
- Primary key: `salesperson_id`
- References: `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 5 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `salesperson_id` | uuid | no |  |  |
| 2 | `display_name` | text | no |  |  |
| 3 | `updated_at` | timestamp with time zone | no | now() |  |
| 4 | `updated_by_name` | text | yes |  |  |

## `public.wa_rules`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 2
- Primary key: `stage`
- Referenced by 1 tables: public.wa_templates
- Used by: 4 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `stage` | text | no |  |  |
| 2 | `label` | text | no |  |  |
| 3 | `min_days` | integer | yes |  |  |
| 4 | `max_days` | integer | yes |  |  |
| 5 | `repeat_days` | integer | no |  |  |
| 6 | `active` | boolean | no | true |  |
| 7 | `sort` | integer | no | 0 |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |
| 9 | `updated_by_name` | text | yes |  |  |

## `public.wa_settings`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 6
- Primary key: `id`
- Used by: 8 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | integer | no | 1 |  |
| 2 | `sending_enabled` | boolean | no | false |  |
| 3 | `provider` | text | yes |  |  |
| 4 | `sender_phone` | text | yes |  |  |
| 5 | `business_name` | text | no | 'تقانة'::text |  |
| 6 | `portal_url` | text | no | 'techana.io/p'::text |  |
| 7 | `send_hour` | integer | no | 10 |  |
| 8 | `min_amount` | numeric | no | 50 |  |
| 9 | `customer_cooldown_days` | integer | no | 3 |  |
| 10 | `skip_fridays` | boolean | no | true |  |
| 11 | `updated_at` | timestamp with time zone | no | now() |  |
| 12 | `updated_by_name` | text | yes |  |  |
| 13 | `held_rep_ids` | _uuid[] | no | '{}'::uuid[] |  |

## `public.wa_templates`

> Server-side only: RLS on with no policy, so browsers (anon/authenticated) get nothing. Read and written by SECURITY DEFINER functions, jobs or edge functions (service role). Reviewed 2026-10-17.

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1} · indexes 1 · triggers 0 · check constraints 5
- Primary key: `key`
- References: `stage` → `public.wa_rules` (on delete a)
- Used by: 3 DB functions
- Grants: service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `stage` | text | yes |  |  |
| 4 | `title` | text | no |  |  |
| 5 | `body` | text | no |  |  |
| 6 | `attach` | text | no | 'none'::text |  |
| 7 | `active` | boolean | no | true |  |
| 8 | `updated_at` | timestamp with time zone | no | now() |  |
| 9 | `updated_by_name` | text | yes |  |  |

## `public.wh_checks`

- Rows ≈ 296 · size 472 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 9 · triggers 0 · check constraints 10
- Primary key: `id` · Unique: (check_no), (idempotency_key), (submit_key)
- References: `parent_id` → `public.wh_checks` (on delete a), `product_id` → `public.products` (on delete a), `run_id` → `private.cc_runs` (on delete a)
- Referenced by 5 tables: private.cc_lines, private.ma_scans, public.wh_checks, public.wh_discrepancies
- Used by: 40 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `check_no` | text | no | ((('CK-'::text // to_char((now() AT TIME ZONE 'Asia/Riyadh': |  |
| 3 | `kind` | text | no |  |  |
| 4 | `product_id` | uuid | no |  |  |
| 5 | `barcode` | text | yes |  |  |
| 6 | `warehouse` | text | no | 'RIYADH'::text |  |
| 7 | `shots` | _text[] | no | '{}'::text[] |  |
| 8 | `instructions` | text | yes |  |  |
| 9 | `priority` | text | no | 'normal'::text |  |
| 10 | `due_at` | timestamp with time zone | yes |  |  |
| 11 | `parent_id` | uuid | yes |  |  |
| 12 | `status` | text | no | 'open'::text |  |
| 13 | `requested_by` | uuid | yes | auth.uid() |  |
| 14 | `requested_label` | text | yes |  |  |
| 15 | `requested_at` | timestamp with time zone | no | now() |  |
| 16 | `started_at` | timestamp with time zone | yes |  |  |
| 17 | `started_label` | text | yes |  |  |
| 18 | `submitted_at` | timestamp with time zone | yes |  |  |
| 19 | `submitted_by` | uuid | yes |  |  |
| 20 | `submitted_label` | text | yes |  |  |
| 21 | `physical_qty` | numeric | yes |  |  |
| 22 | `system_qty` | numeric | yes |  |  |
| 23 | `system_qty_date` | date | yes |  |  |
| 24 | `diff` | numeric | yes |  |  |
| 25 | `submit_note` | text | yes |  |  |
| 26 | `cancelled_at` | timestamp with time zone | yes |  |  |
| 27 | `cancel_reason` | text | yes |  |  |
| 28 | `idempotency_key` | text | yes |  |  |
| 29 | `submit_key` | text | yes |  |  |
| 30 | `task_type` | text | yes |  |  |
| 31 | `run_id` | uuid | yes |  |  |
| 32 | `attempt` | integer | no | 1 |  |
| 33 | `abc` | text | yes |  |  |
| 34 | `score` | numeric | yes |  |  |
| 35 | `reasons` | jsonb | yes |  |  |
| 36 | `evidence` | text | yes |  |  |

## `public.wh_custody_events`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 3 · triggers 0 · check constraints 0
- Primary key: `id`
- References: `order_id` → `public.orders` (on delete n), `return_id` → `public.wh_returns` (on delete n), `return_item_id` → `public.wh_return_items` (on delete n), `task_id` → `public.logistics_tasks` (on delete n)
- Used by: 6 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `order_id` | uuid | yes |  |  |
| 4 | `return_id` | uuid | yes |  |  |
| 5 | `return_item_id` | uuid | yes |  |  |
| 6 | `task_id` | uuid | yes |  |  |
| 7 | `request_id` | uuid | yes |  |  |
| 8 | `product_id` | uuid | yes |  |  |
| 9 | `from_party` | text | no |  |  |
| 10 | `to_party` | text | no |  |  |
| 11 | `by_user` | uuid | yes | auth.uid() |  |
| 12 | `by_label` | text | yes |  |  |
| 13 | `qty` | integer | yes |  |  |
| 14 | `packages` | integer | yes |  |  |
| 15 | `note` | text | yes |  |  |

## `public.wh_discrepancies`

- Rows ≈ 0 · size 80 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 4 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (check_id)
- References: `check_id` → `public.wh_checks` (on delete a), `product_id` → `public.products` (on delete a), `recount_check_id` → `public.wh_checks` (on delete a)
- Used by: 16 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `check_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | no |  |  |
| 4 | `warehouse` | text | no |  |  |
| 5 | `system_qty` | numeric | no |  |  |
| 6 | `system_qty_date` | date | yes |  |  |
| 7 | `physical_qty` | numeric | no |  |  |
| 8 | `diff` | numeric | no |  |  |
| 9 | `repeat_count` | integer | no | 1 |  |
| 10 | `status` | text | no | 'open'::text |  |
| 11 | `counted_by` | uuid | yes |  |  |
| 12 | `counted_label` | text | yes |  |  |
| 13 | `created_at` | timestamp with time zone | no | now() |  |
| 14 | `decided_by` | uuid | yes |  |  |
| 15 | `decided_label` | text | yes |  |  |
| 16 | `decided_at` | timestamp with time zone | yes |  |  |
| 17 | `decision_note` | text | yes |  |  |
| 18 | `recount_check_id` | uuid | yes |  |  |
| 19 | `posted_by` | uuid | yes |  |  |
| 20 | `posted_label` | text | yes |  |  |
| 21 | `posted_at` | timestamp with time zone | yes |  |  |
| 22 | `erp_ref` | text | yes |  |  |
| 23 | `evidence` | text | yes |  |  |

## `public.wh_events`

- Rows ≈ 39 · size 168 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 7 · triggers 0 · check constraints 0
- Primary key: `id`
- Used by: 14 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no | nextval('wh_events_id_seq'::regclass) |  |
| 2 | `at` | timestamp with time zone | no | now() |  |
| 3 | `actor` | uuid | yes | auth.uid() |  |
| 4 | `actor_label` | text | yes |  |  |
| 5 | `action` | text | no |  |  |
| 6 | `order_id` | uuid | yes |  |  |
| 7 | `return_id` | uuid | yes |  |  |
| 8 | `return_item_id` | uuid | yes |  |  |
| 9 | `issue_id` | uuid | yes |  |  |
| 10 | `task_id` | uuid | yes |  |  |
| 11 | `product_id` | uuid | yes |  |  |
| 12 | `barcode` | text | yes |  |  |
| 13 | `qty` | numeric | yes |  |  |
| 14 | `note` | text | yes |  |  |
| 15 | `data` | jsonb | yes |  |  |
| 16 | `check_id` | uuid | yes |  |  |
| 17 | `material_id` | uuid | yes |  |  |
| 18 | `mat_request_id` | uuid | yes |  |  |
| 19 | `discrepancy_id` | uuid | yes |  |  |

## `public.wh_files`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id` · Unique: (idempotency_key)
- Used by: 10 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `entity` | text | no |  |  |
| 3 | `entity_id` | uuid | no |  |  |
| 4 | `kind` | text | no |  |  |
| 5 | `file_path` | text | no |  |  |
| 6 | `mime` | text | yes |  |  |
| 7 | `note` | text | yes |  |  |
| 8 | `uploaded_by` | uuid | yes | auth.uid() |  |
| 9 | `uploaded_label` | text | yes |  |  |
| 10 | `uploaded_at` | timestamp with time zone | no | now() |  |
| 11 | `idempotency_key` | text | yes |  |  |

## `public.wh_issues`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 3 · triggers 0 · check constraints 2
- Primary key: `id`
- References: `order_id` → `public.orders` (on delete n), `product_id` → `public.products` (on delete a), `return_id` → `public.wh_returns` (on delete n), `task_id` → `public.logistics_tasks` (on delete n)
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `kind` | text | no |  |  |
| 3 | `reason` | text | yes |  |  |
| 4 | `order_id` | uuid | yes |  |  |
| 5 | `return_id` | uuid | yes |  |  |
| 6 | `task_id` | uuid | yes |  |  |
| 7 | `product_id` | uuid | yes |  |  |
| 8 | `barcode` | text | yes |  |  |
| 9 | `qty` | numeric | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `status` | text | no | 'open'::text |  |
| 12 | `resolution` | text | yes |  |  |
| 13 | `resolution_note` | text | yes |  |  |
| 14 | `reported_by` | uuid | yes | auth.uid() |  |
| 15 | `reported_label` | text | yes |  |  |
| 16 | `reported_at` | timestamp with time zone | no | now() |  |
| 17 | `resolved_by` | uuid | yes |  |  |
| 18 | `resolved_label` | text | yes |  |  |
| 19 | `resolved_at` | timestamp with time zone | yes |  |  |
| 20 | `check_id` | uuid | yes |  |  |
| 21 | `material_id` | uuid | yes |  |  |
| 22 | `mat_request_id` | uuid | yes |  |  |

## `public.wh_material_moves`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 3 · triggers 1 · check constraints 3
- Primary key: `id` · Unique: (idempotency_key)
- References: `customer_id` → `public.customers` (on delete a), `material_id` → `public.wh_materials` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 9 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | bigint | no |  |  |
| 2 | `material_id` | uuid | no |  |  |
| 3 | `qty` | integer | no |  |  |
| 4 | `move_type` | text | no |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `location_text` | text | yes |  |  |
| 7 | `salesperson_id` | uuid | yes |  |  |
| 8 | `request_id` | uuid | yes |  |  |
| 9 | `note` | text | yes |  |  |
| 10 | `by_user` | uuid | yes | auth.uid() |  |
| 11 | `by_label` | text | yes |  |  |
| 12 | `at` | timestamp with time zone | no | now() |  |
| 13 | `idempotency_key` | text | yes |  |  |

## `public.wh_material_requests`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 5 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (idempotency_key), (req_no)
- References: `customer_id` → `public.customers` (on delete a), `material_id` → `public.wh_materials` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `req_no` | text | no | ((('MR-'::text // to_char((now() AT TIME ZONE 'Asia/Riyadh': |  |
| 3 | `material_id` | uuid | no |  |  |
| 4 | `qty` | integer | no |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `store_text` | text | yes |  |  |
| 7 | `salesperson_id` | uuid | yes |  |  |
| 8 | `needed_by` | date | yes |  |  |
| 9 | `notes` | text | yes |  |  |
| 10 | `status` | text | no | 'requested'::text |  |
| 11 | `handover_method` | text | yes |  |  |
| 12 | `handed_to` | text | yes |  |  |
| 13 | `courier` | text | yes |  |  |
| 14 | `tracking_no` | text | yes |  |  |
| 15 | `requested_by` | uuid | yes | auth.uid() |  |
| 16 | `requested_label` | text | yes |  |  |
| 17 | `requested_at` | timestamp with time zone | no | now() |  |
| 18 | `prep_at` | timestamp with time zone | yes |  |  |
| 19 | `prep_label` | text | yes |  |  |
| 20 | `ready_at` | timestamp with time zone | yes |  |  |
| 21 | `ready_label` | text | yes |  |  |
| 22 | `handed_at` | timestamp with time zone | yes |  |  |
| 23 | `handed_label` | text | yes |  |  |
| 24 | `cancelled_at` | timestamp with time zone | yes |  |  |
| 25 | `cancelled_label` | text | yes |  |  |
| 26 | `cancel_reason` | text | yes |  |  |
| 27 | `idempotency_key` | text | yes |  |  |
| 28 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.wh_materials`

- Rows ≈ 0 · size 48 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 2 · triggers 0 · check constraints 4
- Primary key: `id` · Unique: (mat_no)
- Referenced by 2 tables: public.wh_material_moves, public.wh_material_requests
- Used by: 15 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `mat_no` | text | no | ('TMM-'::text // lpad((nextval('wh_material_seq'::regclass)) |  |
| 3 | `name` | text | no |  |  |
| 4 | `brand` | text | yes |  |  |
| 5 | `category` | text | yes |  |  |
| 6 | `description` | text | yes |  |  |
| 7 | `size` | text | yes |  |  |
| 8 | `dimensions` | text | yes |  |  |
| 9 | `color` | text | yes |  |  |
| 10 | `location` | text | yes |  |  |
| 11 | `notes` | text | yes |  |  |
| 12 | `photo_path` | text | no |  |  |
| 13 | `min_qty` | integer | yes |  |  |
| 14 | `warehouse` | text | no | 'RIYADH'::text |  |
| 15 | `active` | boolean | no | true |  |
| 16 | `created_by` | uuid | yes | auth.uid() |  |
| 17 | `created_label` | text | yes |  |  |
| 18 | `created_at` | timestamp with time zone | no | now() |  |
| 19 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.wh_order_lines`

- Rows ≈ 0 · size 96 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 3 · triggers 1 · check constraints 4
- Primary key: `id` · Unique: (order_item_id)
- References: `order_id` → `public.orders` (on delete c), `order_item_id` → `public.order_items` (on delete c), `product_id` → `public.products` (on delete a)
- Used by: 19 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `order_id` | uuid | no |  |  |
| 3 | `order_item_id` | uuid | no |  |  |
| 4 | `product_id` | uuid | yes |  |  |
| 5 | `qty_required` | numeric | no |  |  |
| 6 | `qty_prepared` | numeric | no | 0 |  |
| 7 | `short_qty` | numeric | no | 0 |  |
| 8 | `short_reason` | text | yes |  |  |
| 9 | `updated_at` | timestamp with time zone | no | now() |  |

## `public.wh_return_items`

- Rows ≈ 0 · size 64 KB · RLS on · policies {'ALL': 1, 'SELECT': 2} · indexes 3 · triggers 1 · check constraints 4
- Primary key: `id`
- References: `product_id` → `public.products` (on delete a), `return_id` → `public.wh_returns` (on delete c)
- Referenced by 2 tables: public.custody_events, public.wh_custody_events
- Used by: 11 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `return_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `barcode` | text | yes |  |  |
| 5 | `qty` | integer | no |  |  |
| 6 | `condition` | text | no |  |  |
| 7 | `destination` | text | no |  |  |
| 8 | `state` | text | no | 'pending'::text |  |
| 9 | `note` | text | yes |  |  |
| 10 | `added_by` | uuid | yes | auth.uid() |  |
| 11 | `added_label` | text | yes |  |  |
| 12 | `added_at` | timestamp with time zone | no | now() |  |
| 13 | `decided_by` | uuid | yes |  |  |
| 14 | `decided_label` | text | yes |  |  |
| 15 | `decided_at` | timestamp with time zone | yes |  |  |
| 16 | `mnt_accepted_by` | uuid | yes |  |  |
| 17 | `mnt_accepted_label` | text | yes |  |  |
| 18 | `mnt_accepted_at` | timestamp with time zone | yes |  |  |

## `public.wh_returns`

- Rows ≈ 0 · size 96 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 5 · triggers 3 · check constraints 2
- Primary key: `id` · Unique: (return_no)
- References: `customer_id` → `public.customers` (on delete a), `logistics_task_id` → `public.logistics_tasks` (on delete n), `order_id` → `public.orders` (on delete n), `request_id` → `public.mnt_requests` (on delete n)
- Referenced by 6 tables: public.custody_events, public.partner_buyback_requests, public.partner_return_requests, public.wh_custody_events, public.wh_issues, public.wh_return_items
- Used by: 27 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `return_no` | text | no | ((('RT-'::text // to_char((now() AT TIME ZONE 'Asia/Riyadh': |  |
| 3 | `customer_id` | uuid | yes |  |  |
| 4 | `customer_name` | text | yes |  |  |
| 5 | `source` | text | no | 'customer'::text |  |
| 6 | `status` | text | no | 'expected'::text |  |
| 7 | `logistics_task_id` | uuid | yes |  |  |
| 8 | `request_id` | uuid | yes |  |  |
| 9 | `order_id` | uuid | yes |  |  |
| 10 | `invoice_no` | text | yes |  |  |
| 11 | `expected_qty` | integer | yes |  |  |
| 12 | `expected_note` | text | yes |  |  |
| 13 | `note` | text | yes |  |  |
| 14 | `created_by` | uuid | yes | auth.uid() |  |
| 15 | `created_label` | text | yes |  |  |
| 16 | `created_at` | timestamp with time zone | no | now() |  |
| 17 | `received_by` | uuid | yes |  |  |
| 18 | `received_label` | text | yes |  |  |
| 19 | `received_at` | timestamp with time zone | yes |  |  |
| 20 | `updated_at` | timestamp with time zone | no | now() |  |
| 21 | `display_invoice_no` | text | yes |  |  |
| 22 | `warehouse` | text | no | 'RIYADH'::text |  |

## `public.wh_settings`

- Rows ≈ 0 · size 32 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 1 · triggers 0 · check constraints 0
- Primary key: `key`
- Used by: 4 DB functions; grant:authenticated
- Grants: authenticated: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `key` | text | no |  |  |
| 2 | `value` | numeric | no |  |  |
| 3 | `label` | text | yes |  |  |
| 4 | `updated_at` | timestamp with time zone | no | now() |  |
| 5 | `updated_by` | uuid | yes |  |  |

## `public.wh_transfer_edits`

- Rows ≈ 219 · size 440 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 2 · triggers 0 · check constraints 1
- Primary key: `id`
- References: `transfer_id` → `public.wh_transfers` (on delete a)
- Used by: 3 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `transfer_id` | uuid | no |  |  |
| 3 | `action` | text | no |  |  |
| 4 | `before_value` | jsonb | no |  |  |
| 5 | `after_value` | jsonb | no |  |  |
| 6 | `reason` | text | yes |  |  |
| 7 | `actor` | uuid | yes |  |  |
| 8 | `actor_label` | text | yes |  |  |
| 9 | `actor_role` | text | yes |  |  |
| 10 | `at` | timestamp with time zone | no | now() |  |

## `public.wh_transfer_items`

- Rows ≈ 228 · size 120 KB · RLS on · policies {'ALL': 1, 'SELECT': 2} · indexes 2 · triggers 2 · check constraints 4
- Primary key: `id`
- References: `case_id` → `public.mnt_cases` (on delete a), `product_id` → `public.products` (on delete a), `transfer_id` → `public.wh_transfers` (on delete a)
- Used by: 10 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `transfer_id` | uuid | no |  |  |
| 3 | `product_id` | uuid | yes |  |  |
| 4 | `pool` | text | no | 'official'::text |  |
| 5 | `qty_requested` | numeric | no |  |  |
| 6 | `qty_sent` | numeric | yes |  |  |
| 7 | `qty_received` | numeric | yes |  |  |
| 8 | `serials_sent` | _text[] | yes |  |  |
| 9 | `serials_received` | _text[] | yes |  |  |
| 10 | `note` | text | yes |  |  |
| 11 | `barcode` | text | yes |  |  |
| 12 | `case_id` | uuid | yes |  | Replacement unit requested automatically for this maintenance case (release 20270402090000); null = ordinary stock reque |
| 13 | `item_name` | text | yes |  | Item not in the product list (spare part …), typed by maintenance; set only when product_id is null (release 20270404090 |

## `public.wh_transfers`

- Rows ≈ 228 · size 184 KB · RLS on · policies {'ALL': 1, 'SELECT': 2} · indexes 2 · triggers 2 · check constraints 1
- Primary key: `id` · Unique: (transfer_no)
- Referenced by 3 tables: public.mnt_variances, public.wh_transfer_edits, public.wh_transfer_items
- Used by: 12 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | uuid | no | gen_random_uuid() |  |
| 2 | `transfer_no` | text | no |  |  |
| 3 | `from_warehouse` | text | no | 'MAIN-RIYADH'::text |  |
| 4 | `to_warehouse` | text | no | 'MAINTENANCE'::text |  |
| 5 | `status` | text | no | 'requested'::text |  |
| 6 | `requested_by` | uuid | yes |  |  |
| 7 | `requested_by_name` | text | yes |  |  |
| 8 | `requested_at` | timestamp with time zone | no | now() |  |
| 9 | `prepared_by` | uuid | yes |  |  |
| 10 | `prepared_at` | timestamp with time zone | yes |  |  |
| 11 | `dispatched_by` | uuid | yes |  |  |
| 12 | `dispatched_at` | timestamp with time zone | yes |  |  |
| 13 | `received_by` | uuid | yes |  |  |
| 14 | `received_at` | timestamp with time zone | yes |  |  |
| 15 | `reconciled_by` | uuid | yes |  |  |
| 16 | `reconciled_at` | timestamp with time zone | yes |  |  |
| 17 | `notes` | text | yes |  |  |

## `public.work_records`

- Rows ≈ 282 · size 512 KB · RLS on · policies {'ALL': 1, 'SELECT': 1} · indexes 5 · triggers 2 · check constraints 3
- Primary key: `id`
- References: `customer_id` → `public.customers` (on delete a), `ops_staff_id` → `public.ops_staff` (on delete a), `salesperson_id` → `public.salespeople` (on delete a)
- Used by: 3 DB functions; frontend direct (PostgREST); grant:authenticated
- Grants: authenticated: SELECT, service_role: DELETE,INSERT,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE

| # | Column | Type | Null | Default | Comment |
|---:|---|---|---|---|---|
| 1 | `id` | text | no |  |  |
| 2 | `kind` | text | no |  |  |
| 3 | `salesperson_id` | uuid | yes |  |  |
| 4 | `ops_staff_id` | uuid | yes |  |  |
| 5 | `customer_id` | uuid | yes |  |  |
| 6 | `status` | text | yes |  |  |
| 7 | `audience` | _uuid[] | no | '{}'::uuid[] |  |
| 8 | `doc` | jsonb | no |  |  |
| 9 | `created_by` | uuid | yes |  |  |
| 10 | `created_at` | timestamp with time zone | no | now() |  |
| 11 | `updated_by` | uuid | yes |  |  |
| 12 | `updated_at` | timestamp with time zone | no | now() |  |
