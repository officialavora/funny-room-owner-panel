-- New bonus policy starts OFF/zero. No existing membership or reward rate changes.
create table private.svip_club_daily_policies_v1(tier smallint primary key references public.svip_tier_catalog(tier),enabled boolean not null default false,amount bigint not null default 0 check(amount between 0 and 1000000000),revision bigint not null default 1 check(revision>0),check(not enabled or amount>0));
insert into private.svip_club_daily_policies_v1(tier) select tier from public.svip_tier_catalog;
create table private.svip_club_daily_claims_v1(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,day date not null,tier smallint not null,membership_id uuid not null,amount bigint not null check(amount between 1 and 1000000000),grant_id uuid not null references public.reward_grants(id),created_at timestamptz not null default now(),unique(user_id,day));
create table private.svip_club_daily_requests_v1(user_id uuid not null references public.profiles(id) on delete cascade,request_id uuid not null,body_hash text not null,claim_id uuid not null references private.svip_club_daily_claims_v1(id),primary key(user_id,request_id));
alter table private.svip_club_daily_policies_v1 enable row level security;alter table private.svip_club_daily_claims_v1 enable row level security;alter table private.svip_club_daily_requests_v1 enable row level security;
revoke all on private.svip_club_daily_policies_v1,private.svip_club_daily_claims_v1,private.svip_club_daily_requests_v1 from public,anon,authenticated,service_role;
create function public.owner_load_svip_daily_policies_v1() returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();items jsonb;begin
 select jsonb_agg(jsonb_build_object('tier',tier,'enabled',enabled,'amount',amount,'revision',revision::text) order by tier) into items from private.svip_club_daily_policies_v1;
 return jsonb_build_object('actor_id',a,'rows',items);end $fn$;
create function public.owner_save_svip_daily_policy_v1(p_tier smallint,p_enabled boolean,p_amount bigint,p_expected_revision bigint,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p private.svip_club_daily_policies_v1;before_row jsonb;begin
 if p_tier is null or p_tier not between 1 and 10 or p_enabled is null or p_amount is null or p_amount not between 0 and 1000000000 or(p_enabled and p_amount=0) or p_expected_revision is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'SVIP_DAILY_POLICY_INVALID' using errcode='22023';end if;
 select * into p from private.svip_club_daily_policies_v1 where tier=p_tier for update;
 if not found or p.revision<>p_expected_revision then raise exception 'SVIP_DAILY_POLICY_CHANGED_REFRESH' using errcode='40001';end if;
 before_row:=to_jsonb(p);
 if p.enabled is distinct from p_enabled or p.amount<>p_amount then
 update private.svip_club_daily_policies_v1 set enabled=p_enabled,amount=p_amount,revision=revision+1 where tier=p_tier returning * into p;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'svip.daily_policy','svip_tier',p_tier::text,jsonb_build_object('reason',btrim(p_reason),'before',before_row,'after',to_jsonb(p)));end if;
 return jsonb_build_object('actor_id',a,'tier',p.tier,'enabled',p.enabled,'amount',p.amount,'revision',p.revision::text);end $fn$;
create function public.claim_svip_daily_bonus_v1(p_request_id uuid,p_day date,p_expected_amount bigint,p_expected_tier smallint) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();today date:=(statement_timestamp() at time zone 'UTC')::date;m private.svip_memberships;p private.svip_club_daily_policies_v1;c private.svip_club_daily_claims_v1;q private.svip_club_daily_requests_v1;g public.reward_grants;d jsonb;h text;replayed boolean:=false;
begin
 if a is null or auth.jwt()->>'is_anonymous'='true' or not exists(select 1 from public.profiles where id=a and status='active') then raise exception 'ACTIVE_ACCOUNT_REQUIRED' using errcode='42501';end if;
 if p_request_id is null or p_day is null or p_expected_amount is null or p_expected_amount not between 1 and 1000000000 or p_expected_tier is null or p_expected_tier not between 1 and 10 then raise exception 'SVIP_DAILY_REQUEST_INVALID' using errcode='22023';end if;
 h:=md5(jsonb_build_array(p_day,p_expected_amount,p_expected_tier)::text);
 perform pg_advisory_xact_lock(hashtextextended('svip-daily:'||a::text,0));
 select * into q from private.svip_club_daily_requests_v1 where user_id=a and request_id=p_request_id;
 if found then
  if q.body_hash<>h then raise exception 'SVIP_DAILY_REQUEST_CONFLICT' using errcode='22023';end if;
  select * into strict c from private.svip_club_daily_claims_v1 where id=q.claim_id;replayed:=true;
 else
  if p_day<>today then raise exception 'SVIP_DAILY_CURRENT_UTC_DAY_REQUIRED' using errcode='22023';end if;
  select * into c from private.svip_club_daily_claims_v1 where user_id=a and day=today;
  if found then
   if c.amount<>p_expected_amount or c.tier<>p_expected_tier then raise exception 'SVIP_DAILY_CLAIM_CHANGED_REFRESH' using errcode='22023';end if;replayed:=true;
  else
   insert into public.wallets(user_id) values(a) on conflict do nothing;
   perform 1 from public.wallets where user_id=a for update;
   select * into m from private.svip_memberships where user_id=a order by created_at desc limit 1 for share;
   if m.id is null or m.status<>'active' or m.starts_at>statement_timestamp() or (not coalesce(m.permanent,false) and (m.ends_at is null or m.ends_at<=statement_timestamp())) or m.revoked_at is not null or m.tier<>p_expected_tier then raise exception 'ACTIVE_SVIP_REQUIRED' using errcode='42501';end if;
   select * into p from private.svip_club_daily_policies_v1 where tier=m.tier for share;
   if not found or not p.enabled or p.amount<>p_expected_amount then raise exception 'SVIP_DAILY_UNAVAILABLE_REFRESH' using errcode='42501';end if;
   insert into public.reward_grants(request_id,user_id,source,reward_kind,quantity,permanent,state,reason,actor_id) values(p_request_id,a,'campaign','coins',p.amount,true,'active','SVIP daily check-in '||today::text,a) returning * into g;
   d:=private.apply_reward_canonical(a,'coins',null,p.amount,null,true,p_request_id,a,'SVIP daily check-in '||today::text,g.id);
   update public.reward_grants set canonical_table=d->>'canonical_table',canonical_id=d->>'canonical_id',after_snapshot=d,applied_at=now() where id=g.id;
   insert into private.svip_club_daily_claims_v1(user_id,day,tier,membership_id,amount,grant_id) values(a,today,m.tier,m.id,p.amount,g.id) returning * into c;
  end if;
  insert into private.svip_club_daily_requests_v1 values(a,p_request_id,h,c.id);
 end if;
 return jsonb_build_object('claim_id',c.id,'day',c.day,'amount',c.amount,'tier',c.tier,'already_claimed',replayed);
end $fn$;
revoke all on function public.owner_load_svip_daily_policies_v1(),public.owner_save_svip_daily_policy_v1(smallint,boolean,bigint,bigint,text),public.claim_svip_daily_bonus_v1(uuid,date,bigint,smallint) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_svip_daily_policies_v1(),public.owner_save_svip_daily_policy_v1(smallint,boolean,bigint,bigint,text),public.claim_svip_daily_bonus_v1(uuid,date,bigint,smallint) to authenticated;
notify pgrst,'reload schema';
