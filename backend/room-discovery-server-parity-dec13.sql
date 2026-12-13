do $check$ begin if to_regclass('private.founder_hidden_rooms_v1') is not null then raise exception 'DISCOVERY_PARITY_ALREADY_PRESENT';end if;
if md5(pg_get_functiondef('public.get_room_discovery(text,integer)'::regprocedure))<>'f23fb1545054608d7bfdf1b671c9c6f8' then raise exception 'DISCOVERY_BASELINE_CHANGED';end if;
if md5(pg_get_functiondef('public.get_room_discovery_v2(text,integer)'::regprocedure))<>'6235f380c210e4479e7d17278896f1d0' then raise exception 'DISCOVERY_BASELINE_CHANGED';end if;
if md5(pg_get_functiondef('public.load_room_recommendations_v1()'::regprocedure))<>'cb409fdeb631c7dcb985b6e266d5ebb2' then raise exception 'DISCOVERY_BASELINE_CHANGED';end if;
end $check$;
-- Production parity; listing visibility remains independent of admission/locks.
CREATE TABLE private.founder_hidden_rooms_v1 (
  room_id uuid PRIMARY KEY REFERENCES public.rooms(id) ON DELETE CASCADE,
  hidden_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.founder_hidden_rooms_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.founder_hidden_rooms_v1 FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.founder_room_hide_v1(p_room_id uuid,p_hidden boolean,p_write boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM private.require_owner_operation_actor();
  IF p_room_id IS NULL OR (p_write AND p_hidden IS NULL) THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='INVALID_ROOM_VISIBILITY_REQUEST';
  END IF;
  IF p_write THEN
    PERFORM 1 FROM public.rooms WHERE id=p_room_id FOR NO KEY UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE='P0002', MESSAGE='ROOM_NOT_FOUND';
    END IF;
    IF p_hidden THEN
      INSERT INTO private.founder_hidden_rooms_v1(room_id) VALUES (p_room_id) ON CONFLICT (room_id) DO NOTHING;
    ELSE
      DELETE FROM private.founder_hidden_rooms_v1 WHERE room_id=p_room_id;
    END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM public.rooms WHERE id=p_room_id) THEN
    RAISE EXCEPTION USING ERRCODE='P0002', MESSAGE='ROOM_NOT_FOUND';
  END IF;
  RETURN EXISTS (SELECT 1 FROM private.founder_hidden_rooms_v1 WHERE room_id=p_room_id);
END $$;
REVOKE ALL ON FUNCTION private.founder_room_hide_v1(uuid,boolean,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.founder_room_hide_v1(uuid,boolean,boolean) TO authenticated;

CREATE FUNCTION public.founder_get_room_hidden_v1(p_room_id uuid)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path=''
BEGIN ATOMIC
  SELECT private.founder_room_hide_v1(p_room_id,NULL,false);
END;
CREATE FUNCTION public.founder_set_room_hidden_v1(p_room_id uuid,p_hidden boolean)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=''
BEGIN ATOMIC
  SELECT jsonb_build_object('hidden_from_discovery',private.founder_room_hide_v1(p_room_id,p_hidden,true));
END;
REVOKE ALL ON FUNCTION public.founder_get_room_hidden_v1(uuid),public.founder_set_room_hidden_v1(uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.founder_get_room_hidden_v1(uuid),public.founder_set_room_hidden_v1(uuid,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.get_room_discovery(feed text DEFAULT 'popular'::text, limit_count integer DEFAULT 30)
 RETURNS TABLE(room_id uuid, public_id bigint, name text, owner_id uuid, host_name text, avatar_url text, cover_url text, background_url text, country_code text, seat_count smallint, is_live boolean, is_locked boolean, active_members bigint, gift_score bigint, last_activity_at timestamp with time zone, last_visited_at timestamp with time zone, visit_count bigint, popularity_score numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 with activity as (
  select r.id,
   count(distinct rm.user_id) filter(where rm.left_at is null and rm.last_active_at>now()-interval '3 minutes') active_members,
   max(rm.last_active_at) last_activity_at
  from public.rooms r left join public.room_members rm on rm.room_id=r.id group by r.id
 ), gifts as (
  select gt.room_id,coalesce(sum(gt.total_coins),0)::bigint gift_score from public.gift_transactions gt
  where gt.created_at>now()-interval '24 hours' group by gt.room_id
 )
 select r.id,r.public_id,r.name,r.owner_id,p.display_name,r.avatar_url,r.cover_url,r.background_url,r.country_code,r.seat_count,r.is_live,(r.is_locked or r.visibility='locked'),
 coalesce(a.active_members,0),coalesce(g.gift_score,0),a.last_activity_at,v.last_visited_at,coalesce(v.visit_count,0),
 (coalesce(a.active_members,0)*100 + ln(1+coalesce(g.gift_score,0))*20 + case when r.is_live then 50 else 0 end)::numeric
 from public.rooms r
 join public.profiles p on p.id=r.owner_id
 left join activity a on a.id=r.id left join gifts g on g.room_id=r.id
 left join public.room_visits v on v.room_id=r.id and v.user_id=auth.uid()
 where r.visibility in ('public','locked') and not exists(select 1 from private.founder_hidden_rooms_v1 hidden where hidden.room_id=r.id)
 and (feed<>'recent' or v.user_id is not null)
 order by
 case when feed='recent' then extract(epoch from v.last_visited_at) end desc nulls last,
 case when feed='popular' then (coalesce(a.active_members,0)*100 + ln(1+coalesce(g.gift_score,0))*20 + case when r.is_live then 50 else 0 end) end desc nulls last,
 r.is_live desc,coalesce(a.last_activity_at,r.updated_at) desc
 limit greatest(1,least(coalesce(limit_count,30),100))
$function$
;
CREATE OR REPLACE FUNCTION public.get_room_discovery_v2(feed text DEFAULT 'popular'::text, limit_count integer DEFAULT 30)
 RETURNS TABLE(room_id uuid, public_id bigint, name text, owner_id uuid, host_name text, avatar_url text, cover_url text, background_url text, country_code text, seat_count smallint, is_live boolean, is_locked boolean, active_members bigint, gift_score bigint, last_activity_at timestamp with time zone, last_visited_at timestamp with time zone, visit_count bigint, popularity_score numeric, created_at timestamp with time zone, room_mode text, video_url text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 with activity as(
   select rm.room_id id, count(distinct rm.user_id) active_members, max(rm.last_active_at) last_activity_at
   from public.room_members rm
   where rm.left_at is null and rm.last_active_at>now()-interval '2 minutes'
   group by rm.room_id
 ),
 gifts as(select gt.room_id,coalesce(sum(gt.total_coins),0)::bigint gift_score from public.gift_transactions gt where gt.created_at>now()-interval '24 hours' group by gt.room_id),
 source as(select room.*,exists(select 1 from public.room_video_states vs where vs.room_id=room.id and vs.playback_state in ('playing','paused') and vs.media_url~*'^https://') shared_video_active,p.display_name host_name,a.active_members,a.last_activity_at,coalesce(g.gift_score,0)::bigint gift_score,v.last_visited_at,coalesce(v.visit_count,0)::bigint visit_count,private.room_is_live_now(room.id)live_now,coalesce(pin.active and(pin.permanent or pin.ends_at>now()),false)pin_active,pin.starts_at pin_started_at from public.rooms room join public.profiles p on p.id=room.owner_id left join activity a on a.id=room.id left join gifts g on g.room_id=room.id left join public.room_visits v on v.room_id=room.id and v.user_id=auth.uid() left join public.room_discovery_pins pin on pin.room_id=room.id where room.visibility in ('public','locked') and not exists(select 1 from private.founder_hidden_rooms_v1 hidden where hidden.room_id=room.id))
 select s.id,s.public_id,s.name,s.owner_id,s.host_name,s.avatar_url,s.cover_url,s.background_url,s.country_code,s.seat_count,s.live_now,(s.is_locked or s.visibility='locked'),coalesce(s.active_members,0),s.gift_score,s.last_activity_at,s.last_visited_at,s.visit_count,(coalesce(s.active_members,0)*100+ln(1+s.gift_score)*20+case when s.live_now then 50 else 0 end)::numeric,s.created_at,case when s.live_now and (s.shared_video_active or (s.room_mode='video' and s.video_url~*'^https://')) then 'video' else 'audio' end,case when s.room_mode='video' and s.live_now and s.video_url~*'^https://' and s.visibility='public' and not s.is_locked then s.video_url else null end
 from source s where(feed<>'recent' or s.last_visited_at is not null)and(feed<>'video' or(s.live_now and (s.shared_video_active or (s.room_mode='video' and s.video_url~*'^https://'))))and(feed<>'new' or s.created_at>=now()-interval '7 days')
 order by s.pin_active desc,s.pin_started_at desc nulls last,case when feed='recent' then extract(epoch from s.last_visited_at)end desc nulls last,case when feed='popular' then coalesce(s.active_members,0)end desc nulls last,case when feed='popular' then(coalesce(s.active_members,0)*100+ln(1+s.gift_score)*20+case when s.live_now then 50 else 0 end)end desc nulls last,case when feed='new' then extract(epoch from s.created_at)end desc nulls last,s.live_now desc,coalesce(s.last_activity_at,s.updated_at)desc
 limit greatest(1,least(coalesce(limit_count,30),1000))
$function$
;
CREATE OR REPLACE FUNCTION public.load_room_recommendations_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); result jsonb;
begin
 if actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select jsonb_build_object('schema_version',1,'source','owner_configuration','ready',true,'account_id',actor,'version',c.version::text,'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'publicId',r.public_id::text,'title',r.name,'visibility',r.visibility,'isLive',r.is_live,'isLocked',r.is_locked,'real',true,'owner_configured',true,'avatarUrl',coalesce(r.avatar_url,r.cover_url),'ownerId',r.owner_id,'seatCount',r.seat_count,'roomMode',r.room_mode) order by ids.ordinality) from unnest(c.room_public_ids) with ordinality ids(public_id,ordinality) join public.rooms r on r.public_id=ids.public_id where r.visibility='public' and r.is_live and not r.is_locked and not exists(select 1 from private.founder_hidden_rooms_v1 hidden where hidden.room_id=r.id)),'[]'::jsonb)) into result from private.room_recommendation_config_v1 c where singleton;
 return result;
end $function$
;
