BEGIN;
-- Isolate existing reward tests from the separately qualified access policy; rollback restores the daily default.
UPDATE private.task_access_policy_v1 SET enabled=false;
DO $$
<<fixture>>
DECLARE founder uuid:=gen_random_uuid();inviter uuid:=gen_random_uuid();friend1 uuid:=gen_random_uuid();friend2 uuid:=gen_random_uuid();outsider uuid:=gen_random_uuid();late uuid:=gen_random_uuid();task uuid;r jsonb;rev bigint;request uuid:=gen_random_uuid();coins_before bigint;stars_before bigint;
BEGIN
 INSERT INTO auth.users(id,email,raw_user_meta_data) SELECT x,'invite-test-'||x::text||'@example.invalid','{"display_name":"Invite Test"}' FROM unnest(ARRAY[founder,inviter,friend1,friend2,outsider,late]) x;
 INSERT INTO private.admin_roles(user_id,role,protected) VALUES(founder,'owner',true);
 UPDATE public.profiles SET created_at=now()-interval '2 hours' WHERE id IN(friend1,friend2,outsider);
 UPDATE public.profiles SET created_at=now()-interval '2 days' WHERE id=late;
 UPDATE auth.users SET email_confirmed_at=now()-interval '1 hour' WHERE id IN(friend1,friend2,outsider,late);
 INSERT INTO public.referrals(invitee_id,inviter_id,invite_code,created_at) VALUES(friend1,inviter,'fixture',now()-interval '90 minutes'),(friend2,inviter,'fixture',now()-interval '90 minutes'),(late,inviter,'fixture',now()-interval '1 hour');
 PERFORM set_config('request.jwt.claim.sub',founder::text,true);
 r:=public.owner_task_save_v1(NULL,NULL,jsonb_build_object('task_key','invite-test-'||gen_random_uuid()::text,'title','Invite verification','category','Invite','metric','invite-verified','target',1,'cadence','once','verification','automatic','reward_kind','spin_token','reward_value',2,'rules','Direct friend verified within three days; link within 24 hours','starts_at',now()-interval '3 hours'),'Create invite test',gen_random_uuid());
 task:=(r->'row'->>'id')::uuid;
 r:=public.owner_task_save_v1(task,1,'{"operation":"active"}','Activate invite test',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 PERFORM set_config('request.jwt.claim.sub',inviter::text,true);
 IF jsonb_array_length(public.load_my_invite_tasks_v1()->'rows')<>2 THEN RAISE EXCEPTION 'Direct invite eligibility or late binding filter failed';END IF;
 BEGIN PERFORM public.claim_task_reward_v1(task,rev);RAISE EXCEPTION 'Aggregate invite claim admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'INVITEE_REQUIRED' THEN RAISE;END IF;END;
 BEGIN PERFORM public.claim_task_invite_reward_v1(task,rev,outsider);RAISE EXCEPTION 'Foreign invite admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'INVITEE_NOT_QUALIFIED' THEN RAISE;END IF;END;
 BEGIN PERFORM public.claim_task_invite_reward_v1(task,rev,late);RAISE EXCEPTION 'Late binding admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'INVITEE_NOT_QUALIFIED' THEN RAISE;END IF;END;
 r:=public.claim_task_invite_reward_v1(task,rev,friend1);
 IF public.claim_task_invite_reward_v1(task,rev,friend1)->>'idempotent'<>'true' THEN RAISE EXCEPTION 'Invite replay failed';END IF;
 PERFORM public.claim_task_invite_reward_v1(task,rev,friend2);
 IF (public.load_task_spin_v1()->>'earned_remaining')::int<>4 THEN RAISE EXCEPTION 'Each friend did not earn two spins';END IF;
 PERFORM set_config('request.jwt.claim.sub',founder::text,true);
 r:=public.owner_task_spin_policy_v1();rev:=(r->'policy'->>'revision')::bigint;
 r:=public.owner_task_spin_policy_v1(rev,(r->'policy')-'singleton'-'revision'-'updated_at'||'{"enabled":true,"daily_free":0}','Enable earned-only test');rev:=(r->'policy'->>'revision')::bigint;
 PERFORM set_config('request.jwt.claim.sub',inviter::text,true);
 SELECT coin_balance INTO coins_before FROM public.wallets WHERE user_id=inviter;
 r:=public.spin_task_wheel_v1(rev,request);
 IF public.spin_task_wheel_v1(rev,request)->>'idempotent'<>'true' OR (public.load_task_spin_v1()->>'earned_remaining')::int<>3 THEN RAISE EXCEPTION 'Earned spin consumed twice';END IF;
 IF coins_before IS DISTINCT FROM (SELECT coin_balance FROM public.wallets WHERE user_id=inviter) THEN RAISE EXCEPTION 'Spin changed wallet';END IF;
 IF has_function_privilege('authenticated','private.task_invitee_qualified_v1(private.task_definitions_v1,uuid,uuid)','execute') OR has_table_privilege('authenticated','private.task_invite_awards_v1','select') THEN RAISE EXCEPTION 'Private invite access leaked';END IF;
END $$;
SELECT 'PASS: each direct invitee qualifies separately; replay, foreign/late binding denial; earned credits consumed exactly once; wallet unchanged; private ACL; synthetic rollback only' AS result;
ROLLBACK;
