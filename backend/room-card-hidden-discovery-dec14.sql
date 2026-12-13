-- Apply the existing Founder discovery choice to both card-preview API versions.
-- Existing authentication, payload, RLS, function ACLs and room admission stay intact.
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='15s';
DO $patch$
DECLARE original text; prior_acl aclitem[]; prior_actor text;
BEGIN
 original:=pg_get_functiondef('room_preview_api_v1.members(uuid[])'::regprocedure);
 IF original IS DISTINCT FROM $baseline$CREATE OR REPLACE FUNCTION room_preview_api_v1.members(p_rooms uuid[])
 RETURNS TABLE(room_id uuid, members jsonb, lucky_bag_open boolean, lucky_bag_expires_at timestamp with time zone, server_now timestamp with time zone, valid_until timestamp with time zone, activities jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid;
begin
 actor:=customer_service_api_v1.assert_actor();
 if coalesce(cardinality(p_rooms),0)>1000 then raise exception using errcode='22023',message='TOO_MANY_ROOMS';end if;
 return query
 with requested as (select distinct unnest(p_rooms) id),visible_rooms as (
  select r.id,r.owner_id from requested q join public.rooms r on r.id=q.id
  join public.profiles owner_profile on owner_profile.id=r.owner_id and owner_profile.status::text='active'
  where r.visibility::text in ('public','locked')
   and not exists(select 1 from private.room_access_blocks b where b.room_id=r.id and b.user_id=actor and b.active and (b.expires_at is null or b.expires_at>now()))
   and not exists(select 1 from public.user_blocks b where (b.blocker_id=actor and b.blocked_id=r.owner_id) or (b.blocker_id=r.owner_id and b.blocked_id=actor))
 )
 select r.id,coalesce(m.people,'[]'::jsonb),false,null::timestamptz,now(),
  least(now()+interval '30 seconds',coalesce(m.until_at,now()+interval '30 seconds')),'[]'::jsonb
 from visible_rooms r left join lateral (
  select jsonb_agg(jsonb_build_object('user_id',x.user_id,'display_name',x.display_name,'avatar_url',x.avatar_url,'room_role',x.room_role,'vip_level',x.vip_level,'svip_level',x.svip_level) order by x.priority,x.svip_level desc,x.vip_level desc,x.joined_at,x.user_id) people,
   min(x.last_active_at+interval '2 minutes') until_at
  from (
   select rm.user_id,p.display_name,p.avatar_url,rm.joined_at,rm.last_active_at,
    case when rm.user_id=r.owner_id then 'owner' when rm.role::text in ('host','cohost','moderator','admin') then 'admin' else 'member' end room_role,
    greatest(0,least(100,coalesce(p.vip_level,0))) vip_level,coalesce(s.tier,0)::integer svip_level,
    case when rm.user_id=r.owner_id then 0 when rm.role::text in ('host','cohost','moderator','admin') then 1 else 2 end priority
   from public.room_members rm join public.profiles p on p.id=rm.user_id
   left join lateral (select sm.tier from private.svip_memberships sm where sm.user_id=rm.user_id and sm.status='active' and sm.starts_at<=now() and (sm.permanent or sm.ends_at>now()) order by sm.tier desc limit 1) s on true
   where rm.room_id=r.id and rm.left_at is null and rm.last_active_at>now()-interval '2 minutes' and p.status::text='active'
    and coalesce((select up.show_online from private.user_presence up where up.user_id=rm.user_id),true)
    and not exists(select 1 from public.user_blocks b where (b.blocker_id=actor and b.blocked_id=rm.user_id) or (b.blocker_id=rm.user_id and b.blocked_id=actor))
    and not exists(select 1 from private.room_access_blocks b where b.room_id=r.id and b.user_id=rm.user_id and b.active and (b.expires_at is null or b.expires_at>now()))
   order by priority,svip_level desc,vip_level desc,rm.joined_at,rm.user_id limit 5
  ) x
 ) m on true;
end
$function$
$baseline$ THEN RAISE EXCEPTION 'PREVIEW_BASELINE_CHANGED'; END IF;
 IF to_regclass('private.founder_hidden_rooms_v1') IS NULL THEN RAISE EXCEPTION 'HIDDEN_ROOM_POLICY_MISSING'; END IF;
 SELECT proacl INTO prior_acl FROM pg_proc WHERE oid='room_preview_api_v1.members(uuid[])'::regprocedure;
 prior_actor:=pg_get_functiondef('customer_service_api_v1.assert_actor()'::regprocedure);
 EXECUTE $replacement$CREATE OR REPLACE FUNCTION room_preview_api_v1.members(p_rooms uuid[])
 RETURNS TABLE(room_id uuid, members jsonb, lucky_bag_open boolean, lucky_bag_expires_at timestamp with time zone, server_now timestamp with time zone, valid_until timestamp with time zone, activities jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid;
begin
 actor:=customer_service_api_v1.assert_actor();
 if coalesce(cardinality(p_rooms),0)>1000 then raise exception using errcode='22023',message='TOO_MANY_ROOMS';end if;
 return query
 with requested as (select distinct unnest(p_rooms) id),visible_rooms as (
  select r.id,r.owner_id from requested q join public.rooms r on r.id=q.id
  join public.profiles owner_profile on owner_profile.id=r.owner_id and owner_profile.status::text='active'
  where r.visibility::text in ('public','locked')
   and not exists(select 1 from private.founder_hidden_rooms_v1 h where h.room_id=r.id)
   and not exists(select 1 from private.room_access_blocks b where b.room_id=r.id and b.user_id=actor and b.active and (b.expires_at is null or b.expires_at>now()))
   and not exists(select 1 from public.user_blocks b where (b.blocker_id=actor and b.blocked_id=r.owner_id) or (b.blocker_id=r.owner_id and b.blocked_id=actor))
 )
 select r.id,coalesce(m.people,'[]'::jsonb),false,null::timestamptz,now(),
  least(now()+interval '30 seconds',coalesce(m.until_at,now()+interval '30 seconds')),'[]'::jsonb
 from visible_rooms r left join lateral (
  select jsonb_agg(jsonb_build_object('user_id',x.user_id,'display_name',x.display_name,'avatar_url',x.avatar_url,'room_role',x.room_role,'vip_level',x.vip_level,'svip_level',x.svip_level) order by x.priority,x.svip_level desc,x.vip_level desc,x.joined_at,x.user_id) people,
   min(x.last_active_at+interval '2 minutes') until_at
  from (
   select rm.user_id,p.display_name,p.avatar_url,rm.joined_at,rm.last_active_at,
    case when rm.user_id=r.owner_id then 'owner' when rm.role::text in ('host','cohost','moderator','admin') then 'admin' else 'member' end room_role,
    greatest(0,least(100,coalesce(p.vip_level,0))) vip_level,coalesce(s.tier,0)::integer svip_level,
    case when rm.user_id=r.owner_id then 0 when rm.role::text in ('host','cohost','moderator','admin') then 1 else 2 end priority
   from public.room_members rm join public.profiles p on p.id=rm.user_id
   left join lateral (select sm.tier from private.svip_memberships sm where sm.user_id=rm.user_id and sm.status='active' and sm.starts_at<=now() and (sm.permanent or sm.ends_at>now()) order by sm.tier desc limit 1) s on true
   where rm.room_id=r.id and rm.left_at is null and rm.last_active_at>now()-interval '2 minutes' and p.status::text='active'
    and coalesce((select up.show_online from private.user_presence up where up.user_id=rm.user_id),true)
    and not exists(select 1 from public.user_blocks b where (b.blocker_id=actor and b.blocked_id=rm.user_id) or (b.blocker_id=rm.user_id and b.blocked_id=actor))
    and not exists(select 1 from private.room_access_blocks b where b.room_id=r.id and b.user_id=rm.user_id and b.active and (b.expires_at is null or b.expires_at>now()))
   order by priority,svip_level desc,vip_level desc,rm.joined_at,rm.user_id limit 5
  ) x
 ) m on true;
end
$function$
$replacement$;
 IF (SELECT proacl FROM pg_proc WHERE oid='room_preview_api_v1.members(uuid[])'::regprocedure) IS DISTINCT FROM prior_acl THEN RAISE EXCEPTION 'PREVIEW_ACL_CHANGED'; END IF;
 IF pg_get_functiondef('customer_service_api_v1.assert_actor()'::regprocedure) IS DISTINCT FROM prior_actor THEN RAISE EXCEPTION 'ACTOR_GUARD_CHANGED'; END IF;
END $patch$;
NOTIFY pgrst,'reload schema';

