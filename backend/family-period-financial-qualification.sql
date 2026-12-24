-- REVIEW ONLY, Family immutable period terms. No schedule admission or payout invocation.
BEGIN;
DO $g$ DECLARE e text;r text;h text;g text;actual integer[];BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 h:=md5(pg_get_functiondef('private.settle_family_monthly_rewards_v1(timestamptz)'::regprocedure));
 g:=md5(pg_get_functiondef('private.grant_ranking_reward_coins_v1(uuid,text,integer,uuid,uuid,text,bigint,bigint)'::regprocedure));
 IF (e,r,h,g) NOT IN (('staging','supaxsiylqysvzutwjrw','ca40193e8b87d4f943c4b1b2a3c3cd3b','81147f0d9d2b64fdfcdd13a014b18055'),('production','zspcgyhchaqpiyujyxqp','e918fd6d0510f606b257baecc3c1d5b8','82b318cc421871a29e6e5724dc942a61'))
 OR md5(pg_get_functiondef('private.rank_reward_family_scores_v1(timestamptz,timestamptz,integer,bigint)'::regprocedure))<>'4f88af4df6a8687f2d5167d1b525bc98'
 OR md5(pg_get_functiondef('private.rank_reward_due_window_v1(text,timestamptz,timestamptz)'::regprocedure))<>'04fe80606ccd934718e2689861df5f79'
 OR private.rank_reward_schedule_activation_qualified_v1() IS DISTINCT FROM false
 OR NOT EXISTS(SELECT 1 FROM private.family_reward_weekly_terms_held_v1 WHERE singleton AND NOT qualified AND NOT admitted AND min_score=100000000 AND legacy_min_score=10000000 AND pool_bps=1000 AND shares=ARRAY[3000,2000,1500,1000,700,500,400,300,300,300] AND role_bps=ARRAY[3000,3500,2100,1400])
 OR NOT EXISTS(SELECT 1 FROM public.ranking_reward_programs WHERE program='family_monthly' AND active AND period_kind='monthly' AND minimum_source_score=10000000 AND winner_limit=10)
 OR (SELECT count(*) FROM public.ranking_reward_slabs WHERE program='family_monthly' AND active)<>1
 OR NOT EXISTS(SELECT 1 FROM public.ranking_reward_slabs WHERE program='family_monthly' AND active AND min_sending=10000000 AND reward_basis_points=1000)
 OR EXISTS(SELECT 1 FROM public.ranking_reward_settlements WHERE program='family_monthly' AND status<>'completed')
 THEN RAISE EXCEPTION 'Family financial source or current terms changed';END IF;
 SELECT array_agg(share_basis_points::integer ORDER BY rank) INTO actual FROM public.family_monthly_rank_shares WHERE rank<=10;
 IF actual IS DISTINCT FROM (CASE WHEN e='staging' THEN ARRAY[3000,2000,1500,1000,700,500,400,300,300,300] ELSE ARRAY[3000,2000,1500,1000,700,300,400,300,300,300] END) THEN RAISE EXCEPTION 'Family legacy share changed';END IF;
END $g$;
CREATE TABLE private.family_financial_period_plan_held_v1(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),legacy_program jsonb NOT NULL,legacy_slabs jsonb NOT NULL,legacy_shares jsonb NOT NULL,future_terms jsonb NOT NULL,recorded_at timestamptz NOT NULL DEFAULT statement_timestamp());
REVOKE ALL ON private.family_financial_period_plan_held_v1 FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO private.family_financial_period_plan_held_v1(legacy_program,legacy_slabs,legacy_shares,future_terms)
 SELECT to_jsonb(c),(SELECT jsonb_agg(to_jsonb(s) ORDER BY min_sending) FROM public.ranking_reward_slabs s WHERE s.program='family_monthly' AND active),(SELECT jsonb_agg(to_jsonb(s) ORDER BY rank) FROM public.family_monthly_rank_shares s WHERE rank<=c.winner_limit),to_jsonb(t)-'qualified'-'admitted'
 FROM public.ranking_reward_programs c CROSS JOIN private.family_reward_weekly_terms_held_v1 t WHERE c.program='family_monthly' AND t.singleton;
CREATE FUNCTION private.resolve_family_financial_period_terms_v1(ps timestamptz,pe timestamptz,w jsonb,existing jsonb DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO '' AS $f$
DECLARE t private.family_reward_weekly_terms_held_v1%rowtype;v private.family_financial_period_plan_held_v1%rowtype;cfg public.ranking_reward_programs%rowtype;chain private.family_weekly_chain_reservations_v1%rowtype;mode text;rev text;program_json jsonb;slabs jsonb;shares jsonb;roles jsonb:='[3000,3500,2100,1400]'::jsonb;version text:='legacy';bands jsonb:='[]'::jsonb;active_chain boolean;limit_count int;total_bps int;
BEGIN
 SELECT * INTO STRICT t FROM private.family_reward_weekly_terms_held_v1 WHERE singleton;
 SELECT * INTO STRICT v FROM private.family_financial_period_plan_held_v1 WHERE singleton;
 SELECT * INTO STRICT cfg FROM public.ranking_reward_programs WHERE program='family_monthly';
 IF ps IS NULL OR pe IS NULL OR pe<=ps THEN RAISE EXCEPTION 'Invalid Family financial period';END IF;
 mode:=CASE WHEN coalesce((w->>'managed')::boolean,false) THEN w->>'mode' ELSE 'monthly' END;
 rev:=CASE WHEN coalesce((w->>'managed')::boolean,false) THEN w->>'revision' ELSE '0' END;
 IF mode IS NULL OR mode NOT IN('monthly','custom','weekly') OR rev IS NULL THEN RAISE EXCEPTION 'Unqualified Family financial period mode';END IF;
 IF mode IN('custom','weekly') THEN
  IF NOT t.qualified OR NOT t.admitted OR (to_jsonb(t)-'qualified'-'admitted')<>v.future_terms OR private.rank_reward_schedule_activation_qualified_v1() IS DISTINCT FROM true THEN RAISE EXCEPTION 'Family future financial terms held';END IF;
  SELECT * INTO STRICT chain FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL;
  SELECT count(*)=2 AND bool_and(s.admitted_at IS NOT NULL AND s.cancelled_at IS NULL AND ((s.revision=chain.stub_revision AND s.mode='custom' AND s.effective_from=t.stub_from AND s.custom_end=t.stub_end) OR (s.revision=chain.weekly_revision AND s.mode='weekly' AND s.effective_from=t.weekly_from AND s.custom_end IS NULL))) INTO active_chain FROM private.ranking_reward_schedule_revisions_v1 s WHERE s.program='family_monthly' AND s.revision IN(chain.stub_revision,chain.weekly_revision);
  IF NOT coalesce(active_chain,false) OR (mode='custom' AND (rev<>chain.stub_revision::text OR ps<>t.stub_from OR pe<>t.stub_end)) OR (mode='weekly' AND (rev<>chain.weekly_revision::text OR ps<t.weekly_from OR pe<>ps+interval '7 days' OR mod(extract(epoch from ps-t.weekly_from)::numeric,604800)<>0)) THEN RAISE EXCEPTION 'Family admitted financial chain mismatch';END IF;
  version:='weekly_terms_v1';bands:=t.threshold_bands;
  program_json:=v.legacy_program||jsonb_build_object('minimum_source_score',t.min_score,'winner_limit',10,'period_kind',mode,'return_basis_points',t.pool_bps);
  slabs:=jsonb_build_array(jsonb_build_object('min_sending',t.min_score,'reward_basis_points',t.pool_bps));
  SELECT jsonb_agg(jsonb_build_object('rank',ord,'share_basis_points',bps) ORDER BY ord) INTO shares FROM unnest(t.shares) WITH ORDINALITY a(bps,ord);
  roles:=to_jsonb(t.role_bps);
 ELSE
  IF t.admitted THEN
   IF NOT t.qualified OR ps>=t.stub_from OR pe>t.stub_from THEN RAISE EXCEPTION 'Legacy Family period overlaps future terms';END IF;
   program_json:=v.legacy_program;slabs:=v.legacy_slabs;shares:=v.legacy_shares;
  ELSE
   program_json:=to_jsonb(cfg);
   SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY min_sending),'[]'::jsonb) INTO slabs FROM public.ranking_reward_slabs s WHERE s.program='family_monthly' AND active;
   SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY rank),'[]'::jsonb) INTO shares FROM public.family_monthly_rank_shares s WHERE rank<=cfg.winner_limit;
  END IF;
 END IF;
 IF existing IS NOT NULL THEN
  IF mode IN('custom','weekly') AND (existing->>'financial_terms_version' IS DISTINCT FROM version OR existing->'program' IS DISTINCT FROM program_json OR existing->'slabs' IS DISTINCT FROM slabs OR existing->'rank_shares' IS DISTINCT FROM shares OR existing->'role_bps' IS DISTINCT FROM roles OR existing->'threshold_bands' IS DISTINCT FROM bands) THEN RAISE EXCEPTION 'Existing future Family terms mismatch; reconcile';END IF;
  IF mode='monthly' THEN
   IF existing->'program'->>'program' IS DISTINCT FROM 'family_monthly' OR existing->'program'->>'period_kind' IS DISTINCT FROM 'monthly' OR jsonb_typeof(existing->'slabs') IS DISTINCT FROM 'array' OR jsonb_typeof(existing->'rank_shares') IS DISTINCT FROM 'array' OR (existing ? 'role_bps' AND existing->'role_bps' IS DISTINCT FROM roles) THEN RAISE EXCEPTION 'Legacy Family snapshot invalid';END IF;
   program_json:=existing->'program';slabs:=existing->'slabs';shares:=existing->'rank_shares';
  END IF;
 END IF;
 limit_count:=(program_json->>'winner_limit')::int;
 IF program_json->>'program' IS DISTINCT FROM 'family_monthly' OR jsonb_typeof(program_json->'active') IS DISTINCT FROM 'boolean' OR limit_count IS NULL OR limit_count NOT BETWEEN 1 AND 100 OR (program_json->>'minimum_source_score')::bigint IS NULL OR (program_json->>'minimum_source_score')::bigint<0 OR jsonb_typeof(slabs) IS DISTINCT FROM 'array' OR jsonb_typeof(shares) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Family terms invalid';END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(slabs)x WHERE x->>'min_sending' IS NULL OR x->>'reward_basis_points' IS NULL OR (x->>'min_sending')::bigint<=0 OR (x->>'reward_basis_points')::int NOT BETWEEN 0 AND 10000) OR (SELECT count(DISTINCT (x->>'min_sending')::bigint) FROM jsonb_array_elements(slabs)x)<>jsonb_array_length(slabs) OR EXISTS(SELECT 1 FROM jsonb_array_elements(shares)x WHERE x->>'rank' IS NULL OR x->>'share_basis_points' IS NULL OR (x->>'rank')::int<1 OR (x->>'share_basis_points')::int NOT BETWEEN 0 AND 10000) THEN RAISE EXCEPTION 'Family share or slab invalid';END IF;
 SELECT coalesce(sum((x->>'share_basis_points')::int),0) INTO total_bps FROM jsonb_array_elements(shares)x WHERE (x->>'rank')::int<=limit_count;
 IF total_bps>10000 OR (SELECT count(*) FROM jsonb_array_elements(shares)x WHERE (x->>'rank')::int BETWEEN 1 AND limit_count)<>limit_count OR (SELECT count(DISTINCT (x->>'rank')::int) FROM jsonb_array_elements(shares)x WHERE (x->>'rank')::int BETWEEN 1 AND limit_count)<>limit_count THEN RAISE EXCEPTION 'Family rank share coverage invalid';END IF;
 RETURN jsonb_build_object('financial_terms_version',version,'program',program_json,'minimum_source_score',(program_json->>'minimum_source_score')::bigint,'slabs',slabs,'rank_shares',shares,'role_bps',roles,'threshold_bands',bands,'timing_mode',mode,'timing_revision',rev);
END $f$;
REVOKE ALL ON FUNCTION private.resolve_family_financial_period_terms_v1(timestamptz,timestamptz,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.settle_family_monthly_rewards_v1(p_start timestamptz DEFAULT NULL::timestamptz) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE ps timestamptz;pe timestamptz;sid uuid;cfg public.ranking_reward_programs%rowtype;run public.ranking_reward_settlements%rowtype;total_score bigint;pool bigint;bps int;f record;c record;family_award bigint;amt bigint;cnt int:=0;snap jsonb;window_plan jsonb;terms jsonb;share int;roles int[];req uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-program:family_monthly',0));
 SELECT * INTO STRICT cfg FROM public.ranking_reward_programs WHERE program='family_monthly';
 IF cfg.period_kind IS DISTINCT FROM 'monthly' THEN RAISE EXCEPTION 'Family reward requires monthly configuration' USING ERRCODE='PZ132';END IF;
 window_plan:=private.rank_reward_due_window_v1('family_monthly',p_start,statement_timestamp());
 IF coalesce((window_plan->>'managed')::boolean,false) THEN
  IF window_plan->>'state'<>'due' THEN RETURN window_plan;END IF;
  ps:=(window_plan->>'period_start')::timestamptz;pe:=(window_plan->>'period_end')::timestamptz;
 ELSE SELECT b.period_start,b.period_end INTO ps,pe FROM private.family_month_bounds_riyadh_review_v2(p_start)b;END IF;
 IF ps<timestamptz '2026-12-01 00:00 Asia/Riyadh' THEN RETURN jsonb_build_object('status','legacy_history_preserved','period_start',ps);END IF;
 IF pe>clock_timestamp() THEN RAISE EXCEPTION 'Reward period has not closed' USING ERRCODE='22023';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('family-monthly-calendar-v2:'||extract(epoch from ps)::bigint::text,0));
 IF EXISTS(SELECT 1 FROM public.ranking_reward_settlements s WHERE s.program='family_monthly' AND s.period_start<pe AND s.period_end>ps AND (s.period_start,s.period_end) IS DISTINCT FROM (ps,pe)) THEN RAISE EXCEPTION 'Family monthly historical overlap requires manual reconciliation' USING ERRCODE='PZ131';END IF;
 SELECT * INTO run FROM public.ranking_reward_settlements WHERE program='family_monthly' AND period_start=ps AND period_end=pe FOR UPDATE;sid:=run.id;
 IF run.status='completed' THEN RETURN jsonb_build_object('status','completed','idempotent',true,'settlement_id',sid);END IF;
 IF cfg.active IS DISTINCT FROM true THEN RETURN jsonb_build_object('status','paused','period_start',ps,'period_end',pe);END IF;
 IF sid IS NOT NULL AND (run.config_snapshot IS NULL OR EXISTS(SELECT 1 FROM public.ranking_reward_payouts p WHERE p.settlement_id=sid)) THEN RAISE EXCEPTION 'Family incomplete prior payout or missing snapshot requires reconciliation' USING ERRCODE='55000';END IF;
 terms:=private.resolve_family_financial_period_terms_v1(ps,pe,window_plan,run.config_snapshot);
 cfg:=jsonb_populate_record(NULL::public.ranking_reward_programs,terms->'program');
 IF cfg.active IS DISTINCT FROM true THEN RETURN jsonb_build_object('status','paused','period_start',ps,'period_end',pe);END IF;
 snap:=private.rank_reward_family_scores_v1(ps,pe,cfg.winner_limit,cfg.minimum_source_score);
 SELECT coalesce(sum((x->>'score')::bigint),0) INTO total_score FROM jsonb_array_elements(snap)x;
 SELECT coalesce((SELECT (x->>'reward_basis_points')::int FROM jsonb_array_elements(terms->'slabs')x WHERE (x->>'min_sending')::bigint<=total_score ORDER BY (x->>'min_sending')::bigint DESC LIMIT 1),0) INTO bps;
 pool:=floor(total_score::numeric*bps/10000)::bigint;
 SELECT array_agg(value::int ORDER BY ord) INTO roles FROM jsonb_array_elements_text(terms->'role_bps') WITH ORDINALITY t(value,ord);
 IF roles IS DISTINCT FROM ARRAY[3000,3500,2100,1400] THEN RAISE EXCEPTION 'Family recipient allocation changed';END IF;
 terms:=terms||jsonb_build_object('reward_basis_points',bps);
 IF sid IS NULL THEN
 INSERT INTO public.ranking_reward_settlements(program,period_start,period_end,status,source_total,reward_total,winner_snapshot,config_snapshot) VALUES('family_monthly',ps,pe,'processing',total_score,pool,snap,terms) RETURNING id INTO sid;
 ELSE
 UPDATE public.ranking_reward_settlements SET status='processing',source_total=total_score,reward_total=pool,winner_snapshot=snap,config_snapshot=terms WHERE id=sid;
 END IF;
 IF pool>0 THEN
 FOR f IN SELECT (x->>'entity_id')::uuid entity_id,(x->>'owner_id')::uuid owner_id,(x->>'score')::bigint score,(x->>'rank')::int rank FROM jsonb_array_elements(snap)x LOOP
  SELECT (x->>'share_basis_points')::int INTO STRICT share FROM jsonb_array_elements(terms->'rank_shares')x WHERE (x->>'rank')::int=f.rank;
  family_award:=floor(pool::numeric*share/10000)::bigint;
  amt:=floor(family_award::numeric*roles[1]/10000)::bigint;
  IF amt>0 THEN
   req:=md5(sid::text||':'||f.entity_id::text||':'||f.owner_id::text||':leader:1')::uuid;
   IF EXISTS(SELECT 1 FROM public.reward_grants WHERE request_id=req) THEN RAISE EXCEPTION 'Existing Family leader grant requires reconciliation' USING ERRCODE='55000';END IF;
   PERFORM private.grant_ranking_reward_coins_v1(sid,'family_monthly',f.rank,f.entity_id,f.owner_id,'leader',f.score,amt);cnt:=cnt+1;
  END IF;
  FOR c IN SELECT e.actor_id user_id,sum(e.coins)::bigint value,row_number()over(order by sum(e.coins)desc,min(e.created_at),e.actor_id)pos FROM public.contribution_events e JOIN public.gift_transactions g ON g.id=e.transaction_id WHERE e.scope_type='family' AND e.scope_id=f.entity_id AND g.created_at>=ps AND g.created_at<pe AND e.actor_id=g.sender_id AND e.beneficiary_id=g.receiver_id AND e.coins=g.total_coins AND e.coins>0 AND NOT EXISTS(SELECT 1 FROM private.gift_transaction_reversal_markers_v1 m WHERE m.gift_transaction_id=g.id) AND NOT EXISTS(SELECT 1 FROM public.wallet_entries r WHERE r.kind::text IN('refund','settlement_refund') AND r.reference_type IN('gift','room_gift') AND r.reference_id=g.id::text) GROUP BY e.actor_id ORDER BY pos LIMIT 3 LOOP
   amt:=floor(family_award::numeric*roles[(c.pos+1)::int]/10000)::bigint;
   IF amt>0 THEN
    req:=md5(sid::text||':'||f.entity_id::text||':'||c.user_id::text||':contributor_'||c.pos||':1')::uuid;
    IF EXISTS(SELECT 1 FROM public.reward_grants WHERE request_id=req) THEN RAISE EXCEPTION 'Existing Family contributor grant requires reconciliation' USING ERRCODE='55000';END IF;
    PERFORM private.grant_ranking_reward_coins_v1(sid,'family_monthly',f.rank,f.entity_id,c.user_id,'contributor_'||c.pos,f.score,amt);cnt:=cnt+1;
   END IF;
  END LOOP;
 END LOOP;
 END IF;
 UPDATE public.ranking_reward_settlements SET status='completed',reward_total=(SELECT coalesce(sum(reward_coins),0) FROM public.ranking_reward_payouts WHERE settlement_id=sid),completed_at=now() WHERE id=sid;
 RETURN jsonb_build_object('status','completed','idempotent',false,'settlement_id',sid,'payouts',cnt,'period_kind',terms->>'timing_mode','winner_limit',cfg.winner_limit,'minimum_source_score',cfg.minimum_source_score);
END $function$;
COMMIT;
