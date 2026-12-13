-- Preserve policy and amounts; bring Production's once-per-account reward receipt fence to Stage parity.
select 1 from private.daily_coin_grant_policy where singleton for update;
do $pre$ begin if md5(pg_get_functiondef('private.apply_daily_coin_grant_v1(uuid,text,date)'::regprocedure)) not in ('3438b1a5a92c7bb44d8f50778ed047e8','2949022a2eeaa22b53f3864f8835cd83') then raise exception 'LEGACY_GRANT_SOURCE_DRIFT';end if;end $pre$;
CREATE OR REPLACE FUNCTION private.apply_daily_coin_grant_v1(p_user uuid, p_kind text, p_claim_date date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_policy private.daily_coin_grant_policy%rowtype;
  v_amount bigint; v_claim uuid; v_entry uuid; v_balance bigint; v_created timestamptz;
begin
  if p_kind not in ('signup','daily') then raise exception 'INVALID_GRANT_KIND'; end if;
  select * into v_policy from private.daily_coin_grant_policy where singleton=true FOR SHARE;
  if not found or (p_kind='signup' and not v_policy.enabled) then return jsonb_build_object('status','disabled','granted',0); end if;

  if p_kind='daily' then
    if p_claim_date<>(now() at time zone 'Asia/Riyadh')::date then raise exception 'INVALID_CLAIM_DAY'; end if;
    if not v_policy.daily_enabled or v_policy.daily_archived_at is not null then return jsonb_build_object('status','disabled','granted',0); end if;
    if now()<v_policy.daily_starts_at then return jsonb_build_object('status','not_started','granted',0); end if;
    if (v_policy.daily_ends_at is not null and now()>=v_policy.daily_ends_at)
      or (v_policy.daily_duration_days is not null and now()>=v_policy.daily_starts_at+make_interval(days=>v_policy.daily_duration_days))
      then return jsonb_build_object('status','ended','granted',0); end if;
    select created_at into v_created from public.profiles where id=p_user and status='active';
    if not found then raise exception 'ACTIVE_PROFILE_REQUIRED'; end if;
    if (v_policy.daily_cohort='new' and v_created<v_policy.daily_cohort_cutoff)
      or (v_policy.daily_cohort='old' and v_created>=v_policy.daily_cohort_cutoff)
      then return jsonb_build_object('status','not_eligible','granted',0); end if;
  end if;
  v_amount:=case when p_kind='signup' then v_policy.signup_amount else v_policy.daily_amount end;
  if v_amount<=0 then return jsonb_build_object('status','disabled','granted',0); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||':'||p_kind||':'||case when p_kind='signup' then 'once' else p_claim_date::text end,0));
  select id into v_claim from private.daily_coin_grant_claims where user_id=p_user and grant_kind=p_kind and (p_kind='signup' or claim_date=p_claim_date) limit 1;
  if v_claim is not null then
    select coin_balance into v_balance from public.wallets where user_id=p_user;
    return jsonb_build_object('status','already_granted','granted',0,'balance',coalesce(v_balance,0),'claim_date',p_claim_date);
  end if;
  insert into public.wallets(user_id,coin_balance,earned_balance,updated_at)
  values(p_user,v_amount,0,now())
  on conflict(user_id) do update set coin_balance=public.wallets.coin_balance+excluded.coin_balance,updated_at=now()
  returning coin_balance into v_balance;
  insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
  values(p_user,'adjustment',v_amount,0,'daily_coin_grant',p_kind||':'||p_claim_date::text,null,
    case when p_kind='signup' then 'New account coin grant: '||v_amount::text else 'Daily app-open coin grant: '||v_amount::text||' • Riyadh '||p_claim_date::text end)
  returning id into v_entry;
  insert into private.daily_coin_grant_claims(user_id,grant_kind,claim_date,amount,wallet_entry_id)
  values(p_user,p_kind,p_claim_date,v_amount,v_entry);
  insert into public.user_notifications(user_id,kind,title,body)
  values(p_user,'wallet',
    case when p_kind='signup' then 'Welcome to Funny Room!' else v_amount::text||' coins received' end,
    case when p_kind='signup' then 'Your new ID earned a one-time welcome reward of '||to_char(v_amount,'FM999G999G999G999G990')||' coins.'
         else '🪙 '||v_amount::text||' coins were added for '||p_claim_date::text||'.' end);
  return jsonb_build_object('status','granted','granted',v_amount,'balance',v_balance,'claim_date',p_claim_date);
end;
$function$;
revoke all on function private.apply_daily_coin_grant_v1(uuid,text,date) from public,anon,authenticated;

