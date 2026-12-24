-- Restore means actual effective role, not just status label; no existing row changes during installation.
do $guard$ begin
if (select md5(prosrc) from pg_proc where oid='public.owner_set_role_state(uuid,text,text)'::regprocedure) is distinct from '15b12e3742012c4c4932ef1aad39fb41'
or (select md5(prosrc) from pg_proc where oid='private.recalculate_primary_role(uuid)'::regprocedure) is distinct from 'd265d1f4254b250631dcf69ab6c55b72'
then raise exception 'ROLE_STATE_RESTORE_PREIMAGE_CHANGED';end if;
end $guard$;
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
   actor_rank:=private.active_role_rank(actor);
   if assigned_rank>=actor_rank or actor_rank<=0 then raise exception 'You can manage only posts below your own';end if;
   if p_status='active' then
    select coalesce(max(rd.delegation_ceiling),0) into actor_ceiling from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=actor and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now()) and rd.active;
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
CREATE OR REPLACE FUNCTION private.recalculate_primary_role(p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare best_id uuid;
begin
 update private.role_assignments set status='expired',is_primary=false,updated_at=now()
 where user_id=p_user and status='temporary' and expires_at<=now();
 select ra.id into best_id from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key
 where ra.user_id=p_user and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and exists(select 1 from private.role_definitions effective_definition where effective_definition.role_key=ra.role_key and effective_definition.active) and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now())
 order by rd.rank desc,ra.starts_at asc limit 1;
 -- Clear first so the partial unique index can never see two primaries.
 update private.role_assignments set is_primary=false,updated_at=now()
 where user_id=p_user and is_primary and id is distinct from best_id;
 update private.role_assignments set is_primary=true,updated_at=now()
 where id=best_id and not is_primary;
end $function$
;
