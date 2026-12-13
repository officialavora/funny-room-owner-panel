BEGIN;
DO $test$ DECLARE f record; checks integer:=0; BEGIN
 IF (SELECT count_mode FROM private.task_access_policy_v1) <> 'unmuted' THEN RAISE EXCEPTION 'UNMUTED_REQUIRED'; END IF;
 IF (SELECT enabled FROM private.task_spin_policy_v1) THEN RAISE EXCEPTION 'SPIN_PREFERENCE_CHANGED'; END IF;
 FOR f IN SELECT p.oid,p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('load_task_access_v1','owner_task_access_policy_v1','owner_task_save_v1','load_my_tasks_v1','submit_task_evidence_v1','claim_task_reward_v1','load_task_spin_v1','spin_task_wheel_v1','load_my_invite_tasks_v1') LOOP
 IF has_function_privilege('anon',f.oid,'EXECUTE') OR NOT has_function_privilege('authenticated',f.oid,'EXECUTE') THEN RAISE EXCEPTION 'RPC_ACL_INVALID %',f.proname; END IF; checks:=checks+1; END LOOP;
 IF checks<>9 THEN RAISE EXCEPTION 'MISSING_TASK_RPC %',checks; END IF;
 BEGIN PERFORM public.load_task_access_v1(); RAISE EXCEPTION 'ANON_READ_ALLOWED'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.owner_task_access_policy_v1(); RAISE EXCEPTION 'ANON_OWNER_ALLOWED'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM public.claim_task_reward_v1(gen_random_uuid(),1); RAISE EXCEPTION 'ANON_CLAIM_ALLOWED'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF (SELECT count(*) FROM private.task_definitions_v1)<>0 THEN RAISE EXCEPTION 'UNEXPECTED_SEEDED_TASKS'; END IF;
END $test$;
SELECT jsonb_build_object('checks',15,'result','PASS','access',(SELECT to_jsonb(p) FROM private.task_access_policy_v1 p),'spin_enabled',(SELECT enabled FROM private.task_spin_policy_v1)) verification;
ROLLBACK;
