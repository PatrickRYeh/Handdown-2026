-- Messages a seller from a listing: finds or opens the chat and adds the
-- message, all or nothing. The seller comes from the listing, never the caller.
-- The sender picks the message id, so trying again can't post it twice.
create function public.start_conversation(p_listing_id uuid, p_message_id uuid, p_message text)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_uid    uuid := (select auth.uid());
  v_seller uuid;
  v_status public.listing_status;
  v_id     uuid;
begin
  select offering_uid, status into v_seller, v_status
  from public.listings where id = p_listing_id and status <> 'deleted';

  select id into v_id from public.conversations
  where listing_id = p_listing_id and buyer_uid = v_uid and seller_uid = v_seller;

  if v_id is null then
    -- An existing chat can carry on after a sale, but a new one can't start.
    if v_status is distinct from 'active' then
      raise exception 'Listing unavailable';
    end if;
    insert into public.conversations (listing_id, buyer_uid, seller_uid)
    values (p_listing_id, v_uid, v_seller)
    on conflict (listing_id, buyer_uid, seller_uid) do nothing;
    -- Read it back, in case another tap opened it a moment earlier.
    select id into v_id from public.conversations
    where listing_id = p_listing_id and buyer_uid = v_uid and seller_uid = v_seller;
  end if;

  insert into public.messages (id, conversation_id, sender_uid, content)
  values (p_message_id, v_id, v_uid, p_message)
  on conflict (id) do nothing;
  return v_id;
end;
$$;
revoke execute on function public.start_conversation(uuid, uuid, text) from public, anon;
grant execute on function public.start_conversation(uuid, uuid, text) to authenticated;
