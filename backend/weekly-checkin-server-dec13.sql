-- Preserve exact current once-per-account signup helper; no legacy panel switch is changed.
DO $guard$ BEGIN
 IF pg_get_functiondef('private.apply_daily_coin_grant_v1(uuid,text,date)'::regprocedure) IS DISTINCT FROM $baseline$CREATE OR REPLACE FUNCTION private.apply_daily_coin_grant_v1(p_user uuid, p_kind text, p_claim_date date)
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
$function$
$baseline$ THEN RAISE EXCEPTION 'LEGACY_GRANT_SOURCE_CHANGED'; END IF;
END $guard$;
CREATE OR REPLACE FUNCTION private.apply_daily_coin_grant_pre_weekly_dec13(p_user uuid, p_kind text, p_claim_date date)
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
$function$
;
REVOKE ALL ON FUNCTION private.apply_daily_coin_grant_pre_weekly_dec13(uuid,text,date) FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE private.weekly_checkin_policy_v1(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),enabled boolean NOT NULL DEFAULT false,activation_at timestamptz,revision uuid NOT NULL DEFAULT gen_random_uuid(),CHECK(NOT enabled OR activation_at IS NOT NULL));
INSERT INTO private.weekly_checkin_policy_v1 DEFAULT VALUES;
CREATE TABLE private.weekly_checkin_receipts_v1(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id),claim_date date NOT NULL,sequence bigint NOT NULL CHECK(sequence>0),cycle bigint GENERATED ALWAYS AS((sequence-1)/7+1) STORED,day integer GENERATED ALWAYS AS(((sequence-1)%7+1)::integer) STORED,coins bigint NOT NULL CHECK(coins=CASE((sequence-1)%7+1) WHEN 1 THEN 500 WHEN 2 THEN 1000 WHEN 3 THEN 2000 WHEN 4 THEN 3000 WHEN 5 THEN 4000 WHEN 6 THEN 5000 WHEN 7 THEN 10000 END),wallet_entry_id uuid NOT NULL UNIQUE REFERENCES public.wallet_entries(id),created_at timestamptz NOT NULL DEFAULT clock_timestamp(),UNIQUE(user_id,claim_date),UNIQUE(user_id,sequence));
ALTER TABLE private.weekly_checkin_policy_v1 ENABLE ROW LEVEL SECURITY;ALTER TABLE private.weekly_checkin_receipts_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.weekly_checkin_policy_v1,private.weekly_checkin_receipts_v1 FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION private.weekly_checkin_snapshot_v1(p_at timestamptz) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); d date:=(p_at AT TIME ZONE 'Asia/Riyadh')::date; p private.weekly_checkin_policy_v1; r private.weekly_checkin_receipts_v1; n bigint; active boolean; legacy_today boolean; hist jsonb; legacy jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED' USING ERRCODE='42501'; END IF;
 SELECT * INTO p FROM private.weekly_checkin_policy_v1 WHERE singleton;
 SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id=u AND status='active') INTO active;
 SELECT EXISTS(SELECT 1 FROM private.daily_coin_grant_claims WHERE user_id=u AND claim_date=d) INTO legacy_today;
 SELECT * INTO r FROM private.weekly_checkin_receipts_v1 WHERE user_id=u AND claim_date=d;
 SELECT coalesce(max(sequence),0)+1 INTO n FROM private.weekly_checkin_receipts_v1 WHERE user_id=u;
 IF r.id IS NOT NULL THEN n:=r.sequence; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('receipt_id',id,'claim_date',claim_date,'day',day,'cycle_day',day,'cycle',cycle,'reward',jsonb_build_object('coins',coins)) ORDER BY sequence),'[]') INTO hist FROM private.weekly_checkin_receipts_v1 WHERE user_id=u;
 SELECT coalesce(jsonb_agg(jsonb_build_object('claim_date',claim_date,'grant_kind',grant_kind,'coins',amount,'wallet_entry_id',wallet_entry_id) ORDER BY claim_date),'[]') INTO legacy FROM private.daily_coin_grant_claims WHERE user_id=u;
 RETURN jsonb_build_object('policy_key','recurring_weekly_checkin_v1','contract_version',1,'timezone','Asia/Riyadh','claim_mode','manual','recurring',true,'reset_on_missed',false,
 'enabled',coalesce(p.enabled AND p.activation_at<=p_at AND active AND NOT legacy_today AND NOT (SELECT daily_enabled FROM private.daily_coin_grant_policy WHERE singleton),false),'eligible',active,'legacy_claimed_today',legacy_today,'activation_at',p.activation_at,'legacy_grants_disabled',NOT coalesce((SELECT daily_enabled FROM private.daily_coin_grant_policy WHERE singleton),true),'legacy_unconfirmed_retirement_allowed',false,
 'claim_date',d,'claimed',r.id IS NOT NULL,'day',((n-1)%7+1),'cycle',((n-1)/7+1),
 'schedule','[{"coins":500},{"coins":1000},{"coins":2000},{"coins":3000},{"coins":4000},{"coins":5000},{"coins":10000}]'::jsonb,
 'history',hist,'history_complete',true,'legacy_history',legacy,'legacy_history_complete',true);
END $$;
REVOKE ALL ON FUNCTION private.weekly_checkin_snapshot_v1(timestamptz) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.load_my_weekly_checkin_v1() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT private.weekly_checkin_snapshot_v1(statement_timestamp()) $$;
REVOKE ALL ON FUNCTION public.load_my_weekly_checkin_v1() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_my_weekly_checkin_v1() TO authenticated;


CREATE FUNCTION private.claim_weekly_checkin_v1(p_expected_date date,p_expected_cycle bigint,p_expected_day integer) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); p private.weekly_checkin_policy_v1; t timestamptz; d date; r private.weekly_checkin_receipts_v1; n bigint; amount bigint; entry uuid; bal bigint; result_status text;g public.reward_grants;proof jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED' USING ERRCODE='42501'; END IF;
 IF current_setting('request.method',true) IN ('GET','HEAD') THEN RAISE EXCEPTION 'POST_REQUIRED' USING ERRCODE='25006'; END IF;
 -- Shared policy locks drain old signup/daily calls before an activation transaction.
 PERFORM 1 FROM private.daily_coin_grant_policy WHERE singleton FOR SHARE;
 SELECT * INTO p FROM private.weekly_checkin_policy_v1 WHERE singleton FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'WEEKLY_POLICY_MISSING'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('weekly-checkin:'||u::text,0));
 -- Match current safe-reset serialization, then profile-before-wallet/FK order.
 PERFORM pg_advisory_xact_lock(hashtextextended(u::text||':safe_reset_v3',0));
 -- FK-strength lock protects identity/deletion without blocking non-key profile updates.
 -- Active eligibility is checked at this server read, not frozen for the whole transaction.
 PERFORM 1 FROM public.profiles WHERE id=u AND status='active' FOR KEY SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ACTIVE_PROFILE_REQUIRED'; END IF;
 t:=clock_timestamp(); d:=(t AT TIME ZONE 'Asia/Riyadh')::date;
 IF p_expected_date IS DISTINCT FROM d THEN RETURN jsonb_build_object('status','stale_snapshot','granted',0,'signin',private.weekly_checkin_snapshot_v1(t)); END IF;
 SELECT * INTO r FROM private.weekly_checkin_receipts_v1 WHERE user_id=u AND claim_date=d;
 IF r.id IS NOT NULL THEN
 IF p_expected_cycle IS DISTINCT FROM r.cycle OR p_expected_day IS DISTINCT FROM r.day THEN RETURN jsonb_build_object('status','stale_snapshot','granted',0,'signin',private.weekly_checkin_snapshot_v1(t)); END IF;
 result_status:='already_granted';
 ELSIF NOT p.enabled OR p.activation_at IS NULL OR t<p.activation_at OR (SELECT daily_enabled FROM private.daily_coin_grant_policy WHERE singleton) THEN
 RETURN jsonb_build_object('status','disabled','granted',0,'signin',private.weekly_checkin_snapshot_v1(t));
 ELSE
 -- Exact legacy daily lock and durable receipt check: no duplicate on cutover day.
 PERFORM pg_advisory_xact_lock(hashtextextended(u::text||':daily:'||d::text,0));
 IF EXISTS(SELECT 1 FROM private.daily_coin_grant_claims WHERE user_id=u AND claim_date=d) THEN
 RETURN jsonb_build_object('status','legacy_already_granted','granted',0,'signin',private.weekly_checkin_snapshot_v1(t));
 END IF;
 SELECT coalesce(max(sequence),0)+1 INTO n FROM private.weekly_checkin_receipts_v1 WHERE user_id=u;
 IF p_expected_cycle IS DISTINCT FROM ((n-1)/7+1) OR p_expected_day IS DISTINCT FROM ((n-1)%7+1)::integer THEN RETURN jsonb_build_object('status','stale_snapshot','granted',0,'signin',private.weekly_checkin_snapshot_v1(t)); END IF;
 amount:=(ARRAY[500,1000,2000,3000,4000,5000,10000]::bigint[])[((n-1)%7+1)::integer];
 INSERT INTO public.reward_grants(request_id,user_id,source,reward_kind,quantity,permanent,state,reason,actor_id) VALUES(gen_random_uuid(),u,'campaign','coins',amount,true,'active','Weekly check-in '||d::text,u) RETURNING * INTO g;
 proof:=private.apply_reward_canonical(u,'coins',null,amount,null,true,g.request_id,u,'Weekly check-in '||d::text,g.id);
 UPDATE public.reward_grants SET canonical_table=proof->>'canonical_table',canonical_id=proof->>'canonical_id',after_snapshot=proof,applied_at=now() WHERE id=g.id;
 entry:=(proof->>'canonical_id')::uuid;
 SELECT coin_balance INTO bal FROM public.wallets WHERE user_id=u;
 INSERT INTO private.weekly_checkin_receipts_v1(user_id,claim_date,sequence,coins,wallet_entry_id,created_at)
 VALUES(u,d,n,amount,entry,t) RETURNING * INTO r;
 result_status:='granted';
 END IF;
 SELECT coin_balance INTO bal FROM public.wallets WHERE user_id=u;
 RETURN jsonb_build_object('status',result_status,'granted',CASE WHEN result_status='granted' THEN r.coins ELSE 0 END,'balance',bal,
 'receipt',jsonb_build_object('id',r.id,'claim_date',r.claim_date,'day',r.day,'cycle',r.cycle,'coins',r.coins),'signin',private.weekly_checkin_snapshot_v1(t));
END $$;
REVOKE ALL ON FUNCTION private.claim_weekly_checkin_v1(date,bigint,integer) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.claim_my_weekly_checkin_v1(p_expected_date date,p_expected_cycle bigint,p_expected_day integer) RETURNS jsonb LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path='' AS $$ SELECT private.claim_weekly_checkin_v1(p_expected_date,p_expected_cycle,p_expected_day) $$;
REVOKE ALL ON FUNCTION public.claim_my_weekly_checkin_v1(date,bigint,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_my_weekly_checkin_v1(date,bigint,integer) TO authenticated;


CREATE OR REPLACE FUNCTION private.apply_daily_coin_grant_v1(p_user uuid,p_kind text,p_claim_date date) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
BEGIN
 IF p_kind='daily' THEN
  PERFORM 1 FROM private.daily_coin_grant_policy WHERE singleton FOR SHARE;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text||':daily:'||p_claim_date::text,0));
  IF EXISTS(SELECT 1 FROM private.weekly_checkin_receipts_v1 WHERE user_id=p_user AND claim_date=p_claim_date) THEN RETURN jsonb_build_object('status','already_granted','granted',0,'claim_date',p_claim_date);END IF;
 END IF;
 RETURN private.apply_daily_coin_grant_pre_weekly_dec13(p_user,p_kind,p_claim_date);
END $fn$;
REVOKE ALL ON FUNCTION private.apply_daily_coin_grant_v1(uuid,text,date) FROM PUBLIC,anon,authenticated,service_role;
NOTIFY pgrst,'reload schema';


REVOKE ALL ON FUNCTION private.weekly_checkin_snapshot_v1(timestamptz),private.claim_weekly_checkin_v1(date,bigint,integer) FROM service_role;
