do $lane$ begin
 if md5(pg_get_functiondef(to_regprocedure('customer_service_api_v1.load_lobby()'))) is distinct from '75a12f92ba18f56293d724227a8dca5d'
 or to_regclass('private.room_official_events') is null then raise exception 'Verified Production room event baseline required'; end if;
end $lane$;
create function public.load_my_room_event_history_v1(p_room uuid)
returns table(id uuid,room_id uuid,title text,kind text,status text,actual_end_at timestamptz)
language plpgsql stable security definer set search_path=''
as $f$
declare actor uuid:=customer_service_api_v1.assert_actor();
begin
 if actor is null or not exists(select 1 from public.rooms r where r.id=p_room and r.owner_id=actor)
 then raise exception using errcode='42501',message='ROOM_OWNER_REQUIRED';end if;
 return query select e.id,e.room_id,e.title,e.kind,e.status,e.actual_end_at
 from private.room_official_events e where e.room_id=p_room and e.created_by=actor and e.status in ('ended','cancelled')
 order by coalesce(e.actual_end_at,e.created_at) desc,e.id limit 30;
end $f$;
revoke all on function public.load_my_room_event_history_v1(uuid) from public,anon,authenticated,service_role;
grant execute on function public.load_my_room_event_history_v1(uuid) to authenticated;
