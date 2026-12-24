-- HELD reference terms only. No payout, eligibility source, wallet, settlement, game wagering, claim, or legacy admission change.
do $guard$ begin
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in (('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw'))) or
 to_regprocedure('private.assert_web_runtime_founder_v1()') is null or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179' or
 to_regclass('private.invite_reference_terms_v2') is not null or to_regprocedure('public.owner_read_invite_reference_terms_v2()') is not null then raise exception 'INVITE_REFERENCE_PREIMAGE_CHANGED';end if;
end $guard$;
create table private.invite_reference_terms_v2(
 singleton boolean primary key default true check(singleton),
 revision bigint not null check(revision>0),
 basis_points smallint not null check(basis_points between 1 and 10000),
 earning_window text not null check(earning_window in ('15_days','30_days','lifetime'))
);
insert into private.invite_reference_terms_v2 values(true,1,20,'30_days');
alter table private.invite_reference_terms_v2 enable row level security;
revoke all on private.invite_reference_terms_v2 from public,anon,authenticated,service_role;
create table private.invite_reference_terms_audit_v2(
 revision bigint primary key, old_window text not null, new_window text not null, old_basis_points smallint not null, new_basis_points smallint not null, actor_id uuid not null, changed_at timestamptz not null default statement_timestamp()
);
alter table private.invite_reference_terms_audit_v2 enable row level security;
revoke all on private.invite_reference_terms_audit_v2 from public,anon,authenticated,service_role;
create function private.invite_reference_terms_receipt_v2() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status','proposed_not_active','source','user_reference_pending_qualification','period','daily','metric','verified_non_wagering_invited_friend_score','same_task_center_reward',true,'payable',false,'basis_points',basis_points,'earning_window',earning_window) from private.invite_reference_terms_v2 where singleton
$$;
revoke all on function private.invite_reference_terms_receipt_v2() from public,anon,authenticated,service_role;
create function private.assert_invite_reference_session_v2(p_founder boolean) returns uuid language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); j jsonb:=auth.jwt(); ref text; env text;
begin
 select project_ref,environment into strict ref,env from private.usd_instant_global_host_environment_v1 where singleton;
 if (env,ref) not in (('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw')) or actor is null or j->>'role' is distinct from 'authenticated' or j->>'is_anonymous' is distinct from 'false' or j->>'iss' is distinct from ('https://' || ref || '.supabase.co/auth/v1') or coalesce(j->>'session_id','') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then raise exception 'INVITE_REFERENCE_SESSION_REQUIRED' using errcode='42501';end if;
 if not exists(select 1 from auth.sessions where id=(j->>'session_id')::uuid and user_id=actor and (not_after is null or not_after>statement_timestamp())) then raise exception 'INVITE_REFERENCE_SESSION_REQUIRED' using errcode='42501';end if;
 if p_founder and private.assert_web_runtime_founder_v1() is distinct from actor then raise exception 'FOUNDER_REQUIRED' using errcode='42501';end if;
 return actor;
end $$;
revoke all on function private.assert_invite_reference_session_v2(boolean) from public,anon,authenticated,service_role;
create function public.read_invite_reference_terms_v2() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare env text; actor uuid;
begin actor:=private.assert_invite_reference_session_v2(false);select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
return private.invite_reference_terms_receipt_v2() || jsonb_build_object('environment',env,'actor_id',actor::text);
end $$;
revoke all on function public.read_invite_reference_terms_v2() from public,anon,authenticated,service_role;
grant execute on function public.read_invite_reference_terms_v2() to authenticated;
create function public.owner_read_invite_reference_terms_v2() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare env text; actor uuid; rev bigint;
begin actor:=private.assert_invite_reference_session_v2(true);select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;select revision into strict rev from private.invite_reference_terms_v2 where singleton;
return private.invite_reference_terms_receipt_v2() || jsonb_build_object('environment',env,'actor_id',actor::text,'revision',rev::text,'earning_window_options',jsonb_build_array('15_days','30_days','lifetime'),'activation_available',false);
end $$;
revoke all on function public.owner_read_invite_reference_terms_v2() from public,anon,authenticated,service_role;
grant execute on function public.owner_read_invite_reference_terms_v2() to authenticated;
create function public.owner_save_invite_reference_terms_v2(p_expected_revision bigint,p_earning_window text,p_basis_points integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid; old_row private.invite_reference_terms_v2%rowtype;
begin actor:=private.assert_invite_reference_session_v2(true);
 if p_earning_window is null or p_earning_window not in ('15_days','30_days','lifetime') or p_basis_points is null or p_basis_points not between 1 and 10000 then raise exception 'INVITE_WINDOW_INVALID';end if;
 select * into strict old_row from private.invite_reference_terms_v2 where singleton for update;
 if old_row.revision is distinct from p_expected_revision then raise exception 'INVITE_REFERENCE_REVISION_STALE' using errcode='40001';end if;
 if old_row.earning_window<>p_earning_window or old_row.basis_points<>p_basis_points then
  update private.invite_reference_terms_v2 set earning_window=p_earning_window,basis_points=p_basis_points,revision=revision+1 where singleton;
  insert into private.invite_reference_terms_audit_v2(revision,old_window,new_window,old_basis_points,new_basis_points,actor_id) values(old_row.revision+1,old_row.earning_window,p_earning_window,old_row.basis_points,p_basis_points,actor);
 end if;
 return public.owner_read_invite_reference_terms_v2();
end $$;
revoke all on function public.owner_save_invite_reference_terms_v2(bigint,text,integer) from public,anon,authenticated,service_role;
grant execute on function public.owner_save_invite_reference_terms_v2(bigint,text,integer) to authenticated;
notify pgrst,'reload schema';
