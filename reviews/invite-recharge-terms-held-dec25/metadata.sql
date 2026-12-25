-- HOLD ONLY: owner selected 0.5% cumulative verified paid recharge Coins during first 30 days.
-- This creates metadata, not a receipt scorer, payment grant, admission, or public promise.
-- Existing reward v2 terms, old claims, wallets, referrals and all historical rows remain untouched.
begin;
do $guard$
declare env text; ref text;
begin
 select environment,project_ref into strict env,ref from private.usd_instant_global_host_environment_v1 where singleton;
 if (env,ref) not in (('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw')) then raise exception 'INVITE_RECHARGE_ENV_CHANGED';end if;
 if to_regclass('private.invite_recharge_reward_terms_v3') is not null or to_regprocedure('private.invite_recharge_reward_terms_receipt_v3()') is not null or to_regprocedure('public.owner_read_invite_recharge_reward_terms_v3()') is not null or to_regprocedure('public.owner_save_invite_recharge_reward_terms_v3(bigint,integer,text)') is not null or to_regclass('private.invite_recharge_reward_terms_audit_v3') is not null then raise exception 'INVITE_RECHARGE_TERMS_EXIST';end if;
 if md5(pg_get_functiondef('private.assert_invite_reference_session_v2(boolean)'::regprocedure)) is distinct from '76b19ca57ab0b87727463ce33ba1bd6d'
 or md5(pg_get_functiondef('private.invite_reference_terms_receipt_v2()'::regprocedure)) is distinct from 'caa4fc7142f35993da257b8e8fdea7f6'
 or md5(pg_get_functiondef('private.first_recharge_effective_receipts_v2(uuid)'::regprocedure)) is distinct from '1243cc21db41115e37a454e4d69b8e15'
 or md5(pg_get_functiondef('private.first_recharge_preclaim_receipts_v2(uuid)'::regprocedure)) is distinct from '18e849af157b40d9022e9e3c45a1c00d'
 or md5(pg_get_functiondef('public.finalize_verified_google_play_purchase(jsonb)'::regprocedure)) is distinct from '8633fd4983023e7df2f71172bfc66de9'
 or md5(pg_get_functiondef('public.claim_referral(text)'::regprocedure)) is distinct from (case env when 'production' then 'bdf35e516ba7a6cca12ef87e74f535ab' else '13d2a2e884d5572816b0f2cc61d213d3' end)
 or md5(pg_get_functiondef('public.claim_invite_coin_v1(bigint)'::regprocedure)) is distinct from (case env when 'production' then 'd969957437e7a7d831119409c3a86ee1' else '8464dead3a5d2b0e28aa98857c406195' end) then raise exception 'INVITE_RECHARGE_SOURCE_CHANGED';end if;
 if (select count(*) from private.invite_reference_terms_v2 where singleton and revision=1 and basis_points=20 and earning_window='30_days')<>1 then raise exception 'INVITE_RECHARGE_OLD_TERMS_CHANGED';end if;
 if exists(select 1 from private.task_definitions_v1 where metric in('invite-verified','invite-mic-minutes','invite-mic') and state='active' and reward_kind in('coin','coins')) then raise exception 'INVITE_RECHARGE_OLD_TASK_ACTIVE';end if;
 if env='production' and exists(select 1 from public.reward_campaigns where (config->>'variant'='invite_friends' or title='Invite Friends') and status<>'archived') then raise exception 'INVITE_RECHARGE_OLD_CAMPAIGN_NOT_HELD';end if;
 if env='staging' then
  if not exists(select 1 from private.invite_coin_stage_control_v1 where singleton and not enabled and not qualified) or exists(select 1 from private.invite_coin_stage_attributions_v1) or exists(select 1 from private.invite_coin_stage_receipts_v1) then raise exception 'INVITE_RECHARGE_STAGE_OLD_GATE_CHANGED';end if;
 end if;
end $guard$;
create table private.invite_recharge_reward_terms_v3(
 singleton boolean primary key default true check(singleton),
 revision bigint not null check(revision between 1 and 9223372036854775806),
 supersedes_reference_revision bigint not null check(supersedes_reference_revision=1),
 environment text not null check(environment in('staging','production')),
 basis_points smallint not null check(basis_points between 1 and 10000),
 earning_window text not null check(earning_window in('15_days','30_days','lifetime')),
 metric text not null check(metric='verified_paid_recharge_base_coins'),
 beneficiary text not null check(beneficiary='inviter'),
 calculation text not null check(calculation='cumulative_floor_once_per_source'),
 approved_source text not null check(approved_source='owner_confirmed_proposal_20261225'),
 qualified boolean not null default false check(not qualified),
 admitted boolean not null default false check(not admitted),
 payable boolean not null default false check(not payable),
 cutover_at timestamptz check(cutover_at is null),
 backfill_allowed boolean not null default false check(not backfill_allowed),
 created_at timestamptz not null default statement_timestamp()
);
insert into private.invite_recharge_reward_terms_v3(singleton,revision,supersedes_reference_revision,environment,basis_points,earning_window,metric,beneficiary,calculation,approved_source)
 select true,1,1,environment,50,'30_days','verified_paid_recharge_base_coins','inviter','cumulative_floor_once_per_source','owner_confirmed_proposal_20261225' from private.usd_instant_global_host_environment_v1 where singleton;
alter table private.invite_recharge_reward_terms_v3 enable row level security;
revoke all on private.invite_recharge_reward_terms_v3 from public,anon,authenticated,service_role;
create table private.invite_recharge_reward_terms_audit_v3(
 revision bigint primary key check(revision between 2 and 9223372036854775806),
 actor_id uuid not null,
 environment text not null check(environment in('staging','production')),
 old_basis_points smallint not null check(old_basis_points between 1 and 10000),
 new_basis_points smallint not null check(new_basis_points between 1 and 10000),
 old_earning_window text not null check(old_earning_window in('15_days','30_days','lifetime')),
 new_earning_window text not null check(new_earning_window in('15_days','30_days','lifetime')),
 changed_at timestamptz not null default statement_timestamp(),
 check(old_basis_points<>new_basis_points or old_earning_window<>new_earning_window)
);
alter table private.invite_recharge_reward_terms_audit_v3 enable row level security;
revoke all on private.invite_recharge_reward_terms_audit_v3 from public,anon,authenticated,service_role;
create function private.invite_recharge_reward_terms_receipt_v3() returns jsonb
 language sql stable security definer set search_path='' as $$
 select jsonb_build_object('schema','invite-recharge-reward-terms-v3','environment',environment,'revision',revision::text,
 'supersedes_reference_revision',supersedes_reference_revision::text,'status','owner_selected_pending_qualification',
 'basis_points',basis_points,'earning_window',earning_window,'earning_window_days',case earning_window when '15_days' then 15 when '30_days' then 30 else null end,'earning_window_options',jsonb_build_array('15_days','30_days','lifetime'),'metric',metric,'beneficiary',beneficiary,
 'calculation',calculation,'source',approved_source,'qualified',qualified,'admitted',admitted,'payable',payable,
 'cutover_at',cutover_at,'backfill_allowed',backfill_allowed,'activation_available',false) from private.invite_recharge_reward_terms_v3 where singleton
 $$;
revoke all on function private.invite_recharge_reward_terms_receipt_v3() from public,anon,authenticated,service_role;
create function public.owner_read_invite_recharge_reward_terms_v3() returns jsonb
 language plpgsql stable security definer set search_path='' as $$
 declare actor uuid;env text;r jsonb;
 begin actor:=private.assert_invite_reference_session_v2(true);
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 r:=private.invite_recharge_reward_terms_receipt_v3();
 if r is null or r->>'environment' is distinct from env or not exists(select 1 from private.invite_reference_terms_v2 where singleton and revision=1 and basis_points=20 and earning_window='30_days') then raise exception 'INVITE_RECHARGE_ENV_CHANGED' using errcode='42501';end if;
 return r||jsonb_build_object('actor_id',actor::text);
 end $$;
revoke all on function public.owner_read_invite_recharge_reward_terms_v3() from public,anon,authenticated,service_role;
grant execute on function public.owner_read_invite_recharge_reward_terms_v3() to authenticated;
create function public.owner_save_invite_recharge_reward_terms_v3(p_expected_revision bigint,p_basis_points integer,p_earning_window text) returns jsonb
 language plpgsql security definer set search_path='' as $$
 declare actor uuid; env text; old_row private.invite_recharge_reward_terms_v3%rowtype;
 begin
  actor:=private.assert_invite_reference_session_v2(true);
  select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
  if p_expected_revision is null or p_basis_points is null or p_basis_points not between 1 and 10000 or p_earning_window is null or p_earning_window not in('15_days','30_days','lifetime') then raise exception 'INVITE_RECHARGE_TERMS_INPUT_INVALID' using errcode='22023';end if;
  perform 1 from private.invite_reference_terms_v2 where singleton and revision=1 and basis_points=20 and earning_window='30_days' for share;
  if not found then raise exception 'INVITE_RECHARGE_HELD_CONTEXT_CHANGED' using errcode='42501';end if;
  select * into strict old_row from private.invite_recharge_reward_terms_v3 where singleton for update;
  if old_row.environment is distinct from env or old_row.qualified or old_row.admitted or old_row.payable or old_row.cutover_at is not null or old_row.backfill_allowed or not exists(select 1 from private.invite_reference_terms_v2 where singleton and revision=1 and basis_points=20 and earning_window='30_days') then raise exception 'INVITE_RECHARGE_HELD_CONTEXT_CHANGED' using errcode='42501';end if;
  if old_row.revision is distinct from p_expected_revision then raise exception 'INVITE_RECHARGE_TERMS_REVISION_STALE' using errcode='40001';end if;
  if old_row.basis_points<>p_basis_points or old_row.earning_window<>p_earning_window then
   update private.invite_recharge_reward_terms_v3 set basis_points=p_basis_points,earning_window=p_earning_window,revision=revision+1 where singleton;
   insert into private.invite_recharge_reward_terms_audit_v3(revision,actor_id,environment,old_basis_points,new_basis_points,old_earning_window,new_earning_window) values(old_row.revision+1,actor,env,old_row.basis_points,p_basis_points,old_row.earning_window,p_earning_window);
  end if;
  return public.owner_read_invite_recharge_reward_terms_v3();
 end $$;
revoke all on function public.owner_save_invite_recharge_reward_terms_v3(bigint,integer,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_save_invite_recharge_reward_terms_v3(bigint,integer,text) to authenticated;
commit;
