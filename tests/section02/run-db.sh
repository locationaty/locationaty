#!/usr/bin/env bash
# Builds a fresh test database and runs the section 02 database checks.
# Needs a local Postgres you can reach with PGHOST/PGPORT/PGUSER. Never point it at the live Supabase.
set -euo pipefail
cd "$(dirname "$0")"
DB="${1:-locationaty_s02}"
./load.sh "$DB" >/dev/null
PGOPTIONS='--client-min-messages=warning' psql -q -X -d "$DB" -v ON_ERROR_STOP=1 -f db.sql >/dev/null
psql -X -A -t -F ' | ' -d "$DB" -c "select case when ok then 'PASS' else 'FAIL' end, id, name, coalesce(detail,'') from tests.results order by n"
FAILED=$(psql -X -A -t -d "$DB" -c "select count(*) from tests.results where not ok")
TOTAL=$(psql -X -A -t -d "$DB" -c "select count(*) from tests.results")
echo "$((TOTAL-FAILED)) of $TOTAL database checks passed"
[ "$FAILED" = "0" ]
