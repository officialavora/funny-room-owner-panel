begin;

do $test$
declare denied boolean:=false; a uuid; p jsonb; q jsonb; blocked boolean:=false; before_config jsonb; after_config jsonb;
begin
 if has_function_privilege('anon','public.owner_remaining_practice_load_v1()','EXECUTE') or has_function_privilege('anon','public.owner_remaining_practice_save_v1(text,boolean,integer,text)','EXECUTE') then raise exception 'ACL_FAIL';end if;
 begin perform public.owner_remaining_practice_load_v1();exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'UNAUTH_READ_FAIL';end if;
 denied:=false;begin perform public.owner_remaining_practice_save_v1('roulette',true,0,'rollback test');exception when insufficient_privilege then denied:=true;end;
 if not denied then raise exception 'UNAUTH_WRITE_FAIL';end if;
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;
 if a is null then raise exception 'NO_FOUNDER_FIXTURE';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','is_anonymous',false)::text,true);
 p:=public.owner_remaining_practice_load_v1();
 if jsonb_array_length(p)<>15 then raise exception 'LOAD_COUNT_FAIL';end if;
 select config into before_config from public.game_catalog where game_key='roulette';
 q:=public.owner_remaining_practice_save_v1('roulette',true,0,'rollback qualification only');
 if q->>'revision'<>'1' or q->>'enabled'<>'true' or q->>'wallet'<>'false' then raise exception 'SAVE_RECEIPT_FAIL';end if;
 select config into after_config from public.game_catalog where game_key='roulette';
 if after_config-'remaining_practice_v1' is distinct from before_config then raise exception 'EXISTING_CONFIG_CHANGED';end if;
 begin perform public.owner_remaining_practice_save_v1('roulette',false,0,'stale rollback proof'); exception when serialization_failure then blocked:=true;end;
 if not blocked then raise exception 'STALE_WRITE_FAIL';end if;
 blocked:=false;begin perform public.owner_remaining_practice_save_v1('dice',true,0,'allowlist rollback proof');exception when invalid_parameter_value then blocked:=true;end;
 if not blocked then raise exception 'ALLOWLIST_FAIL';end if;
 q:=public.owner_remaining_practice_save_v1('roulette',false,1,'rollback OFF qualification');
 if q->>'revision'<>'2' or q->>'enabled'<>'false' then raise exception 'OFF_FAIL';end if;
 if (select status from public.game_catalog where game_key='roulette')<>'coming' then raise exception 'STATUS_CHANGED';end if;
end $test$;

rollback;
