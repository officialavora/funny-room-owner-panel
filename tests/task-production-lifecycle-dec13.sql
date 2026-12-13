BEGIN;
DO $test$
DECLARE a uuid;req uuid:=gen_random_uuid();r jsonb;r2 jsonb;tid uuid;rev bigint;p jsonb;before_policy jsonb;n bigint;
BEGIN
 SELECT user_id INTO a FROM private.admin_roles WHERE role='owner' AND protected AND private.is_founder(user_id) LIMIT 1;
 IF a IS NULL THEN RAISE EXCEPTION 'FOUNDER_FIXTURE_NOT_AVAILABLE'; END IF;
 PERFORM set_config('request.jwt.claim.sub',a::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','is_anonymous',false)::text,true);
 before_policy:=public.owner_task_access_policy_v1();
 IF before_policy->'policy'->>'count_mode'<>'unmuted' THEN RAISE EXCEPTION 'MODE_INVALID';END IF;
 p:=jsonb_build_object('task_key','rollback-'||req::text,'title','Rollback qualification','description','Temporary rollback only','category','Daily','metric','checkin','target',1,'cadence','daily','verification','automatic','reward_kind','points','reward_value',1,'reward_code','','reward_days',NULL,'reward_schedule','[]'::jsonb,'gate_enabled',true,'gate_seconds',3600,'gate_room_scope','own','gate_period','daily','starts_at',now(),'ends_at',NULL,'rules','Verified rollback qualification','sort_order',0);
 r:=public.owner_task_save_v1(NULL,NULL,p,'Rollback create qualification',req);
 tid:=(r->'row'->>'id')::uuid;rev:=(r->'row'->>'revision')::bigint;
 IF r->'row'->>'state'<>'draft' THEN RAISE EXCEPTION 'NEW_TASK_NOT_DRAFT';END IF;
 r2:=public.owner_task_save_v1(NULL,NULL,p,'Rollback create qualification',req);
 IF r2<>r THEN RAISE EXCEPTION 'REPLAY_NOT_IDENTICAL';END IF;
 BEGIN PERFORM public.owner_task_save_v1(NULL,NULL,p||'{"title":"different"}','Rollback create qualification',req);RAISE EXCEPTION 'CONFLICT_ACCEPTED';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'REQUEST_ID_CONFLICT' THEN RAISE;END IF;END;
 r:=public.owner_task_save_v1(tid,rev,'{"operation":"active"}','Rollback activate qualification',gen_random_uuid());
 BEGIN PERFORM public.owner_task_save_v1(tid,rev,'{"operation":"paused"}','Rollback stale qualification',gen_random_uuid());RAISE EXCEPTION 'STALE_ACCEPTED';EXCEPTION WHEN serialization_failure THEN NULL;END;
 r:=public.owner_task_save_v1(tid,(r->'row'->>'revision')::bigint,'{"operation":"archived"}','Rollback archive qualification',gen_random_uuid());
 IF r->'row'->>'state'<>'archived' THEN RAISE EXCEPTION 'ARCHIVE_INVALID';END IF;
 IF public.owner_task_access_policy_v1()<>before_policy THEN RAISE EXCEPTION 'POLICY_CHANGED';END IF;
 IF (SELECT count(*) FROM private.task_requests_v1 WHERE actor_id=a AND request_id=req)<>1 THEN RAISE EXCEPTION 'REPLAY_DUPLICATED';END IF;
END $test$;
SELECT 'PASS: Founder read, draft create, replay, conflict, publish, stale edit, archive, policy unchanged, one receipt; rollback only' result;
ROLLBACK;
