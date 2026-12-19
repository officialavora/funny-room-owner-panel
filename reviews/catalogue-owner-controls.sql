create or replace function public.owner_prepare_catalogue_action_v1(p_action text,p_payload jsonb,p_reason text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();target bigint;vanity bigint;plan jsonb:=p_payload;prepared jsonb;state jsonb;u uuid;
begin
 if actor is null or not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_REQUIRED';end if;
 if p_request_id is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 or jsonb_typeof(plan)<>'object' or octet_length(plan::text)>16000 then raise exception 'INVALID_REQUEST';end if;
 if p_action not in ('reward.grant','reward.reverse','vanity.create','vanity.reserve','vanity.assign','vanity.transfer','vanity.freeze','vanity.unfreeze','vanity.revoke','vanity.extend','vanity.permanent','vanity.restore','vanity.import') then raise exception 'UNSUPPORTED_ACTION';end if;
 if exists(select 1 from private.owner_operations where request_id=p_request_id) then raise exception 'REQUEST_ALREADY_PREPARED';end if;
 if p_action in ('vanity.create','vanity.reserve','vanity.import') then select public_id into target from public.profiles where id=actor;
 elsif p_action='reward.reverse' then select p.public_id,to_jsonb(g) into target,state from public.reward_grants g join public.profiles p on p.id=g.user_id where g.id=(plan->>'grant_id')::uuid and g.state='active';if target is null then raise exception 'ACTIVE_GRANT_REQUIRED';end if;
 else target:=(plan->>'public_id')::bigint;end if;
 select id into u from public.profiles where public_id=target;if u is null then raise exception 'TARGET_REQUIRED';end if;
 if p_action not in ('vanity.create','vanity.reserve','vanity.import') and private.owner_operation_target_is_protected('user',target::text) then raise exception using errcode='42501',message='PROTECTED_TARGET';end if;
 if p_action='reward.grant' then
  if not (plan ?& array['kind','quantity','duration_seconds','permanent']) or coalesce(plan->>'kind','') not in ('coins','diamonds','vip','frame','profile_frame','room_frame','seat_frame','entry','entry_effect','bubble','chat_bubble','badge','vehicle','cosmetic','room_theme','nameplate','noble','medal') or plan->>'quantity' is null or (plan->>'quantity')::bigint not between 1 and 9007199254740991 or (plan->>'kind'<>'vip' and (plan->>'duration_seconds' is null or (plan->>'duration_seconds')::bigint not between 1 and 2147483647)) or (plan->>'kind'='vip' and plan->>'duration_seconds' is not null) or jsonb_typeof(plan->'permanent')<>'boolean' then raise exception 'INVALID_REWARD';end if;
 end if;
 if p_action like 'vanity.%' and p_action<>'vanity.import' then
  vanity:=(plan->>'vanity_id')::bigint;if vanity is null or vanity not between 1 and 99999 then raise exception 'INVALID_VANITY_ID';end if;
  perform pg_advisory_xact_lock(vanity);
  state:=jsonb_build_object('inventory',(select to_jsonb(i) from public.vanity_id_inventory i where i.vanity_id=vanity),'assignment',(select to_jsonb(a) from public.vanity_id_assignments a where a.vanity_id=vanity order by case when a.state in ('active','frozen','restored') then 0 when a.state in ('revoked','expired') then 1 else 2 end,a.updated_at desc,a.id desc limit 1));
  if p_action not in ('vanity.create','vanity.reserve','vanity.assign') and (state->'assignment'->>'user_id')::uuid is distinct from u then raise exception 'ASSIGNMENT_TARGET_MISMATCH';end if;
  if p_action='vanity.transfer' and (not exists(select 1 from public.profiles where public_id=(plan->>'new_public_id')::bigint) or private.owner_operation_target_is_protected('user',plan->>'new_public_id')) then raise exception 'INVALID_NEW_TARGET';end if;
 end if;
 if p_action='vanity.import' and (jsonb_typeof(plan->'ids') is distinct from 'array' or jsonb_array_length(plan->'ids') not between 1 and 100 or exists(select 1 from jsonb_array_elements_text(plan->'ids') x where x::bigint not between 1 and 99999)) then raise exception 'INVALID_IMPORT';end if;
 if plan ? 'ends_at' and plan->>'ends_at' is not null and (plan->>'ends_at')::timestamptz<=now() then raise exception 'FUTURE_EXPIRY_REQUIRED';end if;
 prepared:=public.owner_prepare_operation(p_action,'single',array[target],p_reason,p_request_id,null,now()+interval '15 minutes');
 update private.owner_operations set after_snapshot=jsonb_build_object('catalogue_action',p_action,'payload',plan,'expected_state',state) where id=(prepared->>'operation_id')::uuid;
 return prepared||jsonb_build_object('action',p_action,'payload',plan,'before',state,'expires_at',now()+interval '15 minutes','confirmation','APPLY '||(prepared->>'operation_id'));
end $$;

create or replace function public.owner_execute_catalogue_action_v1(p_operation_id uuid,p_confirmation text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();op private.owner_operations;plan jsonb;action text;state jsonb;outcome jsonb;target bigint;vanity bigint;
begin
 if actor is null or not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_REQUIRED';end if;
 select * into op from private.owner_operations where id=p_operation_id for update;
 if op.id is null or op.actor_id<>actor or not op.after_snapshot ? 'catalogue_action' then raise exception 'OPERATION_NOT_FOUND';end if;
 if op.status='completed' then return op.result||jsonb_build_object('idempotent_replay',true);end if;
 if op.status<>'prepared' or not op.preview_only or op.expires_at is null or op.expires_at<=now() then raise exception 'PREVIEW_EXPIRED_OR_NOT_EXECUTABLE';end if;
 if p_confirmation is distinct from 'APPLY '||op.id then raise exception 'CONFIRMATION_MISMATCH';end if;
 plan:=op.after_snapshot->'payload';action:=op.after_snapshot->>'catalogue_action';
 select target_public_id into target from private.owner_operation_targets where operation_id=op.id order by ordinal limit 1;
 if action not in ('vanity.create','vanity.reserve','vanity.import') and private.owner_operation_target_is_protected('user',target::text) then raise exception 'TARGET_NOW_PROTECTED';end if;
 if action='vanity.transfer' and private.owner_operation_target_is_protected('user',plan->>'new_public_id') then raise exception 'DESTINATION_NOW_PROTECTED';end if;
 if action like 'vanity.%' and action<>'vanity.import' then
  vanity:=(plan->>'vanity_id')::bigint;perform pg_advisory_xact_lock(vanity);
  state:=jsonb_build_object('inventory',(select to_jsonb(i) from public.vanity_id_inventory i where i.vanity_id=vanity),'assignment',(select to_jsonb(a) from public.vanity_id_assignments a where a.vanity_id=vanity order by case when a.state in ('active','frozen','restored') then 0 when a.state in ('revoked','expired') then 1 else 2 end,a.updated_at desc,a.id desc limit 1));
  if state is distinct from op.after_snapshot->'expected_state' then raise exception using errcode='40001',message='VANITY_STATE_CHANGED_REVIEW_AGAIN';end if;
 end if;
 if action='reward.grant' then outcome:=public.owner_grant_reward_v2(op.id,target,plan->>'kind',coalesce(plan->>'code',''),(plan->>'quantity')::bigint,(plan->>'duration_seconds')::bigint,(plan->>'permanent')::boolean,op.reason,op.request_id,null);
 elsif action='reward.reverse' then
  if (select to_jsonb(g) from public.reward_grants g where g.id=(plan->>'grant_id')::uuid for update) is distinct from op.after_snapshot->'expected_state' then raise exception 'GRANT_STATE_CHANGED_REVIEW_AGAIN';end if;
  outcome:=public.owner_reverse_reward_grant((plan->>'grant_id')::uuid,op.id,op.reason,op.request_id);
 elsif action='vanity.import' then outcome:=public.owner_import_vanity_inventory_v2(op.id,array(select x::bigint from jsonb_array_elements_text(plan->'ids') x),coalesce((plan->>'protected')::boolean,false),op.reason,op.request_id,null);
 else outcome:=public.owner_execute_vanity_operation(op.id,split_part(action,'.',2),vanity,target,(plan->>'new_public_id')::bigint,(plan->>'ends_at')::timestamptz,op.reason,op.request_id,null);end if;
 outcome:=outcome||jsonb_build_object('operation_id',op.id,'action',action);
 update private.owner_operations set result=outcome,after_snapshot=op.after_snapshot||jsonb_build_object('execution_after',after_snapshot) where id=op.id;
 return outcome;
end $$;

create or replace function public.owner_load_catalogue_operation_v1(p_operation_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare op private.owner_operations;
begin
 if auth.uid() is null or not private.is_founder(auth.uid()) then raise exception using errcode='42501',message='FOUNDER_REQUIRED';end if;
 select * into op from private.owner_operations where id=p_operation_id and actor_id=auth.uid() and after_snapshot ? 'catalogue_action';
 if op.id is null then raise exception 'OPERATION_NOT_FOUND';end if;
 return jsonb_build_object('operation_id',op.id,'status',op.status,'result',op.result,'expires_at',op.expires_at);
end $$;
revoke all on function public.owner_prepare_catalogue_action_v1(text,jsonb,text,uuid),public.owner_execute_catalogue_action_v1(uuid,text),public.owner_load_catalogue_operation_v1(uuid) from public,anon;
grant execute on function public.owner_prepare_catalogue_action_v1(text,jsonb,text,uuid),public.owner_execute_catalogue_action_v1(uuid,text),public.owner_load_catalogue_operation_v1(uuid) to authenticated;
