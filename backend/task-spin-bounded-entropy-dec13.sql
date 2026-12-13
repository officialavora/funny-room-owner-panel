CREATE OR REPLACE FUNCTION public.spin_task_wheel_v1(p_revision bigint, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a uuid:=auth.uid();p private.task_spin_policy_v1;r private.task_spin_receipts_v1;used integer;credits bigint;use_credit boolean:=false;total bigint;draw bigint;acc bigint:=0;i integer:=-1;j jsonb;cutoff bigint;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'REQUEST_REQUIRED';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('task-spin:'||a::text,0));
 SELECT * INTO r FROM private.task_spin_receipts_v1 WHERE user_id=a AND request_id=p_request_id;
 IF FOUND THEN RETURN jsonb_build_object('actor_id',a,'request_id',p_request_id,'receipt',to_jsonb(r),'idempotent',true);END IF;
 IF NOT (private.task_global_access_v1(a)->>'unlocked')::boolean THEN RAISE EXCEPTION 'DAILY_ROOM_TIME_REQUIRED';END IF;
 SELECT * INTO p FROM private.task_spin_policy_v1 FOR SHARE;
 IF NOT p.enabled OR p.revision<>p_revision THEN RAISE EXCEPTION 'SPIN_UNAVAILABLE_REFRESH';END IF;
 SELECT count(*) INTO used FROM private.task_spin_receipts_v1 WHERE user_id=a AND day=(now() AT TIME ZONE 'Asia/Riyadh')::date AND NOT used_credit;
 SELECT greatest(0,coalesce((SELECT sum(quantity) FROM private.task_spin_credits_v1 WHERE user_id=a),0)-(SELECT count(*) FROM private.task_spin_receipts_v1 WHERE user_id=a AND used_credit)) INTO credits;
 IF used>=p.daily_free THEN IF credits<1 THEN RAISE EXCEPTION 'DAILY_FREE_SPINS_USED';END IF;use_credit:=true;END IF;
 SELECT sum((v->>'weight')::bigint) INTO total FROM jsonb_array_elements(p.prizes) v;
 cutoff:=(4294967296::bigint/total)*total;
 FOR rng_attempt IN 1..128 LOOP draw:=('x'||substr(replace(gen_random_uuid()::text,'-',''),1,8))::bit(32)::bigint;EXIT WHEN draw<cutoff;END LOOP; IF draw>=cutoff THEN RAISE EXCEPTION 'SPIN_ENTROPY_RETRY'; END IF;
 draw:=draw%total;
 FOR j IN SELECT * FROM jsonb_array_elements(p.prizes) LOOP i:=i+1;acc:=acc+(j->>'weight')::bigint;EXIT WHEN draw<acc;END LOOP;
 INSERT INTO private.task_spin_receipts_v1(user_id,request_id,day,policy_revision,prize_index,prize_snapshot,stars,used_credit)
 VALUES(a,p_request_id,(now() AT TIME ZONE 'Asia/Riyadh')::date,p.revision,i,j,(j->>'stars')::bigint,use_credit) RETURNING * INTO r;
 RETURN jsonb_build_object('actor_id',a,'request_id',p_request_id,'receipt',to_jsonb(r),'idempotent',false);
END $function$
;

