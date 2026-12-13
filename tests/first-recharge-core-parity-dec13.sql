BEGIN;SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;b uuid;transfer uuid:=gen_random_uuid();entry uuid;r jsonb;opt uuid;before_balance bigint;after_balance bigint;before_entries bigint;claim_entry uuid;
begin
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;
 select x.id into b from public.profiles x join auth.users u on u.id=x.id where x.id<>a and x.status='active' and not exists(select 1 from private.first_recharge_claims_v2 c where c.user_id=x.id) and not exists(select 1 from private.payment_risk_profiles rp where rp.user_id=x.id and(rp.state in('restricted','blocked') or rp.outstanding_coin_debt>0)) limit 1;
 if a is null or b is null then raise exception 'FIRST_RECHARGE_FIXTURE_REQUIRED';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 if public.load_my_first_recharge_v2()->>'state'<>'disabled' then raise exception 'EXISTING_PROGRAM_NOT_OFF';end if;
 begin perform public.sync_first_recharge_seller_v2(transfer);raise exception 'ORDINARY_USER_SYNC_ALLOWED';exception when insufficient_privilege then null;end;
 insert into public.wallets(user_id) values(b) on conflict do nothing;
 insert into private.seller_transfers(id,seller_id,recipient_id,coin_amount,seller_balance_after,note) values(transfer,a,b,1000000,0,'Rollback canonical seller fixture');
 -- Synthetic canonical receipt fixture: never a provider purchase or retained money movement.
 insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(b,'recharge',1000000,0,'seller_transfer',transfer::text,a,'Rollback canonical seller proof') returning id into entry;
 r:=private.first_recharge_record_seller_v1(transfer);
 if r->>'state'<>'disabled' then raise exception 'RECEIPT_AUTO_ACTIVATED_PROGRAM';end if;
 if not exists(select 1 from private.first_recharge_receipts_v2 where source_id=transfer and wallet_entry_id=entry and state='eligible') then raise exception 'CANONICAL_SELLER_RECEIPT_MISSING';end if;
 update private.first_recharge_program_v2 set enabled=true,history_approved=true,self_recharge_policy='excluded' where singleton;
 r:=public.load_my_first_recharge_v2();if r->>'state'<>'claimable' or r->'current_tier'->>'bonus_coins'<>'10000' then raise exception 'CANONICAL_ELIGIBILITY_FAILED';end if;
 opt:=(r->'current_tier'->>'option_id')::uuid;
 begin perform public.claim_my_first_recharge_v2(gen_random_uuid());raise exception 'ARBITRARY_OPTION_ALLOWED';exception when raise_exception then if sqlerrm<>'CHOICE_CHANGED' then raise;end if;end;
 select coin_balance into before_balance from public.wallets where user_id=b;select count(*) into before_entries from public.wallet_entries where user_id=b;
 r:=public.claim_my_first_recharge_v2(opt);
 if r->>'state'<>'awarded' or r->>'lifetime_claimed'<>'true' or r->>'duplicate'<>'false' then raise exception 'FIRST_RECHARGE_CLAIM_FAILED';end if;
 if public.claim_my_first_recharge_v2(opt)->>'duplicate'<>'true' then raise exception 'FIRST_RECHARGE_REPLAY_FAILED';end if;
 select coin_balance into after_balance from public.wallets where user_id=b;
 if after_balance<>before_balance+10000 or(select count(*) from public.wallet_entries where user_id=b)<>before_entries+1 then raise exception 'FIRST_RECHARGE_DUPLICATE_OR_MISSING_CREDIT';end if;
 if not exists(select 1 from private.first_recharge_option_receipts_v2 where option_id=opt and source_id=transfer and wallet_entry_id=entry and evidence_version=1) then raise exception 'CLAIM_PROOF_SNAPSHOT_MISSING';end if;
 insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(b,'adjustment',-1,0,'seller_transfer',transfer::text,a,'Rollback reversed-source marker');
 if public.load_my_first_recharge_v2()->>'state'<>'review' then raise exception 'REVERSED_SOURCE_STILL_AWARDED';end if;
 if public.claim_my_first_recharge_v2(opt)->>'lifetime_claimed'<>'true' then raise exception 'REVERSAL_REOPENED_LIFETIME';end if;
 if (select coin_balance from public.wallets where user_id=b)<>after_balance then raise exception 'REVIEW_INVENTED_CLAWBACK_OR_PAYOUT';end if;
 begin update private.first_recharge_claims_v2 set bonus_coins=bonus_coins+1 where user_id=b;raise exception 'CLAIM_IDENTITY_MUTABLE';exception when raise_exception then if sqlerrm='CLAIM_IDENTITY_MUTABLE' then raise;end if;end;
 if has_function_privilege('anon','public.load_my_first_recharge_v2()','EXECUTE') or has_function_privilege('authenticated','public.sync_first_recharge_google_v1(uuid,jsonb)','EXECUTE') or has_table_privilege('authenticated','private.first_recharge_claims_v2','SELECT') then raise exception 'FIRST_RECHARGE_PRIVATE_ACL_INVALID';end if;
end $test$;
SELECT 'PASS: OFF preserved, service-only proof ingress, canonical seller receipt, server-selected option, exact proof snapshot, one lifetime credit/replay, reversal review without invented recovery and immutable claim identity; rollback fixtures only, no actual purchase verified' result;
ROLLBACK;
