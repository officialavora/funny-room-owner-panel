DO $guard$ BEGIN IF pg_get_functiondef('public.owner_execute_safe_reset_v3_complete(uuid,text,text,text)'::regprocedure) IS DISTINCT FROM $baseline$CREATE OR REPLACE FUNCTION public.owner_execute_safe_reset_v3_complete(p_operation_id uuid, p_snapshot_hash text, p_confirmation text, p_red_zone_confirmation text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare op private.owner_operations%rowtype; snap private.owner_reset_v3_snapshots%rowtype; actor uuid; current_state jsonb; final_state jsonb; h text;
begin
 select * into op from private.owner_operations where id=p_operation_id for update; if not found then raise exception using errcode='P0002',message='OPERATION_NOT_FOUND'; end if;
 select * into snap from private.owner_reset_v3_snapshots where operation_id=p_operation_id for update;
 if not found or snap.target_user_id is null or snap.target_public_id is null or snap.categories is null or cardinality(snap.categories)<1 or array_position(snap.categories,null) is not null or snap.red_zone_categories is null or array_position(snap.red_zone_categories,null) is not null or snap.before_state is null or jsonb_typeof(snap.before_state) is distinct from 'object' then raise exception using errcode='55000',message='RESET_SNAPSHOT_INVALID'; end if;
 actor:=private.require_owner_operation_actor('owner.user.reset.execute','single',snap.target_user_id);
 if actor is null or actor is distinct from op.actor_id then raise exception using errcode='42501',message='OPERATION_ACTOR_MISMATCH'; end if;
 if op.status='completed' then return op.result||jsonb_build_object('idempotent_replay',true); end if;
 if cardinality(snap.red_zone_categories)>0 and not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_RED_ZONE_REQUIRED'; end if;
 if op.status is distinct from 'prepared' then raise exception using errcode='55000',message='OPERATION_NOT_PREPARED'; end if;
 if op.expires_at is null or op.expires_at<=now() then perform private.owner_operation_transition(op.id,array['prepared'],'expired'); raise exception using errcode='55000',message='PREVIEW_EXPIRED'; end if;
 if p_confirmation is distinct from ('RESET V3 '||snap.target_public_id::text||' '||op.id::text) then raise exception using errcode='22023',message='CONFIRMATION_MISMATCH'; end if;
 if cardinality(snap.red_zone_categories)>0 and p_red_zone_confirmation is distinct from ('RED ZONE '||op.id::text) then raise exception using errcode='22023',message='RED_ZONE_CONFIRMATION_MISMATCH'; end if;
 if private.owner_operation_target_is_protected('user',snap.target_public_id::text) then raise exception using errcode='42501',message='PROTECTED_TARGET'; end if;
 perform pg_advisory_xact_lock(hashtextextended(snap.target_user_id::text||':safe_reset_v3',0)); perform 1 from public.profiles where id=snap.target_user_id for update;
 current_state:=private.owner_reset_v3_complete_snapshot(snap.target_user_id,snap.target_public_id); h:=encode(extensions.digest(convert_to(current_state::text,'UTF8'),'sha256'),'hex');
 if p_snapshot_hash is null or snap.snapshot_hash is null or current_state is null or p_snapshot_hash is distinct from snap.snapshot_hash or h is distinct from p_snapshot_hash or current_state is distinct from snap.before_state then raise exception using errcode='40001',message='STALE_PREVIEW'; end if;
 if ('family_membership'=any(snap.categories) and exists(select 1 from public.organizations where owner_id=snap.target_user_id and kind::text='family')) or ('agency_membership'=any(snap.categories) and exists(select 1 from public.organizations where owner_id=snap.target_user_id and kind::text='agency')) then raise exception using errcode='0A000',message='ORGANIZATION_OWNERSHIP_TRANSFER_REQUIRED'; end if;
 perform private.owner_operation_transition(op.id,array['prepared'],'executing');
 insert into private.user_progression(user_id) values(snap.target_user_id) on conflict(user_id) do nothing; insert into public.wallets(user_id,coin_balance,earned_balance) values(snap.target_user_id,0,0) on conflict(user_id) do nothing;
 perform private.owner_reset_v3_apply_complete(op.id,snap.target_user_id,snap.target_public_id,snap.categories,op.reason,actor);
 final_state:=private.owner_reset_v3_complete_snapshot(snap.target_user_id,snap.target_public_id);
 update private.owner_reset_v3_snapshots set after_state=final_state,executed_at=now(),reversal_status='eligible' where operation_id=op.id;
 update private.owner_operation_targets set status='completed',after_snapshot=final_state,processed_at=now() where operation_id=op.id and ordinal=1;
 update private.owner_operations set preview_only=false,reversible=true,after_snapshot=final_state,result=result||jsonb_build_object('status','completed','executed',true,'after_state',final_state,'reversible',true) where id=op.id;
 perform private.owner_operation_transition(op.id,array['executing'],'completed');
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner_safe_reset_v3_complete_executed','user',snap.target_user_id::text,snap.before_state,final_state,jsonb_build_object('operation_id',op.id,'categories',snap.categories,'reason',op.reason));
 return (select result from private.owner_operations where id=op.id)||jsonb_build_object('idempotent_replay',false);
end;
$function$
$baseline$ THEN RAISE EXCEPTION 'RESET_CONVERGENCE_SOURCE_CHANGED';END IF;END $guard$;
DO $guard$ BEGIN IF pg_get_functiondef('public.owner_prepare_safe_reset_v3_complete(bigint,text[],text,uuid,integer)'::regprocedure) IS DISTINCT FROM $baseline$CREATE OR REPLACE FUNCTION public.owner_prepare_safe_reset_v3_complete(p_public_id bigint, p_categories text[], p_reason text, p_request_id uuid, p_preview_ttl_minutes integer DEFAULT 15)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare target uuid; actor uuid; cats text[]; before_state jsonb; plan jsonb; op private.owner_operations%rowtype; h text; expiry timestamptz; red text[];
begin
 if p_request_id is null then raise exception using errcode='22023',message='REQUEST_ID_REQUIRED'; end if;
 if char_length(btrim(coalesce(p_reason,'')))<5 then raise exception using errcode='22023',message='REASON_REQUIRED'; end if;
 if p_preview_ttl_minutes is null or p_preview_ttl_minutes not between 1 and 60 then raise exception using errcode='22023',message='PREVIEW_TTL_OUT_OF_RANGE'; end if;
 cats:=private.owner_reset_v3_complete_categories(p_categories);
 select id into target from public.profiles where public_id=p_public_id and status='active';
 if target is null then raise exception using errcode='P0002',message='TARGET_NOT_FOUND'; end if;
 actor:=private.require_owner_operation_actor('owner.user.reset.preview','single',target);
 if private.owner_operation_target_is_protected('user',p_public_id::text) then raise exception using errcode='42501',message='PROTECTED_TARGET'; end if;
 red:=array(select x from unnest(cats)x where x in ('svip','coins','diamonds','seller_status','seller_balance','roles','permission_overrides','family_membership','agency_membership','relationships','room_membership','wallet_freeze','main_freeze','wealth_freeze','charm_freeze','vip_freeze','account_restriction','dp_restriction','typing_restriction','emoji_restriction','message_restriction','room_join_restriction'));
 if cardinality(red)>0 and not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_RED_ZONE_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
 select * into op from private.owner_operations where request_id=p_request_id;
 if found then if op.actor_id<>actor or op.operation_type<>'user.safe_reset_v3.complete' then raise exception using errcode='23505',message='REQUEST_ID_CONFLICT'; end if; if op.reason is distinct from btrim(p_reason) or not exists(select 1 from private.owner_reset_v3_snapshots s where s.operation_id=op.id and s.target_user_id=target and s.target_public_id=p_public_id and s.categories=cats) then raise exception 'REQUEST_PAYLOAD_CONFLICT' using errcode='22023';end if; return op.result||jsonb_build_object('idempotent_replay',true); end if;
 perform pg_advisory_xact_lock(hashtextextended(target::text||':safe_reset_v3',0));
 perform 1 from public.profiles where id=target for update;
 before_state:=private.owner_reset_v3_complete_snapshot(target,p_public_id); plan:=private.owner_reset_v3_complete_plan(before_state,cats);
 if ('family_membership'=any(cats) and exists(select 1 from jsonb_array_elements(before_state->'owned_organizations')x where x->>'kind'='family')) or ('agency_membership'=any(cats) and exists(select 1 from jsonb_array_elements(before_state->'owned_organizations')x where x->>'kind'='agency')) then plan:=jsonb_set(plan,'{warnings}',(plan->'warnings')||jsonb_build_array('OWNERSHIP_TRANSFER_REQUIRED')); end if;
 h:=encode(extensions.digest(convert_to(before_state::text,'UTF8'),'sha256'),'hex'); expiry:=now()+make_interval(mins=>p_preview_ttl_minutes);
 insert into private.owner_operations(request_id,actor_id,operation_type,scope_type,reason,preview_only,status,target_count,reversible,expires_at,before_snapshot,after_snapshot,result) values(p_request_id,actor,'user.safe_reset_v3.complete','single',btrim(p_reason),true,'prepared',1,true,expiry,before_state,plan,jsonb_build_object('public_id',p_public_id,'snapshot_hash',h,'preview_expires_at',expiry)) returning * into op;
 insert into private.owner_operation_targets(operation_id,ordinal,target_type,target_id,target_user_id,target_public_id,status,before_snapshot,after_snapshot) values(op.id,1,'user',p_public_id::text,target,p_public_id,'prepared',before_state,plan);
 insert into private.owner_reset_v3_snapshots(operation_id,target_user_id,target_public_id,categories,red_zone_categories,before_state,proposed_state,snapshot_hash) values(op.id,target,p_public_id,cats,red,before_state,plan,h);
 update private.owner_operations set result=result||plan||jsonb_build_object('operation_id',op.id,'exact_target_ids',jsonb_build_array(p_public_id),'before_state',before_state,'confirmation_required','RESET V3 '||p_public_id::text||' '||op.id::text) where id=op.id returning * into op;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner_safe_reset_v3_complete_prepared','user',target::text,before_state,plan,jsonb_build_object('operation_id',op.id,'request_id',p_request_id,'reason',btrim(p_reason)));
 return op.result||jsonb_build_object('idempotent_replay',false,'mutation_executed',false);
end;
$function$
$baseline$ THEN RAISE EXCEPTION 'RESET_CONVERGENCE_SOURCE_CHANGED';END IF;END $guard$;
CREATE OR REPLACE FUNCTION public.owner_execute_safe_reset_v3_complete(p_operation_id uuid, p_snapshot_hash text, p_confirmation text, p_red_zone_confirmation text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare op private.owner_operations%rowtype; snap private.owner_reset_v3_snapshots%rowtype; actor uuid; current_state jsonb; final_state jsonb; h text;
begin
 select * into op from private.owner_operations where id=p_operation_id for update; if not found then raise exception using errcode='P0002',message='OPERATION_NOT_FOUND'; end if;
 select * into snap from private.owner_reset_v3_snapshots where operation_id=p_operation_id for update;
 if not found or snap.target_user_id is null or snap.target_public_id is null or snap.categories is null or cardinality(snap.categories)<1 or array_position(snap.categories,null) is not null or snap.red_zone_categories is null or array_position(snap.red_zone_categories,null) is not null or snap.before_state is null or jsonb_typeof(snap.before_state) is distinct from 'object' then raise exception using errcode='55000',message='RESET_SNAPSHOT_INVALID'; end if;
 actor:=private.require_owner_operation_actor('owner.user.reset.execute','single',snap.target_user_id);
 if actor is null or actor is distinct from op.actor_id then raise exception using errcode='42501',message='OPERATION_ACTOR_MISMATCH'; end if;
 if op.status='completed' then return op.result||jsonb_build_object('idempotent_replay',true); end if;
 if snap.categories is null or snap.red_zone_categories is null then raise exception using errcode='55000',message='RESET_SNAPSHOT_INVALID'; end if;
 if cardinality(snap.red_zone_categories)>0 and private.is_founder(actor) is distinct from true then raise exception using errcode='42501',message='FOUNDER_RED_ZONE_REQUIRED'; end if;
 if op.status is distinct from 'prepared' then raise exception using errcode='55000',message='OPERATION_NOT_PREPARED'; end if;
 if op.expires_at is null or op.expires_at<=now() then perform private.owner_operation_transition(op.id,array['prepared'],'expired'); raise exception using errcode='55000',message='PREVIEW_EXPIRED'; end if;
 if p_confirmation is distinct from ('RESET V3 '||snap.target_public_id::text||' '||op.id::text) then raise exception using errcode='22023',message='CONFIRMATION_MISMATCH'; end if;
 if cardinality(snap.red_zone_categories)>0 and p_red_zone_confirmation is distinct from ('RED ZONE '||op.id::text) then raise exception using errcode='22023',message='RED_ZONE_CONFIRMATION_MISMATCH'; end if;
 if private.owner_operation_target_is_protected('user',snap.target_public_id::text) is distinct from false then raise exception using errcode='42501',message='PROTECTED_TARGET'; end if;
 perform pg_advisory_xact_lock(hashtextextended(snap.target_user_id::text||':safe_reset_v3',0)); perform 1 from public.profiles where id=snap.target_user_id for update; if not found then raise exception using errcode='P0002',message='PROFILE_NOT_FOUND'; end if;
 current_state:=private.owner_reset_v3_complete_snapshot(snap.target_user_id,snap.target_public_id); h:=encode(extensions.digest(convert_to(current_state::text,'UTF8'),'sha256'),'hex');
 if current_state is null or snap.before_state is null or h is null or p_snapshot_hash is null or snap.snapshot_hash is null or p_snapshot_hash is distinct from snap.snapshot_hash or h is distinct from p_snapshot_hash or current_state is distinct from snap.before_state then raise exception using errcode='40001',message='STALE_PREVIEW'; end if;
 if ('family_membership'=any(snap.categories) and exists(select 1 from public.organizations where owner_id=snap.target_user_id and kind::text='family')) or ('agency_membership'=any(snap.categories) and exists(select 1 from public.organizations where owner_id=snap.target_user_id and kind::text='agency')) then raise exception using errcode='0A000',message='ORGANIZATION_OWNERSHIP_TRANSFER_REQUIRED'; end if;
 perform private.owner_operation_transition(op.id,array['prepared'],'executing');
 insert into private.user_progression(user_id) values(snap.target_user_id) on conflict(user_id) do nothing; insert into public.wallets(user_id,coin_balance,earned_balance) values(snap.target_user_id,0,0) on conflict(user_id) do nothing;
 perform private.owner_reset_v3_apply_complete(op.id,snap.target_user_id,snap.target_public_id,snap.categories,op.reason,actor);
 final_state:=private.owner_reset_v3_complete_snapshot(snap.target_user_id,snap.target_public_id);
 update private.owner_reset_v3_snapshots set after_state=final_state,executed_at=now(),reversal_status='eligible' where operation_id=op.id;
 update private.owner_operation_targets set status='completed',after_snapshot=final_state,processed_at=now() where operation_id=op.id and ordinal=1;
 update private.owner_operations set preview_only=false,reversible=true,after_snapshot=final_state,result=result||jsonb_build_object('status','completed','executed',true,'after_state',final_state,'reversible',true) where id=op.id;
 perform private.owner_operation_transition(op.id,array['executing'],'completed');
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner_safe_reset_v3_complete_executed','user',snap.target_user_id::text,snap.before_state,final_state,jsonb_build_object('operation_id',op.id,'categories',snap.categories,'reason',op.reason));
 return (select result from private.owner_operations where id=op.id)||jsonb_build_object('idempotent_replay',false);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.owner_prepare_safe_reset_v3_complete(p_public_id bigint, p_categories text[], p_reason text, p_request_id uuid, p_preview_ttl_minutes integer DEFAULT 15)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare target uuid; actor uuid; cats text[]; before_state jsonb; plan jsonb; op private.owner_operations%rowtype; h text; expiry timestamptz; red text[];
begin
 if p_request_id is null then raise exception using errcode='22023',message='REQUEST_ID_REQUIRED'; end if;
 if char_length(btrim(coalesce(p_reason,'')))<5 then raise exception using errcode='22023',message='REASON_REQUIRED'; end if;
 if p_preview_ttl_minutes is null or p_preview_ttl_minutes not between 1 and 60 then raise exception using errcode='22023',message='PREVIEW_TTL_OUT_OF_RANGE'; end if;
 cats:=private.owner_reset_v3_complete_categories(p_categories);
 select id into target from public.profiles where public_id=p_public_id and status='active';
 if target is null then raise exception using errcode='P0002',message='TARGET_NOT_FOUND'; end if;
 actor:=private.require_owner_operation_actor('owner.user.reset.preview','single',target);
 if private.owner_operation_target_is_protected('user',p_public_id::text) then raise exception using errcode='42501',message='PROTECTED_TARGET'; end if;
 red:=array(select x from unnest(cats)x where x in ('svip','coins','diamonds','seller_status','seller_balance','roles','permission_overrides','family_membership','agency_membership','relationships','room_membership','wallet_freeze','main_freeze','wealth_freeze','charm_freeze','vip_freeze','account_restriction','dp_restriction','typing_restriction','emoji_restriction','message_restriction','room_join_restriction'));
 if cardinality(red)>0 and not private.is_founder(actor) then raise exception using errcode='42501',message='FOUNDER_RED_ZONE_REQUIRED'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
 select * into op from private.owner_operations where request_id=p_request_id;
 if found then if op.actor_id<>actor or op.operation_type<>'user.safe_reset_v3.complete' then raise exception using errcode='23505',message='REQUEST_ID_CONFLICT'; end if; if op.reason is distinct from btrim(p_reason) or not exists(select 1 from private.owner_reset_v3_snapshots s where s.operation_id=op.id and s.target_user_id=target and s.target_public_id=p_public_id and s.categories=cats) then raise exception 'REQUEST_PAYLOAD_CONFLICT' using errcode='22023';end if; return op.result||jsonb_build_object('idempotent_replay',true); end if;
 perform pg_advisory_xact_lock(hashtextextended(target::text||':safe_reset_v3',0));
 perform 1 from public.profiles where id=target for update;
 before_state:=private.owner_reset_v3_complete_snapshot(target,p_public_id); plan:=private.owner_reset_v3_complete_plan(before_state,cats);
 if ('family_membership'=any(cats) and exists(select 1 from jsonb_array_elements(before_state->'owned_organizations')x where x->>'kind'='family')) or ('agency_membership'=any(cats) and exists(select 1 from jsonb_array_elements(before_state->'owned_organizations')x where x->>'kind'='agency')) then plan:=jsonb_set(plan,'{warnings}',(plan->'warnings')||jsonb_build_array('OWNERSHIP_TRANSFER_REQUIRED')); end if;
 h:=encode(extensions.digest(convert_to(before_state::text,'UTF8'),'sha256'),'hex'); expiry:=now()+make_interval(mins=>p_preview_ttl_minutes);
 insert into private.owner_operations(request_id,actor_id,operation_type,scope_type,reason,preview_only,status,target_count,reversible,expires_at,before_snapshot,after_snapshot,result) values(p_request_id,actor,'user.safe_reset_v3.complete','single',btrim(p_reason),true,'prepared',1,true,expiry,before_state,plan,jsonb_build_object('public_id',p_public_id,'snapshot_hash',h,'preview_expires_at',expiry)) returning * into op;
 insert into private.owner_operation_targets(operation_id,ordinal,target_type,target_id,target_user_id,target_public_id,status,before_snapshot,after_snapshot) values(op.id,1,'user',p_public_id::text,target,p_public_id,'prepared',before_state,plan);
 insert into private.owner_reset_v3_snapshots(operation_id,target_user_id,target_public_id,categories,red_zone_categories,before_state,proposed_state,snapshot_hash) values(op.id,target,p_public_id,cats,red,before_state,plan,h);
 update private.owner_operations set result=result||plan||jsonb_build_object('operation_id',op.id,'exact_target_ids',jsonb_build_array(p_public_id),'before_state',before_state,'confirmation_required','RESET V3 '||p_public_id::text||' '||op.id::text) where id=op.id returning * into op;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner_safe_reset_v3_complete_prepared','user',target::text,before_state,plan,jsonb_build_object('operation_id',op.id,'request_id',p_request_id,'reason',btrim(p_reason)));
 return op.result||jsonb_build_object('idempotent_replay',false,'mutation_executed',false);
end;
$function$
;

