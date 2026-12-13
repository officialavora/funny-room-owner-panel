BEGIN;SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;b uuid;p jsonb;legacy_before jsonb;r jsonb;s jsonb;before_balance bigint;before_entries bigint;d date:=(clock_timestamp() at time zone 'Asia/Riyadh')::date;revision uuid;entry uuid;i int;g public.reward_grants;proof jsonb;
begin
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;
 select x.id into b from public.profiles x where x.status='active' and x.id<>a and not exists(select 1 from private.daily_coin_grant_claims c where c.user_id=x.id and c.claim_date=d) limit 1;
 if b is null then raise exception 'WEEKLY_FIXTURE_REQUIRED';end if;
 select to_jsonb(x) into legacy_before from private.daily_coin_grant_policy x where singleton;
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 p:=public.owner_load_weekly_checkin_policy_v1();if p->>'enabled'<>'false' or p->'activation_at'<>'null'::jsonb then raise exception 'NEW_WEEKLY_NOT_OFF';end if;
 revision:=(p->>'revision')::uuid;
 perform public.owner_save_weekly_checkin_policy_v1(true,revision,'Rollback weekly manual reward qualification');
 -- Calls share one DO statement timestamp; model a subsequent HTTP read with an already-open activation instant.
 update private.weekly_checkin_policy_v1 set activation_at=statement_timestamp() where singleton;
 begin perform public.owner_save_weekly_checkin_policy_v1(false,revision,'Rollback stale policy check');raise exception 'STALE_WEEKLY_POLICY_ALLOWED';exception when serialization_failure then null;end;
 if (select to_jsonb(x) from private.daily_coin_grant_policy x where singleton)<>legacy_before then raise exception 'LEGACY_PANEL_PREFERENCES_CHANGED';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 begin perform public.owner_load_weekly_checkin_policy_v1();raise exception 'NONFOUNDER_WEEKLY_OWNER_ALLOWED';exception when insufficient_privilege then null;end;
 s:=public.load_my_weekly_checkin_v1();if s->>'enabled'<>'true' or s->>'day'<>'1' or s->>'cycle'<>'1' or s->'schedule'->0->>'coins'<>'500' or s->>'legacy_grants_disabled'<>'true' then raise exception 'WEEKLY_NATIVE_SNAPSHOT_INVALID';end if;
 r:=public.claim_my_weekly_checkin_v1(d-1,1,1);if r->>'status'<>'stale_snapshot' or r->>'granted'<>'0' then raise exception 'STALE_WEEKLY_DATE_CREDITED';end if;
 r:=public.claim_my_weekly_checkin_v1(d,1,2);if r->>'status'<>'stale_snapshot' then raise exception 'WRONG_WEEKLY_POSITION_CREDITED';end if;
 -- Synthetic, canonically credited prior receipts exercise day7 -> next cycle projection.
 for i in 1..7 loop
  insert into public.reward_grants(request_id,user_id,source,reward_kind,quantity,permanent,state,reason,actor_id) values(gen_random_uuid(),b,'campaign','coins',(array[500,1000,2000,3000,4000,5000,10000]::bigint[])[i],true,'active','Rollback weekly history fixture',b) returning * into g;
  proof:=private.apply_reward_canonical(b,'coins',null,g.quantity,null,true,g.request_id,b,'Rollback weekly history fixture',g.id);
  update public.reward_grants set canonical_table=proof->>'canonical_table',canonical_id=proof->>'canonical_id',after_snapshot=proof,applied_at=now() where id=g.id;
  insert into private.weekly_checkin_receipts_v1(user_id,claim_date,sequence,coins,wallet_entry_id) values(b,d-(8-i),i,g.quantity,(proof->>'canonical_id')::uuid);
 end loop;
 s:=public.load_my_weekly_checkin_v1();if s->>'day'<>'1' or s->>'cycle'<>'2' or jsonb_array_length(s->'history')<>7 then raise exception 'WEEKLY_RECURRING_SEQUENCE_INVALID';end if;
 select coin_balance into before_balance from public.wallets where user_id=b;select count(*) into before_entries from public.wallet_entries where user_id=b;
 r:=public.claim_my_weekly_checkin_v1(d,2,1);
 if r->>'status'<>'granted' or r->>'granted'<>'500' or r->'receipt'->>'cycle'<>'2' or r->'signin'->>'claimed'<>'true' then raise exception 'ACTUAL_WEEKLY_CLAIM_FAILED';end if;
 if public.claim_my_weekly_checkin_v1(d,2,1)->>'status'<>'already_granted' then raise exception 'WEEKLY_REPLAY_INVALID';end if;
 if (select coin_balance from public.wallets where user_id=b)<>before_balance+500 or(select count(*) from public.wallet_entries where user_id=b)<>before_entries+1 then raise exception 'WEEKLY_DUPLICATE_OR_MISSING_CREDIT';end if;
 if not exists(select 1 from private.weekly_checkin_receipts_v1 q join public.reward_grants rg on rg.canonical_id=q.wallet_entry_id::text join private.financial_ledger fl on fl.reference_id=rg.id::text where q.id=(r->'receipt'->>'id')::uuid and fl.delta=500) then raise exception 'WEEKLY_FINANCIAL_PROOF_MISSING';end if;
 update private.daily_coin_grant_policy set daily_enabled=true where singleton;
 if private.apply_daily_coin_grant_v1(b,'daily',d)->>'granted'<>'0' or (select coin_balance from public.wallets where user_id=b)<>before_balance+500 then raise exception 'LEGACY_DAILY_DOUBLE_CREDIT';end if;
 update private.daily_coin_grant_policy set daily_enabled=false where singleton;
 if has_function_privilege('anon','public.claim_my_weekly_checkin_v1(date,bigint,integer)','EXECUTE') or has_table_privilege('authenticated','private.weekly_checkin_receipts_v1','SELECT') then raise exception 'WEEKLY_ACL_INVALID';end if;
end $test$;
SELECT 'PASS: default OFF, original signup/daily preferences preserved, Founder policy CAS, native seven-day recurring snapshot, stale/date/position rejection, actual canonical credit once/replay, legacy same-day double-credit fence and private ACL; rollback only' result;
ROLLBACK;
