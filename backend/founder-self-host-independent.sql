-- Founder self Host only; no generic self grant, no Agency/BD/BDM mutation.
do $guard$ begin
if (select md5(prosrc) from pg_proc where oid='public.owner_create_own_agency_as_host_v1(bigint,text)'::regprocedure) is distinct from '561890a39d82f13ca429778a4d77972b'
or (select md5(prosrc) from pg_proc where oid='public.owner_assign_multi_role(uuid,text,text,text,timestamp with time zone,text,boolean)'::regprocedure) is distinct from 'ffd473fb295c681b69f367204e7b780b'
or (select md5(prosrc) from pg_proc where oid='public.owner_set_role_state(uuid,text,text)'::regprocedure) is distinct from '9b697fe5941bd796ded1ac197dc7c056'
or (select md5(prosrc) from pg_proc where oid='private.seed_financial_permission_denials()'::regprocedure) is distinct from 'a4e9f702618b503f71fb9f0b0a6be276'
or (select md5(prosrc) from pg_proc where oid='private.ensure_family_for_agency_owner()'::regprocedure) is distinct from '3563ba0e9209efba5306ea9966c883b6'
or (select md5(prosrc) from pg_proc where oid='private.founder_exact_self_test_business_role_v1(private.role_assignments)'::regprocedure) is distinct from '55f1aedb696f7532447538c83ecb0029'
or (select md5(prosrc) from pg_proc where oid='private.effective_actor_role_rank_v1(uuid)'::regprocedure) is distinct from 'a177e9d6f8d6c15002cc2b874730e0c6'
or (select md5(prosrc) from pg_proc where oid='private.has_permission(text,text,text,uuid)'::regprocedure) is distinct from 'f788ae206017af2437039cc77a36dfc1'
or (select md5(prosrc) from pg_proc where oid='public.owner_authority_dashboard(bigint)'::regprocedure) is distinct from 'e1b4c5bfcf47594c51ee08875ae20f6f'
then raise exception 'FOUNDER_SELF_HOST_PREIMAGE_CHANGED';end if;
end $guard$;
create or replace function private.founder_self_host_scope_v1(p_public_id bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $body$
declare actor uuid; lane text; project text; org public.organizations%rowtype; root_count integer; agency_count integer; own_host_count integer; fingerprint text; protected_fingerprint text; host_id uuid;
begin
 actor:=private.assert_web_runtime_founder_v1();
 select environment,project_ref into strict lane,project from private.usd_instant_global_host_environment_v1 where singleton;
 if (lane,project) not in (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) or auth.jwt()->>'iss' is distinct from 'https://'||project||'.supabase.co/auth/v1' then raise exception 'FOUNDER_ENVIRONMENT_REQUIRED' using errcode='42501';end if;
 if private.is_protected_test_account(actor) or not exists(select 1 from public.profiles p where p.id=actor and p.public_id=p_public_id and p.status='active') then raise exception 'OWN_FOUNDER_PROFILE_REQUIRED' using errcode='42501';end if;
 select count(*) into root_count from private.role_assignments r where r.user_id=actor and r.role_key='root_founder' and r.context_type='global' and r.status='active' and r.is_primary and r.starts_at<=statement_timestamp() and (r.expires_at is null or r.expires_at>statement_timestamp()) and r.suspended_at is null and r.revoked_at is null;
 if root_count<>1 then raise exception 'PRIMARY_FOUNDER_PROOF_REQUIRED';end if;
 if (select count(*) from public.organizations o where o.owner_id=actor and o.kind='agency' and o.status='active')<>1 then raise exception 'OWN_AGENCY_REQUIRED';end if;
 select * into strict org from public.organizations o where o.owner_id=actor and o.kind='agency' and o.status='active';
 if not exists(select 1 from public.audit_log a where a.actor_id=actor and a.action='founder_own_agency_host_created' and a.target_type='agency' and a.target_id=org.id::text)
 or not exists(select 1 from public.organization_members m where m.organization_id=org.id and m.user_id=actor and m.role='owner')
 or (select count(*) from public.organization_members m join public.organizations o on o.id=m.organization_id where m.user_id=actor and o.kind='agency' and o.status='active')<>1
 then raise exception 'EXACT_BOOTSTRAP_AGENCY_REQUIRED';end if;
 select count(*) into agency_count from private.role_assignments r where r.user_id=actor and r.role_key='agency_owner' and r.context_type='agency' and r.context_id=org.id::text and r.status='active' and not r.is_primary and r.starts_at<=statement_timestamp() and (r.expires_at is null or r.expires_at>statement_timestamp()) and r.suspended_at is null and r.revoked_at is null;
 if agency_count<>1 or not exists(select 1 from private.role_definitions where role_key='host' and active) then raise exception 'OWN_AGENCY_ROLE_REQUIRED';end if;
 select count(*) into own_host_count from private.role_assignments r where r.user_id=actor and r.role_key='host' and r.status in ('active','temporary','under_review','suspended');
 if own_host_count>1 then raise exception 'AMBIGUOUS_HOST_ROLE';end if;
 if own_host_count=1 then
 select r.id into host_id from private.role_assignments r where r.user_id=actor and r.role_key='host' and r.context_type='agency' and r.context_id=org.id::text and r.status='active' and not r.is_primary and r.starts_at<=statement_timestamp() and r.expires_at is null and r.suspended_at is null and r.revoked_at is null and r.granted_by=actor and r.approved_by is null and r.source='manual' and r.reason in ('Founder own agency host enrollment','Founder own agency independent Host enable');
 if host_id is null then raise exception 'UNRECOGNIZED_HOST_ASSIGNMENT';end if;
 end if;
 select md5(jsonb_agg(to_jsonb(r) order by r.id)::text) into fingerprint from private.role_assignments r where r.user_id=actor and r.role_key in ('root_founder','agency_owner','host');
 select md5(jsonb_agg(to_jsonb(r) order by r.id)::text) into protected_fingerprint from private.role_assignments r where r.user_id=actor and r.role_key in ('root_founder','agency_owner');
 return jsonb_build_object('environment',lane,'actor_public_id',p_public_id,'agency_name',org.name,'agency_id',org.id,'host_enabled',own_host_count=1,'host_assignment_id',host_id,'fingerprint',fingerprint,'protected_fingerprint',protected_fingerprint,'founder_primary',true,'agency_owner_preserved',true,'is_payout',false);
end $body$;
revoke all on function private.founder_self_host_scope_v1(bigint) from public,anon,authenticated,service_role;
create or replace function public.owner_load_my_founder_host_state_v1(p_public_id bigint)
returns jsonb language sql stable security definer set search_path='' as $$select private.founder_self_host_scope_v1(p_public_id)$$;
revoke all on function public.owner_load_my_founder_host_state_v1(bigint) from public,anon,service_role;
grant execute on function public.owner_load_my_founder_host_state_v1(bigint) to authenticated;
create or replace function public.owner_set_my_founder_host_state_v1(p_public_id bigint,p_enabled boolean,p_expected_fingerprint text,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $body$
declare actor uuid; b jsonb; a jsonb; assignment_id uuid; scope_id text;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_enabled is null or p_expected_fingerprint is null or p_expected_fingerprint !~ '^[0-9a-f]{32}$' or length(trim(coalesce(p_reason,''))) not between 12 and 500 then raise exception 'HOST_CHANGE_EXPECTATION_INVALID';end if;
 -- Same actor row lock as existing bootstrap plus role-row locks; no other account touched.
 perform 1 from public.profiles where id=actor and public_id=p_public_id for update;
 perform 1 from private.role_assignments where user_id=actor and role_key in ('root_founder','agency_owner','host') order by id for update;
 b:=private.founder_self_host_scope_v1(p_public_id);scope_id:=b->>'agency_id';
 if b->>'fingerprint' is distinct from p_expected_fingerprint then raise exception 'STALE_FOUNDER_HOST_STATE';end if;
 if (b->>'host_enabled')::boolean=p_enabled then return b||jsonb_build_object('changed',false);end if;
 if p_enabled then
 insert into private.role_assignments(user_id,role_key,context_type,context_id,status,is_primary,source,starts_at,granted_by,approved_by,reason)
 values(actor,'host','agency',scope_id,'active',false,'manual',statement_timestamp(),actor,NULL,'Founder own agency independent Host enable') returning id into assignment_id;
 else
 assignment_id:=(b->>'host_assignment_id')::uuid;
 update private.role_assignments set status='revoked',revoked_at=statement_timestamp(),updated_at=statement_timestamp() where id=assignment_id and user_id=actor and role_key='host' and context_type='agency' and context_id=scope_id and status='active' and not is_primary;
 if not found then raise exception 'HOST_ASSIGNMENT_CHANGED';end if;
 end if;
 a:=private.founder_self_host_scope_v1(p_public_id);
 if (a->>'host_enabled')::boolean is distinct from p_enabled or a->>'agency_id' is distinct from scope_id or a->>'protected_fingerprint' is distinct from b->>'protected_fingerprint' then raise exception 'FOUNDER_OR_AGENCY_CHANGED';end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,after_data,metadata)
 values(actor,'founder_own_host_state','role_assignment',assignment_id::text,jsonb_build_object('host_enabled',p_enabled,'founder_unchanged',true,'agency_owner_unchanged',true),jsonb_build_object('agency_id',scope_id,'reason',trim(p_reason),'prior_assignment_preserved',true));
 return a||jsonb_build_object('changed',true);
end $body$;
revoke all on function public.owner_set_my_founder_host_state_v1(bigint,boolean,text,text) from public,anon,service_role;
grant execute on function public.owner_set_my_founder_host_state_v1(bigint,boolean,text,text) to authenticated;
