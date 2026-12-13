create table private.owner_settlement_reviews_v2(id uuid primary key default gen_random_uuid(),actor_id uuid not null,request_id uuid not null,settlement_id uuid not null references private.settlement_requests(id),payload_hash text not null,snapshot_hash text not null,action text not null check(action in('approve','paid','reject')),external_reference text,reason text not null,expires_at timestamptz not null default(clock_timestamp()+interval '15 minutes'),state text not null default 'prepared' check(state in('prepared','executed','cancelled')),result jsonb,created_at timestamptz not null default clock_timestamp(),unique(actor_id,request_id));
alter table private.owner_settlement_reviews_v2 enable row level security;
revoke all on private.owner_settlement_reviews_v2 from public,anon,authenticated,service_role;
create function public.owner_load_settlement_workspace_v2(p_status text default 'pending',p_limit integer default 100,p_before timestamptz default null,p_before_id uuid default null) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();items jsonb;begin
 if a is null then raise exception 'AUTH_REQUIRED' using errcode='42501';end if;
 if p_status is null or p_status not in('all','pending','approved','paid','rejected','cancelled') or p_limit is null or p_limit not between 1 and 100 or (p_before is null)<>(p_before_id is null) then raise exception 'SETTLEMENT_FILTER_INVALID' using errcode='22023';end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'public_id',p.public_id::text,'display_name',p.display_name,'amount_units',s.amount_units::text,'source_account',s.source_account,'status',s.status,'payout_method',s.payout_method,'destination_hint',s.destination_hint,'external_reference',s.external_reference,'created_at',s.created_at,'updated_at',s.updated_at) order by s.created_at desc,s.id desc),'[]') into items from (select r.* from private.settlement_requests r where r.processing_route='company' and(p_status='all' or r.status=p_status) and private.has_permission_for_user('withdrawals.approve',r.user_id,a) and(p_before is null or (r.created_at,r.id)<(p_before,p_before_id)) order by r.created_at desc,r.id desc limit p_limit)s join public.profiles p on p.id=s.user_id;
 return jsonb_build_object('actor_id',a,'rows',items,'may_have_more',jsonb_array_length(items)=p_limit);
end $fn$;
create function public.owner_load_settlement_review_v2(p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();op private.owner_settlement_reviews_v2;r private.settlement_requests;begin
 if a is null then raise exception 'AUTH_REQUIRED' using errcode='42501';end if;
 select * into op from private.owner_settlement_reviews_v2 where actor_id=a and request_id=p_request_id;
 if not found then return jsonb_build_object('actor_id',a,'operation',null);end if;
 select * into r from private.settlement_requests where id=op.settlement_id;
 if r.id is null or not private.has_permission_for_user('withdrawals.approve',r.user_id,a) then raise exception 'SETTLEMENT_SCOPE_DENIED' using errcode='42501';end if;
 return jsonb_build_object('actor_id',a,'operation',jsonb_build_object('id',op.id,'request_id',op.request_id,'settlement_id',r.id,'public_id',(select public_id::text from public.profiles where id=r.user_id),'amount_units',r.amount_units::text,'source_account',r.source_account,'current_status',r.status,'action',op.action,'external_reference',op.external_reference,'reason',op.reason,'state',op.state,'expires_at',op.expires_at,'snapshot_matches',op.snapshot_hash=encode(extensions.digest(to_jsonb(r)::text,'sha256'),'hex'),'confirmation','SETTLEMENT '||upper(op.action)||' '||r.id::text,'result',op.result));
end $fn$;
create function public.owner_prepare_settlement_review_v2(p_settlement uuid,p_action text,p_external_reference text,p_reason text,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();r private.settlement_requests;op private.owner_settlement_reviews_v2;h text;begin
 if a is null then raise exception 'AUTH_REQUIRED' using errcode='42501';end if;
 if p_settlement is null or p_action is null or p_action not in('approve','paid','reject') or p_request_id is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 or length(coalesce(p_external_reference,''))>240 or(p_action='paid' and length(btrim(coalesce(p_external_reference,'')))<3) then raise exception 'SETTLEMENT_REVIEW_INVALID' using errcode='22023';end if;
 h:=encode(extensions.digest(jsonb_build_array(p_settlement,p_action,btrim(coalesce(p_external_reference,'')),btrim(p_reason))::text,'sha256'),'hex');
 perform pg_advisory_xact_lock(hashtextextended('settlement-review:'||a::text||':'||p_request_id::text,0));
 select * into op from private.owner_settlement_reviews_v2 where actor_id=a and request_id=p_request_id;
 if found then if op.payload_hash<>h then raise exception 'SETTLEMENT_REQUEST_CONFLICT' using errcode='22023';end if;return public.owner_load_settlement_review_v2(p_request_id);end if;
 select * into r from private.settlement_requests where id=p_settlement;
 if r.id is null or r.processing_route<>'company' or not private.has_permission_for_user('withdrawals.approve',r.user_id,a) then raise exception 'SETTLEMENT_SCOPE_DENIED' using errcode='42501';end if;
 if(p_action='approve' and r.status<>'pending')or(p_action in('paid','reject') and r.status not in('pending','approved')) then raise exception 'SETTLEMENT_STATE_CHANGED' using errcode='40001';end if;
 insert into private.owner_settlement_reviews_v2(actor_id,request_id,settlement_id,payload_hash,snapshot_hash,action,external_reference,reason) values(a,p_request_id,r.id,h,encode(extensions.digest(to_jsonb(r)::text,'sha256'),'hex'),p_action,nullif(btrim(coalesce(p_external_reference,'')),''),btrim(p_reason));
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'settlement.review_prepared','settlement_request',r.id::text,jsonb_build_object('request_id',p_request_id,'decision',p_action,'reason',btrim(p_reason)));
 return public.owner_load_settlement_review_v2(p_request_id);
end $fn$;
create function public.owner_execute_settlement_review_v2(p_preview uuid,p_confirmation text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();r private.settlement_requests;op private.owner_settlement_reviews_v2;answer jsonb;begin
 if a is null then raise exception 'AUTH_REQUIRED' using errcode='42501';end if;
 select * into op from private.owner_settlement_reviews_v2 where id=p_preview for update;
 if op.id is null or op.actor_id<>a then raise exception 'SETTLEMENT_REVIEW_DENIED' using errcode='42501';end if;
 select * into r from private.settlement_requests where id=op.settlement_id for update;
 if r.id is null or not private.has_permission_for_user('withdrawals.approve',r.user_id,a) then raise exception 'SETTLEMENT_SCOPE_DENIED' using errcode='42501';end if;
 if p_confirmation is distinct from 'SETTLEMENT '||upper(op.action)||' '||r.id::text then raise exception 'SETTLEMENT_CONFIRMATION_REQUIRED' using errcode='22023';end if;
 if op.state='executed' then return public.owner_load_settlement_review_v2(op.request_id);end if;
 if op.state<>'prepared' then raise exception 'SETTLEMENT_REVIEW_NOT_PREPARED' using errcode='55000';end if;
 if op.expires_at<=clock_timestamp() or op.snapshot_hash<>encode(extensions.digest(to_jsonb(r)::text,'sha256'),'hex') then raise exception 'SETTLEMENT_PREVIEW_STALE' using errcode='40001';end if;
 answer:=public.owner_review_settlement(r.id,op.action,op.external_reference,op.reason);
 update private.owner_settlement_reviews_v2 set state='executed',result=answer where id=op.id;
 return public.owner_load_settlement_review_v2(op.request_id);
end $fn$;
revoke all on function public.owner_load_settlement_workspace_v2(text,integer,timestamptz,uuid),public.owner_load_settlement_review_v2(uuid),public.owner_prepare_settlement_review_v2(uuid,text,text,text,uuid),public.owner_execute_settlement_review_v2(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_settlement_workspace_v2(text,integer,timestamptz,uuid),public.owner_load_settlement_review_v2(uuid),public.owner_prepare_settlement_review_v2(uuid,text,text,text,uuid),public.owner_execute_settlement_review_v2(uuid,text) to authenticated;
notify pgrst,'reload schema';
