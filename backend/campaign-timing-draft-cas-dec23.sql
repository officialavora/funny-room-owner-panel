-- Detached only. No new campaign table, payout, schedule store, or active change.
begin;
do $guard$
begin
 if coalesce((select environment from private.usd_instant_global_host_environment_v1 where singleton),'') not in ('production','staging')
 or to_regprocedure('public.owner_save_reward_campaign_timing_v1(uuid,integer,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,timestamp with time zone,text,uuid)') is not null
 or md5(pg_get_functiondef(to_regprocedure('public.owner_upsert_reward_campaign(uuid,jsonb,text,uuid)'))) is distinct from 'd22200ab246b476b731d707b4244d4d6'
 or md5(pg_get_functiondef(to_regprocedure('public.owner_set_reward_campaign_state(uuid,text,text,uuid)'))) is distinct from '7966c8f8699dd1b51f123cd246335eda'
 or md5(pg_get_functiondef(to_regprocedure('public.owner_load_campaign_detail(uuid)'))) is distinct from '469672eab7f2f2b05e7d260860bb8cad'
 or to_regclass('private.fixed_recharge_month_admission_v1') is null
 then raise exception 'Campaign timing preimage changed or route already exists';end if;
end
$guard$;
create function public.owner_save_reward_campaign_timing_v1(
 p_campaign uuid,p_expected_version integer,p_expected_updated_at timestamptz,
 p_starts_at timestamptz,p_ends_at timestamptz,p_claim_starts_at timestamptz,p_claim_ends_at timestamptz,
 p_reason text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid(); env text; b public.reward_campaigns; n public.reward_campaigns;
 pr public.reward_campaign_versions; au public.reward_campaign_audit; version_no_now integer;
begin
 if a is null or not coalesce(private.is_founder(a),false) or private.require_reward_owner('campaign.manage') is distinct from a
 then raise exception using errcode='42501',message='OWNER_PERMISSION_REQUIRED';end if;
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if env not in('production','staging') or env is null then raise exception 'ENVIRONMENT_MISMATCH';end if;
 if p_campaign is null or p_request_id is null or p_expected_updated_at is null or not isfinite(p_expected_updated_at) or p_expected_version is null
  or p_expected_version<0 or p_expected_version>=2147483647
  or length(btrim(coalesce(p_reason,''))) not between 5 and 250
  or p_starts_at is null or p_ends_at is null or not isfinite(p_starts_at) or not isfinite(p_ends_at)
  or p_ends_at<=p_starts_at or (p_claim_starts_at is not null and not isfinite(p_claim_starts_at))
  or (p_claim_ends_at is not null and not isfinite(p_claim_ends_at))
  or (p_claim_starts_at is not null and p_claim_ends_at is not null and p_claim_ends_at<=p_claim_starts_at)
 then raise exception using errcode='22023',message='CAMPAIGN_TIMING_INVALID';end if;
 perform pg_advisory_xact_lock(hashtextextended('reward-campaign-timing:'||p_request_id::text,0));
 select * into pr from public.reward_campaign_versions where id=p_request_id;
 if found then
  select * into au from public.reward_campaign_audit where version_id=pr.id and operation='edit_timing';
  if not found or pr.campaign_id is distinct from p_campaign or pr.created_by is distinct from a or au.actor_id is distinct from a
   or pr.version_no is distinct from p_expected_version+1 or pr.reason is distinct from btrim(p_reason)
   or (au.before_snapshot->>'updated_at')::timestamptz is distinct from p_expected_updated_at
   or (pr.snapshot->>'starts_at')::timestamptz is distinct from p_starts_at
   or (pr.snapshot->>'ends_at')::timestamptz is distinct from p_ends_at
   or (pr.snapshot->>'claim_starts_at')::timestamptz is distinct from p_claim_starts_at
   or (pr.snapshot->>'claim_ends_at')::timestamptz is distinct from p_claim_ends_at
  then raise exception using errcode='23505',message='CAMPAIGN_TIMING_REQUEST_CONFLICT';end if;
  return jsonb_build_object('actor_id',a,'environment',env,'campaign_id',p_campaign,'request_id',p_request_id,
   'version_id',pr.id,'version_no',pr.version_no,'status',pr.snapshot->>'status','updated_at',pr.snapshot->'updated_at',
   'starts_at',pr.snapshot->'starts_at','ends_at',pr.snapshot->'ends_at','claim_starts_at',pr.snapshot->'claim_starts_at','claim_ends_at',pr.snapshot->'claim_ends_at','idempotent',true);
 end if;
 if p_starts_at<statement_timestamp() then raise exception using errcode='22023',message='FUTURE_CAMPAIGN_START_REQUIRED';end if;
 select * into b from public.reward_campaigns where id=p_campaign for update;
 if not found then raise exception using errcode='P0002',message='CAMPAIGN_NOT_FOUND';end if;
 select coalesce(max(v.version_no),0) into version_no_now from public.reward_campaign_versions v where v.campaign_id=p_campaign;
 if b.updated_at is distinct from p_expected_updated_at or version_no_now is distinct from p_expected_version
 then raise exception using errcode='40001',message='CAMPAIGN_TIMING_CHANGED_REFRESH';end if;
 if b.status is distinct from 'draft'
  or b.config->>'variant'='fixed_monthly_recharge_delta_v1'
  or exists(select 1 from private.fixed_recharge_month_admission_v1 m where m.campaign_id=p_campaign)
  or exists(select 1 from public.reward_campaign_versions v where v.campaign_id=p_campaign and v.snapshot->>'status' is distinct from 'draft')
  or exists(select 1 from public.reward_campaign_audit x where x.campaign_id=p_campaign and x.operation in('state:active','state:paused','state:ended','state:archived'))
  or exists(select 1 from public.campaign_claims x where x.campaign_id=p_campaign)
 then raise exception using errcode='55000',message='CAMPAIGN_TIMING_REQUIRES_NEW_UNPUBLISHED_VERSION';end if;
 if b.starts_at is not distinct from p_starts_at and b.ends_at is not distinct from p_ends_at
  and b.claim_starts_at is not distinct from p_claim_starts_at and b.claim_ends_at is not distinct from p_claim_ends_at
 then raise exception using errcode='22023',message='CAMPAIGN_TIMING_UNCHANGED';end if;
 update public.reward_campaigns set starts_at=p_starts_at,ends_at=p_ends_at,claim_starts_at=p_claim_starts_at,claim_ends_at=p_claim_ends_at,
 updated_by=a,updated_at=now() where id=p_campaign returning * into n;
 insert into public.reward_campaign_versions(id,campaign_id,version_no,snapshot,reason,created_by)
 values(p_request_id,p_campaign,p_expected_version+1,to_jsonb(n),btrim(p_reason),a);
 insert into public.reward_campaign_audit(campaign_id,version_id,actor_id,operation,reason,before_snapshot,after_snapshot)
 values(p_campaign,p_request_id,a,'edit_timing',btrim(p_reason),to_jsonb(b),to_jsonb(n));
 return jsonb_build_object('actor_id',a,'environment',env,'campaign_id',p_campaign,'request_id',p_request_id,
  'version_id',p_request_id,'version_no',p_expected_version+1,'status',n.status,'updated_at',n.updated_at,
  'starts_at',n.starts_at,'ends_at',n.ends_at,'claim_starts_at',n.claim_starts_at,'claim_ends_at',n.claim_ends_at,'idempotent',false);
end
$fn$;
revoke all on function public.owner_save_reward_campaign_timing_v1(uuid,integer,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.owner_save_reward_campaign_timing_v1(uuid,integer,timestamptz,timestamptz,timestamptz,timestamptz,timestamptz,text,uuid) to authenticated;
commit;
