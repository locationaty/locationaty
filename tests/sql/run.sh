#!/usr/bin/env bash
# Section 05 database tests: loads every setup file on a throwaway local Postgres 16 (with a small
# Supabase stand-in), then runs the legal/compliance tests. Usage: bash tests/sql/run.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"; PORT="${PG_PORT:-5505}"
# Postgres refuses to run as root: run the server as the postgres user when needed.
AS=(); if [ "$(id -u)" = 0 ]; then AS=(runuser -u postgres --); fi
DATA="$(mktemp -d)"; chmod 755 "$DATA"; [ ${#AS[@]} -gt 0 ] && chown postgres "$DATA"
trap '"${AS[@]}" "$BIN/pg_ctl" -D "$DATA/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"' EXIT
"${AS[@]}" "$BIN/initdb" -D "$DATA/db" -U postgres -A trust >/dev/null
"${AS[@]}" "$BIN/pg_ctl" -D "$DATA/db" -o "-p $PORT -k $DATA -c listen_addresses=''" -l "$DATA/log" start -w >/dev/null
export PGHOST="$DATA" PGPORT="$PORT" PGUSER=postgres PGDATABASE=postgres
PSQL=(psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc)
"${PSQL[@]}" -f "$HERE/supabase_stub.sql" >/dev/null
# Same order as SETUP_LIVE.md, then hardening, then section 05.
FILES=(schema talent_crew hardening staff sourcing publishing outreach calendar projects notifications addons messages reliability location_bookings bookings
       performance checkins field inspections agreements invoices payouts section04 performance legal supplier_portal performance)
for f in "${FILES[@]}"; do
  [ -f "$ROOT/supabase/$f.sql" ] || { echo "skip $f.sql (not in this branch)"; continue; }
  "${PSQL[@]}" -f "$ROOT/supabase/$f.sql" >/dev/null 2>"$DATA/err.txt" || { echo "FAILED loading $f.sql"; cat "$DATA/err.txt"; exit 1; }
done
echo "Loaded all setup files."
# legal.sql must be safe to run again.
"${PSQL[@]}" -f "$ROOT/supabase/legal.sql" >/dev/null 2>"$DATA/err.txt" || { echo "FAILED re-running legal.sql"; cat "$DATA/err.txt"; exit 1; }
"${PSQL[@]}" -f "$HERE/legal_test.sql" >/dev/null   # results print as notices: "ok - ..."
