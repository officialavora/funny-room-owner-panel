-- Current amounts are preserved. Future tier edits append a new policy version.
create table private.first_recharge_owner_revision_v2(singleton boolean primary key default true check(singleton),revision bigint not null default 1 check(revision>0));
insert into private.first_recharge_owner_revision_v2 default values;
alter table private.first_recharge_owner_revision_v2 enable row level security;
revoke all on private.first_recharge_owner_revision_v2 from public,anon,authenticated,service_role;
create function private.bump_first_recharge_owner_revision_v2() returns trigger language plpgsql security definer set search_path='' as $$begin update private.first_recharge_owner_revision_v2 set revision=revision+1 where singleton;return new;end$$;
revoke all on function private.bump_first_recharge_owner_revision_v2() from public,anon,authenticated,service_role;
create trigger first_recharge_owner_revision_v2 after update on private.first_recharge_program_v2 for each row when(old.* is distinct from new.*) execute function private.bump_first_recharge_owner_revision_v2();
alter table private.first_recharge_tiers_v2 drop constraint first_recharge_tiers_v2_check;
alter table private.first_recharge_tiers_v2 add constraint first_recharge_bonus_bounded_v2 check(bonus_coins between 1 and 1000000000);
create function private.first_recharge_history_readiness_v2() returns jsonb language plpgsql security definer set search_path='' as $fn$
declare missing_seller bigint;missing_google bigint;unresolved bigint;google_count bigint;google_ready boolean;result jsonb;
begin
 select count(*) into missing_seller from private.seller_transfers t where not exists(select 1 from private.first_recharge_receipts_v2 r where r.source_kind='seller_transfer' and r.source_id=t.id and r.user_id=t.recipient_id and r.base_coins=t.coin_amount);
 select count(*) into google_count from private.payment_orders where provider='google_play' and credited_at is not null;
 select count(*) into missing_google from private.payment_orders o where o.provider='google_play' and o.credited_at is not null and not exists(select 1 from private.first_recharge_receipts_v2 r where r.source_kind='google_play_purchase' and r.source_id=o.id and r.user_id=o.user_id and r.base_coins=o.coin_amount);
 select count(*) into unresolved from private.first_recharge_receipts_v2 r where r.state in('pending','review') or(r.state='eligible' and not exists(select 1 from private.first_recharge_effective_receipts_v2(r.user_id) valid where valid.id=r.id));
 google_ready:=google_count=0 or exists(select 1 from private.google_play_voided_cursor_v1 c where c.singleton and c.last_completed_at>=clock_timestamp()-interval '90 minutes' and c.last_completed_at<=clock_timestamp() and c.review_reason is null and c.initial_gap_from_ms is not null and c.initial_gap_to_ms is not null and c.initial_gap_reviewed_at is not null and c.initial_gap_review_basis is not null);
 result:=jsonb_build_object('missing_seller',missing_seller,'missing_google',missing_google,'unresolved_receipts',unresolved,'pending_reversal_reviews',(select count(*) from private.google_play_reversal_review_v1 where state='pending'),'google_orders',google_count,'google_history_ready',google_ready,'receipts',(select count(*) from private.first_recharge_receipts_v2),'evidence_version_sum',(select coalesce(sum(evidence_version),0)::text from private.first_recharge_receipts_v2));
 return result||jsonb_build_object('ready',missing_seller=0 and missing_google=0 and unresolved=0 and google_ready and not exists(select 1 from private.google_play_reversal_review_v1 where state='pending'));
end $fn$;
revoke all on function private.first_recharge_history_readiness_v2() from public,anon,authenticated,service_role;
create function public.owner_load_first_recharge_workspace_v2() returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p private.first_recharge_program_v2;history jsonb;tiers jsonb;rev bigint;fingerprint text;
begin
 select * into strict p from private.first_recharge_program_v2 where singleton;
 select revision into strict rev from private.first_recharge_owner_revision_v2 where singleton;
 history:=private.first_recharge_history_readiness_v2();
 select coalesce(jsonb_agg(jsonb_build_object('tier_key',tier_key,'threshold_coins',threshold_coins::text,'bonus_coins',bonus_coins::text) order by threshold_coins),'[]') into tiers from private.first_recharge_tiers_v2 where policy_version=p.policy_version;
 fingerprint:=encode(extensions.digest(jsonb_build_array(to_jsonb(p),history,rev)::text,'sha256'),'hex');
 return jsonb_build_object('actor_id',a,'enabled',p.enabled,'self_recharge_policy',p.self_recharge_policy,'history_approved',p.history_approved,'calculation_configured',p.calculation_configured,'policy_version',p.policy_version::text,'revision',rev::text,'tiers',tiers,'history',history,'history_fingerprint',fingerprint);
end $fn$;
create function public.owner_save_first_recharge_policy_v2(p_config jsonb,p_expected_revision bigint,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p private.first_recharge_program_v2;rev bigint;v bigint;before_row jsonb;oldtiers jsonb;tiers jsonb;item jsonb;last_threshold bigint:=0;threshold bigint;bonus bigint;new_enabled boolean;new_self text;seen text[]:=array[]::text[];
begin
 if p_config is null or jsonb_typeof(p_config)<>'object' or p_config-array['enabled','self_recharge_policy','tiers']<>'{}'::jsonb or jsonb_typeof(p_config->'enabled') is distinct from 'boolean' or jsonb_typeof(p_config->'tiers') is distinct from 'array' or jsonb_array_length(p_config->'tiers') not between 1 and 5 or p_expected_revision is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'FIRST_RECHARGE_POLICY_INVALID' using errcode='22023';end if;
 new_enabled:=(p_config->>'enabled')::boolean;new_self:=p_config->>'self_recharge_policy';
 if new_self is null or new_self not in('excluded','included') then raise exception 'EXPLICIT_SELF_RECHARGE_POLICY_REQUIRED' using errcode='22023';end if;
 tiers:='[]';
 for item in select value from jsonb_array_elements(p_config->'tiers') loop
  if jsonb_typeof(item)<>'object' or item-array['tier_key','threshold_coins','bonus_coins']<>'{}'::jsonb or coalesce(item->>'tier_key','')!~'^[a-z][a-z0-9_]{0,79}$' or coalesce(item->>'threshold_coins','')!~'^[1-9][0-9]{0,18}$' or coalesce(item->>'bonus_coins','')!~'^[1-9][0-9]{0,9}$' then raise exception 'FIRST_RECHARGE_TIER_INVALID' using errcode='22023';end if;
  threshold:=(item->>'threshold_coins')::bigint;bonus:=(item->>'bonus_coins')::bigint;
  if threshold<=last_threshold or bonus>1000000000 or item->>'tier_key'=any(seen) then raise exception 'FIRST_RECHARGE_TIER_ORDER_OR_AMOUNT_INVALID' using errcode='22023';end if;
  last_threshold:=threshold;seen:=array_append(seen,item->>'tier_key');tiers:=tiers||jsonb_build_array(jsonb_build_object('tier_key',item->>'tier_key','threshold_coins',threshold::text,'bonus_coins',bonus::text));
 end loop;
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
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'first_recharge.policy','reward_policy','first_recharge_v2',jsonb_build_object('reason',btrim(p_reason),'before',before_row,'previous_tiers',oldtiers,'after_tiers',tiers,'new_policy_version',v));
 return public.owner_load_first_recharge_workspace_v2();
end $fn$;
create function public.owner_approve_first_recharge_history_v2(p_expected_revision bigint,p_fingerprint text,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();snapshot jsonb;
begin
 if p_expected_revision is null or p_fingerprint is null or p_fingerprint!~'^[a-f0-9]{64}$' or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'FIRST_RECHARGE_REVIEW_INVALID' using errcode='22023';end if;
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

CREATE OR REPLACE FUNCTION private.first_recharge_refresh_v2(p_user uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c private.first_recharge_program_v2%rowtype; a private.first_recharge_claims_v2%rowtype;
 t private.first_recharge_tiers_v2%rowtype; opt private.first_recharge_options_v2%rowtype; total bigint; tier jsonb; menu jsonb; v_state text; reason text;
begin
 select * into c from private.first_recharge_program_v2 where singleton;
 select coalesce(sum(base_coins),0)::bigint into total from private.first_recharge_effective_receipts_v2(p_user);
 select coalesce(jsonb_agg(jsonb_build_object('tier_key',tier_key,'threshold_coins',threshold_coins::text,'bonus_coins',bonus_coins::text) order by threshold_coins),'[]'::jsonb) into menu from private.first_recharge_tiers_v2 where policy_version=c.policy_version;
 select * into a from private.first_recharge_claims_v2 where user_id=p_user;
 if found then
  if a.state='awarded' and exists(select 1 from private.first_recharge_option_receipts_v2 p where p.option_id=a.option_id and not exists(select 1 from private.first_recharge_effective_receipts_v2(p_user) r where r.id=p.receipt_id)) then
   update private.first_recharge_claims_v2 set state='review' where user_id=p_user; a.state:='review';
  end if;
  select * into opt from private.first_recharge_options_v2 where id=a.option_id;
  total:=a.cumulative_coins;
  select coalesce(jsonb_agg(jsonb_build_object('tier_key',tier_key,'threshold_coins',threshold_coins::text,'bonus_coins',bonus_coins::text) order by threshold_coins),'[]'::jsonb) into menu from private.first_recharge_tiers_v2 where policy_version=opt.policy_version;
  v_state:=case when a.state='awarded' then 'awarded' else 'review' end;
  tier:=jsonb_build_object('option_id',opt.id,'tier_key',opt.option_key,'threshold_coins',opt.qualifying_coins::text,'bonus_coins',a.bonus_coins::text);
 else
  -- Serialize operational coverage changes through the Claim transaction.
  perform 1 from private.google_play_voided_cursor_v1 where singleton for share;
  select coalesce(sum(base_coins),0)::bigint into total from private.first_recharge_preclaim_receipts_v2(p_user);
  if not c.enabled or not c.calculation_configured or not c.history_approved then v_state:='disabled';reason:='PROGRAM_REVIEW_NOT_COMPLETE';
  else
   select * into t from private.first_recharge_tiers_v2 where policy_version=c.policy_version and threshold_coins<=total order by threshold_coins desc limit 1;
   if found then
    insert into private.first_recharge_options_v2(user_id,policy_version,option_key,state,qualifying_coins,bonus_coins)
    values(p_user,c.policy_version,t.tier_key,'claimable',t.threshold_coins,t.bonus_coins)
    on conflict(user_id,policy_version,option_key) do update set state='claimable'
    returning * into opt;
    update private.first_recharge_options_v2 set state='invalidated' where user_id=p_user and id<>opt.id;
    tier:=jsonb_build_object('option_id',opt.id,'tier_key',opt.option_key,'threshold_coins',opt.qualifying_coins::text,'bonus_coins',opt.bonus_coins::text);
    v_state:='claimable';
   else
    update private.first_recharge_options_v2 set state='invalidated' where user_id=p_user;
    v_state:=case when exists(select 1 from private.first_recharge_receipts_v2 r where r.user_id=p_user and (r.state in('pending','review') or (r.state='eligible' and not exists(select 1 from private.first_recharge_preclaim_receipts_v2(p_user) valid where valid.id=r.id)))) then 'pending' else 'eligible' end;
   end if;
   if exists(select 1 from private.payment_risk_profiles where user_id=p_user and (state in('restricted','blocked') or outstanding_coin_debt>0)) then v_state:='pending';reason:='PAYMENT_RISK_REVIEW'; end if;
  end if;
 end if;
 return jsonb_build_object('schema_version',2,'user_id',p_user,'reward_kind','coins','threshold_unit','credited_coins','state',v_state,'reason',reason,'cumulative_coins',total::text,'bonus_bps',(select case when count(distinct bonus_coins::numeric*10000/threshold_coins)=1 then min(bonus_coins::numeric*10000/threshold_coins) else null end from private.first_recharge_tiers_v2 where policy_version=coalesce(opt.policy_version,c.policy_version)),'lifetime_claimed',a.user_id is not null,'can_claim',v_state='claimable','current_tier',tier,'tiers',menu);
end $function$
;
