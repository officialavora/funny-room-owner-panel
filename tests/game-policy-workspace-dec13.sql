BEGIN;SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;b uuid;initial jsonb;r jsonb;payments jsonb;configs jsonb;
begin
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;select id into b from public.profiles where id<>a and status='active' limit 1;
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 select to_jsonb(f) into payments from public.feature_flags f where key='payments_live';
 select jsonb_agg(jsonb_build_object('key',key,'config',config) order by key) into configs from public.feature_flags where key in('games','demo_economy');
 update private.policy_settings set value=value||'{"checkpoint_extra":"preserve"}' where policy_key='game.demo_reward_policy';
 initial:=public.owner_load_game_policy_workspace_v2();
 begin perform public.owner_save_game_policy_workspace_v2(true,true,false,false,74,repeat('0',64),'Rollback stale hash rejection');raise exception 'STALE_GAME_POLICY_ALLOWED';exception when serialization_failure then null;end;
 r:=public.owner_save_game_policy_workspace_v2(not(initial->>'games_enabled')::boolean,(initial->>'demo_economy_enabled')::boolean,(initial->>'policy_enabled')::boolean,(initial->>'wagering')::boolean,74.25,initial->>'snapshot_hash','Rollback exact game policy qualification');
 if r->>'games_enabled'=initial->>'games_enabled' or (r->>'return_percent')::numeric<>74.25 or r->>'real_money'<>'false' then raise exception 'GAME_POLICY_SAVE_INVALID';end if;
 if (select value->>'checkpoint_extra' from private.policy_settings where policy_key='game.demo_reward_policy')<>'preserve' or(select to_jsonb(f) from public.feature_flags f where key='payments_live') is distinct from payments or(select jsonb_agg(jsonb_build_object('key',key,'config',config) order by key) from public.feature_flags where key in('games','demo_economy'))<>configs then raise exception 'UNRELATED_GAME_CONFIG_CHANGED';end if;
 begin perform public.owner_save_game_policy_workspace_v2(true,true,false,false,80,r->>'snapshot_hash','Rollback out of range rejection');raise exception 'GAME_PERCENT_OUT_OF_RANGE_ALLOWED';exception when invalid_parameter_value then null;end;
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 begin perform public.owner_load_game_policy_workspace_v2();raise exception 'NONFOUNDER_GAME_POLICY_ALLOWED';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.owner_load_game_policy_workspace_v2()','EXECUTE') then raise exception 'ANON_GAME_POLICY_ALLOWED';end if;
end $test$;
SELECT 'PASS: exact game policy CAS, existing bounds, independent switches, preserved unknown config/payments, Founder/anonymous fences; all edits rolled back' result;
ROLLBACK;
