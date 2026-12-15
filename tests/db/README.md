# Database security tests (local Supabase stand-in)

Runs every `supabase/*.sql` file against a throwaway local PostgreSQL 16 cluster that imitates
the parts of Supabase the files use, then checks row level security and function permissions
as each kind of user. Nothing here connects to the real Supabase project.

## Run

```bash
bash tests/db/run.sh          # from the repo root; about 5 seconds
```

Needs PostgreSQL 16 binaries in `/usr/lib/postgresql/16/bin` (override with `PGBIN=`), `psql` and
Node.js. The first run installs the `pg` package into `tests/db/node_modules`. As root, the server
runs as the `postgres` OS user. Each run makes a new cluster in `/tmp` and deletes it afterwards
(`KEEP_DB=1` keeps it and prints how to connect). Exit code: 0 when everything passes, 1 when a
file fails to load, the re-run changes something, or any test FAILs.

Other options: `SQL_FILES="schema.sql staff.sql …"` loads only those files in that order (for
example exactly the steps in SETUP_LIVE.md); `DB_URL=postgres://…` reuses a fresh local database
that already has `supabase_stub.sql` loaded.

## What it does

1. `supabase_stub.sql`: roles `anon`, `authenticated`, `service_role`; Supabase's default
   privileges on schema `public` (anon and authenticated get ALL on new tables, views and
   sequences and EXECUTE on new functions); `auth.users`, `auth.identities`, `auth.uid()`,
   `auth.role()`, `auth.jwt()`; `pgcrypto` in schema `extensions`; `storage.buckets`,
   `storage.objects` (RLS on) and `storage.foldername()`.
2. Loads the project files in this order: schema, talent_crew, hardening, demo_accounts, staff,
   sourcing, publishing, outreach, calendar, projects, notifications, addons, messages, reliability
   (SETUP_LIVE.md order, plus the three files it doesn't list, where their own headers place them).
3. Loads them all a second time and compares a catalog fingerprint (`snapshot.sql`: tables, RLS
   flags, grants, views, policies, functions and their grants, triggers, constraints, indexes,
   seed rows, settings, buckets).
4. `rls.mjs`: seeds an admin, suppliers A and B (with listings, requests, jobs, add-ons, messages,
   calendar entries, photos), a staff member, a plain signed-up user, a demo supplier with no login
   and a paused supplier, then runs every check in its own rolled-back transaction, acting as each
   user the way PostgREST does (`SET ROLE` + `request.jwt.claim(s)`):
   - a matrix of every public table: rows visible to anon / plain user / supplier A / staff / admin,
     and whether anon / plain user / supplier A can insert a copy of someone else's row;
   - a matrix of every public view, including whether anon can UPDATE or DELETE through it;
   - every SECURITY DEFINER function with EXECUTE for anon / authenticated, and calls that prove
     the risky ones;
   - OC-103 cross-account isolation, guards, storage folders, staff-only modules;
   - OC-104 vendor sign-up rules, admin/staff self-promotion, column limits;
   - OC-107 updated_at and audit records;
   - OC-108 request rate limits, size limits, request preparation.
5. Loads every file a third time on the seeded database and checks no row or setting changed.

## Limits of the stand-in

- No GoTrue (sign-up, sessions, email confirmation) and no PostgREST. "Acting as" a user is
  `SET ROLE anon|authenticated` plus the JWT claim settings, which is what PostgREST does per
  request; what the REST API exposes is approximated by direct SQL as those roles. PostgREST can
  send SELECT / INSERT / UPDATE / DELETE / RPC, but not TRUNCATE.
- The project SQL is loaded as the cluster superuser. On Supabase it runs as `postgres`, which owns
  the tables. Either way, views without `security_invoker` run as their owner and skip RLS on the
  tables they read (checked separately with a non-superuser owner: same result).
- Supabase's default privileges are copied as they were documented when this was written. If the
  live project has changed them, the view and function findings depend on the live grants; check
  with `has_table_privilege('anon', 'public.public_vendors', 'UPDATE')` and
  `has_function_privilege('anon', 'public.answer_addon(text,numeric)', 'EXECUTE')`.
- The storage API (file size and MIME limits, `owner` set from the token) is not run: only the
  policies on `storage.objects` are tested.
- pg_cron is absent; `notifications.sql` checks for it and skips scheduling.
