-- Review only: immutable held Family terms. No scheduling, settlement, catalogue, balance or grant mutations.
BEGIN;
DO $g$ DECLARE e text;r text;h text; actual integer[];BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 h:=md5(pg_get_functiondef('private.settle_family_monthly_rewards_v1(timestamptz)'::regprocedure));
 IF ((e,r,h) NOT IN (('staging','supaxsiylqysvzutwjrw','ca40193e8b87d4f943c4b1b2a3c3cd3b'),('production','zspcgyhchaqpiyujyxqp','e918fd6d0510f606b257baecc3c1d5b8'))) THEN RAISE EXCEPTION 'Family settlement preimage drift';END IF;
 SELECT array_agg(share_basis_points::integer ORDER BY rank) INTO actual FROM public.family_monthly_rank_shares WHERE rank<=10;
 IF actual IS DISTINCT FROM (CASE WHEN e='staging' THEN ARRAY[3000,2000,1500,1000,700,500,400,300,300,300] ELSE ARRAY[3000,2000,1500,1000,700,300,400,300,300,300] END)
 OR NOT EXISTS(SELECT 1 FROM public.ranking_reward_programs WHERE program='family_monthly' AND active AND period_kind='monthly' AND minimum_source_score=10000000 AND winner_limit=10)
 OR (SELECT count(*) FROM public.ranking_reward_slabs WHERE program='family_monthly' AND active)<>1
 OR NOT EXISTS(SELECT 1 FROM public.ranking_reward_slabs WHERE program='family_monthly' AND active AND min_sending=10000000 AND reward_basis_points=1000)
 OR NOT EXISTS(SELECT 1 FROM private.rank_reward_threshold_draft_revisions_v1 WHERE program='family_monthly' AND revision=1 AND proposed_period_kind='weekly' AND proposed_winner_limit=10 AND thresholds='["100000000","200000000","300000000","400000000","500000000","600000000","700000000","800000000","900000000","1000000000"]'::jsonb AND revision=(SELECT max(revision) FROM private.rank_reward_threshold_draft_revisions_v1 WHERE program='family_monthly'))
 OR statement_timestamp()>='2026-12-31T21:00:00Z'::timestamptz THEN RAISE EXCEPTION 'Family current approved terms changed';END IF;
END; $g$;
CREATE TABLE private.family_reward_weekly_terms_held_v1(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 stub_from timestamptz NOT NULL CHECK(stub_from='2026-12-31T21:00:00Z'::timestamptz),
 stub_end timestamptz NOT NULL CHECK(stub_end='2027-01-03T21:00:00Z'::timestamptz),
 weekly_from timestamptz NOT NULL CHECK(weekly_from=stub_end),
 legacy_min_score bigint NOT NULL CHECK(legacy_min_score=10000000),min_score bigint NOT NULL CHECK(min_score=100000000),threshold_draft_revision bigint NOT NULL CHECK(threshold_draft_revision=1),threshold_bands jsonb NOT NULL CHECK(threshold_bands='["100000000","200000000","300000000","400000000","500000000","600000000","700000000","800000000","900000000","1000000000"]'::jsonb),pool_bps integer NOT NULL CHECK(pool_bps=1000),
 shares integer[] NOT NULL CHECK(shares=ARRAY[3000,2000,1500,1000,700,500,400,300,300,300]),
 role_bps integer[] NOT NULL CHECK(role_bps=ARRAY[3000,3500,2100,1400]),
 qualified boolean NOT NULL DEFAULT false CHECK(NOT qualified),admitted boolean NOT NULL DEFAULT false CHECK(NOT admitted));
REVOKE ALL ON private.family_reward_weekly_terms_held_v1 FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.family_reward_weekly_terms_held_v1(stub_from,stub_end,weekly_from,legacy_min_score,min_score,threshold_draft_revision,threshold_bands,pool_bps,shares,role_bps) SELECT '2026-12-31T21:00Z'::timestamptz,'2027-01-03T21:00Z'::timestamptz,'2027-01-03T21:00Z'::timestamptz,10000000,(d.thresholds->>0)::bigint,d.revision,d.thresholds,1000,ARRAY[3000,2000,1500,1000,700,500,400,300,300,300],ARRAY[3000,3500,2100,1400] FROM private.rank_reward_threshold_draft_revisions_v1 d WHERE d.program='family_monthly' AND d.revision=1;
CREATE FUNCTION public.owner_load_family_reward_weekly_terms_held_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();sid text:=auth.jwt()->>'session_id';e text;r text;x private.family_reward_weekly_terms_held_v1%rowtype;stub_saved boolean;weekly_saved boolean;
BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM ('https://'||r||'.supabase.co/auth/v1') OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'Founder required' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'Active Founder session required' USING ERRCODE='42501';END IF;
 SELECT * INTO STRICT x FROM private.family_reward_weekly_terms_held_v1 WHERE singleton;
 SELECT EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND mode='custom' AND effective_from=x.stub_from AND custom_end=x.stub_end AND cancelled_at IS NULL), EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND mode='weekly' AND effective_from=x.weekly_from AND cancelled_at IS NULL) INTO stub_saved,weekly_saved;
 RETURN jsonb_build_object('schema',1,'environment',e,'state','held_future_terms','stub_from',x.stub_from,'stub_end',x.stub_end,'weekly_from',x.weekly_from,'stub_schedule_saved',stub_saved,'weekly_schedule_saved',weekly_saved,'legacy_minimum_score',x.legacy_min_score::text,'minimum_score',x.min_score::text,'threshold_draft_revision',x.threshold_draft_revision::text,'threshold_bands',x.threshold_bands,'qualification_mode','min_first_band_then_rank_shared_pool','threshold_bands_are_rank_awards',false,'pool_bps',x.pool_bps,'rank_shares',(SELECT jsonb_agg(jsonb_build_object('rank',ord,'bps',bps) ORDER BY ord) FROM unnest(x.shares) WITH ORDINALITY v(bps,ord)),'role_split',jsonb_build_array(jsonb_build_object('role','leader','bps',x.role_bps[1]),jsonb_build_object('role','contributor_1','bps',x.role_bps[2]),jsonb_build_object('role','contributor_2','bps',x.role_bps[3]),jsonb_build_object('role','contributor_3','bps',x.role_bps[4])),'qualified',x.qualified,'admitted',x.admitted,'published',false,'posted',false);
END $f$;
REVOKE ALL ON FUNCTION public.owner_load_family_reward_weekly_terms_held_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_family_reward_weekly_terms_held_v1() TO authenticated;
COMMIT;
