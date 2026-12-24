-- Detached Stage-only review. Installation changes no rows. The optional explicit held v2 reserve adds two inert rows, never modifies February or pays.
do $guard$ begin
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw') or private.rank_reward_schedule_activation_qualified_for_program_v1('family_monthly') is distinct from false or md5(pg_get_functiondef('private.assert_family_weekly_chain_founder_v1()'::regprocedure))<>'886ff63faa71a4b330473e727bac471c' or md5(pg_get_functiondef('public.owner_reserve_family_weekly_chain_v1(bigint,text,uuid)'::regprocedure))<>'76ddf17cba2e95da1316540e36d6ca7a' or md5(pg_get_functiondef('private.rank_reward_schedule_window_v1(text,timestamptz)'::regprocedure))<>'eeaac8df9df8bf15637079a01738be55' or md5(pg_get_functiondef('private.rank_reward_planned_window_v1(text,timestamptz,timestamptz,timestamptz)'::regprocedure))<>'d606d98637cbfd8d1fc193cdd26e0409' or md5(pg_get_functiondef('public.owner_admit_family_weekly_chain_v1(bigint,text,uuid)'::regprocedure))<>'e80bf296398a65d1b126f6e63519e6d6' or to_regprocedure('public.owner_reserve_family_weekly_chain_preserve_feb_v2(bigint,text,uuid)') is not null then raise exception 'Family bridge preimage changed';end if;
end $guard$;
CREATE OR REPLACE FUNCTION public.owner_reserve_family_weekly_chain_v1(p_expected_revision bigint, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 IF cnt>0 THEN RAISE EXCEPTION 'Existing Family schedule must be preserved; use the verified held preservation route';END IF;
 stub_id:=md5('family-weekly-chain-stub:'||p_request_id::text)::uuid;week_id:=md5('family-weekly-chain-week:'||p_request_id::text)::uuid;cancel_id:=md5('family-weekly-chain-cancel-old:'||p_request_id::text)::uuid;
 FOR k IN SELECT unnest(ARRAY[p_request_id,stub_id,week_id,cancel_id]) ORDER BY 1 LOOP PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-plan-request:'||k::text,0));END LOOP;
 IF EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id]) OR cancel_request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id]) OR admission_request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id])) THEN RAISE EXCEPTION 'Family chain request collision';END IF;
 INSERT INTO private.ranking_reward_schedule_revisions_v1(program,revision,request_id,mode,effective_from,custom_end,resume_after_hold,legacy_kind,legacy_anchor_start,predecessor_start,recorded_by,reason)
 VALUES('family_monthly',latest+1,stub_id,'custom',terms.stub_from,terms.stub_end,false,'monthly','2026-11-30T21:00:00Z','2026-11-30T21:00:00Z',a,btrim(p_reason)),('family_monthly',latest+2,week_id,'weekly',terms.weekly_from,NULL,false,'monthly','2026-11-30T21:00:00Z',terms.stub_from,a,btrim(p_reason));
 INSERT INTO private.family_weekly_chain_reservations_v1(request_id,expected_revision,stub_revision,weekly_revision,actor_id,reason) VALUES(p_request_id,latest,latest+1,latest+2,a,btrim(p_reason));
 RETURN public.owner_load_family_weekly_chain_held_v1();
END $function$;
CREATE OR REPLACE FUNCTION public.owner_reserve_family_weekly_chain_preserve_feb_v2(p_expected_revision bigint, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
 SET timezone TO 'UTC'
AS $function$
DECLARE a uuid:=private.assert_family_weekly_chain_founder_v1();e text;terms private.family_reward_weekly_terms_held_v1%rowtype;old private.ranking_reward_schedule_revisions_v1%rowtype;x private.family_weekly_chain_reservations_v1%rowtype;latest bigint;w jsonb;n timestamptz:=statement_timestamp();stub_id uuid;week_id uuid;cancel_id uuid;k uuid;cnt int;
BEGIN
 IF p_request_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision<0 OR p_expected_revision>=9223372036854775805 OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 8 AND 200 THEN RAISE EXCEPTION 'Family chain audit inputs invalid';END IF;
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND project_ref='supaxsiylqysvzutwjrw';
 IF e<>'staging' OR private.rank_reward_schedule_activation_qualified_for_program_v1('family_monthly') IS DISTINCT FROM false THEN RAISE EXCEPTION 'Stage held bridge only';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-program:family_monthly',0));
 SELECT * INTO x FROM private.family_weekly_chain_reservations_v1 WHERE request_id=p_request_id;
 IF FOUND THEN IF (SELECT md5(to_jsonb(r)::text) FROM private.ranking_reward_schedule_revisions_v1 r WHERE program='family_monthly' AND revision=1) IS DISTINCT FROM '491d6511545fdd8d349e5a9edd1a5307' OR x.actor_id IS DISTINCT FROM a OR x.expected_revision<>p_expected_revision OR x.reason<>btrim(p_reason) OR x.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Family chain request conflict';END IF;RETURN public.owner_load_family_weekly_chain_held_v1();END IF;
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
 IF cnt<>1 OR latest<>1 THEN RAISE EXCEPTION 'Exact February predecessor required; no schedule overwritten';END IF;
 SELECT * INTO STRICT old FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND revision=1 AND cancelled_at IS NULL FOR UPDATE;
 IF old.mode<>'weekly' OR old.effective_from<>'2027-01-31T21:00:00Z'::timestamptz OR old.admitted_at IS NOT NULL OR old.custom_end IS NOT NULL OR md5(to_jsonb(old)::text)<>'491d6511545fdd8d349e5a9edd1a5307' THEN RAISE EXCEPTION 'February predecessor changed; no schedule overwritten';END IF;
 IF old.effective_from-terms.weekly_from <> interval '28 days' OR (terms.weekly_from at time zone 'Asia/Riyadh')::time<>time '00:00' OR extract(isodow from terms.weekly_from at time zone 'Asia/Riyadh')<>1 THEN RAISE EXCEPTION 'January weekly bridge is not contiguous';END IF;
 stub_id:=md5('family-weekly-chain-stub:'||p_request_id::text)::uuid;week_id:=md5('family-weekly-chain-week:'||p_request_id::text)::uuid;cancel_id:=md5('family-weekly-chain-cancel-old:'||p_request_id::text)::uuid;
 FOR k IN SELECT unnest(ARRAY[p_request_id,stub_id,week_id,cancel_id]) ORDER BY 1 LOOP PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-plan-request:'||k::text,0));END LOOP;
 IF EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id]) OR cancel_request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id]) OR admission_request_id=ANY(ARRAY[p_request_id,stub_id,week_id,cancel_id])) THEN RAISE EXCEPTION 'Family chain request collision';END IF;
 INSERT INTO private.ranking_reward_schedule_revisions_v1(program,revision,request_id,mode,effective_from,custom_end,resume_after_hold,legacy_kind,legacy_anchor_start,predecessor_start,recorded_by,reason)
 VALUES('family_monthly',latest+1,stub_id,'custom',terms.stub_from,terms.stub_end,false,'monthly','2026-11-30T21:00:00Z','2026-11-30T21:00:00Z',a,btrim(p_reason)),('family_monthly',latest+2,week_id,'weekly',terms.weekly_from,NULL,false,'monthly','2026-11-30T21:00:00Z',terms.stub_from,a,btrim(p_reason));
 INSERT INTO private.family_weekly_chain_reservations_v1(request_id,expected_revision,stub_revision,weekly_revision,actor_id,reason) VALUES(p_request_id,latest,latest+1,latest+2,a,btrim(p_reason));
 IF (SELECT to_jsonb(r) FROM private.ranking_reward_schedule_revisions_v1 r WHERE r.program='family_monthly' AND r.revision=old.revision) IS DISTINCT FROM to_jsonb(old) THEN RAISE EXCEPTION 'February predecessor mutated; transaction rolled back';END IF;
 RETURN public.owner_load_family_weekly_chain_held_v1();
END $function$;
revoke all on function public.owner_reserve_family_weekly_chain_preserve_feb_v2(bigint,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.owner_reserve_family_weekly_chain_preserve_feb_v2(bigint,text,uuid) to authenticated;
