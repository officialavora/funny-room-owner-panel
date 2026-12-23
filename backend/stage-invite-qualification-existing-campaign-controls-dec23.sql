-- Detached invitation qualification settings only: stage. No row inserted by migration.
begin;
do $preflight$
begin
 if md5(pg_get_functiondef('public.owner_upsert_reward_campaign(uuid,jsonb,text,uuid)'::regprocedure)) is distinct from 'd22200ab246b476b731d707b4244d4d6'
 or md5(pg_get_functiondef('public.owner_duplicate_reward_campaign(uuid,text,text,uuid)'::regprocedure)) is distinct from '73ed89c457419b7ed68304aa7d6e34f8'
 or md5(pg_get_functiondef('public.owner_snapshot_campaign_top3(uuid,jsonb,text,uuid)'::regprocedure)) is distinct from '1cba1a13b0900ef585a82e73f13aa13c'
 or md5(pg_get_functiondef('public.owner_approve_campaign_top3(uuid,text,uuid)'::regprocedure)) is distinct from 'f952ae3821115aba203425a89cfccc43'
 or md5(pg_get_functiondef('public.claim_campaign_daily_benefit(uuid,date,uuid)'::regprocedure)) is distinct from 'c84d4a18fabda425c3f39f17f6218009'
 or md5(pg_get_functiondef('private.enforce_invite_campaign_draft_v1()'::regprocedure)) is distinct from '6ce870ddc91bb8e6ed3642f69eacaea7'
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or to_regprocedure('public.owner_read_invite_qualification_draft_v1()') is not null
 or has_any_column_privilege('authenticated','public.reward_campaigns','insert') or has_any_column_privilege('authenticated','public.reward_campaigns','update') or has_any_column_privilege('anon','public.reward_campaigns','insert') or has_any_column_privilege('anon','public.reward_campaigns','update')
 or (select count(*) from public.reward_campaigns where config->>'variant'='invite_friends' and status<>'archived')<>1
 or not exists(select 1 from public.reward_campaigns c
  where c.id='0ef36429-d3b2-4483-8dba-5b676e3c34da'::uuid and c.kind='custom' and c.status='draft'
  and c.config->>'variant'='invite_friends' and jsonb_typeof(c.config)='object'
  and c.config ?& array['banner_height','banner_width','coins_per_verified_invite','draft_schedule_only','eligibility_mode','reward_mode','threshold_unit','variant']
  and (select count(*) from jsonb_object_keys(c.config))=8)
 or exists(select 1 from public.reward_campaigns where config->>'variant'='invite_friends' and status not in ('draft','archived'))
 or exists(select 1 from public.campaign_banners b join public.reward_campaigns c on c.id=b.campaign_id where c.config->>'variant'='invite_friends' and b.active)
 or exists(select 1 from public.campaign_claims b join public.reward_campaigns c on c.id=b.campaign_id where c.config->>'variant'='invite_friends')
 or exists(select 1 from public.campaign_daily_claims b join public.reward_campaigns c on c.id=b.campaign_id where c.config->>'variant'='invite_friends')
 or exists(select 1 from public.campaign_ranking_snapshots b join public.reward_campaigns c on c.id=b.campaign_id where c.config->>'variant'='invite_friends')
 then raise exception 'INVITE_DRAFT_PREFLIGHT_CHANGED_REVIEW_REQUIRED';end if;
end;
$preflight$;
-- Prospective invite qualification DRAFT in the existing campaign table; no reward tiers, grants, or settlement.
CREATE OR REPLACE FUNCTION private.validate_invite_qualification_draft_v1(p_policy jsonb)
 RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO ''
AS $function$
declare k text; v jsonb;
begin
 if jsonb_typeof(p_policy) is distinct from 'object' or
  (select count(*) from jsonb_object_keys(p_policy))<>10 or
  not (p_policy ?& array['draft_enabled','minimum_verified_invites','verified_invite_basis','minimum_recharge','recharge_unit','recharge_scope','recharge_period','benefit_duration_days','benefit_anchor','benefit_basis'])
 or jsonb_typeof(p_policy->'draft_enabled') is distinct from 'boolean' then raise exception 'INVITE_DRAFT_POLICY_INVALID';end if;
 foreach k in array array['minimum_verified_invites','benefit_duration_days'] loop
  v:=p_policy->k;
  if v<>'null'::jsonb and (jsonb_typeof(v)<>'number' or (v#>>'{}')!~'^(0|[1-9][0-9]{0,9})$' or (v#>>'{}')::numeric>case when k='minimum_verified_invites' then 1000000000 else 3650 end or (k='minimum_verified_invites' and (v#>>'{}')::numeric<1)) then raise exception 'INVITE_DRAFT_INTEGER_INVALID';end if;
 end loop;
 v:=p_policy->'minimum_recharge';
 if v<>'null'::jsonb and (jsonb_typeof(v)<>'string' or (v#>>'{}')!~'^(0|[1-9][0-9]{0,18})$' or (v#>>'{}')::numeric>9223372036854775807) then raise exception 'INVITE_DRAFT_RECHARGE_INVALID';end if;
 foreach k in array array['verified_invite_basis','recharge_unit','recharge_scope','recharge_period','benefit_anchor','benefit_basis'] loop
  v:=p_policy->k;
  if v<>'null'::jsonb and (jsonb_typeof(v)<>'string' or length(btrim(v#>>'{}')) not between 1 and 200 or (v#>>'{}')<>btrim(v#>>'{}')) then raise exception 'INVITE_DRAFT_CHOICE_INVALID';end if;
 end loop;
 if p_policy->>'verified_invite_basis' is not null and p_policy->>'verified_invite_basis' not in ('verified_signup','email_verified_signup','owner_defined') then raise exception 'INVITE_DRAFT_VERIFICATION_INVALID';end if;
 if p_policy->>'recharge_unit' is not null and p_policy->>'recharge_unit' not in ('usd_cents','coins') then raise exception 'INVITE_DRAFT_UNIT_INVALID';end if;
 if p_policy->>'recharge_scope' is not null and p_policy->>'recharge_scope' not in ('each_invitee','aggregate_invitees','inviter') then raise exception 'INVITE_DRAFT_SCOPE_INVALID';end if;
 if p_policy->>'recharge_period' is not null and p_policy->>'recharge_period'<>'calendar_month' then raise exception 'INVITE_DRAFT_PERIOD_INVALID';end if;
 if p_policy->>'benefit_anchor' is not null and p_policy->>'benefit_anchor' not in ('signup_at','linked_at','qualified_at','owner_defined') then raise exception 'INVITE_DRAFT_ANCHOR_INVALID';end if;
 return p_policy||jsonb_build_object('schema_version',1,'status','draft_only','settlement_ready',false,'activates_benefit',false);
end
$function$;
REVOKE ALL ON FUNCTION private.validate_invite_qualification_draft_v1(jsonb) FROM public,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION private.enforce_invite_campaign_draft_v1()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO ''
AS $function$
declare n text:=new.config->>'coins_per_verified_invite';d jsonb;old_inv boolean:=false;new_inv boolean:=coalesce(new.config->>'variant'='invite_friends',false); k text;
begin
 if tg_op='UPDATE' then
  old_inv:=coalesce(old.config->>'variant'='invite_friends',false);
  if old_inv and not new_inv then raise exception 'INVITE_CAMPAIGN_VARIANT_IMMUTABLE' using errcode='22023';end if;
  if old.config?'invite_qualification_draft_v1' and not (new.config?'invite_qualification_draft_v1') then raise exception 'INVITE_DRAFT_POLICY_PROTECTED';end if;
  if old_inv and new.config?'invite_qualification_draft_v1' then
   foreach k in array array['coins_per_verified_invite','threshold_unit','reward_mode','inviter_benefit_hours','eligibility_mode'] loop
    if old.config->k is distinct from new.config->k then raise exception 'INVITE_LEGACY_TERMS_PROTECTED';end if;
   end loop;
  end if;
 end if;
 if new.config?'invite_qualification_draft_v1' then
  if not new_inv or new.kind<>'custom' or new.config->>'eligibility_mode' is distinct from 'invites' then raise exception 'INVITE_DRAFT_VARIANT_REQUIRED';end if;
  d:=new.config->'invite_qualification_draft_v1';
  if private.validate_invite_qualification_draft_v1(d-'schema_version'-'status'-'settlement_ready'-'activates_benefit') is distinct from d then raise exception 'INVITE_DRAFT_POLICY_INVALID';end if;
 elsif new_inv then
  -- Original Stage reference-only config validation unchanged for existing legacy drafts.
  if new.kind<>'custom' or new.config->>'eligibility_mode' is distinct from 'invites' or new.config->>'threshold_unit' is distinct from 'invite_count' or new.config->>'reward_mode' is distinct from 'verified_invite_each' then raise exception 'INVITE_CAMPAIGN_CONFIG_INVALID' using errcode='22023';end if;
  if n is null or n !~ '^[1-9][0-9]{0,15}$' or n::numeric>9007199254740991 then raise exception 'INVITE_CAMPAIGN_COINS_INVALID' using errcode='22023';end if;
  if new.config?'inviter_benefit_hours' and (jsonb_typeof(new.config->'inviter_benefit_hours') is distinct from 'number' or new.config->>'inviter_benefit_hours' !~ '^[1-9][0-9]{0,3}$' or case when new.config->>'inviter_benefit_hours' ~ '^[1-9][0-9]{0,3}$' then (new.config->>'inviter_benefit_hours')::integer>8760 else true end) then raise exception 'INVITER_BENEFIT_HOURS_INVALID' using errcode='22023';end if;
 end if;
 if new_inv and new.status not in ('draft','archived') then raise exception 'INVITE_CAMPAIGN_VERIFIED_PAYOUT_NOT_CONFIGURED' using errcode='0A000';end if;
 return new;
end
$function$;
REVOKE ALL ON FUNCTION private.enforce_invite_campaign_draft_v1() FROM public,anon,authenticated,service_role;
CREATE UNIQUE INDEX reward_campaign_invite_open_unique_v1 ON public.reward_campaigns ((config->>'variant')) WHERE config->>'variant'='invite_friends' AND status<>'archived';

CREATE OR REPLACE FUNCTION public.owner_read_invite_qualification_draft_v1()
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
declare a uuid:=private.assert_web_runtime_founder_v1(); env text; c public.reward_campaigns; detail jsonb; ver integer;
begin
 if private.require_reward_owner('owner.recharge_campaign.view') is distinct from a then raise exception 'OWNER_PERMISSION_REQUIRED';end if;
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if env not in('production','staging') then raise exception 'ENVIRONMENT_MISMATCH';end if;
 select * into c from public.reward_campaigns where config->>'variant'='invite_friends' and status<>'archived';
 if not found then return jsonb_build_object('actor_id',a,'environment',env,'exists',false,'can_create',true,'settlement_ready',false,'activates_benefit',false);end if;
 select coalesce(max(version_no),0) into ver from public.reward_campaign_versions where campaign_id=c.id;
 detail:=public.owner_load_campaign_detail(c.id);
 return jsonb_build_object('actor_id',a,'environment',env,'exists',true,'can_create',false,'settlement_ready',false,'activates_benefit',false,'campaign_detail',detail,'version_no',ver,
 'editable',c.kind='custom' and c.status='draft' and not exists(select 1 from public.reward_campaign_versions v where v.campaign_id=c.id and v.snapshot->>'status' is distinct from 'draft') and not exists(select 1 from public.reward_campaign_audit x where x.campaign_id=c.id and x.operation in ('state:active','state:paused','state:ended','state:archived')) and not exists(select 1 from public.campaign_claims x where x.campaign_id=c.id) and not exists(select 1 from public.campaign_daily_claims x where x.campaign_id=c.id) and not exists(select 1 from public.campaign_ranking_snapshots x where x.campaign_id=c.id),'policy',c.config->'invite_qualification_draft_v1');
end
$function$;

CREATE OR REPLACE FUNCTION public.owner_save_invite_qualification_draft_v1(p_campaign uuid,p_expected_version integer,p_expected_updated_at timestamptz,p_policy jsonb,p_reason text,p_request_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare a uuid:=private.assert_web_runtime_founder_v1();env text;b public.reward_campaigns;n public.reward_campaigns;pr public.reward_campaign_versions;au public.reward_campaign_audit;ver integer;d jsonb:=private.validate_invite_qualification_draft_v1(p_policy);
begin
 if private.require_reward_owner('campaign.manage') is distinct from a then raise exception 'OWNER_PERMISSION_REQUIRED';end if;
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if env not in ('production','staging') or p_campaign is null or p_request_id is null or p_expected_version is null or p_expected_version<0 or p_expected_version>=2147483647 or p_expected_updated_at is null or not isfinite(p_expected_updated_at) or length(btrim(coalesce(p_reason,''))) not between 5 and 250 then raise exception 'INVITE_DRAFT_REQUEST_INVALID';end if;
 perform pg_advisory_xact_lock(hashtextextended('invite-qualification:'||p_request_id::text,0));
 select * into pr from public.reward_campaign_versions where id=p_request_id;
 if found then
  select * into au from public.reward_campaign_audit where version_id=pr.id and operation='edit_invite_qualification_draft';
  if not found or pr.campaign_id is distinct from p_campaign or pr.created_by is distinct from a or au.actor_id is distinct from a or pr.version_no is distinct from p_expected_version+1 or pr.reason is distinct from btrim(p_reason) or (au.before_snapshot->>'updated_at')::timestamptz is distinct from p_expected_updated_at or pr.snapshot->'config'->'invite_qualification_draft_v1' is distinct from d then raise exception 'INVITE_DRAFT_REQUEST_CONFLICT';end if;
  return jsonb_build_object('actor_id',a,'environment',env,'campaign_id',p_campaign,'request_id',p_request_id,'version_id',pr.id,'version_no',pr.version_no,'status','draft','updated_at',pr.snapshot->'updated_at','policy',d,'settlement_ready',false,'activates_benefit',false,'idempotent',true);
 end if;
 select * into b from public.reward_campaigns where id=p_campaign for update;
 if not found then raise exception 'INVITE_DRAFT_NOT_FOUND';end if;
 select coalesce(max(version_no),0) into ver from public.reward_campaign_versions where campaign_id=p_campaign;
 if b.updated_at is distinct from p_expected_updated_at or ver is distinct from p_expected_version then raise exception 'INVITE_DRAFT_CHANGED_RELOAD';end if;
 if b.kind<>'custom' or b.config->>'variant' is distinct from 'invite_friends' or b.status<>'draft' or exists(select 1 from public.reward_campaign_versions v where v.campaign_id=p_campaign and v.snapshot->>'status' is distinct from 'draft') or exists(select 1 from public.reward_campaign_audit x where x.campaign_id=p_campaign and x.operation in('state:active','state:paused','state:ended','state:archived')) or exists(select 1 from public.campaign_claims x where x.campaign_id=p_campaign) or exists(select 1 from public.campaign_daily_claims x where x.campaign_id=p_campaign) or exists(select 1 from public.campaign_ranking_snapshots x where x.campaign_id=p_campaign) then raise exception 'INVITE_DRAFT_REQUIRES_UNPUBLISHED_CAMPAIGN';end if;
 if b.config->'invite_qualification_draft_v1' is not distinct from d then raise exception 'INVITE_DRAFT_UNCHANGED';end if;
 update public.reward_campaigns set config=jsonb_set(b.config,'{invite_qualification_draft_v1}',d,true),updated_by=a,updated_at=now() where id=p_campaign returning * into n;
 insert into public.reward_campaign_versions(id,campaign_id,version_no,snapshot,reason,created_by) values(p_request_id,p_campaign,ver+1,to_jsonb(n),btrim(p_reason),a);
 insert into public.reward_campaign_audit(campaign_id,version_id,actor_id,operation,reason,before_snapshot,after_snapshot) values(p_campaign,p_request_id,a,'edit_invite_qualification_draft',btrim(p_reason),to_jsonb(b),to_jsonb(n));
 return jsonb_build_object('actor_id',a,'environment',env,'campaign_id',p_campaign,'request_id',p_request_id,'version_id',p_request_id,'version_no',ver+1,'status',n.status,'updated_at',n.updated_at,'policy',d,'settlement_ready',false,'activates_benefit',false,'idempotent',false);
end
$function$;

CREATE OR REPLACE FUNCTION public.owner_create_invite_qualification_draft_v1(p_starts_at timestamptz,p_ends_at timestamptz,p_reason text,p_request_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare a uuid:=private.assert_web_runtime_founder_v1();env text;c public.reward_campaigns;pr public.reward_campaign_versions;au public.reward_campaign_audit;d jsonb;
begin
 if private.require_reward_owner('campaign.manage') is distinct from a then raise exception 'OWNER_PERMISSION_REQUIRED';end if;
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if env not in('production','staging') or p_request_id is null or p_starts_at is null or p_ends_at is null or not isfinite(p_starts_at) or not isfinite(p_ends_at) or p_ends_at<=p_starts_at or length(btrim(coalesce(p_reason,''))) not between 5 and 250 then raise exception 'INVITE_DRAFT_REQUEST_INVALID';end if;
 perform pg_advisory_xact_lock(hashtextextended('invite-qualification:'||p_request_id::text,0));
 select * into pr from public.reward_campaign_versions where id=p_request_id;
 if found then
  select * into au from public.reward_campaign_audit where version_id=pr.id and operation='create_invite_qualification_draft';
  if not found or pr.campaign_id is distinct from p_request_id or pr.created_by is distinct from a or au.actor_id is distinct from a or pr.version_no<>1 or pr.reason is distinct from btrim(p_reason) or (pr.snapshot->>'starts_at')::timestamptz is distinct from p_starts_at or (pr.snapshot->>'ends_at')::timestamptz is distinct from p_ends_at then raise exception 'INVITE_DRAFT_REQUEST_CONFLICT';end if;
  return jsonb_build_object('actor_id',a,'environment',env,'campaign_id',pr.campaign_id,'request_id',p_request_id,'version_id',pr.id,'version_no',1,'status','draft','updated_at',pr.snapshot->'updated_at','policy',pr.snapshot->'config'->'invite_qualification_draft_v1','settlement_ready',false,'activates_benefit',false,'idempotent',true);
 end if;
 if p_starts_at<statement_timestamp() then raise exception 'FUTURE_CAMPAIGN_START_REQUIRED';end if;
 perform pg_advisory_xact_lock(hashtextextended('invite-qualification-existing-programme-v1',0));
 if exists(select 1 from public.reward_campaigns where config->>'variant'='invite_friends' and status<>'archived') then raise exception 'INVITE_DRAFT_EXISTS_RELOAD';end if;
 d:=private.validate_invite_qualification_draft_v1('{"draft_enabled":false,"minimum_verified_invites":null,"verified_invite_basis":null,"minimum_recharge":null,"recharge_unit":null,"recharge_scope":null,"recharge_period":null,"benefit_duration_days":null,"benefit_anchor":null,"benefit_basis":null}'::jsonb);
 insert into public.reward_campaigns(id,kind,status,title,timezone,starts_at,ends_at,eligible_sources,config,created_by,updated_by)
 values(p_request_id,'custom','draft','Invite Friends','Asia/Riyadh',p_starts_at,p_ends_at,array[]::text[],jsonb_build_object('variant','invite_friends','eligibility_mode','invites','draft_schedule_only',true,'invite_qualification_draft_v1',d),a,a) returning * into c;
 insert into public.reward_campaign_versions(id,campaign_id,version_no,snapshot,reason,created_by) values(p_request_id,c.id,1,to_jsonb(c),btrim(p_reason),a);
 insert into public.reward_campaign_audit(campaign_id,version_id,actor_id,operation,reason,after_snapshot) values(c.id,p_request_id,a,'create_invite_qualification_draft',btrim(p_reason),to_jsonb(c));
 return jsonb_build_object('actor_id',a,'environment',env,'campaign_id',c.id,'request_id',p_request_id,'version_id',p_request_id,'version_no',1,'status','draft','updated_at',c.updated_at,'policy',d,'settlement_ready',false,'activates_benefit',false,'idempotent',false);
end
$function$;
REVOKE ALL ON FUNCTION public.owner_read_invite_qualification_draft_v1() FROM public,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.owner_save_invite_qualification_draft_v1(uuid,integer,timestamptz,jsonb,text,uuid) FROM public,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.owner_create_invite_qualification_draft_v1(timestamptz,timestamptz,text,uuid) FROM public,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_read_invite_qualification_draft_v1() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_save_invite_qualification_draft_v1(uuid,integer,timestamptz,jsonb,text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_create_invite_qualification_draft_v1(timestamptz,timestamptz,text,uuid) TO authenticated;


CREATE OR REPLACE FUNCTION public.owner_upsert_reward_campaign(p_id uuid, p_payload jsonb, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid:=private.require_reward_owner('campaign.manage');c public.reward_campaigns;b jsonb;v integer;vid uuid;begin if length(btrim(coalesce(p_reason,'')))<5 then raise exception using errcode='22023',message='REASON_REQUIRED';end if;
 if p_id is not null then select * into c from public.reward_campaigns where id=p_id for update;end if;if found and c.status not in('draft','paused') then raise exception using errcode='55000',message='PUBLISHED_FINANCIAL_CONFIG_REQUIRES_NEW_VERSION';end if;b:=case when found then to_jsonb(c) else null end;
 if coalesce(c.config->>'variant'='invite_friends',false) or coalesce(p_payload->'config'->>'variant'='invite_friends',false) or coalesce(p_payload->'config'?'invite_qualification_draft_v1',false) then raise exception 'USE_INVITE_QUALIFICATION_DRAFT_CONTROL';end if;
 insert into public.reward_campaigns(id,kind,status,title,description,banner_url,rules,timezone,starts_at,ends_at,claim_starts_at,claim_ends_at,allow_late_claim,no_expiry_claim,eligible_sources,eligible_countries,minimum_recharge,maximum_recharge,config,created_by,updated_by)
 values(coalesce(p_id,gen_random_uuid()),coalesce(p_payload->>'kind','monthly'),'draft',p_payload->>'title',p_payload->>'description',p_payload->>'banner_url',coalesce(p_payload->'rules','[]'),coalesce(p_payload->>'timezone','UTC'),(p_payload->>'starts_at')::timestamptz,(p_payload->>'ends_at')::timestamptz,nullif(p_payload->>'claim_starts_at','')::timestamptz,nullif(p_payload->>'claim_ends_at','')::timestamptz,coalesce((p_payload->>'allow_late_claim')::boolean,true),coalesce((p_payload->>'no_expiry_claim')::boolean,true),coalesce(array(select jsonb_array_elements_text(p_payload->'eligible_sources')),array['app','seller','agency']),array(select jsonb_array_elements_text(coalesce(p_payload->'eligible_countries','[]'))),coalesce((p_payload->>'minimum_recharge')::bigint,0),nullif(p_payload->>'maximum_recharge','')::bigint,coalesce(p_payload->'config','{}'),a,a)
 on conflict(id) do update set kind=excluded.kind,title=excluded.title,description=excluded.description,banner_url=excluded.banner_url,rules=excluded.rules,timezone=excluded.timezone,starts_at=excluded.starts_at,ends_at=excluded.ends_at,claim_starts_at=excluded.claim_starts_at,claim_ends_at=excluded.claim_ends_at,allow_late_claim=excluded.allow_late_claim,no_expiry_claim=excluded.no_expiry_claim,eligible_sources=excluded.eligible_sources,eligible_countries=excluded.eligible_countries,minimum_recharge=excluded.minimum_recharge,maximum_recharge=excluded.maximum_recharge,config=excluded.config,updated_by=a,updated_at=now() returning * into c;
 select coalesce(max(version_no),0)+1 into v from public.reward_campaign_versions where campaign_id=c.id;insert into public.reward_campaign_versions(campaign_id,version_no,snapshot,reason,created_by) values(c.id,v,to_jsonb(c),p_reason,a) returning id into vid;insert into public.reward_campaign_audit(campaign_id,version_id,actor_id,operation,reason,before_snapshot,after_snapshot) values(c.id,vid,a,case when b is null then 'create_draft' else 'edit_draft' end,p_reason,b,to_jsonb(c));return jsonb_build_object('campaign_id',c.id,'version_id',vid,'status',c.status,'request_id',p_request_id);end$function$;

CREATE OR REPLACE FUNCTION public.owner_duplicate_reward_campaign(p_campaign uuid, p_title text, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid:=private.require_reward_owner('campaign.duplicate');src public.reward_campaigns;dst uuid:=gen_random_uuid();t record;nt uuid;begin select * into src from public.reward_campaigns where id=p_campaign;if not found then raise exception using errcode='P0002',message='CAMPAIGN_NOT_FOUND';end if;if src.config->>'variant'='invite_friends' or src.config?'invite_qualification_draft_v1' then raise exception 'INVITE_DRAFT_DUPLICATE_FORBIDDEN';end if;insert into public.reward_campaigns(id,kind,status,title,description,banner_url,rules,timezone,starts_at,ends_at,claim_starts_at,claim_ends_at,allow_late_claim,no_expiry_claim,eligible_sources,eligible_countries,minimum_recharge,maximum_recharge,config,created_by,updated_by) values(dst,src.kind,'draft',p_title,src.description,src.banner_url,src.rules,src.timezone,src.starts_at,src.ends_at,src.claim_starts_at,src.claim_ends_at,src.allow_late_claim,src.no_expiry_claim,src.eligible_sources,src.eligible_countries,src.minimum_recharge,src.maximum_recharge,src.config,a,a);
 for t in select * from public.reward_campaign_tiers where campaign_id=p_campaign loop insert into public.reward_campaign_tiers(campaign_id,name,required_recharge,sort_order,claim_limit,choose_vanity,vanity_pool,active) values(dst,t.name,t.required_recharge,t.sort_order,t.claim_limit,t.choose_vanity,t.vanity_pool,t.active) returning id into nt;insert into public.reward_tier_items(tier_id,reward_kind,catalogue_code,quantity,duration_seconds,permanent,config,sort_order) select nt,reward_kind,catalogue_code,quantity,duration_seconds,permanent,config,sort_order from public.reward_tier_items where tier_id=t.id;end loop;insert into public.reward_campaign_audit(campaign_id,actor_id,operation,reason,after_snapshot) values(dst,a,'duplicate',p_reason,jsonb_build_object('source_campaign',p_campaign));return jsonb_build_object('campaign_id',dst,'status','draft','request_id',p_request_id);end$function$;

CREATE OR REPLACE FUNCTION public.owner_snapshot_campaign_top3(p_campaign uuid, p_reward_bundles jsonb, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare a uuid:=private.require_reward_owner('owner.recharge_ranking.review');c public.reward_campaigns;s uuid;digest text;old_status text; begin
 select * into c from public.reward_campaigns where id=p_campaign for update;if not found or now()<=c.ends_at then raise exception using errcode='22023',message='CAMPAIGN_NOT_CLOSED'; end if;
 if c.config->>'variant'='invite_friends' or c.config?'invite_qualification_draft_v1' then raise exception 'INVITE_QUALIFICATION_SETTLEMENT_NOT_READY';end if;
 if exists(select 1 from jsonb_array_elements(p_reward_bundles) b,jsonb_array_elements(b) i where i->>'kind'='svip') then raise exception using errcode='0A000',message='UNSUPPORTED_REWARD_SVIP'; end if;
 digest:=encode(extensions.digest((p_campaign::text||c.ends_at::text||p_reward_bundles::text),'sha256'),'hex');select id,status into s,old_status from public.campaign_ranking_snapshots where campaign_id=p_campaign for update;
 if s is not null and old_status='approved' then raise exception using errcode='55000',message='APPROVED_SNAPSHOT_IMMUTABLE'; end if;
 if s is null then insert into public.campaign_ranking_snapshots(campaign_id,status,source_cutoff,immutable_digest) values(p_campaign,'draft',c.ends_at,digest) returning id into s;else delete from public.campaign_ranking_entries where snapshot_id=s;update public.campaign_ranking_snapshots set status='draft',source_cutoff=c.ends_at,calculated_at=now(),immutable_digest=digest,refund_review_required=false where id=s;end if;
 insert into public.campaign_ranking_entries(snapshot_id,rank,user_id,eligible_total,reached_total_at,reward_bundle)
 select s,rk,user_id,total,reached,coalesce(p_reward_bundles->(rk-1),'[]') from(with totals as(select e.user_id,sum(e.amount)::bigint total,max(e.occurred_at) reached from public.campaign_recharge_events e where e.status='verified' and e.eligible_for_campaign and e.source=any(c.eligible_sources) and e.occurred_at between c.starts_at and c.ends_at group by e.user_id) select t.*,row_number() over(order by total desc,reached asc,user_id asc) rk from totals t)q where rk<=3;
 insert into public.reward_campaign_audit(campaign_id,actor_id,operation,reason,after_snapshot) values(c.id,a,'ranking.snapshot',p_reason,jsonb_build_object('snapshot_id',s,'request_id',p_request_id));return jsonb_build_object('snapshot_id',s,'status','draft','tie_break','total_desc_reached_asc_user_id_asc');
end $function$;

CREATE OR REPLACE FUNCTION public.owner_approve_campaign_top3(p_snapshot uuid, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid:=private.require_reward_owner('ranking.approve');s public.campaign_ranking_snapshots;e record;it jsonb;g public.reward_grants;d jsonb;rr uuid;begin select * into s from public.campaign_ranking_snapshots where id=p_snapshot for update;if not found or s.status<>'draft' then raise exception using errcode='22023',message='SNAPSHOT_NOT_APPROVABLE';end if;
 if exists(select 1 from public.reward_campaigns c where c.id=s.campaign_id and (c.config->>'variant'='invite_friends' or c.config?'invite_qualification_draft_v1')) then raise exception 'INVITE_QUALIFICATION_SETTLEMENT_NOT_READY';end if;
 for e in select * from public.campaign_ranking_entries where snapshot_id=s.id order by rank for update loop rr:=extensions.uuid_generate_v5(p_request_id,e.user_id::text||':'||e.rank);for it in select * from jsonb_array_elements(e.reward_bundle) loop insert into public.reward_grants(request_id,user_id,source,reward_kind,catalogue_code,quantity,permanent,state,reason,actor_id) values(rr,e.user_id,'ranking',it->>'kind',coalesce(it->>'code',''),coalesce((it->>'quantity')::bigint,1),coalesce((it->>'permanent')::boolean,false),'active',p_reason,a) returning * into g;d:=private.apply_reward_canonical(e.user_id,it->>'kind',it->>'code',coalesce((it->>'quantity')::bigint,1),nullif(it->>'duration_seconds','')::bigint,coalesce((it->>'permanent')::boolean,false),rr,a,p_reason,g.id);update public.reward_grants set canonical_table=d->>'canonical_table',canonical_id=d->>'canonical_id',after_snapshot=d,applied_at=now() where id=g.id;end loop;update public.campaign_ranking_entries set grant_request_id=rr,granted_at=now() where snapshot_id=s.id and rank=e.rank;end loop;
 update public.campaign_ranking_snapshots set status='approved',approved_by=a,approved_at=now(),approval_reason=p_reason where id=s.id;return jsonb_build_object('snapshot_id',s.id,'status','approved');end$function$;

CREATE OR REPLACE FUNCTION public.claim_campaign_daily_benefit(p_benefit uuid, p_day date, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();b public.campaign_daily_benefits;c public.reward_campaigns;dc public.campaign_daily_claims;it jsonb;g public.reward_grants;d jsonb;rr uuid:=p_request_id;begin if u is null then raise exception using errcode='42501',message='AUTH_REQUIRED';end if;perform pg_advisory_xact_lock(hashtextextended(u::text||p_benefit::text||p_day::text,0));select * into dc from public.campaign_daily_claims where request_id=p_request_id;if found then return jsonb_build_object('claim_id',dc.id,'state',dc.state,'idempotent',true);end if;select * into b from public.campaign_daily_benefits where id=p_benefit and active;select * into c from public.reward_campaigns where id=b.campaign_id;
 if c.config->>'variant'='invite_friends' or c.config?'invite_qualification_draft_v1' then raise exception 'INVITE_QUALIFICATION_SETTLEMENT_NOT_READY';end if;
 if not found or p_day<>((c.starts_at at time zone b.timezone)::date+(b.day_number-1)) or p_day>(c.ends_at at time zone b.timezone)::date then raise exception using errcode='22023',message='DAILY_BENEFIT_INELIGIBLE';end if;if b.missed_day_policy='same_day_only' and p_day<>(now() at time zone b.timezone)::date then raise exception using errcode='22023',message='MISSED_DAY_CLOSED';end if;if b.claim_ends_at is not null and now()>b.claim_ends_at then raise exception using errcode='22023',message='DAILY_CLAIM_DEADLINE_PASSED';end if;
 insert into public.campaign_daily_claims(request_id,benefit_id,campaign_id,user_id,benefit_day,state,reward_request_id) values(p_request_id,b.id,c.id,u,p_day,'claiming',rr) returning * into dc;
 for it in select * from jsonb_array_elements(b.reward_bundle) loop insert into public.reward_grants(request_id,user_id,source,reward_kind,catalogue_code,quantity,permanent,state,reason,actor_id) values(rr,u,'campaign',it->>'kind',coalesce(it->>'code',''),coalesce((it->>'quantity')::bigint,1),coalesce((it->>'permanent')::boolean,false),'active','daily benefit',u) returning * into g;d:=private.apply_reward_canonical(u,it->>'kind',it->>'code',coalesce((it->>'quantity')::bigint,1),nullif(it->>'duration_seconds','')::bigint,coalesce((it->>'permanent')::boolean,false),rr,u,'daily benefit',g.id);update public.reward_grants set canonical_table=d->>'canonical_table',canonical_id=d->>'canonical_id',after_snapshot=d,applied_at=now() where id=g.id;end loop;
 update public.campaign_daily_claims set state='claimed',claimed_at=now() where id=dc.id;return jsonb_build_object('claim_id',dc.id,'state','claimed','idempotent',false);end$function$;CREATE OR REPLACE FUNCTION private.guard_invite_qualification_banner_v1()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
begin
 if new.active and exists(select 1 from public.reward_campaigns c where c.id=new.campaign_id and (c.config->>'variant'='invite_friends' or c.config?'invite_qualification_draft_v1')) then raise exception 'INVITE_QUALIFICATION_SETTLEMENT_NOT_READY';end if;
 return new;
end
$function$;
REVOKE ALL ON FUNCTION private.guard_invite_qualification_banner_v1() FROM public,anon,authenticated,service_role;
CREATE TRIGGER invite_qualification_banner_guard_v1 BEFORE INSERT OR UPDATE ON public.campaign_banners FOR EACH ROW EXECUTE FUNCTION private.guard_invite_qualification_banner_v1();

-- Verify new RPC authority; unrelated campaign, fixed monthly claim and banner functions untouched.
do $verify$
begin
 if has_function_privilege('anon','public.owner_read_invite_qualification_draft_v1()','execute')
 or has_function_privilege('service_role','public.owner_save_invite_qualification_draft_v1(uuid,integer,timestamptz,jsonb,text,uuid)','execute')
 or not has_function_privilege('authenticated','public.owner_save_invite_qualification_draft_v1(uuid,integer,timestamptz,jsonb,text,uuid)','execute')
 or not has_function_privilege('authenticated','public.owner_create_invite_qualification_draft_v1(timestamptz,timestamptz,text,uuid)','execute')
 then raise exception 'INVITE_DRAFT_ACL_UNVERIFIED';end if;
 -- Replacing a trigger function is not enough if the actual trigger has been
 -- removed, disabled, or attached to the wrong relation/event mask.
 if not exists(select 1 from pg_trigger where tgrelid='public.reward_campaigns'::regclass
   and tgname='invite_campaign_draft_guard_v1' and tgfoid='private.enforce_invite_campaign_draft_v1()'::regprocedure
   and not tgisinternal and tgenabled='O' and tgtype=23)
 or not exists(select 1 from pg_trigger where tgrelid='public.campaign_banners'::regclass
   and tgname='invite_qualification_banner_guard_v1' and tgfoid='private.guard_invite_qualification_banner_v1()'::regprocedure
   and not tgisinternal and tgenabled='O' and tgtype=23)
 then raise exception 'INVITE_DRAFT_TRIGGER_ATTACHMENT_UNVERIFIED';end if;
end;
$verify$;
commit;
