set lock_timeout='5s';set statement_timeout='15s';
CREATE OR REPLACE FUNCTION private.inbox_peer_for_actor_v1(p_conversation uuid, p_actor uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select (min(m.user_id::text) filter(where m.user_id<>p_actor))::uuid
 from public.conversation_members m
 where m.conversation_id=p_conversation and p_actor is not null
 having count(*)=2 and count(*) filter(where m.user_id=p_actor)=1
 and count(*) filter(where m.user_id<>p_actor)=1
$function$

;
REVOKE ALL ON FUNCTION private.inbox_peer_for_actor_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.follow_inbox_peer_v1(p_conversation uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); peer uuid:=private.inbox_peer_for_actor_v1(p_conversation,actor); rel jsonb;
begin
 if peer is null then return false; end if;
 rel:=public.relationship_state(peer);
 if rel->'blocked' is distinct from 'false'::jsonb or rel->'blocked_by_other' is distinct from 'false'::jsonb then return false; end if;
 if not exists(select 1 from public.profiles where id=peer and status='active') then return false; end if;
 insert into public.follows(follower_id,followed_id) values(actor,peer) on conflict(follower_id,followed_id) do nothing;
 return exists(select 1 from public.follows where follower_id=actor and followed_id=peer);
end $function$

;
REVOKE ALL ON FUNCTION public.follow_inbox_peer_v1(uuid) FROM PUBLIC,anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION public.follow_inbox_peer_v1(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.load_inbox_peer_header_v1(p_conversation uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare peer uuid:=private.inbox_peer_for_actor_v1(p_conversation,auth.uid()); rel jsonb; who jsonb;
begin
 if peer is null then return null; end if;
 rel:=public.relationship_state(peer);
 if rel->'blocked' is distinct from 'false'::jsonb or rel->'blocked_by_other' is distinct from 'false'::jsonb then return null; end if;
 select jsonb_build_object('id',p.id,'public_id',p.public_id::text,'name',p.display_name,'avatar_url',p.avatar_url)
 into who from public.profiles p where p.id=peer and p.status='active';
 if who is null then return null; end if;
 return who||jsonb_build_object('levels',public.load_public_profile_levels(peer),'premium',public.load_profile_premium_status(peer),
 'roles',public.load_public_profile_posts_v1(peer),'following',rel->'following');
end $function$

;
REVOKE ALL ON FUNCTION public.load_inbox_peer_header_v1(uuid) FROM PUBLIC,anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION public.load_inbox_peer_header_v1(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.load_inbox_peer_room_v1(p_conversation uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare peer uuid:=private.inbox_peer_for_actor_v1(p_conversation,auth.uid()); rel jsonb; location jsonb; room_key uuid;
begin
 if peer is null then return null; end if;
 rel:=public.relationship_state(peer);
 if rel->'following' is distinct from 'true'::jsonb or rel->'blocked' is distinct from 'false'::jsonb or rel->'blocked_by_other' is distinct from 'false'::jsonb then return null; end if;
 if not exists(select 1 from public.profiles where id=peer and status='active') then return null; end if;
 -- Staff inspection does not implicitly override a user's opt-out in social Track.
 if exists(select 1 from private.user_presence p where p.user_id=peer and p.show_online is false) then return null; end if;
 location:=public.get_profile_room_presence(peer);
 if location->'online' is distinct from 'true'::jsonb or location->'active_room_is_live' is distinct from 'true'::jsonb or location->>'active_room_id' is null then return null; end if;
 room_key:=(location->>'active_room_id')::uuid;
 if not exists(select 1 from public.rooms r where r.id=room_key and r.is_live is true and r.visibility::text='public') then return null; end if;
 if exists(select 1 from private.owner_room_freeze_v149 f where f.room_id=room_key and f.frozen) then return null; end if;
 if exists(select 1 from private.room_access_blocks b where b.room_id=room_key and b.user_id=auth.uid() and b.active and (b.expires_at is null or b.expires_at>now())) then return null; end if;
 -- A public-live discovery row is not authorization to disclose location.
 -- Use the unchanged normal room entry policy before returning the room.
 if (public.load_room_entry_policy(room_key)->'can_enter') is distinct from 'true'::jsonb then return null; end if;
 return jsonb_build_object('room_id',room_key,'title',location->'active_room_name');
end $function$

;
REVOKE ALL ON FUNCTION public.load_inbox_peer_room_v1(uuid) FROM PUBLIC,anon,authenticated,service_role; GRANT EXECUTE ON FUNCTION public.load_inbox_peer_room_v1(uuid) TO authenticated;
