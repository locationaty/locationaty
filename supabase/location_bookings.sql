-- One Click location bookings (checklist OC-208). Run after projects.sql (safe to run again).
--
-- A One Click location has no supplier to accept a job: staff confirm with the owner and mark the
-- line accepted. This file adds two rules to that step, on top of public.guard_project_line():
--   1. The owner's confirmation is recorded: how and when the owner said yes, and which team
--      member recorded it. A location line can't be accepted without it.
--   2. A location is one place: two accepted bookings for the same location can't overlap in time.
--      (Listings already have this rule for one-of-a-kind items in projects.sql.) Bookings for
--      the same location are checked one at a time, so two people accepting at once can't both win.
-- Times are compared as instants, so a shoot ending at 14:00 and one starting at 14:00 don't clash.

alter table public.project_lines add column if not exists owner_confirmation text
  check (char_length(owner_confirmation) <= 300);                     -- e.g. "WhatsApp from Abu Fahad, 12 Nov 10:40"
alter table public.project_lines add column if not exists owner_confirmed_by text
  references public.staff (id) on delete set null;

create or replace function public.guard_location_line() returns trigger
language plpgsql security definer set search_path = public as $$
declare clash text;
begin
  if new.location_id is null then return new; end if;

  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status is distinct from 'accepted') then
    if nullif(trim(coalesce(new.owner_confirmation, '')), '') is null then
      raise exception 'Record how the owner confirmed (who, how and when) before marking this location confirmed.';
    end if;
    new.owner_confirmed_by := coalesce(public.my_staff_id(), new.owner_confirmed_by);
  end if;
  if tg_op = 'UPDATE' and old.status in ('accepted', 'completed') and new.owner_confirmation is distinct from old.owner_confirmation then
    raise exception 'The owner''s confirmation can''t be changed after the booking is confirmed.';
  end if;

  if new.status in ('accepted', 'completed') and (tg_op = 'INSERT' or new.status is distinct from old.status
       or new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at
       or new.location_id is distinct from old.location_id) then
    perform pg_advisory_xact_lock(hashtext('oc-location-booking:' || new.location_id));
    select 'already booked for ' || o.project_id into clash from public.project_lines o
    where o.id <> new.id and o.location_id = new.location_id and o.status in ('accepted', 'completed')
      and o.starts_at < new.ends_at and o.ends_at > new.starts_at
    limit 1;
    if clash is not null then raise exception 'Not available on those dates (%).', clash; end if;
  end if;
  return new;
end $$;
drop trigger if exists project_lines_location_guard on public.project_lines;
create trigger project_lines_location_guard before insert or update on public.project_lines
  for each row execute function public.guard_location_line();
revoke execute on function public.guard_location_line() from public, anon, authenticated;
