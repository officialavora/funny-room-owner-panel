-- Effective actor rights only. Existing active_role_rank remains the conservative protective target rank.
do $guard$ begin
 if (select md5(prosrc) from pg_proc where oid='private.active_role_rank(uuid)'::regprocedure) is distinct from '7534a6eb1fadf0aa1bd34cdb49ccb2ff'
 or (select md5(prosrc) from pg_proc where oid='private.explicit_staff_chain_active_v1(uuid)'::regprocedure) is distinct from '6cab0d9fa1fe6dd6172191d30b62c3c5'
 or (select md5(prosrc) from pg_proc where oid='private.has_permission(text,text,text,uuid)'::regprocedure) is distinct from '7a48197a9f700d0bd681f7319e82bb69'
 or (select md5(prosrc) from pg_proc where oid='private.has_permission_for_user(text,uuid,uuid)'::regprocedure) is distinct from 'e474a751a56dd05457b0a4b200ca4300'
 or (select md5(prosrc) from pg_proc where oid='public.owner_assign_multi_role(uuid,text,text,text,timestamp with time zone,text,boolean)'::regprocedure) is distinct from 'd15f6ec42811f15443153eff6ce2103b'
 or (select md5(prosrc) from pg_proc where oid='public.owner_set_role_state(uuid,text,text)'::regprocedure) is distinct from 'd607f3660f8522752c85b2d8e7dc7672'
 then raise exception 'EFFECTIVE_ACTOR_ROLE_PREIMAGE_CHANGED';end if;
end $guard$;
CREATE OR REPLACE FUNCTION private.effective_actor_role_rank_v1(p_user uuid)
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
        and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now())),0),
    coalesce((select max(case ar.role
      when 'owner' then 100 when 'super_admin' then 60 when 'admin' then 50
      when 'moderator' then 25 when 'support' then 25 else 0 end)
      from private.admin_roles ar where ar.user_id=p_user
        and not exists(select 1 from private.role_assignments managed join private.role_definitions def on def.role_key=managed.role_key where managed.user_id=p_user and def.rank>=20)),0)
  );
$function$
;
REVOKE ALL ON FUNCTION private.effective_actor_role_rank_v1(uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.explicit_staff_chain_active_v1(p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 with recursive chain(id,parent,path,cycle) as (
  select m.user_id,m.created_by,array[m.user_id],false from private.explicit_staff_authority_v153 m where m.user_id=p_user
  union all
  select m.user_id,m.created_by,c.path||m.user_id,m.user_id=any(c.path)
  from chain c join private.explicit_staff_authority_v153 m on m.user_id=c.parent
  where not c.cycle and cardinality(c.path)<32
 )
 select coalesce(bool_and(not cycle and cardinality(path)<32 and private.effective_actor_role_rank_v1(id)>0
   and parent is not null and (private.is_founder(parent) or private.effective_actor_role_rank_v1(parent)>0)),false) from chain;
$function$
;
CREATE OR REPLACE FUNCTION private.has_permission(p_permission text, p_context_type text DEFAULT 'global'::text, p_context_id text DEFAULT '*'::text, p_user uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 IF p_user IS NOT NULL AND NOT private.is_founder(p_user) AND EXISTS(SELECT 1 FROM private.explicit_staff_authority_v153 WHERE user_id=p_user) THEN
  IF NOT private.explicit_staff_chain_active_v1(p_user) OR private.has_permission_denial(p_permission,p_context_type,p_context_id,p_user) THEN RETURN false;END IF;
  RETURN EXISTS(SELECT 1 FROM private.permission_overrides po JOIN private.explicit_staff_authority_v153 mode ON mode.user_id=po.user_id WHERE po.user_id=p_user AND po.permission_key=p_permission AND po.allowed AND po.status='active' AND (po.expires_at IS NULL OR po.expires_at>now()) AND (po.context_type='global' OR (po.context_type=p_context_type AND (po.context_id='*' OR po.context_id=p_context_id))) AND EXISTS(SELECT 1 FROM private.role_assignments ra JOIN private.role_definitions rd ON rd.role_key=ra.role_key WHERE ra.user_id=p_user AND ra.granted_by=mode.created_by AND rd.active AND ra.status IN('active','temporary') AND (ra.starts_at IS NULL OR ra.starts_at<=now()) AND (ra.expires_at IS NULL OR ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now()) AND ra.context_type=po.context_type AND ra.context_id=po.context_id));
 END IF;

 IF p_user IS NULL THEN RETURN false;END IF;
 IF private.is_founder(p_user) THEN RETURN true;END IF;
 IF private.has_permission_denial(p_permission,p_context_type,p_context_id,p_user) THEN RETURN false;END IF;
 RETURN EXISTS(
  SELECT 1 FROM private.permission_overrides po
  WHERE po.user_id=p_user AND po.permission_key=p_permission AND po.allowed
   AND po.status='active' AND (po.expires_at IS NULL OR po.expires_at>now())
   AND (po.context_type='global' OR (po.context_type=p_context_type AND (po.context_id='*' OR po.context_id=p_context_id)))
 ) OR (NOT EXISTS(SELECT 1 FROM private.explicit_staff_authority_v153 mode WHERE mode.user_id=p_user) AND EXISTS(
  SELECT 1 FROM private.role_assignments ra JOIN private.role_permissions rp ON rp.role_key=ra.role_key
  WHERE ra.user_id=p_user AND rp.permission_key=p_permission
   AND ra.status IN('active','temporary') AND (ra.starts_at IS NULL OR ra.starts_at<=now())
   AND EXISTS(SELECT 1 FROM private.role_definitions definition WHERE definition.role_key=ra.role_key AND definition.active)
   AND (ra.expires_at IS NULL OR ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now())
   AND (ra.context_type='global' OR (ra.context_type=p_context_type AND (ra.context_id='*' OR ra.context_id=p_context_id)))
 ));
END $function$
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
    if p_actor<>p_target and private.effective_actor_role_rank_v1(p_actor)<=private.active_role_rank(p_target) then return false; end if;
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
 actor_rank:=case when private.is_founder(actor) then 100 else private.effective_actor_role_rank_v1(actor) end;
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
 where ra.user_id=actor and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and exists(select 1 from private.role_definitions effective_definition where effective_definition.role_key=ra.role_key and effective_definition.active) and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now());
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
 perform private.capture_first_commission_role_approval_v1(p_user,p_role,assignment_id,actor);
 return assignment_id;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.owner_set_role_state(p_assignment uuid, p_status text, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); target uuid; role_name text; scope_type text; scope_id text; assignment_parent uuid; assigned_rank integer; actor_rank integer; actor_ceiling integer; prior_status text; prior_expires_at timestamptz; prior_suspended_at timestamptz; prior_revoked_at timestamptz;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if p_status not in ('active','suspended','under_review','revoked') then raise exception 'Invalid status'; end if;
 select user_id,role_key,context_type,context_id,granted_by,status,expires_at,suspended_at,revoked_at into target,role_name,scope_type,scope_id,assignment_parent,prior_status,prior_expires_at,prior_suspended_at,prior_revoked_at
 from private.role_assignments where id=p_assignment for update;
 if target is null then raise exception 'Assignment not found'; end if;
 if role_name='root_founder' then raise exception 'Founder role is protected'; end if;
 if target=actor then raise exception 'Self role change is not allowed'; end if;
 if p_status='active' and (prior_status not in ('active','temporary','suspended','under_review') or prior_revoked_at is not null or (prior_expires_at is not null and prior_expires_at<=now())) then raise exception 'ROLE_RESTORE_REQUIRES_NEW_ASSIGNMENT';end if;
 if not private.is_founder(actor) then
   select rank into assigned_rank from private.role_definitions where role_key=role_name;
   actor_rank:=private.effective_actor_role_rank_v1(actor);
   if assigned_rank>=actor_rank or actor_rank<=0 then raise exception 'You can manage only posts below your own';end if;
   if p_status='active' then
    select coalesce(max(rd.delegation_ceiling),0) into actor_ceiling from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=actor and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now()) and rd.active;
    if assigned_rank>actor_ceiling then raise exception 'Role restoration exceeds delegation ceiling';end if;
   end if;
   if not private.is_authority_descendant(actor,target) then raise exception 'Target is outside your staff tree'; end if;
   if not private.authority_assignment_in_branch_v153(actor,target,assignment_parent) then raise exception 'Assignment belongs to another authority branch';end if;
   if not private.has_permission('roles.remove',scope_type,scope_id,actor) then raise exception 'Role removal permission required for this scope'; end if;
 end if;
 update private.role_assignments set status=p_status,is_primary=false,
   suspended_at=case when p_status='active' then null when p_status='suspended' then now() else suspended_at end,
   revoked_at=case when p_status='revoked' then now() else revoked_at end,
   reason=left(coalesce(p_reason,''),500),updated_at=now()
 where id=p_assignment;
 perform private.recalculate_primary_role(target);
 insert into public.audit_log(actor_id,action,target_type,target_id,after_data)
 values(actor,'role.state','role_assignment',p_assignment::text,
   jsonb_build_object('status',p_status,'reason',p_reason,'context_type',scope_type,'context_id',scope_id,'prior_status',prior_status,'prior_suspended_at',prior_suspended_at,'prior_revoked_at',prior_revoked_at));
end;
$function$
;
