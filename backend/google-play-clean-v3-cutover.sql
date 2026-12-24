-- Founder-approved clean v3 catalogue cutover only. Installation itself does not switch any package.
do $guard$ begin
 if (select md5(prosrc) from pg_proc where oid='public.owner_set_google_play_package_state(uuid,boolean,integer,text)'::regprocedure) is distinct from '3f7beec58273e69c794163bd30b48b38'
 or (select md5(prosrc) from pg_proc where oid='public.owner_prepare_clean_google_play_tiers_v3(integer,text)'::regprocedure) is distinct from '7d4ccff8fbcb89c831dfb035059626aa'
 or (select md5(prosrc) from pg_proc where oid='public.finalize_verified_google_play_purchase(jsonb)'::regprocedure) is distinct from '14c97c60badbb7d2446a8b0e605e9022'
 or (select md5(prosrc) from pg_proc where oid='public.resolve_google_play_recovery_intent(uuid,uuid)'::regprocedure) is distinct from '16f2a42d9e444b627e7637b757116567'
 then raise exception 'CLEAN_V3_CUTOVER_PREIMAGE_CHANGED';end if;
end $guard$;
do $stage_allowlist$ declare lane text; project text; begin
 select environment,project_ref into strict lane,project from private.usd_instant_global_host_environment_v1 where singleton;
 if lane='staging' and project='supaxsiylqysvzutwjrw' then
 if (select md5(prosrc) from pg_proc where oid='private.google_play_package_approved_us_v2(text,text,integer,bigint,integer)'::regprocedure) is distinct from '66f16b1957b6541a564af55dd4103c04' then raise exception 'STAGE_PACKAGE_ALLOWLIST_PREIMAGE_CHANGED';end if;
 execute $new_allowlist$CREATE OR REPLACE FUNCTION private.google_play_package_approved_us_v2(p_code text, p_sku text, p_version integer, p_coins bigint, p_position integer)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select (p_version=2 and exists(select 1 from (values ('tier_01','funny_coins_tier_01',763000::bigint,1),('tier_02','funny_coins_tier_02',1463000,2),('tier_03','funny_coins_tier_03',2793000,3),('tier_04','funny_coins_tier_04',5593000,4),('tier_05','funny_coins_tier_05',11193000,5),('tier_06','funny_coins_tier_06',22393000,6),('tier_07','funny_coins_tier_07',45493000,7)) expected(code,sku,coins,pos) where (expected.code,expected.sku,expected.coins,expected.pos)=(p_code,p_sku,p_coins,p_position))) or (p_version=3 and exists(select 1 from (values ('tier_01','funny_coins_tier_01',700000::bigint,1),('tier_02','funny_coins_tier_02',1400000,2),('tier_03','funny_coins_tier_03',2800000,3),('tier_04','funny_coins_tier_04',5600000,4),('tier_05','funny_coins_tier_05',11200000,5),('tier_06','funny_coins_tier_06',22400000,6),('tier_07','funny_coins_tier_07',45500000,7)) expected(code,sku,coins,pos) where (expected.code,expected.sku,expected.coins,expected.pos)=(p_code,p_sku,p_coins,p_position)))
$function$
$new_allowlist$;
 if (select md5(prosrc) from pg_proc where oid='private.google_play_package_approved_us_v2(text,text,integer,bigint,integer)'::regprocedure) is distinct from '16196968fb66c82d658d9d761b5a2e11' then raise exception 'STAGE_PACKAGE_ALLOWLIST_POSTIMAGE_CHANGED';end if;
 elsif lane<>'production' or project<>'zspcgyhchaqpiyujyxqp' then raise exception 'UNRECOGNIZED_PAYMENT_ENVIRONMENT';end if;
end $stage_allowlist$;
create table private.google_play_clean_v3_cutover_receipt_v1(
 environment text primary key check(environment in ('staging','production')),
 request_id uuid unique not null, actor uuid not null,
 before_fingerprint text not null, after_fingerprint text not null,
 reason text not null, recorded_at timestamptz not null default statement_timestamp()
);
alter table private.google_play_clean_v3_cutover_receipt_v1 enable row level security;
revoke all on table private.google_play_clean_v3_cutover_receipt_v1 from public,anon,authenticated,service_role;
create or replace function private.clean_google_play_cutover_state_v3()
returns jsonb language plpgsql stable security definer set search_path='' as $body$
declare actor uuid; lane text; project text; master boolean; active_count integer; state text; fingerprint text; immutable_fingerprint text; old bigint[]:=array[763000,1463000,2793000,5593000,11193000,22393000,45493000]::bigint[]; clean bigint[]:=array[700000,1400000,2800000,5600000,11200000,22400000,45500000]::bigint[];
begin
 actor:=private.assert_web_runtime_founder_v1();
 select environment,project_ref into strict lane,project from private.usd_instant_global_host_environment_v1 where singleton;
 if (lane,project) not in (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) or auth.jwt()->>'iss' is distinct from 'https://'||project||'.supabase.co/auth/v1' or not private.payment_admin_allowed(actor) then raise exception 'FOUNDER_ENVIRONMENT_REQUIRED' using errcode='42501';end if;
 select enabled into strict master from private.payment_controls where control_key='online_coin_purchase';
 if master is distinct from (lane='production') then raise exception 'PURCHASE_MASTER_CHANGED';end if;
 if (select md5(prosrc) from pg_proc where oid='public.owner_set_google_play_package_state(uuid,boolean,integer,text)'::regprocedure) is distinct from '3f7beec58273e69c794163bd30b48b38'
 or (select md5(prosrc) from pg_proc where oid='public.finalize_verified_google_play_purchase(jsonb)'::regprocedure) is distinct from '14c97c60badbb7d2446a8b0e605e9022'
 or (select md5(prosrc) from pg_proc where oid='public.resolve_google_play_recovery_intent(uuid,uuid)'::regprocedure) is distinct from '16f2a42d9e444b627e7637b757116567'
 or (select md5(prosrc) from pg_proc where oid='public.begin_google_play_purchase(uuid)'::regprocedure) is distinct from (case when lane='staging' then '6fd5463f05d9091faeb7d609bd5691ec' else 'a62fab8189993ca832402af38048bc52' end)
 or (select md5(prosrc) from pg_proc where oid='public.load_active_google_play_packages()'::regprocedure) is distinct from (case when lane='staging' then '792016e856450b2491107439eccdb1c9' else 'de4cc91de199bad6c966b278815e8d14' end)
 or (lane='staging' and (select md5(prosrc) from pg_proc where oid=to_regprocedure('private.google_play_package_approved_us_v2(text,text,integer,bigint,integer)')) is distinct from '16196968fb66c82d658d9d761b5a2e11')
 then raise exception 'RECEIPT_OR_CATALOGUE_AUTHORITY_CHANGED';end if;
 if (select count(*) from private.payment_packages where provider='google_play' and version=2)<>7
 or (select count(*) from private.payment_packages where provider='google_play' and version=3)<>7
 or (select count(*) from private.payment_packages where provider='google_play' and version=1)<>(case when lane='production' then 7 else 0 end)
 or exists(select 1 from private.payment_packages p where p.provider='google_play' and (p.version not in(1,2,3) or (p.version=1 and p.active) or p.display_order not between 1 and 7 or p.internal_code is distinct from 'tier_'||lpad(p.display_order::text,2,'0') or p.provider_product_id is distinct from 'funny_coins_tier_'||lpad(p.display_order::text,2,'0') or (p.version=2 and p.coin_amount is distinct from old[p.display_order]) or (p.version=3 and p.coin_amount is distinct from clean[p.display_order])))
 or (select count(distinct provider_product_id) from private.payment_packages where provider='google_play' and version=2)<>7
 or exists(select 1 from private.payment_packages n left join private.payment_packages o on o.provider=n.provider and o.version=2 and o.internal_code=n.internal_code where n.provider='google_play' and n.version=3 and (o.id is null or n.provider_product_id is distinct from o.provider_product_id or n.display_order is distinct from o.display_order))
 then raise exception 'PACKAGE_MATERIAL_DRIFT';end if;
 select count(*) into active_count from private.payment_packages where provider='google_play' and version=3 and active;
 if active_count=0 and not exists(select 1 from private.payment_packages where provider='google_play' and version=2 and active is distinct from (lane='production')) then state:='held';
 elsif active_count=7 and not exists(select 1 from private.payment_packages where provider='google_play' and version=2 and active) then state:='active';
 else raise exception 'PARTIAL_PACKAGE_CUTOVER';end if;
 select md5(jsonb_build_array(master,jsonb_agg(to_jsonb(p) order by p.version,p.display_order))::text),
 md5(jsonb_agg(to_jsonb(p)-'active'-'updated_at' order by p.version,p.display_order)::text)
 into fingerprint,immutable_fingerprint from private.payment_packages p where provider='google_play';
 return jsonb_build_object('environment',lane,'state',state,'fingerprint',fingerprint,'immutable_fingerprint',immutable_fingerprint,'master_enabled',master,'version',3,'coins',to_jsonb(clean),'activation_available',state='held' and not exists(select 1 from private.google_play_clean_v3_cutover_receipt_v1 r where r.environment=lane),'price_changed',false,'purchase_created',false);
end $body$;
revoke all on function private.clean_google_play_cutover_state_v3() from public,anon,authenticated,service_role;
create or replace function public.owner_load_clean_google_play_cutover_v3()
returns jsonb language sql stable security definer set search_path='' as $$select private.clean_google_play_cutover_state_v3()$$;
revoke all on function public.owner_load_clean_google_play_cutover_v3() from public,anon,service_role;
grant execute on function public.owner_load_clean_google_play_cutover_v3() to authenticated;
create or replace function public.owner_activate_clean_google_play_tiers_v3(p_expected_fingerprint text,p_request_id uuid,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $body$
declare actor uuid; before_state jsonb; after_state jsonb; lane text; r record; existing private.google_play_clean_v3_cutover_receipt_v1%rowtype;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_request_id is null or p_expected_fingerprint is null or p_expected_fingerprint !~ '^[0-9a-f]{32}$' or length(trim(coalesce(p_reason,''))) not between 12 and 500 then raise exception 'CUTOVER_EXPECTATION_INVALID';end if;
 -- Existing audited per-package state updates are composed in this single transaction.
 lock table private.payment_packages in share row exclusive mode;
 perform 1 from private.payment_controls where control_key='online_coin_purchase' for share;
 before_state:=private.clean_google_play_cutover_state_v3();lane:=before_state->>'environment';
 select * into existing from private.google_play_clean_v3_cutover_receipt_v1 where environment=lane;
 if found then
  if existing.request_id is distinct from p_request_id or existing.actor is distinct from actor or existing.before_fingerprint is distinct from p_expected_fingerprint or existing.reason is distinct from trim(p_reason) or before_state->>'state' is distinct from 'active' or before_state->>'fingerprint' is distinct from existing.after_fingerprint then raise exception 'CUTOVER_ALREADY_RECORDED_OR_CHANGED';end if;
  return before_state||jsonb_build_object('request_id',p_request_id,'replay',true);
 end if;
 if before_state->>'state' is distinct from 'held' or before_state->>'fingerprint' is distinct from p_expected_fingerprint or before_state->>'activation_available' is distinct from 'true' then raise exception 'STALE_OR_UNQUALIFIED_CUTOVER';end if;
 for r in select id,display_order from private.payment_packages where provider='google_play' and version=2 and active order by display_order loop
  perform public.owner_set_google_play_package_state(r.id,false,r.display_order,p_reason);
 end loop;
 for r in select id,display_order from private.payment_packages where provider='google_play' and version=3 and not active order by display_order loop
  perform public.owner_set_google_play_package_state(r.id,true,r.display_order,p_reason);
 end loop;
 after_state:=private.clean_google_play_cutover_state_v3();
 if after_state->>'state' is distinct from 'active' or after_state->>'immutable_fingerprint' is distinct from before_state->>'immutable_fingerprint' or after_state->'master_enabled' is distinct from before_state->'master_enabled' then raise exception 'CUTOVER_POSTCONDITION_FAILED';end if;
 insert into private.google_play_clean_v3_cutover_receipt_v1(environment,request_id,actor,before_fingerprint,after_fingerprint,reason) values(lane,p_request_id,actor,p_expected_fingerprint,after_state->>'fingerprint',trim(p_reason));
 return after_state||jsonb_build_object('request_id',p_request_id,'replay',false);
end $body$;
revoke all on function public.owner_activate_clean_google_play_tiers_v3(text,uuid,text) from public,anon,service_role;
grant execute on function public.owner_activate_clean_google_play_tiers_v3(text,uuid,text) to authenticated;
