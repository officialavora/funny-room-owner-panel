begin;
do $test$
declare a1 uuid:=gen_random_uuid();a2 uuid:=gen_random_uuid();actor uuid;u bigint;v bigint;n bigint;n2 bigint;n3 bigint;p jsonb;r jsonb;grant_id uuid;wallet_before bigint;vip_before integer;checks integer:=0;action text;target bigint;
begin
 select id into strict actor from auth.users where lower(email)='officialavora7@gmail.com';perform set_config('request.jwt.claim.sub',actor::text,true);
 insert into auth.users(id,aud,role,email,raw_user_meta_data) values(a1,'authenticated','authenticated','test-'||a1||'@staff.funnyroom.invalid',jsonb_build_object('display_name','Catalogue Test One')),(a2,'authenticated','authenticated','test-'||a2||'@staff.funnyroom.invalid',jsonb_build_object('display_name','Catalogue Test Two'));
 select public_id into strict u from public.profiles where id=a1;select public_id into strict v from public.profiles where id=a2;
 select coin_balance into wallet_before from public.wallets where user_id=(select id from public.profiles where public_id=u);
 p:=public.owner_prepare_catalogue_action_v1('reward.grant',jsonb_build_object('public_id',u,'kind','coins','quantity',1,'duration_seconds',3600,'permanent',false),'Rollback catalogue reward',gen_random_uuid());
 begin perform public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,'WRONG');raise exception 'Bad confirmation accepted' using errcode='ZX001';exception when sqlstate 'ZX001' then raise;when others then checks:=checks+1;end;
 r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');grant_id:=(r->>'grant_id')::uuid;
 if r->>'status'<>'completed' or grant_id is null then raise exception 'Grant not completed';end if;checks:=checks+1;
 r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');if r->>'idempotent_replay'<>'true' then raise exception 'Replay not recognized';end if;checks:=checks+1;
 r:=public.owner_load_catalogue_operation_v1((p->>'operation_id')::uuid);if r->>'status'<>'completed' then raise exception 'Resolver lost operation';end if;checks:=checks+1;
 p:=public.owner_prepare_catalogue_action_v1('reward.reverse',jsonb_build_object('grant_id',grant_id),'Rollback catalogue reverse',gen_random_uuid());r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');if r->>'reversed'<>'true' then raise exception 'Reversal failed %',r;end if;
 if wallet_before is distinct from (select coin_balance from public.wallets where user_id=(select id from public.profiles where public_id=u)) then raise exception 'Reward ledger balance not restored';end if;checks:=checks+1;
 update public.profiles set vip_level=83 where id=a1;vip_before:=83;
 p:=public.owner_prepare_catalogue_action_v1('reward.grant',jsonb_build_object('public_id',u,'kind','vip','quantity',7,'duration_seconds',null,'permanent',false),'Rollback VIP points reward',gen_random_uuid());r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');grant_id:=(r->>'grant_id')::uuid;
 if (select vip_level from public.profiles where id=a1)<>vip_before then raise exception 'Reward lowered earned VIP';end if;checks:=checks+1;
 p:=public.owner_prepare_catalogue_action_v1('reward.reverse',jsonb_build_object('grant_id',grant_id),'Rollback VIP points reversal',gen_random_uuid());r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');
 if r->>'reversed'<>'true' or (select vip_level from public.profiles where id=a1)<>vip_before then raise exception 'Reversal changed earned VIP';end if;checks:=checks+1;
 select x into strict n from generate_series(99999,1,-1) x where not exists(select 1 from public.vanity_id_inventory where vanity_id=x) limit 1;
 foreach action in array array['create','assign','freeze','unfreeze','extend','permanent','transfer','revoke','restore'] loop
  target:=case when action in ('revoke','restore') then v else u end;
  p:=public.owner_prepare_catalogue_action_v1('vanity.'||action,jsonb_build_object('public_id',target,'vanity_id',n,'new_public_id',v,'ends_at',case when action='extend' then now()+interval '15 days' else null end),'Rollback vanity lifecycle',gen_random_uuid());
  r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');if r->>'status'<>'completed' then raise exception 'Vanity % failed %',action,r;end if;checks:=checks+1;
 end loop;
 select x into strict n2 from generate_series(n-1,1,-1) x where not exists(select 1 from public.vanity_id_inventory where vanity_id=x) limit 1;
 p:=public.owner_prepare_catalogue_action_v1('vanity.create',jsonb_build_object('vanity_id',n2),'Rollback reserved inventory',gen_random_uuid());perform public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');
 p:=public.owner_prepare_catalogue_action_v1('vanity.reserve',jsonb_build_object('vanity_id',n2),'Rollback reserved inventory',gen_random_uuid());perform public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');checks:=checks+1;
 select x into strict n3 from generate_series(n2-1,1,-1) x where not exists(select 1 from public.vanity_id_inventory where vanity_id=x) limit 1;
 p:=public.owner_prepare_catalogue_action_v1('vanity.import',jsonb_build_object('ids',jsonb_build_array(n3),'protected',false),'Rollback import inventory',gen_random_uuid());r:=public.owner_execute_catalogue_action_v1((p->>'operation_id')::uuid,p->>'confirmation');if r->>'status'<>'completed' then raise exception 'Import failed';end if;checks:=checks+1;
 if checks<>18 then raise exception 'Incomplete catalogue tests %',checks;end if;
end $test$;
rollback;
select '18 reward/vanity confirmation, grant/reversal, resolver, idempotency and lifecycle checks passed; all writes rolled back' as result;
