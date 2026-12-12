-- Consent audit is recorded automatically, and draft recipient snapshots
-- can only include contacts owned by the current user with active consent.
alter table public.campaign_recipients add constraint campaign_recipients_id_user_key unique (id, user_id);
alter table public.message_events drop constraint message_events_recipient_id_fkey;
alter table public.message_events add constraint message_events_recipient_user_fkey
  foreign key (recipient_id, user_id) references public.campaign_recipients(id, user_id) on delete cascade;

create policy "campaign_recipients_insert_eligible_own"
on public.campaign_recipients for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.campaigns c where c.id = campaign_id and c.user_id = (select auth.uid()))
  and exists (select 1 from public.contacts ct where ct.id = contact_id and ct.user_id = (select auth.uid()) and ct.consent_status = true)
  and not exists (
    select 1 from public.suppressions s
    join public.contacts ct on ct.user_id = s.user_id and ct.phone_e164 = s.phone_e164
    where ct.id = contact_id and s.user_id = (select auth.uid())
  )
);
grant insert on public.campaign_recipients to authenticated;

create or replace function private.audit_contact_consent_changes()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and auth.uid() <> new.user_id then
    raise exception 'Not allowed to record consent for another account';
  end if;
  if tg_op = 'INSERT' then
    if new.consent_status then
      insert into public.consent_events (user_id, contact_id, event_type, source, occurred_at)
      values (new.user_id, new.id, 'granted', coalesce(new.consent_source, 'dashboard'), coalesce(new.consent_at, now()));
    end if;
    return new;
  end if;
  if new.consent_status is distinct from old.consent_status then
    insert into public.consent_events (user_id, contact_id, event_type, source, occurred_at)
    values (new.user_id, new.id, case when new.consent_status then 'granted' else 'revoked' end,
      coalesce(new.consent_source, 'dashboard'),
      case when new.consent_status then coalesce(new.consent_at, now()) else now() end);
  end if;
  return new;
end;
$$;
revoke all on function private.audit_contact_consent_changes() from public, anon, authenticated;
drop trigger if exists audit_contact_consent_changes on public.contacts;
create trigger audit_contact_consent_changes
after insert or update of consent_status on public.contacts
for each row execute function private.audit_contact_consent_changes();
