-- Preserve consent history: users may not delete contacts or forge audit events.
drop policy if exists contacts_owner_all on public.contacts;
create policy contacts_select_own on public.contacts for select to authenticated
using ((select auth.uid()) = user_id);
create policy contacts_insert_own on public.contacts for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy contacts_update_own on public.contacts for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
revoke delete on public.contacts from authenticated;

drop policy if exists consent_events_insert_own on public.consent_events;
revoke insert, update, delete on public.consent_events from authenticated;
