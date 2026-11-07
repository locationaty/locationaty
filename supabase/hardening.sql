-- LOCATIONATY database hardening. Run after schema.sql and talent_crew.sql (safe to run again).
-- No new tables. Adds limits that stop abuse without changing how the site works.

-- 1. Size limits: nobody can stuff huge payloads into a row.
--    "not valid" = checked for every new or changed row; existing rows are left alone.
alter table public.vendors drop constraint if exists vendors_data_size;
alter table public.vendors add constraint vendors_data_size check (pg_column_size(data) < 20000) not valid;
alter table public.vendors drop constraint if exists vendors_company_len;
alter table public.vendors add constraint vendors_company_len check (char_length(company) between 1 and 120) not valid;
alter table public.items drop constraint if exists items_data_size;
alter table public.items add constraint items_data_size check (pg_column_size(data) < 60000) not valid;
alter table public.items drop constraint if exists items_price_range;
alter table public.items add constraint items_price_range check (price is null or (price >= 0 and price < 10000000)) not valid;
alter table public.requests drop constraint if exists requests_data_size;
alter table public.requests add constraint requests_data_size check (pg_column_size(data) < 6000) not valid;

-- 2. Photo uploads: images only, 5 MB each.
update storage.buckets
set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'listing-photos';

-- 3. Booking requests from the public: stop floods (per listing and overall).
create or replace function public.limit_requests() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if (select count(*) from public.requests where item_id = new.item_id and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'Too many requests for this listing. Please try again in a few minutes.';
  end if;
  if (select count(*) from public.requests where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'We are receiving a lot of requests right now. Please try again shortly.';
  end if;
  return new;
end $$;
drop trigger if exists requests_limit on public.requests;
create trigger requests_limit before insert on public.requests for each row execute function public.limit_requests();

-- 4. Suppliers can't create more than 300 listings each (stops scripted spam).
create or replace function public.limit_items() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if (select count(*) from public.items where vendor_id = new.vendor_id) >= 300 then
    raise exception 'Listing limit reached. Contact LOCATIONATY to list more.';
  end if;
  return new;
end $$;
drop trigger if exists items_limit on public.items;
create trigger items_limit before insert on public.items for each row execute function public.limit_items();

-- 5. Internal helpers are not part of the public API.
revoke execute on function public.limit_requests() from public, anon, authenticated;
revoke execute on function public.limit_items() from public, anon, authenticated;
revoke execute on function public.guard_vendor() from public, anon, authenticated;
revoke execute on function public.guard_item() from public, anon, authenticated;
revoke execute on function public.prepare_request() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

-- 6. Check: every table has row level security switched on (should list nothing).
select relname as table_without_rls from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
