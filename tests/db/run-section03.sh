#!/usr/bin/env bash
# Database tests on a plain local Postgres (no Supabase needed).
#   PGHOST=/tmp/pg PGPORT=5432 PGUSER=postgres tests/db/run-section03.sh
# Creates a fresh database, loads the Supabase stand-in and every supabase/*.sql file in the
# SETUP_LIVE.md order, then runs tests/db/test_section03.sql. A failed check stops with an error.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="${TEST_DB:-oc_test_$$}"
P=(psql -X -q -v ON_ERROR_STOP=1)
"${P[@]}" -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
trap '"${P[@]}" -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true' EXIT
export PGOPTIONS="--client-min-messages=warning"
"${P[@]}" -d "$DB" -f tests/db/section03-stub.sql >/dev/null
# Stage 3 files (staging branch) load after stage 2 when they exist.
for f in schema talent_crew hardening staff sourcing publishing outreach calendar projects notifications addons messages reliability location_bookings bookings \
         performance checkins field inspections agreements invoices payouts section04 supplier_portal performance; do
  [ -f "supabase/$f.sql" ] || continue
  "${P[@]}" -d "$DB" -f "supabase/$f.sql" >/dev/null
done
status=0
for t in tests/db/test_section03.sql; do
  echo "== $t"
  PGOPTIONS="--client-min-messages=notice" "${P[@]}" -d "$DB" -f "$t" 2>&1 | sed -n 's/^psql:[^:]*:[0-9]*: NOTICE:  //p; /ERROR/p' || status=1
done
exit $status
