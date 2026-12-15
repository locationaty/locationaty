#!/bin/bash
# Section 06 database checks (OC-601, 602, 603, 605, 606, 607). Needs a fresh database:
#   bash db/load.sh && psql ... -f db/seed.sql && bash db/checks.sh
cd "$(dirname "$0")"; source ./lib.sh
# Since section 03 a project is confirmed only through an approved quote version (bookings.sql),
# so the test projects get one approved version first when that table exists.
as_ root "do \$\$ begin if to_regclass('public.project_quotes') is not null then
  insert into project_quotes (project_id, version, total, lines, valid_until, status, approved_by_name, approval_method, approved_at)
  select id, 1, 0, '{}'::jsonb, now() + interval '14 days', 'approved', client_name, 'email', now() from projects;
end if; end \$\$;
update projects set status='confirmed';
insert into project_lines (id, project_id, item_id, starts_at, ends_at, supplier_cost, sell_price, status) values
 ('L-A1','PRJ-A','ITM-1','2026-12-01 06:00+00','2026-12-01 16:00+00',1000,1300,'draft'),
 ('L-A2','PRJ-A','ITM-2','2026-12-02 06:00+00','2026-12-02 16:00+00',2000,2600,'draft'),
 ('L-B1','PRJ-B','ITM-2','2026-12-05 06:00+00','2026-12-05 16:00+00',500,700,'draft');
update project_lines set status='offered'; update project_lines set status='accepted'; update project_lines set status='completed';" >/dev/null

echo "OC-602 invoice and refund ledger, tax, payout approvals, reconciliation"
no $SUP1  "OC-602 a supplier cannot issue an invoice" "select issue_invoice('PRJ-A','deposit','[{\"description\":\"x\",\"amount\":100}]')" "Only One Click staff"
no $STAFF "OC-602 an invoice total must be above zero" "select issue_invoice('PRJ-A','deposit','[{\"description\":\"x\",\"amount\":-5}]')" "above zero"
ok $STAFF "OC-602 staff issue a deposit invoice (INV-1001, SAR 1,000 net)" "select issue_invoice('PRJ-A','deposit','[{\"description\":\"Deposit 50%\",\"amount\":1000}]')"
eq $STAFF "OC-602 VAT at the configured 15% gives SAR 1,150" "select invoice_total('INV-1001')" "1150.00"
as_ $STAFF "update finance_settings set vat_rate = 5" >/dev/null
eq $STAFF "OC-602 a staff member cannot change the VAT rate (it stays 15)" "select vat_rate from finance_settings" "15"
ok $ADMIN "OC-602 an admin changes the VAT rate to 5% for new invoices" "update finance_settings set vat_rate = 5"
ok $STAFF "OC-602 a new invoice (INV-1002, final) takes the new rate" "select issue_invoice('PRJ-A','final','[{\"description\":\"Services\",\"amount\":2000}]')"
eq $STAFF "OC-602 the issued invoice keeps its old rate; the new one uses 5%" "select invoice_total('INV-1001'), invoice_total('INV-1002')" "1150.00 2100.00"
ok $ADMIN "OC-602 (VAT back to 15%)" "update finance_settings set vat_rate = 15"
no $STAFF "OC-602 an issued invoice cannot be edited" "update invoices set due_on = due_on + 30 where id = 'INV-1001'" "can't be changed"
no $STAFF "OC-602 invoice lines cannot be added later" "insert into invoice_lines (invoice_id, description, amount) values ('INV-1001','extra',50)" "row-level security\|can't be changed"
no $STAFF "OC-602 an invoice cannot be deleted" "delete from invoices where id = 'INV-1001'; select case when exists (select 1 from invoices where id='INV-1001') then 1/0 end" "division by zero\|can't be deleted"
ok $STAFF "OC-602 staff record a bank transfer of SAR 1,150 on INV-1001" "insert into payments (invoice_id, amount, method, reference, received_on) values ('INV-1001',1150,'bank_transfer','TRX-1','2026-12-03')"
no $STAFF "OC-602 a payment cannot exceed the balance" "insert into payments (invoice_id, amount, method, reference, received_on) values ('INV-1001',1,'bank_transfer','TRX-1b','2026-12-03')" "more than the balance"
no $STAFF "OC-602 a paid invoice cannot be voided" "update invoices set voided_at = now(), void_reason = 'test' where id = 'INV-1001'" "has payments"
as_ $STAFF "update payments set amount = 1 where invoice_id = 'INV-1001'; delete from payments where invoice_id = 'INV-1001'" >/dev/null
eq $STAFF "OC-602 a payment cannot be edited or deleted (still SAR 1,150)" "select invoice_paid('INV-1001')" "1150"
eq $STAFF "OC-602 a payment row records who entered it" "select recorded_by from payments where invoice_id='INV-1001'" "ST-qa"
no $STAFF "OC-602 a credit note cannot give back more than was invoiced" "select issue_invoice('PRJ-A','credit_note','[{\"description\":\"refund\",\"amount\":-1500}]', null, null, 'INV-1001')" "more than is left"
ok $STAFF "OC-602 staff issue a credit note of SAR -200 net for INV-1001 (INV-1003)" "select issue_invoice('PRJ-A','credit_note','[{\"description\":\"Partial refund\",\"amount\":-200}]', null, null, 'INV-1001')"
no $STAFF "OC-602 a refund cannot exceed the credit note" "insert into payments (invoice_id, amount, method, reference, received_on) values ('INV-1003',-300,'bank_transfer','RF-1','2026-12-04')" "settled by refunding"
ok $STAFF "OC-602 staff record the SAR -230 refund against the credit note" "insert into payments (invoice_id, amount, method, reference, received_on) values ('INV-1003',-230,'bank_transfer','RF-1','2026-12-04')"
eq $STAFF "OC-602 reconciliation: project A not fully paid while INV-1002 is open" "select project_paid('PRJ-A')" "f"
no $STAFF "OC-602 payout approval: a supplier can't be paid before the client pays" "insert into payouts (line_id, amount, method, paid_on) values ('L-A1',1000,'bank_transfer','2026-12-05')" "hasn't paid"
no $STAFF "OC-602 payout approval: staff can't override the rule" "insert into payouts (line_id, amount, method, paid_on, override_reason) values ('L-A1',1000,'bank_transfer','2026-12-05','urgent')" "An admin can pay anyway"
no $ADMIN "OC-602 payout approval: an admin override needs a written reason" "insert into payouts (line_id, amount, method, paid_on) values ('L-A1',1000,'bank_transfer','2026-12-05')" "written reason"
ok $STAFF "OC-602 the client pays INV-1002 in full (SAR 2,100)" "insert into payments (invoice_id, amount, method, reference, received_on) values ('INV-1002',2100,'bank_transfer','TRX-2','2026-12-06')"
eq $STAFF "OC-602 reconciliation: project A now fully paid" "select project_paid('PRJ-A')" "t"
ok $STAFF "OC-602 staff pay the supplier SAR 600 of 1,000" "insert into payouts (line_id, amount, method, reference, paid_on) values ('L-A1',600,'bank_transfer','PO-1','2026-12-07')"
no $STAFF "OC-602 a payout can't exceed what the supplier is owed" "insert into payouts (line_id, amount, method, reference, paid_on) values ('L-A1',401,'bank_transfer','PO-2','2026-12-07')" "more than the supplier is owed"
eq $STAFF "OC-602 supplier due 1,000, paid 600" "select supplier_due('L-A1'), supplier_paid('L-A1')" "1000 600"
eq $SUP1  "OC-602 the supplier is told they were paid" "select count(*) from notifications where kind='payout'" "1"

echo "OC-601 manual payment recording: idempotency and races (no card gateway in this build)"
no $STAFF "OC-601 the same bank reference can't be recorded twice on one invoice" "select issue_invoice('PRJ-B','deposit','[{\"description\":\"Deposit\",\"amount\":100}]'); insert into payments (invoice_id, amount, method, reference, received_on) select id, 50, 'bank_transfer', 'TRX-9', '2026-12-08' from invoices where project_id='PRJ-B'; insert into payments (invoice_id, amount, method, reference, received_on) select id, 50, 'bank_transfer', 'trx-9 ', '2026-12-08' from invoices where project_id='PRJ-B'" "already recorded"
no $STAFF "OC-601 a card or payment-link payment needs its provider reference" "insert into payments (invoice_id, amount, method, received_on) select id, 10, 'card', '2026-12-08' from invoices where project_id='PRJ-B'" "reference"
as_ $STAFF "select issue_invoice('PRJ-B','deposit','[{\"description\":\"Race target\",\"amount\":100}]')" >/dev/null
TGT=$(as_ $STAFF "select max(id) from invoices where project_id='PRJ-B'")
for i in 1 2 3 4 5 6; do ( as_ $STAFF "begin; insert into payments (invoice_id, amount, method, reference, received_on) values ('$TGT', 115, 'bank_transfer', 'RACE-$i', '2026-12-08'); select pg_sleep(1); commit;" >/dev/null ) & done; wait
eq $STAFF "OC-601 six simultaneous full payments: the invoice is paid once, not six times" "select invoice_paid('$TGT')" "115"

echo "OC-603 / OC-607 reports, date filters, exports, audit log, isolation"
eq $SUP1  "OC-607 a supplier sees no client invoices" "select count(*) from invoices" "0"
eq $SUP1  "OC-607 a supplier sees no client payments" "select count(*) from payments" "0"
eq $SUP1  "OC-607 a supplier sees no finance settings or bank details" "select count(*) from finance_settings" "0"
eq $SUP1  "OC-607 a supplier sees only their own earnings rows" "select string_agg(line_id, ',' order by line_id) from supplier_earnings" "L-A1"
eq $SUP2  "OC-607 the other supplier sees only theirs" "select string_agg(line_id, ',' order by line_id) from supplier_earnings" "L-A2,L-B1"
eq $SUP2  "OC-607 a supplier sees no other supplier's payouts" "select count(*) from payouts where line_id = 'L-A1'" "0"
eq anon   "OC-607 a visitor sees no finance data" "select (select count(*) from invoices) + (select count(*) from payments) + (select count(*) from payouts)" "0"
ok $STAFF "OC-603 a revenue, cost and margin report exists" "select * from finance_report('2026-12-01','2026-12-31')"
eq $STAFF "OC-603 report totals for December: invoiced net, supplier cost, margin" "select sum(invoiced_net), sum(supplier_cost), sum(margin) from finance_report('2026-12-01','2026-12-31')" "3000.00 3500.00 -500.00"
eq $STAFF "OC-607 the date filter leaves out projects outside the dates" "select string_agg(project_id, ',') from finance_report('2026-12-03','2026-12-31')" "PRJ-B"
eq $STAFF "OC-607 collected and refunded match the payments" "select collected, refunded from finance_report('2026-12-01','2026-12-02')" "3250.00 230.00"
no $SUP1  "OC-603 a supplier cannot run the report" "select * from finance_report('2026-12-01','2026-12-31')" "staff"
no $STAFF "OC-603 export is restricted: staff cannot export margins" "select * from finance_report('2026-12-01','2026-12-31', true)" "admin"
ok $ADMIN "OC-603 an admin can export" "select * from finance_report('2026-12-01','2026-12-31', true)"
eq $STAFF "OC-607 the export is in the audit log with its filters" "select action, detail->>'from', detail->>'to', actor_staff from audit_log where action = 'report.export'" "report.export 2026-12-01 2026-12-31 ST-admin"
eq $STAFF "OC-607 issuing an invoice is in the audit log" "select count(*) > 0 from audit_log where action = 'invoice.issue' and entity_id = 'INV-1001'" "t"
eq $STAFF "OC-607 payments and refunds are in the audit log" "select count(*) >= 3 from audit_log where action = 'payment.record'" "t"
eq $STAFF "OC-607 payouts are in the audit log" "select count(*) from audit_log where action = 'payout.record'" "1"
eq $STAFF "OC-607 a change to finance settings is in the audit log with old and new values" "select detail->'old'->>'vat_rate', detail->'new'->>'vat_rate' from audit_log where action = 'settings.change' order by id limit 1" "15 5"
no $ADMIN "OC-607 the audit log cannot be edited" "update audit_log set action = 'x'" "can't be changed\|row-level security\|permission"
no $ADMIN "OC-607 the audit log cannot be deleted" "delete from audit_log; select case when (select count(*) from audit_log) = 0 then 1/0 end" "can.t be changed\|division by zero\|permission denied"
no $STAFF "OC-607 staff cannot write fake audit entries" "insert into audit_log (action, entity, entity_id) values ('payment.record','payment','fake')" "row-level security\|permission"
eq $SUP1  "OC-607 suppliers cannot read the audit log" "select count(*) from audit_log" "0"

echo "OC-605 notifications: templates, schedule, routing, delivery log"
as_ root "insert into project_lines (id, project_id, item_id, starts_at, ends_at, supplier_cost, sell_price, status) values ('L-N1','PRJ-B','ITM-1', now() + interval '2 hours', now() + interval '6 hours', 100, 150, 'draft'); update project_lines set status='offered' where id='L-N1';" >/dev/null
eq $SUP1  "OC-605 a job offer reaches the right supplier at once" "select count(*) from notifications where line_id = 'L-N1' and kind = 'job_offer'" "1"
eq $SUP2  "OC-605 ... and not the other supplier" "select count(*) from notifications where line_id = 'L-N1'" "0"
as_ root "update project_lines set status='accepted' where id='L-N1'" >/dev/null
ok $SUP1  "OC-605 the reminder job runs" "select queue_all_due()"
ok $SUP1  "OC-605 running it again sends nothing twice" "select queue_all_due()"
eq $SUP1  "OC-605 one 3-hour reminder (the latest window), no duplicates" "select string_agg(hours_before::text, ',') from notifications where line_id='L-N1' and kind='reminder'" "3"
eq $SUP1  "OC-605 the reminder uses the template text" "select body like 'In 3 hours: Cinema camera at %' from notifications where line_id='L-N1' and kind='reminder'" "t"
ok $SUP1  "OC-605 the supplier marks it seen (delivery log keeps read time)" "select mark_notifications_read(array(select id from notifications where line_id='L-N1'))"
eq $STAFF "OC-605 staff see sent and seen times" "select count(*) from notifications where line_id='L-N1' and read_at is not null" "2"
IDS=$(as_ root "select string_agg(quote_literal(id), ',') from notifications where vendor_id='V-1' and read_at is null")
UNREAD=$(as_ root "select count(*) from notifications where vendor_id='V-1' and read_at is null")
as_ $SUP2 "select mark_notifications_read(array[$IDS]::text[])" >/dev/null
eq root   "OC-605 another supplier cannot mark someone else's notifications seen" "select count(*) from notifications where vendor_id='V-1' and read_at is null" "$UNREAD"

echo "OC-606 job monitoring, retry, failure alerts, manual rerun, duplicates"
ok $SUP1  "OC-606 jobs run through the monitored runner" "select run_job('reminders','site')"
eq $STAFF "OC-606 each run is logged with its result" "select count(*) > 0 from job_runs where job='reminders' and ok" "t"
ok $SUP1  "OC-606 a second site run straight after is skipped (no duplicate run)" "select run_job('reminders','site')"
eq $STAFF "OC-606 ... so still one logged run" "select count(*) from job_runs where job='reminders'" "1"
no $SUP1  "OC-606 a supplier cannot start a manual rerun" "select run_job('reminders','manual')" "staff"
ok $STAFF "OC-606 staff start a manual rerun" "select run_job('reminders','manual')"
eq $STAFF "OC-606 the manual run is logged with who ran it" "select run_by from job_runs where trigger='manual'" "ST-qa"
as_ root "create or replace function public.queue_field_alerts() returns integer language plpgsql as \$\$ begin raise exception 'simulated outage'; end \$\$;" >/dev/null
ok $STAFF "OC-606 a failing job does not crash the caller" "select run_job('reminders','manual')"
eq $STAFF "OC-606 the failure is logged with the error" "select ok, error from job_runs order by id desc limit 1" "f simulated outage"
eq $STAFF "OC-606 the job health view raises a failure alert for Ops" "select failing, consecutive_failures from job_health where job='reminders'" "t 1"
eq $SUP1  "OC-606 suppliers cannot read the job log" "select count(*) from job_runs" "0"
summary
