begin;
do $t$
declare actor uuid;initial jsonb;r jsonb;before_policy jsonb;after_policy jsonb;n bigint;
begin
 perform set_config('request.jwt.claim.sub','',true);perform set_config('request.jwt.claims','{}',true);
 begin perform public.owner_load_signup_coin_policy_v1();raise exception 'anon read';exception when insufficient_privilege then null;end;
 select user_id into strict actor from private.admin_roles where role='owner' and protected limit 1;
 perform set_config('request.jwt.claim.sub',actor::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated','is_anonymous',false)::text,true);
 select to_jsonb(p) into before_policy from private.daily_coin_grant_policy p where singleton;
 initial:=public.owner_load_signup_coin_policy_v1();
 r:=public.owner_save_signup_coin_policy_v1((initial->>'enabled')::boolean,(initial->>'amount')::bigint,(initial->>'revision')::timestamptz,'Qualification no-op');
 if r<>initial then raise exception 'no-op drift';end if;
 r:=public.owner_save_signup_coin_policy_v1(not(initial->>'enabled')::boolean,12345,(initial->>'revision')::timestamptz,'Qualification rollback only');
 if (r->>'amount')::bigint<>12345 or (r->>'enabled')::boolean is distinct from not(initial->>'enabled')::boolean or r->>'revision'=initial->>'revision' then raise exception 'save mismatch';end if;
 select to_jsonb(p) into after_policy from private.daily_coin_grant_policy p where singleton;
 if before_policy-array['enabled','signup_amount','updated_at','updated_by'] is distinct from after_policy-array['enabled','signup_amount','updated_at','updated_by'] then raise exception 'other daily policy changed';end if;
 if not exists(select 1 from public.audit_log where action='owner_update_signup_coin_policy' and metadata->>'reason'='Qualification rollback only' and actor_id=actor) then raise exception 'audit missing';end if;
 begin perform public.owner_save_signup_coin_policy_v1(true,100,(initial->>'revision')::timestamptz,'Stale qualification');raise exception 'stale accepted';exception when serialization_failure then null;end;
 begin perform public.owner_save_signup_coin_policy_v1(null,100,(r->>'revision')::timestamptz,'Invalid qualification');raise exception 'null enabled';exception when invalid_parameter_value then null;end;
 begin perform public.owner_save_signup_coin_policy_v1(true,-1,(r->>'revision')::timestamptz,'Invalid qualification');raise exception 'negative';exception when invalid_parameter_value then null;end;
 begin perform public.owner_save_signup_coin_policy_v1(true,1000000000001,(r->>'revision')::timestamptz,'Invalid qualification');raise exception 'overflow';exception when invalid_parameter_value then null;end;
 begin perform public.owner_save_signup_coin_policy_v1(true,100,(r->>'revision')::timestamptz,'bad');raise exception 'reason';exception when invalid_parameter_value then null;end;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin perform public.owner_save_signup_coin_policy_v1(true,100,(r->>'revision')::timestamptz,'Nonfounder qualification');raise exception 'nonfounder';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.owner_save_signup_coin_policy_v1(boolean,bigint,timestamptz,text)','execute') then raise exception 'anon grant';end if;
end $t$;
rollback;
select jsonb_build_object('status','PASS','checks',12,'writes','rolled_back','wallets_or_claims_modified',false) verification;
