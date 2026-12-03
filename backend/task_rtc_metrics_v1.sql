-- Existing service events only. No new heartbeats or changes to salary/session writers.
CREATE FUNCTION private.task_rtc_scoped_seconds_v1(u uuid,p_start timestamptz,p_end timestamptz,p_mic boolean,p_continuous boolean,p_room_scope text,p_access_gate boolean)
 RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH recent AS MATERIALIZED (
  SELECT e.event_id,e.session_id,e.room_id,e.occurred_at,e.event_type,e.can_publish
  FROM private.rtc_events e JOIN public.rooms r ON r.id=e.room_id AND (p_access_gate OR (NOT r.is_locked AND r.visibility='public')) AND (p_room_scope='any' OR p_room_scope='own' AND r.owner_id=u OR p_room_scope='other' AND r.owner_id<>u)
  WHERE e.user_id=u AND e.provider='agora' AND e.occurred_at>=p_start-interval '120 seconds' AND e.occurred_at<=least(now(),p_end+interval '120 seconds')
  ORDER BY e.occurred_at DESC,e.event_id DESC LIMIT 50000
 ), preceding AS (
  SELECT DISTINCT ON(e.session_id,e.room_id) e.event_id,e.session_id,e.room_id,e.occurred_at,e.event_type,e.can_publish
  FROM private.rtc_events e JOIN (SELECT DISTINCT session_id,room_id FROM recent) r ON r.session_id=e.session_id AND r.room_id=e.room_id
  WHERE e.user_id=u AND e.provider='agora' AND e.occurred_at<p_start
   AND e.event_type=ANY(CASE WHEN p_mic THEN ARRAY['publish_start','unmute','publish_stop','mute','leave','disconnected','reconnecting','error'] ELSE ARRAY['join_success','reconnected','leave','disconnected','reconnecting','error'] END)
  ORDER BY e.session_id,e.room_id,e.occurred_at DESC,e.event_id DESC
 ), previous_sample AS (
  SELECT DISTINCT ON(e.session_id,e.room_id) e.event_id,e.session_id,e.room_id,e.occurred_at,e.event_type,e.can_publish
  FROM private.rtc_events e JOIN (SELECT DISTINCT session_id,room_id FROM recent) r ON r.session_id=e.session_id AND r.room_id=e.room_id
  WHERE e.user_id=u AND e.provider='agora' AND e.occurred_at<p_start
  ORDER BY e.session_id,e.room_id,e.occurred_at DESC,e.event_id DESC
 ), events AS (SELECT * FROM recent UNION SELECT * FROM preceding UNION SELECT * FROM previous_sample), marked AS (
  SELECT *,CASE WHEN p_mic THEN CASE WHEN event_type IN ('publish_start','unmute') THEN can_publish WHEN event_type IN ('publish_stop','mute','leave','disconnected','reconnecting','error') THEN false END
   ELSE CASE WHEN event_type IN ('join_success','reconnected') THEN true WHEN event_type IN ('leave','disconnected','reconnecting','error') THEN false END END AS marker FROM events
 ), ambiguous AS (SELECT session_id,room_id FROM marked GROUP BY session_id,room_id,occurred_at HAVING count(DISTINCT marker)>1), grouped AS (
  SELECT *,sum(CASE WHEN marker IS NOT NULL THEN 1 ELSE 0 END) OVER(PARTITION BY session_id,room_id ORDER BY occurred_at,event_id) AS grp,
   lead(occurred_at) OVER(PARTITION BY session_id,room_id ORDER BY occurred_at,event_id) AS next_at FROM marked
 ), states AS (
  SELECT *,first_value(marker) OVER(PARTITION BY session_id,room_id,grp ORDER BY occurred_at,event_id) AS active FROM grouped
 ), pieces AS (
  SELECT room_id,tstzrange(greatest(occurred_at,p_start),least(next_at,p_end),'[)') AS span FROM states s
  WHERE active AND next_at>greatest(occurred_at,p_start) AND least(next_at,p_end)>greatest(occurred_at,p_start)
   AND next_at-occurred_at<=interval '120 seconds'
   AND NOT EXISTS(SELECT 1 FROM ambiguous a WHERE a.session_id=s.session_id AND a.room_id=s.room_id)
 ), merged AS (
  SELECT CASE WHEN p_continuous THEN room_id ELSE NULL::uuid END AS room_key,range_agg(span) AS spans
  FROM pieces GROUP BY CASE WHEN p_continuous THEN room_id ELSE NULL::uuid END
 ), durations AS (SELECT floor(extract(epoch FROM(upper(v)-lower(v))))::bigint AS seconds FROM merged CROSS JOIN LATERAL unnest(spans) v)
 SELECT coalesce(CASE WHEN p_continuous THEN max(seconds) ELSE sum(seconds) END,0)::bigint FROM durations
$$;
REVOKE ALL ON FUNCTION private.task_rtc_scoped_seconds_v1(uuid,timestamptz,timestamptz,boolean,boolean,text,boolean) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION private.task_rtc_seconds_v1(u uuid,p_start timestamptz,p_end timestamptz,p_mic boolean,p_continuous boolean DEFAULT false) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT private.task_rtc_scoped_seconds_v1(u,p_start,p_end,p_mic,p_continuous,'any',false) $$;
REVOKE ALL ON FUNCTION private.task_rtc_seconds_v1(uuid,timestamptz,timestamptz,boolean,boolean) FROM PUBLIC,anon,authenticated;
