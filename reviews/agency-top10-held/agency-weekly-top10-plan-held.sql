-- REVIEW ONLY. Install plan and resolver separately from admission and settlement runtime. No ledger writes.
BEGIN;
DO $g$ DECLARE lane text; p text; c private.ranking_event_reward_catalog_v1%rowtype; BEGIN
 SELECT environment,project_ref INTO STRICT lane,p FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (lane,p) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) OR md5(pg_get_functiondef('private.settle_agency_week_v2(timestamptz,timestamptz)'::regprocedure))<>'842570fae4ca7a44d74c7cc63ad74564' OR md5(pg_get_functiondef('private.run_agency_weekly_rewards_v2()'::regprocedure))<>'28a6becea1219fe5df3214e6a77dcc1b' OR md5(pg_get_functiondef('private.agency_sending_scores_v2(timestamptz,timestamptz)'::regprocedure))<>'6b6eed974f0d2de287573457b84fd04e' THEN RAISE EXCEPTION 'Agency preimage drift';END IF;
 SELECT * INTO STRICT c FROM private.ranking_event_reward_catalog_v1 WHERE category='agency' AND period='weekly' FOR SHARE;
 IF c.version<>1 OR c.minimum_source_score<>250000000 OR c.published IS DISTINCT FROM (lane='production') OR jsonb_array_length(c.rewards)<>3 OR (SELECT array_agg((x->>'coin_reward')::bigint ORDER BY (x->>'rank')::int) FROM jsonb_array_elements(c.rewards)x)<>ARRAY[10000000,5000000,2000000]::bigint[] THEN RAISE EXCEPTION 'Agency catalogue drift';END IF;
 IF '2026-12-27T21:00:00Z'::timestamptz<=statement_timestamp() THEN RAISE EXCEPTION 'Planned next boundary elapsed';END IF;
END $g$;
CREATE TABLE private.agency_weekly_top10_plan_held_v1(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 effective_from timestamptz NOT NULL CHECK(extract(isodow from effective_from AT TIME ZONE 'Asia/Riyadh')=1 AND (effective_from AT TIME ZONE 'Asia/Riyadh')::time='00:00'::time),
 predecessor jsonb NOT NULL, successor jsonb NOT NULL, recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 qualified boolean NOT NULL DEFAULT false CHECK(NOT qualified), admitted boolean NOT NULL DEFAULT false CHECK(NOT admitted));
REVOKE ALL ON private.agency_weekly_top10_plan_held_v1 FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.agency_weekly_top10_plan_held_v1(effective_from,predecessor,successor)
SELECT '2026-12-27T21:00:00Z',to_jsonb(c),to_jsonb(c)||jsonb_build_object('version',c.version+1,'rewards',c.rewards||(SELECT jsonb_agg(jsonb_build_object('rank',ord+3,'coin_reward',amt::text,'duration_days',7,'frame_code',null,'entry_code',null) ORDER BY ord) FROM unnest(ARRAY[1500000,1000000,800000,600000,400000,300000,200000]::bigint[]) WITH ORDINALITY t(amt,ord)))
FROM private.ranking_event_reward_catalog_v1 c WHERE c.category='agency' AND c.period='weekly';
CREATE FUNCTION private.resolve_agency_week_catalogue_held_v1(p_start timestamptz,p_current private.ranking_event_reward_catalog_v1,p_snapshot jsonb)
RETURNS private.ranking_event_reward_catalog_v1 LANGUAGE plpgsql STABLE SET search_path TO '' AS $f$
DECLARE plan private.agency_weekly_top10_plan_held_v1%rowtype; v private.ranking_event_reward_catalog_v1;
BEGIN
 IF p_snapshot IS NOT NULL THEN
  v:=jsonb_populate_record(NULL::private.ranking_event_reward_catalog_v1,p_snapshot);
  IF v.category IS DISTINCT FROM 'agency' OR v.period IS DISTINCT FROM 'weekly' OR v.minimum_source_score IS NULL OR v.rewards IS NULL THEN RAISE EXCEPTION 'Invalid immutable settlement snapshot';END IF;
  RETURN v;
 END IF;
 SELECT * INTO plan FROM private.agency_weekly_top10_plan_held_v1 WHERE singleton;
 IF plan.admitted THEN
  IF NOT plan.qualified THEN RAISE EXCEPTION 'Plan admission unqualified';END IF;
  RETURN jsonb_populate_record(NULL::private.ranking_event_reward_catalog_v1,CASE WHEN p_start<plan.effective_from THEN plan.predecessor ELSE plan.successor END);
 END IF;
 RETURN p_current;
END $f$;
REVOKE ALL ON FUNCTION private.resolve_agency_week_catalogue_held_v1(timestamptz,private.ranking_event_reward_catalog_v1,jsonb) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.owner_load_agency_weekly_top10_plan_held_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();sid text:=auth.jwt()->>'session_id';e text;r text;x private.agency_weekly_top10_plan_held_v1%rowtype;
BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM 'https://'||r||'.supabase.co/auth/v1' OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'Founder required' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'Active Founder session required' USING ERRCODE='42501';END IF;
 SELECT * INTO STRICT x FROM private.agency_weekly_top10_plan_held_v1 WHERE singleton;
 RETURN jsonb_build_object('environment',e,'status','held_future_plan','effective_from',x.effective_from,'period','weekly','minimum_score',x.successor->>'minimum_source_score','rewards',(SELECT jsonb_agg(jsonb_build_object('rank',v->'rank','coins',v->>'coin_reward') ORDER BY (v->>'rank')::int) FROM jsonb_array_elements(x.successor->'rewards')v),'qualified',x.qualified,'admitted',x.admitted,'published',false,'posted',false);
END $f$;
REVOKE ALL ON FUNCTION public.owner_load_agency_weekly_top10_plan_held_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_agency_weekly_top10_plan_held_v1() TO authenticated;
COMMIT;
