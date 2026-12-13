do $check$ begin
if md5(pg_get_functiondef('private.profile_room_snapshot(uuid,uuid)'::regprocedure))<>'62e22e8395c2ebb63f8dab549d2e6fac' then raise exception 'PRIVACY_CONSUMER_BASELINE_CHANGED';end if;
if md5(pg_get_functiondef('public.load_my_visitors(integer)'::regprocedure))<>'a78e7ea0cfeb20f0ecc66c25514a1113' then raise exception 'PRIVACY_CONSUMER_BASELINE_CHANGED';end if;
if md5(pg_get_functiondef('public.load_profiles_i_visited(integer)'::regprocedure))<>'4758299ea2f3f1e93d122b3156a5ce11' then raise exception 'PRIVACY_CONSUMER_BASELINE_CHANGED';end if;
if md5(pg_get_functiondef('public.track_profile_visit(uuid)'::regprocedure))<>'215f7a6f1b682129e1c16ec59ba5e6f9' then raise exception 'PRIVACY_CONSUMER_BASELINE_CHANGED';end if;
end $check$;
CREATE OR REPLACE FUNCTION private.profile_room_snapshot(p_target uuid, p_actor uuid)
 RETURNS TABLE(online boolean, active_room_id uuid, active_room_public_id bigint, active_room_name text, active_room_avatar_url text, active_room_count bigint, active_room_is_live boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with flags as (
    select
      (
        coalesce((select up.show_online from private.user_presence up where up.user_id=p_target),true)
        or private.has_permission_for_user('profiles.manage',p_target,p_actor)
      ) as visible,
      coalesce((select up.online and up.last_heartbeat_at > now()-interval '90 seconds' from private.user_presence up where up.user_id=p_target),false) as actual_online
  ), target_room as (
    select r.id,r.public_id,r.name,coalesce(r.avatar_url,r.cover_url) as avatar_url,r.is_live
    from public.room_members rm
    join public.rooms r on r.id=rm.room_id
    where rm.user_id=p_target and (p_actor=p_target or not private.svip_privacy_effective_v4(p_target,'anti_tracking'))
      and rm.left_at is null
      and rm.last_active_at > now()-interval '2 minutes'
      and r.is_live=true
      and r.visibility='public'
    order by rm.last_active_at desc
    limit 1
  ), room_count as (
    select tr.id as room_id,count(distinct rm.user_id)::bigint as n
    from target_room tr
    join public.room_members rm on rm.room_id=tr.id
    where rm.left_at is null and rm.last_active_at > now()-interval '3 minutes'
    group by tr.id
  )
  select
    case when f.visible then f.actual_online else null end,
    case when f.visible then tr.id else null end,
    case when f.visible then tr.public_id else null end,
    case when f.visible then tr.name else null end,
    case when f.visible then tr.avatar_url else null end,
    case when f.visible then coalesce(rc.n,0) else null end,
    case when f.visible then tr.is_live else null end
  from flags f
  left join target_room tr on f.visible
  left join room_count rc on rc.room_id=tr.id;
$function$
;

CREATE OR REPLACE FUNCTION public.load_my_visitors(p_days integer DEFAULT 10)
 RETURNS TABLE(visitor_id uuid, public_id bigint, display_name text, avatar_url text, is_verified boolean, vip_level integer, frame_code text, badge_code text, medal_code text, entry_code text, last_visit timestamp with time zone, visit_count bigint, online boolean, active_room_id uuid, active_room_public_id bigint, active_room_name text, active_room_avatar_url text, active_room_count bigint, active_room_is_live boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with standard_visitors as (with visits as (
    select v.visitor_id,max(v.visited_at) as last_visit,count(*)::bigint as visit_count
    from public.profile_visits v
    where v.visited_id=auth.uid()
      and v.visited_at >= now()-make_interval(days=>greatest(1,least(coalesce(p_days,10),90)))
    group by v.visitor_id
  )
  select p.id,p.public_id,p.display_name,p.avatar_url,p.is_verified,p.vip_level,p.frame_code,p.badge_code,p.medal_code,p.entry_code,
         v.last_visit,v.visit_count,
         snap.online,snap.active_room_id,snap.active_room_public_id,snap.active_room_name,snap.active_room_avatar_url,snap.active_room_count,snap.active_room_is_live
  from visits v
  join public.profiles p on p.id=v.visitor_id and p.status='active'
  left join lateral private.profile_room_snapshot(p.id,auth.uid()) snap on true
  where not exists(
    select 1 from public.user_blocks b
    where (b.blocker_id=auth.uid() and b.blocked_id=p.id)
       or (b.blocker_id=p.id and b.blocked_id=auth.uid())
  )
  order by v.last_visit desc), anonymous_visitors as(
 select max(visited_at) last_visit,count(*)::bigint visit_count from private.svip_anonymous_profile_visits_v4 where visited_id=auth.uid() and visited_at>=now()-make_interval(days=>greatest(1,least(coalesce(p_days,10),90))) having count(*)>0
)
select * from standard_visitors
union all
select null::uuid,null::bigint,'Mystery user'::text,null::text,false,0::integer,null::text,null::text,null::text,null::text,a.last_visit,a.visit_count,false,null::uuid,null::bigint,null::text,null::text,0::bigint,false from anonymous_visitors a
order by last_visit desc;
$function$
;

CREATE OR REPLACE FUNCTION public.load_profiles_i_visited(p_days integer DEFAULT 10)
 RETURNS TABLE(visitor_id uuid, public_id bigint, display_name text, avatar_url text, is_verified boolean, vip_level integer, frame_code text, badge_code text, medal_code text, entry_code text, last_visit timestamp with time zone, visit_count bigint, online boolean, active_room_id uuid, active_room_public_id bigint, active_room_name text, active_room_avatar_url text, active_room_count bigint, active_room_is_live boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with visits as (
    select v.visited_id as target_id,max(v.visited_at) as last_visit,count(*)::bigint as visit_count
    from (select visitor_id,visited_id,visited_at from public.profile_visits union all select visitor_id,visited_id,visited_at from private.svip_anonymous_profile_visits_v4) v
    where v.visitor_id=auth.uid()
      and v.visited_at >= now()-make_interval(days=>greatest(1,least(coalesce(p_days,10),90)))
    group by v.visited_id
  )
  select p.id,p.public_id,p.display_name,p.avatar_url,p.is_verified,p.vip_level,p.frame_code,p.badge_code,p.medal_code,p.entry_code,
         v.last_visit,v.visit_count,
         snap.online,snap.active_room_id,snap.active_room_public_id,snap.active_room_name,snap.active_room_avatar_url,snap.active_room_count,snap.active_room_is_live
  from visits v
  join public.profiles p on p.id=v.target_id and p.status='active'
  left join lateral private.profile_room_snapshot(p.id,auth.uid()) snap on true
  where not exists(
    select 1 from public.user_blocks b
    where (b.blocker_id=auth.uid() and b.blocked_id=p.id)
       or (b.blocker_id=p.id and b.blocked_id=auth.uid())
  )
  order by v.last_visit desc;
$function$
;

CREATE OR REPLACE FUNCTION public.track_profile_visit(p_visited uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid := auth.uid();
begin
  if me is null or p_visited is null or p_visited=me then return; end if;
  if exists(select 1 from public.user_blocks b where (b.blocker_id=me and b.blocked_id=p_visited) or (b.blocker_id=p_visited and b.blocked_id=me)) then return; end if;
  if exists(select 1 from public.profile_visits v where v.visitor_id=me and v.visited_id=p_visited and v.visited_at > now()-interval '30 minutes') or exists(select 1 from private.svip_anonymous_profile_visits_v4 v where v.visitor_id=me and v.visited_id=p_visited and v.visited_at>now()-interval '30 minutes') then return; end if;
  if private.svip_privacy_effective_v4(me,'ghost_visit') then insert into private.svip_anonymous_profile_visits_v4(visitor_id,visited_id) values(me,p_visited);else insert into public.profile_visits(visitor_id,visited_id) values(me,p_visited);end if;
end;
$function$
;

