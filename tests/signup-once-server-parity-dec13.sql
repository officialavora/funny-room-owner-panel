begin;
do $t$
declare u uuid;before_wallet jsonb;after_wallet jsonb;claims bigint;entries bigint;notices bigint;r jsonb;policy jsonb;
begin
 select c.user_id into strict u from private.daily_coin_grant_claims c join public.wallets w on w.user_id=c.user_id where c.grant_kind='signup' order by c.claim_date limit 1;
 select to_jsonb(w) into before_wallet from public.wallets w where user_id=u;
 select to_jsonb(p) into policy from private.daily_coin_grant_policy p where singleton;
 select count(*) into claims from private.daily_coin_grant_claims where user_id=u;
 select count(*) into entries from public.wallet_entries where user_id=u;
 select count(*) into notices from public.user_notifications where user_id=u;
 r:=private.apply_daily_coin_grant_v1(u,'signup',(now()at time zone'Asia/Riyadh')::date);
 if r->>'status'<>'already_granted' or (r->>'granted')::bigint<>0 then raise exception 'second signup credited today';end if;
 r:=private.apply_daily_coin_grant_v1(u,'signup',(now()at time zone'Asia/Riyadh')::date+1);
 if r->>'status'<>'already_granted' or (r->>'granted')::bigint<>0 then raise exception 'second signup credited another day';end if;
 r:=private.apply_daily_coin_grant_v1(u,'signup',(now()at time zone'Asia/Riyadh')::date-20);
 if r->>'status'<>'already_granted' then raise exception 'historical retry credited';end if;
 select to_jsonb(w) into after_wallet from public.wallets w where user_id=u;
 if before_wallet is distinct from after_wallet then raise exception 'wallet modified';end if;
 if claims<>(select count(*) from private.daily_coin_grant_claims where user_id=u) or entries<>(select count(*) from public.wallet_entries where user_id=u) or notices<>(select count(*) from public.user_notifications where user_id=u) then raise exception 'receipt/entry/notification inserted';end if;
 if policy is distinct from(select to_jsonb(p) from private.daily_coin_grant_policy p where singleton) then raise exception 'panel policy changed';end if;
 if has_function_privilege('authenticated','private.apply_daily_coin_grant_v1(uuid,text,date)','execute') or has_function_privilege('anon','private.apply_daily_coin_grant_v1(uuid,text,date)','execute') then raise exception 'private helper exposed';end if;
 begin perform private.apply_daily_coin_grant_v1(u,'invalid',(now()at time zone'Asia/Riyadh')::date);raise exception 'invalid accepted';exception when raise_exception then if sqlerrm<>'INVALID_GRANT_KIND' then raise;end if;end;
end $t$;
rollback;
select jsonb_build_object('status','PASS','checks',8,'wallet_or_receipt_mutations',false,'test_writes','rolled_back') verification;
