-- Detached review only: no deploy, no schema changes beyond one public read RPC.
begin;
do $guard$
begin
 if (select environment from private.usd_instant_global_host_environment_v1 where singleton) is distinct from 'production'
 or to_regprocedure('public.read_monthly_recharge_public_policy_v1()') is not null
 or md5(pg_get_functiondef(to_regprocedure('public.claim_monthly_recharge_fixed_v1(uuid,bigint,timestamp with time zone,bigint)'))) is distinct from 'a62b8bb7cc360a773f3a5a3ed3be1f65'
 or md5(pg_get_functiondef(to_regprocedure('public.load_my_monthly_recharge_fixed_v1()'))) is distinct from '2be29fcb7c078b097cc6237a8f8a2e0b'
 or md5(pg_get_functiondef(to_regprocedure('public.owner_schedule_monthly_recharge_fixed_v1(bigint,timestamp with time zone,text)'))) is distinct from '20e5c5cd38c0807ff81f0eec33246b43'
 then raise exception 'Exact Production monthly policy prerequisites changed or reader exists';end if;
end
$guard$;
create function public.read_monthly_recharge_public_policy_v1()
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare
 observed_at constant timestamptz := statement_timestamp();
 p timestamptz:=(date_trunc('month',observed_at at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh');
 e timestamptz:=(((p at time zone 'Asia/Riyadh')+interval '1 month') at time zone 'Asia/Riyadh');
 env text; b private.monthly_recharge_fixed_boundary_v1; m private.fixed_recharge_month_admission_v1;
 c public.reward_campaigns; source_tiers jsonb; item jsonb; threshold_text text; coins_text text;
 threshold_value numeric; coins_value numeric; prev_threshold numeric:=0; prev_coins numeric:=0;
 rendered jsonb:='[]'::jsonb; policy_revision text:=null; state text:='unavailable';
begin
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if env is distinct from 'production' then return null;end if;
 select * into b from private.monthly_recharge_fixed_boundary_v1 where singleton;
 if found and b.effective_from<=p then
  if not b.enabled then state:='paused';
  elsif b.enabled then
   -- Exact current admitted cohort only. Never read latest draft or mutate a rollover.
   select * into m from private.fixed_recharge_month_admission_v1 where period_start=p and period_end=e;
   if found then
    select * into c from public.reward_campaigns where id=m.campaign_id;
    if found and c.kind='monthly' and c.status='active' and c.timezone='Asia/Riyadh' and c.starts_at=p and c.ends_at=e
      and c.claim_starts_at=p and c.claim_ends_at=e and c.config->>'variant'='fixed_monthly_recharge_delta_v1'
      and c.config->>'policy_revision'=m.policy_revision::text and m.policy_revision>0 then
     select d.tiers into source_tiers from private.monthly_recharge_fixed_policy_drafts_v1 d where d.revision=m.policy_revision;
     if found and jsonb_typeof(source_tiers)='array' then
      if jsonb_array_length(source_tiers) between 1 and 100 then
       state:='active';
       for item in select value from jsonb_array_elements(source_tiers) loop
        if jsonb_typeof(item) is distinct from 'object' then state:='unavailable';exit;end if;
        if (select count(*) from jsonb_object_keys(item))<>2
         or jsonb_typeof(item->'threshold_usd_cents') is distinct from 'string'
         or jsonb_typeof(item->'target_coins') is distinct from 'string' then state:='unavailable';exit;end if;
        threshold_text:=item->>'threshold_usd_cents';coins_text:=item->>'target_coins';
        if threshold_text!~'^[1-9][0-9]{0,13}$' or coins_text!~'^[1-9][0-9]{0,15}$' then state:='unavailable';exit;end if;
        threshold_value:=threshold_text::numeric;coins_value:=coins_text::numeric;
        if threshold_value>99999999999999 or coins_value>9007199254740991
          or threshold_value<=prev_threshold or coins_value<=prev_coins then state:='unavailable';exit;end if;
        rendered:=rendered||jsonb_build_array(jsonb_build_object('thresholdUsdCents',threshold_text,'targetCoins',coins_text));
        prev_threshold:=threshold_value;prev_coins:=coins_value;
       end loop;
       if state='active' then policy_revision:=m.policy_revision::text;end if;
      end if;
     end if;
    end if;
   end if;
  end if;
 end if;
 if state<>'active' then rendered:='[]'::jsonb;policy_revision:=null;end if;
 return jsonb_build_object(
  'schema','funnyroom.monthly-recharge.public.v1','environment','production','program','fixed_monthly_recharge_delta_v1',
  'currency','USD','timezone','Asia/Riyadh','publicApproved',true,'state',state,'policyRevision',policy_revision,
  'periodStart',to_char(p at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'periodEnd',to_char(e at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'publishedAt',to_char(observed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'validUntil',to_char(least(e,observed_at+interval '60 seconds') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'tiers',rendered);
end
$fn$;
revoke all on function public.read_monthly_recharge_public_policy_v1() from public,anon,authenticated,service_role;
grant execute on function public.read_monthly_recharge_public_policy_v1() to anon;
commit;
