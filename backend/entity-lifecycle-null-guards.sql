-- Preserve existing lifecycle semantics and grants. Fail closed on missing confirmation or state.
CREATE OR REPLACE FUNCTION public.owner_execute_entity_lifecycle(p_operation_id uuid, p_snapshot_hash text, p_confirmation text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); op private.owner_operations%rowtype; rec private.owner_entity_lifecycle_records%rowtype; current_state jsonb; final_state jsonb; entity_uuid uuid;
begin
 if actor is null or not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_SCOPE_REQUIRED'; end if;
 select * into op from private.owner_operations where id=p_operation_id for update; select * into rec from private.owner_entity_lifecycle_records where operation_id=p_operation_id for update;
 if op.id is null or rec.operation_id is null then raise exception using errcode='P0002',message='OPERATION_NOT_FOUND'; end if;
 if op.status='completed' then return op.result||jsonb_build_object('idempotent_replay',true); end if;
 if op.actor_id<>actor or op.status<>'prepared' then raise exception using errcode='42501',message='OPERATION_NOT_EXECUTABLE'; end if;
 if op.expires_at<=now() then perform private.owner_operation_transition(op.id,array['prepared'],'expired'); raise exception using errcode='55000',message='PREVIEW_EXPIRED'; end if;
 if p_confirmation is distinct from ('ENTITY '||upper(rec.action)||' '||rec.entity_id||' '||op.id::text) then raise exception using errcode='22023',message='CONFIRMATION_MISMATCH'; end if;
 if private.owner_operation_target_is_protected('user',rec.prior_owner_id::text) or private.owner_operation_target_is_protected(case when rec.entity_type='room' then 'room' else rec.entity_type end,rec.entity_id) then raise exception using errcode='42501',message='PROTECTED_TARGET'; end if;
 if rec.entity_type='room' then
  select id into entity_uuid from public.rooms where public_id=rec.entity_id::bigint for update;
  current_state:=(select jsonb_build_object('entity',to_jsonb(r),'member_count',(select count(*) from public.room_members m where m.room_id=r.id and m.left_at is null),'reward_count',(select count(*) from public.room_rocket_rewards x where x.round_id in(select id from public.room_rocket_rounds rr where rr.room_id=r.id)),'owner_pending_settlements',(select count(*) from private.settlement_requests s where s.user_id=r.owner_id and s.status in ('pending','approved'))) from public.rooms r where r.id=entity_uuid);
 else
  entity_uuid:=rec.entity_id::uuid; perform 1 from public.organizations where id=entity_uuid for update;
  current_state:=(select jsonb_build_object('entity',to_jsonb(o),'members',coalesce((select jsonb_agg(to_jsonb(m) order by m.user_id) from public.organization_members m where m.organization_id=o.id),'[]'::jsonb),'member_count',(select count(*) from public.organization_members m where m.organization_id=o.id),'owner_pending_settlements',(select count(*) from private.settlement_requests s where s.user_id=o.owner_id and s.status in ('pending','approved'))) from public.organizations o where o.id=entity_uuid);
 end if;
 if current_state is null or p_snapshot_hash is null or encode(extensions.digest(convert_to(current_state::text,'UTF8'),'sha256'),'hex') is distinct from p_snapshot_hash or current_state is distinct from rec.before_state then raise exception using errcode='40001',message='STALE_PREVIEW'; end if;
 perform private.owner_operation_transition(op.id,array['prepared'],'executing');
 if rec.action in ('transfer','orphan_repair') then
  if rec.target_owner_id is null or not exists(select 1 from public.profiles where id=rec.target_owner_id and status='active') then raise exception using errcode='55000',message='TARGET_OWNER_NO_LONGER_VALID'; end if;
  if rec.entity_type='room' then update public.rooms set owner_id=rec.target_owner_id,updated_at=now() where id=entity_uuid;
  else
   update public.organizations set owner_id=rec.target_owner_id,updated_at=now() where id=entity_uuid;
   update public.organization_members set role='manager' where organization_id=entity_uuid and user_id=rec.prior_owner_id and role='owner';
   insert into public.organization_members(organization_id,user_id,role) values(entity_uuid,rec.target_owner_id,'owner') on conflict(organization_id,user_id) do update set role='owner';
  end if;
 elsif rec.action='archive' then
  if rec.entity_type='room' then update public.rooms set is_live=false,is_locked=true,updated_at=now() where id=entity_uuid;
  else update public.organizations set status='suspended',updated_at=now() where id=entity_uuid; end if;
 elsif rec.action='restore' then
  if rec.entity_type='room' then update public.rooms set is_live=coalesce((op.after_snapshot#>>'{entity,is_live}')::boolean,false),is_locked=coalesce((op.after_snapshot#>>'{entity,is_locked}')::boolean,false),updated_at=now() where id=entity_uuid;
  else update public.organizations set status=coalesce((op.after_snapshot#>>'{entity,status}')::public.account_status,'active'::public.account_status),updated_at=now() where id=entity_uuid; end if;
 end if;
 final_state:=case when rec.entity_type='room' then (select jsonb_build_object('entity',to_jsonb(r),'member_count',(select count(*) from public.room_members m where m.room_id=r.id and m.left_at is null),'reward_count',(select count(*) from public.room_rocket_rewards x where x.round_id in(select id from public.room_rocket_rounds rr where rr.room_id=r.id))) from public.rooms r where r.id=entity_uuid) else (select jsonb_build_object('entity',to_jsonb(o),'members',coalesce((select jsonb_agg(to_jsonb(m) order by m.user_id) from public.organization_members m where m.organization_id=o.id),'[]'::jsonb),'member_count',(select count(*) from public.organization_members m where m.organization_id=o.id)) from public.organizations o where o.id=entity_uuid) end;
 update private.owner_entity_lifecycle_records set after_state=final_state,executed_at=now() where operation_id=op.id;
 update private.owner_operations set preview_only=false,status='completed',completed_at=now(),after_snapshot=final_state,result=result||jsonb_build_object('status','completed','after_state',final_state,'reversible',rec.action='archive') where id=op.id returning * into op;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner_entity_'||rec.action,rec.entity_type,rec.entity_id,rec.before_state,final_state,jsonb_build_object('operation_id',op.id,'reason',op.reason,'target_owner_id',rec.target_owner_id));
 return op.result||jsonb_build_object('idempotent_replay',false);
end;
$function$

