-- Held Founder manual pending Merchant return only. Existing refund/auto expiry/Merchant user routes untouched.
begin;
set local lock_timeout='5s';set local statement_timeout='30s';set local TimeZone='UTC';
do $g$ declare e text; p text; merchant_hash text;history_count bigint;history_digest text;
begin
 select environment,project_ref into strict e,p from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,p)=('production','zspcgyhchaqpiyujyxqp') then merchant_hash:='0c75a49387fe6759af2d6a2dd99a3b2c';history_count:=3;history_digest:='16dd8396575cd6fd75d03634afa86248';
 elsif (e,p)=('staging','supaxsiylqysvzutwjrw') then merchant_hash:='b10cce43fc6a7ae4c2a77ab1421ee3ff';history_count:=0;history_digest:=null;
 else raise exception 'MERCHANT_SCOPE_PREIMAGE_CHANGED';end if;
 if current_user<>'postgres'
 or md5(pg_get_functiondef('public.owner_load_pending_merchant_resolution_v1(uuid)'::regprocedure)) is distinct from '95ead27b67e4412430ab811d8890eda0'
 or md5(pg_get_functiondef('public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)'::regprocedure)) is distinct from '0b9c0e3b4ac4490d395a1365d29d3126'
 or to_regprocedure('private.require_merchant_pending_founder_session_held_v1()') is not null
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or md5(pg_get_functiondef('private.pending_merchant_refund_v1(uuid,timestamptz,text,text,uuid)'::regprocedure)) is distinct from '4030aae201274c490d31d14f3e4bec19'
 or md5(pg_get_functiondef('private.merchant_usd_prepare_refund_v2(private.settlement_requests)'::regprocedure)) is distinct from 'c1384defc9d40a31f9f72c92595a6ae4'
 or md5(pg_get_functiondef('private.merchant_pending_due_at_v2(uuid,timestamptz)'::regprocedure)) is distinct from '6dd91a178e40bc8c1c3b44372e1ed3de'
 or md5(pg_get_functiondef('private.run_merchant_pending_expiry_v1()'::regprocedure)) is distinct from '24cd6469f4f4fbf820dcef3fcaab5eea'
 or md5(pg_get_functiondef('public.merchant_review_withdrawal(uuid,text,text,text)'::regprocedure)) is distinct from merchant_hash
 or (select count(*) from private.settlement_requests where processing_route='merchant')<>history_count
 or (select md5(string_agg(md5(to_jsonb(r)::text),',' order by md5(to_jsonb(r)::text))) from private.settlement_requests r where processing_route='merchant') is distinct from history_digest
 or exists(select 1 from private.merchant_usd_receipt_v2)
 or exists(select 1 from private.merchant_usd_allocation_v2)
 or exists(select 1 from private.merchant_usd_reversal_v2)
 or not exists(select 1 from private.merchant_pending_expiry_policy_v1 where singleton and enabled and revision=2 and future_hours=48)

 or has_function_privilege('anon','public.owner_load_pending_merchant_resolution_v1(uuid)','EXECUTE')
 or has_function_privilege('service_role','public.owner_load_pending_merchant_resolution_v1(uuid)','EXECUTE')
 or not has_function_privilege('authenticated','public.owner_load_pending_merchant_resolution_v1(uuid)','EXECUTE')
 or has_function_privilege('anon','public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)','EXECUTE')
 or has_function_privilege('service_role','public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)','EXECUTE')
 or not has_function_privilege('authenticated','public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)','EXECUTE')
 then raise exception 'MERCHANT_SCOPE_PREIMAGE_CHANGED';end if;
end $g$;
CREATE FUNCTION private.require_merchant_pending_founder_session_held_v1() RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $f$
DECLARE a uuid:=private.assert_web_runtime_founder_v1(); j jsonb:=auth.jwt(); e text;p text; sid uuid; exp numeric;
BEGIN
 SELECT environment,project_ref INTO STRICT e,p FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF a IS NULL OR auth.uid() IS DISTINCT FROM a OR j->>'sub' IS DISTINCT FROM a::text
 OR (e,p) NOT IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp'))
 OR j->>'iss' IS DISTINCT FROM 'https://'||p||'.supabase.co/auth/v1'
 OR j->>'role' IS DISTINCT FROM 'authenticated' OR j->'is_anonymous' IS DISTINCT FROM 'false'::jsonb
 OR coalesce(j->>'session_id','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 OR coalesce(j->>'exp','') !~ '^[0-9]{1,12}$' THEN RAISE EXCEPTION 'MERCHANT_FOUNDER_SESSION_REQUIRED' USING ERRCODE='42501'; END IF;
 sid:=(j->>'session_id')::uuid;exp:=(j->>'exp')::numeric;
 IF exp<=extract(epoch from statement_timestamp()) OR NOT EXISTS(SELECT 1 FROM auth.sessions s WHERE s.id=sid AND s.user_id=a AND (s.not_after IS NULL OR s.not_after>statement_timestamp())) THEN RAISE EXCEPTION 'MERCHANT_FOUNDER_SESSION_REQUIRED' USING ERRCODE='42501';END IF;
 RETURN a;
END $f$;
REVOKE ALL ON FUNCTION private.require_merchant_pending_founder_session_held_v1() FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.owner_load_pending_merchant_resolution_v1(p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE me uuid:=private.require_merchant_pending_founder_session_held_v1(); r private.settlement_requests%rowtype; env text; BEGIN
 SELECT environment INTO STRICT env FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 SELECT * INTO r FROM private.settlement_requests WHERE id=p_request AND processing_route='merchant';
 IF NOT FOUND THEN RETURN jsonb_build_object('scope_contract','merchant-pending-founder-session-v1','environment',env,'actor_id',me,'found',false); END IF;
 RETURN jsonb_build_object('scope_contract','merchant-pending-founder-session-v1','environment',env,'actor_id',me,'found',true,'id',r.id,'source_account',r.source_account,'amount_units',r.amount_units::text,'status',r.status,'updated_at',r.updated_at,'created_at',r.created_at,'expires_at',CASE WHEN r.source_account IN('earned_diamonds','usd_wallet') THEN private.merchant_pending_due_at_v2(r.id,r.created_at) ELSE NULL END,'can_review',r.source_account IN('earned_diamonds','coin_wallet','seller_balance','usd_wallet') AND r.status='pending' AND r.user_id<>me AND r.reviewed_at IS NULL AND r.reviewer_id IS NULL AND r.paid_at IS NULL AND nullif(trim(coalesce(r.external_reference,'')),'') IS NULL);
END $function$
;
CREATE OR REPLACE FUNCTION public.owner_resolve_pending_merchant_v1(p_request uuid, p_expected_updated_at timestamp with time zone, p_action text, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ DECLARE me uuid:=private.require_merchant_pending_founder_session_held_v1(); BEGIN
 IF p_reason IS NULL OR left(p_reason,31) IS DISTINCT FROM 'NO EXTERNAL PAYMENT CONFIRMED: ' OR length(btrim(substr(p_reason,32))) NOT BETWEEN 8 AND 469 OR length(p_reason)>500 THEN RAISE EXCEPTION 'Explicitly attest no external payment was made before return' USING ERRCODE='22023'; END IF;
 RETURN private.pending_merchant_refund_v1(p_request,p_expected_updated_at,p_action,p_reason,me);
END $function$
;
do $post$ declare e text; p text; merchant_hash text;history_count bigint;history_digest text;
begin
 select environment,project_ref into strict e,p from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,p)=('production','zspcgyhchaqpiyujyxqp') then merchant_hash:='0c75a49387fe6759af2d6a2dd99a3b2c';history_count:=3;history_digest:='16dd8396575cd6fd75d03634afa86248';
 elsif (e,p)=('staging','supaxsiylqysvzutwjrw') then merchant_hash:='b10cce43fc6a7ae4c2a77ab1421ee3ff';history_count:=0;history_digest:=null;
 else raise exception 'MERCHANT_SCOPE_PREIMAGE_CHANGED';end if;
 if current_user<>'postgres'
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or md5(pg_get_functiondef('private.pending_merchant_refund_v1(uuid,timestamptz,text,text,uuid)'::regprocedure)) is distinct from '4030aae201274c490d31d14f3e4bec19'
 or md5(pg_get_functiondef('private.merchant_usd_prepare_refund_v2(private.settlement_requests)'::regprocedure)) is distinct from 'c1384defc9d40a31f9f72c92595a6ae4'
 or md5(pg_get_functiondef('private.merchant_pending_due_at_v2(uuid,timestamptz)'::regprocedure)) is distinct from '6dd91a178e40bc8c1c3b44372e1ed3de'
 or md5(pg_get_functiondef('private.run_merchant_pending_expiry_v1()'::regprocedure)) is distinct from '24cd6469f4f4fbf820dcef3fcaab5eea'
 or md5(pg_get_functiondef('public.merchant_review_withdrawal(uuid,text,text,text)'::regprocedure)) is distinct from merchant_hash
 or (select count(*) from private.settlement_requests where processing_route='merchant')<>history_count
 or (select md5(string_agg(md5(to_jsonb(r)::text),',' order by md5(to_jsonb(r)::text))) from private.settlement_requests r where processing_route='merchant') is distinct from history_digest
 or exists(select 1 from private.merchant_usd_receipt_v2)
 or exists(select 1 from private.merchant_usd_allocation_v2)
 or exists(select 1 from private.merchant_usd_reversal_v2)
 or not exists(select 1 from private.merchant_pending_expiry_policy_v1 where singleton and enabled and revision=2 and future_hours=48)

 or has_function_privilege('anon','public.owner_load_pending_merchant_resolution_v1(uuid)','EXECUTE')
 or has_function_privilege('service_role','public.owner_load_pending_merchant_resolution_v1(uuid)','EXECUTE')
 or not has_function_privilege('authenticated','public.owner_load_pending_merchant_resolution_v1(uuid)','EXECUTE')
 or has_function_privilege('anon','public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)','EXECUTE')
 or has_function_privilege('service_role','public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)','EXECUTE')
 or not has_function_privilege('authenticated','public.owner_resolve_pending_merchant_v1(uuid,timestamptz,text,text)','EXECUTE')
 then raise exception 'MERCHANT_SCOPE_POSTIMAGE_CHANGED';end if;
end $post$;
commit;
