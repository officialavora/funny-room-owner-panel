-- Production lobby baseline reviewed separately: existing fixed AI seat is retained.
-- Event installation does not replace lobby/seat behavior. Three event-consumer dependencies match Stage.
do $stage$ begin
 if md5(pg_get_functiondef(to_regprocedure('customer_service_api_v1.load_lobby()'))) is distinct from '75a12f92ba18f56293d724227a8dca5d'
 or md5(pg_get_functiondef(to_regprocedure('public.load_room_card_previews_v1(uuid[])'))) is distinct from '3456d1a49b44b385ff033635d34dc3a3'
 or md5(pg_get_functiondef(to_regprocedure('room_preview_api_v1.members(uuid[])'))) is distinct from '8ccf8849ed5c8ef559d8030ab7a62808'
 or md5(pg_get_functiondef(to_regprocedure('customer_service_api_v1.assert_actor()'))) is distinct from '7b5ed2dcb41b31a9dfa8ebefa31e1f91'
 or to_regclass('private.room_official_events') is not null
 then raise exception 'Verified exact Production Room Event baseline required'; end if;
end $stage$;
create table private.room_official_events (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 room_id uuid not null references public.rooms(id) on delete restrict,
 created_by uuid not null,
 request_id uuid not null,
 title text not null check(char_length(title) between 1 and 64),
 kind text not null check(kind in('music','pk','games','community','task')),
 is_public boolean not null default false,
 status text not null default 'draft' check(status in('draft','live','ended','cancelled')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 actual_start_at timestamptz,
 actual_end_at timestamptz,
 unique(room_id,created_by,request_id),
 check (expires_at>created_at),
 check ((status in('draft','cancelled') and actual_start_at is null and actual_end_at is null) or
        (status='live' and actual_start_at is not null and actual_end_at is null) or
        (status='ended' and actual_start_at is not null and actual_end_at>=actual_start_at))
);
create unique index room_official_events_one_live on private.room_official_events(room_id) where status='live';
alter table private.room_official_events enable row level security;
revoke all on private.room_official_events from public,anon,authenticated;

create function public.manage_room_official_event_v1(
 p_room uuid,p_action text,p_event uuid default null,p_request uuid default null,
 p_title text default null,p_kind text default null,p_public boolean default false,p_expires_at timestamptz default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid; session_time timestamptz; owner_id uuid; e private.room_official_events%rowtype; title_trim text;
begin
 actor:=customer_service_api_v1.assert_actor();
 if p_action is null or p_action not in ('create','start','end','cancel') then raise exception 'INVALID_EVENT_ACTION' using errcode='22023';end if;
 select r.owner_id into owner_id from public.rooms r where r.id=p_room for update;
 if actor is null or actor is distinct from owner_id then raise exception 'ROOM_OWNER_REQUIRED' using errcode='42501';end if;
 session_time:=clock_timestamp();
 if p_action='create' then
   title_trim:=btrim(p_title);
   if p_request is null or title_trim is null or char_length(title_trim) not between 1 and 64 or title_trim ~ '[[:cntrl:]]' or
       p_kind is null or p_kind not in('music','pk','games','community','task') or p_expires_at is null then
     raise exception 'INVALID_ROOM_EVENT' using errcode='22023';
   end if;
   select r.* into e from private.room_official_events r where r.room_id=p_room and r.created_by=actor and r.request_id=p_request;
   if found then
     if (e.title,e.kind,e.is_public,e.expires_at) is distinct from (title_trim,p_kind,coalesce(p_public,false),p_expires_at) then
       raise exception 'EVENT_REQUEST_ALREADY_USED' using errcode='22023';
     end if;
   else
     if p_expires_at<=session_time or p_expires_at>session_time+interval '30 days' then raise exception 'INVALID_EVENT_WINDOW' using errcode='22023';end if;
     insert into private.room_official_events(room_id,created_by,request_id,title,kind,is_public,created_at,expires_at)
      values(p_room,actor,p_request,title_trim,p_kind,coalesce(p_public,false),session_time,p_expires_at) returning * into e;
   end if;
 else
   select r.* into e from private.room_official_events r where r.room_id=p_room and r.id=p_event;
   if not found then raise exception 'ROOM_EVENT_NOT_FOUND' using errcode='22023';end if;
   if p_action='start' then
     if e.created_by is distinct from actor then raise exception 'EVENT_CREATOR_CHANGED' using errcode='42501';end if;
     if e.status='live' and e.expires_at>session_time then return jsonb_build_object('id',e.id,'room_id',e.room_id,'status',e.status,'actual_start_at',e.actual_start_at);end if;
     if e.status<>'draft' or e.expires_at<=session_time then raise exception 'EVENT_NOT_STARTABLE' using errcode='22023';end if;
     update private.room_official_events set status='ended',actual_end_at=expires_at where room_id=p_room and status='live' and expires_at<=session_time;
     if exists(select 1 from private.room_official_events r where r.room_id=p_room and r.status='live') then raise exception 'ROOM_EVENT_ALREADY_LIVE' using errcode='22023';end if;
     update private.room_official_events set status='live',actual_start_at=session_time where id=e.id returning * into e;
   elsif p_action='end' then
     if e.status not in('live','ended') then raise exception 'EVENT_NOT_ENDABLE' using errcode='22023';end if;
     if e.status='live' then update private.room_official_events set status='ended',actual_end_at=least(expires_at,session_time) where id=e.id returning * into e;end if;
   else
     if e.status not in('draft','cancelled') then raise exception 'EVENT_NOT_CANCELABLE' using errcode='22023';end if;
     if e.status='draft' then update private.room_official_events set status='cancelled' where id=e.id returning * into e;end if;
   end if;
 end if;
 return jsonb_build_object('id',e.id,'room_id',e.room_id,'status',e.status,'actual_start_at',e.actual_start_at);
end
$$;

create function public.load_room_card_previews_v2(p_rooms uuid[])
returns table(room_id uuid,members jsonb,lucky_bag_open boolean,lucky_bag_expires_at timestamptz,server_now timestamptz,valid_until timestamptz,activities jsonb,is_locked boolean,live_event jsonb)
language sql security definer set search_path='' as $$
 select v.room_id,v.members,v.lucky_bag_open,v.lucky_bag_expires_at,v.server_now,v.valid_until,v.activities,
  not (r.visibility::text='public' and r.is_locked is false),
  case when e.id is not null then jsonb_build_object('id',e.id,'room_id',e.room_id,'status',e.status,'public',true,'title',e.title,'kind',e.kind,'actual_start_at',e.actual_start_at,'expires_at',e.expires_at) end
 from public.load_room_card_previews_v1(p_rooms) v join public.rooms r on r.id=v.room_id
 left join private.room_official_events e on e.room_id=v.room_id and e.status='live' and e.is_public
   and e.created_by=r.owner_id and r.visibility::text='public' and r.is_locked is false and e.actual_start_at<=v.server_now and e.expires_at>v.server_now
$$;

revoke all on function public.manage_room_official_event_v1(uuid,text,uuid,uuid,text,text,boolean,timestamptz) from public,anon,authenticated;
grant execute on function public.manage_room_official_event_v1(uuid,text,uuid,uuid,text,text,boolean,timestamptz) to authenticated;
revoke all on function public.load_room_card_previews_v2(uuid[]) from public,anon,authenticated;
grant execute on function public.load_room_card_previews_v2(uuid[]) to authenticated;
-- Local review; applies after local-room-event-candidate.sql.
create function public.load_my_room_official_events_v1(p_room uuid)
returns table(id uuid,room_id uuid,title text,kind text,status text,expires_at timestamptz,can_start boolean)
language plpgsql security definer set search_path='' as $$
declare actor uuid; owner_id uuid; current_at timestamptz:=clock_timestamp();
begin
 actor:=customer_service_api_v1.assert_actor();
 select r.owner_id into owner_id from public.rooms r where r.id=p_room;
 if actor is null or actor is distinct from owner_id then raise exception 'ROOM_OWNER_REQUIRED' using errcode='42501';end if;
 return query select e.id,e.room_id,e.title,e.kind,e.status,e.expires_at,(e.created_by=actor and e.status='draft')
 from private.room_official_events e
 where e.room_id=p_room and e.expires_at>current_at
   and (e.status='live' or (e.status='draft' and e.created_by=actor))
 order by (e.status='live') desc,e.created_at desc,e.id limit 30;
end $$;
revoke all on function public.load_my_room_official_events_v1(uuid) from public,anon,authenticated;
grant execute on function public.load_my_room_official_events_v1(uuid) to authenticated;

revoke all on private.room_official_events from service_role;

