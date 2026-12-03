BEGIN;
-- Isolate existing reward tests from the separately qualified access policy; rollback restores the daily default.
UPDATE private.task_access_policy_v1 SET enabled=false;
DO $$
DECLARE f uuid:=gen_random_uuid();u uuid:=gen_random_uuid();p jsonb;r jsonb;s jsonb;t uuid;rev bigint;before_coins bigint;after_coins bigint;today date:=(now() AT TIME ZONE 'Asia/Riyadh')::date;quantity bigint;
BEGIN
 INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES(f,'schedule-owner-'||f::text||'@example.invalid','{"display_name":"Task Test Owner"}'),(u,'schedule-user-'||u::text||'@example.invalid','{"display_name":"Task Test Member"}');
 INSERT INTO private.admin_roles(user_id,role,protected) VALUES(f,'owner',true);
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
 p:=jsonb_build_object('task_key','schedule-'||substr(f::text,1,8),'title','Check-in schedule test','category','Daily','metric','checkin','target',1,'cadence','daily','verification','automatic','reward_kind','coins','reward_value',10,'reward_schedule',jsonb_build_array(10,10,30,10,10,10,50),'rules','Seven days, reset after a missed day.');
 r:=public.owner_task_save_v1(NULL,NULL,p,'Rollback schedule draft',gen_random_uuid());t:=(r->'row'->>'id')::uuid;
 r:=public.owner_task_save_v1(t,1,'{"operation":"active"}','Rollback schedule activation',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 IF private.task_checkin_day_v1(t,u)<>1 THEN RAISE EXCEPTION 'First day mismatch';END IF;
 INSERT INTO private.task_participations_v1(task_id,user_id,period,state,task_revision,reward_snapshot) VALUES(t,u,(today-2)::text,'claimed',rev,'{}'),(t,u,(today-1)::text,'claimed',rev,'{}');
 IF private.task_checkin_day_v1(t,u)<>3 THEN RAISE EXCEPTION 'Streak day mismatch';END IF;
 SELECT coin_balance INTO before_coins FROM public.wallets WHERE user_id=u;
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 r:=public.claim_task_reward_v1(t,rev);s:=public.claim_task_reward_v1(t,rev);
 SELECT coin_balance INTO after_coins FROM public.wallets WHERE user_id=u;
 IF after_coins-coalesce(before_coins,0)<>30 OR r->'reward'->>'value'<>'30' OR s->>'idempotent'<>'true' THEN RAISE EXCEPTION 'Schedule amount/canonical coin credit/replay mismatch';END IF;
 -- A separate series with a missed yesterday must reset, even with older claims.
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
 r:=public.owner_task_save_v1(t,rev,'{"operation":"archived"}','Rollback archive old series',gen_random_uuid());
 r:=public.owner_task_save_v1(NULL,NULL,p||jsonb_build_object('task_key','reset-'||substr(f::text,1,8)),'Rollback reset series',gen_random_uuid());t:=(r->'row'->>'id')::uuid;
 INSERT INTO private.task_participations_v1(task_id,user_id,period,state,task_revision,reward_snapshot) VALUES(t,u,(today-3)::text,'claimed',1,'{}'),(t,u,(today-2)::text,'claimed',1,'{}');
 IF private.task_checkin_day_v1(t,u)<>1 THEN RAISE EXCEPTION 'Missed day did not reset';END IF;
 r:=public.owner_task_save_v1(NULL,NULL,p||jsonb_build_object('task_key','collectible-'||substr(f::text,1,8),'metric','bio','cadence','once','reward_kind','chat_card','reward_value',2,'reward_schedule','[]'::jsonb),'Rollback collectible',gen_random_uuid());t:=(r->'row'->>'id')::uuid;
 r:=public.owner_task_save_v1(t,1,'{"operation":"active"}','Rollback collectible activation',gen_random_uuid());rev:=(r->'row'->>'revision')::bigint;
 UPDATE public.profiles SET bio='Fixture bio' WHERE id=u;
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 r:=public.claim_task_reward_v1(t,rev);s:=public.claim_task_reward_v1(t,rev);
 SELECT c.quantity INTO quantity FROM private.task_collectibles_v1 c WHERE user_id=u AND code='chat_card';
 IF quantity<>2 OR s->>'idempotent'<>'true' OR public.load_my_task_inventory_v1()->>'actor_id'<>u::text THEN RAISE EXCEPTION 'Collectible inventory/replay mismatch';END IF;
END $$;
SELECT 'PASS: exact seven-day reference amounts, third-day 30 canonical wallet coins, replay prevents second credit, missed-day reset, card inventory and self-scoped inventory. Simulated JWT identities; all fixtures rolled back.' AS result;
ROLLBACK;
