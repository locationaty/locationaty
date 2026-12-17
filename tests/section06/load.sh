#!/bin/bash
# Build a fresh test database "oc06" on a LOCAL Postgres 16 (never Supabase) and load every SQL
# file in SETUP_LIVE order. EXTRA_SQL=" " loads the files as they were before section 06.
set -e
R=$(cd "$(dirname "$0")/../.." && pwd)
P="psql -h ${PGHOST_TEST:-/tmp/pg06} -p ${PGPORT_TEST:-5606} -U postgres -v ON_ERROR_STOP=1 -q"
$P -d postgres -c "drop database if exists oc06" -c "create database oc06"
$P -d oc06 -f "$(dirname "$0")/supabase-stub.sql"
for f in schema talent_crew hardening staff sourcing publishing outreach calendar projects notifications addons messages reliability location_bookings bookings performance checkins field inspections agreements invoices payouts ${EXTRA_SQL-section04 finance_audit job_runs} performance; do
  $P -d oc06 -f "$R/supabase/$f.sql" >/dev/null || { echo "FAILED in $f.sql"; exit 1; }
done
echo "database built"
