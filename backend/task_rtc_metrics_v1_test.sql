BEGIN;
DO $$
DECLARE u uuid:=gen_random_uuid();r uuid;s uuid:=gen_random_uuid();s2 uuid:=gen_random_uuid();b timestamptz:=now()-interval '2 hours';seconds bigint;
BEGIN
 INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES(u,'rtc-task-'||u::text||'@example.invalid','{"display_name":"RTC Task Test"}');
 INSERT INTO public.rooms(owner_id,name,visibility,is_locked,created_at) VALUES(u,'RTC Task Fixture','public',false,b-interval '1 day') RETURNING id INTO r;
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 VALUES(s,'agora',r,u,'join_success',true,b),(s,'agora',r,u,'publish_start',true,b),(s,'agora',r,u,'publish_stop',true,b+interval '300 seconds');
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 SELECT s,'agora',r,u,'heartbeat',true,b+make_interval(secs=>v) FROM generate_series(60,240,60) v;
 IF private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',true,false)<>300 THEN RAISE EXCEPTION 'Basic mic duration mismatch';END IF;
 IF private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',false,false)<>300 THEN RAISE EXCEPTION 'Room duration mismatch';END IF;
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 VALUES(s2,'agora',r,u,'join_success',true,b+interval '120 seconds'),(s2,'agora',r,u,'publish_start',true,b+interval '120 seconds'),(s2,'agora',r,u,'heartbeat',true,b+interval '180 seconds'),(s2,'agora',r,u,'heartbeat',true,b+interval '240 seconds'),(s2,'agora',r,u,'publish_stop',true,b+interval '300 seconds');
 IF private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',true,false)<>300 THEN RAISE EXCEPTION 'Overlapping devices double counted';END IF;
 IF private.task_rtc_seconds_v1(u,b+interval '90 seconds',b+interval '210 seconds',true,false)<>120 THEN RAISE EXCEPTION 'Window crossing clip mismatch';END IF;
 IF private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',true,true)<>300 THEN RAISE EXCEPTION 'Continuous run mismatch';END IF;
 UPDATE public.rooms SET is_locked=true WHERE id=r;
 IF private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',true,false)<>0 THEN RAISE EXCEPTION 'Locked room counted';END IF;
 UPDATE public.rooms SET is_locked=false WHERE id=r;
 -- A separate later timeline includes a mute gap and a stale gap; neither counts.
 s:=gen_random_uuid();b:=b+interval '30 minutes';
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 VALUES(s,'agora',r,u,'publish_start',true,b),(s,'agora',r,u,'heartbeat',true,b+interval '60 seconds'),(s,'agora',r,u,'mute',false,b+interval '120 seconds'),(s,'agora',r,u,'unmute',true,b+interval '180 seconds'),(s,'agora',r,u,'heartbeat',true,b+interval '240 seconds'),(s,'agora',r,u,'publish_stop',true,b+interval '300 seconds');
 IF private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',true,false)<>240 OR private.task_rtc_seconds_v1(u,b,b+interval '300 seconds',true,true)<>120 THEN RAISE EXCEPTION 'Mute gap or continuous reset failed';END IF;
 s:=gen_random_uuid();b:=b+interval '30 minutes';
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 VALUES(s,'agora',r,u,'publish_start',true,b),(s,'agora',r,u,'heartbeat',true,b+interval '600 seconds');
 IF private.task_rtc_seconds_v1(u,b,b+interval '600 seconds',true,false)<>0 THEN RAISE EXCEPTION 'Missing heartbeat gap credited';END IF;
 IF has_function_privilege('authenticated','private.task_rtc_seconds_v1(uuid,timestamptz,timestamptz,boolean,boolean)','EXECUTE') THEN RAISE EXCEPTION 'Private metric exposed';END IF;
END $$;
SELECT 'PASS: observed room/mic seconds, overlapping-device union, period clipping, continuous duration, locked-room denial, mute gap/continuous reset, stale-heartbeat gap and private-function ACL. Synthetic service-event fixtures; no live Agora/device test; rolled back.' AS result;
ROLLBACK;
