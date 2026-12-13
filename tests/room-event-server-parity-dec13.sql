BEGIN;
SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;sid uuid;room uuid;req uuid:=gen_random_uuid();until_at timestamptz:=clock_timestamp()+interval '1 hour';r jsonb;r2 jsonb;eid uuid;e2 uuid;
begin
 select p.id,s.id,r.id into a,sid,room from public.rooms r join public.profiles p on p.id=r.owner_id and p.status='active' join auth.sessions s on s.user_id=p.id where (s.not_after is null or s.not_after>clock_timestamp()) and not private.user_access_restricted(p.id,'account') and not exists(select 1 from private.room_official_events e where e.room_id=r.id and e.status='live' and e.expires_at>clock_timestamp()) order by r.created_at limit 1;
 if a is null then raise exception 'ROOM_OWNER_SESSION_FIXTURE_UNAVAILABLE';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',sid,'role','authenticated')::text,true);
 r:=public.manage_room_official_event_v1(room,'create',null,req,'Rollback event','community',false,until_at);eid:=(r->>'id')::uuid;
 if r->>'status'<>'draft' then raise exception 'EVENT_NOT_DRAFT';end if;
 if public.manage_room_official_event_v1(room,'create',null,req,'Rollback event','community',false,until_at)<>r then raise exception 'EVENT_REPLAY_CHANGED';end if;
 begin perform public.manage_room_official_event_v1(room,'create',null,req,'Changed title','community',false,until_at);raise exception 'EVENT_CONFLICT_ACCEPTED';exception when invalid_parameter_value then null;end;
 if not exists(select 1 from public.load_my_room_official_events_v1(room) where id=eid and can_start) then raise exception 'OWNER_DRAFT_READ_MISSING';end if;
 r:=public.manage_room_official_event_v1(room,'start',eid);
 if r->>'status'<>'live' or r->>'actual_start_at' is null then raise exception 'EVENT_START_INVALID';end if;
 if public.manage_room_official_event_v1(room,'start',eid)<>r then raise exception 'START_REPLAY_CHANGED';end if;
 r2:=public.manage_room_official_event_v1(room,'create',null,gen_random_uuid(),'Other rollback event','task',false,until_at);e2:=(r2->>'id')::uuid;
 begin perform public.manage_room_official_event_v1(room,'start',e2);raise exception 'SECOND_LIVE_EVENT_ALLOWED';exception when invalid_parameter_value then null;end;
 r2:=public.manage_room_official_event_v1(room,'cancel',e2);
 if r2->>'status'<>'cancelled' then raise exception 'CANCEL_INVALID';end if;
 r:=public.manage_room_official_event_v1(room,'end',eid);
 if r->>'status'<>'ended' or not exists(select 1 from public.load_my_room_event_history_v1(room) where id=eid and status='ended' and actual_end_at is not null) then raise exception 'HISTORY_INVALID';end if;
 perform public.load_room_event_public_v1(room);
 begin perform public.manage_room_official_event_v1(gen_random_uuid(),'create',null,gen_random_uuid(),'Denied foreign room','task',false,until_at);raise exception 'FOREIGN_ROOM_ALLOWED';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.manage_room_official_event_v1(uuid,text,uuid,uuid,text,text,boolean,timestamptz)','EXECUTE') or has_table_privilege('authenticated','private.room_official_events','SELECT') then raise exception 'EVENT_ACL_INVALID';end if;
 if md5(pg_get_functiondef('public.load_room_card_previews_v1(uuid[])'::regprocedure))<>'3456d1a49b44b385ff033635d34dc3a3' then raise exception 'LEGACY_PREVIEW_CHANGED';end if;
end $test$;
SELECT 'PASS: session-bound Owner create/replay/conflict/start/repeat/single-live/cancel/end/history, foreign-room denial, preview/read, private ACL; rollback only' result;
ROLLBACK;
