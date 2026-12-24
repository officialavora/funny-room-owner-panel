-- REVIEW ONLY. Canonical authenticated app Agency weekly projection and extra qualification gate; no admission.
BEGIN;
DO $g$ BEGIN
 IF md5(pg_get_functiondef('public.load_ranking_event_rewards_v1(text,text)'::regprocedure))<>'c36069b3ba5206e756940e632302b4bc' OR md5(pg_get_functiondef('public.owner_admit_agency_weekly_top10_v1(bigint,bigint,text,uuid)'::regprocedure))<>'a5a00a98779491b53fbb3caec81a75c8' OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.settle_agency_week_v2(timestamptz,timestamptz)'::regprocedure)<>'69e9bdef02f5970941c1f4eb74812392' OR EXISTS(SELECT 1 FROM private.agency_weekly_top10_qualification_v1) OR EXISTS(SELECT 1 FROM private.agency_weekly_top10_plan_held_v1 WHERE qualified OR admitted) THEN RAISE EXCEPTION 'Agency native read qualification preimage changed';END IF;
END $g$;
CREATE OR REPLACE FUNCTION public.load_ranking_event_rewards_v1(p_category text, p_period text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r private.ranking_event_reward_catalog_v1%rowtype;is_owner boolean;sw private.agency_weekly_switch_v2%rowtype;plan private.agency_weekly_top10_plan_held_v1%rowtype;t timestamptz:=statement_timestamp();st timestamptz;en timestamptz;agency_meta jsonb:='{}';begin
 if auth.uid() is null then raise exception using errcode='28000',message='Authentication required';end if;
 if p_category not in ('room','wealth','charm','lucky','recharge','games','family','agency','pk','bd') or p_period not in ('daily','weekly','monthly') or p_category is null or p_period is null then raise exception using errcode='22023',message='Unsupported category or period';end if;
 is_owner:=private.is_founder(auth.uid());
 select * into r from private.ranking_event_reward_catalog_v1 where category=p_category and period=p_period;
 if p_category='agency' and p_period='weekly' then
  select * into sw from private.agency_weekly_switch_v2 where singleton;
  select * into plan from private.agency_weekly_top10_plan_held_v1 where singleton;
  st:=date_trunc('week',t at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh';en:=st+interval '7 days';
  r:=private.resolve_agency_week_catalogue_held_v1(st,r,NULL);
  if not is_owner and (not coalesce(sw.enabled,false) or sw.tracking_from is null or sw.tracking_from>=en) then r.published:=false;end if;
  agency_meta:=jsonb_build_object('policy_observed_at',t,'policy_period_start',st,'policy_period_end',en,'policy_read_only',coalesce(plan.admitted,false),'policy_enabled',coalesce(sw.enabled,false));
 end if;
 if p_category in ('bd','pk') and not is_owner and not coalesce(r.published,false) then
  r.version:=null;
  r.minimum_source_score:=null;
  r.updated_at:=null;
 end if;
 return jsonb_build_object('actor_id',auth.uid(),'category',p_category,'period',p_period,'version',coalesce(r.version,0)::text,'minimum_source_score',coalesce(r.minimum_source_score,0)::text,'published',coalesce(r.published,false),'owner',is_owner,'coin_policy_source',case when p_category in ('room','family','recharge') then 'existing_policy' else 'catalogue' end,'settlement_mode','manual_canonical','rewards',case when r.published or is_owner then coalesce(r.rewards,'[]'::jsonb) else '[]'::jsonb end,'updated_at',r.updated_at)||agency_meta;
end $function$
;
ALTER TABLE private.agency_weekly_top10_qualification_v1 ADD COLUMN native_reader_verified boolean NOT NULL DEFAULT false, ADD COLUMN native_reader_body_md5 text,ADD CONSTRAINT agency_native_reader_proof_v1 CHECK((NOT native_reader_verified AND native_reader_body_md5 IS NULL) OR (native_reader_verified AND native_reader_body_md5='55a7ecc49fc06d3056c01243e760395f'));
CREATE OR REPLACE FUNCTION public.owner_admit_agency_weekly_top10_v1(p_expected_plan_version bigint, p_expected_switch_version bigint, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();sid text:=auth.jwt()->>'session_id';x private.agency_weekly_top10_plan_held_v1%rowtype;q private.agency_weekly_top10_qualification_v1%rowtype;c private.ranking_event_reward_catalog_v1%rowtype;sw private.agency_weekly_switch_v2%rowtype;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='production' AND project_ref='zspcgyhchaqpiyujyxqp') OR a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM 'https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1' OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'Production Founder admission only' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'Active Founder session required' USING ERRCODE='42501';END IF;
 IF p_request_id IS NULL OR p_expected_plan_version IS DISTINCT FROM 2 OR p_expected_switch_version IS DISTINCT FROM 3 OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 8 AND 250 THEN RAISE EXCEPTION 'Exact approved next-period plan and audit reason required';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('agency-weekly-runner-v2',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('event-reward-catalogue:agency:weekly',0));
 SELECT * INTO STRICT x FROM private.agency_weekly_top10_plan_held_v1 WHERE singleton FOR UPDATE;
 SELECT * INTO q FROM private.agency_weekly_top10_qualification_v1 WHERE singleton FOR UPDATE;
 IF q.admission_request_id=p_request_id AND x.admitted AND q.admitted_by=a AND q.reason=btrim(p_reason) THEN RETURN jsonb_build_object('status','admitted','effective_from',x.effective_from,'posted',false,'idempotent',true);END IF;
 IF x.admitted OR x.qualified OR q.singleton IS NOT TRUE OR q.admission_request_id IS NOT NULL OR NOT q.stage_held_verified OR NOT q.production_current_public_verified OR NOT q.native_reader_verified OR q.native_reader_body_md5 IS DISTINCT FROM '55a7ecc49fc06d3056c01243e760395f' OR q.stage_verified_at>statement_timestamp() OR q.stage_verified_at<statement_timestamp()-interval '7 days' THEN RAISE EXCEPTION 'Verified qualification receipt missing or superseded';END IF;
 SELECT * INTO STRICT c FROM private.ranking_event_reward_catalog_v1 WHERE category='agency' AND period='weekly' FOR SHARE;
 SELECT * INTO STRICT sw FROM private.agency_weekly_switch_v2 WHERE singleton FOR SHARE;
 IF x.effective_from IS DISTINCT FROM '2026-12-27T21:00:00Z'::timestamptz OR x.effective_from<=statement_timestamp() OR to_jsonb(c)<>x.predecessor OR c.version<>1 OR NOT c.published OR NOT sw.enabled OR sw.version<>p_expected_switch_version OR sw.tracking_from IS DISTINCT FROM '2026-12-20T21:00:00Z'::timestamptz OR x.successor->>'published'<>'true' OR x.successor->>'version'<>'2' THEN RAISE EXCEPTION 'Agency predecessor or boundary changed';END IF;
 IF (SELECT md5(prosrc) FROM pg_proc WHERE oid='private.settle_agency_week_v2(timestamptz,timestamptz)'::regprocedure)<>'69e9bdef02f5970941c1f4eb74812392' OR md5(pg_get_functiondef('private.run_agency_weekly_rewards_v2()'::regprocedure))<>'28a6becea1219fe5df3214e6a77dcc1b' OR md5(pg_get_functiondef('private.resolve_agency_week_catalogue_held_v1(timestamptz,private.ranking_event_reward_catalog_v1,jsonb)'::regprocedure))<>'8fbbf5901ffbab277c5ea7f31e1b8373' OR md5(pg_get_functiondef('private.agency_sending_scores_v2(timestamptz,timestamptz)'::regprocedure))<>'6b6eed974f0d2de287573457b84fd04e' OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.load_public_agency_weekly_policy_v1()'::regprocedure)<>'532d172fae81a7c6293a1844824c3f99' OR (SELECT md5(prosrc) FROM pg_proc WHERE oid='public.load_ranking_event_rewards_v1(text,text)'::regprocedure)<>'55a7ecc49fc06d3056c01243e760395f' THEN RAISE EXCEPTION 'Agency reviewed runtime changed';END IF;
 IF EXISTS(SELECT 1 FROM private.agency_weekly_settlements_v2 WHERE period_end>x.effective_from) OR EXISTS(SELECT 1 FROM private.agency_weekly_settlements_v2 s JOIN private.agency_weekly_payments_v2 p ON p.settlement_id=s.id WHERE s.status='processing') THEN RAISE EXCEPTION 'Future or partial settlement requires reconciliation';END IF;
 IF (SELECT count(*) FROM cron.job WHERE active AND command ilike '%run_agency_weekly_rewards_v2%')<>1 OR NOT EXISTS(SELECT 1 FROM cron.job WHERE jobid=27 AND active AND schedule='*/5 * * * *' AND username='postgres' AND database=current_database() AND btrim(command)='select private.run_agency_weekly_rewards_v2();') THEN RAISE EXCEPTION 'Agency scheduler is not exactly verified';END IF;
 UPDATE private.agency_weekly_top10_plan_held_v1 SET qualified=true,admitted=true WHERE singleton;
 UPDATE private.agency_weekly_top10_qualification_v1 SET admission_request_id=p_request_id,admitted_at=statement_timestamp(),admitted_by=a,reason=btrim(p_reason) WHERE singleton;
 RETURN jsonb_build_object('status','admitted','effective_from',x.effective_from,'posted',false,'idempotent',false);
END $function$
;
CREATE FUNCTION public.owner_load_agency_weekly_top10_admission_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();sid text:=auth.jwt()->>'session_id';e text;r text;x private.agency_weekly_top10_plan_held_v1%rowtype;q private.agency_weekly_top10_qualification_v1%rowtype;sw private.agency_weekly_switch_v2%rowtype;c private.ranking_event_reward_catalog_v1%rowtype;cur private.ranking_event_reward_catalog_v1%rowtype;t timestamptz:=statement_timestamp();st timestamptz;available boolean:=false;current_rows jsonb;next_rows jsonb;
BEGIN
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF a IS DISTINCT FROM auth.uid() OR auth.jwt()->>'iss' IS DISTINCT FROM ('https://'||r||'.supabase.co/auth/v1') OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN RAISE EXCEPTION 'Exact Founder required' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid::uuid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'Active Founder session required' USING ERRCODE='42501';END IF;
 SELECT * INTO STRICT x FROM private.agency_weekly_top10_plan_held_v1 WHERE singleton;
 SELECT * INTO STRICT c FROM private.ranking_event_reward_catalog_v1 WHERE category='agency' AND period='weekly';
 SELECT * INTO STRICT sw FROM private.agency_weekly_switch_v2 WHERE singleton;
 SELECT * INTO q FROM private.agency_weekly_top10_qualification_v1 WHERE singleton;
 st:=date_trunc('week',t at time zone 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh';cur:=private.resolve_agency_week_catalogue_held_v1(st,c,NULL);
 SELECT jsonb_agg(jsonb_build_object('rank',(v->>'rank')::int,'coins',v->>'coin_reward') ORDER BY (v->>'rank')::int) INTO current_rows FROM jsonb_array_elements(cur.rewards)v;
 SELECT jsonb_agg(jsonb_build_object('rank',(v->>'rank')::int,'coins',v->>'coin_reward') ORDER BY (v->>'rank')::int) INTO next_rows FROM jsonb_array_elements(x.successor->'rewards')v;
 available:=e='production' AND NOT x.admitted AND NOT x.qualified AND q.singleton IS TRUE AND q.stage_held_verified AND q.production_current_public_verified AND q.native_reader_verified AND q.native_reader_body_md5='55a7ecc49fc06d3056c01243e760395f' AND q.admission_request_id IS NULL AND q.stage_verified_at<=t AND q.stage_verified_at>=t-interval '7 days' AND x.effective_from>t AND sw.enabled AND sw.version=3 AND sw.tracking_from='2026-12-20T21:00:00Z'::timestamptz AND to_jsonb(c)=x.predecessor AND (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.load_ranking_event_rewards_v1(text,text)'))='55a7ecc49fc06d3056c01243e760395f' AND (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.load_public_agency_weekly_policy_v1()'))='532d172fae81a7c6293a1844824c3f99' AND NOT EXISTS(SELECT 1 FROM private.agency_weekly_settlements_v2 WHERE period_end>x.effective_from) AND NOT EXISTS(SELECT 1 FROM private.agency_weekly_settlements_v2 s JOIN private.agency_weekly_payments_v2 p ON p.settlement_id=s.id WHERE s.status='processing') AND (SELECT count(*) FROM cron.job WHERE active AND command ilike '%run_agency_weekly_rewards_v2%')=1 AND EXISTS(SELECT 1 FROM cron.job WHERE jobid=27 AND active AND schedule='*/5 * * * *' AND username='postgres' AND database=current_database() AND btrim(command)='select private.run_agency_weekly_rewards_v2();');
 RETURN jsonb_build_object('schema',1,'environment',e,'state',CASE WHEN x.admitted AND st>=x.effective_from THEN 'admitted_current' WHEN x.admitted THEN 'admitted_future' WHEN t>=x.effective_from THEN 'expired_unadmitted' ELSE 'held' END,'observed_at',t,'effective_from',x.effective_from,'plan_version',x.successor->>'version','switch_version',sw.version::text,'switch_enabled',sw.enabled,'current_minimum',cur.minimum_source_score::text,'current_rewards',current_rows,'next_minimum',x.successor->>'minimum_source_score','next_rewards',next_rows,'qualification_receipt_present',q.singleton IS TRUE,'qualified',x.qualified,'admitted',x.admitted,'admission_available',coalesce(available,false),'posted',false);
END $f$;
REVOKE ALL ON FUNCTION public.owner_load_agency_weekly_top10_admission_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_agency_weekly_top10_admission_v1() TO authenticated;
CREATE FUNCTION public.load_public_agency_next_week_plan_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE x private.agency_weekly_top10_plan_held_v1%rowtype;t timestamptz:=statement_timestamp();rows jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='production' AND project_ref='zspcgyhchaqpiyujyxqp') THEN RAISE EXCEPTION 'ENVIRONMENT_MISMATCH';END IF;
 SELECT * INTO STRICT x FROM private.agency_weekly_top10_plan_held_v1 WHERE singleton;
 IF NOT x.admitted OR NOT x.qualified OR t>=x.effective_from OR NOT EXISTS(SELECT 1 FROM private.agency_weekly_switch_v2 WHERE singleton AND enabled) THEN RETURN jsonb_build_object('schema',1,'environment','production','observed_at',t,'state','none');END IF;
 SELECT jsonb_agg(jsonb_build_object('rank',(v->>'rank')::int,'coins',v->>'coin_reward') ORDER BY (v->>'rank')::int) INTO rows FROM jsonb_array_elements(x.successor->'rewards')v;
 RETURN jsonb_build_object('schema',1,'environment','production','observed_at',t,'state','admitted_upcoming','effective_from',x.effective_from,'period','weekly','minimum_score',x.successor->>'minimum_source_score','rewards',rows,'current_active',false);
END $f$;
REVOKE ALL ON FUNCTION public.load_public_agency_next_week_plan_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.load_public_agency_next_week_plan_v1() TO anon,authenticated;
COMMIT;
