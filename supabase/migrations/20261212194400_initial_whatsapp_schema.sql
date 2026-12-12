-- WhatsApp Diffusion AI initial database schema
-- Applied to Supabase project zszmxbiflhdongidkgph on 2026-12-12.
-- The migration is kept in Git so future environments can reproduce the schema.
-- This file is a copy of the applied migration; do not re-run on the live project.

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default '',
  phone_e164 text not null check (left(phone_e164, 1) = '+' and substring(phone_e164 from 2) ~ '^[1-9][0-9]{7,14}$'),
  consent_status boolean not null default false,
  consent_at timestamptz,
  consent_source text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, phone_e164),
  unique (id, user_id),
  check ((consent_status = false) or consent_at is not null)
);

create table public.contact_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  description text,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, name)
);

create table public.group_members (
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid not null,
  contact_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (group_id, contact_id),
  foreign key (group_id, user_id) references public.contact_groups(id, user_id) on delete cascade,
  foreign key (contact_id, user_id) references public.contacts(id, user_id) on delete cascade
);

create table public.consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_id uuid not null,
  event_type text not null check (event_type in ('granted', 'revoked')),
  purpose text not null default 'whatsapp_marketing',
  source text not null,
  evidence_reference text,
  occurred_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb,
  foreign key (contact_id, user_id) references public.contacts(id, user_id) on delete cascade
);

create table public.suppressions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  phone_e164 text not null check (left(phone_e164, 1) = '+' and substring(phone_e164 from 2) ~ '^[1-9][0-9]{7,14}$'),
  reason text not null default 'opt_out',
  created_at timestamptz not null default now(),
  unique (user_id, phone_e164)
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  message_body text,
  template_name text,
  template_language text,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'paused', 'cancelled', 'completed')),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (message_body is not null or template_name is not null)
);

create table public.campaign_recipients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid not null,
  contact_id uuid not null,
  status text not null default 'pending' check (status in ('pending', 'queued', 'submitted', 'delivered', 'read', 'failed', 'skipped')),
  provider_message_id text,
  idempotency_key text not null,
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (campaign_id, user_id) references public.campaigns(id, user_id) on delete cascade,
  foreign key (contact_id, user_id) references public.contacts(id, user_id) on delete cascade,
  unique (campaign_id, contact_id),
  unique (user_id, idempotency_key)
);

create table public.message_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references public.campaign_recipients(id) on delete cascade,
  event_type text not null check (event_type in ('accepted', 'sent', 'delivered', 'read', 'failed', 'received', 'opt_out')),
  provider_event_id text,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  unique (user_id, provider_event_id)
);

create index contacts_user_created_idx on public.contacts (user_id, created_at desc);
create index groups_user_created_idx on public.contact_groups (user_id, created_at desc);
create index group_members_contact_idx on public.group_members (user_id, contact_id);
create index consent_events_contact_time_idx on public.consent_events (user_id, contact_id, occurred_at desc);
create index campaigns_user_created_idx on public.campaigns (user_id, created_at desc);
create index campaign_recipients_campaign_status_idx on public.campaign_recipients (user_id, campaign_id, status);
create index message_events_recipient_time_idx on public.message_events (user_id, recipient_id, occurred_at desc);
create index campaign_recipients_campaign_user_idx on public.campaign_recipients (campaign_id, user_id);
create index campaign_recipients_contact_user_idx on public.campaign_recipients (contact_id, user_id);
create index consent_events_contact_user_idx on public.consent_events (contact_id, user_id);
create index group_members_group_user_idx on public.group_members (group_id, user_id);
create index group_members_contact_user_idx on public.group_members (contact_id, user_id);
create index message_events_recipient_idx on public.message_events (recipient_id);

alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.consent_events enable row level security;
alter table public.suppressions enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_recipients enable row level security;
alter table public.message_events enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "contacts_owner_all" on public.contacts for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "groups_owner_all" on public.contact_groups for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "group_members_owner_all" on public.group_members for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "consent_events_select_own" on public.consent_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "consent_events_insert_own" on public.consent_events for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "suppressions_select_own" on public.suppressions for select to authenticated using ((select auth.uid()) = user_id);
create policy "suppressions_insert_own" on public.suppressions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "campaigns_owner_all" on public.campaigns for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "campaign_recipients_select_own" on public.campaign_recipients for select to authenticated using ((select auth.uid()) = user_id);
create policy "message_events_select_own" on public.message_events for select to authenticated using ((select auth.uid()) = user_id);

revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.profiles, public.contacts, public.contact_groups, public.group_members, public.campaigns to authenticated;
grant select, insert on public.consent_events, public.suppressions to authenticated;
grant select on public.campaign_recipients, public.message_events to authenticated;
grant all on all tables in schema public to service_role;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.handle_new_whatsapp_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_whatsapp_user() from public, anon, authenticated;
create trigger on_auth_user_created_whatsapp after insert on auth.users
for each row execute function private.handle_new_whatsapp_user();
