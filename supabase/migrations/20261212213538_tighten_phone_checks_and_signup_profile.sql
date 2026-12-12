-- Correct E.164 constraints, index foreign keys, and create a profile on signup.
alter table public.contacts drop constraint contacts_phone_e164_check;
alter table public.contacts add constraint contacts_phone_e164_check
  check (left(phone_e164, 1) = '+' and substring(phone_e164 from 2) ~ '^[1-9][0-9]{7,14}$');
alter table public.suppressions drop constraint suppressions_phone_e164_check;
alter table public.suppressions add constraint suppressions_phone_e164_check
  check (left(phone_e164, 1) = '+' and substring(phone_e164 from 2) ~ '^[1-9][0-9]{7,14}$');

create index campaign_recipients_campaign_user_idx on public.campaign_recipients (campaign_id, user_id);
create index campaign_recipients_contact_user_idx on public.campaign_recipients (contact_id, user_id);
create index consent_events_contact_user_idx on public.consent_events (contact_id, user_id);
create index group_members_group_user_idx on public.group_members (group_id, user_id);
create index group_members_contact_user_idx on public.group_members (contact_id, user_id);
create index message_events_recipient_idx on public.message_events (recipient_id);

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
drop trigger if exists on_auth_user_created_whatsapp on auth.users;
create trigger on_auth_user_created_whatsapp after insert on auth.users
for each row execute function private.handle_new_whatsapp_user();
