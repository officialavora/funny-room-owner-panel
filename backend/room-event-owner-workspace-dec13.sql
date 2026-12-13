alter table private.room_official_events add column revision bigint not null default 1 check(revision>0),add column founder_actor_id uuid;
create function private.room_event_revision_v2() returns trigger language plpgsql set search_path='' as $fn$ begin new.revision:=old.revision+1;return new;end $fn$;
revoke all on function private.room_event_revision_v2() from public,anon,authenticated,service_role;
create trigger room_event_revision_v2 before update on private.room_official_events for each row execute function private.room_event_revision_v2();
create table private.room_event_owner_requests_v2(actor_id uuid not null,request_id uuid not null,body_hash text not null,result jsonb not null,primary key(actor_id,request_id));
alter table private.room_event_owner_requests_v2 enable row level security;
revoke all on private.room_event_owner_requests_v2 from public,anon,authenticated,service_role;
create function public.owner_load_room_events_v2(p_room_public_id bigint) returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r public.rooms;items jsonb;
begin
 perform customer_service_api_v1.assert_actor();
 select * into r from public.rooms where public_id=p_room_public_id;
 if not found then raise exception 'ROOM_NOT_FOUND' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id),'[]'::jsonb) into items from (select id,room_id,created_by,founder_actor_id,title,kind,is_public,status,created_at,expires_at,actual_start_at,actual_end_at,revision::text from private.room_official_events where room_id=r.id order by created_at desc,id limit 200)t;
 return jsonb_build_object('actor_id',a,'room',jsonb_build_object('id',r.id,'public_id',r.public_id::text,'name',r.name,'owner_id',r.owner_id),'rows',items);
end $fn$;
revoke all on function public.owner_load_room_events_v2(bigint) from public,anon,authenticated,service_role;grant execute on function public.owner_load_room_events_v2(bigint) to authenticated;
create function public.owner_save_room_event_v2(p_room_public_id bigint,p_action text,p_event uuid,p_revision bigint,p_payload jsonb,p_reason text,p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r public.rooms;e private.room_official_events;prior private.room_event_owner_requests_v2;h text;result jsonb;deadline timestamptz;title_value text;kind_value text;at_time timestamptz:=clock_timestamp();
begin
 perform customer_service_api_v1.assert_actor();
 if p_request_id is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 or jsonb_typeof(p_payload) is distinct from 'object' or p_action is null or p_action not in ('create','edit','start','end','cancel','show','hide') then raise exception 'EVENT_REQUEST_INVALID' using errcode='22023';end if;
 if p_action in ('create','edit') then
  if exists(select 1 from jsonb_object_keys(p_payload) f(key) where f.key not in ('title','kind','is_public','expires_at')) or jsonb_typeof(p_payload->'is_public') is distinct from 'boolean' then raise exception 'EVENT_FIELDS_INVALID' using errcode='22023';end if;
  title_value:=btrim(p_payload->>'title');kind_value:=p_payload->>'kind';deadline:=(p_payload->>'expires_at')::timestamptz;
  if title_value is null or char_length(title_value) not between 1 and 64 or title_value~'[[:cntrl:]]' or kind_value is null or kind_value not in ('music','pk','games','community','task') or deadline is null then raise exception 'EVENT_CONFIG_INVALID' using errcode='22023';end if;
 elsif p_payload<>'{}'::jsonb then raise exception 'EVENT_ACTION_PAYLOAD_INVALID' using errcode='22023';end if;
 h:=md5(jsonb_build_array(p_room_public_id,p_action,p_event,p_revision,p_payload,btrim(p_reason))::text);
 perform pg_advisory_xact_lock(hashtextextended('owner-room-event:'||a::text||p_request_id::text,0));
 select * into prior from private.room_event_owner_requests_v2 q where q.actor_id=a and q.request_id=p_request_id;
 if found then if prior.body_hash<>h then raise exception 'EVENT_REQUEST_CONFLICT' using errcode='22023';end if;return prior.result;end if;
 select * into r from public.rooms where public_id=p_room_public_id for update;
 if not found then raise exception 'ROOM_NOT_FOUND' using errcode='22023';end if;
 if p_action='create' then
  if p_event is not null or p_revision is not null or deadline<=at_time or deadline>at_time+interval '30 days' then raise exception 'EVENT_CREATE_INVALID' using errcode='22023';end if;
  insert into private.room_official_events(room_id,created_by,founder_actor_id,request_id,title,kind,is_public,expires_at) values(r.id,r.owner_id,a,p_request_id,title_value,kind_value,(p_payload->>'is_public')::boolean,deadline) returning * into e;
 else
  select * into e from private.room_official_events where room_id=r.id and id=p_event for update;
  if not found or e.revision is distinct from p_revision then raise exception 'EVENT_CHANGED_REFRESH' using errcode='40001';end if;
  if p_action='edit' then
   if e.status not in ('draft','live') or deadline<=at_time or deadline>at_time+interval '30 days' or e.actual_start_at>deadline then raise exception 'EVENT_EDIT_INVALID' using errcode='22023';end if;
   update private.room_official_events set title=title_value,kind=kind_value,is_public=(p_payload->>'is_public')::boolean,expires_at=deadline where id=e.id returning * into e;
  elsif p_action='start' then
   if e.status<>'draft' or e.expires_at<=at_time then raise exception 'EVENT_NOT_STARTABLE' using errcode='22023';end if;
   update private.room_official_events set status='ended',actual_end_at=expires_at where room_id=r.id and status='live' and expires_at<=at_time;
   if exists(select 1 from private.room_official_events x where x.room_id=r.id and x.status='live') then raise exception 'ROOM_EVENT_ALREADY_LIVE' using errcode='22023';end if;
   update private.room_official_events set status='live',actual_start_at=at_time where id=e.id returning * into e;
  elsif p_action='end' then
   if e.status<>'live' then raise exception 'EVENT_NOT_ENDABLE' using errcode='22023';end if;
   update private.room_official_events set status='ended',actual_end_at=least(expires_at,at_time) where id=e.id returning * into e;
  elsif p_action='cancel' then
   if e.status<>'draft' then raise exception 'EVENT_NOT_CANCELABLE' using errcode='22023';end if;
   update private.room_official_events set status='cancelled' where id=e.id returning * into e;
  else
   if e.status not in ('draft','live') then raise exception 'EVENT_NO_LONGER_EDITABLE' using errcode='22023';end if;
   update private.room_official_events set is_public=(p_action='show') where id=e.id returning * into e;
  end if;
 end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'room_event.'||p_action,'room_event',e.id::text,jsonb_build_object('reason',btrim(p_reason),'room_public_id',r.public_id::text,'room_owner_id',r.owner_id,'revision',e.revision::text,'request_id',p_request_id));
 result:=jsonb_build_object('actor_id',a,'request_id',p_request_id,'action',p_action,'room_public_id',r.public_id::text,'row',to_jsonb(e)||jsonb_build_object('revision',e.revision::text));
 insert into private.room_event_owner_requests_v2 values(a,p_request_id,h,result);return result;
end $fn$;
revoke all on function public.owner_save_room_event_v2(bigint,text,uuid,bigint,jsonb,text,uuid) from public,anon,authenticated,service_role;grant execute on function public.owner_save_room_event_v2(bigint,text,uuid,bigint,jsonb,text,uuid) to authenticated;
