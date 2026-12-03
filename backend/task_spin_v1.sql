-- Free virtual Stars only: no purchase, paid entry, cash-out, wallet coins or wager.
CREATE TABLE private.task_spin_policy_v1 (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), enabled boolean NOT NULL DEFAULT false,
 title text NOT NULL DEFAULT 'Daily Spin', daily_free integer NOT NULL DEFAULT 1 CHECK(daily_free BETWEEN 0 AND 20),
 prizes jsonb NOT NULL DEFAULT '[{"label":"10 Stars","stars":10,"weight":40},{"label":"30 Stars","stars":30,"weight":25},{"label":"50 Stars","stars":50,"weight":15},{"label":"100 Stars","stars":100,"weight":10},{"label":"500 Stars","stars":500,"weight":6},{"label":"1,000 Stars","stars":1000,"weight":3},{"label":"5,000 Stars","stars":5000,"weight":1}]',
 revision bigint NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO private.task_spin_policy_v1(singleton) VALUES(true);
CREATE TABLE private.task_spin_receipts_v1 (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles,
 request_id uuid NOT NULL,day date NOT NULL,policy_revision bigint NOT NULL,
 prize_index integer NOT NULL,prize_snapshot jsonb NOT NULL,stars bigint NOT NULL CHECK(stars BETWEEN 1 AND 1000000),
 used_credit boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,request_id)
);
CREATE INDEX task_spin_user_day_v1 ON private.task_spin_receipts_v1(user_id,day);
ALTER TABLE private.task_spin_policy_v1 ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.task_spin_receipts_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_spin_policy_v1,private.task_spin_receipts_v1 FROM PUBLIC,anon,authenticated;

CREATE TABLE private.task_spin_credits_v1 (
 participation_id uuid PRIMARY KEY REFERENCES private.task_participations_v1,user_id uuid NOT NULL REFERENCES public.profiles,quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 20),created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.task_spin_credits_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_spin_credits_v1 FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.load_task_spin_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();p private.task_spin_policy_v1;used integer;credits bigint;balance bigint;history jsonb;access jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 access:=private.task_global_access_v1(a);
 SELECT * INTO p FROM private.task_spin_policy_v1;
 SELECT count(*) INTO used FROM private.task_spin_receipts_v1 WHERE user_id=a AND day=(now() AT TIME ZONE 'Asia/Riyadh')::date AND NOT used_credit;
 SELECT greatest(0,coalesce((SELECT sum(quantity) FROM private.task_spin_credits_v1 WHERE user_id=a),0)-(SELECT count(*) FROM private.task_spin_receipts_v1 WHERE user_id=a AND used_credit)) INTO credits;
 SELECT coalesce(sum(stars),0) INTO balance FROM private.task_spin_receipts_v1 WHERE user_id=a;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO history FROM (SELECT id,prize_index,prize_snapshot,stars,created_at FROM private.task_spin_receipts_v1 WHERE user_id=a ORDER BY created_at DESC,id DESC LIMIT 30) x;
 RETURN jsonb_build_object('actor_id',a,'request_id',gen_random_uuid(),'access',access,'enabled',p.enabled AND (access->>'unlocked')::boolean,'title',p.title,'revision',p.revision,'prizes',p.prizes,'remaining',greatest(0,p.daily_free-used)+credits,'earned_remaining',credits,'stars_balance',balance,'history',history,'rules','Free virtual Stars. No monetary value, purchases, transfers, conversion or withdrawals. Daily allowance resets at midnight Asia/Riyadh.');
END $$;

CREATE FUNCTION public.spin_task_wheel_v1(p_revision bigint,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
 LOOP draw:=('x'||substr(replace(gen_random_uuid()::text,'-',''),1,8))::bit(32)::bigint;EXIT WHEN draw<cutoff;END LOOP;
 draw:=draw%total;
 FOR j IN SELECT * FROM jsonb_array_elements(p.prizes) LOOP i:=i+1;acc:=acc+(j->>'weight')::bigint;EXIT WHEN draw<acc;END LOOP;
 INSERT INTO private.task_spin_receipts_v1(user_id,request_id,day,policy_revision,prize_index,prize_snapshot,stars,used_credit)
 VALUES(a,p_request_id,(now() AT TIME ZONE 'Asia/Riyadh')::date,p.revision,i,j,(j->>'stars')::bigint,use_credit) RETURNING * INTO r;
 RETURN jsonb_build_object('actor_id',a,'request_id',p_request_id,'receipt',to_jsonb(r),'idempotent',false);
END $$;

CREATE FUNCTION public.owner_task_spin_policy_v1(p_revision bigint DEFAULT NULL,p_payload jsonb DEFAULT NULL,p_reason text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();p private.task_spin_policy_v1;j jsonb;k text;seen text[]:='{}';
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED';END IF;
 SELECT * INTO p FROM private.task_spin_policy_v1 FOR UPDATE;
 IF p_payload IS NOT NULL THEN
  IF p.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING errcode='40001',message='SPIN_POLICY_CHANGED_REFRESH';END IF;
  IF length(btrim(coalesce(p_reason,'')))<5 OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'REASON_AND_PAYLOAD_REQUIRED';END IF;
  FOR k IN SELECT jsonb_object_keys(p_payload) LOOP IF k NOT IN ('enabled','title','daily_free','prizes') THEN RAISE EXCEPTION 'UNSUPPORTED_SPIN_FIELD';END IF;END LOOP;
  IF jsonb_typeof(p_payload->'enabled') IS DISTINCT FROM 'boolean' OR length(p_payload->>'title') NOT BETWEEN 2 AND 100 OR coalesce(p_payload->>'daily_free','') !~ '^[0-9]+$' OR (p_payload->>'daily_free')::int NOT BETWEEN 0 AND 20 OR jsonb_typeof(p_payload->'prizes') IS DISTINCT FROM 'array' OR jsonb_array_length(p_payload->'prizes')<>7 THEN RAISE EXCEPTION 'SPIN_POLICY_INVALID';END IF;
  FOR j IN SELECT * FROM jsonb_array_elements(p_payload->'prizes') LOOP
   IF jsonb_typeof(j) IS DISTINCT FROM 'object' OR coalesce(j->>'stars','') !~ '^[0-9]+$' OR (j->>'stars')::bigint NOT BETWEEN 1 AND 1000000 OR coalesce(j->>'weight','') !~ '^[0-9]+$' OR (j->>'weight')::bigint NOT BETWEEN 1 AND 1000000 OR length(coalesce(j->>'label','')) NOT BETWEEN 1 AND 40 OR j->>'label'=ANY(seen) THEN RAISE EXCEPTION 'SPIN_PRIZE_INVALID';END IF;
   FOR k IN SELECT jsonb_object_keys(j) LOOP IF k NOT IN ('label','stars','weight') THEN RAISE EXCEPTION 'UNSUPPORTED_SPIN_PRIZE_FIELD';END IF;END LOOP;
   seen:=array_append(seen,j->>'label');
  END LOOP;
  UPDATE private.task_spin_policy_v1 SET enabled=(p_payload->>'enabled')::boolean,title=p_payload->>'title',daily_free=(p_payload->>'daily_free')::integer,prizes=p_payload->'prizes',revision=revision+1,updated_at=now() RETURNING * INTO p;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.spin_policy_changed','task_spin','daily',jsonb_build_object('reason',p_reason,'policy',to_jsonb(p)));
 END IF;
 RETURN jsonb_build_object('actor_id',a,'policy',to_jsonb(p));
END $$;
REVOKE ALL ON FUNCTION public.load_task_spin_v1(),public.spin_task_wheel_v1(bigint,uuid),public.owner_task_spin_policy_v1(bigint,jsonb,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_task_spin_v1(),public.spin_task_wheel_v1(bigint,uuid),public.owner_task_spin_policy_v1(bigint,jsonb,text) TO authenticated;
