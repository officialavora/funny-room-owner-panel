create table private.room_discovery_versions_v2(room_id uuid primary key references public.rooms(id) on delete cascade,revision bigint not null check(revision>0));
alter table private.room_discovery_versions_v2 enable row level security;revoke all on private.room_discovery_versions_v2 from public,anon,authenticated,service_role;
create function private.room_discovery_revision_v2() returns trigger language plpgsql security definer set search_path='' as $fn$
declare rid uuid;
begin rid:=case when TG_OP='DELETE' then old.room_id else new.room_id end;
 if exists(select 1 from public.rooms where id=rid) then insert into private.room_discovery_versions_v2(room_id,revision) values(rid,1) on conflict(room_id) do update set revision=private.room_discovery_versions_v2.revision+1;end if;
 if TG_OP='DELETE' then return old;end if;return new;end $fn$;
revoke all on function private.room_discovery_revision_v2() from public,anon,authenticated,service_role;
create trigger room_discovery_revision_v2 after insert or delete on private.founder_hidden_rooms_v1 for each row execute function private.room_discovery_revision_v2();
create function public.owner_load_room_discovery_policy_v2(p_room_public_id bigint) returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r public.rooms;
begin select * into r from public.rooms where public_id=p_room_public_id;if not found then raise exception 'ROOM_NOT_FOUND' using errcode='22023';end if;
 return jsonb_build_object('actor_id',a,'room_public_id',r.public_id::text,'hidden',exists(select 1 from private.founder_hidden_rooms_v1 where room_id=r.id),'revision',coalesce((select revision from private.room_discovery_versions_v2 where room_id=r.id),0)::text);end $fn$;
create function public.owner_save_room_discovery_policy_v2(p_room_public_id bigint,p_hidden boolean,p_expected_revision bigint,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r public.rooms;rev bigint;prior boolean;
begin
 if p_hidden is null or p_expected_revision is null or p_expected_revision<0 or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'ROOM_DISCOVERY_REQUEST_INVALID' using errcode='22023';end if;
 select * into r from public.rooms where public_id=p_room_public_id for update;if not found then raise exception 'ROOM_NOT_FOUND' using errcode='22023';end if;
 select coalesce((select revision from private.room_discovery_versions_v2 where room_id=r.id),0) into rev;
 if rev<>p_expected_revision then raise exception 'ROOM_DISCOVERY_CHANGED' using errcode='40001';end if;
 prior:=exists(select 1 from private.founder_hidden_rooms_v1 where room_id=r.id);
 if prior is not distinct from p_hidden then return public.owner_load_room_discovery_policy_v2(p_room_public_id);end if;
 if p_hidden then insert into private.founder_hidden_rooms_v1(room_id) values(r.id);else delete from private.founder_hidden_rooms_v1 where room_id=r.id;end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'room.discovery_visibility','room',r.id::text,jsonb_build_object('public_id',r.public_id::text,'hidden_before',prior,'hidden_after',p_hidden,'reason',btrim(p_reason)));
 return public.owner_load_room_discovery_policy_v2(p_room_public_id);end $fn$;
revoke all on function public.owner_load_room_discovery_policy_v2(bigint),public.owner_save_room_discovery_policy_v2(bigint,boolean,bigint,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_room_discovery_policy_v2(bigint),public.owner_save_room_discovery_policy_v2(bigint,boolean,bigint,text) to authenticated;
