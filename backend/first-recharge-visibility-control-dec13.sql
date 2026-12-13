insert into public.feature_flags(key,enabled,config) values('first_recharge_claim',false,'{}') on conflict(key) do nothing;
create trigger first_recharge_visibility_revision_v2 after update on public.feature_flags for each row when(old.key='first_recharge_claim' and old.* is distinct from new.*) execute function private.bump_first_recharge_owner_revision_v2();
create or replace function public.owner_load_first_recharge_workspace_v2() returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p private.first_recharge_program_v2;f public.feature_flags;history jsonb;tiers jsonb;rev bigint;fingerprint text;
begin
 select * into strict f from public.feature_flags where key='first_recharge_claim' for share;
 select * into strict p from private.first_recharge_program_v2 where singleton for share;
 select revision into strict rev from private.first_recharge_owner_revision_v2 where singleton for share;
 history:=private.first_recharge_history_readiness_v2();
 select coalesce(jsonb_agg(jsonb_build_object('tier_key',tier_key,'threshold_coins',threshold_coins::text,'bonus_coins',bonus_coins::text) order by threshold_coins),'[]') into tiers from private.first_recharge_tiers_v2 where policy_version=p.policy_version;
 fingerprint:=encode(extensions.digest(jsonb_build_array(to_jsonb(p),history,rev)::text,'sha256'),'hex');
 return jsonb_build_object('actor_id',a,'panel_visible',f.enabled,'enabled',p.enabled,'self_recharge_policy',p.self_recharge_policy,'history_approved',p.history_approved,'calculation_configured',p.calculation_configured,'policy_version',p.policy_version::text,'revision',rev::text,'tiers',tiers,'history',history,'history_fingerprint',fingerprint);
end $fn$;
create or replace function public.owner_save_first_recharge_policy_v2(p_config jsonb,p_expected_revision bigint,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p private.first_recharge_program_v2;rev bigint;v bigint;before_row jsonb;oldtiers jsonb;tiers jsonb;item jsonb;last_threshold bigint:=0;threshold bigint;bonus bigint;new_enabled boolean;new_visible boolean;new_self text;seen text[]:=array[]::text[];
begin
 if p_config is null or jsonb_typeof(p_config)<>'object' or p_config-array['enabled','panel_visible','self_recharge_policy','tiers']<>'{}'::jsonb or jsonb_typeof(p_config->'enabled') is distinct from 'boolean' or jsonb_typeof(p_config->'tiers') is distinct from 'array' or jsonb_array_length(p_config->'tiers') not between 1 and 5 or p_expected_revision is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'FIRST_RECHARGE_POLICY_INVALID' using errcode='22023';end if;
 if p_config ? 'panel_visible' and jsonb_typeof(p_config->'panel_visible') is distinct from 'boolean' then raise exception 'FIRST_RECHARGE_VISIBILITY_INVALID' using errcode='22023';end if;
 new_enabled:=(p_config->>'enabled')::boolean;new_self:=p_config->>'self_recharge_policy';
 if new_self is null or new_self not in('excluded','included') then raise exception 'EXPLICIT_SELF_RECHARGE_POLICY_REQUIRED' using errcode='22023';end if;
 tiers:='[]';
 for item in select value from jsonb_array_elements(p_config->'tiers') loop
  if jsonb_typeof(item)<>'object' or item-array['tier_key','threshold_coins','bonus_coins']<>'{}'::jsonb or coalesce(item->>'tier_key','')!~'^[a-z][a-z0-9_]{0,79}$' or coalesce(item->>'threshold_coins','')!~'^[1-9][0-9]{0,18}$' or coalesce(item->>'bonus_coins','')!~'^[1-9][0-9]{0,9}$' then raise exception 'FIRST_RECHARGE_TIER_INVALID' using errcode='22023';end if;
  threshold:=(item->>'threshold_coins')::bigint;bonus:=(item->>'bonus_coins')::bigint;
  if threshold<=last_threshold or bonus>1000000000 or item->>'tier_key'=any(seen) then raise exception 'FIRST_RECHARGE_TIER_ORDER_OR_AMOUNT_INVALID' using errcode='22023';end if;
  last_threshold:=threshold;seen:=array_append(seen,item->>'tier_key');tiers:=tiers||jsonb_build_array(jsonb_build_object('tier_key',item->>'tier_key','threshold_coins',threshold::text,'bonus_coins',bonus::text));
 end loop;
 select enabled into strict new_visible from public.feature_flags where key='first_recharge_claim' for update;
 new_visible:=coalesce((p_config->>'panel_visible')::boolean,new_visible);
 select * into strict p from private.first_recharge_program_v2 where singleton for update;
 select revision into strict rev from private.first_recharge_owner_revision_v2 where singleton for update;
 if rev<>p_expected_revision then raise exception 'FIRST_RECHARGE_POLICY_CHANGED_REFRESH' using errcode='40001';end if;
 if new_enabled and not p.history_approved then raise exception 'FIRST_RECHARGE_HISTORY_REVIEW_REQUIRED' using errcode='22023';end if;
 before_row:=to_jsonb(p);
 select jsonb_agg(jsonb_build_object('tier_key',tier_key,'threshold_coins',threshold_coins::text,'bonus_coins',bonus_coins::text) order by threshold_coins) into oldtiers from private.first_recharge_tiers_v2 where policy_version=p.policy_version;
 v:=p.policy_version;
 if oldtiers is distinct from tiers then
  v:=v+1;
  insert into private.first_recharge_tiers_v2(policy_version,tier_key,threshold_coins,bonus_coins) select v,x->>'tier_key',(x->>'threshold_coins')::bigint,(x->>'bonus_coins')::bigint from jsonb_array_elements(tiers)x;
 end if;
 if p.self_recharge_policy is distinct from new_self then
  update private.first_recharge_receipts_v2 r set state=case when new_self='included' then 'eligible' else 'excluded' end,reason=case when new_self='included' then 'SELF_RECHARGE_INCLUDED_BY_OWNER' else 'SELF_RECHARGE_EXCLUDED_BY_OWNER' end,evidence_version=evidence_version+1 from private.seller_transfers t where r.source_kind='seller_transfer' and r.source_id=t.id and t.seller_id=t.recipient_id and r.reason in('SELF_RECHARGE_POLICY_UNRESOLVED','SELF_RECHARGE_INCLUDED_BY_OWNER','SELF_RECHARGE_EXCLUDED_BY_OWNER') and not exists(select 1 from public.wallet_entries w where w.user_id=r.user_id and w.reference_type='seller_transfer' and w.reference_id=r.source_id::text and w.coin_delta<0);
 end if;
 update private.first_recharge_program_v2 set enabled=new_enabled,self_recharge_policy=new_self,policy_version=v where singleton;
 update public.feature_flags set enabled=new_visible,updated_at=clock_timestamp() where key='first_recharge_claim' and enabled is distinct from new_visible;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'first_recharge.policy','reward_policy','first_recharge_v2',jsonb_build_object('reason',btrim(p_reason),'before',before_row,'previous_tiers',oldtiers,'after_tiers',tiers,'new_policy_version',v,'panel_visible',new_visible));
 return public.owner_load_first_recharge_workspace_v2();
end $fn$;
create or replace function public.owner_approve_first_recharge_history_v2(p_expected_revision bigint,p_fingerprint text,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();snapshot jsonb;
begin
 if p_expected_revision is null or p_fingerprint is null or p_fingerprint!~'^[a-f0-9]{64}$' or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'FIRST_RECHARGE_REVIEW_INVALID' using errcode='22023';end if;
 perform 1 from public.feature_flags where key='first_recharge_claim' for share;
 perform 1 from private.first_recharge_program_v2 where singleton for update;
 perform 1 from private.first_recharge_owner_revision_v2 where singleton for update;
 snapshot:=public.owner_load_first_recharge_workspace_v2();
 if snapshot->>'revision'<>p_expected_revision::text or snapshot->>'history_fingerprint'<>p_fingerprint then raise exception 'FIRST_RECHARGE_HISTORY_CHANGED_REFRESH' using errcode='40001';end if;
 if snapshot->'history'->>'ready'<>'true' then raise exception 'FIRST_RECHARGE_HISTORY_NOT_READY' using errcode='22023';end if;
 update private.first_recharge_program_v2 set history_approved=true where singleton;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'first_recharge.history_reviewed','reward_policy','first_recharge_v2',jsonb_build_object('reason',btrim(p_reason),'fingerprint',p_fingerprint,'history',snapshot->'history'));
 return public.owner_load_first_recharge_workspace_v2();
end $fn$;
revoke all on function public.owner_load_first_recharge_workspace_v2(),public.owner_save_first_recharge_policy_v2(jsonb,bigint,text),public.owner_approve_first_recharge_history_v2(bigint,text,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_first_recharge_workspace_v2(),public.owner_save_first_recharge_policy_v2(jsonb,bigint,text),public.owner_approve_first_recharge_history_v2(bigint,text,text) to authenticated;
notify pgrst,'reload schema';
