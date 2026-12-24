-- Read-only dashboard effective marker; no existing role or authority setting changed.
do $guard$ begin if (select md5(prosrc) from pg_proc where oid='public.owner_authority_dashboard(bigint)'::regprocedure) is distinct from '166f123832deffbab2bed54581fe604e' or (select md5(prosrc) from pg_proc where oid=to_regprocedure('private.effective_actor_role_rank_v1(uuid)')) is distinct from 'a177e9d6f8d6c15002cc2b874730e0c6' or (select md5(prosrc) from pg_proc where oid=to_regprocedure('private.has_permission(text,text,text,uuid)')) is distinct from 'f788ae206017af2437039cc77a36dfc1' or (select md5(prosrc) from pg_proc where oid=to_regprocedure('private.has_permission_for_user(text,uuid,uuid)')) is distinct from '1f56e5e4c44db72c7dacf7d85222f4aa' then raise exception 'ROLE_DASHBOARD_PREIMAGE_CHANGED';end if;end $guard$;
CREATE OR REPLACE FUNCTION public.owner_authority_dashboard(p_public_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); target uuid; result jsonb; actor_rank int; actor_ceiling int;
begin
  select id into target from public.profiles where public_id=p_public_id;
  if target is null then raise exception 'User not found'; end if;
  if actor is null or (not private.is_founder(actor) and not private.has_permission_for_user('users.view',target,actor)) then raise exception 'User view permission required'; end if;
  actor_rank:=case when private.is_founder(actor) then 100 else private.effective_actor_role_rank_v1(actor) end;
  select coalesce(max(rd.delegation_ceiling),0) into actor_ceiling from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=actor and rd.active and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now());
  if private.is_founder(actor) then actor_ceiling:=99; end if;
  select jsonb_build_object(
    'profile',(select jsonb_build_object('id',p.id,'public_id',p.public_id,'display_name',p.display_name,'avatar_url',p.avatar_url,'country_code',p.country_code,'status',p.status,'level',p.level,'vip_level',p.vip_level) from public.profiles p where p.id=target),
    'actor_rank',actor_rank,'delegation_ceiling',actor_ceiling,
    'roles',coalesce((select jsonb_agg(jsonb_build_object('assignment_id',ra.id,'role_key',ra.role_key,'title',rd.display_name,'rank',rd.rank,'context_type',ra.context_type,'context_id',ra.context_id,'status',ra.status,'expires_at',ra.expires_at,'starts_at',ra.starts_at,'suspended_at',ra.suspended_at,'revoked_at',ra.revoked_at,'effective',coalesce(rd.active and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now()),false)) order by rd.rank desc,ra.created_at desc) from private.role_assignments ra join private.role_definitions rd on rd.role_key=ra.role_key where ra.user_id=target and ra.status in ('active','temporary','under_review','suspended') and private.authority_assignment_in_branch_v153(actor,ra.user_id,ra.granted_by) and (private.is_founder(actor) or target=actor or rd.rank<actor_rank)),'[]'::jsonb),
    'role_permissions',coalesce((select jsonb_agg(jsonb_build_object('role_key',ra.role_key,'permission_key',rp.permission_key,'context_type',ra.context_type,'context_id',ra.context_id,'expires_at',ra.expires_at) order by ra.created_at desc,rp.permission_key) from private.role_assignments ra join private.role_permissions rp on rp.role_key=ra.role_key join private.role_definitions scope_definition on scope_definition.role_key=ra.role_key where ra.user_id=target and private.authority_assignment_in_branch_v153(actor,ra.user_id,ra.granted_by) and (private.is_founder(actor) or target=actor or scope_definition.rank<actor_rank) and scope_definition.active and ra.status in ('active','temporary') and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now()) and (ra.suspended_at is null or ra.suspended_at>now()) and (ra.revoked_at is null or ra.revoked_at>now())),'[]'::jsonb),
    'permission_overrides',coalesce((select jsonb_agg(jsonb_build_object('id',po.id,'permission_key',po.permission_key,'allowed',po.allowed,'context_type',po.context_type,'context_id',po.context_id,'status',po.status,'expires_at',po.expires_at,'reason',po.reason) order by po.created_at desc) from private.permission_overrides po where po.user_id=target and private.authority_assignment_in_branch_v153(actor,po.user_id,po.granted_by) and po.status='active' and (po.expires_at is null or po.expires_at>now())),'[]'::jsonb),
    'available_permissions',coalesce((select jsonb_agg(jsonb_build_object('permission_key',pd.permission_key,'description',pd.description,'sensitive',pd.sensitive) order by pd.permission_key) from private.permission_definitions pd),'[]'::jsonb),
    'available_roles',coalesce((select jsonb_agg(jsonb_build_object('role_key',rd.role_key,'display_name',rd.display_name,'rank',rd.rank,'sensitive',rd.is_sensitive) order by rd.rank desc) from private.role_definitions rd where rd.active and rd.role_key<>'root_founder' and rd.rank<actor_rank and rd.rank<=actor_ceiling),'[]'::jsonb)
  ) into result;
  return result;
end
$function$
;
