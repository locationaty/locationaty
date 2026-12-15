# Tiny check helpers for psql. Each call is its own transaction (autocommit).
PSQL="psql -h ${PGHOST_TEST:-/tmp/pg06} -p ${PGPORT_TEST:-5606} -U postgres -d oc06 -X -q -At -v ON_ERROR_STOP=1"
ADMIN=00000000-0000-0000-0000-00000000000a
STAFF=00000000-0000-0000-0000-00000000000b
SUP1=00000000-0000-0000-0000-000000000001
SUP2=00000000-0000-0000-0000-000000000002
STAFF2=00000000-0000-0000-0000-00000000000c
PASS=0; FAILN=0
as_() { local who=$1; shift; local pre="set test.uid = '$who'; set role authenticated;"; [ "$who" = anon ] && pre="set test.uid = ''; set role anon;"; [ "$who" = root ] && pre=""; printf '%s\n%s\n' "$pre" "$*" | $PSQL 2>&1 | grep -v '^SET$'; }
# ok WHO "label" "sql"  — must run without error
ok() { local out; out=$(as_ "$1" "$3"); if ! grep -q "ERROR" <<<"$out"; then echo "   ok   $2"; PASS=$((PASS+1)); else echo "   FAIL $2  — $(grep -m1 ERROR <<<"$out")"; FAILN=$((FAILN+1)); fi; }
# no WHO "label" "sql" "error text"  — must fail with that error text
no() { local out; out=$(as_ "$1" "$3"); if grep -q "ERROR" <<<"$out" && grep -qi -- "$4" <<<"$out"; then echo "   ok   $2"; PASS=$((PASS+1)); elif grep -q ERROR <<<"$out"; then echo "   FAIL $2  — wrong error: $(grep -m1 ERROR <<<"$out")"; FAILN=$((FAILN+1)); else echo "   FAIL $2  — it was allowed"; FAILN=$((FAILN+1)); fi; }
# eq WHO "label" "sql" "expected output"
eq() { local out; out=$(as_ "$1" "$3" | tr '\n|' '  ' | sed 's/ *$//'); if [ "$out" = "$4" ]; then echo "   ok   $2"; PASS=$((PASS+1)); else echo "   FAIL $2  — got [$out], want [$4]"; FAILN=$((FAILN+1)); fi; }
summary() { echo; echo "$PASS passed, $FAILN failed"; }
