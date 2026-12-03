BEGIN;
-- Isolate existing reward tests from the separately qualified access policy; rollback restores the daily default.
UPDATE private.task_access_policy_v1 SET enabled=false;
DO $$
DECLARE f uuid:=gen_random_uuid();u uuid:=gen_random_uuid();other_user uuid:=gen_random_uuid();q uuid:=gen_random_uuid();p jsonb;r jsonb;s jsonb;policy jsonb;before_wallet bigint;after_wallet bigint;
BEGIN
 INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES(f,'spin-owner-'||f::text||'@example.invalid','{"display_name":"Spin Test Owner"}'),(u,'spin-user-'||u::text||'@example.invalid','{"display_name":"Spin Test Member"}'),(other_user,'spin-other-'||other_user::text||'@example.invalid','{"display_name":"Spin Test Other"}');
 INSERT INTO private.admin_roles(user_id,role,protected) VALUES(f,'owner',true);
 PERFORM set_config('request.jwt.claim.sub',f::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
 p:=public.owner_task_spin_policy_v1();policy:=(p->'policy')-'singleton'-'revision'-'updated_at';policy:=policy||'{"enabled":true,"daily_free":1}';
 BEGIN PERFORM public.owner_task_spin_policy_v1((p->'policy'->>'revision')::bigint,policy||'{"entry_price":10}','Rollback paid option');RAISE EXCEPTION 'Paid field admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'UNSUPPORTED_SPIN_FIELD' THEN RAISE;END IF;END;
 BEGIN PERFORM public.owner_task_spin_policy_v1((p->'policy'->>'revision')::bigint,policy||'{"daily_free":21}','Rollback cap option');RAISE EXCEPTION 'Unbounded cap admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'SPIN_POLICY_INVALID' THEN RAISE;END IF;END;
 p:=public.owner_task_spin_policy_v1((p->'policy'->>'revision')::bigint,policy,'Rollback free wheel enable');
 BEGIN PERFORM public.owner_task_spin_policy_v1(0,policy,'Rollback stale edit');RAISE EXCEPTION 'Stale policy admitted';EXCEPTION WHEN serialization_failure THEN NULL;END;
 PERFORM set_config('request.jwt.claim.sub',u::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 SELECT coin_balance INTO before_wallet FROM public.wallets WHERE user_id=u;
 r:=public.load_task_spin_v1();IF r->>'remaining'<>'1' OR r->>'request_id' IS NULL THEN RAISE EXCEPTION 'Free spin or request token missing';END IF;
 BEGIN PERFORM public.owner_task_spin_policy_v1();RAISE EXCEPTION 'Member can read Owner policy';EXCEPTION WHEN insufficient_privilege THEN NULL;END;
 BEGIN PERFORM public.spin_task_wheel_v1(0,q);RAISE EXCEPTION 'Stale spin admitted';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'SPIN_UNAVAILABLE_REFRESH' THEN RAISE;END IF;END;
 r:=public.spin_task_wheel_v1((p->'policy'->>'revision')::bigint,q);s:=public.spin_task_wheel_v1((p->'policy'->>'revision')::bigint,q);
 IF r->'receipt'<>s->'receipt' OR s->>'idempotent'<>'true' OR (r->'receipt'->>'prize_index')::int NOT BETWEEN 0 AND 6 THEN RAISE EXCEPTION 'Spin replay or index invalid';END IF;
 IF r->'receipt'->'prize_snapshot' IS DISTINCT FROM p->'policy'->'prizes'->((r->'receipt'->>'prize_index')::int) THEN RAISE EXCEPTION 'Prize snapshot differs';END IF;
 BEGIN PERFORM public.spin_task_wheel_v1((p->'policy'->>'revision')::bigint,gen_random_uuid());RAISE EXCEPTION 'Daily cap bypass';EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'DAILY_FREE_SPINS_USED' THEN RAISE;END IF;END;
 s:=public.load_task_spin_v1();IF s->>'remaining'<>'0' OR jsonb_array_length(s->'history')<>1 OR s->>'stars_balance'<>r->'receipt'->>'stars' THEN RAISE EXCEPTION 'Balance/history mismatch';END IF;
 SELECT coin_balance INTO after_wallet FROM public.wallets WHERE user_id=u;IF before_wallet IS DISTINCT FROM after_wallet THEN RAISE EXCEPTION 'Spin touched wallet coins';END IF;
 PERFORM set_config('request.jwt.claim.sub',other_user::text,true);PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',other_user,'role','authenticated')::text,true);
 s:=public.load_task_spin_v1();IF jsonb_array_length(s->'history')<>0 OR s->>'stars_balance'<>'0' THEN RAISE EXCEPTION 'Cross-account history leak';END IF;
 s:=public.spin_task_wheel_v1((p->'policy'->>'revision')::bigint,q);IF s->'receipt'->>'user_id'<>other_user::text OR s->>'idempotent'<>'false' THEN RAISE EXCEPTION 'Cross-account request collision';END IF;
 PERFORM set_config('request.jwt.claim.sub','',true);PERFORM set_config('request.jwt.claims','{"role":"anon"}',true);
 BEGIN PERFORM public.load_task_spin_v1();RAISE EXCEPTION 'Anonymous spin admitted';EXCEPTION WHEN insufficient_privilege THEN NULL;END;
 IF has_function_privilege('anon','public.spin_task_wheel_v1(bigint,uuid)','EXECUTE') OR has_table_privilege('authenticated','private.task_spin_receipts_v1','SELECT') THEN RAISE EXCEPTION 'ACL leak';END IF;
END $$;
SELECT 'PASS: free-spin configuration, paid-field denial, bounded daily cap, revision fence, founder/ordinary/anonymous authorization, request replay, canonical prize-index/snapshot, exact Stars/history, account-scoped request IDs and unchanged wallet coins. Simulated JWT identities; fixtures rolled back; not two-session concurrency or device acceptance.' AS result;
ROLLBACK;
