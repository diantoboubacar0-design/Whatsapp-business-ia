-- Cover the composite foreign key from message_events to campaign_recipients.
create index message_events_recipient_user_idx on public.message_events (recipient_id, user_id);
