-- Additive task centre. Install/qualify in staging before a separately admitted release.
-- No seed activation, cash-out, random rewards or client-supplied completion.
CREATE TABLE private.task_definitions_v1 (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_key text NOT NULL UNIQUE,
 title text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL,
 metric text NOT NULL, target bigint NOT NULL CHECK(target BETWEEN 1 AND 1000000000),
 cadence text NOT NULL CHECK(cadence IN ('once','daily','weekly','monthly')),
 verification text NOT NULL CHECK(verification IN ('automatic','review')),
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','active','paused','archived')),
 reward_kind text NOT NULL DEFAULT 'points' CHECK(reward_kind IN ('points','coins','cosmetic')),
 reward_value bigint NOT NULL DEFAULT 0 CHECK(reward_value BETWEEN 0 AND 1000000000),
 reward_code text NOT NULL DEFAULT '', reward_days integer CHECK(reward_days BETWEEN 1 AND 3650),
 starts_at timestamptz NOT NULL DEFAULT now(), ends_at timestamptz,
 rules text NOT NULL DEFAULT '', sort_order integer NOT NULL DEFAULT 0,
 revision bigint NOT NULL DEFAULT 1, created_by uuid NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(ends_at IS NULL OR ends_at>starts_at), CHECK(length(task_key) BETWEEN 2 AND 100),
 CHECK(length(title) BETWEEN 2 AND 150), CHECK(length(description)<=2000), CHECK(length(rules)<=5000)
);
CREATE UNIQUE INDEX task_semantic_unique_v1 ON private.task_definitions_v1(metric,cadence,target)
 WHERE state<>'archived';
CREATE TABLE private.task_participations_v1 (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES private.task_definitions_v1,
 user_id uuid NOT NULL REFERENCES public.profiles, period text NOT NULL,
 state text NOT NULL CHECK(state IN ('submitted','approved','rejected','claimed')),
 evidence text NOT NULL DEFAULT '', review_note text NOT NULL DEFAULT '', reviewed_by uuid,
 task_revision bigint NOT NULL, reward_snapshot jsonb NOT NULL, grant_id uuid,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(task_id,user_id,period), CHECK(length(evidence)<=4000), CHECK(length(review_note)<=2000)
);
CREATE INDEX task_participations_review_v1 ON private.task_participations_v1(state,created_at);
CREATE TABLE private.task_requests_v1 (
 actor_id uuid NOT NULL, request_id uuid NOT NULL, body_hash text NOT NULL, result jsonb NOT NULL,
 PRIMARY KEY(actor_id,request_id)
);
ALTER TABLE private.task_definitions_v1 ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.task_participations_v1 ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.task_requests_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_definitions_v1,private.task_participations_v1,private.task_requests_v1 FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.task_period_v1(c text) RETURNS text
 LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE c WHEN 'once' THEN 'once' WHEN 'daily' THEN to_char(now() AT TIME ZONE 'Asia/Riyadh','YYYY-MM-DD')
 WHEN 'weekly' THEN to_char(date_trunc('week',now() AT TIME ZONE 'Asia/Riyadh'),'YYYY-MM-DD')
 WHEN 'monthly' THEN to_char(now() AT TIME ZONE 'Asia/Riyadh','YYYY-MM') END
$$;
REVOKE ALL ON FUNCTION private.task_period_v1(text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION private.task_progress_v1(t private.task_definitions_v1,u uuid) RETURNS bigint
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE p public.profiles; n bigint:=0;
BEGIN
 SELECT * INTO p FROM public.profiles WHERE id=u AND status='active';
 IF NOT FOUND THEN RETURN 0; END IF;
 IF t.verification<>'automatic' THEN RETURN 0; END IF;
 CASE t.metric
 WHEN 'checkin' THEN RETURN 1;
 WHEN 'bio' THEN RETURN CASE WHEN length(btrim(coalesce(p.bio,'')))>=3 THEN 1 ELSE 0 END;
 WHEN 'profile' THEN RETURN CASE WHEN length(btrim(coalesce(p.display_name,'')))>=2 AND length(btrim(coalesce(p.bio,'')))>=3 AND coalesce(p.avatar_url,'')<>'' AND p.country_code IS NOT NULL THEN 1 ELSE 0 END;
 WHEN 'email' THEN SELECT count(*) INTO n FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL; RETURN n;
 ELSE RETURN 0; END CASE;
END $$;
REVOKE ALL ON FUNCTION private.task_progress_v1(private.task_definitions_v1,uuid) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.owner_tasks_list_v1(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid(); r jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO r FROM (SELECT * FROM private.task_definitions_v1 ORDER BY sort_order,task_key LIMIT 50 OFFSET greatest(p_offset,0)) x;
 RETURN jsonb_build_object('actor_id',a,'rows',r);
END $$;

CREATE FUNCTION public.owner_task_save_v1(p_id uuid,p_revision bigint,p_payload jsonb,p_reason text,p_request_id uuid) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid(); old private.task_definitions_v1; t private.task_definitions_v1;
 req private.task_requests_v1; h text; res jsonb; k text; v text; op text:=p_payload->>'operation';
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED'; END IF;
 IF p_request_id IS NULL OR length(btrim(coalesce(p_reason,'')))<5 OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'REQUEST_PAYLOAD_REASON_REQUIRED'; END IF;
 h:=md5(jsonb_build_array(p_id,p_revision,p_payload,p_reason)::text);
 PERFORM pg_advisory_xact_lock(hashtextextended(a::text||p_request_id::text,0));
 SELECT * INTO req FROM private.task_requests_v1 WHERE actor_id=a AND request_id=p_request_id;
 IF FOUND THEN IF req.body_hash<>h THEN RAISE EXCEPTION 'REQUEST_ID_CONFLICT'; END IF; RETURN req.result; END IF;
 IF p_id IS NOT NULL THEN
  SELECT * INTO old FROM private.task_definitions_v1 WHERE id=p_id FOR UPDATE;
  IF NOT FOUND OR old.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING errcode='40001',message='TASK_CHANGED_REFRESH'; END IF;
 ELSIF p_revision IS NOT NULL THEN RAISE EXCEPTION 'NEW_TASK_REVISION_INVALID'; END IF;
 IF op IS NOT NULL THEN
  IF p_id IS NULL OR op NOT IN ('active','paused','archived','draft') OR old.state='archived' THEN RAISE EXCEPTION 'STATE_OPERATION_INVALID'; END IF;
  IF op='active' AND (old.reward_value<1 OR length(btrim(old.rules))<5 OR old.ends_at<=now()) THEN RAISE EXCEPTION 'CONFIGURE_REWARD_RULES_AND_SCHEDULE_FIRST'; END IF;
  UPDATE private.task_definitions_v1 SET state=op,revision=revision+1,updated_at=now() WHERE id=p_id RETURNING * INTO t;
 ELSE
  FOR k IN SELECT jsonb_object_keys(p_payload) LOOP
   IF k NOT IN ('task_key','title','description','category','metric','target','cadence','verification','reward_kind','reward_value','reward_code','reward_days','starts_at','ends_at','rules','sort_order') THEN RAISE EXCEPTION 'UNKNOWN_FIELD:%',k; END IF;
  END LOOP;
  t:=jsonb_populate_record(NULL::private.task_definitions_v1,p_payload);
  IF t.task_key !~ '^[a-z0-9][a-z0-9-]{1,99}$' OR t.task_key IS NULL THEN RAISE EXCEPTION 'TASK_KEY_INVALID'; END IF;
  IF t.verification='automatic' AND (t.metric NOT IN ('checkin','bio','profile','email') OR t.target<>1) THEN RAISE EXCEPTION 'AUTOMATIC_METRIC_NOT_SUPPORTED'; END IF;
  IF t.metric IS NULL OR t.metric NOT IN ('checkin','bio','profile','email','photos','photo-verification','room-minutes','mic-minutes','gift-count','followers','moment-likes','moment','room-share','rooms-messaged','pk-completed','gift-coins-sent','gift-recipients','gift-coins-received','selected-gift','recharge-count','recharge-coins','invite-share','invite-verified','invite-mic-minutes','invite-recharge','invite-gift-senders','invite-active','social-approved','social-quality','social-clicks') THEN RAISE EXCEPTION 'METRIC_INVALID'; END IF;
  IF t.reward_kind='cosmetic' AND (t.reward_value<>1 OR NOT EXISTS(SELECT 1 FROM public.cosmetic_catalog WHERE code=t.reward_code AND active)) THEN RAISE EXCEPTION 'ACTIVE_COSMETIC_QUANTITY_ONE_REQUIRED'; END IF;
  IF old.id IS NOT NULL AND (old.state NOT IN ('draft','paused') OR EXISTS(SELECT 1 FROM private.task_participations_v1 WHERE task_id=old.id)) THEN RAISE EXCEPTION 'TASK_HAS_HISTORY_OR_IS_ACTIVE_ARCHIVE_AND_CREATE_SUCCESSOR'; END IF;
  IF p_id IS NULL THEN
   INSERT INTO private.task_definitions_v1(task_key,title,description,category,metric,target,cadence,verification,reward_kind,reward_value,reward_code,reward_days,starts_at,ends_at,rules,sort_order,created_by)
   VALUES(t.task_key,t.title,coalesce(t.description,''),t.category,t.metric,t.target,t.cadence,t.verification,t.reward_kind,coalesce(t.reward_value,0),coalesce(t.reward_code,''),t.reward_days,coalesce(t.starts_at,now()),t.ends_at,coalesce(t.rules,''),coalesce(t.sort_order,0),a) RETURNING * INTO t;
  ELSE
   UPDATE private.task_definitions_v1 SET task_key=t.task_key,title=t.title,description=coalesce(t.description,''),category=t.category,metric=t.metric,target=t.target,cadence=t.cadence,verification=t.verification,reward_kind=t.reward_kind,reward_value=coalesce(t.reward_value,0),reward_code=coalesce(t.reward_code,''),reward_days=t.reward_days,starts_at=coalesce(t.starts_at,old.starts_at),ends_at=t.ends_at,rules=coalesce(t.rules,''),sort_order=coalesce(t.sort_order,0),revision=revision+1,updated_at=now() WHERE id=p_id RETURNING * INTO t;
  END IF;
 END IF;
 res:=jsonb_build_object('actor_id',a,'request_id',p_request_id,'row',to_jsonb(t));
 INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.saved','task',t.id::text,jsonb_build_object('reason',p_reason,'before',to_jsonb(old),'after',to_jsonb(t)));
 INSERT INTO private.task_requests_v1 VALUES(a,p_request_id,h,res); RETURN res;
END $$;

CREATE FUNCTION public.load_my_tasks_v1() RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid(); r jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'description',t.description,'category',t.category,'target',t.target,'cadence',t.cadence,'verification',t.verification,'rules',t.rules,'ends_at',t.ends_at,'revision',t.revision,'reward_kind',t.reward_kind,'reward_value',t.reward_value,'reward_code',t.reward_code,'reward_days',t.reward_days,'period',private.task_period_v1(t.cadence),'progress',CASE WHEN p.state IN ('approved','claimed') THEN t.target ELSE private.task_progress_v1(t,a) END,'state',coalesce(p.state,'available'),'review_note',coalesce(p.review_note,'')) ORDER BY t.sort_order,t.task_key),'[]') INTO r
 FROM private.task_definitions_v1 t LEFT JOIN private.task_participations_v1 p ON p.task_id=t.id AND p.user_id=a AND p.period=private.task_period_v1(t.cadence)
 WHERE t.state='active' AND t.starts_at<=now() AND (t.ends_at IS NULL OR t.ends_at>now());
 RETURN jsonb_build_object('actor_id',a,'server_time',now(),'timezone','Asia/Riyadh','rows',r);
END $$;

CREATE FUNCTION public.submit_task_evidence_v1(p_task uuid,p_revision bigint,p_evidence text) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();t private.task_definitions_v1;p private.task_participations_v1;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 SELECT * INTO t FROM private.task_definitions_v1 WHERE id=p_task FOR SHARE;
 IF NOT FOUND OR t.state<>'active' OR t.verification<>'review' OR t.revision<>p_revision OR t.starts_at>now() OR t.ends_at<=now() THEN RAISE EXCEPTION 'TASK_UNAVAILABLE_REFRESH'; END IF;
 IF length(btrim(coalesce(p_evidence,''))) NOT BETWEEN 5 AND 4000 THEN RAISE EXCEPTION 'EVIDENCE_REQUIRED'; END IF;
 INSERT INTO private.task_participations_v1(task_id,user_id,period,state,evidence,task_revision,reward_snapshot)
 VALUES(t.id,a,private.task_period_v1(t.cadence),'submitted',p_evidence,t.revision,jsonb_build_object('kind',t.reward_kind,'value',t.reward_value,'code',t.reward_code,'days',t.reward_days))
 ON CONFLICT(task_id,user_id,period) DO NOTHING RETURNING * INTO p;
 IF p.id IS NULL THEN SELECT * INTO p FROM private.task_participations_v1 WHERE task_id=t.id AND user_id=a AND period=private.task_period_v1(t.cadence); END IF;
 RETURN jsonb_build_object('id',p.id,'state',p.state);
END $$;

CREATE FUNCTION public.owner_task_submissions_v1(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();r jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO r FROM (SELECT p.id,p.task_id,p.state,p.evidence,p.review_note,p.created_at,p.updated_at,t.title,u.public_id FROM private.task_participations_v1 p JOIN private.task_definitions_v1 t ON t.id=p.task_id JOIN public.profiles u ON u.id=p.user_id ORDER BY (p.state='submitted') DESC,p.created_at DESC LIMIT 50 OFFSET greatest(p_offset,0)) x;
 RETURN jsonb_build_object('actor_id',a,'rows',r);
END $$;

CREATE FUNCTION public.owner_task_review_v1(p_submission uuid,p_approve boolean,p_note text) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();p private.task_participations_v1;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED'; END IF;
 IF p_approve IS NULL OR length(btrim(coalesce(p_note,''))) NOT BETWEEN 5 AND 2000 THEN RAISE EXCEPTION 'REVIEW_REASON_REQUIRED'; END IF;
 SELECT * INTO p FROM private.task_participations_v1 WHERE id=p_submission FOR UPDATE;
 IF NOT FOUND OR p.state<>'submitted' THEN RAISE EXCEPTION 'SUBMISSION_ALREADY_REVIEWED_OR_MISSING'; END IF;
 UPDATE private.task_participations_v1 SET state=CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,review_note=p_note,reviewed_by=a,updated_at=now() WHERE id=p.id;
 INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.reviewed','task_submission',p.id::text,jsonb_build_object('approved',p_approve,'note',p_note));
 RETURN jsonb_build_object('id',p.id,'state',CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END);
END $$;

CREATE FUNCTION public.claim_task_reward_v1(p_task uuid,p_revision bigint) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();t private.task_definitions_v1;p private.task_participations_v1;g public.reward_grants;d jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 SELECT * INTO t FROM private.task_definitions_v1 WHERE id=p_task FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TASK_MISSING'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(a::text||t.id::text||private.task_period_v1(t.cadence),0));
 SELECT * INTO p FROM private.task_participations_v1 WHERE task_id=t.id AND user_id=a AND period=private.task_period_v1(t.cadence) FOR UPDATE;
 IF p.state='claimed' THEN RETURN jsonb_build_object('id',p.id,'state','claimed','idempotent',true); END IF;
 IF t.state<>'active' OR t.revision<>p_revision OR t.starts_at>now() OR t.ends_at<=now() OR t.reward_value<1 THEN RAISE EXCEPTION 'TASK_UNAVAILABLE_REFRESH'; END IF;
 IF t.verification='review' AND (p.id IS NULL OR p.state<>'approved') THEN RAISE EXCEPTION 'VERIFIED_APPROVAL_REQUIRED'; END IF;
 IF t.verification='automatic' AND private.task_progress_v1(t,a)<t.target THEN RAISE EXCEPTION 'TASK_INCOMPLETE'; END IF;
 IF p.id IS NULL THEN
  INSERT INTO private.task_participations_v1(task_id,user_id,period,state,task_revision,reward_snapshot) VALUES(t.id,a,private.task_period_v1(t.cadence),'approved',t.revision,jsonb_build_object('kind',t.reward_kind,'value',t.reward_value,'code',t.reward_code,'days',t.reward_days)) RETURNING * INTO p;
 END IF;
 IF t.reward_kind='points' THEN
  UPDATE public.profiles SET points=coalesce(points,0)+t.reward_value WHERE id=a;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.points_claimed','task_submission',p.id::text,jsonb_build_object('quantity',t.reward_value));
 ELSE
  INSERT INTO public.reward_grants(request_id,user_id,source,reward_kind,catalogue_code,quantity,permanent,state,reason,actor_id)
  VALUES(p.id,a,'campaign',t.reward_kind,t.reward_code,t.reward_value,t.reward_days IS NULL,'active','Task: '||t.task_key,a) RETURNING * INTO g;
  d:=private.apply_reward_canonical(a,t.reward_kind,t.reward_code,t.reward_value,t.reward_days::bigint*86400,t.reward_days IS NULL,p.id,a,'Task: '||t.task_key,g.id);
  UPDATE public.reward_grants SET canonical_table=d->>'canonical_table',canonical_id=d->>'canonical_id',after_snapshot=d,applied_at=now() WHERE id=g.id;
 END IF;
 UPDATE private.task_participations_v1 SET state='claimed',grant_id=g.id,updated_at=now() WHERE id=p.id;
 RETURN jsonb_build_object('id',p.id,'state','claimed','reward',p.reward_snapshot,'idempotent',false);
END $$;

REVOKE ALL ON FUNCTION public.owner_tasks_list_v1(integer),public.owner_task_save_v1(uuid,bigint,jsonb,text,uuid),public.load_my_tasks_v1(),public.submit_task_evidence_v1(uuid,bigint,text),public.owner_task_submissions_v1(integer),public.owner_task_review_v1(uuid,boolean,text),public.claim_task_reward_v1(uuid,bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.owner_tasks_list_v1(integer),public.owner_task_save_v1(uuid,bigint,jsonb,text,uuid),public.load_my_tasks_v1(),public.submit_task_evidence_v1(uuid,bigint,text),public.owner_task_submissions_v1(integer),public.owner_task_review_v1(uuid,boolean,text),public.claim_task_reward_v1(uuid,bigint) TO authenticated;

CREATE FUNCTION public.load_my_task_history_v1(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();r jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO r FROM (SELECT p.id,t.title,p.period,p.state,p.review_note,p.reward_snapshot,p.created_at,p.updated_at FROM private.task_participations_v1 p JOIN private.task_definitions_v1 t ON t.id=p.task_id WHERE p.user_id=a ORDER BY p.updated_at DESC,p.id LIMIT 50 OFFSET greatest(p_offset,0)) x;
 RETURN jsonb_build_object('actor_id',a,'rows',r);
END $$;
REVOKE ALL ON FUNCTION public.load_my_task_history_v1(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_my_task_history_v1(integer) TO authenticated;
