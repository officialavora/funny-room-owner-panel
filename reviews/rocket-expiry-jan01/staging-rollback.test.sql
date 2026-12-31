-- Stage-only rollback fixture, no persistent records, no real wallet activity.
do $test$
declare round_id_v uuid; room_id_v uuid; actor uuid;
  expired_id uuid:=gen_random_uuid(); live_id uuid:=gen_random_uuid(); ordinary_id uuid:=gen_random_uuid();
  before_wallet jsonb; after_wallet jsonb; before_n bigint; after_n bigint; n integer;
begin
  -- The test must not run against Production or broadcast a real activity banner.
  if current_setting('server_version_num') is null then raise exception 'Postgres required'; end if;
  if exists(select 1 from private.rocket_lp_drops_v1) then raise exception 'Fixture requires empty Rocket staging history';end if;
  if coalesce((select lucky_pocket_min from public.global_activity_banner_config where singleton),5000)<=10 then raise exception 'Banner guard';end if;
  select rr.id,rr.room_id,r.owner_id into strict round_id_v,room_id_v,actor
    from public.room_rocket_rounds rr join public.rooms r on r.id=rr.room_id
    where r.owner_id is not null limit 1;
  select to_jsonb(w) into before_wallet from public.wallets w where w.user_id=actor;
  select count(*) into before_n from public.wallet_entries where user_id=actor;
  begin
    insert into public.lucky_pockets(id,room_id,creator_id,total_coins,packet_count,remaining_coins,remaining_packets,expires_at,opens_at)
    values(expired_id,room_id_v,actor,10,1,10,1,now()-interval '1 hour',now()-interval '2 hours'),
          (live_id,room_id_v,actor,10,1,10,1,now()+interval '1 hour',now()),
          (ordinary_id,room_id_v,actor,10,1,10,1,now()-interval '1 hour',now()-interval '2 hours');
    insert into private.rocket_lp_drops_v1(round_id,level,pocket_id,policy_snapshot)
    values(round_id_v,1,expired_id,'{}'),(round_id_v,2,live_id,'{}');
    insert into private.lucky_pocket_escrow_ledger(pocket_id,event_type,operation_id,coin_delta,actor_id)
    values(expired_id,'fund',expired_id,10,null),(live_id,'fund',live_id,10,null);
    n:=private.expire_due_rocket_lp_v1(100);
    if n<>1 then raise exception 'Expected one expiry';end if;
    if not exists(select 1 from public.lucky_pockets where id=expired_id and status='expired' and remaining_coins=0 and remaining_packets=0 and revision=2 and closed_at is not null) then raise exception 'Expiry state';end if;
    if (select count(*) from private.lucky_pocket_escrow_ledger where pocket_id=expired_id and event_type='expiry_refund' and coin_delta=-10 and actor_id is null)<>1 then raise exception 'System-only ledger';end if;
    if (select count(*) from public.lucky_pockets where id in (live_id,ordinary_id) and status='open' and remaining_coins=10 and revision=1)<>2 then raise exception 'Scope violation';end if;
    if private.expire_due_rocket_lp_v1(100)<>0 then raise exception 'Replay';end if;
    select to_jsonb(w) into after_wallet from public.wallets w where w.user_id=actor;
    select count(*) into after_n from public.wallet_entries where user_id=actor;
    if before_wallet is distinct from after_wallet or before_n<>after_n then raise exception 'Wallet mutation';end if;
    raise sqlstate 'Z0001' using message='Verified; rollback fixture';
  exception when sqlstate 'Z0001' then null;
  end;
  if exists(select 1 from public.lucky_pockets where id in (expired_id,live_id,ordinary_id)) then raise exception 'Fixture leaked';end if;
end $test$;
select 'PASS: one expired Rocket, live Rocket and ordinary LP preserved; system-only retirement; replay safe; wallet unchanged; all fixtures rolled back' as result;
