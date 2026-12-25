begin;
set local lock_timeout='5s';
set local statement_timeout='30s';
set local TimeZone='UTC';
lock table private.bdm_commission_authority_draft_v1,private.bdm_payable_release_gate_v1,private.bdm_payable_authority_epochs_v1 in share row exclusive mode;
do $g$ begin
 if current_user<>'postgres' or not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw')
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or md5(pg_get_functiondef('private.bdm_panel_founder_v1(text)'::regprocedure)) is distinct from 'c0009553149e120d5eecf42d7b44cc04'
 or md5(pg_get_functiondef('public.owner_load_bdm_commission_authority_draft_v1()'::regprocedure)) is distinct from 'b157b4aeae40b5df5a103b48eea7ca25'
 or md5(pg_get_functiondef('public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text)'::regprocedure)) is distinct from 'bc9d16ad1f3fdea2ebb81fd386303269'
 or md5(pg_get_functiondef('public.owner_publish_bdm_commission_authority_v1(text,bigint,bigint,date,text,text)'::regprocedure)) is distinct from '9d010fd9e579d703c7dc3590504cf9f2'
 or md5(pg_get_functiondef('public.owner_read_bdm_review_readiness_v1(text)'::regprocedure)) is distinct from '08232ecce2c2b39799c08851fc445540'
 or md5(pg_get_functiondef('public.owner_prepare_bdm_review_epoch_v1(text,bigint,bigint,date,text,text)'::regprocedure)) is distinct from 'fa5f353e9fe8a50daf35e985dc760d41'
 or to_regprocedure('private.bdm_draft_founder_session_held_v1()') is not null
 or (select count(*) from private.bdm_commission_authority_draft_v1)<>1
 or not exists(select 1 from private.bdm_commission_authority_draft_v1 where singleton and revision=1 and proposed_enabled and rate_bps=150 and minimum_minor=500000 and first_month_waiver and rounding='floor_cent' and cadence='monthly')
 or (select md5(to_jsonb(x)::text) from private.bdm_commission_authority_draft_v1 x) is distinct from '0389cf445945b8cad0bb68268327d00f'
 or (select count(*) from private.bdm_payable_release_gate_v1)<>1
 or not exists(select 1 from private.bdm_payable_release_gate_v1 where singleton and not ready and revision=1)
 or (select md5(to_jsonb(x)::text) from private.bdm_payable_release_gate_v1 x) is distinct from 'c96f021acfdda761836733a2eea86f02'
 or exists(select 1 from private.bdm_payable_authority_epochs_v1)
 or (select count(*) from private.bdm_nonposting_policy_epoch_review_v1)<>1
 or exists(select 1 from public.audit_log where action='bdm.commission_authority_draft_saved')
 then raise exception 'BDM_DRAFT_SCOPE_PREIMAGE_CHANGED';end if;
end $g$;

CREATE FUNCTION private.bdm_draft_founder_session_held_v1() RETURNS uuid
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $f$
DECLARE a uuid; j jsonb:=auth.jwt(); sid uuid; expires numeric;
BEGIN
 a:=private.bdm_panel_founder_v1('staging');
 IF a IS NULL OR auth.uid() IS DISTINCT FROM a OR j->>'sub' IS DISTINCT FROM a::text
  OR j->>'iss' IS DISTINCT FROM 'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1'
  OR j->>'role' IS DISTINCT FROM 'authenticated' OR j->'is_anonymous' IS DISTINCT FROM 'false'::jsonb
  OR coalesce(j->>'session_id','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  OR coalesce(j->>'exp','') !~ '^[0-9]{1,12}$'
 THEN RAISE EXCEPTION 'BDM_FOUNDER_SESSION_REQUIRED' USING ERRCODE='42501'; END IF;
 sid:=(j->>'session_id')::uuid; expires:=(j->>'exp')::numeric;
 IF expires<=extract(epoch from statement_timestamp()) OR NOT EXISTS(
  SELECT 1 FROM auth.sessions s WHERE s.id=sid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())
 ) THEN RAISE EXCEPTION 'BDM_FOUNDER_SESSION_REQUIRED' USING ERRCODE='42501'; END IF;
 RETURN a;
END $f$;
REVOKE ALL ON FUNCTION private.bdm_draft_founder_session_held_v1() FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.owner_load_bdm_commission_authority_draft_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a uuid:=private.bdm_draft_founder_session_held_v1(); d private.bdm_commission_authority_draft_v1%rowtype; g private.bdm_payable_release_gate_v1%rowtype;
BEGIN
 SELECT * INTO STRICT d FROM private.bdm_commission_authority_draft_v1 WHERE singleton;
 SELECT * INTO STRICT g FROM private.bdm_payable_release_gate_v1 WHERE singleton;
 RETURN jsonb_build_object('scope_contract','bdm-draft-founder-session-held-v1','environment','staging','gate_ready',g.ready,'gate_revision',g.revision,'authority_epoch_count',(SELECT count(*) FROM private.bdm_payable_authority_epochs_v1 WHERE environment='staging'),'actor_id',a,'state','draft_only','release_enabled',false,'timezone','Asia/Riyadh','role','bd_leader','draft',to_jsonb(d)-'singleton');
END $function$
;
CREATE OR REPLACE FUNCTION public.owner_save_bdm_commission_authority_draft_v1(p_expected_revision bigint, p_enabled boolean, p_rate_bps integer, p_minimum_minor bigint, p_first_month_waiver boolean, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a uuid:=private.bdm_draft_founder_session_held_v1(); old_r private.bdm_commission_authority_draft_v1%rowtype; new_r private.bdm_commission_authority_draft_v1%rowtype;
BEGIN
 IF p_expected_revision IS NULL OR p_expected_revision<1 OR p_enabled IS NULL OR p_rate_bps IS NULL OR p_rate_bps NOT BETWEEN 0 AND 2000 OR p_minimum_minor IS NULL OR p_minimum_minor NOT BETWEEN 0 AND 900000000000000 OR p_first_month_waiver IS NULL OR p_reason IS NULL OR length(btrim(p_reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid BDM commission proposal';END IF;
 SELECT * INTO STRICT old_r FROM private.bdm_commission_authority_draft_v1 WHERE singleton FOR UPDATE;
 IF old_r.revision<>p_expected_revision THEN RAISE EXCEPTION 'BDM proposal revision changed; refresh' USING ERRCODE='40001';END IF;
 UPDATE private.bdm_commission_authority_draft_v1 SET revision=revision+1,proposed_enabled=p_enabled,rate_bps=p_rate_bps,minimum_minor=p_minimum_minor,first_month_waiver=p_first_month_waiver,updated_by=a,updated_at=clock_timestamp() WHERE singleton RETURNING * INTO STRICT new_r;
 INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'bdm.commission_authority_draft_saved','policy','bdm_commission_authority_v1',jsonb_build_object('before',to_jsonb(old_r),'after',to_jsonb(new_r),'release_enabled',false,'reason',btrim(p_reason)));
 RETURN public.owner_load_bdm_commission_authority_draft_v1();
END $function$
;

REVOKE ALL ON FUNCTION public.owner_load_bdm_commission_authority_draft_v1(),public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_bdm_commission_authority_draft_v1(),public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text) TO authenticated;
do $post$ begin
 if (select md5(to_jsonb(x)::text) from private.bdm_commission_authority_draft_v1 x) is distinct from '0389cf445945b8cad0bb68268327d00f'
 or (select md5(to_jsonb(x)::text) from private.bdm_payable_release_gate_v1 x) is distinct from 'c96f021acfdda761836733a2eea86f02'
 or exists(select 1 from private.bdm_payable_authority_epochs_v1)
 or (select count(*) from private.bdm_nonposting_policy_epoch_review_v1)<>1
 or exists(select 1 from public.audit_log where action='bdm.commission_authority_draft_saved')
 or has_function_privilege('anon','public.owner_load_bdm_commission_authority_draft_v1()','EXECUTE') or has_function_privilege('service_role','public.owner_load_bdm_commission_authority_draft_v1()','EXECUTE')
 or has_function_privilege('anon','public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text)','EXECUTE') or has_function_privilege('service_role','public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text)','EXECUTE')
 or not has_function_privilege('authenticated','public.owner_load_bdm_commission_authority_draft_v1()','EXECUTE') or not has_function_privilege('authenticated','public.owner_save_bdm_commission_authority_draft_v1(bigint,boolean,integer,bigint,boolean,text)','EXECUTE')
 or md5(pg_get_functiondef('public.owner_publish_bdm_commission_authority_v1(text,bigint,bigint,date,text,text)'::regprocedure)) is distinct from '9d010fd9e579d703c7dc3590504cf9f2'
 or md5(pg_get_functiondef('public.owner_read_bdm_review_readiness_v1(text)'::regprocedure)) is distinct from '08232ecce2c2b39799c08851fc445540'
 or md5(pg_get_functiondef('public.owner_prepare_bdm_review_epoch_v1(text,bigint,bigint,date,text,text)'::regprocedure)) is distinct from 'fa5f353e9fe8a50daf35e985dc760d41'
 then raise exception 'BDM_DRAFT_SCOPE_POSTIMAGE_CHANGED';end if;
end $post$;
commit;
