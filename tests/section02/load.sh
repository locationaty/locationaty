#!/usr/bin/env bash
# Build a fresh local database from supabase/*.sql in the order SETUP_LIVE.md gives, on a plain
# PostgreSQL with tests/section02/supabase_stub.sql standing in for Supabase's auth and storage.
# Usage: PGHOST=… PGPORT=… PGUSER=postgres tests/section02/load.sh [dbname]
set -euo pipefail
DB="${1:-locationaty_s02}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export PGOPTIONS="${PGOPTIONS:--c client_min_messages=warning}"
psql -X -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB"
run() { psql -X -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1" >/dev/null; }
run "$ROOT/tests/section02/supabase_stub.sql"
for f in schema talent_crew hardening staff sourcing publishing outreach calendar projects notifications addons messages reliability \
         location_bookings performance checkins field inspections agreements invoices payouts performance; do
  if [ -f "$ROOT/supabase/$f.sql" ]; then run "$ROOT/supabase/$f.sql"; fi
done
# Every location file says it is safe to run again: run them a second time to prove it.
for f in staff sourcing publishing outreach calendar projects location_bookings performance; do if [ -f "$ROOT/supabase/$f.sql" ]; then run "$ROOT/supabase/$f.sql"; fi; done
echo "loaded $DB"
