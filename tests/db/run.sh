#!/usr/bin/env bash
# Local Supabase stand-in + database security tests.
#   bash tests/db/run.sh
# Creates a throwaway PostgreSQL 16 cluster, loads supabase_stub.sql, loads every supabase/*.sql
# file in the documented order, loads them all a second time ("safe to run again"), then runs
# rls.mjs. Exits non-zero if a file fails to load, the second load changes the schema, or any
# test fails.
#
# Environment:
#   DB_URL=postgres://...   reuse an existing *throwaway* database instead of creating a cluster
#                           (it must already have supabase_stub.sql loaded or be empty).
#   KEEP_DB=1               leave the temporary cluster running and print how to connect.
#   PGBIN=/path             PostgreSQL binaries (default /usr/lib/postgresql/16/bin).
#   SQL_FILES="x.sql y.sql" load only these supabase/ files, in this order.
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SQL_DIR="$ROOT/supabase"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"

# Order: SETUP_LIVE.md (schema → staff → sourcing → publishing → outreach → calendar → projects →
# notifications → addons → messages → reliability) plus the three files it doesn't mention, placed
# where their own headers say: talent_crew.sql and hardening.sql after schema.sql, demo_accounts.sql
# after schema.sql (README).
# Stage 3 (staging): performance → checkins → field → inspections → agreements → invoices → payouts →
# performance again (SETUP_LIVE.md step 5). Files that aren't in this checkout are skipped.
FILES=(schema.sql talent_crew.sql hardening.sql demo_accounts.sql staff.sql sourcing.sql publishing.sql
       outreach.sql calendar.sql projects.sql notifications.sql addons.sql messages.sql reliability.sql
       location_bookings.sql bookings.sql
       performance.sql checkins.sql field.sql inspections.sql agreements.sql invoices.sql payouts.sql performance.sql
       section04.sql finance_audit.sql job_runs.sql legal.sql supplier_portal.sql section01.sql)
# SQL_FILES="a.sql b.sql" overrides the list (e.g. to try exactly the steps SETUP_LIVE.md lists).
if [[ -n "${SQL_FILES:-}" ]]; then read -r -a FILES <<<"$SQL_FILES"; fi

fail=0
note() { printf '%s\n' "$*"; }

# Refuse anything that looks like a hosted database.
if [[ -n "${DB_URL:-}" ]] && [[ "$DB_URL" =~ supabase\.(co|com|net) ]]; then
  echo "Refusing to run against a hosted Supabase database: $DB_URL" >&2; exit 2
fi

TMP=""
cleanup() {
  if [[ -n "$TMP" && -d "$TMP" ]]; then
    if [[ "${KEEP_DB:-}" == "1" ]]; then
      note "KEEP_DB=1: cluster left running. Connect: psql '$DB_URL'"
      note "Stop it:  $AS_PG $PGBIN/pg_ctl -D $TMP/data stop -m fast && rm -rf $TMP"
    else
      $AS_PG "$PGBIN/pg_ctl" -D "$TMP/data" stop -m fast >/dev/null 2>&1 || true
      rm -rf "$TMP"
    fi
  fi
}
trap cleanup EXIT

AS_PG=""
if [[ -z "${DB_URL:-}" ]]; then
  TMP="$(mktemp -d /tmp/locationaty-pg.XXXXXX)"
  if [[ "$(id -u)" == "0" ]]; then
    # postgres refuses to run as root: run the server as the "postgres" OS user.
    id postgres >/dev/null 2>&1 || useradd --system --no-create-home postgres
    chown postgres "$TMP"
    AS_PG="runuser -u postgres --"
  fi
  PORT="$(node -e 'const s=require("net").createServer();s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
  $AS_PG "$PGBIN/initdb" -D "$TMP/data" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >"$TMP/initdb.log" 2>&1 \
    || { cat "$TMP/initdb.log"; exit 2; }
  $AS_PG "$PGBIN/pg_ctl" -D "$TMP/data" -l "$TMP/server.log" -w \
    -o "-p $PORT -k $TMP -c listen_addresses=127.0.0.1 -c fsync=off -c timezone=UTC" start >/dev/null \
    || { cat "$TMP/server.log"; exit 2; }
  DB_URL="postgres://postgres@127.0.0.1:$PORT/postgres"
  note "Temporary cluster: $DB_URL ($TMP)"
fi
export DB_URL

PSQL=(psql -X -q -v ON_ERROR_STOP=1 --no-psqlrc -d "$DB_URL")

note "== Loading supabase_stub.sql"
if ! "${PSQL[@]}" -f "$HERE/supabase_stub.sql" >/dev/null 2>"$HERE/.stub.err"; then
  cat "$HERE/.stub.err"; rm -f "$HERE/.stub.err"; exit 2
fi
rm -f "$HERE/.stub.err"

load_all() {
  local pass="$1" f out
  note "== Load pass $pass"
  for f in "${FILES[@]}"; do
    [[ -f "$SQL_DIR/$f" ]] || { note "  SKIP  $f (not in this checkout)"; continue; }
    if out="$("${PSQL[@]}" -f "$SQL_DIR/$f" 2>&1 >/dev/null)"; then
      note "  OK    $f"
      [[ -n "$out" ]] && printf '%s\n' "$out" | grep -v '^psql:.*NOTICE' | sed 's/^/          /'
    else
      note "  FAIL  $f"
      printf '%s\n' "$out" | sed 's/^/          /'
      fail=1
    fi
  done
}

load_all 1
"${PSQL[@]}" -f "$HERE/snapshot.sql" >"/tmp/locationaty-snap1.$$" 2>&1
load_all 2
"${PSQL[@]}" -f "$HERE/snapshot.sql" >"/tmp/locationaty-snap2.$$" 2>&1

note "== Second load vs first load (catalog + seed rows)"
if diff -u "/tmp/locationaty-snap1.$$" "/tmp/locationaty-snap2.$$" >"/tmp/locationaty-snapdiff.$$"; then
  note "  PASS  running every file again changed nothing ($(wc -l <"/tmp/locationaty-snap1.$$") catalog lines compared)"
else
  note "  FAIL  running the files again changed the database:"
  sed 's/^/          /' "/tmp/locationaty-snapdiff.$$"
  fail=1
fi
rm -f "/tmp/locationaty-snap1.$$" "/tmp/locationaty-snap2.$$" "/tmp/locationaty-snapdiff.$$"

note "== Row level security and permission tests (rls.mjs)"
if [[ ! -d "$HERE/node_modules/pg" ]]; then
  (cd "$HERE" && npm install --no-audit --no-fund --silent) || { echo "npm install failed" >&2; exit 2; }
fi
node "$HERE/rls.mjs" || fail=1

# Third load on a database that now holds data (the seed rls.mjs committed): files must still
# run, and must not change or remove existing rows.
ROWCOUNTS="select string_agg(c.relname || '=' || (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %s', c.oid::regclass), false, true, '')))[1]::text, E'\n' order by c.relname)
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'auth', 'storage') and c.relkind = 'r';
  select 'settings ' || data::text from public.settings;
  select 'vendors ' || md5(string_agg(to_jsonb(v)::text, '' order by id)) from public.vendors v;
  select 'items ' || md5(string_agg(to_jsonb(i)::text, '' order by id)) from public.items i;"
"${PSQL[@]}" -At -c "$ROWCOUNTS" >"/tmp/locationaty-rows1.$$" 2>&1
load_all "3 (database with data)"
"${PSQL[@]}" -At -c "$ROWCOUNTS" >"/tmp/locationaty-rows2.$$" 2>&1
note "== Third load vs data before it"
if diff -u "/tmp/locationaty-rows1.$$" "/tmp/locationaty-rows2.$$" >"/tmp/locationaty-rowdiff.$$"; then
  note "  PASS  running every file on a database with data kept every row and the settings as they were"
else
  note "  FAIL  running the files on a database with data changed rows:"
  sed 's/^/          /' "/tmp/locationaty-rowdiff.$$"
  fail=1
fi
rm -f "/tmp/locationaty-rows1.$$" "/tmp/locationaty-rows2.$$" "/tmp/locationaty-rowdiff.$$"

if [[ "$fail" == "0" ]]; then note "== RESULT: PASS"; else note "== RESULT: FAIL"; fi
exit "$fail"
