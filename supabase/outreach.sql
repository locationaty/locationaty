-- One Click owner outreach (brief §02 and §04): approved message templates, a message
-- history per location and contact, an approval queue and follow-ups.
-- Run once after sourcing.sql (safe to run again).
--
-- Nothing is mass-sent: every message is sent by a team member from the queue, and only
-- after it is approved. A message that uses an approved template unchanged is approved
-- automatically; anything else waits for an admin. Follow-ups that are due are worked out
-- from the history (sent, no reply, template's follow-up days passed), not stored.

create table if not exists public.outreach_templates (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  purpose text not null check (purpose in ('intro', 'follow_up', 'photo_request', 'negotiation', 'other')),
  channel text not null check (channel in ('whatsapp', 'sms', 'email')),
  lang text not null default 'ar' check (lang in ('ar', 'en')),
  subject text,                                   -- email only
  body text not null check (char_length(body) between 10 and 2000), -- placeholders: {name} {location} {staff} {profile} {guide}
  follow_up_days integer check (follow_up_days between 1 and 60), -- remind staff if no reply after N days
  active boolean not null default true,
  approved_by text references public.staff (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outreach_messages (
  id text primary key default gen_random_uuid()::text,
  location_id text not null references public.locations (id) on delete cascade,
  contact_id text not null references public.contacts (id) on delete restrict,
  template_id text references public.outreach_templates (id) on delete set null,
  channel text not null check (channel in ('whatsapp', 'sms', 'email', 'call')),
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'pending_approval' check (status in ('pending_approval', 'approved', 'sent', 'replied', 'cancelled')),
  send_on date,                                   -- planned send day (part of what is approved)
  created_by text references public.staff (id) on delete set null,
  approved_by text references public.staff (id) on delete set null,
  sent_at timestamptz,
  reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists outreach_messages_loc_idx on public.outreach_messages (location_id, created_at);
create index if not exists outreach_messages_status_idx on public.outreach_messages (status);

-- Documents staff attach to outreach (the company profile). One row per document.
create table if not exists public.company_documents (
  code text primary key,                          -- 'company_profile'
  title text not null,
  url text,
  updated_at timestamptz not null default now()
);
insert into public.company_documents (code, title, url) values
  ('company_profile', 'One Click company profile', null),
  ('photo_guide', 'Photo guide for owners', 'https://locationaty.vercel.app/#/photo-guide')
on conflict (code) do nothing;

-- ---------- Rules ----------
-- Editing a template's wording takes its approval away; only admins approve.
create or replace function public.guard_template() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and (new.body is distinct from old.body or new.subject is distinct from old.subject
                           or new.channel is distinct from old.channel or new.follow_up_days is distinct from old.follow_up_days) then
    new.approved_by := null; new.approved_at := null;
  end if;
  if (new.approved_at is not null) and (tg_op = 'INSERT' or old.approved_at is null) then
    if not public.is_admin() then raise exception 'Only an admin can approve a template.'; end if;
    new.approved_at := now();
  end if;
  return new;
end $$;
drop trigger if exists outreach_templates_guard on public.outreach_templates;
create trigger outreach_templates_guard before insert or update on public.outreach_templates for each row execute function public.guard_template();

-- The text a template produces for one contact and location. js/outreach.js renders the same way.
create or replace function public.render_template(t public.outreach_templates, p_contact text, p_location text) returns text
language sql stable security definer set search_path = public as $$
  select replace(replace(replace(replace(replace(t.body,
    '{name}', coalesce((select name from public.contacts where id = p_contact), '')),
    '{location}', coalesce((select name from public.locations where id = p_location), '')),
    '{staff}', coalesce((select name from public.staff where id = public.my_staff_id()), 'One Click')),
    '{profile}', coalesce((select url from public.company_documents where code = 'company_profile'), '')),
    '{guide}', coalesce((select url from public.company_documents where code = 'photo_guide'), ''));
$$;

create or replace function public.guard_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare tpl public.outreach_templates;
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(public.my_staff_id(), new.created_by);
    new.sent_at := null; new.reply := null; new.replied_at := null; new.approved_by := null;
    if new.status not in ('pending_approval', 'approved') then new.status := 'pending_approval'; end if;
    if new.status = 'approved' and not public.is_admin() then
      -- Pre-approved only when it is an approved, active template's own text, unchanged.
      select * into tpl from public.outreach_templates where id = new.template_id;
      if tpl.id is null or tpl.approved_at is null or not tpl.active or tpl.channel <> new.channel
         or new.body <> public.render_template(tpl, new.contact_id, new.location_id) then
        new.status := 'pending_approval';
      end if;
    end if;
    if new.status = 'approved' and public.is_admin() then new.approved_by := public.my_staff_id(); end if;
    return new;
  end if;
  if new.body is distinct from old.body and old.status in ('approved', 'sent', 'replied') then
    raise exception 'An approved or sent message can''t be edited. Cancel it and write a new one.';
  end if;
  if new.status = 'approved' and old.status = 'pending_approval' then
    if not public.is_admin() then raise exception 'Only an admin can approve a message.'; end if;
    new.approved_by := public.my_staff_id();
  end if;
  if new.status = 'sent' and old.status <> 'sent' then
    if old.status <> 'approved' then raise exception 'Only approved messages can be sent.'; end if;
    new.sent_at := now();
  end if;
  if new.status = 'replied' and old.status <> 'replied' then
    if old.status <> 'sent' then raise exception 'Only a sent message can get a reply.'; end if;
    new.replied_at := now();
  end if;
  return new;
end $$;
drop trigger if exists outreach_messages_guard on public.outreach_messages;
create trigger outreach_messages_guard before insert or update on public.outreach_messages for each row execute function public.guard_message();

revoke execute on function public.render_template(public.outreach_templates, text, text) from public, anon, authenticated;   -- only the outreach trigger uses it
revoke execute on function public.guard_template() from public, anon, authenticated;
revoke execute on function public.guard_message() from public, anon, authenticated;

-- ---------- Row level security: One Click staff only ----------
do $$
declare t text;
begin
  foreach t in array array['outreach_templates', 'outreach_messages', 'company_documents'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "staff all" on public.%I', t);
    execute format('create policy "staff all" on public.%I for all using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;
