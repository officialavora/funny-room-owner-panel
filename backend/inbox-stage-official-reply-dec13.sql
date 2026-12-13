DO $guard$ BEGIN IF pg_get_functiondef('private.dm_pair_allowed_v1(uuid,uuid)'::regprocedure) IS DISTINCT FROM $baseline$CREATE OR REPLACE FUNCTION private.dm_pair_allowed_v1(actor uuid, peer uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select actor is not null and peer is not null and actor<>peer
 and exists(select 1 from public.profiles p where p.id=actor and p.status='active')
 and exists(select 1 from public.profiles p where p.id=peer and p.status='active')
 and not exists(select 1 from public.user_blocks b
   where (b.blocker_id=actor and b.blocked_id=peer) or (b.blocker_id=peer and b.blocked_id=actor))
 and (
  exists(select 1 from public.friend_requests f where f.status='accepted'
    and ((f.requester_id=actor and f.addressee_id=peer) or (f.requester_id=peer and f.addressee_id=actor)))
  or private.dm_contact_role_v1(peer)
 )
$function$
$baseline$ THEN RAISE EXCEPTION 'INBOX_PAIR_SOURCE_CHANGED';END IF;END $guard$;
CREATE OR REPLACE FUNCTION private.dm_pair_allowed_v1(actor uuid, peer uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select actor is not null and peer is not null and actor<>peer
 and exists(select 1 from public.profiles p where p.id=actor and p.status='active')
 and exists(select 1 from public.profiles p where p.id=peer and p.status='active')
 and not exists(select 1 from public.user_blocks b
   where (b.blocker_id=actor and b.blocked_id=peer) or (b.blocker_id=peer and b.blocked_id=actor))
 and (
  exists(select 1 from public.friend_requests f where f.status='accepted'
    and ((f.requester_id=actor and f.addressee_id=peer) or (f.requester_id=peer and f.addressee_id=actor)))
  or private.dm_contact_role_v1(peer)
  or (private.dm_contact_role_v1(actor) and exists(
    select 1 from public.conversation_members mine
    join public.conversation_members other on other.conversation_id=mine.conversation_id and other.user_id=peer
    join public.direct_messages initiated on initiated.conversation_id=mine.conversation_id and initiated.sender_id=peer and initiated.deleted_at is null
    where mine.user_id=actor
      and (select count(*) from public.conversation_members members where members.conversation_id=mine.conversation_id)=2
  ))
 )
$function$
;

