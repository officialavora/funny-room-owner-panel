-- Canonical clean installation; existing Funny Room foundations required.
-- Additive task centre. Install/qualify in staging before a separately admitted release.
-- No seed activation, cash-out, random rewards or client-supplied completion.
CREATE TABLE private.task_definitions_v1 (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_key text NOT NULL UNIQUE,
 title text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL,
 metric text NOT NULL, target bigint NOT NULL CHECK(target BETWEEN 1 AND 1000000000),
 cadence text NOT NULL CHECK(cadence IN ('once','daily','weekly','monthly')),
 verification text NOT NULL CHECK(verification IN ('automatic','review')),
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','active','paused','archived')),
 reward_kind text NOT NULL DEFAULT 'points' CHECK(reward_kind IN ('points','coins','cosmetic','chat_card','red_card','yellow_card','football','spin_token')),
 reward_value bigint NOT NULL DEFAULT 0 CHECK(reward_value BETWEEN 0 AND 1000000000),
 gate_enabled boolean NOT NULL DEFAULT false,gate_seconds integer NOT NULL DEFAULT 3600 CHECK(gate_seconds BETWEEN 60 AND 31536000 AND gate_seconds%60=0),gate_room_scope text NOT NULL DEFAULT 'own' CHECK(gate_room_scope IN ('own','other','any')),gate_period text NOT NULL DEFAULT 'daily' CHECK(gate_period IN ('daily','once')),
 reward_schedule jsonb NOT NULL DEFAULT '[]', reward_code text NOT NULL DEFAULT '', reward_days integer CHECK(reward_days BETWEEN 1 AND 3650),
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
 evidence text NOT NULL DEFAULT '', evidence_history jsonb NOT NULL DEFAULT '[]', review_note text NOT NULL DEFAULT '', reviewed_by uuid,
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

CREATE TABLE private.task_collectibles_v1 (
 user_id uuid NOT NULL REFERENCES public.profiles,code text NOT NULL CHECK(code IN ('chat_card','red_card','yellow_card','football')),quantity bigint NOT NULL CHECK(quantity>=0),PRIMARY KEY(user_id,code)
);
ALTER TABLE private.task_collectibles_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_collectibles_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_checkin_day_v1(t uuid,u uuid) RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT (count(*)%7+1)::integer FROM (SELECT period::date AS day,row_number() OVER(ORDER BY period DESC) AS rn FROM private.task_participations_v1 WHERE task_id=t AND user_id=u AND state='claimed' AND period<to_char(now() AT TIME ZONE 'Asia/Riyadh','YYYY-MM-DD') AND period~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$') x WHERE day=(now() AT TIME ZONE 'Asia/Riyadh')::date-rn::integer
$$;
CREATE FUNCTION private.task_reward_amount_v1(t private.task_definitions_v1,u uuid) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN t.metric='checkin' AND t.cadence='daily' AND jsonb_array_length(t.reward_schedule)=7 THEN (t.reward_schedule->>(private.task_checkin_day_v1(t.id,u)-1))::bigint ELSE t.reward_value END
$$;
REVOKE ALL ON FUNCTION private.task_checkin_day_v1(uuid,uuid),private.task_reward_amount_v1(private.task_definitions_v1,uuid) FROM PUBLIC,anon,authenticated;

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
  IF p_id IS NULL OR op NOT IN ('active','paused','archived','draft') OR (old.state='archived' AND op<>'paused') THEN RAISE EXCEPTION 'STATE_OPERATION_INVALID'; END IF;
  IF op='active' AND (old.reward_value<1 OR length(btrim(old.rules))<5 OR old.ends_at<=now()) THEN RAISE EXCEPTION 'CONFIGURE_REWARD_RULES_AND_SCHEDULE_FIRST'; END IF;
  UPDATE private.task_definitions_v1 SET state=op,revision=revision+1,updated_at=now() WHERE id=p_id RETURNING * INTO t;
 ELSE
  FOR k IN SELECT jsonb_object_keys(p_payload) LOOP
   IF k NOT IN ('task_key','title','description','category','metric','target','cadence','verification','reward_kind','reward_value','reward_code','reward_days','reward_schedule','gate_enabled','gate_seconds','gate_room_scope','gate_period','starts_at','ends_at','rules','sort_order') THEN RAISE EXCEPTION 'UNKNOWN_FIELD:%',k; END IF;
  END LOOP;
  t:=jsonb_populate_record(NULL::private.task_definitions_v1,p_payload);
  t.reward_schedule:=coalesce(t.reward_schedule,'[]');
  t.gate_enabled:=coalesce(t.gate_enabled,false);t.gate_seconds:=coalesce(t.gate_seconds,3600);t.gate_room_scope:=coalesce(t.gate_room_scope,'own');t.gate_period:=coalesce(t.gate_period,'daily');
  IF t.gate_seconds NOT BETWEEN 60 AND 31536000 OR t.gate_seconds%60<>0 OR t.gate_period='daily' AND t.gate_seconds>86400 OR t.gate_room_scope NOT IN ('own','other','any') OR t.gate_period NOT IN ('daily','once') THEN RAISE EXCEPTION 'TASK_GATE_INVALID';END IF;
  IF jsonb_typeof(t.reward_schedule) IS DISTINCT FROM 'array' OR jsonb_array_length(t.reward_schedule) NOT IN (0,7) THEN RAISE EXCEPTION 'CHECKIN_SCHEDULE_INVALID'; END IF;
  IF jsonb_array_length(t.reward_schedule)=7 THEN
   IF t.metric<>'checkin' OR t.cadence<>'daily' OR t.verification<>'automatic' THEN RAISE EXCEPTION 'CHECKIN_SCHEDULE_ONLY'; END IF;
   FOR v IN SELECT jsonb_array_elements_text(t.reward_schedule) LOOP IF v !~ '^[0-9]+$' OR v::bigint NOT BETWEEN 1 AND 1000000000 THEN RAISE EXCEPTION 'CHECKIN_AMOUNT_INVALID';END IF;END LOOP;
  END IF;
  IF t.task_key !~ '^[a-z0-9][a-z0-9-]{1,99}$' OR t.task_key IS NULL THEN RAISE EXCEPTION 'TASK_KEY_INVALID'; END IF;
  IF t.verification='automatic' AND (t.metric NOT IN ('checkin','bio','profile','email','photos','followers','moment','moment-likes','rooms-messaged','gift-count','gift-recipients','gift-coins-sent','gift-coins-received','gift-diamonds-received','recharge-count','recharge-coins','single-recharge-coins','invite-verified','room-minutes','mic-minutes','invite-mic-minutes') OR t.metric IN ('checkin','bio','profile','email') AND t.target<>1) THEN RAISE EXCEPTION 'AUTOMATIC_METRIC_NOT_SUPPORTED'; END IF;
  IF t.metric IN ('invite-verified','invite-mic-minutes') AND (t.verification<>'automatic' OR t.target<>1 OR t.reward_kind<>'spin_token') THEN RAISE EXCEPTION 'INVITE_FREE_SPIN_RULE_REQUIRED';END IF;
  IF t.metric IN ('social-approved','social-quality','social-clicks') AND (t.cadence<>'weekly' OR t.verification<>'review') THEN RAISE EXCEPTION 'SOCIAL_WEEKLY_REVIEW_REQUIRED';END IF;
  IF t.metric IS NULL OR t.metric NOT IN ('checkin','bio','profile','email','photos','photo-verification','room-minutes','mic-minutes','gift-count','followers','moment-likes','moment','room-share','rooms-messaged','pk-completed','gift-coins-sent','gift-recipients','gift-coins-received','gift-diamonds-received','single-recharge-coins','greet-members','conversation-rounds','selected-gift','recharge-count','recharge-coins','invite-share','invite-verified','invite-mic-minutes','invite-recharge','invite-gift-senders','invite-active','social-approved','social-quality','social-clicks') THEN RAISE EXCEPTION 'METRIC_INVALID'; END IF;
  IF t.reward_kind='spin_token' AND (t.reward_value NOT BETWEEN 1 AND 20 OR t.metric NOT IN ('bio','profile','email','photos','photo-verification','room-minutes','mic-minutes','invite-verified','invite-mic-minutes')) THEN RAISE EXCEPTION 'SPINS_REQUIRE_FREE_NONPURCHASE_TASK';END IF;
  IF t.reward_kind='cosmetic' AND (t.reward_value<>1 OR NOT EXISTS(SELECT 1 FROM public.cosmetic_catalog WHERE code=t.reward_code AND active)) THEN RAISE EXCEPTION 'ACTIVE_COSMETIC_QUANTITY_ONE_REQUIRED'; END IF;
  IF old.id IS NOT NULL AND old.state='archived' THEN RAISE EXCEPTION 'ARCHIVED_TASK_IS_READ_ONLY';END IF;
  IF old.id IS NOT NULL AND EXISTS(SELECT 1 FROM private.task_participations_v1 WHERE task_id=old.id) AND (t.metric<>old.metric OR t.cadence<>old.cadence OR t.task_key<>old.task_key) THEN RAISE EXCEPTION 'TASK_IDENTITY_WITH_HISTORY_CANNOT_CHANGE';END IF;
  IF old.state='active' AND coalesce(t.reward_value,0)<1 THEN RAISE EXCEPTION 'PAUSE_TASK_BEFORE_REMOVING_REWARD';END IF;
  IF p_id IS NULL THEN
   INSERT INTO private.task_definitions_v1(task_key,title,description,category,metric,target,cadence,verification,reward_kind,reward_value,reward_code,reward_days,reward_schedule,gate_enabled,gate_seconds,gate_room_scope,gate_period,starts_at,ends_at,rules,sort_order,created_by)
   VALUES(t.task_key,t.title,coalesce(t.description,''),t.category,t.metric,t.target,t.cadence,t.verification,t.reward_kind,coalesce(t.reward_value,0),coalesce(t.reward_code,''),t.reward_days,t.reward_schedule,t.gate_enabled,t.gate_seconds,t.gate_room_scope,t.gate_period,coalesce(t.starts_at,now()),t.ends_at,coalesce(t.rules,''),coalesce(t.sort_order,0),a) RETURNING * INTO t;
  ELSE
   UPDATE private.task_definitions_v1 SET task_key=t.task_key,title=t.title,description=coalesce(t.description,''),category=t.category,metric=t.metric,target=t.target,cadence=t.cadence,verification=t.verification,reward_kind=t.reward_kind,reward_value=coalesce(t.reward_value,0),reward_code=coalesce(t.reward_code,''),reward_days=t.reward_days,reward_schedule=t.reward_schedule,gate_enabled=t.gate_enabled,gate_seconds=t.gate_seconds,gate_room_scope=t.gate_room_scope,gate_period=t.gate_period,starts_at=coalesce(t.starts_at,old.starts_at),ends_at=t.ends_at,rules=coalesce(t.rules,''),sort_order=coalesce(t.sort_order,0),revision=revision+1,updated_at=now() WHERE id=p_id RETURNING * INTO t;
  END IF;
 END IF;
 res:=jsonb_build_object('actor_id',a,'request_id',p_request_id,'row',to_jsonb(t));
 INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.saved','task',t.id::text,jsonb_build_object('reason',p_reason,'before',to_jsonb(old),'after',to_jsonb(t)));
 INSERT INTO private.task_requests_v1 VALUES(a,p_request_id,h,res); RETURN res;
END $$;

CREATE FUNCTION public.load_my_tasks_v1() RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid(); r jsonb;access jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 access:=private.task_global_access_v1(a);IF NOT (access->>'unlocked')::boolean THEN RETURN jsonb_build_object('actor_id',a,'access',access,'rows','[]'::jsonb);END IF;
 WITH task_gates AS MATERIALIZED (SELECT d.id,CASE WHEN d.gate_enabled THEN private.task_definition_access_v1(d,a) ELSE NULL END AS status FROM private.task_definitions_v1 d WHERE d.state='active' AND d.starts_at<=now() AND (d.ends_at IS NULL OR d.ends_at>now()))
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',t.id::text||CASE WHEN c.channel<>'' THEN ':'||c.channel ELSE '' END,'task_id',t.id,'channel',c.channel,'title',t.title||CASE WHEN c.channel<>'' THEN ' · '||c.channel ELSE '' END,'description',t.description,'category',t.category,'target',CASE WHEN p.state IN ('submitted','approved','claimed') THEN coalesce((p.reward_snapshot->'definition'->>'target')::bigint,t.target) ELSE t.target END,'cadence',t.cadence,'verification',t.verification,'rules',CASE WHEN p.state IN ('submitted','approved','claimed') THEN coalesce(p.reward_snapshot->'definition'->>'rules',t.rules) ELSE t.rules END,'ends_at',t.ends_at,'revision',t.revision,'reward_kind',CASE WHEN p.state IN ('approved','claimed') THEN coalesce(p.reward_snapshot->>'kind',t.reward_kind) ELSE t.reward_kind END,'reward_value',CASE WHEN p.state IN ('approved','claimed') THEN coalesce((p.reward_snapshot->>'value')::bigint,private.task_reward_amount_v1(t,a)) ELSE private.task_reward_amount_v1(t,a) END,'reward_schedule',t.reward_schedule,'streak_day',private.task_checkin_day_v1(t.id,a),'reward_code',t.reward_code,'reward_days',t.reward_days,'period',private.task_period_v1(t.cadence),'progress',CASE WHEN p.state IN ('approved','claimed') THEN coalesce((p.reward_snapshot->'definition'->>'target')::bigint,t.target) ELSE private.task_progress_v1(t,a) END,'state',coalesce(p.state,'available'),'review_note',coalesce(p.review_note,''),'task_access',tg.status,'blocking_reason',CASE WHEN t.gate_enabled AND NOT (tg.status->>'unlocked')::boolean THEN 'Task room-time requirement incomplete' WHEN c.channel<>'' AND EXISTS(SELECT 1 FROM private.task_social_claims_v1 sc WHERE sc.user_id=a AND sc.channel=c.channel AND sc.week=private.task_period_v1('weekly')) THEN 'Channel rewarded this week' WHEN c.channel<>'' AND EXISTS(SELECT 1 FROM private.task_social_claims_v1 sc WHERE sc.user_id=a AND sc.claim_day=(now() AT TIME ZONE 'Asia/Riyadh')::date) THEN 'Daily share reward already claimed' ELSE '' END) ORDER BY t.sort_order,t.task_key),'[]') INTO r
 FROM private.task_definitions_v1 t JOIN task_gates tg ON tg.id=t.id CROSS JOIN LATERAL unnest(CASE WHEN t.metric IN ('social-approved','social-quality','social-clicks') THEN ARRAY['Facebook','X','TikTok','Instagram'] ELSE ARRAY[''] END) c(channel) LEFT JOIN private.task_participations_v1 p ON p.task_id=t.id AND p.user_id=a AND p.period=private.task_period_v1(t.cadence)||CASE WHEN c.channel<>'' THEN ':'||c.channel ELSE '' END
 WHERE t.metric NOT IN ('invite-verified','invite-mic-minutes') AND t.state='active' AND t.starts_at<=now() AND (t.ends_at IS NULL OR t.ends_at>now());
 RETURN jsonb_build_object('actor_id',a,'access',access,'server_time',now(),'timezone','Asia/Riyadh','rows',r);
END $$;

CREATE FUNCTION public.submit_task_evidence_v1(p_task uuid,p_revision bigint,p_evidence text) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();t private.task_definitions_v1;p private.task_participations_v1;proof jsonb;period_key text;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 SELECT * INTO t FROM private.task_definitions_v1 WHERE id=p_task FOR SHARE;
 IF NOT FOUND OR t.state<>'active' OR t.verification<>'review' OR t.revision<>p_revision OR t.starts_at>now() OR t.ends_at<=now() THEN RAISE EXCEPTION 'TASK_UNAVAILABLE_REFRESH'; END IF;
 PERFORM private.task_assert_access_v1(a,t);
 period_key:=private.task_period_v1(t.cadence);
 IF t.metric IN ('social-approved','social-quality','social-clicks') THEN proof:=private.task_validate_social_proof_v1(a,p_evidence);period_key:=period_key||':'||(proof->>'channel');END IF;
 IF length(btrim(coalesce(p_evidence,''))) NOT BETWEEN 5 AND 4000 THEN RAISE EXCEPTION 'EVIDENCE_REQUIRED'; END IF;
 INSERT INTO private.task_participations_v1 AS previous(task_id,user_id,period,state,evidence,task_revision,reward_snapshot)
 VALUES(t.id,a,period_key,'submitted',p_evidence,t.revision,jsonb_build_object('kind',t.reward_kind,'value',t.reward_value,'code',t.reward_code,'days',t.reward_days,'definition',jsonb_build_object('title',t.title,'description',t.description,'rules',t.rules,'metric',t.metric,'target',t.target,'cadence',t.cadence,'reward_schedule',t.reward_schedule)))
 ON CONFLICT(task_id,user_id,period) DO UPDATE SET
 state='submitted',evidence=excluded.evidence,review_note='',reviewed_by=NULL,task_revision=excluded.task_revision,reward_snapshot=excluded.reward_snapshot,updated_at=now(),
 evidence_history=previous.evidence_history||jsonb_build_array(jsonb_build_object('state',previous.state,'evidence',previous.evidence,'review_note',previous.review_note,'reviewed_by',previous.reviewed_by,'task_revision',previous.task_revision,'reward_snapshot',previous.reward_snapshot,'updated_at',previous.updated_at))
 WHERE previous.state='rejected' RETURNING * INTO p;
 IF p.id IS NULL THEN SELECT * INTO p FROM private.task_participations_v1 WHERE task_id=t.id AND user_id=a AND period=period_key; END IF;
 RETURN jsonb_build_object('id',p.id,'state',p.state);
END $$;

CREATE FUNCTION public.owner_task_submissions_v1(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();r jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO r FROM (SELECT p.id,p.task_id,p.state,p.evidence,p.evidence_history,p.review_note,p.created_at,p.updated_at,t.title,u.public_id FROM private.task_participations_v1 p JOIN private.task_definitions_v1 t ON t.id=p.task_id JOIN public.profiles u ON u.id=p.user_id ORDER BY (p.state='submitted') DESC,p.created_at DESC LIMIT 50 OFFSET greatest(p_offset,0)) x;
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
DECLARE a uuid:=auth.uid();t private.task_definitions_v1;p private.task_participations_v1;g public.reward_grants;d jsonb;proof jsonb;period_key text;channel text;invitee uuid;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED'; END IF;
 SELECT * INTO t FROM private.task_definitions_v1 WHERE id=p_task FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'TASK_MISSING'; END IF;
 period_key:=private.task_period_v1(t.cadence);
 IF t.metric IN ('invite-verified','invite-mic-minutes') THEN
  invitee:=nullif(current_setting('funnyroom.task_invitee',true),'')::uuid;
  IF invitee IS NULL THEN RAISE EXCEPTION 'INVITEE_REQUIRED';END IF;
  period_key:='invite:'||invitee::text;
  PERFORM pg_advisory_xact_lock(hashtextextended('task-invite:'||a::text||invitee::text||t.metric,0));
 END IF;
 IF t.metric IN ('social-approved','social-quality','social-clicks') THEN
 channel:=current_setting('funnyroom.task_social_channel',true);
 IF coalesce(channel,'') NOT IN ('Facebook','X','TikTok','Instagram') THEN RAISE EXCEPTION 'SOCIAL_CHANNEL_REQUIRED';END IF;
 period_key:=period_key||':'||channel;
 PERFORM pg_advisory_xact_lock(hashtextextended('task-social:'||a::text,0));END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(a::text||t.id::text||period_key,0));
 SELECT * INTO p FROM private.task_participations_v1 WHERE task_id=t.id AND user_id=a AND period=period_key FOR UPDATE;
 IF p.state='claimed' THEN RETURN jsonb_build_object('id',p.id,'state','claimed','idempotent',true); END IF;
 PERFORM private.task_assert_access_v1(a,t);
 IF t.state<>'active' OR t.revision<>p_revision OR t.starts_at>now() OR t.ends_at<=now() OR t.reward_value<1 THEN RAISE EXCEPTION 'TASK_UNAVAILABLE_REFRESH'; END IF;
 IF p.id IS NOT NULL THEN
  t.reward_value:=(p.reward_snapshot->>'value')::bigint;t.reward_kind:=p.reward_snapshot->>'kind';t.reward_code:=coalesce(p.reward_snapshot->>'code','');t.reward_days:=nullif(p.reward_snapshot->>'days','')::integer;
 ELSE t.reward_value:=private.task_reward_amount_v1(t,a);END IF;
 IF t.verification='review' AND (p.id IS NULL OR p.state<>'approved') THEN RAISE EXCEPTION 'VERIFIED_APPROVAL_REQUIRED'; END IF;
 IF invitee IS NOT NULL THEN
  IF NOT private.task_invitee_qualified_v1(t,a,invitee) THEN RAISE EXCEPTION 'INVITEE_NOT_QUALIFIED';END IF;
 ELSIF t.verification='automatic' AND private.task_progress_v1(t,a)<t.target THEN RAISE EXCEPTION 'TASK_INCOMPLETE'; END IF;
 IF p.id IS NULL THEN
  INSERT INTO private.task_participations_v1(task_id,user_id,period,state,task_revision,reward_snapshot) VALUES(t.id,a,period_key,'approved',t.revision,jsonb_build_object('kind',t.reward_kind,'value',t.reward_value,'code',t.reward_code,'days',t.reward_days,'definition',jsonb_build_object('title',t.title,'description',t.description,'rules',t.rules,'metric',t.metric,'target',t.target,'cadence',t.cadence,'reward_schedule',t.reward_schedule))) RETURNING * INTO p;
 END IF;
 IF t.metric IN ('social-approved','social-quality','social-clicks') THEN
  proof:=private.task_validate_social_proof_v1(a,p.evidence);
  IF EXISTS(SELECT 1 FROM private.task_social_claims_v1 sc WHERE sc.user_id=a AND sc.channel=proof->>'channel' AND sc.week=private.task_period_v1('weekly')) THEN RAISE EXCEPTION 'CHANNEL_ALREADY_REWARDED_THIS_WEEK';END IF;
  IF EXISTS(SELECT 1 FROM private.task_social_claims_v1 sc WHERE sc.user_id=a AND sc.claim_day=(now() AT TIME ZONE 'Asia/Riyadh')::date) THEN RAISE EXCEPTION 'DAILY_SOCIAL_REWARD_LIMIT';END IF;
  INSERT INTO private.task_social_claims_v1 VALUES(a,proof->>'channel',private.task_period_v1('weekly'),(now() AT TIME ZONE 'Asia/Riyadh')::date,p.id);
 END IF;
 IF invitee IS NOT NULL THEN
  INSERT INTO private.task_invite_awards_v1(inviter_id,invitee_id,metric,participation_id) VALUES(a,invitee,t.metric,p.id);
 END IF;
 IF t.reward_kind='spin_token' THEN
  INSERT INTO private.task_spin_credits_v1(participation_id,user_id,quantity) VALUES(p.id,a,t.reward_value::integer);
 ELSIF t.reward_kind IN ('chat_card','red_card','yellow_card','football') THEN
  INSERT INTO private.task_collectibles_v1(user_id,code,quantity) VALUES(a,t.reward_kind,t.reward_value) ON CONFLICT(user_id,code) DO UPDATE SET quantity=private.task_collectibles_v1.quantity+excluded.quantity;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.collectible_claimed','task_submission',p.id::text,p.reward_snapshot);
 ELSIF t.reward_kind='points' THEN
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
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO r FROM (SELECT p.id,coalesce(p.reward_snapshot->'definition'->>'title',t.title) AS title,p.period,p.state,p.review_note,p.reward_snapshot,p.created_at,p.updated_at FROM private.task_participations_v1 p JOIN private.task_definitions_v1 t ON t.id=p.task_id WHERE p.user_id=a ORDER BY p.updated_at DESC,p.id LIMIT 50 OFFSET greatest(p_offset,0)) x;
 RETURN jsonb_build_object('actor_id',a,'rows',r);
END $$;
REVOKE ALL ON FUNCTION public.load_my_task_history_v1(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_my_task_history_v1(integer) TO authenticated;

CREATE FUNCTION public.load_my_task_inventory_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();r jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('code',code,'quantity',quantity) ORDER BY code),'[]') INTO r FROM private.task_collectibles_v1 WHERE user_id=a;
 RETURN jsonb_build_object('actor_id',a,'rows',r,'rules','Personal task collectibles; no cash value, transfers or withdrawal.');
END $$;
REVOKE ALL ON FUNCTION public.load_my_task_inventory_v1() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_my_task_inventory_v1() TO authenticated;

CREATE FUNCTION public.claim_task_social_reward_v1(p_task uuid,p_revision bigint,p_channel text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF p_channel IS NULL OR p_channel NOT IN ('Facebook','X','TikTok','Instagram') OR NOT EXISTS(SELECT 1 FROM private.task_definitions_v1 WHERE id=p_task AND metric IN ('social-approved','social-quality','social-clicks')) THEN RAISE EXCEPTION 'SOCIAL_TASK_AND_CHANNEL_REQUIRED';END IF;
 PERFORM set_config('funnyroom.task_social_channel',p_channel,true);
 result:=public.claim_task_reward_v1(p_task,p_revision);
 PERFORM set_config('funnyroom.task_social_channel','',true);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.claim_task_social_reward_v1(uuid,bigint,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_task_social_reward_v1(uuid,bigint,text) TO authenticated;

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

-- Existing service events only. No new heartbeats or changes to salary/session writers.
CREATE FUNCTION private.task_rtc_scoped_seconds_v1(u uuid,p_start timestamptz,p_end timestamptz,p_mic boolean,p_continuous boolean,p_room_scope text,p_access_gate boolean)
 RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH recent AS MATERIALIZED (
  SELECT e.event_id,e.session_id,e.room_id,e.occurred_at,e.event_type,e.can_publish
  FROM private.rtc_events e JOIN public.rooms r ON r.id=e.room_id AND (p_access_gate OR (NOT r.is_locked AND r.visibility='public')) AND (p_room_scope='any' OR p_room_scope='own' AND r.owner_id=u OR p_room_scope='other' AND r.owner_id<>u)
  WHERE e.user_id=u AND e.provider='agora' AND e.occurred_at>=p_start-interval '120 seconds' AND e.occurred_at<=least(now(),p_end+interval '120 seconds')
  ORDER BY e.occurred_at DESC,e.event_id DESC LIMIT 50000
 ), preceding AS (
  SELECT DISTINCT ON(e.session_id,e.room_id) e.event_id,e.session_id,e.room_id,e.occurred_at,e.event_type,e.can_publish
  FROM private.rtc_events e JOIN (SELECT DISTINCT session_id,room_id FROM recent) r ON r.session_id=e.session_id AND r.room_id=e.room_id
  WHERE e.user_id=u AND e.provider='agora' AND e.occurred_at<p_start
   AND e.event_type=ANY(CASE WHEN p_mic THEN ARRAY['publish_start','unmute','publish_stop','mute','leave','disconnected','reconnecting','error'] ELSE ARRAY['join_success','reconnected','leave','disconnected','reconnecting','error'] END)
  ORDER BY e.session_id,e.room_id,e.occurred_at DESC,e.event_id DESC
 ), previous_sample AS (
  SELECT DISTINCT ON(e.session_id,e.room_id) e.event_id,e.session_id,e.room_id,e.occurred_at,e.event_type,e.can_publish
  FROM private.rtc_events e JOIN (SELECT DISTINCT session_id,room_id FROM recent) r ON r.session_id=e.session_id AND r.room_id=e.room_id
  WHERE e.user_id=u AND e.provider='agora' AND e.occurred_at<p_start
  ORDER BY e.session_id,e.room_id,e.occurred_at DESC,e.event_id DESC
 ), events AS (SELECT * FROM recent UNION SELECT * FROM preceding UNION SELECT * FROM previous_sample), marked AS (
  SELECT *,CASE WHEN p_mic THEN CASE WHEN event_type IN ('publish_start','unmute') THEN can_publish WHEN event_type IN ('publish_stop','mute','leave','disconnected','reconnecting','error') THEN false END
   ELSE CASE WHEN event_type IN ('join_success','reconnected') THEN true WHEN event_type IN ('leave','disconnected','reconnecting','error') THEN false END END AS marker FROM events
 ), ambiguous AS (SELECT session_id,room_id FROM marked GROUP BY session_id,room_id,occurred_at HAVING count(DISTINCT marker)>1), grouped AS (
  SELECT *,sum(CASE WHEN marker IS NOT NULL THEN 1 ELSE 0 END) OVER(PARTITION BY session_id,room_id ORDER BY occurred_at,event_id) AS grp,
   lead(occurred_at) OVER(PARTITION BY session_id,room_id ORDER BY occurred_at,event_id) AS next_at FROM marked
 ), states AS (
  SELECT *,first_value(marker) OVER(PARTITION BY session_id,room_id,grp ORDER BY occurred_at,event_id) AS active FROM grouped
 ), pieces AS (
  SELECT room_id,tstzrange(greatest(occurred_at,p_start),least(next_at,p_end),'[)') AS span FROM states s
  WHERE active AND next_at>greatest(occurred_at,p_start) AND least(next_at,p_end)>greatest(occurred_at,p_start)
   AND next_at-occurred_at<=interval '120 seconds'
   AND NOT EXISTS(SELECT 1 FROM ambiguous a WHERE a.session_id=s.session_id AND a.room_id=s.room_id)
 ), merged AS (
  SELECT CASE WHEN p_continuous THEN room_id ELSE NULL::uuid END AS room_key,range_agg(span) AS spans
  FROM pieces GROUP BY CASE WHEN p_continuous THEN room_id ELSE NULL::uuid END
 ), durations AS (SELECT floor(extract(epoch FROM(upper(v)-lower(v))))::bigint AS seconds FROM merged CROSS JOIN LATERAL unnest(spans) v)
 SELECT coalesce(CASE WHEN p_continuous THEN max(seconds) ELSE sum(seconds) END,0)::bigint FROM durations
$$;
REVOKE ALL ON FUNCTION private.task_rtc_scoped_seconds_v1(uuid,timestamptz,timestamptz,boolean,boolean,text,boolean) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION private.task_rtc_seconds_v1(u uuid,p_start timestamptz,p_end timestamptz,p_mic boolean,p_continuous boolean DEFAULT false) RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT private.task_rtc_scoped_seconds_v1(u,p_start,p_end,p_mic,p_continuous,'any',false) $$;
REVOKE ALL ON FUNCTION private.task_rtc_seconds_v1(uuid,timestamptz,timestamptz,boolean,boolean) FROM PUBLIC,anon,authenticated;

-- User confirmed: every Riyadh day, one hour of server-observed presence in own room.
CREATE TABLE private.task_access_policy_v1 (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),enabled boolean NOT NULL DEFAULT true,
 required_seconds integer NOT NULL DEFAULT 3600 CHECK(required_seconds BETWEEN 60 AND 31536000 AND required_seconds%60=0),
 room_scope text NOT NULL DEFAULT 'own' CHECK(room_scope IN ('own','other','any')),
 period text NOT NULL DEFAULT 'daily' CHECK(period IN ('daily','once')),
 revision bigint NOT NULL DEFAULT 1,updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(period<>'daily' OR required_seconds<=86400)
);
INSERT INTO private.task_access_policy_v1(singleton) VALUES(true);
ALTER TABLE private.task_access_policy_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_access_policy_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_gate_status_v1(u uuid,enabled boolean,seconds integer,room_scope text,period text) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE start_at timestamptz;elapsed bigint:=0;
BEGIN
 IF enabled THEN
  SELECT greatest(created_at,CASE WHEN period='daily' THEN date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' ELSE created_at END) INTO start_at FROM public.profiles WHERE id=u;
  elapsed:=private.task_rtc_scoped_seconds_v1(u,start_at,now(),false,false,room_scope,true);
 END IF;
 RETURN jsonb_build_object('enabled',enabled,'unlocked',NOT enabled OR elapsed>=seconds,'elapsed_seconds',elapsed,'required_seconds',seconds,'room_scope',room_scope,'period',period,'timezone','Asia/Riyadh');
END $$;
CREATE FUNCTION private.task_global_access_v1(u uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT private.task_gate_status_v1(u,enabled,required_seconds,room_scope,period) FROM private.task_access_policy_v1
$$;
CREATE FUNCTION private.task_definition_access_v1(t private.task_definitions_v1,u uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT private.task_gate_status_v1(u,t.gate_enabled,t.gate_seconds,t.gate_room_scope,t.gate_period)
$$;
CREATE FUNCTION private.task_assert_access_v1(u uuid,t private.task_definitions_v1) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT coalesce((private.task_global_access_v1(u)->>'unlocked')::boolean,false) THEN RAISE EXCEPTION 'DAILY_ROOM_TIME_REQUIRED';END IF;
 IF NOT coalesce((private.task_definition_access_v1(t,u)->>'unlocked')::boolean,false) THEN RAISE EXCEPTION 'TASK_ROOM_TIME_REQUIRED';END IF;
END $$;
REVOKE ALL ON FUNCTION private.task_gate_status_v1(uuid,boolean,integer,text,text),private.task_global_access_v1(uuid),private.task_definition_access_v1(private.task_definitions_v1,uuid),private.task_assert_access_v1(uuid,private.task_definitions_v1) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.load_task_access_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 RETURN jsonb_build_object('actor_id',a,'access',private.task_global_access_v1(a));
END $$;
CREATE FUNCTION public.owner_task_access_policy_v1(p_revision bigint DEFAULT NULL,p_payload jsonb DEFAULT NULL,p_reason text DEFAULT NULL) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();p private.task_access_policy_v1;k text;previous jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED';END IF;
 SELECT * INTO p FROM private.task_access_policy_v1 FOR UPDATE;previous:=to_jsonb(p);
 IF p_payload IS NOT NULL THEN
  IF p.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING errcode='40001',message='ACCESS_POLICY_CHANGED_REFRESH';END IF;
  IF length(btrim(coalesce(p_reason,'')))<5 OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'REASON_AND_PAYLOAD_REQUIRED';END IF;
  FOR k IN SELECT jsonb_object_keys(p_payload) LOOP IF k NOT IN ('enabled','required_seconds','room_scope','period') THEN RAISE EXCEPTION 'UNKNOWN_ACCESS_FIELD';END IF;END LOOP;
  IF jsonb_typeof(p_payload->'enabled') IS DISTINCT FROM 'boolean' OR coalesce(p_payload->>'required_seconds','') !~ '^[0-9]+$' OR (p_payload->>'required_seconds')::bigint NOT BETWEEN 60 AND 31536000 OR (p_payload->>'required_seconds')::bigint%60<>0 OR coalesce(p_payload->>'room_scope','') NOT IN ('own','other','any') OR coalesce(p_payload->>'period','') NOT IN ('daily','once') OR p_payload->>'period'='daily' AND (p_payload->>'required_seconds')::bigint>86400 THEN RAISE EXCEPTION 'ACCESS_POLICY_INVALID';END IF;
  UPDATE private.task_access_policy_v1 SET enabled=(p_payload->>'enabled')::boolean,required_seconds=(p_payload->>'required_seconds')::integer,room_scope=p_payload->>'room_scope',period=p_payload->>'period',revision=revision+1,updated_at=now() RETURNING * INTO p;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.access_policy_changed','task_access','global',jsonb_build_object('reason',p_reason,'before',previous,'after',to_jsonb(p)));
 END IF;
 RETURN jsonb_build_object('actor_id',a,'policy',to_jsonb(p));
END $$;
REVOKE ALL ON FUNCTION public.load_task_access_v1(),public.owner_task_access_policy_v1(bigint,jsonb,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_task_access_v1(),public.owner_task_access_policy_v1(bigint,jsonb,text) TO authenticated;

-- Private proof storage. Users may insert/read only their own prefix; Founder may review.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 VALUES('task-evidence','task-evidence',false,5242880,ARRAY['image/jpeg','image/png','image/webp','image/gif'])
 ON CONFLICT(id) DO NOTHING;
CREATE POLICY task_evidence_insert_v1 ON storage.objects FOR INSERT TO authenticated
 WITH CHECK(bucket_id='task-evidence' AND (storage.foldername(name))[1]=(select auth.uid())::text);
CREATE POLICY task_evidence_read_v1 ON storage.objects FOR SELECT TO authenticated
 USING(bucket_id='task-evidence' AND ((storage.foldername(name))[1]=(select auth.uid())::text OR private.is_founder((select auth.uid()))));
CREATE TABLE private.task_social_claims_v1 (
 user_id uuid NOT NULL REFERENCES public.profiles,channel text NOT NULL CHECK(channel IN ('Facebook','X','TikTok','Instagram')),
 week text NOT NULL,claim_day date NOT NULL,participation_id uuid NOT NULL UNIQUE REFERENCES private.task_participations_v1,
 PRIMARY KEY(user_id,channel,week),UNIQUE(user_id,claim_day)
);
ALTER TABLE private.task_social_claims_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_social_claims_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_validate_social_proof_v1(u uuid,e text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE j jsonb;
BEGIN
 BEGIN j:=e::jsonb;EXCEPTION WHEN invalid_text_representation THEN RAISE EXCEPTION 'SOCIAL_CHANNEL_LINK_AND_SCREENSHOT_REQUIRED';END;
 IF jsonb_typeof(j) IS DISTINCT FROM 'object' OR coalesce(j->>'channel','') NOT IN ('Facebook','X','TikTok','Instagram') OR coalesce(j->>'post_url','') !~ '^https://[^/@[:space:]]+([/:?#][^[:space:]]*)?$' OR length(coalesce(j->>'post_url',''))>2000 THEN RAISE EXCEPTION 'SOCIAL_CHANNEL_LINK_AND_SCREENSHOT_REQUIRED';END IF;
 IF left(coalesce(j->>'proof_path',''),length(u::text)+1)<>u::text||'/' OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='task-evidence' AND name=j->>'proof_path') THEN RAISE EXCEPTION 'PRIVATE_SCREENSHOT_REQUIRED';END IF;
 RETURN j;
END $$;
REVOKE ALL ON FUNCTION private.task_validate_social_proof_v1(uuid,text) FROM PUBLIC,anon,authenticated;


-- Read existing authoritative records; never interpret money micros as coin counts.
CREATE OR REPLACE FUNCTION private.task_progress_v1(t private.task_definitions_v1,u uuid) RETURNS bigint
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE p public.profiles;n bigint:=0;start_at timestamptz;stop_at timestamptz:=least(now(),coalesce(t.ends_at,now()));
BEGIN
 SELECT * INTO p FROM public.profiles WHERE id=u AND status='active';IF NOT FOUND OR t.verification<>'automatic' THEN RETURN 0;END IF;
 start_at:=greatest(t.starts_at,CASE t.cadence WHEN 'daily' THEN date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' WHEN 'weekly' THEN date_trunc('week',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' WHEN 'monthly' THEN date_trunc('month',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' ELSE p.created_at END);
 CASE t.metric
 WHEN 'checkin' THEN n:=1;
 WHEN 'bio' THEN n:=CASE WHEN length(btrim(coalesce(p.bio,'')))>=3 THEN 1 ELSE 0 END;
 WHEN 'profile' THEN n:=CASE WHEN length(btrim(coalesce(p.display_name,'')))>=2 AND length(btrim(coalesce(p.bio,'')))>=3 AND coalesce(p.avatar_url,'')<>'' AND p.country_code IS NOT NULL THEN 1 ELSE 0 END;
 WHEN 'email' THEN SELECT count(*) INTO n FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL;
 WHEN 'photos' THEN SELECT count(DISTINCT x) INTO n FROM unnest(p.cover_gallery) x WHERE x~'^https://';
 WHEN 'followers' THEN SELECT count(DISTINCT f.follower_id) INTO n FROM public.follows f JOIN public.profiles q ON q.id=f.follower_id AND q.status='active' WHERE f.followed_id=u AND f.follower_id<>u AND f.created_at BETWEEN start_at AND stop_at;
 WHEN 'moment' THEN SELECT count(*) INTO n FROM public.moments m WHERE m.author_id=u AND m.status='active' AND m.created_at BETWEEN start_at AND stop_at AND (length(btrim(coalesce(m.body,'')))>0 OR m.media_url IS NOT NULL);
 WHEN 'moment-likes' THEN SELECT count(DISTINCT m.author_id) INTO n FROM public.moment_likes l JOIN public.moments m ON m.id=l.moment_id AND m.status='active' WHERE l.user_id=u AND m.author_id<>u AND l.created_at BETWEEN start_at AND stop_at;
 WHEN 'rooms-messaged' THEN SELECT count(DISTINCT room_id) INTO n FROM public.room_messages WHERE sender_id=u AND message_type='text' AND deleted_at IS NULL AND length(btrim(coalesce(body,'')))>0 AND created_at BETWEEN start_at AND stop_at;
 WHEN 'gift-count','gift-recipients','gift-coins-sent','gift-coins-received','gift-diamonds-received' THEN
  IF t.metric='gift-diamonds-received' THEN
   SELECT coalesce(sum(w.earned_delta),0) INTO n FROM public.gift_transactions g JOIN public.wallet_entries w ON w.user_id=u AND w.reference_type='gift' AND w.reference_id=g.id::text AND w.kind='gift_received' AND w.earned_delta>0
   WHERE g.receiver_id=u AND g.sender_id<>g.receiver_id AND NOT g.is_self_gift AND g.created_at BETWEEN start_at AND stop_at AND NOT EXISTS(SELECT 1 FROM private.gift_transaction_reversal_markers_v1 r WHERE r.gift_transaction_id=g.id);
  ELSE
   SELECT CASE t.metric WHEN 'gift-count' THEN count(*) WHEN 'gift-recipients' THEN count(DISTINCT g.receiver_id) ELSE coalesce(sum(g.total_coins),0) END INTO n FROM public.gift_transactions g
   WHERE (CASE WHEN t.metric='gift-coins-received' THEN g.receiver_id=u ELSE g.sender_id=u END) AND g.sender_id<>g.receiver_id AND NOT g.is_self_gift AND g.total_coins>0 AND g.created_at BETWEEN start_at AND stop_at AND NOT EXISTS(SELECT 1 FROM private.gift_transaction_reversal_markers_v1 r WHERE r.gift_transaction_id=g.id);
  END IF;
 WHEN 'recharge-count','recharge-coins','single-recharge-coins' THEN
  SELECT CASE t.metric WHEN 'recharge-count' THEN count(*) WHEN 'single-recharge-coins' THEN coalesce(max(o.coin_amount),0) ELSE coalesce(sum(o.coin_amount),0) END INTO n FROM private.payment_orders o
  WHERE o.user_id=u AND o.status IN ('paid','settled') AND o.credited_at IS NOT NULL AND o.verified_at IS NOT NULL AND o.coin_amount>0 AND coalesce(o.purchased_at,o.credited_at) BETWEEN start_at AND stop_at;
 WHEN 'room-minutes','mic-minutes' THEN n:=private.task_rtc_seconds_v1(u,start_at,stop_at,t.metric='mic-minutes',false)/60;
 WHEN 'invite-mic-minutes' THEN
  SELECT count(*) INTO n FROM public.referrals r JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active' WHERE r.inviter_id=u AND r.invitee_id<>u AND r.created_at BETWEEN start_at AND stop_at AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours' AND private.task_rtc_seconds_v1(q.id,greatest(q.created_at,t.starts_at),least(stop_at,q.created_at+interval '3 days'),true,true)>=900;
 WHEN 'invite-verified' THEN
  SELECT count(*) INTO n FROM public.referrals r JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active' JOIN auth.users au ON au.id=q.id
  WHERE r.inviter_id=u AND r.invitee_id<>u AND r.created_at BETWEEN start_at AND stop_at AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours' AND au.email_confirmed_at BETWEEN q.created_at AND q.created_at+interval '3 days';
 ELSE n:=0;
 END CASE;
 RETURN least(t.target,greatest(0,coalesce(n,0)));
END $$;
REVOKE ALL ON FUNCTION private.task_progress_v1(private.task_definitions_v1,uuid) FROM PUBLIC,anon,authenticated;


-- Each direct invitee can qualify once per earned-spin rule, across all task revisions.
CREATE TABLE private.task_invite_awards_v1 (
 inviter_id uuid NOT NULL REFERENCES public.profiles,invitee_id uuid NOT NULL REFERENCES public.profiles,
 metric text NOT NULL CHECK(metric IN ('invite-verified','invite-mic-minutes')),
 participation_id uuid NOT NULL UNIQUE REFERENCES private.task_participations_v1,
 PRIMARY KEY(inviter_id,invitee_id,metric),CHECK(inviter_id<>invitee_id)
);
ALTER TABLE private.task_invite_awards_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_invite_awards_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_invitee_qualified_v1(t private.task_definitions_v1,a uuid,b uuid) RETURNS boolean
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE joined timestamptz;confirmed timestamptz;stop_at timestamptz;
BEGIN
 IF t.metric NOT IN ('invite-verified','invite-mic-minutes') OR t.verification<>'automatic' OR t.target<>1 OR t.reward_kind<>'spin_token' THEN RETURN false;END IF;
 SELECT q.created_at,u.email_confirmed_at INTO joined,confirmed FROM public.referrals r JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active' JOIN auth.users u ON u.id=q.id
 WHERE r.inviter_id=a AND r.invitee_id=b AND a<>b AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours' AND r.created_at>=t.starts_at;
 IF NOT FOUND THEN RETURN false;END IF;
 stop_at:=least(now(),joined+interval '3 days',coalesce(t.ends_at,now()));
 IF t.metric='invite-verified' THEN RETURN confirmed BETWEEN joined AND stop_at;END IF;
 RETURN private.task_rtc_seconds_v1(b,greatest(joined,t.starts_at),stop_at,true,true)>=900;
END $$;
REVOKE ALL ON FUNCTION private.task_invitee_qualified_v1(private.task_definitions_v1,uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.load_my_invite_tasks_v1(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();rows jsonb;access jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 access:=private.task_global_access_v1(a);IF NOT (access->>'unlocked')::boolean THEN RETURN jsonb_build_object('actor_id',a,'access',access,'rows','[]'::jsonb);END IF;
 WITH task_gates AS MATERIALIZED (SELECT d.id,CASE WHEN d.gate_enabled THEN private.task_definition_access_v1(d,a) ELSE NULL END AS status FROM private.task_definitions_v1 d WHERE d.state='active' AND d.metric IN ('invite-verified','invite-mic-minutes'))
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (
 SELECT t.id::text||':'||q.id::text AS id,t.id AS task_id,q.id AS invitee_id,t.title||' · ID '||q.public_id::text AS title,t.description,t.category,1 AS target,t.cadence,t.verification,t.rules,t.ends_at,t.revision,
 coalesce(p.reward_snapshot->>'kind',t.reward_kind) AS reward_kind,coalesce((p.reward_snapshot->>'value')::bigint,t.reward_value) AS reward_value,t.reward_code,t.reward_days,tg.status AS task_access,
 CASE WHEN w.participation_id IS NOT NULL OR private.task_invitee_qualified_v1(t,a,q.id) THEN 1 ELSE 0 END AS progress,
 CASE WHEN w.participation_id IS NOT NULL THEN 'claimed' ELSE 'available' END AS state,
 CASE WHEN t.gate_enabled AND NOT (tg.status->>'unlocked')::boolean THEN 'Task room-time requirement incomplete' WHEN w.participation_id IS NULL AND now()>q.created_at+interval '3 days' AND NOT private.task_invitee_qualified_v1(t,a,q.id) THEN 'Qualification window ended' ELSE '' END AS blocking_reason
 FROM private.task_definitions_v1 t JOIN task_gates tg ON tg.id=t.id JOIN public.referrals r ON r.inviter_id=a JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active'
 LEFT JOIN private.task_invite_awards_v1 w ON w.inviter_id=a AND w.invitee_id=q.id AND w.metric=t.metric
 LEFT JOIN private.task_participations_v1 p ON p.id=w.participation_id
 WHERE t.metric IN ('invite-verified','invite-mic-minutes') AND t.state='active' AND t.starts_at<=now() AND (t.ends_at IS NULL OR t.ends_at>now())
 AND r.created_at>=t.starts_at AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours'
 ORDER BY r.created_at DESC,t.sort_order,t.id LIMIT 50 OFFSET greatest(0,p_offset)
 ) x;
 RETURN jsonb_build_object('actor_id',a,'rows',rows);
END $$;
CREATE FUNCTION public.claim_task_invite_reward_v1(p_task uuid,p_revision bigint,p_invitee uuid) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF p_invitee IS NULL THEN RAISE EXCEPTION 'INVITEE_REQUIRED';END IF;
 PERFORM set_config('funnyroom.task_invitee',p_invitee::text,true);
 result:=public.claim_task_reward_v1(p_task,p_revision);
 PERFORM set_config('funnyroom.task_invitee','',true);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.load_my_invite_tasks_v1(integer),public.claim_task_invite_reward_v1(uuid,bigint,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_my_invite_tasks_v1(integer),public.claim_task_invite_reward_v1(uuid,bigint,uuid) TO authenticated;
