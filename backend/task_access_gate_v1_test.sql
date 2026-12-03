BEGIN;
DO $$
DECLARE founder uuid:=gen_random_uuid();member uuid:=gen_random_uuid();other_owner uuid:=gen_random_uuid();own_room uuid;other_room uuid;session_own uuid:=gen_random_uuid();session_other uuid:=gen_random_uuid();session_old uuid:=gen_random_uuid();b timestamptz:=now()-interval '70 minutes';y timestamptz:=(date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh')-interval '20 hours';task uuid;rev bigint;r jsonb;gate jsonb;policy jsonb;payload jsonb;
BEGIN
 IF b<(date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh') THEN RAISE EXCEPTION 'Run boundary suite at least 70 minutes after Riyadh midnight';END IF;
 INSERT INTO auth.users(id,email,raw_user_meta_data) SELECT x,'gate-'||x::text||'@example.invalid','{"display_name":"Gate Test"}' FROM unnest(ARRAY[founder,member,other_owner]) x;
 UPDATE public.profiles SET created_at=now()-interval '3 days' WHERE id=member;
 INSERT INTO private.admin_roles(user_id,role,protected) VALUES(founder,'owner',true);
 INSERT INTO public.rooms(owner_id,name,visibility,is_locked) VALUES(member,'Own gate room','public',false) RETURNING id INTO own_room;
 INSERT INTO public.rooms(owner_id,name,visibility,is_locked) VALUES(other_owner,'Other gate room','public',false) RETURNING id INTO other_room;
 -- Full hour yesterday in own room and today in another room must not unlock today's own-room gate.
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 SELECT session_old,'agora',own_room,member,CASE WHEN v=0 THEN 'join_success' ELSE 'heartbeat' END,false,y+make_interval(secs=>v*60) FROM generate_series(0,60) v;
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 SELECT session_other,'agora',other_room,member,CASE WHEN v=0 THEN 'join_success' ELSE 'heartbeat' END,false,b+make_interval(secs=>v*60) FROM generate_series(0,60) v;
 PERFORM set_config('request.jwt.claim.sub',founder::text,true);
 gate:=public.owner_task_access_policy_v1();policy:=gate->'policy';
 IF NOT (policy->>'enabled')::boolean OR policy->>'room_scope'<>'own' OR policy->>'required_seconds'<>'3600' OR policy->>'period'<>'daily' THEN RAISE EXCEPTION 'Default one-hour daily own-room policy not retained';END IF;
 payload:=jsonb_build_object('task_key','gate-check-'||substr(gen_random_uuid()::text,1,8),'title','Gate check-in','category','Daily','metric','checkin','target',1,'cadence','daily','verification','automatic','reward_kind','points','reward_value',10,'rules','Complete common and optional task gate');
 r:=public.owner_task_save_v1(NULL,NULL,payload,'Create gate fixture',gen_random_uuid());task:=(r->'row'->>'id')::uuid;
 r:=public.owner_task_save_v1(task,1,'{"operation":"active"}','Activate gate fixture',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 PERFORM set_config('request.jwt.claim.sub',member::text,true);
 gate:=public.load_task_access_v1();IF (gate->'access'->>'unlocked')::boolean OR gate->'access'->>'elapsed_seconds'<>'0' THEN RAISE EXCEPTION 'Other room or yesterday unlocked own daily gate';END IF;
 IF jsonb_array_length(public.load_my_tasks_v1()->'rows')<>0 OR jsonb_array_length(public.load_my_invite_tasks_v1()->'rows')<>0 THEN RAISE EXCEPTION 'Locked tasks exposed';END IF;
 BEGIN PERFORM public.claim_task_reward_v1(task,rev);RAISE EXCEPTION 'Direct locked claim admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'DAILY_ROOM_TIME_REQUIRED' THEN RAISE;END IF;END;
 BEGIN PERFORM public.spin_task_wheel_v1(1,gen_random_uuid());RAISE EXCEPTION 'Locked spin admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'DAILY_ROOM_TIME_REQUIRED' THEN RAISE;END IF;END;
 BEGIN PERFORM public.owner_task_access_policy_v1();RAISE EXCEPTION 'Member read Founder policy';EXCEPTION WHEN insufficient_privilege THEN NULL;END;
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at)
 SELECT session_own,'agora',own_room,member,CASE WHEN v=0 THEN 'join_success' ELSE 'heartbeat' END,false,b+make_interval(secs=>v*60) FROM generate_series(0,59) v;
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at) VALUES(session_own,'agora',own_room,member,'heartbeat',false,b+interval '3599 seconds');
 gate:=public.load_task_access_v1();IF (gate->'access'->>'unlocked')::boolean OR gate->'access'->>'elapsed_seconds'<>'3599' THEN RAISE EXCEPTION '3599 seconds boundary failed';END IF;
 INSERT INTO private.rtc_events(session_id,provider,room_id,user_id,event_type,can_publish,occurred_at) VALUES(session_own,'agora',own_room,member,'heartbeat',false,b+interval '3600 seconds');
 gate:=public.load_task_access_v1();IF NOT (gate->'access'->>'unlocked')::boolean OR gate->'access'->>'elapsed_seconds'<>'3600' THEN RAISE EXCEPTION 'One hour did not unlock';END IF;
 -- Independent task rule: own-room global can be complete while a longer other-room task rule remains locked.
 PERFORM set_config('request.jwt.claim.sub',founder::text,true);
 r:=public.owner_task_save_v1(task,rev,payload||'{"gate_enabled":true,"gate_seconds":7200,"gate_room_scope":"other","gate_period":"daily"}','Add independent two-hour gate',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 PERFORM set_config('request.jwt.claim.sub',member::text,true);
 BEGIN PERFORM public.claim_task_reward_v1(task,rev);RAISE EXCEPTION 'Per-task gate bypass';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'TASK_ROOM_TIME_REQUIRED' THEN RAISE;END IF;END;
 PERFORM set_config('request.jwt.claim.sub',founder::text,true);
 r:=public.owner_task_save_v1(task,rev,payload||'{"gate_enabled":true,"gate_seconds":3600,"gate_room_scope":"other","gate_period":"daily"}','Lower independent room gate',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 BEGIN PERFORM public.owner_task_access_policy_v1(0,'{"enabled":false,"required_seconds":3600,"room_scope":"own","period":"daily"}','Reject stale access edit');RAISE EXCEPTION 'Stale gate edit admitted';EXCEPTION WHEN serialization_failure THEN NULL;END;
 r:=public.owner_task_access_policy_v1((policy->>'revision')::bigint,'{"enabled":false,"required_seconds":3600,"room_scope":"any","period":"once"}','Disable common gate only');
 PERFORM set_config('request.jwt.claim.sub',member::text,true);
 r:=public.claim_task_reward_v1(task,rev);IF r->>'state'<>'claimed' THEN RAISE EXCEPTION 'Both satisfied gates did not claim';END IF;
 IF NOT (private.task_gate_status_v1(member,true,7200,'any','once')->>'unlocked')::boolean THEN RAISE EXCEPTION 'Lifetime gate did not include prior day';END IF;
 IF has_function_privilege('authenticated','private.task_rtc_scoped_seconds_v1(uuid,timestamptz,timestamptz,boolean,boolean,text,boolean)','execute') OR has_table_privilege('authenticated','private.task_access_policy_v1','select') THEN RAISE EXCEPTION 'Gate ACL leaked';END IF;
END $$;
SELECT 'PASS daily own-room 3600-second default; yesterday/other-room denied; 3599/3600 boundary; direct claim/spin gates; independent task scope/duration; Founder-only/stale edits; Off and lifetime modes; private ACL. Server-event fixtures rolled back; no device acceptance.' AS result;
ROLLBACK;
