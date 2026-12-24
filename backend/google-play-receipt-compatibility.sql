-- Existing verified payment contract successor; no money is posted by migration.
do $guard$ begin
if (select md5(prosrc) from pg_proc where oid='public.finalize_verified_google_play_purchase(jsonb)'::regprocedure) is distinct from '425433e4b9ea4a0cc02221dda3ba5303'
or (select md5(prosrc) from pg_proc where oid='public.resolve_google_play_intent_product_v1(uuid,uuid,uuid)'::regprocedure) is distinct from '8b982c970e4fa1675e977f3bc42ce62d'
or to_regclass('private.google_play_terminal_evidence_v1') is null
or to_regclass('private.google_play_reversal_review_v1') is null
then raise exception 'GOOGLE_PLAY_RECEIPT_PREIMAGE_CHANGED';end if;
end $guard$;
-- OFFLINE CANDIDATE. No production deployment authorized by this test.
-- The authenticated Edge user is the only source of p_user; never trust body user IDs.
CREATE OR REPLACE FUNCTION public.resolve_google_play_recovery_intent(p_user uuid,p_intent uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE i private.payment_purchase_intents%rowtype; pkg private.payment_packages%rowtype;
BEGIN
 IF coalesce(auth.jwt()->>'role','') <> 'service_role' THEN RAISE EXCEPTION 'service role required' USING ERRCODE='42501'; END IF;
 SELECT * INTO i FROM private.payment_purchase_intents WHERE id=p_intent AND user_id=p_user;
 IF NOT FOUND OR i.status NOT IN ('open','consumed') THEN RAISE EXCEPTION 'PURCHASE_RECOVERY_INTENT_INVALID'; END IF;
 SELECT * INTO pkg FROM private.payment_packages WHERE id=i.package_id AND provider='google_play';
 IF NOT FOUND OR pkg.provider_product_id IS DISTINCT FROM i.product_id OR pkg.coin_amount IS DISTINCT FROM i.coin_amount OR pkg.version IS DISTINCT FROM i.package_version
 THEN RAISE EXCEPTION 'PURCHASE_RECOVERY_SNAPSHOT_MISMATCH'; END IF;
 -- Read only: this cannot open an intent or bypass finalizer, provider identity, expiry or reversal checks.
 -- A closed catalog item may finish its original purchase; new purchase admission is unchanged.
 RETURN jsonb_build_object('package_id',i.package_id,'product_id',i.product_id);
END $$;
REVOKE ALL ON FUNCTION public.resolve_google_play_recovery_intent(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_google_play_recovery_intent(uuid,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.finalize_verified_google_play_purchase(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare pkg private.payment_packages%rowtype; ord private.payment_orders%rowtype; intent private.payment_purchase_intents%rowtype; bal bigint; entry_id uuid; token_hash text; begin if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'service role required' using errcode='42501'; end if; if p->>'purchase_state' is distinct from 'PURCHASED' then raise exception 'purchase is not PURCHASED'; end if; if nullif(p->>'user_id','') is null or nullif(p->>'intent_id','') is null or nullif(p->>'package_id','') is null or nullif(p->>'product_id','') is null or nullif(p->>'purchased_at','') is null then raise exception 'PURCHASE_IDENTITY_REQUIRED'; end if; token_hash:=encode(extensions.digest(p->>'purchase_token','sha256'),'hex');
 if nullif(p->>'purchase_token','') is null then raise exception 'PURCHASE_TOKEN_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended('google-play-terminal:'||token_hash,0));
 if exists(select 1 from private.google_play_terminal_evidence_v1 te where te.token_hash=encode(extensions.digest(p->>'purchase_token','sha256'),'hex')) then raise exception 'PURCHASE_ALREADY_REVERSED'; end if;
 if exists(select 1 from private.google_play_reversal_review_v1 rv where rv.token_hash=encode(extensions.digest(p->>'purchase_token','sha256'),'hex') and rv.state='pending') then raise exception 'PURCHASE_REVERSAL_REVIEW_REQUIRED'; end if; select * into ord from private.payment_orders where provider='google_play' and provider_token_hash=token_hash for update; if ord.id is not null and ord.user_id<>(p->>'user_id')::uuid then raise exception 'purchase token already belongs to another user'; end if;
 if ord.status in ('refunded','disputed','chargeback','reversed','cancelled') then raise exception 'PURCHASE_ALREADY_REVERSED'; end if;
 if ord.id is not null and ord.credited_at is not null then
 select * into intent from private.payment_purchase_intents where id=(p->>'intent_id')::uuid for update;
 if intent.id is null or intent.user_id is distinct from ord.user_id or intent.package_id is distinct from ord.package_id
    or intent.id is distinct from (p->>'intent_id')::uuid or intent.status is distinct from 'consumed'
    or intent.payment_order_id is distinct from ord.id or intent.product_id is distinct from (p->>'product_id')
    or ord.package_id is distinct from (p->>'package_id')::uuid or ord.product_id is distinct from intent.product_id or ord.package_version is distinct from intent.package_version or ord.coin_amount is distinct from intent.coin_amount then raise exception 'PURCHASE_REPLAY_IDENTITY_MISMATCH'; end if;
 return jsonb_build_object('schema',2,'status','credited','intent_id',intent.id,'payment_order_id',ord.id,'credited',false,'duplicate',true,'coins',ord.coin_amount,'first_recharge',private.first_recharge_apply_v1(ord.id,p->'first_recharge_evidence')); end if; if p->>'google_consumption_state'='CONSUMPTION_STATE_CONSUMED' then raise exception 'PURCHASE_CONSUMED_WITHOUT_LOCAL_CREDIT'; end if; select * into intent from private.payment_purchase_intents where id=(p->>'intent_id')::uuid for update; if not found or intent.status<>'open' or (intent.expires_at<now() and (p->>'purchased_at')::timestamptz>intent.expires_at) then raise exception 'PURCHASE_INTENT_INVALID' using errcode='P0001'; end if; if intent.user_id<>(p->>'user_id')::uuid or intent.package_id<>(p->>'package_id')::uuid then raise exception 'purchase intent identity mismatch'; end if; select * into pkg from private.payment_packages where id=intent.package_id and provider='google_play' for share; if not found or pkg.provider_product_id<>p->>'product_id' or intent.product_id<>p->>'product_id' or intent.coin_amount<>pkg.coin_amount or intent.package_version<>pkg.version then raise exception 'product/package snapshot mismatch'; end if; if ord.id is not null and (ord.user_id is distinct from intent.user_id or ord.package_id is distinct from intent.package_id or ord.product_id is distinct from intent.product_id or ord.package_version is distinct from intent.package_version or ord.coin_amount is distinct from intent.coin_amount) then raise exception 'PURCHASE_ORDER_SNAPSHOT_MISMATCH'; end if; if ord.id is null then insert into private.payment_orders(user_id,package_id,provider,provider_token_hash,provider_token,provider_order_id,product_id,package_version,coin_amount,amount_micros,currency,status,purchased_at,verified_at) values(intent.user_id,pkg.id,'google_play',token_hash,p->>'purchase_token',nullif(p->>'order_id',''),intent.product_id,intent.package_version,intent.coin_amount,nullif(p->>'amount_micros','')::bigint,nullif(p->>'currency',''),'paid',(p->>'purchased_at')::timestamptz,now()) returning * into ord; else update private.payment_orders set status='paid',verified_at=now(),updated_at=now() where id=ord.id returning * into ord; end if; insert into public.wallets(user_id,coin_balance,earned_balance) values(ord.user_id,0,0) on conflict(user_id) do nothing; update public.wallets set coin_balance=coin_balance+intent.coin_amount,updated_at=now() where user_id=ord.user_id returning coin_balance into bal; insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(ord.user_id,'recharge',intent.coin_amount,0,'google_play_purchase',ord.id::text,ord.user_id,'Verified Google Play recharge') returning id into entry_id; insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note) values(ord.user_id,'coin',intent.coin_amount,bal,'google_play_recharge','google_play_purchase',ord.id::text,ord.user_id,'Server-verified Google Play purchase'); insert into private.payment_coin_lots(payment_order_id,user_id,wallet_entry_id,credited_coins) values(ord.id,ord.user_id,entry_id,intent.coin_amount); update private.payment_orders set credited_at=now(),updated_at=now() where id=ord.id; update private.payment_purchase_intents set status='consumed',consumed_at=now(),payment_order_id=ord.id where id=intent.id; insert into private.payment_events(payment_order_id,provider,event_key,event_type,from_status,to_status,evidence) values(ord.id,'google_play','credit:'||token_hash,'verified_credit',null,'paid',jsonb_build_object('wallet_entry_id',entry_id,'intent_id',intent.id)); return jsonb_build_object('schema',2,'status','credited','intent_id',intent.id,'payment_order_id',ord.id,'credited',true,'duplicate',false,'coins',intent.coin_amount,'first_recharge',private.first_recharge_apply_v1(ord.id,p->'first_recharge_evidence'));  end $function$

;
REVOKE ALL ON FUNCTION public.finalize_verified_google_play_purchase(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_verified_google_play_purchase(jsonb) TO service_role;
