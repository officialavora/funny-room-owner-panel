-- Complete existing Stage text/invite contracts in Production; preserve canonical admission/notifier/read helpers.
CREATE OR REPLACE FUNCTION private.check_dm_content_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if tg_op='UPDATE' and new.body is not distinct from old.body and new.media_path is not distinct from old.media_path
    and new.media_type is not distinct from old.media_type and new.media_name is not distinct from old.media_name
    and new.media_size is not distinct from old.media_size and new.media_duration_ms is not distinct from old.media_duration_ms
    and new.sender_id is not distinct from old.sender_id and new.conversation_id is not distinct from old.conversation_id then return new; end if;
 if new.sender_id is distinct from auth.uid() or not private.dm_thread_send_allowed_v1(new.conversation_id) then
   raise exception 'Only accepted friends can send Inbox messages' using errcode='42501';
 end if;
 if tg_op='UPDATE' and (new.sender_id is distinct from old.sender_id or new.conversation_id is distinct from old.conversation_id) then
   raise exception 'Cannot move an Inbox message' using errcode='42501';
 end if;
 if new.media_path is not null and (split_part(new.media_path,'/',1)<>new.conversation_id::text
   or split_part(new.media_path,'/',2)<>new.sender_id::text or split_part(new.media_path,'/',3)='') then
   raise exception 'Invalid Inbox attachment scope' using errcode='42501';
 end if;
 return new;
end $function$
;
CREATE OR REPLACE FUNCTION private.dm_contact_role_v1(who uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(private.is_founder(who),false)
 or exists(select 1 from public.seller_profiles s where s.user_id=who and s.status='active')
 or exists(select 1 from private.role_assignments r where r.user_id=who and r.status='active'
   and r.role_key in ('coin_seller','merchant') and (r.starts_at is null or r.starts_at<=now())
   and (r.expires_at is null or r.expires_at>now()))
$function$
;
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
CREATE OR REPLACE FUNCTION private.dm_thread_send_allowed_v1(p_conversation uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select count(*)=2 and count(*) filter(where m.user_id=auth.uid())=1
  and coalesce(bool_and(private.dm_pair_allowed_v1(auth.uid(),m.user_id))
   filter(where m.user_id<>auth.uid()),false)
 from public.conversation_members m where m.conversation_id=p_conversation
$function$
;
REVOKE ALL ON FUNCTION private.dm_contact_role_v1(uuid),private.dm_pair_allowed_v1(uuid,uuid),private.dm_thread_send_allowed_v1(uuid),private.check_dm_content_v1() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER check_dm_content_v1 BEFORE INSERT OR UPDATE OF sender_id,conversation_id,body,media_path,media_type,media_name,media_size,media_duration_ms ON public.direct_messages FOR EACH ROW EXECUTE FUNCTION private.check_dm_content_v1();
create table private.inbox_room_invites_v1(
 message_id bigint primary key references public.direct_messages(id) on delete cascade,
 notification_id uuid unique references public.user_notifications(id) on delete set null,
 actor_id uuid not null references public.profiles(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 room_id uuid references public.rooms(id) on delete set null,
 request_id uuid not null,
 issued_at timestamptz not null default pg_catalog.statement_timestamp(),
 unique(actor_id,request_id)
);
alter table private.inbox_room_invites_v1 enable row level security;
revoke all on private.inbox_room_invites_v1 from public,anon,authenticated;
create index inbox_room_invites_actor_recent_v1 on private.inbox_room_invites_v1(actor_id,issued_at desc);


REVOKE ALL ON private.inbox_room_invites_v1 FROM service_role;
CREATE OR REPLACE FUNCTION public.load_my_direct_messages_with_invites_v1(p_conversation uuid)
 RETURNS SETOF jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid();
begin
 if not private.is_conversation_member(p_conversation,actor) then raise exception using errcode='42501',message='Conversation membership required'; end if;
 return query
 select shown.msg ||
    case when i.message_id is null then '{}'::jsonb
         else pg_catalog.jsonb_build_object('room_invite',case when scope.can_preview is true
           then pg_catalog.jsonb_build_object('version',1,'room_id',r.id,'title',pg_catalog.left(r.name,90),
               'avatar_url',pg_catalog.left(coalesce(nullif(r.avatar_url,''),r.cover_url),2048),
               'can_enter',i.recipient_id=actor)
           else '{"version":1,"can_enter":false}'::jsonb end) end
 from public.load_my_direct_messages(p_conversation) with ordinality as shown(msg,pos)
 left join private.inbox_room_invites_v1 i on i.message_id=(shown.msg->>'id')::bigint
   and i.actor_id=(shown.msg->>'sender_id')::uuid and actor in(i.actor_id,i.recipient_id)
 left join public.rooms r on r.id=i.room_id
 left join public.user_notifications n on n.id=i.notification_id and n.user_id=i.recipient_id and n.kind='room_invite' and n.room_id=i.room_id
 left join lateral (select case when r.id is null or not r.is_live or n.id is null
    or n.available_at>now() or n.created_at>now() or n.created_at<now()-interval '30 minutes'
    or n.room_invite_used_at is not null or n.room_invite_revoked_at is not null or n.dismissed_at is not null
    or not coalesce(private.dm_pair_allowed_v1(i.actor_id,i.recipient_id),false)
    then false else (public.load_room_entry_policy(r.id)->'can_enter')='true'::jsonb end can_preview) scope on i.message_id is not null
 order by shown.pos;
end $function$
;
CREATE OR REPLACE FUNCTION public.load_my_inbox_room_invite_friends_v1()
 RETURNS TABLE(user_id uuid, public_id bigint, display_name text, avatar_url text, is_verified boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select f.user_id,f.public_id,f.display_name,f.avatar_url,f.is_verified
 from public.load_my_friends() f
 where auth.uid() is not null and private.dm_pair_allowed_v1(auth.uid(),f.user_id)
 order by lower(f.display_name),f.public_id
$function$
;
CREATE OR REPLACE FUNCTION public.send_my_inbox_room_invite_v1(p_recipient uuid, p_room uuid, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor uuid:=auth.uid(); r public.rooms%rowtype; c uuid; message_key bigint; receipt uuid;
 existing private.inbox_room_invites_v1%rowtype;
begin
 if actor is null or p_recipient is null or p_room is null or p_request is null or actor=p_recipient then
   raise exception 'Room invitation unavailable' using errcode='42501';
 end if;
 -- Serialize invitation rate and idempotency for the current actor only.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('inbox-room-invite:'||actor::text,0));
 if not coalesce(private.dm_pair_allowed_v1(actor,p_recipient),false)
 or not exists(select 1 from public.friend_requests f where f.status='accepted'
  and ((f.requester_id=actor and f.addressee_id=p_recipient) or (f.requester_id=p_recipient and f.addressee_id=actor))) then
  raise exception 'Room invitation unavailable' using errcode='42501';
 end if;
 select * into existing from private.inbox_room_invites_v1 i where i.actor_id=actor and i.request_id=p_request;
 if found then
  if existing.recipient_id is distinct from p_recipient or existing.room_id is distinct from p_room then
   raise exception 'Invitation request does not match' using errcode='22023';
  end if;
  return pg_catalog.jsonb_build_object('message_id',existing.message_id::text,'room_id',existing.room_id);
 end if;
 select * into r from public.rooms where id=p_room;
 if r.id is null or not r.is_live or
    (public.load_room_entry_policy(p_room)->'can_enter') is distinct from 'true'::jsonb
    or not exists(select 1 from public.room_members m where m.room_id=p_room and m.user_id=actor
         and m.left_at is null and m.last_active_at>now()-interval '3 minutes') then
  raise exception 'Room invitation unavailable' using errcode='42501';
 end if;
 -- No invitation may be sent to a member currently blocked from the room.
 if exists(select 1 from private.room_access_blocks b where b.room_id=p_room and b.user_id=p_recipient
   and b.active and (b.expires_at is null or b.expires_at>now())) then
  raise exception 'Room invitation unavailable' using errcode='42501';
 end if;
 if (select count(*) from private.inbox_room_invites_v1 i
       where i.actor_id=actor and i.issued_at>now()-interval '1 minute')>=5 then
  raise exception 'Please wait before sharing another room' using errcode='P0001';
 end if;
 c:=private.ensure_direct_conversation(actor,p_recipient);
 if c is null then raise exception 'Room invitation unavailable' using errcode='42501'; end if;
 -- All normal messaging moderation, runtime, audit, and realtime triggers run.
 insert into public.direct_messages(conversation_id,sender_id,body)
 values(c,actor,'Room invitation') returning id into message_key;
 -- Existing notifier owns the recipient/room advisory lock and revocation semantics.
 perform private.notify_room_user(p_recipient,'room_invite','Room invite','Room invitation',p_room);
 select n.id into strict receipt from public.user_notifications n
 where n.user_id=p_recipient and n.room_id=p_room and n.kind='room_invite'
 and n.room_invite_used_at is null and n.room_invite_revoked_at is null;
 insert into private.inbox_room_invites_v1(message_id,notification_id,actor_id,recipient_id,room_id,request_id)
 values(message_key,receipt,actor,p_recipient,p_room,p_request);
 return pg_catalog.jsonb_build_object('message_id',message_key::text,'room_id',p_room);
end $function$
;
CREATE OR REPLACE FUNCTION public.send_my_inbox_text_v1(p_conversation uuid, p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); msg public.direct_messages;
begin
 if actor is null then
   raise exception 'Only accepted friends can send Inbox messages' using errcode='42501';
 end if;
 if length(btrim(coalesce(p_body,'')))<1 or length(p_body)>2000 then
   raise exception 'Enter a message of 1–2000 characters' using errcode='22023';
 end if;
 insert into public.direct_messages(conversation_id,sender_id,body)
 values(p_conversation,actor,btrim(p_body)) returning * into msg;
 return jsonb_build_object('id',msg.id,'sender_id',msg.sender_id,'body',msg.body,'created_at',msg.created_at,
          'delivered_at',msg.delivered_at,'read_at',msg.read_at,'media_path',null,'media_type',null,'media_name',null,'media_size',null);
end $function$
;
REVOKE ALL ON FUNCTION public.load_my_direct_messages_with_invites_v1(uuid),public.load_my_inbox_room_invite_friends_v1(),public.send_my_inbox_room_invite_v1(uuid,uuid,uuid),public.send_my_inbox_text_v1(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.load_my_direct_messages_with_invites_v1(uuid),public.load_my_inbox_room_invite_friends_v1(),public.send_my_inbox_room_invite_v1(uuid,uuid,uuid),public.send_my_inbox_text_v1(uuid,text) TO authenticated;
NOTIFY pgrst,'reload schema';

