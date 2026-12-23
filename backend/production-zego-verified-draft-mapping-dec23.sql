begin;
do $$begin
 if (select project_ref from private.usd_instant_global_host_environment_v1 where singleton)
   is distinct from 'zspcgyhchaqpiyujyxqp'

 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or to_regclass('private.production_zego_room_draft_v1') is not null
 or to_regclass('private.production_zego_room_mapping_proof_v1') is not null
 or to_regclass('private.production_zego_room_mapping_history_v1') is not null
 or to_regprocedure('public.owner_read_production_zego_mapping_v1(uuid)') is not null
 or to_regprocedure('public.owner_write_production_zego_mapping_v1(uuid,text,bigint,uuid,text,uuid)') is not null
 or to_regprocedure('public.owner_list_production_zego_mapping_proofs_v1(uuid)') is not null
 or md5(pg_get_functiondef(to_regprocedure('public.owner_read_production_agora_issuance_control_v1()'))) is distinct from 'b55e7c37c2f9f13b8668e0dda278a724'
 then raise exception 'Exact Production mapping and Founder prerequisites required';end if;
end$$;
create table private.production_zego_room_draft_v1(
 room_id uuid primary key references public.rooms(id) on delete cascade,
 vendor_app_id bigint not null check(vendor_app_id between 1 and 2147483647),
 vendor_room text not null check(vendor_room~'^[A-Za-z0-9_-]{1,64}$'),
 revision bigint not null check(revision>0),
 expires_at timestamptz not null,
 unique(vendor_app_id,vendor_room)
);
alter table private.production_zego_room_draft_v1 enable row level security;
revoke all on private.production_zego_room_draft_v1 from public,anon,authenticated,service_role;
-- Empty by design; trusted future ingress only.
create table private.production_zego_room_mapping_proof_v1(
 id uuid primary key,room_id uuid not null,vendor_app_id bigint not null,
 vendor_room text not null,approved_through timestamptz not null,
 unique(id,room_id,vendor_app_id,vendor_room)
);
create table private.production_zego_room_mapping_history_v1(
 request_id uuid primary key,room_id uuid not null,revision bigint not null,
 actor_id uuid not null,command text not null check(command in ('set','archive')),
 vendor_app_id bigint not null,vendor_room text not null,proof_id uuid,
 expires_at timestamptz not null,reason text not null,occurred_at timestamptz not null default clock_timestamp(),
 unique(room_id,revision)
);
alter table private.production_zego_room_mapping_proof_v1 enable row level security;
alter table private.production_zego_room_mapping_history_v1 enable row level security;
revoke all on private.production_zego_room_mapping_proof_v1,private.production_zego_room_mapping_history_v1
 from public,anon,authenticated,service_role;

create function private.assert_production_zego_mapping_founder_v1() returns uuid
language plpgsql security definer set search_path='' as $$
declare a uuid; s text:=auth.jwt()->>'session_id';
begin
 a:=private.assert_web_runtime_founder_v1();
 if auth.jwt()->>'iss' is distinct from 'https://zspcgyhchaqpiyujyxqp.supabase.co/auth/v1'
   or auth.jwt()->>'is_anonymous' is distinct from 'false' or s is null or
   s !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
 then raise sqlstate '42501' using message='Exact Production Founder required';end if;
 perform 1 from auth.sessions x where x.id=s::uuid and x.user_id=a
 and (x.not_after is null or x.not_after>clock_timestamp()) for share nowait;
 if not found then raise sqlstate '42501' using message='Active Founder session required';end if;
 return a;
end$$;
revoke all on function private.assert_production_zego_mapping_founder_v1() from public,anon,authenticated,service_role;

create function public.owner_read_production_zego_mapping_v1(p_room uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare h bigint; m private.production_zego_room_draft_v1%rowtype;
begin
 perform private.assert_production_zego_mapping_founder_v1();
 select max(revision) into h from private.production_zego_room_mapping_history_v1 where room_id=p_room;
 select * into m from private.production_zego_room_draft_v1 where room_id=p_room;
 return jsonb_build_object('environment','production','room',p_room,'revision',greatest(coalesce(h,0),coalesce(m.revision,0))::text,
 'mapped',m.room_id is not null,'vendorAppId',m.vendor_app_id::text,'vendorRoom',m.vendor_room,'expiresAt',m.expires_at,
 'canIssueCredentials',false,'providerSwitchChanged',false,'draftOnly',true);
end$$;

create function public.owner_write_production_zego_mapping_v1(p_room uuid,p_action text,p_expected_revision bigint,
 p_request uuid,p_reason text,p_proof uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=private.assert_production_zego_mapping_founder_v1(); h bigint; curr bigint; why text:=btrim(p_reason);
 m private.production_zego_room_draft_v1%rowtype; p private.production_zego_room_mapping_proof_v1%rowtype;
 prior private.production_zego_room_mapping_history_v1%rowtype;
begin
 if p_action is null or p_action not in ('set','archive') or p_room is null or p_request is null
 or p_expected_revision is null or p_expected_revision<0 or why is null or length(why) not between 3 and 300
 or (p_action='set' and p_proof is null) or (p_action='archive' and p_proof is not null)
 then raise sqlstate '22023' using message='Exact command, revision and reason required';end if;
 perform 1 from public.rooms where id=p_room for key share;
 if not found then raise sqlstate '42501' using message='Room unavailable';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('fr/production/zego/map/'||p_room::text,0));
 select * into prior from private.production_zego_room_mapping_history_v1 where request_id=p_request;
 if found then
  if prior.room_id<>p_room or prior.actor_id<>a or prior.command<>p_action or prior.revision-1<>p_expected_revision
    or prior.reason<>why or prior.proof_id is distinct from p_proof
  then raise sqlstate '40001' using message='Mapping request conflict';end if;
  return public.owner_read_production_zego_mapping_v1(p_room)||jsonb_build_object('appliedRevision',prior.revision::text);
 end if;
 select max(revision) into h from private.production_zego_room_mapping_history_v1 where room_id=p_room;
 select * into m from private.production_zego_room_draft_v1 where room_id=p_room for update;
 curr:=greatest(coalesce(h,0),coalesce(m.revision,0));
 if curr<>p_expected_revision then raise sqlstate '40001' using message='Refresh mapping revision';end if;
 if p_action='set' then
  select * into p from private.production_zego_room_mapping_proof_v1 where id=p_proof and room_id=p_room
    and approved_through>clock_timestamp() for share;
  if not found then raise sqlstate '55000' using message='Verified vendor mapping proof required';end if;
  if exists(select 1 from private.production_zego_room_mapping_history_v1 where proof_id=p_proof) then raise sqlstate '55000' using message='Mapping proof already used';end if;
  if m.room_id is not null then raise sqlstate '55000' using message='Archive current version before remapping';end if;
  insert into private.production_zego_room_draft_v1 values(p_room,p.vendor_app_id,p.vendor_room,curr+1,p.approved_through) returning * into m;
 else
  if m.room_id is null then raise sqlstate '55000' using message='No mapping to archive';end if;
  delete from private.production_zego_room_draft_v1 where room_id=p_room;
 end if;
 insert into private.production_zego_room_mapping_history_v1(request_id,room_id,revision,actor_id,command,vendor_app_id,vendor_room,proof_id,expires_at,reason)
 values(p_request,p_room,curr+1,a,p_action,m.vendor_app_id,m.vendor_room,p_proof,m.expires_at,why);
 return public.owner_read_production_zego_mapping_v1(p_room)||jsonb_build_object('appliedRevision',(curr+1)::text);
end$$;
revoke all on function public.owner_read_production_zego_mapping_v1(uuid),public.owner_write_production_zego_mapping_v1(uuid,text,bigint,uuid,text,uuid)
 from public,anon,authenticated,service_role;
grant execute on function public.owner_read_production_zego_mapping_v1(uuid),public.owner_write_production_zego_mapping_v1(uuid,text,bigint,uuid,text,uuid) to authenticated;

create function public.owner_list_production_zego_mapping_proofs_v1(p_room uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform private.assert_production_zego_mapping_founder_v1();
 return coalesce((select jsonb_agg(jsonb_build_object('proofId',q.id,'vendorAppId',q.vendor_app_id::text,'vendorRoom',q.vendor_room,'expiresAt',q.approved_through) order by q.approved_through,q.id)
 from (select p.* from private.production_zego_room_mapping_proof_v1 p
 where p.room_id=p_room and p.approved_through>clock_timestamp()
 and not exists(select 1 from private.production_zego_room_mapping_history_v1 h where h.proof_id=p.id)
 order by p.approved_through,p.id limit 20) q),'[]'::jsonb);
end $$;
revoke all on function public.owner_list_production_zego_mapping_proofs_v1(uuid) from public,anon,authenticated,service_role;
grant execute on function public.owner_list_production_zego_mapping_proofs_v1(uuid) to authenticated;
commit;