-- Narrow correction for actual permission_overrides_check failure.
do $guard$ begin
 if (select md5(prosrc) from pg_proc where oid='public.owner_create_own_agency_as_host_v1(bigint,text)'::regprocedure) is distinct from '561890a39d82f13ca429778a4d77972b'
 or (select md5(prosrc) from pg_proc where oid='private.seed_financial_permission_denials()'::regprocedure) is distinct from 'e966502ae13d2443c69a192f2bc5adb9'
 or (select md5(prosrc) from pg_proc where oid='private.ensure_family_for_agency_owner()'::regprocedure) is distinct from '3c5bd3d3eda428291713a67bc46d391b'
 or (select md5(prosrc) from pg_proc where oid='private.has_permission(text,text,text,uuid)'::regprocedure) is distinct from '7a48197a9f700d0bd681f7319e82bb69'
 or (select pg_get_constraintdef(oid) from pg_constraint where conrelid='private.permission_overrides'::regclass and conname='permission_overrides_check') is distinct from 'CHECK ((granted_by <> user_id))'
 or (select pg_get_constraintdef(oid) from pg_constraint where conrelid='private.role_assignments'::regclass and conname='role_assignments_check1') is distinct from 'CHECK (((approved_by IS NULL) OR (approved_by <> user_id)))'
 or has_table_privilege('authenticated','private.role_assignments','INSERT') or has_table_privilege('anon','private.role_assignments','INSERT')
 then raise exception 'FOUNDER_SELF_TRIGGER_PREIMAGE_CHANGED';end if;
end $guard$;
create or replace function private.founder_exact_self_test_business_role_v1(a private.role_assignments)
returns boolean language sql stable security definer set search_path='' as $self$
 select coalesce(a.user_id is not null and auth.uid()=a.user_id and a.granted_by=a.user_id and a.approved_by is null
  and a.context_type='agency' and a.status='active' and not a.is_primary and a.source='manual'
  and a.expires_at is null and a.suspended_at is null and a.revoked_at is null and a.starts_at<=statement_timestamp()
  and private.is_founder(a.user_id)
  and exists(select 1 from private.role_assignments f where f.user_id=a.user_id and f.role_key='root_founder' and f.context_type='global' and f.is_primary and f.status='active' and f.starts_at<=statement_timestamp() and (f.expires_at is null or f.expires_at>statement_timestamp()) and f.suspended_at is null and f.revoked_at is null)
  and exists(select 1 from public.organizations o join public.organization_members m on m.organization_id=o.id and m.user_id=a.user_id and m.role='owner' where o.id::text=a.context_id and o.kind='agency' and o.status='active' and o.owner_id=a.user_id)
  and (
   (a.role_key='agency_owner' and a.reason='Founder own agency bootstrap')
   or (a.role_key='host' and a.reason='Founder own agency host enrollment')
   or (a.role_key='host' and a.reason='Founder own agency independent Host enable' and exists(select 1 from public.audit_log l where l.actor_id=a.user_id and l.action='founder_own_agency_host_created' and l.target_type='agency' and l.target_id=a.context_id and l.metadata->>'self_bootstrap'='true' and l.metadata->>'independently_approved'='false'))
  ),false)
$self$;
revoke all on function private.founder_exact_self_test_business_role_v1(private.role_assignments) from public,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.seed_financial_permission_denials()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare permission_name text;
begin
  if new.role_key='root_founder' or new.status not in ('active','temporary') then return new; end if;
  -- A protected Founder already has unconditional authority, so a self-granted
  -- DENY would be both redundant and forbidden by permission_overrides_check.
  -- Only canonical own-test Host/Agency rows match this exact exception.
  if private.founder_exact_self_test_business_role_v1(new) then return new;end if;
  foreach permission_name in array array['wallet.adjust','finance.view','seller.manage','seller.recharge','seller.transfer','withdrawals.approve'] loop
    if not exists(
      select 1 from private.permission_overrides po
      where po.user_id=new.user_id and po.permission_key=permission_name
        and po.context_type=new.context_type and po.context_id=new.context_id and po.status='active'
    ) then
      insert into private.permission_overrides(user_id,permission_key,allowed,context_type,context_id,status,expires_at,granted_by,reason)
      values(new.user_id,permission_name,false,new.context_type,new.context_id,'active',new.expires_at,new.granted_by,'Financial authority requires explicit Founder approval');
    end if;
  end loop;
  return new;
end
$function$
;
CREATE OR REPLACE FUNCTION private.ensure_family_for_agency_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_name text; v_org uuid;
begin
 if new.role_key<>'agency_owner' or new.status not in ('active','temporary')
    or (new.expires_at is not null and new.expires_at<=now()) then return new; end if;
 -- A self-test Agency is not a request to create another Family.
 if private.founder_exact_self_test_business_role_v1(new) then return new;end if;
 if exists(
   select 1 from public.organization_members m join public.organizations o on o.id=m.organization_id
   where m.user_id=new.user_id and o.kind='family' and o.status='active'
 ) then return new; end if;
 select coalesce(nullif(trim(display_name),''),'Funny Room')||' Family' into v_name from public.profiles where id=new.user_id;
 insert into public.organizations(kind,owner_id,name,status) values('family',new.user_id,left(v_name,60),'active') returning id into v_org;
 insert into public.organization_members(organization_id,user_id,role) values(v_org,new.user_id,'owner') on conflict do nothing;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata)
 values(coalesce(auth.uid(),new.granted_by),'family_auto_created','family',v_org::text,jsonb_build_object('agency_owner_assignment',new.id));
 return new;
end $function$
;
