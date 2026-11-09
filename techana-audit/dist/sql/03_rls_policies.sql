-- RLS design for the proposed tables (PROPOSAL). Mirrors today's model: restrictive tech_lock on every table,
-- customer-scoped visibility through the owning salesperson, management/accountant wide read, server-side writes via definer functions.
begin;
do $$ declare t text; begin
  foreach t in array array['brands','product_categories','cities','city_aliases','roles','staff','staff_roles','customer_contacts','customer_addresses','customer_documents','customer_aliases','customer_merges','product_identifiers','product_aliases','product_merges','sales_documents','sales_lines','invoice_balances','order_approvals','shipments','domain_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy tech_lock on public.%I as restrictive for all to authenticated using (not (select private.tech_only()))', t);
  end loop; end $$;

-- reference tables: everyone signed in may read, management writes
create policy ref_read  on public.brands for select to authenticated using (true);
create policy ref_write on public.brands for all to authenticated using ((select private.current_app_role()) in ('manager','admin')) with check ((select private.current_app_role()) in ('manager','admin'));
create policy ref_read  on public.product_categories for select to authenticated using (true);
create policy ref_read  on public.cities for select to authenticated using (true);
create policy ref_read  on public.city_aliases for select to authenticated using (true);
create policy ref_read  on public.roles for select to authenticated using (true);
create policy pid_read  on public.product_identifiers for select to authenticated using (true);
create policy palias_read on public.product_aliases for select to authenticated using (true);

-- staff directory: self + management (same as salespeople today)
create policy staff_read on public.staff for select to authenticated
  using (auth_user_id = (select auth.uid()) or (select private.current_app_role()) in ('manager','admin','accountant'));
create policy staff_roles_read on public.staff_roles for select to authenticated
  using (exists (select 1 from public.staff s where s.id = staff_id and (s.auth_user_id = (select auth.uid()) or (select private.current_app_role()) in ('manager','admin','accountant'))));

-- customer children: visible when the parent customer is visible (reuses the customers_read rule)
create policy cc_read on public.customer_contacts for select to authenticated
  using (exists (select 1 from public.customers c where c.id = customer_id));   -- customers RLS applies inside the EXISTS
create policy cc_write on public.customer_contacts for all to authenticated
  using (exists (select 1 from public.customers c where c.id = customer_id and (c.salesperson_id = (select private.current_salesperson_id()) or (select private.current_app_role()) in ('manager','admin','accountant'))))
  with check (exists (select 1 from public.customers c where c.id = customer_id and (c.salesperson_id = (select private.current_salesperson_id()) or (select private.current_app_role()) in ('manager','admin','accountant'))));
create policy ca_read on public.customer_addresses for select to authenticated using (exists (select 1 from public.customers c where c.id = customer_id));
create policy cd_read on public.customer_documents for select to authenticated using ((select private.current_app_role()) in ('manager','admin','accountant') or exists (select 1 from public.customers c where c.id = customer_id and c.salesperson_id = (select private.current_salesperson_id())));
create policy cal_read on public.customer_aliases for select to authenticated using (exists (select 1 from public.customers c where c.id = customer_id));
create policy cm_read on public.customer_merges for select to authenticated using (true);

-- sales facts and balances: owner salesperson, management, accountant (same as item_transactions / receivables today)
create policy sd_read on public.sales_documents for select to authenticated
  using ((select private.current_app_role()) in ('manager','admin','accountant') or salesperson_id = (select private.current_salesperson_id()) or exists (select 1 from public.customers c where c.id = customer_id and c.salesperson_id = (select private.current_salesperson_id())));
create policy sl_read on public.sales_lines for select to authenticated using (exists (select 1 from public.sales_documents d where d.id = document_id));
create policy ib_read on public.invoice_balances for select to authenticated using ((select private.current_app_role()) in ('manager','admin','accountant') or exists (select 1 from public.invoices i join public.customers c on c.id = i.customer_id where i.id = invoice_id and c.salesperson_id = (select private.current_salesperson_id())));
create policy oa_read on public.order_approvals for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy sh_read on public.shipments for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id) or (select private.is_logistics()));
create policy de_read on public.domain_events for select to authenticated using ((select private.current_app_role()) in ('manager','admin'));
-- Writes to sales facts, balances, merges, identifiers, shipments and events happen only through SECURITY DEFINER functions (no client INSERT/UPDATE policies), as today.
commit;
