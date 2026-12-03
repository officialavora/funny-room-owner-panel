BEGIN;
-- Isolate existing reward tests from the separately qualified access policy; rollback restores the daily default.
UPDATE private.task_access_policy_v1 SET enabled=false;
DO $$
DECLARE f uuid:=gen_random_uuid();u uuid:=gen_random_uuid();other_user uuid:=gen_random_uuid();p jsonb;r jsonb;s jsonb;tid uuid;second_task uuid;rev bigint;submission uuid;proof text;path text;total integer;
BEGIN
 INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES(f,'social-owner-'||f::text||'@example.invalid','{"display_name":"Social Test Owner"}'),(u,'social-user-'||u::text||'@example.invalid','{"display_name":"Social Test Member"}'),(other_user,'social-other-'||other_user::text||'@example.invalid','{"display_name":"Social Test Other"}');
 INSERT INTO private.admin_roles(user_id,role,protected) VALUES(f,'owner',true);
 path:=u::text||'/evidence-fixture.png';
 INSERT INTO storage.objects(bucket_id,name) VALUES('task-evidence',path);
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
 p:=jsonb_build_object('task_key','social-'||substr(f::text,1,8),'title','Social proof test','category','Social','metric','social-approved','target',1,'cadence','weekly','verification','review','reward_kind','points','reward_value',2000,'rules','One channel reward per week; one channel per day.');
 r:=public.owner_task_save_v1(NULL,NULL,p,'Rollback social create',gen_random_uuid());tid:=(r->'row'->>'id')::uuid;
 r:=public.owner_task_save_v1(tid,1,'{"operation":"active"}','Rollback social activate',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 r:=public.owner_task_save_v1(NULL,NULL,p||jsonb_build_object('task_key','quality-'||substr(f::text,1,8),'metric','social-quality'),'Rollback quality create',gen_random_uuid());second_task:=(r->'row'->>'id')::uuid;
 PERFORM public.owner_task_save_v1(second_task,1,'{"operation":"active"}','Rollback quality activate',gen_random_uuid());
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 r:=public.load_my_tasks_v1();SELECT count(*) INTO total FROM jsonb_array_elements(r->'rows') x WHERE (x->>'task_id')::uuid IN (tid,second_task);IF total<>8 THEN RAISE EXCEPTION 'Four channel projections missing';END IF;
 BEGIN PERFORM public.submit_task_evidence_v1(tid,rev,'plain text without verified image');RAISE EXCEPTION 'Missing structured proof admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'SOCIAL_CHANNEL_LINK_AND_SCREENSHOT_REQUIRED' THEN RAISE;END IF;END;
 proof:=jsonb_build_object('channel','Facebook','post_url','https://example.com/public-post','proof_path',path,'description','Original screenshot for review')::text;
 BEGIN PERFORM public.submit_task_evidence_v1(tid,rev,(proof::jsonb||'{"proof_path":"not-owned/image.png"}')::text);RAISE EXCEPTION 'Foreign path admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'PRIVATE_SCREENSHOT_REQUIRED' THEN RAISE;END IF;END;
 r:=public.submit_task_evidence_v1(tid,rev,proof);submission:=(r->>'id')::uuid;
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);PERFORM public.owner_task_review_v1(submission,true,'Rollback public post approval');
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 r:=public.claim_task_social_reward_v1(tid,rev,'Facebook');s:=public.claim_task_social_reward_v1(tid,rev,'Facebook');IF s->>'idempotent'<>'true' THEN RAISE EXCEPTION 'Social replay failed';END IF;
 r:=public.submit_task_evidence_v1(second_task,2,proof);submission:=(r->>'id')::uuid;
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);PERFORM public.owner_task_review_v1(submission,true,'Rollback quality review');
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 BEGIN PERFORM public.claim_task_social_reward_v1(second_task,2,'Facebook');RAISE EXCEPTION 'Channel weekly cap bypassed';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'CHANNEL_ALREADY_REWARDED_THIS_WEEK' THEN RAISE;END IF;END;
 r:=public.submit_task_evidence_v1(tid,rev,(proof::jsonb||'{"channel":"X"}')::text);submission:=(r->>'id')::uuid;
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);PERFORM public.owner_task_review_v1(submission,true,'Rollback second channel approval');
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 BEGIN PERFORM public.claim_task_social_reward_v1(tid,rev,'X');RAISE EXCEPTION 'Daily channel cap bypassed';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'DAILY_SOCIAL_REWARD_LIMIT' THEN RAISE;END IF;END;
 -- Fixture-only time simulation; proves a different channel can claim on another day of the same week.
 UPDATE private.task_social_claims_v1 SET claim_day=claim_day-1 WHERE user_id=u;
 r:=public.claim_task_social_reward_v1(tid,rev,'X');IF r->>'state'<>'claimed' THEN RAISE EXCEPTION 'Second channel period collision';END IF;
 PERFORM set_config('task_fixture.user',u::text,true);PERFORM set_config('task_fixture.other',other_user::text,true);
END $$;
SET LOCAL ROLE authenticated;
DO $$
DECLARE n integer;
BEGIN
 SELECT count(*) INTO n FROM storage.objects WHERE bucket_id='task-evidence' AND name LIKE current_setting('task_fixture.user')||'/%';IF n<>1 THEN RAISE EXCEPTION 'Own private proof unreadable';END IF;
 PERFORM set_config('request.jwt.claim.sub',current_setting('task_fixture.other'),true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('task_fixture.other'),'role','authenticated')::text,true);
 SELECT count(*) INTO n FROM storage.objects WHERE bucket_id='task-evidence' AND name LIKE current_setting('task_fixture.user')||'/%';IF n<>0 THEN RAISE EXCEPTION 'Private proof crossed accounts';END IF;
 BEGIN INSERT INTO storage.objects(bucket_id,name) VALUES('task-evidence',current_setting('task_fixture.user')||'/forged.png');RAISE EXCEPTION 'Foreign prefix upload admitted';EXCEPTION WHEN insufficient_privilege THEN NULL;END;
END $$;
RESET ROLE;
SELECT 'PASS: four channel projections, structured proof and private object requirement, foreign-path denial, review and replay, channel/week plus user/day reward caps, separate channel periods, effective authenticated-role private Storage read/insert policies. Object metadata fixtures only; no actual image bytes or device picker test. Rolled back.' AS result;
ROLLBACK;
