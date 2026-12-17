#!/usr/bin/env bash
# Builds a fresh local copy of the database from supabase/*.sql (in the order SETUP_LIVE.md gives)
# on a plain Postgres, then runs the section 04 checks (OC-401 to OC-408) in tests/supplier-portal/test_*.sql tests/section04/test_*.sql. Each test file raises an
# error (and this script fails) if a rule doesn't hold.
#   PGHOST/PGPORT/PGUSER point at any local Postgres 15+ you can create databases on.
#   DB=oc_supplier_portal (default) is dropped and recreated each run. Never point this at Supabase.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="${DB:-oc_supplier_portal}"
psql -v ON_ERROR_STOP=1 -qX -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
run() { psql -v ON_ERROR_STOP=1 -qX -d "$DB" -f "$1" >/dev/null 2>"/tmp/oc_sp_err" || { echo "FAILED: $1"; cat /tmp/oc_sp_err; exit 1; }; }
run tests/section04/supabase_shim.sql
for f in schema talent_crew hardening staff sourcing publishing outreach calendar projects notifications addons messages \
         reliability location_bookings bookings performance checkins field inspections agreements invoices payouts performance; do
  [ -f "supabase/$f.sql" ] && run "supabase/$f.sql"
done
run supabase/section04.sql
# Files that come after it in SETUP_LIVE.md, when they are in this checkout; supplier_portal.sql runs after legal.sql.
for f in finance_audit job_runs legal; do
  [ -f "supabase/$f.sql" ] && run "supabase/$f.sql"
done
run supabase/supplier_portal.sql
for f in section01 performance; do
  [ -f "supabase/$f.sql" ] && run "supabase/$f.sql"
done
echo "database built"
[ -n "${BUILD_ONLY:-}" ] && exit 0
status=0
for t in tests/supplier-portal/test_*.sql tests/section04/test_*.sql; do
  [ -f "$t" ] || continue
  # Each check file gets its own fresh copy of the built database.
  psql -v ON_ERROR_STOP=1 -qX -d postgres -c "drop database if exists ${DB}_run" -c "create database ${DB}_run template $DB" >/dev/null
  if psql -v ON_ERROR_STOP=1 -qX -d "${DB}_run" -f "$t" 2>/tmp/oc_sp_err | sed 's/^/  /'; then echo "PASS $t"; else echo "FAIL $t"; cat /tmp/oc_sp_err; status=1; fi
done
exit $status
