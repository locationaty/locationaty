-- Supplier portal: the supplier's own team, a team size limit Ops can raise, and suppliers'
-- answers to booking requests (available or not, with a quote).
-- Run in the Supabase SQL editor after section04.sql (and after legal.sql if you use it).
-- Safe to run again. It doesn't change the owner's own access, payouts, jobs or anything in Ops.
--
-- Who can do what (enforced here, not only in the browser):
--   Owner (vendors.user_id)  everything on their own account, as before, plus their team.
--   Manager (team member)    their supplier's listings (add, edit, rates) and requests.
--   Staff (team member)      their supplier's requests: confirm availability. No prices, no listings.
--   Team members never see payouts, bank details, documents, jobs or other suppliers.
--   Ops (admins)             every supplier, every request, and each supplier's team limit.

-- ---------- Team size limit (Ops sets it) ----------
alter table public.vendors add column if not exists team_limit integer not null default 5;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'vendors_team_limit_range') then
    alter table public.vendors add constraint vendors_team_limit_range check (team_limit between 0 and 200);
  end if;
end $$;

-- Suppliers can't raise their own limit; only an admin can change it.
create or replace function public.guard_vendor_team_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then new.team_limit := 5; else new.team_limit := old.team_limit; end if;
  return new;
end $$;
drop trigger if exists vendors_team_limit on public.vendors;
create trigger vendors_team_limit before insert or update on public.vendors for each row execute function public.guard_vendor_team_limit();

-- ---------- Team members ----------
create table if not exists public.vendor_members (
  id text primary key default gen_random_uuid()::text,
  vendor_id text not null references public.vendors (id) on delete cascade,
  email text not null,
  name text not null,
  role text not null,
  status text not null default 'invited',
  user_id uuid references auth.users (id) on delete set null,
  invited_by uuid,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  removed_at timestamptz,
  constraint vendor_members_email_ok check (char_length(email) <= 200 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint vendor_members_name_ok check (char_length(btrim(name)) between 1 and 120),
  constraint vendor_members_role_ok check (role in ('Manager', 'Staff')),
  constraint vendor_members_status_ok check (status in ('invited', 'active', 'removed'))
);
create unique index if not exists vendor_members_email_key on public.vendor_members (vendor_id, lower(email)) where status <> 'removed';
create unique index if not exists vendor_members_user_key on public.vendor_members (user_id) where status = 'active';
create index if not exists vendor_members_vendor_idx on public.vendor_members (vendor_id);

-- The supplier the signed-in team member works for, if their role allows `perm`.
--   listings, prices → Manager · requests → Manager or Staff · any → any active member
create or replace function public.member_vendor_id(perm text default 'any') returns text
language sql stable security definer set search_path = public as $$
  select m.vendor_id from public.vendor_members m
  where m.user_id = auth.uid() and auth.uid() is not null and m.status = 'active'
    and case perm when 'listings' then m.role = 'Manager'
                  when 'prices' then m.role = 'Manager'
                  when 'requests' then m.role in ('Manager', 'Staff')
                  when 'any' then true
                  else false end
  limit 1;
$$;
revoke execute on function public.member_vendor_id(text) from public, anon;
grant execute on function public.member_vendor_id(text) to authenticated;

-- Owners invite and remove; only joining (join_supplier_team) makes a member active.
-- The team can't grow past the supplier's limit; Ops raises the limit.
create or replace function public.guard_vendor_member() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim integer; used integer; joining boolean := coalesce(current_setting('oc.team_join', true), '') = '1';   -- missing setting reads as null: coalesce, or the guard below is skipped
begin
  if tg_op = 'INSERT' then
    new.email := lower(btrim(new.email)); new.name := btrim(new.name);
    if not public.is_admin() then
      if new.vendor_id is distinct from public.my_vendor_id() then raise exception 'Only the account owner can invite team members.'; end if;
      new.status := 'invited'; new.user_id := null; new.joined_at := null; new.removed_at := null;
      new.invited_by := auth.uid(); new.created_at := now();
    end if;
  else
    if not public.is_admin() and not joining then
      if old.vendor_id is distinct from public.my_vendor_id() then raise exception 'Only the account owner can change the team.'; end if;
      new.id := old.id; new.vendor_id := old.vendor_id; new.email := old.email; new.user_id := old.user_id;
      new.invited_by := old.invited_by; new.created_at := old.created_at; new.joined_at := old.joined_at;
      if old.status = 'removed' and new.status <> 'removed' then raise exception 'Invite them again instead.'; end if;
      if new.status = 'active' and old.status <> 'active' then raise exception 'A team member joins by signing in with the invited email.'; end if;
    end if;
    if new.status = 'removed' and old.status <> 'removed' then new.removed_at := now(); end if;
  end if;
  -- The limit applies to everyone who has or will have access: invited and active.
  if new.status in ('invited', 'active') and (tg_op = 'INSERT' or old.status = 'removed') and not public.is_admin() then
    perform pg_advisory_xact_lock(hashtext('vendor_members:' || new.vendor_id));
    select team_limit into lim from public.vendors where id = new.vendor_id;
    select count(*) into used from public.vendor_members where vendor_id = new.vendor_id and status in ('invited', 'active') and id <> new.id;
    if used >= coalesce(lim, 0) then
      raise exception 'Your team is at its limit of % people. Contact LOCATIONATY to raise it.', coalesce(lim, 0);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists vendor_members_guard on public.vendor_members;
create trigger vendor_members_guard before insert or update on public.vendor_members for each row execute function public.guard_vendor_member();

alter table public.vendor_members enable row level security;
drop policy if exists "team read" on public.vendor_members;
create policy "team read" on public.vendor_members for select
  using (vendor_id = public.my_vendor_id() or user_id = auth.uid() or public.is_admin());
drop policy if exists "team invite" on public.vendor_members;
create policy "team invite" on public.vendor_members for insert
  with check (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "team change" on public.vendor_members;
create policy "team change" on public.vendor_members for update
  using (vendor_id = public.my_vendor_id() or public.is_admin())
  with check (vendor_id = public.my_vendor_id() or public.is_admin());
drop policy if exists "team delete admin" on public.vendor_members;
create policy "team delete admin" on public.vendor_members for delete using (public.is_admin());
revoke all on public.vendor_members from anon;
grant select, insert, update on public.vendor_members to authenticated;
grant delete on public.vendor_members to authenticated;   -- the policy limits it to admins

-- A person invited by email joins when they sign in with that (confirmed) email.
-- Returns their supplier, role and name, or null if they aren't on a team.
create or replace function public.join_supplier_team() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); u jsonb; em text; m public.vendor_members;
begin
  if uid is null then return null; end if;
  select * into m from public.vendor_members where user_id = uid and status = 'active' limit 1;
  if not found then
    if public.my_vendor_id() is not null then return null; end if;   -- an account owner doesn't join another team
    select to_jsonb(x) into u from auth.users x where x.id = uid;
    em := lower(u ->> 'email');
    if em is null then return null; end if;
    if u ? 'email_confirmed_at' and (u ->> 'email_confirmed_at') is null then return null; end if;
    perform set_config('oc.team_join', '1', true);
    update public.vendor_members set status = 'active', user_id = uid, joined_at = now()
      where id = (select id from public.vendor_members where lower(email) = em and status = 'invited' order by created_at limit 1)
      returning * into m;
    perform set_config('oc.team_join', '', true);
    if m.id is null then return null; end if;
  end if;
  return (select jsonb_build_object('vendor_id', v.id, 'company', v.company, 'cat', v.cat, 'status', v.status, 'verified', v.verified,
                                    'role', m.role, 'name', m.name)
          from public.vendors v where v.id = m.vendor_id);
end $$;
revoke execute on function public.join_supplier_team() from public, anon;
grant execute on function public.join_supplier_team() to authenticated;

-- ---------- What team members can reach ----------
-- These rules are for signed-in people only ("to authenticated"), so visitors' reads never call member_vendor_id().
-- Listings: every member can read their supplier's listings (to see what a request is for);
-- only Managers add and edit them. Deleting stays with the owner.
drop policy if exists "team items read" on public.items;
create policy "team items read" on public.items for select to authenticated using (vendor_id = public.member_vendor_id('any'));
drop policy if exists "team items add" on public.items;
create policy "team items add" on public.items for insert to authenticated with check (vendor_id = public.member_vendor_id('listings'));
drop policy if exists "team items edit" on public.items;
create policy "team items edit" on public.items for update to authenticated
  using (vendor_id = public.member_vendor_id('listings')) with check (vendor_id = public.member_vendor_id('listings'));

-- Requests: Managers and Staff see and answer their supplier's requests only.
drop policy if exists "team requests read" on public.requests;
create policy "team requests read" on public.requests for select to authenticated using (vendor_id = public.member_vendor_id('requests'));
drop policy if exists "team requests answer" on public.requests;
create policy "team requests answer" on public.requests for update to authenticated
  using (vendor_id = public.member_vendor_id('requests')) with check (vendor_id = public.member_vendor_id('requests'));

-- ---------- Supplier answers on requests ----------
alter table public.requests add column if not exists available boolean;
alter table public.requests add column if not exists supplier_quote numeric;
alter table public.requests add column if not exists supplier_note text;
alter table public.requests add column if not exists answered_at timestamptz;
alter table public.requests add column if not exists answered_by uuid;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'requests_supplier_quote_ok') then
    alter table public.requests add constraint requests_supplier_quote_ok check (supplier_quote is null or (supplier_quote >= 0 and supplier_quote <= 100000000));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'requests_supplier_note_ok') then
    alter table public.requests add constraint requests_supplier_note_ok check (supplier_note is null or char_length(supplier_note) <= 500);
  end if;
end $$;

-- Accepting means available, declining means not available (and no price).
-- A price can only come from the owner or a Manager. Who answered and when are set here.
create or replace function public.guard_request_supplier_answer() returns trigger
language plpgsql security definer set search_path = public as $$
declare ops boolean := public.is_admin() or public.is_staff();
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.available := null; new.supplier_quote := null; new.supplier_note := null; new.answered_at := null; new.answered_by := null;
    end if;
    return new;
  end if;
  if new.status = 'Declined' then new.available := false; new.supplier_quote := null; end if;
  if new.status = 'Accepted' then new.available := true; end if;
  if new.status = 'New' and new.available is false then new.status := 'Declined'; new.supplier_quote := null; end if;
  if not ops then
    new.answered_at := old.answered_at; new.answered_by := old.answered_by;
    if new.supplier_quote is not null and new.supplier_quote is distinct from old.supplier_quote
       and new.vendor_id is distinct from public.my_vendor_id() and new.vendor_id is distinct from public.member_vendor_id('prices') then
      raise exception 'Only the account owner or a manager can send a price.';
    end if;
  end if;
  if new.status is distinct from old.status or new.available is distinct from old.available
     or new.supplier_quote is distinct from old.supplier_quote or new.supplier_note is distinct from old.supplier_note then
    new.answered_at := now(); new.answered_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists requests_supplier_answer on public.requests;
create trigger requests_supplier_answer before insert or update on public.requests for each row execute function public.guard_request_supplier_answer();

-- The guards run only as triggers.
revoke execute on function public.guard_vendor_team_limit(), public.guard_vendor_member(), public.guard_request_supplier_answer()
  from public, anon, authenticated;
