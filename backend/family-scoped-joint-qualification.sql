-- REVIEW ONLY. Scoped Family joint qualification capability + effective read parity, no proof, no admission or payout.
BEGIN;
DO $g$ DECLARE e text;r text;h text;BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 h:=md5(pg_get_functiondef('public.read_public_room_family_rewards_v1()'::regprocedure));
 IF (e,r,h) NOT IN (('staging','supaxsiylqysvzutwjrw','a855afab53afeee9aa9b6e78501a9a80'),('production','zspcgyhchaqpiyujyxqp','58f01e11c2c77418055f0aa7871ced3b'))
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.settle_family_monthly_rewards_v1(timestamptz)'::regprocedure)<>'dc60d9cc87ed41cd1628dc10038b3729'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.resolve_family_financial_period_terms_v1(timestamptz,timestamptz,jsonb,jsonb)'::regprocedure)<>'0d69c7cf33686fc422a6e97443158a13'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.protect_family_weekly_chain_rows_v1()'::regprocedure)<>'d6f9206546a7d12107e7f4ccfdb59353'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.owner_load_family_weekly_chain_held_v1()'::regprocedure)<>'eb26658faa71babab23da13fb28a1c77'
 OR md5(pg_get_functiondef('private.rank_reward_schedule_window_v1(text,timestamptz)'::regprocedure))<>'f6e3ddb4eb1fecbd2e2020d1887e11f8'
 OR md5(pg_get_functiondef('private.rank_reward_due_window_v1(text,timestamptz,timestamptz)'::regprocedure))<>'04fe80606ccd934718e2689861df5f79'
 OR md5(pg_get_functiondef('private.rank_reward_schedule_activation_qualified_v1()'::regprocedure))<>'e940c8258ba6d2d34223ff4b3af12c7d'
 OR md5(pg_get_functiondef('public.load_ranking_reward_config_v1()'::regprocedure))<>'1510a237c6255f63aa695d0d42cc3c23'
 OR EXISTS(SELECT 1 FROM private.family_reward_weekly_terms_held_v1 WHERE qualified OR admitted)
 THEN RAISE EXCEPTION 'Family scoped qualification preimage changed';END IF;
END $g$;
CREATE TABLE private.family_weekly_chain_qualification_v1(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),stage_verified_at timestamptz NOT NULL,stage_held_verified bool NOT NULL CHECK(stage_held_verified),financial_fixture_blob text NOT NULL CHECK(financial_fixture_blob='b27c3fb6d513197f9a5ea1470c404b3147a4e617'),chain_fixture_blob text NOT NULL CHECK(chain_fixture_blob='4879c6b63fee42d72758f6f5d2fbfc2ca49a0ffb'),public_native_parity_verified bool NOT NULL CHECK(public_native_parity_verified));
REVOKE ALL ON private.family_weekly_chain_qualification_v1 FROM PUBLIC,anon,authenticated,service_role;
ALTER TABLE private.family_weekly_chain_reservations_v1 ADD COLUMN admitted_at timestamptz,ADD COLUMN admitted_by uuid,ADD COLUMN admission_request_id uuid UNIQUE,ADD COLUMN admission_reason text,ADD COLUMN admission_evidence text,ADD CONSTRAINT family_chain_admission_fields_v1 CHECK((admitted_at IS NULL AND admitted_by IS NULL AND admission_request_id IS NULL AND admission_reason IS NULL AND admission_evidence IS NULL) OR (admitted_at IS NOT NULL AND admitted_by IS NOT NULL AND admission_request_id IS NOT NULL AND admission_reason IS NOT NULL AND admission_evidence IS NOT NULL AND cancelled_at IS NULL));
ALTER TABLE private.family_reward_weekly_terms_held_v1 DROP CONSTRAINT family_reward_weekly_terms_held_v1_qualified_check,DROP CONSTRAINT family_reward_weekly_terms_held_v1_admitted_check,ADD CONSTRAINT family_financial_admission_requires_qualification CHECK(NOT admitted OR qualified);
CREATE FUNCTION private.rank_reward_schedule_activation_qualified_for_program_v1(p_program text) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE e text;r text;admitted bool;ok bool;
BEGIN
 IF p_program IS DISTINCT FROM 'family_monthly' THEN RETURN private.rank_reward_schedule_activation_qualified_v1();END IF;
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 SELECT EXISTS(SELECT 1 FROM private.family_weekly_chain_reservations_v1 WHERE admitted_at IS NOT NULL AND cancelled_at IS NULL) OR EXISTS(SELECT 1 FROM private.family_reward_weekly_terms_held_v1 t WHERE t.admitted) INTO admitted;
 SELECT (e,r)=('production','zspcgyhchaqpiyujyxqp') AND EXISTS(SELECT 1 FROM private.family_weekly_chain_qualification_v1 WHERE singleton AND stage_held_verified AND public_native_parity_verified)
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.settle_family_monthly_rewards_v1(timestamptz)'::regprocedure)='dc60d9cc87ed41cd1628dc10038b3729'
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.read_public_room_family_rewards_v1()'::regprocedure)='20a02c00ab6632275c599002e4029f38'
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.load_ranking_reward_config_v1()'::regprocedure)='a10e7a03c5fca33093eed41bfe3057fa'
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.rank_reward_schedule_window_v1(text,timestamptz)'::regprocedure)='910100a1d056aff83d5f4d45c629c61f'
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.rank_reward_due_window_v1(text,timestamptz,timestamptz)'::regprocedure)='d6559cb9b390273e5721f68729ece0a0'
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.resolve_family_financial_period_terms_v1(timestamptz,timestamptz,jsonb,jsonb)'::regprocedure)='f3e7d3f84347ba29630a61310e3facfe'
 AND (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.read_family_effective_config_patch_v1()'::regprocedure)='1b6ee8a69ef90f156eb29393fe150e46' INTO ok;
 IF admitted AND NOT coalesce(ok,false) THEN RAISE EXCEPTION 'Admitted Family qualification changed; no legacy fallback';END IF;
 RETURN coalesce(ok,false);
END $f$;
REVOKE ALL ON FUNCTION private.rank_reward_schedule_activation_qualified_for_program_v1(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.rank_reward_schedule_window_v1(p_program text, p_observed timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare c public.ranking_reward_programs; r private.ranking_reward_schedule_revisions_v1; a timestamptz; b timestamptz;
begin
 if p_program is null or p_program not in('room_weekly','cp_weekly','family_monthly') or p_observed is null or not isfinite(p_observed) then raise exception 'RANK_PROGRAM_INVALID';end if;
 select * into c from public.ranking_reward_programs where program=p_program;
 if not found then return jsonb_build_object('managed',false,'state','program_missing');end if;
 select * into r from private.ranking_reward_schedule_revisions_v1 where program=p_program and cancelled_at is null and admitted_at is not null and private.rank_reward_schedule_activation_qualified_for_program_v1(p_program) and effective_from<=p_observed order by effective_from desc limit 1;
 if not found then
  select w.period_start,w.period_end into a,b from private.rank_reward_legacy_window_v1(c.period_kind,p_observed) w;
  return jsonb_build_object('managed',false,'state','legacy','mode',c.period_kind,'revision','0','period_start',a,'period_end',b);
 end if;
 select w.period_start,w.period_end into a,b from private.rank_reward_planned_window_v1(r.mode,r.effective_from,r.custom_end,p_observed) w;
 if not found then return jsonb_build_object('managed',true,'state','held_no_next_schedule','mode',r.mode,'revision',r.revision::text);end if;
 return jsonb_build_object('managed',true,'state','scheduled','mode',r.mode,'revision',r.revision::text,'period_start',a,'period_end',b);
end
$function$
;
CREATE OR REPLACE FUNCTION private.rank_reward_due_window_v1(p_program text, p_requested_start timestamp with time zone, p_observed timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare r private.ranking_reward_schedule_revisions_v1; restart private.ranking_reward_schedule_revisions_v1; cursor_at timestamptz; e timestamptz; a timestamptz; mode text; rev text; w jsonb; state text; i int;
begin
 select * into r from private.ranking_reward_schedule_revisions_v1 where program=p_program and cancelled_at is null and admitted_at is not null and private.rank_reward_schedule_activation_qualified_for_program_v1(p_program) and effective_from<=p_observed order by effective_from limit 1;
 if not found then return jsonb_build_object('managed',false,'state','legacy');end if;
 cursor_at:=r.legacy_anchor_start;
 if p_requested_start is not null and p_requested_start<cursor_at then raise exception 'RANK_HISTORICAL_REPLAY_HELD';end if;
 for i in 1..800 loop
  if cursor_at<r.effective_from then
   select x.period_start,x.period_end into a,e from private.rank_reward_legacy_window_v1(r.legacy_kind,cursor_at) x;mode:=r.legacy_kind;rev:='0';
   if e>r.effective_from then raise exception 'RANK_LEGACY_WINDOW_OVERLAPS_CUTOVER';end if;
  else
   w:=private.rank_reward_schedule_window_v1(p_program,cursor_at);a:=(w->>'period_start')::timestamptz;e:=(w->>'period_end')::timestamptz;mode:=w->>'mode';rev:=w->>'revision';
   if a is null or e is null then
    select * into restart from private.ranking_reward_schedule_revisions_v1 x where x.program=p_program and x.cancelled_at is null and x.admitted_at is not null and private.rank_reward_schedule_activation_qualified_for_program_v1(p_program) and x.resume_after_hold and x.effective_from>cursor_at and x.effective_from<=p_observed order by x.effective_from limit 1;
    if not found then return jsonb_build_object('managed',true,'state','held_no_next_schedule');end if;
    if restart.predecessor_start is distinct from cursor_at or private.rank_reward_window_status_v1(p_program,cursor_at,restart.effective_from) is not null then raise exception 'RANK_HELD_GAP_RECONCILIATION_REQUIRED';end if;
    if p_requested_start is not null and p_requested_start<restart.effective_from then raise exception 'RANK_NO_REWARD_DURING_HELD_GAP';end if;
    cursor_at:=restart.effective_from;continue;
   end if;
   if exists(select 1 from private.ranking_reward_schedule_revisions_v1 x where x.program=p_program and x.cancelled_at is null and x.admitted_at is not null and private.rank_reward_schedule_activation_qualified_for_program_v1(p_program) and x.effective_from>a and x.effective_from<e) then raise exception 'RANK_PLANNED_OVERLAP';end if;
  end if;
  if a is distinct from cursor_at or e<=a then raise exception 'RANK_WINDOW_NOT_CONTIGUOUS';end if;
  if p_requested_start is not null and p_requested_start<a then raise exception 'RANK_REQUESTED_START_NOT_BOUNDARY';end if;
  if e>p_observed then
   if p_requested_start is not null then raise exception 'RANK_PERIOD_NOT_CLOSED';end if;
   return jsonb_build_object('managed',true,'state','not_due','current_start',a,'current_end',e);
  end if;
  state:=private.rank_reward_window_status_v1(p_program,a,e);
  if p_requested_start=a or (p_requested_start is null and state is distinct from 'completed') then
   return jsonb_build_object('managed',true,'state','due','mode',mode,'revision',rev,'period_start',a,'period_end',e,'already_completed',coalesce(state='completed',false));
  end if;
  if state is distinct from 'completed' then raise exception 'RANK_EARLIER_WINDOW_NOT_COMPLETED';end if;
  cursor_at:=e;
 end loop;
 raise exception 'RANK_BACKLOG_REQUIRES_REVIEW';
end
$function$
;
CREATE OR REPLACE FUNCTION private.resolve_family_financial_period_terms_v1(ps timestamptz,pe timestamptz,w jsonb,existing jsonb DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO '' AS $f$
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
  IF NOT t.qualified OR NOT t.admitted OR (to_jsonb(t)-'qualified'-'admitted')<>v.future_terms OR private.rank_reward_schedule_activation_qualified_for_program_v1('family_monthly') IS DISTINCT FROM true THEN RAISE EXCEPTION 'Family future financial terms held';END IF;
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
END $f$;;
CREATE FUNCTION public.read_family_effective_config_patch_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE w jsonb;terms jsonb;p jsonb;sh jsonb;
BEGIN
 w:=private.rank_reward_schedule_window_v1('family_monthly',statement_timestamp());
 IF w->>'state' IS DISTINCT FROM 'scheduled' OR w->>'mode' NOT IN('custom','weekly') THEN
  IF EXISTS(SELECT 1 FROM private.family_weekly_chain_reservations_v1 WHERE admitted_at IS NOT NULL AND cancelled_at IS NULL) THEN RETURN jsonb_build_object('program',jsonb_build_object('policy_read_only',true));END IF;RETURN NULL;
 END IF;
 terms:=private.resolve_family_financial_period_terms_v1((w->>'period_start')::timestamptz,(w->>'period_end')::timestamptz,w,NULL);p:=terms->'program';
 SELECT jsonb_agg(jsonb_build_object('rank',(x->>'rank')::int,'share_basis_points',(x->>'share_basis_points')::int) ORDER BY (x->>'rank')::int) INTO sh FROM jsonb_array_elements(terms->'rank_shares')x;
 RETURN jsonb_build_object('program',jsonb_build_object('period_kind',p->>'period_kind','minimum_source_score',(p->>'minimum_source_score')::bigint,'winner_limit',(p->>'winner_limit')::int,'return_basis_points',(p->>'return_basis_points')::int,'policy_read_only',true),'shares',sh);
END $f$;
REVOKE ALL ON FUNCTION public.read_family_effective_config_patch_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.read_family_effective_config_patch_v1() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.load_ranking_reward_config_v1() RETURNS jsonb LANGUAGE sql STABLE SET search_path TO '' AS $function$
WITH f AS (SELECT public.read_family_effective_config_patch_v1() x)
SELECT jsonb_build_object(
 'programs',(SELECT jsonb_agg(to_jsonb(p)||CASE WHEN p.program='room_weekly' THEN jsonb_build_object('calculation_mode','completed_milestone','extension_step_coins',100000000) WHEN p.program='family_monthly' THEN coalesce(f.x->'program','{}'::jsonb) ELSE '{}'::jsonb END ORDER BY program) FROM public.ranking_reward_programs p),
 'family_rank_shares',coalesce(f.x->'shares',(SELECT jsonb_agg(to_jsonb(s) ORDER BY rank) FROM public.family_monthly_rank_shares s WHERE s.rank<=coalesce((SELECT winner_limit FROM public.ranking_reward_programs WHERE program='family_monthly'),10))))
FROM f
$function$;
DO $replace$ DECLARE e text;BEGIN
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF e='staging' THEN EXECUTE $stage$CREATE OR REPLACE FUNCTION public.read_public_room_family_rewards_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e text;r text;p text;c public.ranking_reward_programs%rowtype;w jsonb;t timestamptz:=statement_timestamp();slabs jsonb;shares jsonb;detail jsonb;result jsonb:='{}'::jsonb;max_tier bigint;extension jsonb;terms jsonb;
begin
 select environment,project_ref into strict e,r from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,r) is distinct from ('staging'::text,'supaxsiylqysvzutwjrw'::text) then raise exception 'ENVIRONMENT_MISMATCH';end if;
 foreach p in array array['room_weekly','family_monthly'] loop
  select * into strict c from public.ranking_reward_programs where program=p;
  w:=private.rank_reward_schedule_window_v1(p,t);
  if w->>'state' not in ('legacy','scheduled','held_no_next_schedule') then raise exception 'CURRENT_WINDOW_UNAVAILABLE';end if;
  if c.active is not true or w->>'state'='held_no_next_schedule' then
   detail:=jsonb_build_object('state',case when c.active is not true then 'off' else 'held' end,'mode',w->>'mode');
  else
   terms:=null;
   if p='family_monthly' and w->>'state'='scheduled' and w->>'mode' in('custom','weekly') then
    terms:=private.resolve_family_financial_period_terms_v1((w->>'period_start')::timestamptz,(w->>'period_end')::timestamptz,w,NULL);
    c:=jsonb_populate_record(NULL::public.ranking_reward_programs,terms->'program');
   end if;
   if c.basis_mode is distinct from 'coins' or c.reward_mode is distinct from 'percentage' or c.minimum_source_score is null or c.minimum_source_score<0 or c.winner_limit is null or c.winner_limit not between 0 and 100 or c.return_basis_points is null or c.return_basis_points not between 0 and 10000 then raise exception 'CURRENT_REWARD_MODE_UNSUPPORTED';end if;
   select coalesce(jsonb_agg(jsonb_build_object('threshold',s.min_sending::text,'bps',s.reward_basis_points,'reward_coins',case when p='room_weekly' then private.room_contribution_milestone_coins_v1(s.min_sending)::text else null end) order by s.min_sending),'[]'::jsonb),max(s.min_sending)
    into slabs,max_tier from public.ranking_reward_slabs s where s.program=p and s.active;
   if terms is not null then select coalesce(jsonb_agg(jsonb_build_object('threshold',x->>'min_sending','bps',(x->>'reward_basis_points')::integer,'reward_coins',null) order by (x->>'min_sending')::bigint),'[]'::jsonb) into slabs from jsonb_array_elements(terms->'slabs')x;end if;
   if jsonb_array_length(slabs)>100 or exists(select 1 from public.ranking_reward_slabs s where s.program=p and s.active and (s.min_sending<=0 or s.min_sending>9000000000000000 or s.reward_basis_points not between 0 and 10000)) then raise exception 'CURRENT_REWARD_TIER_UNSUPPORTED';end if;
   shares:='[]'::jsonb;extension:=null;
   if p='room_weekly' then
    -- Amounts come from the actual canonical helper, not public arithmetic.
    -- Existing production completed milestone extension is 100M; show exact examples from helper.
    if max_tier is null or max_tier>8999999900000000 then raise exception 'ROOM_REWARD_TIERS_UNAVAILABLE';end if;
    extension:=jsonb_build_object('step_coins','100000000','examples',jsonb_build_array(
      jsonb_build_object('score',(max_tier+50000000)::text,'reward',private.room_contribution_milestone_coins_v1(max_tier+50000000)::text),
      jsonb_build_object('score',(max_tier+100000000)::text,'reward',private.room_contribution_milestone_coins_v1(max_tier+100000000)::text)));
   else
    if c.winner_limit<1 then raise exception 'FAMILY_WINNER_LIMIT_UNSUPPORTED';end if;
    select coalesce(jsonb_agg(jsonb_build_object('rank',rank,'bps',share_basis_points) order by rank),'[]'::jsonb) into shares
      from public.family_monthly_rank_shares where rank<=c.winner_limit;
    if terms is not null then select coalesce(jsonb_agg(jsonb_build_object('rank',(x->>'rank')::int,'bps',(x->>'share_basis_points')::int) order by (x->>'rank')::int),'[]'::jsonb) into shares from jsonb_array_elements(terms->'rank_shares')x where (x->>'rank')::int<=c.winner_limit;end if;
    if jsonb_array_length(shares)<>c.winner_limit or exists(select 1 from public.family_monthly_rank_shares where rank<=c.winner_limit and (rank<1 or share_basis_points not between 0 and 10000)) then raise exception 'FAMILY_RANK_SHARE_UNAVAILABLE';end if;
   end if;
   detail:=jsonb_build_object('state','active','mode',w->>'mode','period_start',w->'period_start','period_end',w->'period_end',
   'timing_revision',w->>'revision','min_score',c.minimum_source_score::text,'winner_limit',c.winner_limit,'base_bps',c.return_basis_points,
   'tiers',slabs,'rank_shares',shares,'extension',extension,'calculation',case when p='room_weekly' then 'completed_milestone' else 'top_rank_shared_pool' end);
  end if;
  result:=result||jsonb_build_object(p,detail);
 end loop;
 return jsonb_build_object('schema',1,'environment',e,'observed_at',t,'programs',result);
end $function$
$stage$;ELSE EXECUTE $prod$CREATE OR REPLACE FUNCTION public.read_public_room_family_rewards_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e text;r text;p text;c public.ranking_reward_programs%rowtype;w jsonb;t timestamptz:=statement_timestamp();slabs jsonb;shares jsonb;detail jsonb;result jsonb:='{}'::jsonb;max_tier bigint;extension jsonb;terms jsonb;
begin
 select environment,project_ref into strict e,r from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,r) is distinct from ('production'::text,'zspcgyhchaqpiyujyxqp'::text) then raise exception 'ENVIRONMENT_MISMATCH';end if;
 foreach p in array array['room_weekly','family_monthly'] loop
  select * into strict c from public.ranking_reward_programs where program=p;
  w:=private.rank_reward_schedule_window_v1(p,t);
  if w->>'state' not in ('legacy','scheduled','held_no_next_schedule') then raise exception 'CURRENT_WINDOW_UNAVAILABLE';end if;
  if c.active is not true or w->>'state'='held_no_next_schedule' then
   detail:=jsonb_build_object('state',case when c.active is not true then 'off' else 'held' end,'mode',w->>'mode');
  else
   terms:=null;
   if p='family_monthly' and w->>'state'='scheduled' and w->>'mode' in('custom','weekly') then
    terms:=private.resolve_family_financial_period_terms_v1((w->>'period_start')::timestamptz,(w->>'period_end')::timestamptz,w,NULL);
    c:=jsonb_populate_record(NULL::public.ranking_reward_programs,terms->'program');
   end if;
   if c.basis_mode is distinct from 'coins' or c.reward_mode is distinct from 'percentage' or c.minimum_source_score is null or c.minimum_source_score<0 or c.winner_limit is null or c.winner_limit not between 0 and 100 or c.return_basis_points is null or c.return_basis_points not between 0 and 10000 then raise exception 'CURRENT_REWARD_MODE_UNSUPPORTED';end if;
   select coalesce(jsonb_agg(jsonb_build_object('threshold',s.min_sending::text,'bps',s.reward_basis_points,'reward_coins',case when p='room_weekly' then private.room_contribution_milestone_coins_v1(s.min_sending)::text else null end) order by s.min_sending),'[]'::jsonb),max(s.min_sending)
    into slabs,max_tier from public.ranking_reward_slabs s where s.program=p and s.active;
   if terms is not null then select coalesce(jsonb_agg(jsonb_build_object('threshold',x->>'min_sending','bps',(x->>'reward_basis_points')::integer,'reward_coins',null) order by (x->>'min_sending')::bigint),'[]'::jsonb) into slabs from jsonb_array_elements(terms->'slabs')x;end if;
   if jsonb_array_length(slabs)>100 or exists(select 1 from public.ranking_reward_slabs s where s.program=p and s.active and (s.min_sending<=0 or s.min_sending>9000000000000000 or s.reward_basis_points not between 0 and 10000)) then raise exception 'CURRENT_REWARD_TIER_UNSUPPORTED';end if;
   shares:='[]'::jsonb;extension:=null;
   if p='room_weekly' then
    -- Amounts come from the actual canonical helper, not public arithmetic.
    -- Existing production completed milestone extension is 100M; show exact examples from helper.
    if max_tier is null or max_tier>8999999900000000 then raise exception 'ROOM_REWARD_TIERS_UNAVAILABLE';end if;
    extension:=jsonb_build_object('step_coins','100000000','examples',jsonb_build_array(
      jsonb_build_object('score',(max_tier+50000000)::text,'reward',private.room_contribution_milestone_coins_v1(max_tier+50000000)::text),
      jsonb_build_object('score',(max_tier+100000000)::text,'reward',private.room_contribution_milestone_coins_v1(max_tier+100000000)::text)));
   else
    if c.winner_limit<1 then raise exception 'FAMILY_WINNER_LIMIT_UNSUPPORTED';end if;
    select coalesce(jsonb_agg(jsonb_build_object('rank',rank,'bps',share_basis_points) order by rank),'[]'::jsonb) into shares
      from public.family_monthly_rank_shares where rank<=c.winner_limit;
    if terms is not null then select coalesce(jsonb_agg(jsonb_build_object('rank',(x->>'rank')::int,'bps',(x->>'share_basis_points')::int) order by (x->>'rank')::int),'[]'::jsonb) into shares from jsonb_array_elements(terms->'rank_shares')x where (x->>'rank')::int<=c.winner_limit;end if;
    if jsonb_array_length(shares)<>c.winner_limit or exists(select 1 from public.family_monthly_rank_shares where rank<=c.winner_limit and (rank<1 or share_basis_points not between 0 and 10000)) then raise exception 'FAMILY_RANK_SHARE_UNAVAILABLE';end if;
   end if;
   detail:=jsonb_build_object('state','active','mode',w->>'mode','period_start',w->'period_start','period_end',w->'period_end',
   'timing_revision',w->>'revision','min_score',c.minimum_source_score::text,'winner_limit',c.winner_limit,'base_bps',c.return_basis_points,
   'tiers',slabs,'rank_shares',shares,'extension',extension,'calculation',case when p='room_weekly' then 'completed_milestone' else 'top_rank_shared_pool' end);
  end if;
  result:=result||jsonb_build_object(p,detail);
 end loop;
 return jsonb_build_object('schema',1,'environment',e,'observed_at',t,'programs',result);
end $function$
$prod$;END IF;
END $replace$;
CREATE OR REPLACE FUNCTION private.protect_family_weekly_chain_rows_v1() RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $f$
DECLARE c private.family_weekly_chain_reservations_v1%rowtype;expected uuid;
BEGIN
 IF OLD.program='family_monthly' THEN
  SELECT * INTO c FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL AND OLD.revision IN(stub_revision,weekly_revision);
  IF FOUND THEN
   expected:=md5('family-chain-admit:'||c.admission_request_id::text||':'||OLD.revision::text)::uuid;
   IF TG_OP<>'UPDATE' OR c.admitted_at IS NULL OR OLD.admitted_at IS NOT NULL OR NEW.admitted_at IS DISTINCT FROM c.admitted_at OR NEW.admitted_by IS DISTINCT FROM c.admitted_by OR NEW.admission_evidence IS DISTINCT FROM c.admission_evidence OR NEW.admission_request_id IS DISTINCT FROM expected OR (to_jsonb(NEW)-ARRAY['admitted_at','admitted_by','admission_evidence','admission_request_id']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['admitted_at','admitted_by','admission_evidence','admission_request_id']) THEN RAISE EXCEPTION 'Use protected joint Family chain admission; individual mutation prohibited';END IF;
  END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD;END IF;RETURN NEW;
END $f$;
CREATE OR REPLACE FUNCTION public.owner_load_family_weekly_chain_held_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_family_weekly_chain_founder_v1();e text;x private.family_weekly_chain_reservations_v1%rowtype;terms private.family_reward_weekly_terms_held_v1%rowtype;latest bigint;ok boolean;
BEGIN
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 SELECT * INTO STRICT terms FROM private.family_reward_weekly_terms_held_v1 WHERE singleton;
 SELECT coalesce(max(revision),0) INTO latest FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly';
 SELECT * INTO x FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL;
 IF x.request_id IS NULL THEN RETURN jsonb_build_object('schema',1,'environment',e,'state','not_reserved','latest_revision',latest::text,'stub_from',terms.stub_from,'stub_end',terms.stub_end,'weekly_from',terms.weekly_from,'reserved',false,'qualified',false,'admitted',false,'posted',false);END IF;
 SELECT count(*)=2 AND coalesce(bool_and(cancelled_at IS NULL AND admitted_at IS NOT DISTINCT FROM x.admitted_at AND ((revision=x.stub_revision AND mode='custom' AND effective_from=terms.stub_from AND custom_end=terms.stub_end) OR (revision=x.weekly_revision AND mode='weekly' AND effective_from=terms.weekly_from AND custom_end IS NULL))),false) INTO ok FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND revision IN(x.stub_revision,x.weekly_revision);
 IF NOT ok THEN RAISE EXCEPTION 'Family chain readback inconsistent';END IF;
 RETURN jsonb_build_object('schema',1,'environment',e,'state',CASE WHEN x.admitted_at IS NULL THEN 'held_reserved_chain' ELSE 'admitted_chain' END,'latest_revision',latest::text,'stub_revision',x.stub_revision::text,'weekly_revision',x.weekly_revision::text,'stub_from',terms.stub_from,'stub_end',terms.stub_end,'weekly_from',terms.weekly_from,'reserved',true,'qualified',x.admitted_at IS NOT NULL,'admitted',x.admitted_at IS NOT NULL,'posted',false);
END $f$;
CREATE FUNCTION private.protect_family_admitted_financial_config_v1() RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $f$
DECLARE relevant bool;BEGIN
 IF TG_TABLE_NAME='family_monthly_rank_shares' THEN relevant:=true;
 ELSE relevant:=(TG_OP<>'INSERT' AND OLD.program='family_monthly') OR (TG_OP<>'DELETE' AND NEW.program='family_monthly');END IF;
 IF relevant AND EXISTS(SELECT 1 FROM private.family_weekly_chain_reservations_v1 WHERE admitted_at IS NOT NULL AND cancelled_at IS NULL) THEN
  IF TG_TABLE_NAME<>'ranking_reward_programs' OR TG_OP<>'UPDATE' OR (to_jsonb(NEW)-ARRAY['active','updated_at','updated_by']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['active','updated_at','updated_by']) THEN RAISE EXCEPTION 'Use protected next-period Family terms; admitted financial policy immutable';END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD;END IF;RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION private.protect_family_admitted_financial_config_v1() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER protect_family_admitted_program BEFORE INSERT OR UPDATE OR DELETE ON public.ranking_reward_programs FOR EACH ROW EXECUTE FUNCTION private.protect_family_admitted_financial_config_v1();
CREATE TRIGGER protect_family_admitted_slabs BEFORE INSERT OR UPDATE OR DELETE ON public.ranking_reward_slabs FOR EACH ROW EXECUTE FUNCTION private.protect_family_admitted_financial_config_v1();
CREATE TRIGGER protect_family_admitted_shares BEFORE INSERT OR UPDATE OR DELETE ON public.family_monthly_rank_shares FOR EACH ROW EXECUTE FUNCTION private.protect_family_admitted_financial_config_v1();

CREATE FUNCTION public.owner_admit_family_weekly_chain_v1(p_expected_weekly_revision bigint,p_reason text,p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_family_weekly_chain_founder_v1();e text;c private.family_weekly_chain_reservations_v1%rowtype;terms private.family_reward_weekly_terms_held_v1%rowtype;v private.family_financial_period_plan_held_v1%rowtype;proof private.family_weekly_chain_qualification_v1%rowtype;w jsonb;n timestamptz:=statement_timestamp();id1 uuid;id2 uuid;k uuid;cnt int;ev text;
BEGIN
 SELECT environment INTO STRICT e FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF e<>'production' OR p_request_id IS NULL OR p_expected_weekly_revision IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 8 AND 200 THEN RAISE EXCEPTION 'Production Founder joint Family admission only';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-program:family_monthly',0));
 SELECT * INTO c FROM private.family_weekly_chain_reservations_v1 WHERE admission_request_id=p_request_id;
 IF FOUND THEN IF c.admitted_by IS DISTINCT FROM a OR c.weekly_revision<>p_expected_weekly_revision OR c.admission_reason<>btrim(p_reason) THEN RAISE EXCEPTION 'Family admission replay conflict';END IF;RETURN public.owner_load_family_weekly_chain_held_v1();END IF;
 SELECT * INTO STRICT c FROM private.family_weekly_chain_reservations_v1 WHERE cancelled_at IS NULL FOR UPDATE;
 SELECT * INTO proof FROM private.family_weekly_chain_qualification_v1 WHERE singleton;
 IF c.weekly_revision<>p_expected_weekly_revision OR c.admitted_at IS NOT NULL OR proof.singleton IS NOT TRUE OR proof.stage_verified_at>n OR proof.stage_verified_at<n-interval '7 days' OR private.rank_reward_schedule_activation_qualified_for_program_v1('family_monthly') IS DISTINCT FROM true OR private.rank_reward_scheduler_ready_v1('family_monthly') IS DISTINCT FROM true THEN RAISE EXCEPTION 'Family exact qualification or scheduler unavailable';END IF;
 SELECT * INTO STRICT terms FROM private.family_reward_weekly_terms_held_v1 WHERE singleton FOR UPDATE;
 SELECT * INTO STRICT v FROM private.family_financial_period_plan_held_v1 WHERE singleton;
 IF terms.admitted OR terms.qualified OR terms.stub_from<=n OR (to_jsonb(terms)-'qualified'-'admitted')<>v.future_terms OR NOT EXISTS(SELECT 1 FROM public.ranking_reward_programs p WHERE program='family_monthly' AND to_jsonb(p)=v.legacy_program) OR (SELECT jsonb_agg(to_jsonb(s) ORDER BY min_sending) FROM public.ranking_reward_slabs s WHERE s.program='family_monthly' AND active) IS DISTINCT FROM v.legacy_slabs OR (SELECT jsonb_agg(to_jsonb(s) ORDER BY rank) FROM public.family_monthly_rank_shares s WHERE rank<=10) IS DISTINCT FROM v.legacy_shares THEN RAISE EXCEPTION 'Family frozen predecessor or terms changed';END IF;
 IF NOT EXISTS(SELECT 1 FROM private.rank_reward_threshold_draft_revisions_v1 WHERE program='family_monthly' AND revision=terms.threshold_draft_revision AND thresholds=terms.threshold_bands AND revision=(SELECT max(revision) FROM private.rank_reward_threshold_draft_revisions_v1 WHERE program='family_monthly')) THEN RAISE EXCEPTION 'Family threshold draft changed';END IF;
 IF (SELECT count(*) FROM private.ranking_reward_schedule_revisions_v1 WHERE program='family_monthly' AND cancelled_at IS NULL AND admitted_at IS NULL AND ((revision=c.stub_revision AND mode='custom' AND effective_from=terms.stub_from AND custom_end=terms.stub_end) OR (revision=c.weekly_revision AND mode='weekly' AND effective_from=terms.weekly_from AND custom_end IS NULL)))<>2 OR EXISTS(SELECT 1 FROM public.ranking_reward_settlements WHERE program='family_monthly' AND period_end>terms.stub_from) OR EXISTS(SELECT 1 FROM public.ranking_reward_settlements s JOIN public.ranking_reward_payouts p ON p.settlement_id=s.id WHERE s.program='family_monthly' AND s.status='processing') THEN RAISE EXCEPTION 'Family chain or settlement overlap';END IF;
 w:=private.rank_reward_schedule_window_v1('family_monthly',terms.stub_from-interval '1 microsecond');
 IF w->>'state'<>'legacy' OR w->>'mode'<>'monthly' OR (w->>'period_end')::timestamptz<>terms.stub_from THEN RAISE EXCEPTION 'Legacy monthly boundary changed';END IF;
 id1:=md5('family-chain-admit:'||p_request_id::text||':'||c.stub_revision::text)::uuid;id2:=md5('family-chain-admit:'||p_request_id::text||':'||c.weekly_revision::text)::uuid;
 FOR k IN SELECT unnest(ARRAY[p_request_id,id1,id2]) ORDER BY 1 LOOP PERFORM pg_advisory_xact_lock(hashtextextended('rank-reward-plan-request:'||k::text,0));END LOOP;
 IF EXISTS(SELECT 1 FROM private.ranking_reward_schedule_revisions_v1 WHERE request_id=ANY(ARRAY[p_request_id,id1,id2]) OR cancel_request_id=ANY(ARRAY[p_request_id,id1,id2]) OR admission_request_id=ANY(ARRAY[p_request_id,id1,id2])) THEN RAISE EXCEPTION 'Family admission request collision';END IF;
 ev:='Verified scoped contiguous Family financial plan; Founder reason: '||btrim(p_reason);
 UPDATE private.family_weekly_chain_reservations_v1 SET admitted_at=n,admitted_by=a,admission_request_id=p_request_id,admission_reason=btrim(p_reason),admission_evidence=ev WHERE request_id=c.request_id;
 UPDATE private.family_reward_weekly_terms_held_v1 SET qualified=true,admitted=true WHERE singleton;
 UPDATE private.ranking_reward_schedule_revisions_v1 SET admitted_at=n,admitted_by=a,admission_evidence=ev,admission_request_id=CASE WHEN revision=c.stub_revision THEN id1 ELSE id2 END WHERE program='family_monthly' AND revision IN(c.stub_revision,c.weekly_revision) AND admitted_at IS NULL AND cancelled_at IS NULL;
 GET DIAGNOSTICS cnt=ROW_COUNT;IF cnt<>2 THEN RAISE EXCEPTION 'Atomic Family joint admission failed';END IF;
 RETURN public.owner_load_family_weekly_chain_held_v1();
END $f$;
REVOKE ALL ON FUNCTION public.owner_admit_family_weekly_chain_v1(bigint,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_admit_family_weekly_chain_v1(bigint,text,uuid) TO authenticated;
COMMIT;
