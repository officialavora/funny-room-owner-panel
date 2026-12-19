CREATE OR REPLACE FUNCTION private.active_role_rank(p_user uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select greatest(
    coalesce((select max(rd.rank)::int
      from private.role_assignments ra
      join private.role_definitions rd on rd.role_key=ra.role_key
      where ra.user_id=p_user
        and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and exists(select 1 from private.role_definitions effective_definition where effective_definition.role_key=ra.role_key and effective_definition.active)
        and (ra.expires_at is null or ra.expires_at>now())),0),
    coalesce((select max(case ar.role
      when 'owner' then 100 when 'super_admin' then 60 when 'admin' then 50
      when 'moderator' then 25 when 'support' then 25 else 0 end)
      from private.admin_roles ar where ar.user_id=p_user
        and not exists(select 1 from private.role_assignments managed join private.role_definitions def on def.role_key=managed.role_key where managed.user_id=p_user and def.rank>=20)),0)
  );
$function$
;
CREATE OR REPLACE FUNCTION private.is_authority_descendant(p_actor uuid, p_target uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with recursive lineage(user_id, granted_by) as (
    select ra.user_id, ra.granted_by
    from private.role_assignments ra
    where ra.user_id = p_target
      and ra.status in ('active','temporary','suspended','under_review')
      and exists(select 1 from private.role_definitions effective_definition where effective_definition.role_key=ra.role_key and effective_definition.active)
    union
    select ra.user_id, ra.granted_by
    from private.role_assignments ra
    join lineage l on l.granted_by = ra.user_id
    where ra.status in ('active','temporary','suspended','under_review')
      and exists(select 1 from private.role_definitions effective_definition where effective_definition.role_key=ra.role_key and effective_definition.active)
  )
  select p_actor is not null and p_target is not null and (
    p_actor = p_target
    or private.is_founder(p_actor)
    or (private.active_role_rank(p_actor)>0 and exists(select 1 from lineage where granted_by = p_actor))
  );
$function$
;
CREATE OR REPLACE FUNCTION private.can_view_user(p_target uuid, p_actor uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor_rank integer:=private.active_role_rank(p_actor); target_rank integer:=private.active_role_rank(p_target);
begin
  if p_actor is null or p_target is null then return false; end if;
  if private.is_founder(p_actor) or p_target=p_actor then return true; end if;
  if actor_rank<=target_rank then return false; end if;
  -- Staff branches remain isolated even for legacy admin compatibility records.
  if target_rank>=20 and not private.is_authority_descendant(p_actor,p_target) then return false; end if;
  return private.has_permission_for_user('users.view',p_target,p_actor);
end$function$
;
CREATE OR REPLACE FUNCTION private.authority_assignment_in_branch_v153(p_actor uuid, p_user uuid, p_grantor uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select p_actor is not null and (private.is_founder(p_actor) or p_user=p_actor or
  (private.active_role_rank(p_actor)>0 and (p_grantor=p_actor or (private.is_authority_descendant(p_actor,p_grantor) and private.can_view_user(p_grantor,p_actor)))));
$function$
;
CREATE OR REPLACE FUNCTION public.owner_assign_multi_role(p_user uuid, p_role text, p_context_type text DEFAULT 'global'::text, p_context_id text DEFAULT '*'::text, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_reason text DEFAULT ''::text, p_primary boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); assignment_id uuid; target_rank int; actor_rank int;
 actor_ceiling int; target_country text; target_public text;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if p_context_type not in ('global','country','agency','user','seller','merchant') then raise exception 'Invalid authority scope'; end if;
 if coalesce(trim(p_context_id),'')='' then raise exception 'Scope ID required'; end if;
 if not private.is_founder(actor) and not private.has_permission('roles.assign',p_context_type,p_context_id,actor) then
   raise exception 'Role assignment permission required for this scope';
 end if;
 if p_user is null or p_user=actor then raise exception 'Self-assignment is not allowed'; end if;
 select rank into target_rank from private.role_definitions where role_key=p_role and active;
 if target_rank is null or p_role='root_founder' then raise exception 'Invalid or protected role'; end if;
 actor_rank:=case when private.is_founder(actor) then 100 else private.active_role_rank(actor) end;
 if actor_rank<=0 or target_rank>=actor_rank then raise exception 'You can assign only roles below your own post'; end if;
 if not private.is_founder(actor) and exists(select 1 from private.role_assignments x join private.role_definitions xd on xd.role_key=x.role_key where x.user_id=p_user and x.status in ('active','temporary','under_review','suspended') and xd.rank>=actor_rank) then raise exception 'Target holds an equal or higher protected post';end if;
 select upper(coalesce(country_code,'')),public_id::text into target_country,target_public from public.profiles where id=p_user;
 if target_public is null then raise exception 'Target user not found'; end if;
 if p_context_type='country' and upper(p_context_id)<>target_country then raise exception 'Target user is outside the selected country scope'; end if;
 if p_context_type in ('user','seller','merchant') and p_context_id<>target_public then raise exception 'Selected scope does not match target permanent ID'; end if;
 if not private.is_founder(actor)
   and exists(select 1 from private.role_assignments x where x.user_id=p_user and x.status in ('active','temporary','under_review','suspended') and exists(select 1 from private.role_definitions xd where xd.role_key=x.role_key and xd.rank>=20))
   and not private.is_authority_descendant(actor,p_user) then
   raise exception 'Target already belongs to another protected staff branch';
 end if;
 if not private.is_founder(actor) and exists(select 1 from private.role_assignments x where x.user_id=p_user and x.role_key=p_role and x.context_type=p_context_type and x.context_id=case when p_context_type='country' then upper(p_context_id) else p_context_id end and x.status in ('active','temporary','under_review','suspended') and not private.authority_assignment_in_branch_v153(actor,x.user_id,x.granted_by)) then raise exception 'Existing assignment belongs to another authority branch';end if;
 select coalesce(max(rd.delegation_ceiling),0) into actor_ceiling
 from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key
 where ra.user_id=actor and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and exists(select 1 from private.role_definitions effective_definition where effective_definition.role_key=ra.role_key and effective_definition.active) and (ra.expires_at is null or ra.expires_at>now());
 if private.is_founder(actor) then actor_ceiling:=99; end if;
 if target_rank>actor_ceiling then raise exception 'Delegation ceiling exceeded'; end if;
 insert into private.role_assignments(user_id,role_key,context_type,context_id,status,is_primary,source,expires_at,granted_by,approved_by,reason)
 values(p_user,p_role,p_context_type,case when p_context_type='country' then upper(p_context_id) else p_context_id end,
   case when p_expires_at is null then 'active' else 'temporary' end,false,'manual',p_expires_at,actor,actor,left(coalesce(p_reason,''),500))
 on conflict(user_id,role_key,context_type,context_id) where status in ('active','temporary','under_review','suspended')
 do update set status=excluded.status,is_primary=false,expires_at=excluded.expires_at,
   granted_by=actor,approved_by=actor,reason=excluded.reason,updated_at=now()
 returning id into assignment_id;
 perform private.recalculate_primary_role(p_user);
 insert into public.audit_log(actor_id,action,target_type,target_id,after_data,metadata)
 values(actor,'role.assign_tree','user',p_user::text,
   jsonb_build_object('assignment_id',assignment_id,'role',p_role,'context_type',p_context_type,'context_id',p_context_id,'expires_at',p_expires_at,'parent_user_id',actor),
   jsonb_build_object('actor_rank',actor_rank,'target_rank',target_rank,'branch_isolated',true));
 return assignment_id;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.panel_staff_tree()
 RETURNS TABLE(assignment_id uuid, user_id uuid, public_id bigint, display_name text, role_key text, role_name text, rank integer, context_type text, context_id text, status text, parent_user_id uuid, parent_public_id bigint, parent_display_name text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select ra.id,p.id,p.public_id,p.display_name,ra.role_key,rd.display_name,rd.rank,
         ra.context_type,ra.context_id,ra.status,
         case when ra.user_id=auth.uid() and not private.is_founder(auth.uid()) then null else ra.granted_by end,
         case when ra.user_id=auth.uid() and not private.is_founder(auth.uid()) then null else parent.public_id end,
         case when ra.user_id=auth.uid() and not private.is_founder(auth.uid()) then null else parent.display_name end,ra.created_at
  from private.role_assignments ra
  join private.role_definitions rd on rd.role_key=ra.role_key
  join public.profiles p on p.id=ra.user_id
  left join public.profiles parent on parent.id=ra.granted_by
  where auth.uid() is not null
    and ra.status in ('active','temporary','suspended','under_review')
    and private.authority_assignment_in_branch_v153(auth.uid(),ra.user_id,ra.granted_by)
    and (private.is_founder(auth.uid()) or (private.is_authority_descendant(auth.uid(),ra.user_id) and private.can_view_user(ra.user_id,auth.uid()) and (ra.user_id=auth.uid() or rd.rank<private.active_role_rank(auth.uid()))))
  order by rd.rank desc,ra.created_at,p.public_id;
$function$
;
CREATE OR REPLACE FUNCTION public.current_staff_access()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  uid uuid:=auth.uid();
  best_role text;
  protected_flag boolean:=false;
begin
  if uid is null then return jsonb_build_object('is_staff',false,'role',null,'protected',false); end if;
  select coalesce(ar.protected,false) into protected_flag from private.admin_roles ar where ar.user_id=uid;
  if private.is_founder(uid) then
    return jsonb_build_object('is_staff',true,'role','owner','protected',true);
  end if;
  select ra.role_key into best_role
  from private.role_assignments ra
  join private.role_definitions rd on rd.role_key=ra.role_key
  where ra.user_id=uid and ra.status in ('active','temporary')
    and (ra.expires_at is null or ra.expires_at>now())
  order by rd.rank desc limit 1;
  if best_role is null then select ar.role into best_role from private.admin_roles ar where ar.user_id=uid; end if;
  return jsonb_build_object('is_staff',private.has_staff_access(uid),'role',best_role,'protected',coalesce(protected_flag,false));
end $function$
;
CREATE OR REPLACE FUNCTION private.has_permission_for_user(p_permission text, p_target uuid, p_actor uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare target_country text; target_public text; agency_owner_public text; agency_scope text; agency_scopes text[];
begin
  if p_actor is null or p_target is null then return false; end if;
  if private.is_founder(p_actor) then return true; end if;
  -- Business seller/merchant transfers are not administrative access. Keep their existing policy.
  if p_permission not in ('seller.recharge','seller.transfer') then
    if p_actor<>p_target and private.active_role_rank(p_actor)<=private.active_role_rank(p_target) then return false; end if;
    if p_actor<>p_target and private.active_role_rank(p_target)>=20
      and not private.is_authority_descendant(p_actor,p_target) then return false; end if;
  end if;
  select upper(coalesce(country_code,'')),public_id::text into target_country,target_public from public.profiles where id=p_target;
  if target_public is null then return false; end if;

  if private.has_permission_denial(p_permission,'user',target_public,p_actor) then return false; end if;
  if target_country<>'' and private.has_permission_denial(p_permission,'country',target_country,p_actor) then return false; end if;


  -- Specific denials apply before broader grants, including both agency identifiers.
  if private.has_permission_denial(p_permission,'seller',target_public,p_actor)
    or private.has_permission_denial(p_permission,'merchant',target_public,p_actor) then return false; end if;
  select coalesce(array_agg(distinct scope_id),'{}'::text[]) into agency_scopes from (
    select o.id::text scope_id from public.organization_members om
      join public.organizations o on o.id=om.organization_id and o.kind='agency' and o.status='active'
      where om.user_id=p_target
    union
    select owner_profile.public_id::text from public.organization_members om
      join public.organizations o on o.id=om.organization_id and o.kind='agency' and o.status='active'
      join public.profiles owner_profile on owner_profile.id=o.owner_id where om.user_id=p_target
    union
    select ra.context_id from private.role_assignments ra
      where ra.user_id=p_target and ra.context_type='agency'
        and ra.status in ('active','temporary','suspended','under_review')
        and private.is_authority_descendant(p_actor,p_target)
  ) effective_agencies;
  foreach agency_scope in array agency_scopes loop
    if private.has_permission_denial(p_permission,'agency',agency_scope,p_actor) then return false; end if;
  end loop;
  if private.has_permission(p_permission,'global','*',p_actor) then return true; end if;
  if target_country<>'' and private.has_permission(p_permission,'country',target_country,p_actor) then return true; end if;
  if private.has_permission(p_permission,'user',target_public,p_actor) then return true; end if;
  if private.has_permission(p_permission,'seller',target_public,p_actor) then return true; end if;
  if private.has_permission(p_permission,'merchant',target_public,p_actor) then return true; end if;

  foreach agency_scope in array agency_scopes loop
    if private.has_permission(p_permission,'agency',agency_scope,p_actor) then return true; end if;
  end loop;
  return false;
end
$function$
;
create or replace function private.has_staff_access(p_user uuid default auth.uid()) returns boolean language plpgsql stable security definer set search_path='' as $f$
begin
 if p_user is null then return false;end if;
 if private.is_founder(p_user) then return true;end if;
 if exists(select 1 from private.explicit_staff_authority_v153 where user_id=p_user) then return private.explicit_staff_chain_active_v1(p_user);end if;
 if exists(select 1 from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=p_user and rd.rank>=20) and private.active_role_rank(p_user)<=0 then return false;end if;
 return exists(select 1 from private.admin_roles where user_id=p_user) or exists(select 1 from private.role_assignments ra join private.role_permissions rp on rp.role_key=ra.role_key join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=p_user and rd.active and rp.permission_key='users.view' and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now())) or exists(select 1 from private.permission_overrides where user_id=p_user and permission_key='users.view' and allowed and status='active' and (expires_at is null or expires_at>now()));
end $f$;
revoke all on function private.authority_assignment_in_branch_v153(uuid,uuid,uuid) from public,anon,authenticated;

