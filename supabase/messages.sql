-- One Click job messages (brief §07): one conversation per job between One Click and the supplier,
-- so confirmations and changes are on record instead of in personal phones.
-- Run once after addons.sql (safe to run again).
--
-- Phone numbers, emails and messaging links are removed from every message before it is saved,
-- so clients and suppliers can't take the work off the platform; the message is marked "masked"
-- so Ops can see it happened. Messages can't be edited or deleted: the table is the audit log.

create table if not exists public.job_messages (
  id text primary key default gen_random_uuid()::text,
  line_id text not null references public.project_lines (id) on delete cascade,
  sender text not null check (sender in ('one_click', 'supplier')),
  staff_id text references public.staff (id) on delete set null,   -- who wrote it at One Click
  body text not null check (char_length(body) between 1 and 2000),
  masked boolean not null default false,                           -- contact details were removed
  created_at timestamptz not null default now()
);
create index if not exists job_messages_line_idx on public.job_messages (line_id, created_at);

-- Same patterns as maskContacts() in js/messages.js — keep them in step.
create or replace function public.mask_contacts(t text) returns text
language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(t,
    '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[hidden by One Click]', 'g'),
    '(https?://)?(www\.)?(wa\.me|api\.whatsapp\.com|t\.me|instagram\.com|snapchat\.com|tiktok\.com)/\S*', '[hidden by One Click]', 'gi'),
    '\+?[0-9٠-٩](?:[ ().-]{0,2}[0-9٠-٩]){8,}', '[hidden by One Click]', 'g');
$$;

create or replace function public.guard_job_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare clean text;
begin
  new.created_at := now();
  if public.is_staff() then
    new.sender := 'one_click'; new.staff_id := public.my_staff_id();
  else
    new.sender := 'supplier'; new.staff_id := null;
  end if;
  clean := public.mask_contacts(new.body);
  new.masked := clean is distinct from new.body;
  new.body := clean;
  return new;
end $$;
drop trigger if exists job_messages_guard on public.job_messages;
create trigger job_messages_guard before insert on public.job_messages for each row execute function public.guard_job_message();

-- Tell the supplier when One Click writes.
create or replace function public.notify_job_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if new.sender = 'one_click' then
    select public.line_vendor(l) into v from public.project_lines l where l.id = new.line_id;
    if v is not null then
      insert into public.notifications (vendor_id, line_id, kind, body) values (v, new.line_id, 'message', left('Message from One Click: ' || new.body, 500));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists job_messages_notify on public.job_messages;
create trigger job_messages_notify after insert on public.job_messages for each row execute function public.notify_job_message();

revoke execute on function public.guard_job_message() from public, anon, authenticated;
revoke execute on function public.notify_job_message() from public, anon, authenticated;

-- Is this job (offered or later) one of the signed-in supplier's?
create or replace function public.is_my_job(p_line text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.project_lines l where l.id = p_line and l.status <> 'draft' and public.line_vendor(l) = public.my_vendor_id());
$$;
grant execute on function public.is_my_job(text) to authenticated;

-- ---------- Row level security: read and write only; nobody edits or deletes ----------
alter table public.job_messages enable row level security;
drop policy if exists "staff read" on public.job_messages;
create policy "staff read" on public.job_messages for select using (public.is_staff());
drop policy if exists "staff write" on public.job_messages;
create policy "staff write" on public.job_messages for insert with check (public.is_staff());
drop policy if exists "supplier read own" on public.job_messages;
create policy "supplier read own" on public.job_messages for select
  using (public.is_my_job(line_id));
drop policy if exists "supplier write own" on public.job_messages;
create policy "supplier write own" on public.job_messages for insert
  with check (public.is_my_job(line_id));
