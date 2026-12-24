-- REVIEW ONLY. New held Weekly Star prize proposal backed by existing designated-gift threshold template.
-- No selection, event, catalogue, period, admission, wallet, or payout mutation.
BEGIN;
DO $g$ DECLARE e text;r text;v private.weekly_star_rank_threshold_draft_v2%rowtype;BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (e,r) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp'))
 OR md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure))<>'39c254d1b39513ee250dd3d2e1e0e179'
 OR md5(pg_get_functiondef('private.valid_weekly_star_threshold_ladder_v2(integer,jsonb)'::regprocedure))<>'7f6071e59e7c71fbd5348360ab056a74'
 OR md5(pg_get_functiondef('public.owner_save_weekly_star_rank_threshold_draft_v2(bigint,smallint,jsonb,jsonb,jsonb,date,text,uuid)'::regprocedure))<>'232c873d4edabbcfdcb26a6ee7862412' THEN RAISE EXCEPTION 'Weekly Star threshold authority changed';END IF;
 SELECT * INTO STRICT v FROM private.weekly_star_rank_threshold_draft_v2 WHERE singleton FOR SHARE;
 IF v.revision IS DISTINCT FROM (CASE WHEN e='staging' THEN 2 ELSE 1 END) OR v.template_rank_limit<>10 OR v.template_thresholds IS DISTINCT FROM '["100000000","200000000","300000000","400000000","500000000","600000000","700000000","800000000","900000000","1000000000"]'::jsonb
 OR jsonb_array_length(v.current_gifts) IS DISTINCT FROM (CASE WHEN e='staging' THEN 4 ELSE 0 END) OR jsonb_array_length(v.next_gifts)<>0 THEN RAISE EXCEPTION 'Weekly Star held threshold template changed';END IF;
 IF e='staging' THEN
  IF EXISTS(SELECT 1 FROM private.weekly_star_settlement_admission_v3 WHERE live_post_allowed) OR EXISTS(SELECT 1 FROM private.weekly_star_periods_v3) OR EXISTS(SELECT 1 FROM private.weekly_star_period_awards_v3) THEN RAISE EXCEPTION 'Weekly Star settlement already in progress';END IF;
 END IF;
END; $g$;
CREATE TABLE private.weekly_star_prize_proposal_revisions_v1(
 revision bigint PRIMARY KEY CHECK(revision>0),threshold_revision bigint NOT NULL CHECK(threshold_revision>0),template_thresholds jsonb NOT NULL,rank_limit integer NOT NULL CHECK(rank_limit BETWEEN 1 AND 20),basis_points integer NOT NULL CHECK(basis_points BETWEEN 1 AND 10000),
 reason text NOT NULL,request_id uuid UNIQUE,recorded_by uuid,recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 CHECK(private.valid_weekly_star_threshold_ladder_v2(rank_limit,template_thresholds)));
REVOKE ALL ON private.weekly_star_prize_proposal_revisions_v1 FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.weekly_star_prize_proposal_revisions_v1(revision,threshold_revision,template_thresholds,rank_limit,basis_points,reason)
SELECT 1,revision,template_thresholds,template_rank_limit,100,'New owner-delegated held 1% rank-target prize proposal, no payout' FROM private.weekly_star_rank_threshold_draft_v2 WHERE singleton;
CREATE FUNCTION private.assert_weekly_star_prize_founder_v1() RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();sid text:=auth.jwt()->>'session_id';e text;r text;
BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (e,r) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) OR a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM ('https://'||r||'.supabase.co/auth/v1') OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'Exact Founder required' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'Active Founder session required' USING ERRCODE='42501';END IF;
 RETURN a;
END $f$;
REVOKE ALL ON FUNCTION private.assert_weekly_star_prize_founder_v1() FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.owner_load_weekly_star_prize_proposal_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_weekly_star_prize_founder_v1();e text;p private.weekly_star_prize_proposal_revisions_v1%rowtype;v private.weekly_star_rank_threshold_draft_v2%rowtype;matches boolean;rows jsonb;pool bigint;
BEGIN
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 SELECT * INTO STRICT p FROM private.weekly_star_prize_proposal_revisions_v1 ORDER BY revision DESC LIMIT 1;
 SELECT * INTO STRICT v FROM private.weekly_star_rank_threshold_draft_v2 WHERE singleton;
 matches:=p.threshold_revision=v.revision AND p.template_thresholds=v.template_thresholds AND p.rank_limit=v.template_rank_limit;
 IF matches THEN
  SELECT jsonb_agg(jsonb_build_object('rank',p.rank_limit-ord+1,'target_coins',value,'proposed_coins',floor(value::numeric*p.basis_points/10000)::bigint::text) ORDER BY ord DESC),sum(floor(value::numeric*p.basis_points/10000))::bigint INTO rows,pool FROM jsonb_array_elements_text(p.template_thresholds) WITH ORDINALITY t(value,ord);
 ELSE rows:='[]';pool:=0;END IF;
 RETURN jsonb_build_object('schema',1,'environment',e,'state',CASE WHEN matches THEN 'held_prize_proposal' ELSE 'threshold_changed_rebind_required' END,'proposal_revision',p.revision::text,'threshold_revision',v.revision::text,'bound_threshold_revision',p.threshold_revision::text,'reward_basis_points',p.basis_points,'score_unit','original_eligible_received_gift_coins','scope','independent_per_designated_gift','rank_count',v.template_rank_limit,'prizes',rows,'maximum_proposed_per_gift_coins',pool::text,'award_rule','at_most_one_rank_target_reward_per_gift','lower_target_fallback_decided',false,'current_draft_gift_count',jsonb_array_length(v.current_gifts),'next_draft_gift_count',jsonb_array_length(v.next_gifts),'selected_gifts_verified',false,'activation_available',false,'published',false,'payable',false,'posted',false);
END $f$;
CREATE FUNCTION public.owner_save_weekly_star_prize_proposal_v1(p_expected_revision bigint,p_expected_threshold_revision bigint,p_basis_points integer,p_reason text,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_weekly_star_prize_founder_v1();v private.weekly_star_rank_threshold_draft_v2%rowtype;p private.weekly_star_prize_proposal_revisions_v1%rowtype;old private.weekly_star_prize_proposal_revisions_v1%rowtype;
BEGIN
 IF p_expected_revision IS NULL OR p_expected_revision<1 OR p_expected_revision>=9223372036854775807 OR p_expected_threshold_revision IS NULL OR p_basis_points IS NULL OR p_basis_points NOT BETWEEN 1 AND 10000 OR p_request_id IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 5 AND 250 THEN RAISE EXCEPTION 'Invalid held proposal';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('weekly-star-prize-proposal-v1',0));
 SELECT * INTO old FROM private.weekly_star_prize_proposal_revisions_v1 WHERE request_id=p_request_id;
 IF FOUND THEN
  IF old.recorded_by IS DISTINCT FROM a OR old.revision<>p_expected_revision+1 OR old.threshold_revision<>p_expected_threshold_revision OR old.basis_points<>p_basis_points OR old.reason<>btrim(p_reason) THEN RAISE EXCEPTION 'Request conflict';END IF;
  IF old.revision<>(SELECT max(revision) FROM private.weekly_star_prize_proposal_revisions_v1) THEN RAISE EXCEPTION 'Superseded receipt; reload';END IF;
  RETURN public.owner_load_weekly_star_prize_proposal_v1();
 END IF;
 SELECT * INTO STRICT p FROM private.weekly_star_prize_proposal_revisions_v1 ORDER BY revision DESC LIMIT 1;
 SELECT * INTO STRICT v FROM private.weekly_star_rank_threshold_draft_v2 WHERE singleton FOR SHARE;
 IF p.revision<>p_expected_revision OR v.revision<>p_expected_threshold_revision THEN RAISE EXCEPTION 'Proposal or threshold changed; reload' USING ERRCODE='40001';END IF;
 IF NOT private.valid_weekly_star_threshold_ladder_v2(v.template_rank_limit,v.template_thresholds) OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(v.template_thresholds)x WHERE floor(x::numeric*p_basis_points/10000) NOT BETWEEN 1 AND 1000000000) THEN RAISE EXCEPTION 'Prize exceeds canonical bound or is zero';END IF;
 IF p.threshold_revision=v.revision AND p.basis_points=p_basis_points THEN RAISE EXCEPTION 'Unchanged proposal';END IF;
 INSERT INTO private.weekly_star_prize_proposal_revisions_v1(revision,threshold_revision,template_thresholds,rank_limit,basis_points,reason,request_id,recorded_by) VALUES(p.revision+1,v.revision,v.template_thresholds,v.template_rank_limit,p_basis_points,btrim(p_reason),p_request_id,a);
 RETURN public.owner_load_weekly_star_prize_proposal_v1();
END $f$;
REVOKE ALL ON FUNCTION public.owner_load_weekly_star_prize_proposal_v1(),public.owner_save_weekly_star_prize_proposal_v1(bigint,bigint,integer,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_weekly_star_prize_proposal_v1(),public.owner_save_weekly_star_prize_proposal_v1(bigint,bigint,integer,text,uuid) TO authenticated;
COMMIT;
