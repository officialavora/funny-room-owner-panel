begin;
do $guard$ begin if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp'))) or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179' or exists(select 1 from private.ranking_event_reward_catalog_v1 where category in ('bd','pk') and published) or exists(select 1 from public.ranking_reward_programs where program in ('bd_weekly','pk_weekly') and active) then raise exception 'BD_PK_HELD_PREIMAGE_CHANGED';end if;end $guard$;

CREATE TABLE private.bd_pk_held_reward_plan_revisions_v1 (
 category text NOT NULL CHECK(category in ('bd','pk')),
 revision bigint NOT NULL CHECK(revision>0),
 threshold_revision bigint CHECK(threshold_revision>0),
 metric text NOT NULL CHECK(metric IN ('eligible_team_gift_coins','verified_global_random_wins')),
 bands jsonb NOT NULL,
 request_id uuid UNIQUE,
 actor_id uuid,
 reason text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(category,revision),
 CHECK((category='bd' AND metric='eligible_team_gift_coins' AND threshold_revision IS NOT NULL) OR
       (category='pk' AND metric='verified_global_random_wins' AND threshold_revision IS NULL))
);
ALTER TABLE private.bd_pk_held_reward_plan_revisions_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.bd_pk_held_reward_plan_revisions_v1 FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE private.bd_pk_held_reward_plan_edits_v1(
 request_id uuid PRIMARY KEY,actor_id uuid NOT NULL,payload jsonb NOT NULL,result jsonb NOT NULL
);
ALTER TABLE private.bd_pk_held_reward_plan_edits_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.bd_pk_held_reward_plan_edits_v1 FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.bd_pk_held_plan_validate_v1(p_category text,p_threshold_revision bigint,p_bands jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE d private.rank_reward_threshold_draft_revisions_v1; b jsonb; idx int; target numeric; prize numeric; prev numeric:=0; previous_prize numeric:=0;
BEGIN
 IF p_category IS NULL OR p_category NOT IN('bd','pk') OR jsonb_typeof(p_bands) IS DISTINCT FROM 'array' OR jsonb_array_length(p_bands)<>10 THEN RAISE EXCEPTION 'BD_PK_HELD_PLAN_INVALID'; END IF;
 IF p_category='bd' THEN
  SELECT * INTO d FROM private.rank_reward_threshold_draft_revisions_v1 WHERE program='bd_weekly' ORDER BY revision DESC LIMIT 1;
  IF NOT FOUND OR p_threshold_revision IS DISTINCT FROM d.revision OR d.proposed_winner_limit<>10 OR d.proposed_period_kind<>'weekly' OR jsonb_array_length(d.thresholds)<>10 THEN RAISE EXCEPTION 'BD_THRESHOLD_DRAFT_CHANGED';END IF;
 ELSIF p_threshold_revision IS NOT NULL THEN RAISE EXCEPTION 'PK_WIN_METRIC_REJECTS_SCORE_DRAFT';END IF;
 FOR idx IN 1..10 LOOP
  b:=p_bands->(idx-1);
  IF jsonb_typeof(b) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(b))<>3 OR NOT (b?&ARRAY['tier','target','reward_coins'])
     OR jsonb_typeof(b->'tier') IS DISTINCT FROM 'number' OR b->>'tier' IS DISTINCT FROM idx::text
     OR jsonb_typeof(b->'target') IS DISTINCT FROM 'string' OR coalesce(b->>'target','') !~ '^[1-9][0-9]{0,15}$'
     OR jsonb_typeof(b->'reward_coins') IS DISTINCT FROM 'string' OR coalesce(b->>'reward_coins','') !~ '^[1-9][0-9]{0,9}$'
     THEN RAISE EXCEPTION 'BD_PK_HELD_BAND_INVALID';END IF;
  target:=(b->>'target')::numeric;prize:=(b->>'reward_coins')::numeric;
  IF prize>1000000000 OR target>9007199254740991 THEN RAISE EXCEPTION 'BD_PK_HELD_BAND_BOUNDS';END IF;
  IF p_category='bd' THEN
    IF b->>'target' IS DISTINCT FROM d.thresholds->>(10-idx) OR (idx>1 AND (target>=prev OR prize>previous_prize)) THEN RAISE EXCEPTION 'BD_TARGET_MUST_USE_THRESHOLD_REVISION';END IF;
  ELSE
    IF target>1000000 OR (idx>1 AND (target<=prev OR prize<previous_prize)) THEN RAISE EXCEPTION 'PK_WINS_MUST_INCREASE';END IF;
  END IF;
  prev:=target;previous_prize:=prize;
 END LOOP;
 RETURN p_bands;
END $$;
REVOKE ALL ON FUNCTION private.bd_pk_held_plan_validate_v1(text,bigint,jsonb) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.bd_pk_held_plan_project_v1(p_category text) RETURNS jsonb
LANGUAGE plpgsql STABLE SET search_path='' AS $$
DECLARE d private.bd_pk_held_reward_plan_revisions_v1; rows jsonb;
BEGIN
 SELECT * INTO d FROM private.bd_pk_held_reward_plan_revisions_v1 WHERE category=p_category ORDER BY revision DESC LIMIT 1;
 IF NOT FOUND THEN RETURN NULL;END IF;
 BEGIN rows:=private.bd_pk_held_plan_validate_v1(d.category,d.threshold_revision,d.bands);EXCEPTION WHEN OTHERS THEN RETURN NULL;END;
 IF EXISTS(SELECT 1 FROM private.ranking_event_reward_catalog_v1 c WHERE c.category=d.category AND c.published) OR EXISTS(SELECT 1 FROM public.ranking_reward_programs r WHERE r.program=d.category||'_weekly' AND r.active) THEN RETURN NULL;END IF;
 RETURN jsonb_build_object('category',d.category,'revision',d.revision::text,'threshold_revision',d.threshold_revision::text,'period','weekly','winner_limit',10,'metric',d.metric,'selection',case when d.category='bd' then 'rank_threshold' else 'highest_completed_only' end,'eligibility',case when d.category='pk' then jsonb_build_object('only_server_verified_global_random',true,'exclude_self_room',true,'exclude_friend_room',true,'exclude_couple_room',true,'exclude_manual',true,'exclude_ties',true) else jsonb_build_object('verified_event_time_team_assignment',true,'exclude_refunds_reversals',true,'separate_from_commission',true) end,'source','new_conservative_proposal','status','proposed_not_active','activation_available',false,'payable',false,'bands',rows);
END $$;
REVOKE ALL ON FUNCTION private.bd_pk_held_plan_project_v1(text) FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.bd_pk_held_reward_plan_revisions_v1(category,revision,threshold_revision,metric,bands,reason)
SELECT 'bd',1,1,'eligible_team_gift_coins',private.bd_pk_held_plan_validate_v1('bd',1,
 (SELECT jsonb_agg(jsonb_build_object('tier',i,'target',((11-i)*100000000::bigint)::text,'reward_coins',((11-i)*100000::bigint)::text) ORDER BY i) FROM generate_series(1,10)i)),
 'New review-only proposal: 0.1% of configured rank threshold, not an old approved payout.'
UNION ALL
SELECT 'pk',1,NULL,'verified_global_random_wins',private.bd_pk_held_plan_validate_v1('pk',NULL,
 (SELECT jsonb_agg(jsonb_build_object('tier',i,'target',(i*10)::text,'reward_coins',(i*100000::bigint)::text) ORDER BY i) FROM generate_series(1,10)i)),
 'New review-only proposal: weekly Top10 verified global-random wins, highest attained tier only; not an old approved payout.';
CREATE OR REPLACE FUNCTION public.owner_load_bd_pk_held_reward_plan_v1(p_category text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=private.assert_web_runtime_founder_v1(); sid text:=auth.jwt()->>'session_id'; e text; p text;
BEGIN
 SELECT environment,project_ref INTO STRICT e,p FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF e IS NULL OR p IS NULL OR (e,p) NOT IN(('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) THEN RAISE EXCEPTION 'ENVIRONMENT_MISMATCH';END IF;
 IF a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM 'https://'||p||'.supabase.co/auth/v1' OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'FOUNDER_SESSION_CONTEXT_INVALID' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'FOUNDER_ACTIVE_SESSION_REQUIRED' USING ERRCODE='42501';END IF;
 IF p_category IS NULL OR p_category NOT IN('bd','pk') THEN RAISE EXCEPTION 'INVALID_CATEGORY';END IF;
 RETURN jsonb_build_object('actor_id',a,'environment',e,'plan',private.bd_pk_held_plan_project_v1(p_category));
END $$;
REVOKE ALL ON FUNCTION public.owner_load_bd_pk_held_reward_plan_v1(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_bd_pk_held_reward_plan_v1(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.owner_save_bd_pk_held_reward_plan_v1(p_category text,p_expected_revision bigint,p_threshold_revision bigint,p_bands jsonb,p_reason text,p_request_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=private.assert_web_runtime_founder_v1(); sid text:=auth.jwt()->>'session_id'; e text;p text;d private.bd_pk_held_reward_plan_revisions_v1;prior private.bd_pk_held_reward_plan_edits_v1; payload jsonb;result jsonb; bands jsonb;
BEGIN
 SELECT environment,project_ref INTO STRICT e,p FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF e IS NULL OR p IS NULL OR (e,p) NOT IN(('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) THEN RAISE EXCEPTION 'ENVIRONMENT_MISMATCH';END IF;
 IF a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM 'https://'||p||'.supabase.co/auth/v1' OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'FOUNDER_SESSION_CONTEXT_INVALID' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'FOUNDER_ACTIVE_SESSION_REQUIRED' USING ERRCODE='42501';END IF;
 IF p_category IS NULL OR p_category NOT IN('bd','pk') OR p_expected_revision IS NULL OR p_expected_revision<1 OR p_expected_revision>=9223372036854775807 OR p_request_id IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 5 AND 250 THEN RAISE EXCEPTION 'BD_PK_HELD_EDIT_INVALID';END IF;
 payload:=jsonb_build_object('category',p_category,'expected_revision',p_expected_revision,'threshold_revision',p_threshold_revision,'bands',p_bands,'reason',btrim(p_reason));
 PERFORM pg_advisory_xact_lock(hashtextextended('bd-pk-held-request:'||p_request_id::text,0));
 SELECT * INTO prior FROM private.bd_pk_held_reward_plan_edits_v1 WHERE request_id=p_request_id;
 IF FOUND THEN IF prior.actor_id IS DISTINCT FROM a OR prior.payload IS DISTINCT FROM payload THEN RAISE EXCEPTION 'BD_PK_HELD_REQUEST_CONFLICT';END IF;RETURN prior.result;END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('bd-pk-held-category:'||p_category,0));
 SELECT * INTO STRICT d FROM private.bd_pk_held_reward_plan_revisions_v1 WHERE category=p_category ORDER BY revision DESC LIMIT 1;
 IF d.revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='BD_PK_HELD_REVISION_CHANGED';END IF;
 IF EXISTS(SELECT 1 FROM private.ranking_event_reward_catalog_v1 c WHERE c.category=p_category AND c.published) OR EXISTS(SELECT 1 FROM public.ranking_reward_programs r WHERE r.program=p_category||'_weekly' AND r.active) THEN RAISE EXCEPTION 'BD_PK_ACTIVE_POLICY_CONFLICT';END IF;
 bands:=private.bd_pk_held_plan_validate_v1(p_category,p_threshold_revision,p_bands);
 INSERT INTO private.bd_pk_held_reward_plan_revisions_v1(category,revision,threshold_revision,metric,bands,request_id,actor_id,reason)
 VALUES(p_category,d.revision+1,p_threshold_revision,d.metric,bands,p_request_id,a,btrim(p_reason));
 result:=jsonb_build_object('actor_id',a,'environment',e,'request_id',p_request_id,'plan',private.bd_pk_held_plan_project_v1(p_category));
 INSERT INTO private.bd_pk_held_reward_plan_edits_v1 VALUES(p_request_id,a,payload,result);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.owner_save_bd_pk_held_reward_plan_v1(text,bigint,bigint,jsonb,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_save_bd_pk_held_reward_plan_v1(text,bigint,bigint,jsonb,text,uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.read_public_bd_pk_held_reward_plan_v1() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE e text;p text;m jsonb;s jsonb;on_site boolean;
BEGIN
 SELECT environment,project_ref INTO STRICT e,p FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (e,p) IS DISTINCT FROM ('production'::text,'zspcgyhchaqpiyujyxqp'::text) THEN RETURN NULL;END IF;
 m:=private.public_site_manifest_v1();
 IF m IS NULL OR m->>'schema' IS DISTINCT FROM 'funnyroom.public-site.visibility.v1' OR m->>'environment' IS DISTINCT FROM e
    OR jsonb_typeof(m->'site_enabled') IS DISTINCT FROM 'boolean' OR jsonb_typeof(m->'sections') IS DISTINCT FROM 'object'
    OR coalesce(m->>'revision','') !~ '^[1-9][0-9]{0,18}$' THEN RETURN NULL;END IF;
 s:=m->'sections';
 IF EXISTS(SELECT 1 FROM unnest(ARRAY['policy-rewards','policy-reward-bd','policy-reward-pk']) k WHERE jsonb_typeof(s->k) IS DISTINCT FROM 'boolean') THEN RETURN NULL;END IF;
 on_site:=(m->>'site_enabled')::boolean AND (s->>'policy-rewards')::boolean;
 RETURN jsonb_build_object('schema','funnyroom.bd-pk-held-plan.public.v1','environment',e,'visibility_revision',m->>'revision','checked_at',statement_timestamp(),
 'bd',CASE WHEN on_site AND (s->>'policy-reward-bd')::boolean THEN private.bd_pk_held_plan_project_v1('bd') ELSE NULL END,
 'pk',CASE WHEN on_site AND (s->>'policy-reward-pk')::boolean THEN private.bd_pk_held_plan_project_v1('pk') ELSE NULL END);
END $$;
REVOKE ALL ON FUNCTION public.read_public_bd_pk_held_reward_plan_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.read_public_bd_pk_held_reward_plan_v1() TO anon,authenticated;

commit;