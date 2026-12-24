-- REVIEW ONLY. Atomic Family Jan1–4 / Jan4 weekly reservation, never admits or pays.
BEGIN;
DO $g$ DECLARE e text;r text;BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (e,r) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp'))
 OR md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure))<>'39c254d1b39513ee250dd3d2e1e0e179'
 OR md5(pg_get_functiondef('public.owner_schedule_rank_reward_period_v1(text,bigint,text,timestamptz,timestamptz,text,uuid,boolean)'::regprocedure))<>'859228603c8cf489177ac103871f8a84'
 OR md5(pg_get_functiondef('public.owner_admit_rank_reward_period_v1(text,bigint,text,uuid)'::regprocedure))<>'001b21e63e272f326b98258c56cecd74'
 OR md5(pg_get_functiondef('public.owner_cancel_rank_reward_period_v1(text,bigint,text,uuid)'::regprocedure))<>'786ec3bf68a9341c6e854452b2aea4d2'
 OR md5(pg_get_functiondef('private.rank_reward_schedule_window_v1(text,timestamptz)'::regprocedure))<>'f6e3ddb4eb1fecbd2e2020d1887e11f8'
 OR md5(pg_get_functiondef('private.rank_reward_due_window_v1(text,timestamptz,timestamptz)'::regprocedure))<>'04fe80606ccd934718e2689861df5f79'
 OR md5(pg_get_functiondef('private.rank_reward_schedule_activation_qualified_v1()'::regprocedure))<>'e940c8258ba6d2d34223ff4b3af12c7d'
 OR md5(pg_get_functiondef('private.ranking_reward_schedule_request_namespace_v1()'::regprocedure))<>'bf9c24e302f05443187902ec80a18bd6'
 THEN RAISE EXCEPTION 'Family chain source preimage changed';END IF;
END $g$;
CREATE TABLE private.family_weekly_chain_reservations_v1(
 request_id uuid PRIMARY KEY,expected_revision bigint NOT NULL,stub_revision bigint NOT NULL,weekly_revision bigint NOT NULL,actor_id uuid NOT NULL,reason text NOT NULL,recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 cancelled_at timestamptz,cancel_request_id uuid UNIQUE,cancelled_by uuid,cancel_reason text,
 CHECK(stub_revision=expected_revision+1 AND weekly_revision=stub_revision+1),
 CHECK((cancelled_at IS NULL AND cancel_request_id IS NULL AND cancelled_by IS NULL AND cancel_reason IS NULL) OR (cancelled_at IS NOT NULL AND cancel_request_id IS NOT NULL AND cancelled_by IS NOT NULL AND cancel_reason IS NOT NULL)));
CREATE UNIQUE INDEX family_weekly_chain_one_held_v1 ON private.family_weekly_chain_reservations_v1((true)) WHERE cancelled_at IS NULL;
REVOKE ALL ON private.family_weekly_chain_reservations_v1 FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.assert_family_weekly_chain_founder_v1() RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();sid text:=auth.jwt()->>'session_id';e text;r text;
BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (e,r) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) OR a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM ('https://'||r||'.supabase.co/auth/v1') OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'Exact Founder required' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'Active Founder session required' USING ERRCODE='42501';END IF;
 RETURN a;
END $f$;
REVOKE ALL ON FUNCTION private.assert_family_weekly_chain_founder_v1() FROM PUBLIC,anon,authenticated,service_role;
-- A reserved chain is held as one unit. Generic one-row cancellation or admission must not split it.
CREATE FUNCTION private.protect_family_weekly_chain_rows_v1() RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $f$
BEGIN
 IF OLD.program='family_monthly' AND EXISTS(SELECT 1 FROM private.family_weekly_chain_reservations_v1 x WHERE x.cancelled_at IS NULL AND OLD.revision IN(x.stub_revision,x.weekly_revision)) THEN RAISE EXCEPTION 'Use the held Family chain operation; individual schedule changes prohibited';END IF;
 IF TG_OP='DELETE' THEN RETURN OLD;END IF;RETURN NEW;
END $f$;
CREATE TRIGGER protect_family_weekly_chain_rows BEFORE UPDATE OR DELETE ON private.ranking_reward_schedule_revisions_v1 FOR EACH ROW EXECUTE FUNCTION private.protect_family_weekly_chain_rows_v1();
REVOKE ALL ON FUNCTION private.protect_family_weekly_chain_rows_v1() FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.owner_load_family_weekly_chain_held_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_family_weekly_chain_founder_v1();e text;x private.family_weekly_chain_reservations_v1%rowtype;terms private.family_reward_weekly_terms_held_v1%rowtype;latest bigint;ok boolean;
BEGIN
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 SELECT * INTO STRICT terms FROM private.family_reward_weekly_terms_held_v1 WHERE singleton;
 SELECT coalesce(max(revision),0) INTO latest FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly';
 SELECT * INTO x FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL;
 IF x.request_id IS NULL THEN RETURN jsonb_build_object('schema',1,'environment',e,'state','not_reserved','latest_revision',latest::text,'stub_from',terms.stub_from,'stub_end',terms.stub_end,'weekly_from',terms.weekly_from,'reserved',false,'qualified',false,'admitted',false,'posted',false);END IF;
 SELECT count(*)=2 AND coalesce(bool_and(cancelled_at IS NULL AND admitted_at IS NULL AND ((revision=x.stub_revision AND mode='custom' AND effective_from=terms.stub_from AND custom_end=terms.stub_end) OR (revision=x.weekly_revision AND mode='weekly' AND effective_from=terms.weekly_from AND custom_end IS NULL))),false) INTO ok FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND revision IN(x.stub_revision,x.weekly_revision);
 IF NOT ok THEN RAISE EXCEPTION 'Family chain readback inconsistent';END IF;
 RETURN jsonb_build_object('schema',1,'environment',e,'state','held_reserved_chain','latest_revision',latest::text,'stub_revision',x.stub_revision::text,'weekly_revision',x.weekly_revision::text,'stub_from',terms.stub_from,'stub_end',terms.stub_end,'weekly_from',terms.weekly_from,'reserved',true,'qualified',false,'admitted',false,'posted',false);
END $f$;
CREATE FUNCTION public.owner_reserve_family_weekly_chain_v1(p_expected_revision bigint,p_reason text,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_family_weekly_chain_founder_v1();e text;terms private.family_reward_weekly_terms_held_v1%rowtype;old private.ranking_reward_schedule_revisions_v1%rowtype;x private.family_weekly_chain_reservations_v1%rowtype;latest bigint;w jsonb;n timestamptz:=statement_timestamp();stub_id uuid;week_id uuid;cancel_id uuid;k uuid;cnt int;
BEGIN
 IF p_request_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision<0 OR p_expected_revision>=9223372036854775805 OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 8 AND 200 THEN RAISE EXCEPTION 'Family chain audit inputs invalid';END IF;
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-program:family_monthly',0));
 SELECT * INTO x FROM private.family_weekly_chain_reservations_v1 WHERE request_id=p_request_id;
 IF FOUND THEN IF x.actor_id IS DISTINCT FROM a OR x.expected_revision<>p_expected_revision OR x.reason<>btrim(p_reason) OR x.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Family chain request conflict';END IF;RETURN public.owner_load_family_weekly_chain_held_v1();END IF;
 IF EXISTS(SELECT 1 FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL) THEN RAISE EXCEPTION 'Existing held Family chain';END IF;
 IF private.rank_reward_schedule_activation_qualified_v1() IS DISTINCT FROM false THEN RAISE EXCEPTION 'Family reserve requires held scheduling';END IF;
 SELECT * INTO STRICT terms FROM private.family_reward_weekly_terms_held_v1 WHERE singleton FOR SHARE;
 IF terms.qualified OR terms.admitted OR terms.stub_from<=n OR terms.stub_from<>'2026-12-31T21:00:00Z'::timestamptz OR terms.stub_end<>'2027-01-03T21:00:00Z'::timestamptz OR terms.weekly_from<>terms.stub_end OR terms.min_score<>100000000 OR terms.threshold_draft_revision<>1 THEN RAISE EXCEPTION 'Held Family terms changed';END IF;
 IF NOT EXISTS(SELECT 1 FROM public.ranking_reward_programs WHERE program='family_monthly' AND period_kind='monthly' AND active AND minimum_source_score=10000000 AND winner_limit=10) THEN RAISE EXCEPTION 'Current Family legacy terms changed';END IF;
 w:=private.rank_reward_schedule_window_v1('family_monthly',terms.stub_from-interval '1 microsecond');
 IF w->>'state'<>'legacy' OR w->>'mode'<>'monthly' OR (w->>'period_start')::timestamptz IS DISTINCT FROM '2026-11-30T21:00:00Z'::timestamptz OR (w->>'period_end')::timestamptz IS DISTINCT FROM terms.stub_from THEN RAISE EXCEPTION 'December legacy boundary changed';END IF;
 IF EXISTS(SELECT 1 FROM public.ranking_reward_settlements WHERE program='family_monthly' AND period_end>terms.stub_from) THEN RAISE EXCEPTION 'Future Family settlement already exists';END IF;
 PERFORM private.rank_reward_window_status_v1('family_monthly','2026-11-30T21:00:00Z',terms.stub_from);
 SELECT coalesce(max(revision),0) INTO latest FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly';
 IF latest<>p_expected_revision THEN RAISE EXCEPTION 'Family schedule changed' USING ERRCODE='40001';END IF;
 SELECT count(*) INTO cnt FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND cancelled_at IS NULL;
 IF cnt>0 THEN
  SELECT * INTO STRICT old FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND revision=1 AND cancelled_at IS NULL FOR UPDATE;
  IF e<>'staging' OR cnt<>1 OR latest<>1 OR old.mode<>'weekly' OR old.effective_from<>'2027-01-31T21:00:00Z'::timestamptz OR old.admitted_at IS NOT NULL OR old.custom_end IS NOT NULL THEN RAISE EXCEPTION 'Unexpected prior Family schedule; do not overwrite';END IF;
 END IF;
 stub_id:=md5('family-weekly-chain-stub:'||p_request_id::text)::uuid;week_id:=md5('family-weekly-chain-week:'||p_request_id::text)::uuid;cancel_id:=md5('family-weekly-chain-cancel-old:'||p_request_id::text)::uuid;
 FOR k IN SELECT unnest(ARRAY[p_request_id,stub_id,week_id,cancel_id]) ORDER BY 1 LOOP PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-plan-request:'||k::text,0));END LOOP;
 IF EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id]) OR cancel_request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id]) OR admission_request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id])) THEN RAISE EXCEPTION 'Family chain request collision';END IF;
 IF cnt=1 THEN UPDATE private.ranking_reward_schedule_revisions_v1 SET cancelled_at=n,cancelled_by=a,cancel_request_id=cancel_id,cancel_reason='Replaced held February plan with contiguous January chain' WHERE program='family_monthly' AND revision=old.revision;END IF;
 INSERT INTO private.ranking_reward_schedule_revisions_v1(program,revision,request_id,mode,effective_from,custom_end,resume_after_hold,legacy_kind,legacy_anchor_start,predecessor_start,recorded_by,reason)
 VALUES('family_monthly',latest+1,stub_id,'custom',terms.stub_from,terms.stub_end,false,'monthly','2026-11-30T21:00:00Z','2026-11-30T21:00:00Z',a,btrim(p_reason)),('family_monthly',latest+2,week_id,'weekly',terms.weekly_from,NULL,false,'monthly','2026-11-30T21:00:00Z',terms.stub_from,a,btrim(p_reason));
 INSERT INTO private.family_weekly_chain_reservations_v1(request_id,expected_revision,stub_revision,weekly_revision,actor_id,reason) VALUES(p_request_id,latest,latest+1,latest+2,a,btrim(p_reason));
 RETURN public.owner_load_family_weekly_chain_held_v1();
END $f$;
CREATE FUNCTION public.owner_cancel_family_weekly_chain_held_v1(p_expected_weekly_revision bigint,p_reason text,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_family_weekly_chain_founder_v1();x private.family_weekly_chain_reservations_v1%rowtype;n timestamptz:=statement_timestamp();stub_cancel uuid;week_cancel uuid;k uuid;ct int;
BEGIN
 IF p_request_id IS NULL OR p_expected_weekly_revision IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 8 AND 200 THEN RAISE EXCEPTION 'Invalid held chain cancellation';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-program:family_monthly',0));
 SELECT * INTO x FROM private.family_weekly_chain_reservations_v1 WHERE cancel_request_id=p_request_id;
 IF FOUND THEN IF x.cancelled_by IS DISTINCT FROM a OR x.weekly_revision<>p_expected_weekly_revision OR x.cancel_reason<>btrim(p_reason) OR EXISTS(SELECT 1 FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL) THEN RAISE EXCEPTION 'Cancellation replay conflict or superseded';END IF;RETURN public.owner_load_family_weekly_chain_held_v1();END IF;
 SELECT * INTO STRICT x FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL FOR UPDATE;
 IF x.weekly_revision<>p_expected_weekly_revision OR n>='2026-12-31T21:00:00Z'::timestamptz OR private.rank_reward_schedule_activation_qualified_v1() IS DISTINCT FROM false OR (SELECT count(*) FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND revision IN(x.stub_revision,x.weekly_revision) AND admitted_at IS NULL AND cancelled_at IS NULL)<>2 THEN RAISE EXCEPTION 'Only intact future held chain may cancel';END IF;
 stub_cancel:=md5('family-chain-cancel-stub:'||p_request_id::text)::uuid;week_cancel:=md5('family-chain-cancel-week:'||p_request_id::text)::uuid;
 FOR k IN SELECT unnest(ARRAY[p_request_id,stub_cancel,week_cancel]) ORDER BY 1 LOOP PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-plan-request:'||k::text,0));END LOOP;
 IF EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE request_id=ANY(ARRAY[p_request_id,stub_cancel,week_cancel]) OR cancel_request_id=ANY(ARRAY[p_request_id,stub_cancel,week_cancel]) OR admission_request_id=ANY(ARRAY[p_request_id,stub_cancel,week_cancel])) THEN RAISE EXCEPTION 'Cancellation request collision';END IF;
 UPDATE private.family_weekly_chain_reservations_v1 SET cancelled_at=n,cancel_request_id=p_request_id,cancelled_by=a,cancel_reason=btrim(p_reason) WHERE request_id=x.request_id;
 UPDATE private.ranking_reward_schedule_revisions_v1 SET cancelled_at=n,cancel_request_id=CASE WHEN revision=x.stub_revision THEN stub_cancel ELSE week_cancel END,cancelled_by=a,cancel_reason=btrim(p_reason) WHERE program='family_monthly' AND revision IN(x.stub_revision,x.weekly_revision) AND cancelled_at IS NULL AND admitted_at IS NULL;
 GET DIAGNOSTICS ct=ROW_COUNT;IF ct<>2 THEN RAISE EXCEPTION 'Atomic Family cancellation failed';END IF;
 RETURN public.owner_load_family_weekly_chain_held_v1();
END $f$;
REVOKE ALL ON FUNCTION public.owner_load_family_weekly_chain_held_v1(),public.owner_reserve_family_weekly_chain_v1(bigint,text,uuid),public.owner_cancel_family_weekly_chain_held_v1(bigint,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_family_weekly_chain_held_v1(),public.owner_reserve_family_weekly_chain_v1(bigint,text,uuid),public.owner_cancel_family_weekly_chain_held_v1(bigint,text,uuid) TO authenticated;
COMMIT;
