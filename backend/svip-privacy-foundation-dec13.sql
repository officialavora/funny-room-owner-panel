create table private.svip_privacy_tier_policies_v4(tier smallint primary key references public.svip_tier_catalog(tier),ghost_enabled boolean not null default false,anti_enabled boolean not null default false,revision bigint not null default 1 check(revision>0));
insert into private.svip_privacy_tier_policies_v4(tier) select tier from public.svip_tier_catalog;
create table private.svip_privacy_preferences_v4(user_id uuid primary key references public.profiles(id) on delete cascade,ghost_visit boolean not null default false,anti_tracking boolean not null default false,version bigint not null default 0 check(version between 0 and 9007199254740991));
create table private.svip_privacy_requests_v4(user_id uuid not null references public.profiles(id) on delete cascade,request_id uuid not null,body_hash text not null,receipt jsonb not null,primary key(user_id,request_id));
create table private.svip_anonymous_profile_visits_v4(id uuid primary key default gen_random_uuid(),visitor_id uuid not null references public.profiles(id) on delete cascade,visited_id uuid not null references public.profiles(id) on delete cascade,visited_at timestamptz not null default now());
create index svip_anonymous_visit_target_time_v4 on private.svip_anonymous_profile_visits_v4(visited_id,visited_at desc);
create index svip_anonymous_visit_actor_pair_v4 on private.svip_anonymous_profile_visits_v4(visitor_id,visited_id,visited_at desc);
alter table private.svip_privacy_tier_policies_v4 enable row level security;alter table private.svip_privacy_preferences_v4 enable row level security;alter table private.svip_privacy_requests_v4 enable row level security;alter table private.svip_anonymous_profile_visits_v4 enable row level security;
revoke all on private.svip_privacy_tier_policies_v4,private.svip_privacy_preferences_v4,private.svip_privacy_requests_v4,private.svip_anonymous_profile_visits_v4 from public,anon,authenticated,service_role;
create function private.svip_privacy_eligible_v4(p_user uuid,p_key text) returns boolean language sql stable security definer set search_path='' as $fn$
 with s as(select private.svip_snapshot(p_user) m)
 select coalesce((select m->>'status'='active' and (m->>'starts_at')::timestamptz<=statement_timestamp() and (coalesce((m->>'permanent')::boolean,false) or (m->>'ends_at')::timestamptz>statement_timestamp()) and m->>'revoked_at' is null and case p_key when 'ghost_visit' then p.ghost_enabled when 'anti_tracking' then p.anti_enabled else false end
 from s join private.svip_privacy_tier_policies_v4 p on p.tier=(s.m->>'tier')::smallint),false)
$fn$;
create function private.svip_privacy_effective_v4(p_user uuid,p_key text) returns boolean language sql stable security definer set search_path='' as $fn$
 select coalesce((select case p_key when 'ghost_visit' then ghost_visit when 'anti_tracking' then anti_tracking else false end from private.svip_privacy_preferences_v4 where user_id=p_user),false) and private.svip_privacy_eligible_v4(p_user,p_key)
$fn$;
revoke all on function private.svip_privacy_eligible_v4(uuid,text),private.svip_privacy_effective_v4(uuid,text) from public,anon,authenticated,service_role;
create function public.load_my_svip_privacy_v4(p_request_id uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=auth.uid();p private.svip_privacy_preferences_v4;g boolean;t boolean;r jsonb;
begin
 if a is null or auth.jwt()->>'is_anonymous'='true' or not exists(select 1 from public.profiles where id=a and status='active') then raise exception 'ACTIVE_ACCOUNT_REQUIRED' using errcode='42501';end if;
 select * into p from private.svip_privacy_preferences_v4 where user_id=a;
 g:=private.svip_privacy_eligible_v4(a,'ghost_visit');t:=private.svip_privacy_eligible_v4(a,'anti_tracking');
 select receipt into r from private.svip_privacy_requests_v4 where user_id=a and request_id=p_request_id;
 return jsonb_build_object('contract','svip_privacy_v4','actor_id',a,'version',coalesce(p.version,0),'values',jsonb_build_object('ghost_visit',coalesce(p.ghost_visit,false),'anti_tracking',coalesce(p.anti_tracking,false)),'eligible',jsonb_build_object('ghost_visit',g,'anti_tracking',t),'effective',jsonb_build_object('ghost_visit',g and coalesce(p.ghost_visit,false),'anti_tracking',t and coalesce(p.anti_tracking,false)),'receipt',r);
end $fn$;
create function public.save_my_svip_privacy_v4(p_key text,p_enabled boolean,p_expected_version bigint,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();p private.svip_privacy_preferences_v4;prior private.svip_privacy_requests_v4;h text;r jsonb;
begin
 perform public.load_my_svip_privacy_v4(null);
 if p_key is null or p_key not in ('ghost_visit','anti_tracking') or p_enabled is null or p_expected_version is null or p_expected_version not between 0 and 9007199254740990 or p_request_id is null then raise exception 'PRIVACY_REQUEST_INVALID' using errcode='22023';end if;
 h:=md5(jsonb_build_array(p_key,p_enabled,p_expected_version)::text);
 perform pg_advisory_xact_lock(hashtextextended('svip-privacy:'||a::text,0));
 select * into prior from private.svip_privacy_requests_v4 where user_id=a and request_id=p_request_id;
 if found then if prior.body_hash<>h then raise exception 'PRIVACY_REQUEST_CONFLICT' using errcode='22023';end if;return prior.receipt;end if;
 insert into private.svip_privacy_preferences_v4(user_id) values(a) on conflict do nothing;
 select * into p from private.svip_privacy_preferences_v4 where user_id=a for update;
 if p.version<>p_expected_version then raise exception 'PRIVACY_CHANGED_REFRESH' using errcode='40001';end if;
 if p_enabled and not private.svip_privacy_eligible_v4(a,p_key) then raise exception 'SVIP_PRIVACY_NOT_ELIGIBLE' using errcode='42501';end if;
 update private.svip_privacy_preferences_v4 set ghost_visit=case when p_key='ghost_visit' then p_enabled else ghost_visit end,anti_tracking=case when p_key='anti_tracking' then p_enabled else anti_tracking end,version=version+1 where user_id=a returning * into p;
 r:=jsonb_build_object('contract','svip_privacy_receipt_v4','request_id',p_request_id,'key',p_key,'enabled',p_enabled,'version',p.version);
 insert into private.svip_privacy_requests_v4 values(a,p_request_id,h,r);return r;
end $fn$;
create function public.can_record_public_profile_visit_v4() returns boolean language sql stable security definer set search_path='' as $fn$
 select auth.uid() is not null and not private.svip_privacy_effective_v4(auth.uid(),'ghost_visit')
$fn$;
revoke all on function public.load_my_svip_privacy_v4(uuid),public.save_my_svip_privacy_v4(text,boolean,bigint,uuid),public.can_record_public_profile_visit_v4() from public,anon,authenticated,service_role;
grant execute on function public.load_my_svip_privacy_v4(uuid),public.save_my_svip_privacy_v4(text,boolean,bigint,uuid),public.can_record_public_profile_visit_v4() to authenticated;
create policy svip_ghost_public_insert_fence_v4 on public.profile_visits as restrictive for insert to authenticated with check(visitor_id=auth.uid() and public.can_record_public_profile_visit_v4());
create function public.owner_load_svip_privacy_policies_v4() returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();items jsonb;begin
 select coalesce(jsonb_agg(jsonb_build_object('tier',tier,'ghost_enabled',ghost_enabled,'anti_enabled',anti_enabled,'revision',revision::text) order by tier),'[]'::jsonb) into items from private.svip_privacy_tier_policies_v4;
 return jsonb_build_object('actor_id',a,'rows',items);end $fn$;
create function public.owner_save_svip_privacy_policy_v4(p_tier smallint,p_ghost_enabled boolean,p_anti_enabled boolean,p_expected_revision bigint,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p private.svip_privacy_tier_policies_v4;prior jsonb;begin
 if p_tier is null or p_tier not between 1 and 10 or p_ghost_enabled is null or p_anti_enabled is null or p_expected_revision is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'PRIVACY_POLICY_INVALID' using errcode='22023';end if;
 select * into p from private.svip_privacy_tier_policies_v4 where tier=p_tier for update;
 if not found or p.revision<>p_expected_revision then raise exception 'PRIVACY_POLICY_CHANGED_REFRESH' using errcode='40001';end if;
 prior:=to_jsonb(p);
 if p.ghost_enabled is distinct from p_ghost_enabled or p.anti_enabled is distinct from p_anti_enabled then
 update private.svip_privacy_tier_policies_v4 set ghost_enabled=p_ghost_enabled,anti_enabled=p_anti_enabled,revision=revision+1 where tier=p_tier returning * into p;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'svip.privacy_policy','svip_tier',p_tier::text,jsonb_build_object('reason',btrim(p_reason),'before',prior,'after',to_jsonb(p)));end if;
 return jsonb_build_object('actor_id',a,'tier',p.tier,'ghost_enabled',p.ghost_enabled,'anti_enabled',p.anti_enabled,'revision',p.revision::text);end $fn$;
revoke all on function public.owner_load_svip_privacy_policies_v4(),public.owner_save_svip_privacy_policy_v4(smallint,boolean,boolean,bigint,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_svip_privacy_policies_v4(),public.owner_save_svip_privacy_policy_v4(smallint,boolean,boolean,bigint,text) to authenticated;
