do $$begin
 if encode(extensions.digest(pg_get_functiondef('private.first_recharge_refresh_v2(uuid)'::regprocedure),'sha256'),'hex')<>'3cf86a7ae40782606928ab4b4dfeae8796494de4285257feb08d05f5b6a1880c' then raise exception 'FIRST_RECHARGE_DEPENDENCY_DRIFT';end if;
 if encode(extensions.digest(pg_get_functiondef('public.claim_my_first_recharge_v2(uuid)'::regprocedure),'sha256'),'hex')<>'8f191a7588938382fd0a5fa5df3bb84300cc9681fadf7ede03d28ab706f85ee5' then raise exception 'FIRST_RECHARGE_DEPENDENCY_DRIFT';end if;
end $$;
alter table private.google_play_voided_cursor_v1 add column initial_gap_reviewed_at timestamptz,
 add column initial_gap_review_basis text check(initial_gap_review_basis in('NO_CANONICAL_GOOGLE_HISTORY','VERIFIED_PROVIDER_HISTORY')),
 add constraint google_play_initial_gap_review_pair check((initial_gap_reviewed_at is null)=(initial_gap_review_basis is null));
-- Caller holds wallet then cursor SHARE; no mutation or public/service grant.
create function private.first_recharge_preclaim_receipts_v2(p_user uuid)
returns setof private.first_recharge_receipts_v2 language sql volatile security definer set search_path='' as $$
 select r.* from private.first_recharge_effective_receipts_v2(p_user) r
 where r.source_kind='seller_transfer' or exists(select 1 from private.google_play_voided_cursor_v1 c
 where c.singleton and c.last_completed_at>=clock_timestamp()-interval '90 minutes'
 and c.last_completed_at<=clock_timestamp() and c.review_reason is null
 and c.initial_gap_from_ms is not null and c.initial_gap_to_ms is not null
 and c.initial_gap_reviewed_at is not null and c.initial_gap_review_basis is not null)
$$;
revoke all on function private.first_recharge_preclaim_receipts_v2(uuid) from public,anon,authenticated,service_role;
create or replace function private.first_recharge_refresh_v2(p_user uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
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
 return jsonb_build_object('schema_version',2,'user_id',p_user,'reward_kind','coins','threshold_unit','credited_coins','state',v_state,'reason',reason,'cumulative_coins',total::text,'bonus_bps',100,'lifetime_claimed',a.user_id is not null,'can_claim',v_state='claimable','current_tier',tier,'tiers',menu);
end $$;
revoke all on function private.first_recharge_refresh_v2(uuid) from public,anon,authenticated,service_role;

create or replace function public.claim_my_first_recharge_v2(p_option_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); status jsonb; a private.first_recharge_claims_v2%rowtype; opt private.first_recharge_options_v2%rowtype; b bigint;e uuid;
begin
 if me is null then raise exception 'authentication required' using errcode='42501'; end if;
 -- All canonical recharge/reversal hooks take recipient wallet lock before eligibility.
 -- Claim intentionally does not take an order lock AFTER wallet: no order/wallet inversion.
 select coin_balance into b from public.wallets where user_id=me for update;
 if b is null then raise exception 'FIRST_RECHARGE_NOT_CLAIMABLE';end if;
 select * into a from private.first_recharge_claims_v2 where user_id=me;
 if found then return private.first_recharge_refresh_v2(me)||jsonb_build_object('duplicate',true);end if;
 status:=private.first_recharge_refresh_v2(me);
 if status->>'state'<>'claimable' then raise exception 'FIRST_RECHARGE_NOT_CLAIMABLE';end if;
 if p_option_id is null or p_option_id::text is distinct from status->'current_tier'->>'option_id' then raise exception 'CHOICE_CHANGED';end if;
 select * into opt from private.first_recharge_options_v2 where id=p_option_id and user_id=me and state='claimable';
 if not found then raise exception 'CHOICE_CHANGED';end if;
 -- Snapshot every contributing eligible receipt/version. No arbitrary per-receipt choice.
 insert into private.first_recharge_option_receipts_v2(option_id,receipt_id,user_id,evidence_version,source_kind,source_id,wallet_entry_id,base_coins)
 select opt.id,r.id,me,r.evidence_version,r.source_kind,r.source_id,r.wallet_entry_id,r.base_coins from private.first_recharge_preclaim_receipts_v2(me) r;
 -- If freshness expires between status and proof, reject and roll back the entire Claim.
 if (select coalesce(sum(base_coins),0)::bigint from private.first_recharge_option_receipts_v2 where option_id=opt.id)<>(status->>'cumulative_coins')::bigint then raise exception 'CHOICE_CHANGED';end if;
 update public.wallets set coin_balance=coin_balance+opt.bonus_coins,updated_at=now() where user_id=me returning coin_balance into b;
 insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
 values(me,'adjustment',opt.bonus_coins,0,'first_recharge_bonus_v2',opt.id::text,me,'One lifetime cumulative recharge tier Claim; separate bonus') returning id into e;
 insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note)
 values(me,'coin',opt.bonus_coins,b,'first_recharge_bonus_v2','first_recharge_bonus_v2',opt.id::text,me,'Tier reward, not a percentage of excess aggregate');
 insert into private.first_recharge_claims_v2(user_id,option_id,bonus_coins,wallet_entry_id,cumulative_coins)
 values(me,opt.id,opt.bonus_coins,e,(status->>'cumulative_coins')::bigint);
 update private.first_recharge_options_v2 set state='invalidated' where user_id=me;
 return private.first_recharge_refresh_v2(me)||jsonb_build_object('duplicate',false);
end $$;
revoke all on function public.claim_my_first_recharge_v2(uuid) from public,anon,service_role;
grant execute on function public.claim_my_first_recharge_v2(uuid) to authenticated;


