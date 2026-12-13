-- Production first-recharge parity, reviewed against current Stage payment hook definitions. New policy stays OFF.
DO $guard$ BEGIN
IF pg_get_functiondef('public.apply_verified_google_play_reversal(jsonb)'::regprocedure) IS DISTINCT FROM $baseline_apply_verified_google_play_reversal$CREATE OR REPLACE FUNCTION public.apply_verified_google_play_reversal(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ord private.payment_orders%rowtype; lot private.payment_coin_lots%rowtype; bal bigint; recoverable bigint; liability bigint; entry_id uuid; ev text;
begin
 if auth.role()<>'service_role' then raise exception 'service role required' using errcode='42501'; end if;
 ev:=p->>'event_key';
 if exists(select 1 from private.payment_events where provider='google_play' and event_key=ev) then return jsonb_build_object('duplicate',true); end if;
 select * into ord from private.payment_orders where provider='google_play' and provider_token_hash=encode(extensions.digest(p->>'purchase_token','sha256'),'hex') for update;
 if not found then raise exception 'unknown purchase token'; end if;
 if ord.status in ('refunded','disputed','chargeback','reversed','cancelled') then
   insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence)
   values(ord.id,'google_play',ev,'duplicate_terminal_signal',ord.status,ord.status,p-'purchase_token');
   return jsonb_build_object('duplicate',true,'terminal_status',ord.status);
 end if;
 select * into lot from private.payment_coin_lots where payment_order_id=ord.id for update;
 select coin_balance into bal from public.wallets where user_id=ord.user_id for update;
 recoverable:=least(greatest(lot.credited_coins-lot.allocated_coins-lot.recovered_coins,0),greatest(bal,0));
 liability:=lot.credited_coins-lot.recovered_coins-recoverable;
 if recoverable>0 then
   perform set_config('funny.payment_recovery','on',true);
   update public.wallets set coin_balance=coin_balance-recoverable,updated_at=now() where user_id=ord.user_id returning coin_balance into bal;
   insert into public.wallet_entries(user_id,kind,coin_delta,reference_type,reference_id,actor_id,note)
   values(ord.user_id,'refund',-recoverable,'google_play_reversal',ord.id::text,ord.user_id,'Verified Google Play reversal recovery') returning id into entry_id;
   insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note)
   values(ord.user_id,'coin',-recoverable,bal,'google_play_reversal','google_play_purchase',ord.id::text,ord.user_id,'Verified reversal; history preserved');
   update private.payment_coin_lots set recovered_coins=recovered_coins+recoverable where id=lot.id;
 end if;
 if liability>0 then
   insert into private.payment_debts(payment_order_id,user_id,liability_coins,reason) values(ord.id,ord.user_id,liability,p->>'reason');
   insert into private.payment_risk_profiles(user_id,state,outstanding_coin_debt,reason) values(ord.user_id,'restricted',liability,p->>'reason')
   on conflict(user_id) do update set state='restricted',outstanding_coin_debt=private.payment_risk_profiles.outstanding_coin_debt+excluded.outstanding_coin_debt,reason=excluded.reason,updated_at=now();
 end if;
 update private.payment_orders set status=p->>'status',updated_at=now() where id=ord.id;
 insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence)
 values(ord.id,'google_play',ev,'verified_reversal',ord.status,p->>'status',p-'purchase_token');
 return jsonb_build_object('duplicate',false,'recovered_coins',recoverable,'liability_coins',liability,'risk_state',case when liability>0 then 'restricted' else 'clear' end);
end $function$
$baseline_apply_verified_google_play_reversal$ THEN RAISE EXCEPTION 'STAGE_PAYMENT_BASELINE_CHANGED';END IF;
IF pg_get_functiondef('public.finalize_verified_google_play_purchase(jsonb)'::regprocedure) IS DISTINCT FROM $baseline_finalize_verified_google_play_purchase$CREATE OR REPLACE FUNCTION public.finalize_verified_google_play_purchase(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare pkg private.payment_packages%rowtype; ord private.payment_orders%rowtype; intent private.payment_purchase_intents%rowtype; bal bigint; entry_id uuid; token_hash text; begin if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service role required' using errcode='42501'; end if; if p->>'purchase_state'<>'PURCHASED' then raise exception 'purchase is not PURCHASED'; end if; token_hash:=encode(extensions.digest(p->>'purchase_token','sha256'),'hex'); select * into ord from private.payment_orders where provider='google_play' and provider_token_hash=token_hash for update; if found and ord.credited_at is not null then return jsonb_build_object('payment_order_id',ord.id,'credited',false,'duplicate',true); end if; select * into intent from private.payment_purchase_intents where id=(p->>'intent_id')::uuid for update; if not found or intent.status<>'open' or (intent.expires_at<now() and (p->>'purchased_at')::timestamptz>intent.expires_at) then raise exception 'PURCHASE_INTENT_INVALID' using errcode='P0001'; end if; if intent.user_id<>(p->>'user_id')::uuid or intent.package_id<>(p->>'package_id')::uuid then raise exception 'purchase intent identity mismatch'; end if; select * into pkg from private.payment_packages where id=intent.package_id and provider='google_play' for share; if not found or pkg.provider_product_id<>p->>'product_id' or intent.product_id<>p->>'product_id' or intent.coin_amount<>pkg.coin_amount then raise exception 'product/package snapshot mismatch'; end if; if ord.id is not null and ord.user_id<>(p->>'user_id')::uuid then raise exception 'purchase token already belongs to another user'; end if; if ord.id is null then insert into private.payment_orders(user_id,package_id,provider,provider_token_hash,provider_token,provider_order_id,product_id,package_version,coin_amount,amount_micros,currency,status,purchased_at,verified_at) values(intent.user_id,pkg.id,'google_play',token_hash,p->>'purchase_token',nullif(p->>'order_id',''),intent.product_id,intent.package_version,intent.coin_amount,nullif(p->>'amount_micros','')::bigint,nullif(p->>'currency',''),'paid',(p->>'purchased_at')::timestamptz,now()) returning * into ord; else update private.payment_orders set status='paid',verified_at=now(),updated_at=now() where id=ord.id returning * into ord; end if; insert into public.wallets(user_id,coin_balance,earned_balance) values(ord.user_id,0,0) on conflict(user_id) do nothing; update public.wallets set coin_balance=coin_balance+intent.coin_amount,updated_at=now() where user_id=ord.user_id returning coin_balance into bal; insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(ord.user_id,'recharge',intent.coin_amount,0,'google_play_purchase',ord.id::text,ord.user_id,'Verified Google Play recharge') returning id into entry_id; insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note) values(ord.user_id,'coin',intent.coin_amount,bal,'google_play_recharge','google_play_purchase',ord.id::text,ord.user_id,'Server-verified Google Play purchase'); insert into private.payment_coin_lots(payment_order_id,user_id,wallet_entry_id,credited_coins) values(ord.id,ord.user_id,entry_id,intent.coin_amount); update private.payment_orders set credited_at=now(),updated_at=now() where id=ord.id; update private.payment_purchase_intents set status='consumed',consumed_at=now(),payment_order_id=ord.id where id=intent.id; insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence) values(ord.id,'google_play','credit:'||token_hash,'verified_credit',null,'paid',jsonb_build_object('wallet_entry_id',entry_id,'intent_id',intent.id)); return jsonb_build_object('payment_order_id',ord.id,'credited',true,'duplicate',false,'coins',intent.coin_amount); end $function$
$baseline_finalize_verified_google_play_purchase$ THEN RAISE EXCEPTION 'STAGE_PAYMENT_BASELINE_CHANGED';END IF;
IF pg_get_functiondef('public.seller_recharge_user(bigint,bigint,text)'::regprocedure) IS DISTINCT FROM $baseline_seller_recharge_user$CREATE OR REPLACE FUNCTION public.seller_recharge_user(p_public_id bigint, p_amount bigint, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_me uuid:=auth.uid();
  v_recipient uuid;
  v_recipient_name text;
  v_recipient_avatar text;
  v_allowed boolean:=false;
  v_seller_balance bigint;
  v_user_balance bigint;
  v_transfer uuid;
  v_max bigint:=1000000000000;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  select coalesce((value->>'seller_recharge_max')::bigint,1000000000000)
    into v_max from private.policy_settings where policy_key='finance.recharge_limits_v1';
  v_max:=coalesce(v_max,1000000000000);
  if p_amount is null or p_amount<1 then raise exception 'Recharge amount must be positive'; end if;
  if p_amount>v_max then raise exception 'Recharge amount exceeds Owner safety limit (%)',v_max; end if;

  v_allowed := private.is_founder(v_me) or exists(
    select 1
    from private.role_assignments ra
    join private.role_permissions rp on rp.role_key=ra.role_key
    where ra.user_id=v_me
      and ra.role_key in ('coin_seller','merchant')
      and rp.permission_key='seller.recharge'
      and ra.status in ('active','temporary')
      and (ra.starts_at is null or ra.starts_at<=now())
      and (ra.expires_at is null or ra.expires_at>now())
  );
  if not v_allowed then raise exception 'Seller access required'; end if;

  select p.id,p.display_name,p.avatar_url
    into v_recipient,v_recipient_name,v_recipient_avatar
  from public.profiles p
  where p.public_id=p_public_id and p.status='active';
  if v_recipient is null then raise exception 'Recipient ID not found'; end if;

  insert into private.financial_accounts(user_id,account_type,balance)
  values(v_me,'seller_balance',0)
  on conflict(user_id,account_type) do nothing;

  update private.financial_accounts
  set balance=balance-p_amount,updated_at=now()
  where user_id=v_me and account_type='seller_balance' and balance>=p_amount
  returning balance into v_seller_balance;
  if not found then raise exception 'Insufficient seller balance'; end if;

  insert into public.wallets(user_id,coin_balance,earned_balance)
  values(v_recipient,p_amount,0)
  on conflict(user_id) do update
    set coin_balance=public.wallets.coin_balance+excluded.coin_balance,updated_at=now()
  returning coin_balance into v_user_balance;

  insert into private.seller_transfers(seller_id,recipient_id,coin_amount,seller_balance_after,note)
  values(v_me,v_recipient,p_amount,v_seller_balance,left(coalesce(p_note,''),500))
  returning id into v_transfer;

  insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note)
  values(v_me,'seller_balance',-p_amount,v_seller_balance,'seller_recharge','seller_transfer',v_transfer::text,v_me,left(coalesce(nullif(p_note,''),'Seller recharge'),500));

  insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
  values(v_recipient,'recharge',p_amount,0,'seller_transfer',v_transfer::text,v_me,'Coin Seller recharge');

  insert into public.audit_log(actor_id,action,target_type,target_id,metadata)
  values(v_me,'seller_recharge','user',v_recipient::text,jsonb_build_object('recipient_public_id',p_public_id,'amount',p_amount,'transfer_id',v_transfer,'seller_balance_after',v_seller_balance));

  return jsonb_build_object(
    'transfer_id',v_transfer,
    'recipient_id',v_recipient,
    'recipient_public_id',p_public_id,
    'recipient_name',v_recipient_name,
    'recipient_avatar_url',v_recipient_avatar,
    'amount',p_amount,
    'recipient_coin_balance',v_user_balance,
    'seller_balance',v_seller_balance,
    'safety_limit',v_max
  );
end
$function$
$baseline_seller_recharge_user$ THEN RAISE EXCEPTION 'STAGE_PAYMENT_BASELINE_CHANGED';END IF;
END $guard$;-- Sanitized review-only observations. Never a full-reversal instruction or payout.
create table private.google_play_reversal_review_v1 (
 event_key text primary key,
 token_hash text not null check(token_hash ~ '^[a-f0-9]{64}$'),
 evidence jsonb not null,
 state text not null default 'pending' check(state in('pending','resolved')),
 recorded_at timestamptz not null default clock_timestamp()
);
create index google_play_reversal_review_token_idx on private.google_play_reversal_review_v1(token_hash) where state='pending';
revoke all on private.google_play_reversal_review_v1 from public,anon,authenticated,service_role;
create function public.record_google_play_reversal_review_v1(p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare previous jsonb; inserted boolean; order_id uuid;
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'service role required' using errcode='42501'; end if;
 if jsonb_typeof(p) is distinct from 'object' or p-array['event_key','token_hash','source','reason','provider_order_id','event_time_ms','product_type','refund_type','voided_quantity'] <> '{}'::jsonb
 or coalesce(p->>'event_key','')!~'^(rtdn-review:|voided-review:).+$' or length(p->>'event_key')>500
 or coalesce(p->>'token_hash','')!~'^[a-f0-9]{64}$'
 or coalesce(p->>'source','') not in('rtdn','voided_api')
 or coalesce(p->>'reason','') not in('PARTIAL_REFUND','UNSUPPORTED_PRODUCT','UNKNOWN_REFUND_TYPE')
 or length(coalesce(p->>'provider_order_id',''))>500
 or (p->>'event_time_ms' is not null and p->>'event_time_ms'!~'^[0-9]{1,20}$')
 or (p->>'voided_quantity' is not null and p->>'voided_quantity'!~'^[1-9][0-9]{0,18}$')
 or (p->>'product_type' is not null and p->>'product_type'!~'^[0-9]{1,9}$')
 or (p->>'refund_type' is not null and p->>'refund_type'!~'^[0-9]{1,9}$') then raise exception 'REVIEW_EVIDENCE_INVALID'; end if;
 perform pg_advisory_xact_lock(hashtextextended('google-play-terminal:'||(p->>'token_hash'),0));
 select id into order_id from private.payment_orders where provider='google_play' and provider_token_hash=p->>'token_hash' for update;
 perform 1 from public.wallets where user_id=(select user_id from private.payment_orders where id=order_id) for update;
 insert into private.google_play_reversal_review_v1(event_key,token_hash,evidence) values(p->>'event_key',p->>'token_hash',p) on conflict(event_key) do nothing;
 inserted:=found;
 select evidence into previous from private.google_play_reversal_review_v1 where event_key=p->>'event_key';
 if previous is distinct from p then raise exception 'REVIEW_EVIDENCE_CONFLICT'; end if;
 return jsonb_build_object('recorded',true,'duplicate',not inserted,'review_required',true);
end $$;
revoke all on function public.record_google_play_reversal_review_v1(jsonb) from public,anon,authenticated;
grant execute on function public.record_google_play_reversal_review_v1(jsonb) to service_role;

-- Checkpoint per successfully processed provider page. A failed page never advances.
create table private.google_play_voided_cursor_v1 (
 singleton boolean primary key default true check(singleton),
 start_time_ms text, page_token text,
 review_reason text, review_required_at timestamptz,
 initial_gap_from_ms text, initial_gap_to_ms text,
 lease_id uuid, lease_until timestamptz,
 last_completed_at timestamptz, updated_at timestamptz not null default clock_timestamp()
);
insert into private.google_play_voided_cursor_v1(singleton) values(true);
revoke all on private.google_play_voided_cursor_v1 from public,anon,authenticated,service_role;
create function public.begin_google_play_voided_scan_v1() returns jsonb
language plpgsql security definer set search_path='' as $$
declare c private.google_play_voided_cursor_v1%rowtype; lease uuid:=gen_random_uuid();
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'service role required' using errcode='42501'; end if;
 select * into c from private.google_play_voided_cursor_v1 where singleton for update;
 if c.lease_until>clock_timestamp() then return jsonb_build_object('busy',true); end if;
 -- Never silently advance an aged unresolved window. Preserve cursor for review.
 if c.review_reason is not null then return jsonb_build_object('blocked',true,'reason',c.review_reason,'complete',false); end if;
 if nullif(c.page_token,'') is null and c.start_time_ms is not null and c.start_time_ms::bigint < floor(extract(epoch from clock_timestamp()-interval '30 days'+interval '5 minutes')*1000)::bigint then
  update private.google_play_voided_cursor_v1 set review_reason='VOIDED_SCAN_WINDOW_AGED',review_required_at=clock_timestamp(),updated_at=clock_timestamp() where singleton;
  return jsonb_build_object('blocked',true,'reason','VOIDED_SCAN_WINDOW_AGED','complete',false);
 end if;
 if c.initial_gap_from_ms is null then
  update private.google_play_voided_cursor_v1 set
   initial_gap_from_ms=floor(extract(epoch from clock_timestamp()-interval '30 days')*1000)::bigint::text,
   initial_gap_to_ms=floor(extract(epoch from clock_timestamp()-interval '30 days'+interval '10 minutes')*1000)::bigint::text where singleton;
 end if;
 -- Ten-minute request/clock margin; initial oldest ten minutes require history review.
 update private.google_play_voided_cursor_v1 set start_time_ms=coalesce(start_time_ms,floor(extract(epoch from clock_timestamp()-interval '30 days'+interval '10 minutes')*1000)::bigint::text),lease_id=lease,lease_until=clock_timestamp()+interval '5 minutes',updated_at=clock_timestamp() where singleton returning * into c;
 return jsonb_build_object('busy',false,'lease_id',lease,'start_time_ms',c.start_time_ms,'page_token',c.page_token);
end $$;
revoke all on function public.begin_google_play_voided_scan_v1() from public,anon,authenticated;
grant execute on function public.begin_google_play_voided_scan_v1() to service_role;
create function public.advance_google_play_voided_scan_v1(p_lease uuid,p_expected_token text,p_next_token text,p_release boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c private.google_play_voided_cursor_v1%rowtype;
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'service role required' using errcode='42501'; end if;
 select * into c from private.google_play_voided_cursor_v1 where singleton for update;
 if p_lease is null or c.lease_id is distinct from p_lease or c.lease_until is null or c.lease_until<clock_timestamp() or c.page_token is distinct from p_expected_token then raise exception 'VOIDED_SCAN_LEASE_STALE'; end if;
 if p_next_token is not null and (length(p_next_token)=0 or length(p_next_token)>10000) then raise exception 'VOIDED_SCAN_TOKEN_INVALID'; end if;
 update private.google_play_voided_cursor_v1 set page_token=p_next_token,
 start_time_ms=case when p_next_token is null then null else start_time_ms end,
 last_completed_at=case when p_next_token is null then clock_timestamp() else last_completed_at end,
 lease_id=case when p_release or p_next_token is null then null else lease_id end,
 lease_until=case when p_release or p_next_token is null then null else clock_timestamp()+interval '5 minutes' end,
 updated_at=clock_timestamp() where singleton;
 return jsonb_build_object('checkpointed',true,'complete',p_next_token is null,'resume_pending',p_next_token is not null);
end $$;
revoke all on function public.advance_google_play_voided_scan_v1(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.advance_google_play_voided_scan_v1(uuid,text,text,boolean) to service_role;

-- Defense-in-depth: no client policies. SECURITY DEFINER owner controls access.
alter table private.google_play_reversal_review_v1 enable row level security;
alter table private.google_play_voided_cursor_v1 enable row level security;

-- CUMULATIVE HIGHEST-TIER REVIEW CANDIDATE, NOT AUTO-MIGRATION.
-- Both canonical channels contribute until one lifetime successful explicit Claim.
-- No deployed grants/activation; no cash-price or FX equivalence is inferred.
create table private.first_recharge_program_v2 (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 selection_policy text not null default 'cumulative_threshold' check(selection_policy='cumulative_threshold'),
 calculation_configured boolean not null default true, history_approved boolean not null default false,
 self_recharge_policy text check(self_recharge_policy in ('excluded','included')),
 policy_version bigint not null default 1 check(policy_version>0),
 check(not enabled or (calculation_configured and history_approved))
);
insert into private.first_recharge_program_v2(singleton) values(true);
-- Canonical receipt identity is independent of payment provider; no synthetic orders.
create table private.first_recharge_receipts_v2 (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id),
 source_kind text not null check(source_kind in('google_play_purchase','seller_transfer')),
 source_id uuid not null,
 wallet_entry_id uuid not null unique references public.wallet_entries(id),
 base_coins bigint not null check(base_coins>0),
 state text not null check(state in('pending','eligible','excluded','reversed','review')),
 reason text not null,
 evidence_version bigint not null default 1 check(evidence_version>0),
 next_attempt_at timestamptz not null default clock_timestamp(),last_attempt_at timestamptz,attempts bigint not null default 0,
 credited_at timestamptz not null,
 created_at timestamptz not null default clock_timestamp(),
 unique(source_kind,source_id), unique(id,user_id)
);
create index first_recharge_receipts_v2_account_state on private.first_recharge_receipts_v2(user_id,state);
-- Server-generated, policy-versioned options. Client may select identity, never amount.
create table private.first_recharge_options_v2 (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id),
 policy_version bigint not null,
 option_key text not null,
 state text not null check(state in('pending','claimable','invalidated')),
 qualifying_coins bigint not null check(qualifying_coins>0),
 bonus_coins bigint not null check(bonus_coins>0),
 created_at timestamptz not null default clock_timestamp(),
 unique(user_id,policy_version,option_key), unique(id,user_id)
);
create table private.first_recharge_option_receipts_v2 (
 option_id uuid not null,
 receipt_id uuid not null,
 user_id uuid not null,
 evidence_version bigint not null,
 source_kind text not null, source_id uuid not null, wallet_entry_id uuid not null, base_coins bigint not null,
 primary key(option_id,receipt_id),
 foreign key(option_id,user_id) references private.first_recharge_options_v2(id,user_id),
 foreign key(receipt_id,user_id) references private.first_recharge_receipts_v2(id,user_id)
);
-- Created ONLY within successful bonus-credit transaction, never by recharge or read.
-- Primary key is the lifetime once-per-account compare-and-insert barrier.
create table private.first_recharge_claims_v2 (
 user_id uuid primary key references auth.users(id),
 option_id uuid not null unique,
 bonus_coins bigint not null check(bonus_coins>0),
 wallet_entry_id uuid not null unique references public.wallet_entries(id),
 claimed_at timestamptz not null default clock_timestamp(),
 cumulative_coins bigint not null check(cumulative_coins>0),
 state text not null default 'awarded' check(state in('awarded','reversed','review')),
 recovered_coins bigint not null default 0 check(recovered_coins>=0),
 unrecovered_coins bigint not null default 0 check(unrecovered_coins>=0),
 foreign key(option_id,user_id) references private.first_recharge_options_v2(id,user_id),
 check(recovered_coins+unrecovered_coins<=bonus_coins)
);
revoke all on private.first_recharge_program_v2,private.first_recharge_receipts_v2,
 private.first_recharge_options_v2,private.first_recharge_option_receipts_v2,
 private.first_recharge_claims_v2 from public,anon,authenticated,service_role;

-- Delegated Coin calculation: five credited-Coin thresholds, NOT USD prices/FX.
-- This is an implementation choice, not an explicit numeric quote from the user.
create table private.first_recharge_tiers_v2 (
 policy_version bigint not null, tier_key text not null, threshold_coins bigint not null check(threshold_coins>0),
 bonus_coins bigint not null check(bonus_coins>0), primary key(policy_version,tier_key), unique(policy_version,threshold_coins),
 check(bonus_coins=threshold_coins/100)
);
insert into private.first_recharge_tiers_v2 values
 (1,'coins_1000000',1000000,10000),(1,'coins_5000000',5000000,50000),
 (1,'coins_10000000',10000000,100000),(1,'coins_50000000',50000000,500000),(1,'coins_100000000',100000000,1000000);
revoke all on private.first_recharge_tiers_v2 from public,anon,authenticated,service_role;

create table private.first_recharge_test_orders_v1 (
 payment_order_id uuid primary key references private.payment_orders(id),
 verified_at timestamptz not null default clock_timestamp()
);
revoke all on private.first_recharge_test_orders_v1 from public,anon,authenticated,service_role;

create table private.google_play_terminal_evidence_v1 (
 token_hash text primary key check(token_hash ~ '^[a-f0-9]{64}$'),
 terminal_status text not null check(terminal_status in('refunded','disputed','chargeback','reversed','cancelled')),
 first_event_key text not null unique check(length(first_event_key) between 1 and 500),
 observed_at timestamptz not null default clock_timestamp()
);
revoke all on private.google_play_terminal_evidence_v1 from public,anon,authenticated,service_role;

-- Eligibility is revalidated from canonical receipts. No client may supply amounts.
create function private.first_recharge_effective_receipts_v2(p_user uuid)
returns setof private.first_recharge_receipts_v2 language sql stable security definer set search_path='' as $$
 select r.* from private.first_recharge_receipts_v2 r
 where r.user_id=p_user and r.state='eligible'
 and exists(select 1 from public.wallet_entries w where w.id=r.wallet_entry_id and w.user_id=r.user_id and w.kind::text='recharge' and w.coin_delta=r.base_coins and w.reference_type=r.source_kind and w.reference_id=r.source_id::text)
 and not exists(select 1 from public.wallet_entries w where w.user_id=r.user_id and w.reference_type=r.source_kind and w.reference_id=r.source_id::text and w.coin_delta<0)
 and ((r.source_kind='google_play_purchase'
   and exists(select 1 from private.payment_orders o where o.id=r.source_id and o.user_id=r.user_id and o.provider='google_play' and o.credited_at is not null and o.status in('paid','settled') and o.coin_amount=r.base_coins
    and not exists(select 1 from private.google_play_reversal_review_v1 v where v.token_hash=o.provider_token_hash and v.state='pending')
    and not exists(select 1 from private.google_play_terminal_evidence_v1 t where t.token_hash=o.provider_token_hash))
   and not exists(select 1 from private.first_recharge_test_orders_v1 x where x.payment_order_id=r.source_id))
 or (r.source_kind='seller_transfer' and exists(select 1 from private.seller_transfers t join public.wallet_entries w on w.id=r.wallet_entry_id where t.id=r.source_id and t.recipient_id=r.user_id and t.coin_amount=r.base_coins and w.actor_id=t.seller_id and (t.seller_id<>t.recipient_id or (select self_recharge_policy='included' from private.first_recharge_program_v2 where singleton)))))
$$;
revoke all on function private.first_recharge_effective_receipts_v2(uuid) from public,anon,authenticated,service_role;

-- Called under recipient wallet lock. Metadata only; never grants Coins or consumes Claim.
create function private.first_recharge_refresh_v2(p_user uuid) returns jsonb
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
    v_state:=case when exists(select 1 from private.first_recharge_receipts_v2 r where r.user_id=p_user and (r.state in('pending','review') or (r.state='eligible' and not exists(select 1 from private.first_recharge_effective_receipts_v2(p_user) valid where valid.id=r.id)))) then 'pending' else 'eligible' end;
   end if;
   if exists(select 1 from private.payment_risk_profiles where user_id=p_user and (state in('restricted','blocked') or outstanding_coin_debt>0)) then v_state:='pending';reason:='PAYMENT_RISK_REVIEW'; end if;
  end if;
 end if;
 return jsonb_build_object('schema_version',2,'user_id',p_user,'reward_kind','coins','threshold_unit','credited_coins','state',v_state,'reason',reason,'cumulative_coins',total::text,'bonus_bps',100,'lifetime_claimed',a.user_id is not null,'can_claim',v_state='claimable','current_tier',tier,'tiers',menu);
end $$;
revoke all on function private.first_recharge_refresh_v2(uuid) from public,anon,authenticated,service_role;

create function private.first_recharge_apply_v1(p_order uuid,p_evidence jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o private.payment_orders%rowtype; e uuid; n bigint; s text:='pending'; why text:='PAID_ORDER_EVIDENCE_PENDING'; amount numeric;
begin
 select * into o from private.payment_orders where id=p_order for update;
 if not found then raise exception 'FIRST_RECHARGE_ORDER_UNKNOWN'; end if;
 perform 1 from public.wallets where user_id=o.user_id for update;
 if o.provider<>'google_play' or o.credited_at is null then return jsonb_build_object('state','ineligible','reason','NOT_CREDITED_ORDER'); end if;
 select count(*),min(id::text)::uuid into n,e from public.wallet_entries where user_id=o.user_id and kind::text='recharge' and reference_type='google_play_purchase' and reference_id=o.id::text and coin_delta=o.coin_amount;
 if n<>1 then raise exception 'FIRST_RECHARGE_BASE_LEDGER_MISMATCH'; end if;
 if p_evidence->'is_test'='true'::jsonb then insert into private.first_recharge_test_orders_v1 values(o.id,clock_timestamp()) on conflict do nothing; end if;
 if exists(select 1 from private.first_recharge_test_orders_v1 where payment_order_id=o.id) then s:='excluded';why:='TEST_PURCHASE';
 elsif o.status not in('paid','settled') then s:='reversed';why:='PURCHASE_REVERSED';
 elsif p_evidence->'review_required'='true'::jsonb then s:='review';why:='PROVIDER_EVIDENCE_REVIEW';
 elsif p_evidence->'is_test'='false'::jsonb and p_evidence->'paid_verified'='true'::jsonb then
  if p_evidence->>'order_id' is distinct from o.provider_order_id or p_evidence->>'product_id' is distinct from o.product_id or p_evidence->>'token_hash' is distinct from o.provider_token_hash or p_evidence->>'purchase_state' is distinct from 'PURCHASED' or p_evidence->>'order_state' is distinct from 'PROCESSED' then raise exception 'FIRST_RECHARGE_PROVIDER_EVIDENCE_MISMATCH'; end if;
  if coalesce(p_evidence->>'paid_micros','')!~'^[1-9][0-9]*$' or coalesce(p_evidence->>'currency','')!~'^[A-Z]{3}$' then raise exception 'FIRST_RECHARGE_PAID_AMOUNT_INVALID'; end if;
  amount:=(p_evidence->>'paid_micros')::numeric;if amount>9223372036854775807 then raise exception 'FIRST_RECHARGE_PAID_AMOUNT_INVALID'; end if;
  s:='eligible';why:='VERIFIED_GOOGLE_RECHARGE';
 end if;
 insert into private.first_recharge_receipts_v2(user_id,source_kind,source_id,wallet_entry_id,base_coins,state,reason,credited_at)
 values(o.user_id,'google_play_purchase',o.id,e,o.coin_amount,s,why,o.credited_at)
 on conflict(source_kind,source_id) do update set state=case when first_recharge_receipts_v2.state='eligible' and excluded.state='pending' then first_recharge_receipts_v2.state else excluded.state end,
 reason=case when first_recharge_receipts_v2.state='eligible' and excluded.state='pending' then first_recharge_receipts_v2.reason else excluded.reason end,
 evidence_version=first_recharge_receipts_v2.evidence_version+1;
 -- Late exclusion never deletes claimed history or another receipt; post-Claim review only.
 if s in('excluded','reversed','review') then
  update private.first_recharge_claims_v2 a set state='review' where a.user_id=o.user_id and exists(select 1 from private.first_recharge_option_receipts_v2 p join private.first_recharge_receipts_v2 r on r.id=p.receipt_id where p.option_id=a.option_id and r.source_kind='google_play_purchase' and r.source_id=o.id);
 end if;
 return private.first_recharge_refresh_v2(o.user_id);
end $$;
revoke all on function private.first_recharge_apply_v1(uuid,jsonb) from public,anon,authenticated,service_role;

create function private.first_recharge_record_seller_v1(p_transfer uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t private.seller_transfers%rowtype; e uuid; n bigint; s text:='eligible';why text:='CANONICAL_SELLER_RECHARGE'; policy text;
begin
 select * into t from private.seller_transfers where id=p_transfer;
 if not found then raise exception 'FIRST_RECHARGE_SELLER_TRANSFER_MISSING'; end if;
 perform 1 from public.wallets where user_id=t.recipient_id for update;
 select count(*),min(id::text)::uuid into n,e from public.wallet_entries where user_id=t.recipient_id and actor_id=t.seller_id and kind::text='recharge' and reference_type='seller_transfer' and reference_id=t.id::text and coin_delta=t.coin_amount;
 if n<>1 then raise exception 'FIRST_RECHARGE_SELLER_RECEIPT_MISMATCH'; end if;
 select self_recharge_policy into policy from private.first_recharge_program_v2 where singleton;
 if t.seller_id=t.recipient_id and policy is distinct from 'included' then s:=case when policy='excluded' then 'excluded' else 'review' end;why:='SELF_RECHARGE_POLICY_UNRESOLVED';end if;
 if exists(select 1 from public.wallet_entries where user_id=t.recipient_id and reference_type='seller_transfer' and reference_id=t.id::text and coin_delta<0) then s:='review';why:='SELLER_REVERSAL_REVIEW';end if;
 insert into private.first_recharge_receipts_v2(user_id,source_kind,source_id,wallet_entry_id,base_coins,state,reason,credited_at)
 values(t.recipient_id,'seller_transfer',t.id,e,t.coin_amount,s,why,t.created_at)
 on conflict(source_kind,source_id) do nothing;
 return private.first_recharge_refresh_v2(t.recipient_id);
end $$;
revoke all on function private.first_recharge_record_seller_v1(uuid) from public,anon,authenticated,service_role;

create function public.load_my_first_recharge_v2() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
 perform 1 from public.wallets where user_id=auth.uid() for update;
 return private.first_recharge_refresh_v2(auth.uid());
end $$;
revoke all on function public.load_my_first_recharge_v2() from public,anon,service_role;
grant execute on function public.load_my_first_recharge_v2() to authenticated;

create function public.claim_my_first_recharge_v2(p_option_id uuid) returns jsonb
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
 select opt.id,r.id,me,r.evidence_version,r.source_kind,r.source_id,r.wallet_entry_id,r.base_coins from private.first_recharge_effective_receipts_v2(me) r;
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

-- Pre-Claim reversal removes only that receipt. Post-Claim lifetime is never reopened.
-- Cumulative promotion recovery policy is NOT settled: preserve audit and mark review,
-- never invent proportional clawback, debt, negative balance or future collection.
create function private.first_recharge_reverse_v1(p_order uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o private.payment_orders%rowtype;
begin
 select * into o from private.payment_orders where id=p_order;
 perform 1 from public.wallets where user_id=o.user_id for update;
 update private.first_recharge_receipts_v2 set state='reversed',reason='PURCHASE_REVERSED',evidence_version=evidence_version+1 where source_kind='google_play_purchase' and source_id=o.id;
 update private.first_recharge_claims_v2 a set state='review' where a.user_id=o.user_id and exists(select 1 from private.first_recharge_option_receipts_v2 p join private.first_recharge_receipts_v2 r on r.id=p.receipt_id where p.option_id=a.option_id and r.source_kind='google_play_purchase' and r.source_id=o.id);
 return jsonb_build_object('bonus_recovered_coins','0','bonus_review_required',exists(select 1 from private.first_recharge_claims_v2 where user_id=o.user_id and state='review'));
end $$;
revoke all on function private.first_recharge_reverse_v1(uuid) from public,anon,authenticated,service_role;

create function public.sync_first_recharge_google_v1(p_order uuid,p_evidence jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'service role required' using errcode='42501';end if;
 return private.first_recharge_apply_v1(p_order,p_evidence);
end $$;
revoke all on function public.sync_first_recharge_google_v1(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.sync_first_recharge_google_v1(uuid,jsonb) to service_role;
create function public.load_pending_first_recharge_google_v1() returns table(payment_order_id uuid,order_id text,purchase_token text)
language plpgsql security definer set search_path='' as $$
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'service role required' using errcode='42501';end if;
 return query with candidates as (
  select r.id from private.first_recharge_receipts_v2 r join private.payment_orders o on o.id=r.source_id
  where r.source_kind='google_play_purchase' and r.state='pending' and r.next_attempt_at<=clock_timestamp() and o.status in('paid','settled')
  order by r.next_attempt_at,r.created_at,r.id limit 100 for update of r skip locked
 ), leased as (
  update private.first_recharge_receipts_v2 r set last_attempt_at=clock_timestamp(),next_attempt_at=clock_timestamp()+interval '15 minutes',attempts=r.attempts+1
  where r.id in(select c.id from candidates c) returning r.source_id
 ) select o.id,o.provider_order_id,o.provider_token from leased l join private.payment_orders o on o.id=l.source_id;
end $$;
revoke all on function public.load_pending_first_recharge_google_v1() from public,anon,authenticated;
grant execute on function public.load_pending_first_recharge_google_v1() to service_role;

-- Claimed evidence and lifetime identity cannot be reset by ordinary SQL mutations.
create function private.first_recharge_immutable_v2() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'FIRST_RECHARGE_IMMUTABLE_AUDIT';end $$;
create trigger first_recharge_claim_no_delete_v2 before delete on private.first_recharge_claims_v2 for each row execute function private.first_recharge_immutable_v2();
create trigger first_recharge_claim_identity_v2 before update of user_id,option_id,bonus_coins,wallet_entry_id,claimed_at,cumulative_coins on private.first_recharge_claims_v2 for each row execute function private.first_recharge_immutable_v2();
create trigger first_recharge_proof_immutable_v2 before update or delete on private.first_recharge_option_receipts_v2 for each row execute function private.first_recharge_immutable_v2();
create trigger first_recharge_tier_immutable_v2 before update or delete on private.first_recharge_tiers_v2 for each row execute function private.first_recharge_immutable_v2();
create trigger first_recharge_receipt_identity_v2 before update of user_id,source_kind,source_id,wallet_entry_id,base_coins,credited_at on private.first_recharge_receipts_v2 for each row execute function private.first_recharge_immutable_v2();
revoke all on function private.first_recharge_immutable_v2() from public,anon,authenticated,service_role;

-- Defense-in-depth: no client policies. SECURITY DEFINER owner controls access.
alter table private.first_recharge_program_v2 enable row level security;
alter table private.first_recharge_receipts_v2 enable row level security;
alter table private.first_recharge_options_v2 enable row level security;
alter table private.first_recharge_option_receipts_v2 enable row level security;
alter table private.first_recharge_claims_v2 enable row level security;
alter table private.first_recharge_tiers_v2 enable row level security;
alter table private.first_recharge_test_orders_v1 enable row level security;
alter table private.google_play_terminal_evidence_v1 enable row level security;

-- Bounded historical/recovery adapter: receipt identity only, no amount/user input.
create function public.sync_first_recharge_seller_v2(p_transfer uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'service role required' using errcode='42501';end if;
 return private.first_recharge_record_seller_v1(p_transfer);
end $$;
revoke all on function public.sync_first_recharge_seller_v2(uuid) from public,anon,authenticated;
grant execute on function public.sync_first_recharge_seller_v2(uuid) to service_role;

CREATE OR REPLACE FUNCTION public.finalize_verified_google_play_purchase(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare pkg private.payment_packages%rowtype; ord private.payment_orders%rowtype; intent private.payment_purchase_intents%rowtype; bal bigint; entry_id uuid; token_hash text; begin if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service role required' using errcode='42501'; end if; if p->>'purchase_state'<>'PURCHASED' then raise exception 'purchase is not PURCHASED'; end if; token_hash:=encode(extensions.digest(p->>'purchase_token','sha256'),'hex');
 if nullif(p->>'purchase_token','') is null then raise exception 'PURCHASE_TOKEN_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended('google-play-terminal:'||token_hash,0));
 if exists(select 1 from private.google_play_terminal_evidence_v1 te where te.token_hash=encode(extensions.digest(p->>'purchase_token','sha256'),'hex')) then raise exception 'PURCHASE_ALREADY_REVERSED'; end if;
 if exists(select 1 from private.google_play_reversal_review_v1 rv where rv.token_hash=encode(extensions.digest(p->>'purchase_token','sha256'),'hex') and rv.state='pending') then raise exception 'PURCHASE_REVERSAL_REVIEW_REQUIRED'; end if; select * into ord from private.payment_orders where provider='google_play' and provider_token_hash=token_hash for update; if ord.id is not null and ord.user_id<>(p->>'user_id')::uuid then raise exception 'purchase token already belongs to another user'; end if;
 if ord.status in ('refunded','disputed','chargeback','reversed','cancelled') then raise exception 'PURCHASE_ALREADY_REVERSED'; end if;
 if found and ord.credited_at is not null then return jsonb_build_object('payment_order_id',ord.id,'credited',false,'duplicate',true,'first_recharge',private.first_recharge_apply_v1(ord.id,p->'first_recharge_evidence')); end if; select * into intent from private.payment_purchase_intents where id=(p->>'intent_id')::uuid for update; if not found or intent.status<>'open' or (intent.expires_at<now() and (p->>'purchased_at')::timestamptz>intent.expires_at) then raise exception 'PURCHASE_INTENT_INVALID' using errcode='P0001'; end if; if intent.user_id<>(p->>'user_id')::uuid or intent.package_id<>(p->>'package_id')::uuid then raise exception 'purchase intent identity mismatch'; end if; select * into pkg from private.payment_packages where id=intent.package_id and provider='google_play' for share; if not found or pkg.provider_product_id<>p->>'product_id' or intent.product_id<>p->>'product_id' or intent.coin_amount<>pkg.coin_amount then raise exception 'product/package snapshot mismatch'; end if; if ord.id is not null and ord.user_id<>(p->>'user_id')::uuid then raise exception 'purchase token already belongs to another user'; end if; if ord.id is null then insert into private.payment_orders(user_id,package_id,provider,provider_token_hash,provider_token,provider_order_id,product_id,package_version,coin_amount,amount_micros,currency,status,purchased_at,verified_at) values(intent.user_id,pkg.id,'google_play',token_hash,p->>'purchase_token',nullif(p->>'order_id',''),intent.product_id,intent.package_version,intent.coin_amount,nullif(p->>'amount_micros','')::bigint,nullif(p->>'currency',''),'paid',(p->>'purchased_at')::timestamptz,now()) returning * into ord; else update private.payment_orders set status='paid',verified_at=now(),updated_at=now() where id=ord.id returning * into ord; end if; insert into public.wallets(user_id,coin_balance,earned_balance) values(ord.user_id,0,0) on conflict(user_id) do nothing; update public.wallets set coin_balance=coin_balance+intent.coin_amount,updated_at=now() where user_id=ord.user_id returning coin_balance into bal; insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(ord.user_id,'recharge',intent.coin_amount,0,'google_play_purchase',ord.id::text,ord.user_id,'Verified Google Play recharge') returning id into entry_id; insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note) values(ord.user_id,'coin',intent.coin_amount,bal,'google_play_recharge','google_play_purchase',ord.id::text,ord.user_id,'Server-verified Google Play purchase'); insert into private.payment_coin_lots(payment_order_id,user_id,wallet_entry_id,credited_coins) values(ord.id,ord.user_id,entry_id,intent.coin_amount); update private.payment_orders set credited_at=now(),updated_at=now() where id=ord.id; update private.payment_purchase_intents set status='consumed',consumed_at=now(),payment_order_id=ord.id where id=intent.id; insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence) values(ord.id,'google_play','credit:'||token_hash,'verified_credit',null,'paid',jsonb_build_object('wallet_entry_id',entry_id,'intent_id',intent.id)); return jsonb_build_object('payment_order_id',ord.id,'credited',true,'duplicate',false,'coins',intent.coin_amount,'first_recharge',private.first_recharge_apply_v1(ord.id,p->'first_recharge_evidence'));  end $function$;
CREATE OR REPLACE FUNCTION public.apply_verified_google_play_reversal(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ord private.payment_orders%rowtype; lot private.payment_coin_lots%rowtype; bal bigint; recoverable bigint; liability bigint; entry_id uuid; ev text; terminal_recorded boolean;
begin
 if auth.role()<>'service_role' then raise exception 'service role required' using errcode='42501'; end if;
 ev:=p->>'event_key';
 if nullif(p->>'purchase_token','') is null or coalesce(length(ev),0) not between 1 and 500 or coalesce(p->>'status','') not in('refunded','disputed','chargeback','reversed','cancelled') then raise exception 'TERMINAL_EVIDENCE_INVALID'; end if;
 perform pg_advisory_xact_lock(hashtextextended('google-play-terminal:'||encode(extensions.digest(p->>'purchase_token','sha256'),'hex'),0));
 insert into private.google_play_terminal_evidence_v1(token_hash,terminal_status,first_event_key) values(encode(extensions.digest(p->>'purchase_token','sha256'),'hex'),p->>'status',ev) on conflict(token_hash) do nothing;
 terminal_recorded:=found;
 if exists(select 1 from private.payment_events where provider='google_play' and event_key=ev) then return jsonb_build_object('duplicate',true); end if;
 select * into ord from private.payment_orders where provider='google_play' and provider_token_hash=encode(extensions.digest(p->>'purchase_token','sha256'),'hex') for update;
 if not found then return jsonb_build_object('duplicate',not terminal_recorded,'pending_order',true,'terminal_status',p->>'status','terminal_evidence_preserved',true); end if;
 if ord.status in ('refunded','disputed','chargeback','reversed','cancelled') then
   insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence)
   values(ord.id,'google_play',ev,'duplicate_terminal_signal',ord.status,ord.status,p-'purchase_token');
   return jsonb_build_object('duplicate',true,'terminal_status',ord.status);
 end if;
 select * into lot from private.payment_coin_lots where payment_order_id=ord.id for update;
 select coin_balance into bal from public.wallets where user_id=ord.user_id for update;
 recoverable:=least(greatest(lot.credited_coins-lot.allocated_coins-lot.recovered_coins,0),greatest(bal,0));
 liability:=lot.credited_coins-lot.recovered_coins-recoverable;
 if recoverable>0 then
   perform set_config('funny.payment_recovery','on',true);
   update public.wallets set coin_balance=coin_balance-recoverable,updated_at=now() where user_id=ord.user_id returning coin_balance into bal;
   insert into public.wallet_entries(user_id,kind,coin_delta,reference_type,reference_id,actor_id,note)
   values(ord.user_id,'refund',-recoverable,'google_play_reversal',ord.id::text,ord.user_id,'Verified Google Play reversal recovery') returning id into entry_id;
   insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note)
   values(ord.user_id,'coin',-recoverable,bal,'google_play_reversal','google_play_purchase',ord.id::text,ord.user_id,'Verified reversal; history preserved');
   update private.payment_coin_lots set recovered_coins=recovered_coins+recoverable where id=lot.id;
 end if;
 if liability>0 then
   insert into private.payment_debts(payment_order_id,user_id,liability_coins,reason) values(ord.id,ord.user_id,liability,p->>'reason');
   insert into private.payment_risk_profiles(user_id,state,outstanding_coin_debt,reason) values(ord.user_id,'restricted',liability,p->>'reason')
   on conflict(user_id) do update set state='restricted',outstanding_coin_debt=private.payment_risk_profiles.outstanding_coin_debt+excluded.outstanding_coin_debt,reason=excluded.reason,updated_at=now();
 end if;
 perform private.first_recharge_reverse_v1(ord.id);
 update private.payment_orders set status=p->>'status',updated_at=now() where id=ord.id;
 insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence)
 values(ord.id,'google_play',ev,'verified_reversal',ord.status,p->>'status',p-'purchase_token');
 return jsonb_build_object('duplicate',false,'recovered_coins',recoverable,'liability_coins',liability,'risk_state',case when liability>0 then 'restricted' else 'clear' end);
end $function$;
CREATE OR REPLACE FUNCTION public.seller_recharge_user(p_public_id bigint, p_amount bigint, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_me uuid:=auth.uid();
  v_recipient uuid;
  v_recipient_name text;
  v_recipient_avatar text;
  v_allowed boolean:=false;
  v_seller_balance bigint;
  v_user_balance bigint;
  v_transfer uuid;
  v_max bigint:=1000000000000;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  select coalesce((value->>'seller_recharge_max')::bigint,1000000000000)
    into v_max from private.policy_settings where policy_key='finance.recharge_limits_v1';
  v_max:=coalesce(v_max,1000000000000);
  if p_amount is null or p_amount<1 then raise exception 'Recharge amount must be positive'; end if;
  if p_amount>v_max then raise exception 'Recharge amount exceeds Owner safety limit (%)',v_max; end if;

  v_allowed := private.is_founder(v_me) or exists(
    select 1
    from private.role_assignments ra
    join private.role_permissions rp on rp.role_key=ra.role_key
    where ra.user_id=v_me
      and ra.role_key in ('coin_seller','merchant')
      and rp.permission_key='seller.recharge'
      and ra.status in ('active','temporary')
      and (ra.starts_at is null or ra.starts_at<=now())
      and (ra.expires_at is null or ra.expires_at>now())
  );
  if not v_allowed then raise exception 'Seller access required'; end if;

  select p.id,p.display_name,p.avatar_url
    into v_recipient,v_recipient_name,v_recipient_avatar
  from public.profiles p
  where p.public_id=p_public_id and p.status='active';
  if v_recipient is null then raise exception 'Recipient ID not found'; end if;

  insert into private.financial_accounts(user_id,account_type,balance)
  values(v_me,'seller_balance',0)
  on conflict(user_id,account_type) do nothing;

  update private.financial_accounts
  set balance=balance-p_amount,updated_at=now()
  where user_id=v_me and account_type='seller_balance' and balance>=p_amount
  returning balance into v_seller_balance;
  if not found then raise exception 'Insufficient seller balance'; end if;

  insert into public.wallets(user_id,coin_balance,earned_balance)
  values(v_recipient,p_amount,0)
  on conflict(user_id) do update
    set coin_balance=public.wallets.coin_balance+excluded.coin_balance,updated_at=now()
  returning coin_balance into v_user_balance;

  insert into private.seller_transfers(seller_id,recipient_id,coin_amount,seller_balance_after,note)
  values(v_me,v_recipient,p_amount,v_seller_balance,left(coalesce(p_note,''),500))
  returning id into v_transfer;

  insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note)
  values(v_me,'seller_balance',-p_amount,v_seller_balance,'seller_recharge','seller_transfer',v_transfer::text,v_me,left(coalesce(nullif(p_note,''),'Seller recharge'),500));

  insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
  values(v_recipient,'recharge',p_amount,0,'seller_transfer',v_transfer::text,v_me,'Coin Seller recharge');

  insert into public.audit_log(actor_id,action,target_type,target_id,metadata)
  values(v_me,'seller_recharge','user',v_recipient::text,jsonb_build_object('recipient_public_id',p_public_id,'amount',p_amount,'transfer_id',v_transfer,'seller_balance_after',v_seller_balance));

  perform private.first_recharge_record_seller_v1(v_transfer);

  return jsonb_build_object(
    'transfer_id',v_transfer,
    'recipient_id',v_recipient,
    'recipient_public_id',p_public_id,
    'recipient_name',v_recipient_name,
    'recipient_avatar_url',v_recipient_avatar,
    'amount',p_amount,
    'recipient_coin_balance',v_user_balance,
    'seller_balance',v_seller_balance,
    'safety_limit',v_max
  );
end
$function$;

