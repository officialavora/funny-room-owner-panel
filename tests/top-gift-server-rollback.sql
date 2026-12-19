-- Run only on the existing Staging database. All policy/audit writes roll back.
begin;
do $test$
declare
 c private.top_gift_config_v1%rowtype; desired jsonb; bad jsonb; result jsonb;
 founder_id uuid; old_audit bigint; old_winner jsonb; checks integer:=0;
begin
 select * into strict c from private.top_gift_config_v1 where singleton for update;
 select count(*) into old_audit from private.top_gift_config_audit_v1;
 select to_jsonb(s) into old_winner from private.top_gift_state_v1 s where singleton;
 select id into strict founder_id from auth.users where lower(email)='officialavora7@gmail.com';
 if not private.is_founder(founder_id) then raise exception 'Staging Founder fixture unavailable';end if;
 if has_function_privilege('anon','public.owner_set_top_gift_tiers_v1(jsonb,integer,text)','EXECUTE') or has_function_privilege('anon','public.load_top_gift_exposure_v1()','EXECUTE') then raise exception 'Anonymous execution exposed';end if;checks:=checks+1;
 perform set_config('request.jwt.claim.sub','',true);
 begin perform public.load_top_gift_exposure_v1();raise exception 'Anonymous read accepted' using errcode='ZX001';exception when insufficient_privilege then checks:=checks+1;end;
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000000',true);
 begin perform public.owner_set_top_gift_tiers_v1(c.tiers,c.revision,'Rejected non-Founder test');raise exception 'Non-Founder write accepted' using errcode='ZX001';exception when insufficient_privilege then checks:=checks+1;end;
 perform set_config('request.jwt.claim.sub',founder_id::text,true);
 result:=public.load_top_gift_exposure_v1();if result->'tiers'<>c.tiers or (result->>'revision')::integer<>c.revision then raise exception 'Reader differs from saved state';end if;checks:=checks+1;
 select jsonb_agg(jsonb_set(jsonb_set(x,'{min_coins}',to_jsonb((ord*10000000)::bigint)),'{seconds}',to_jsonb(case when ord=5 then 3600 else ord::integer end)) order by ord) into desired from jsonb_array_elements(c.tiers) with ordinality a(x,ord);
 for bad in select value from jsonb_array_elements(jsonb_build_array(
  '[]'::jsonb,
  jsonb_set(desired,'{1,min_coins}','1'::jsonb),
  jsonb_set(desired,'{0,label}','"Invalid Top"'::jsonb),
  jsonb_set(desired,'{0,seconds}','0'::jsonb),
  jsonb_set(desired,'{0,seconds}','3601'::jsonb),
  jsonb_set(desired,'{0,min_coins}','1.5'::jsonb)
 )) loop
  begin perform public.owner_set_top_gift_tiers_v1(bad,c.revision,'Rejected validation test');raise exception 'Invalid tiers accepted' using errcode='ZX001';exception when sqlstate 'ZX001' then raise;when others then checks:=checks+1;end;
 end loop;
 begin perform public.owner_set_top_gift_tiers_v1(desired,c.revision,'four');raise exception 'Short reason accepted' using errcode='ZX001';exception when sqlstate 'ZX001' then raise;when others then checks:=checks+1;end;
 result:=public.owner_set_top_gift_tiers_v1(desired,c.revision,'Staging rollback test of five limits and durations');
 if result->'tiers'<>desired or (result->>'revision')::integer<>c.revision+1 then raise exception 'Valid update not returned exactly';end if;
 if (select count(*) from private.top_gift_config_audit_v1)<>old_audit+1 or not exists(select 1 from private.top_gift_config_audit_v1 where old_revision=c.revision and new_revision=c.revision+1 and old_tiers=c.tiers and new_tiers=desired and actor=founder_id) then raise exception 'Audit mismatch';end if;checks:=checks+1;
 begin perform public.owner_set_top_gift_tiers_v1(desired,c.revision,'Rejected stale revision test');raise exception 'Stale write accepted' using errcode='ZX001';exception when serialization_failure then checks:=checks+1;end;
 begin perform public.owner_set_top_gift_tiers_v1(desired,null,'Rejected null revision test');raise exception 'Null revision accepted' using errcode='ZX001';exception when serialization_failure then checks:=checks+1;end;
 if (select to_jsonb(s) from private.top_gift_state_v1 s where singleton) is distinct from old_winner then raise exception 'Winner state changed';end if;checks:=checks+1;
 if checks<>15 then raise exception 'Incomplete server checks: %',checks;end if;
end $test$;
rollback;
select '15 server rollback checks passed; policy and audit writes rolled back' as result,revision,tiers from private.top_gift_config_v1 where singleton;
