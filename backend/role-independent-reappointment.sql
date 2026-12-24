-- Existing generic appointment only; no appointment performed by this migration.
DO $g$ BEGIN
IF (select md5(pg_get_functiondef('public.owner_assign_multi_role(uuid,text,text,text,timestamptz,text,boolean)'::regprocedure))) IS DISTINCT FROM 'd09c3f55d11e143a736917186a61a477' or (select md5(pg_get_functiondef('public.owner_set_role_state(uuid,text,text)'::regprocedure))) IS DISTINCT FROM 'fe9e4ebe0902cf517051fdd539fc21be' then raise exception 'ROLE_REAPPOINT_PREIMAGE_CHANGED'; END IF; END $g$;
CREATE OR REPLACE FUNCTION public.owner_assign_multi_role(p_user uuid, p_role text, p_context_type text DEFAULT 'global'::text, p_context_id text DEFAULT '*'::text, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_reason text DEFAULT ''::text, p_primary boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); assignment_id uuid; target_rank int; actor_rank int;
 actor_ceiling int; target_country text; target_public text; previous_id uuid; previous_status text; previous_revoked timestamptz; previous_expiry timestamptz;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if p_context_type is null or p_context_type not in ('global','country','agency','seller','merchant') then raise exception 'Invalid authority scope'; end if;
 if p_expires_at is not null and p_expires_at<=now() then raise exception 'Assignment expiry must be in the future'; end if;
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
 select upper(coalesce(country_code,'')),public_id::text into target_country,target_public from public.profiles where id=p_user for update;
 if private.is_founder(p_user) then raise exception 'Founder target is protected'; end if;
 if target_public is null then raise exception 'Target user not found'; end if;
 if p_context_type='country' and upper(p_context_id)<>target_country then raise exception 'Target user is outside the selected country scope'; end if;
 if p_context_type in ('seller','merchant') and p_context_id<>target_public then raise exception 'Selected scope does not match target permanent ID'; end if;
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
 -- Existing hierarchy, scope and branch authority checked before any retirement.
 select id,status,revoked_at,expires_at into previous_id,previous_status,previous_revoked,previous_expiry
 from private.role_assignments
 where user_id=p_user and role_key=p_role and context_type=p_context_type and context_id=case when p_context_type='country' then upper(p_context_id) else p_context_id end
   and status in ('active','temporary','under_review','suspended') for update;
 if previous_id is not null and (previous_revoked is not null or (previous_expiry is not null and previous_expiry<=now())) then
   update private.role_assignments set status=case when previous_revoked is not null then 'revoked' else 'expired' end,
      is_primary=false,updated_at=now() where id=previous_id;
   insert into public.audit_log(actor_id,action,target_type,target_id,after_data,metadata)
   values(actor,'role.retire_stale_before_reappointment','role_assignment',previous_id::text,
     jsonb_build_object('prior_status',previous_status,'prior_revoked_at',previous_revoked,'prior_expires_at',previous_expiry,
       'status',case when previous_revoked is not null then 'revoked' else 'expired' end),
     jsonb_build_object('history_retained',true,'branch_isolated',true));
 elsif previous_id is not null and (previous_status in ('suspended','under_review') or exists(select 1 from private.role_assignments where id=previous_id and suspended_at is not null)) then
   raise exception 'ROLE_RESTORE_REQUIRED';
 end if;
 insert into private.role_assignments(user_id,role_key,context_type,context_id,status,is_primary,source,expires_at,granted_by,approved_by,reason)
 values(p_user,p_role,p_context_type,case when p_context_type='country' then upper(p_context_id) else p_context_id end,
   case when p_expires_at is null then 'active' else 'temporary' end,false,'manual',p_expires_at,actor,actor,left(coalesce(p_reason,''),500))
 on conflict(user_id,role_key,context_type,context_id) where status in ('active','temporary','under_review','suspended')
 do update set status=excluded.status,is_primary=false,expires_at=excluded.expires_at,
   granted_by=actor,approved_by=actor,reason=excluded.reason,updated_at=now()
 where private.role_assignments.revoked_at is null and private.role_assignments.suspended_at is null
   and private.role_assignments.status in ('active','temporary')
   and (private.role_assignments.expires_at is null or private.role_assignments.expires_at>now())
 returning id into assignment_id;
 if assignment_id is null then raise exception 'ROLE_ASSIGNMENT_CHANGED_RETRY';end if;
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
 if p_status is null or p_status not in ('active','suspended','under_review','revoked') then raise exception 'Invalid status'; end if;
 select user_id,role_key,context_type,context_id,granted_by,status,expires_at,suspended_at,revoked_at into target,role_name,scope_type,scope_id,assignment_parent,prior_status,prior_expires_at,prior_suspended_at,prior_revoked_at
 from private.role_assignments where id=p_assignment for update;
 if target is null then raise exception 'Assignment not found'; end if;
 if role_name='root_founder' or private.is_founder(target) then raise exception 'Founder role is protected'; end if;
 if target=actor then raise exception 'Self role change is not allowed'; end if;
 if prior_status in ('revoked','expired') or prior_revoked_at is not null or (prior_expires_at is not null and prior_expires_at<=now()) then raise exception 'ROLE_HISTORY_IS_IMMUTABLE';end if;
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
