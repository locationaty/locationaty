#!/bin/bash
# Section 06 database checks (OC-601, 602, 603, 605, 606, 607) on a local Postgres 16.
# Start one first, e.g. initdb -D /tmp/pg06data -A trust -U postgres &&
#   pg_ctl -D /tmp/pg06data -o "-p 5606 -k /tmp/pg06 -c listen_addresses=" start
# then: bash tests/section06/run.sh
cd "$(dirname "$0")"
bash load.sh 2>&1 | grep -v NOTICE | tail -1
psql -h ${PGHOST_TEST:-/tmp/pg06} -p ${PGPORT_TEST:-5606} -U postgres -d oc06 -q -v ON_ERROR_STOP=1 -f seed.sql
bash checks.sh
