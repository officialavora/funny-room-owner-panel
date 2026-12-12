CREATE OR REPLACE FUNCTION public.owner_prepare_entity_lifecycle(p_entity_type text, p_entity_id text, p_action text, p_target_owner_public_id bigint, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); entity_uuid uuid; owner_id uuid; target_owner uuid; snapshot jsonb; proposed jsonb; op private.owner_operations%rowtype; h text; perm text;
begin
 if actor is null or not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_SCOPE_REQUIRED'; end if;
 if p_entity_type is null or p_entity_type not in ('family','agency','room') then raise exception using errcode='22023',message='ENTITY_TYPE_INVALID'; end if;
 if p_action is null or p_action not in ('transfer','archive','restore','orphan_repair') then raise exception using errcode='22023',message='ENTITY_ACTION_INVALID'; end if;
 if char_length(btrim(coalesce(p_reason,'')))<5 or p_request_id is null then raise exception using errcode='22023',message='REASON_AND_REQUEST_ID_REQUIRED'; end if;
 -- Serialize the same request key before acquiring entity locks.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request_id::text,0));
 if p_entity_type='room' then
  if p_entity_id is null or p_entity_id!~'^\d+$' then raise exception using errcode='22023',message='ROOM_PUBLIC_ID_REQUIRED'; end if;
  select r.id,r.owner_id into entity_uuid,owner_id from public.rooms r where r.public_id=p_entity_id::bigint for update;
  if entity_uuid is null then raise exception using errcode='P0002',message='ENTITY_NOT_FOUND'; end if;
  snapshot:=(select jsonb_build_object('entity',to_jsonb(r),'member_count',(select count(*) from public.room_members m where m.room_id=r.id and m.left_at is null),'reward_count',(select count(*) from public.room_rocket_rewards x where x.round_id in(select id from public.room_rocket_rounds rr where rr.room_id=r.id)),'owner_pending_settlements',(select count(*) from private.settlement_requests s where s.user_id=r.owner_id and s.status in ('pending','approved'))) from public.rooms r where r.id=entity_uuid);
 else
  if p_entity_id is null or p_entity_id!~'^[0-9a-fA-F-]{36}$' then raise exception using errcode='22023',message='ORGANIZATION_UUID_REQUIRED'; end if;
  entity_uuid:=p_entity_id::uuid;
  select o.owner_id into owner_id from public.organizations o where o.id=entity_uuid and o.kind::text=p_entity_type for update;
  if owner_id is null then raise exception using errcode='P0002',message='ENTITY_NOT_FOUND'; end if;
  snapshot:=(select jsonb_build_object('entity',to_jsonb(o),'members',coalesce((select jsonb_agg(to_jsonb(m) order by m.user_id) from public.organization_members m where m.organization_id=o.id),'[]'::jsonb),'member_count',(select count(*) from public.organization_members m where m.organization_id=o.id),'owner_pending_settlements',(select count(*) from private.settlement_requests s where s.user_id=o.owner_id and s.status in ('pending','approved'))) from public.organizations o where o.id=entity_uuid);
 end if;
 if private.owner_operation_target_is_protected('user',owner_id::text) or private.owner_operation_target_is_protected(case when p_entity_type='room' then 'room' else p_entity_type end,p_entity_id) then raise exception using errcode='42501',message='PROTECTED_TARGET'; end if;
 if p_action in ('transfer','orphan_repair') then
  if p_target_owner_public_id is null then raise exception using errcode='22023',message='VERIFIED_TARGET_OWNER_REQUIRED'; end if;
  select id into target_owner from public.profiles where public_id=p_target_owner_public_id and status='active';
  if target_owner is null or target_owner=owner_id then raise exception using errcode='22023',message='VALID_DIFFERENT_TARGET_OWNER_REQUIRED'; end if;
  if private.owner_operation_target_is_protected('user',p_target_owner_public_id::text) then raise exception using errcode='42501',message='PROTECTED_TARGET_OWNER'; end if;
 end if;
 if p_action='orphan_repair' and exists(select 1 from public.profiles where id=owner_id and status='active') then raise exception using errcode='55000',message='ENTITY_NOT_ORPHANED'; end if;
 proposed:=case when p_action in ('transfer','orphan_repair') then jsonb_build_object('owner_id',target_owner,'target_owner_public_id',p_target_owner_public_id) when p_action='archive' then jsonb_build_object('status',case when p_entity_type='room' then 'locked_offline' else 'suspended' end) else null end;
 if p_action='restore' then
  select r.before_state into proposed from private.owner_entity_lifecycle_records r where r.entity_type=p_entity_type and r.entity_id=p_entity_id and r.action='archive' and r.executed_at is not null order by r.executed_at desc limit 1;
  if proposed is null then raise exception using errcode='55000',message='NO_ARCHIVE_SNAPSHOT_TO_RESTORE'; end if;
 end if;
 select * into op from private.owner_operations where request_id=p_request_id;
 if found then
  if op.actor_id is distinct from actor
   or op.operation_type is distinct from ('entity.'||p_entity_type||'.'||p_action)
   or op.reason is distinct from btrim(p_reason)
   or not exists(select 1 from private.owner_entity_lifecycle_records r
     where r.operation_id=op.id and r.entity_type=p_entity_type and r.entity_id=p_entity_id
      and r.action=p_action and r.target_owner_id is not distinct from target_owner)
  then raise exception using errcode='22023',message='REQUEST_ID_CONFLICT'; end if;
  return op.result||jsonb_build_object('idempotent_replay',true);
 end if;
 h:=encode(extensions.digest(convert_to(snapshot::text,'UTF8'),'sha256'),'hex');
 insert into private.owner_operations(request_id,actor_id,operation_type,scope_type,reason,preview_only,status,target_count,reversible,expires_at,before_snapshot,after_snapshot,result) values(p_request_id,actor,'entity.'||p_entity_type||'.'||p_action,case when p_entity_type='room' then 'room' when p_entity_type='family' then 'family' else 'agency' end,btrim(p_reason),true,'prepared',1,true,now()+interval '15 minutes',snapshot,proposed,jsonb_build_object('snapshot_hash',h,'confirmation_required','ENTITY '||upper(p_action)||' '||p_entity_id||' <operation_id>')) returning * into op;
 insert into private.owner_entity_lifecycle_records(operation_id,entity_type,entity_id,action,prior_owner_id,target_owner_id,before_state,snapshot_hash) values(op.id,p_entity_type,p_entity_id,p_action,owner_id,target_owner,snapshot,h);
 update private.owner_operations set result=result||jsonb_build_object('operation_id',op.id,'entity_type',p_entity_type,'entity_id',p_entity_id,'action',p_action,'before_state',snapshot,'proposed_after',proposed,'warnings',jsonb_build_array('Active member/reward/settlement counts must be reviewed before confirmation')) where id=op.id returning * into op;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner_entity_lifecycle_prepared',p_entity_type,p_entity_id,snapshot,proposed,jsonb_build_object('operation_id',op.id,'reason',btrim(p_reason)));
 return op.result||jsonb_build_object('idempotent_replay',false,'mutation_executed',false);
end;
$function$

