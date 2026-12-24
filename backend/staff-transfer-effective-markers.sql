-- Existing staff transfer; preserve assignment UUID, scopes, explicit permissions, receipts and hierarchy.
DO $g$ BEGIN
IF (select md5(pg_get_functiondef('public.owner_relationship_staff_v1(bigint,bigint,jsonb,text,uuid)'::regprocedure))) IS DISTINCT FROM '48a5e65db3deb866d7867622f7ebae6c' OR (select md5(pg_get_functiondef('private.owner_relationship_staff_snapshot_v1(uuid)'::regprocedure))) IS DISTINCT FROM 'e565e7dee1f72c3154b03cf601efe471' THEN RAISE EXCEPTION 'STAFF_TRANSFER_EFFECTIVE_PREIMAGE_CHANGED';END IF;END $g$;
CREATE OR REPLACE FUNCTION public.owner_relationship_staff_v1(p_public_id bigint, p_parent_public_id bigint, p_expected jsonb, p_reason text, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=private.owner_relationship_guard_v1(); u uuid; par uuid; old_parent uuid; ra private.role_assignments%rowtype; rd private.role_definitions%rowtype; explicit_parent uuid; before_state jsonb; after_state jsonb; payload jsonb; saved private.owner_relationship_receipts_v1%rowtype; r jsonb; ceiling int;
begin
 if p_request is null or p_expected is null or length(trim(coalesce(p_reason,''))) not between 3 and 500 then raise exception 'INVALID_STAFF_REQUEST' using errcode='22023';end if;
 select id into u from public.profiles where public_id=p_public_id and status='active';
 select id into par from public.profiles where public_id=p_parent_public_id and status='active';
 if u is null or par is null or u=par or u=actor or private.is_founder(u) or private.is_protected_test_account(u) then raise exception 'INVALID_OR_PROTECTED_USER' using errcode='42501';end if;
 payload:=jsonb_build_object('public_id',p_public_id,'parent_public_id',p_parent_public_id,'expected',p_expected,'reason',trim(p_reason));
 perform pg_advisory_xact_lock(hashtextextended('relationship-request:'||p_request::text,0));
 select * into saved from private.owner_relationship_receipts_v1 where request_id=p_request;
 if found then
  if saved.actor_id<>actor or saved.operation<>'staff' or saved.payload<>payload then raise exception 'REQUEST_REUSED' using errcode='22023';end if;
  return saved.result;
 end if;
 -- Serializes this narrowly scoped operation; row-locks the active grants of both accounts.
 perform pg_advisory_xact_lock(hashtextextended('owner-staff-reparent-v1',0));
 perform 1 from private.role_assignments a where a.user_id in(u,par) order by a.id for update;
 perform 1 from private.explicit_staff_authority_v153 e where e.user_id in(u,par) order by e.user_id for update;
 perform 1 from private.permission_overrides p where p.user_id in(u,par) order by p.id for update;
 before_state:=private.owner_relationship_staff_snapshot_v1(u);
 if before_state<>p_expected then raise exception 'RELATIONSHIP_CHANGED_RELOAD' using errcode='40001';end if;
 if jsonb_array_length(before_state->'assignments')<>1 then raise exception 'AMBIGUOUS_STAFF_ASSIGNMENTS' using errcode='22023';end if;
 select * into ra from private.role_assignments where id=(before_state#>>'{assignments,0,id}')::uuid;
 select * into rd from private.role_definitions where role_key=ra.role_key;
 old_parent:=ra.granted_by; select created_by into explicit_parent from private.explicit_staff_authority_v153 where user_id=u;
 if old_parent is null or old_parent=par or (explicit_parent is not null and explicit_parent<>old_parent) or ra.status not in ('active','temporary')
 or ra.starts_at>now() or (ra.expires_at is not null and ra.expires_at<=now()) or (ra.suspended_at is not null and ra.suspended_at<=now()) or (ra.revoked_at is not null and ra.revoked_at<=now()) or not rd.active
 then raise exception 'INVALID_OR_INACTIVE_STAFF_BRANCH' using errcode='22023';end if;
 if private.is_authority_descendant(u,par) then raise exception 'AUTHORITY_CYCLE' using errcode='42501';end if;
 if not private.is_founder(par) then
  select coalesce(max(d.delegation_ceiling),0) into ceiling from private.role_assignments a join private.role_definitions d on d.role_key=a.role_key where a.user_id=par and d.active and a.status in ('active','temporary') and a.starts_at<=now() and (a.expires_at is null or a.expires_at>now()) and (a.suspended_at is null or a.suspended_at>now()) and (a.revoked_at is null or a.revoked_at>now())
   and (a.context_type='global' or (a.context_type=ra.context_type and (a.context_id='*' or a.context_id=ra.context_id)));
  if private.effective_actor_role_rank_v1(par)<=rd.rank or ceiling<rd.rank or not private.has_permission('roles.assign',ra.context_type,ra.context_id,par)
   or not private.has_permission('permissions.assign',ra.context_type,ra.context_id,par)
   then raise exception 'PARENT_CANNOT_DELEGATE_SCOPE' using errcode='42501';end if;
  if explicit_parent is null and exists(select 1 from private.role_permissions rp where rp.role_key=ra.role_key and not private.has_permission(rp.permission_key,ra.context_type,ra.context_id,par))
   then raise exception 'PARENT_LACKS_ROLE_POWER' using errcode='42501';end if;
  if exists(select 1 from private.permission_overrides p where p.user_id=u and p.allowed and p.status='active' and (p.expires_at is null or p.expires_at>now())
   and (p.permission_key in ('wallet.adjust','seller.recharge','seller.transfer','withdrawals.approve') or not private.has_permission(p.permission_key,p.context_type,p.context_id,par)))
   then raise exception 'PARENT_LACKS_EXPLICIT_POWER' using errcode='42501';end if;
 end if;
 update private.role_assignments set granted_by=par,updated_at=now() where id=ra.id;
 if explicit_parent is not null then
  update private.explicit_staff_authority_v153 set created_by=par where user_id=u;
  if private.explicit_staff_chain_active_v1(u) is distinct from true then raise exception 'STAFF_CHAIN_INACTIVE' using errcode='42501';end if;
 end if;
 after_state:=private.owner_relationship_staff_snapshot_v1(u);
 if before_state->'permission_revision' is distinct from after_state->'permission_revision' then raise exception 'PERMISSIONS_CHANGED' using errcode='42501';end if;
 r:=jsonb_build_object('request_id',p_request,'operation','staff','public_id',p_public_id,'before',before_state,'after',after_state);
 insert into private.owner_relationship_receipts_v1(request_id,actor_id,target_id,operation,payload,before_snapshot,result) values(p_request,actor,u,'staff',payload,before_state,r);
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner.relationship_staff','user',u::text,before_state,after_state,jsonb_build_object('request_id',p_request,'reason',trim(p_reason),'previous_parent',old_parent,'new_parent',par));
 return r;
end $function$
;
CREATE OR REPLACE FUNCTION private.owner_relationship_staff_snapshot_v1(p_user uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select jsonb_build_object('explicit_parent',(select created_by from private.explicit_staff_authority_v153 where user_id=p_user),
 'assignments',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'role',r.role_key,'rank',d.rank,'status',r.status,'scope',r.context_type,'scope_id',r.context_id,'parent',r.granted_by,'parent_public_id',p.public_id,'starts_at',r.starts_at,'expires_at',r.expires_at,'suspended_at',r.suspended_at,'revoked_at',r.revoked_at,'effective',d.active and r.status in ('active','temporary') and r.starts_at<=now() and (r.expires_at is null or r.expires_at>now()) and (r.suspended_at is null or r.suspended_at>now()) and (r.revoked_at is null or r.revoked_at>now()),'updated_at',r.updated_at) order by r.id)
  from private.role_assignments r join private.role_definitions d on d.role_key=r.role_key left join public.profiles p on p.id=r.granted_by
  where r.user_id=p_user and d.rank>=15 and r.status in ('active','temporary','suspended','under_review')),'[]'::jsonb),
 'permission_revision',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'permission',p.permission_key,'allowed',p.allowed,'scope',p.context_type,'scope_id',p.context_id,'status',p.status,'expires_at',p.expires_at,'grantor',p.granted_by) order by p.id)
  from private.permission_overrides p where p.user_id=p_user and p.status='active'),'[]'::jsonb));
$function$
;
