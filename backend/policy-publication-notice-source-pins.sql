-- HELD source pin repair only; no notification, gate, public content or payout change.
begin;
DO $guard$
DECLARE env text;ref text;
BEGIN
 SELECT environment,project_ref INTO STRICT env,ref FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF (env,ref) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) THEN RAISE EXCEPTION 'POLICY_WRONG_ENVIRONMENT'; END IF;
 IF md5(pg_get_functiondef('private.policy_dynamic_public_snapshot_v1(text)'::regprocedure)) IS DISTINCT FROM '7b71401868b2150e141831d74001bcf3'
 OR md5(pg_get_functiondef('private.public_site_manifest_v1()'::regprocedure)) IS DISTINCT FROM '2ba0b928fd6e039321034edd958ed562'
 OR md5(pg_get_functiondef('public.read_public_room_family_rewards_v1()'::regprocedure)) IS DISTINCT FROM (CASE env WHEN 'production' THEN '6ca6a14caa9dc5ade2b221eba92e922c' ELSE '95e925cfa2a83019d25cda604205f333' END)
 OR md5(pg_get_functiondef('public.read_public_lucky_policy_v1()'::regprocedure)) IS DISTINCT FROM (CASE env WHEN 'production' THEN '79c31c8a17b28e121e12a2343ea02a69' ELSE '8c1cdd811abc8a42f7556b44fe300915' END)
 OR (env='production' AND md5(pg_get_functiondef(to_regprocedure('public.read_public_approved_reward_plans_v1()'))) IS DISTINCT FROM '8a62c0a90356b079bba6a53cc6f3372c') 
 OR md5(pg_get_functiondef('public.owner_publish_dynamic_policy_projection_v1(text,bigint,text,uuid)'::regprocedure)) IS DISTINCT FROM 'f35eea88eec7e6eb7839c47bf81f39a0'
 THEN RAISE EXCEPTION 'POLICY_PROJECTION_PREIMAGE_MISMATCH'; END IF;
 IF NOT EXISTS(SELECT 1 FROM private.policy_change_notice_control_v1 WHERE singleton AND NOT enabled AND NOT qualified AND revision=1 AND enabled_from IS NULL)
 OR EXISTS(SELECT 1 FROM private.policy_dynamic_publication_state_v1)
 OR EXISTS(SELECT 1 FROM private.policy_dynamic_publication_requests_v1)
 OR EXISTS(SELECT 1 FROM private.policy_publication_proofs_v1)
 OR EXISTS(SELECT 1 FROM private.policy_publication_events_v1)
 THEN RAISE EXCEPTION 'POLICY_NOTICE_STATE_CHANGED_REVIEW_REQUIRED'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION private.policy_dynamic_public_snapshot_v1(p_section text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare m jsonb;d jsonb;v jsonb;payload jsonb;env text;ref text;k text;plan_key text;plan jsonb;fn_hash text;mode text;status text;
begin
 select environment,project_ref into strict env,ref from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in(('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp'));
 if p_section not in('policy-room-rewards','policy-reward-family','policy-reward-lucky-gift','policy-reward-cp','policy-reward-svip','policy-reward-weekly-star','policy-reward-invite','policy-reward-game','policy-reward-agency','policy-reward-bd','policy-reward-pk') then return null;end if;
 if env='staging' and p_section not in('policy-room-rewards','policy-reward-family','policy-reward-lucky-gift') then return null;end if;
 if md5(pg_get_functiondef('private.public_site_manifest_v1()'::regprocedure)) is distinct from '2ba0b928fd6e039321034edd958ed562' then return null;end if;
 m:=private.public_site_manifest_v1();
 if m->>'schema' is distinct from 'funnyroom.public-site.visibility.v1' or m->>'environment' is distinct from env or jsonb_typeof(m->'site_enabled') is distinct from 'boolean' or jsonb_typeof(m->'sections'->'policy-rewards') is distinct from 'boolean' or jsonb_typeof(m->'sections'->p_section) is distinct from 'boolean' then return null;end if;
 if m->'site_enabled'='false'::jsonb or m->'sections'->'policy-rewards'='false'::jsonb or m->'sections'->p_section='false'::jsonb then return jsonb_build_object('visible',false);end if;
 payload:='{}'::jsonb;
 if p_section in('policy-room-rewards','policy-reward-family') then
  fn_hash:=md5(pg_get_functiondef('public.read_public_room_family_rewards_v1()'::regprocedure));
  if fn_hash is distinct from (case env when 'production' then '6ca6a14caa9dc5ade2b221eba92e922c' else '95e925cfa2a83019d25cda604205f333' end) then return null;end if;
  d:=public.read_public_room_family_rewards_v1();
  if d->'schema' is distinct from '1'::jsonb or d->>'environment' is distinct from env then return null;end if;
  k:=case when p_section='policy-room-rewards' then 'room_weekly' else 'family_monthly' end;v:=d->'programs'->k;status:=v->>'state';mode:=v->>'mode';
  if status is null or status not in('active','off','held') or mode is null or mode not in('weekly','monthly','days15','custom','daily') then return null;end if;
  if status='active' then
   if jsonb_typeof(v->'tiers') is distinct from 'array' or jsonb_typeof(v->'rank_shares') is distinct from 'array' or coalesce(v->>'min_score','')!~'^[0-9]{1,16}$' or jsonb_typeof(v->'winner_limit') is distinct from 'number' or jsonb_typeof(v->'base_bps') is distinct from 'number' then return null;end if;
   payload:=jsonb_build_object('current',jsonb_build_object('state',status,'mode',mode,'min_score',v->'min_score','winner_limit',v->'winner_limit','base_bps',v->'base_bps','tiers',v->'tiers','rank_shares',v->'rank_shares','extension',v->'extension','calculation',v->'calculation'));
  else payload:=jsonb_build_object('current',jsonb_build_object('state',status,'mode',mode));end if;
 elsif p_section='policy-reward-lucky-gift' then
  fn_hash:=md5(pg_get_functiondef('public.read_public_lucky_policy_v1()'::regprocedure));
  if fn_hash is distinct from (case env when 'production' then '79c31c8a17b28e121e12a2343ea02a69' else '8c1cdd811abc8a42f7556b44fe300915' end) then return null;end if;
  d:=public.read_public_lucky_policy_v1();
  if d->'schema' is distinct from '1'::jsonb or d->>'environment' is distinct from env or jsonb_typeof(d->'enabled') is distinct from 'boolean' or jsonb_typeof(d->'win_bps') is distinct from 'number' or jsonb_typeof(d->'loss_bps') is distinct from 'number' then return null;end if;
  payload:=jsonb_build_object('current',jsonb_build_object('enabled',d->'enabled','win_bps',d->'win_bps','loss_bps',d->'loss_bps','salary_lucky_percent',d->'salary_lucky_percent','salary_normal_percent',d->'salary_normal_percent','diamond_exchange_bps',d->'diamond_exchange_bps'));
 end if;
 if env='production' and p_section not in('policy-room-rewards','policy-reward-lucky-gift') then
  -- Only public endpoint output; never read draft tables directly. Source hash pins exact approved field schema.
  if to_regprocedure('public.read_public_approved_reward_plans_v1()') is null or md5(pg_get_functiondef(to_regprocedure('public.read_public_approved_reward_plans_v1()'))) is distinct from '8a62c0a90356b079bba6a53cc6f3372c' then return null;end if;
  execute 'select public.read_public_approved_reward_plans_v1()' into d;
  if d->>'schema' is distinct from 'funnyroom.approved-reward-plans.public.v1' or d->>'environment' is distinct from env or d->>'visibility_revision' is distinct from m->>'revision' then return null;end if;
  plan_key:=case p_section when 'policy-reward-weekly-star' then 'weekly_star' else substring(p_section from 15) end;
  plan:=d->'plans'->plan_key;
  if jsonb_typeof(plan) is distinct from 'object' or plan->>'status' is null or plan->>'status' not in('planned_not_active','proposed_not_active','active') then return null;end if;
  payload:=payload||jsonb_build_object('published_plan',plan-'revision'-'threshold_revision'-'source');
 end if;
 if payload='{}'::jsonb or octet_length(payload::text)>65536 then return null;end if;
 return jsonb_build_object('visible',true,'payload',payload);
exception when others then return null;
end $function$;
REVOKE ALL ON FUNCTION private.policy_dynamic_public_snapshot_v1(text) FROM PUBLIC,anon,authenticated,service_role;
commit;
