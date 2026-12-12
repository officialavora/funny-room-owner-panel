-- Install the working contract without enabling a new audience.
create table if not exists private.signup_room_suggestion_v1(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 room_ids bigint[] not null default '{}'::bigint[] check(cardinality(room_ids)<=3),
 revision integer not null default 0 check(revision>=0));
alter table private.signup_room_suggestion_v1 enable row level security;
revoke all on private.signup_room_suggestion_v1 from public,anon,authenticated;
insert into private.signup_room_suggestion_v1(singleton) values(true) on conflict do nothing;
create table private.signup_room_policy_receipts_v2(
 actor_id uuid not null,request_id uuid not null,fingerprint text not null,
 result jsonb not null,created_at timestamptz not null default now(),primary key(actor_id,request_id));
alter table private.signup_room_policy_receipts_v2 enable row level security;
revoke all on private.signup_room_policy_receipts_v2 from public,anon,authenticated;

create or replace function public.owner_read_signup_room_suggestion_v1()
returns jsonb language plpgsql stable security definer set search_path='' as $f$
begin
 perform private.assert_web_runtime_founder_v1();
 return(select jsonb_build_object('enabled',enabled,'roomIds',room_ids,'revision',revision)
 from private.signup_room_suggestion_v1 where singleton);
end $f$;

create or replace function public.owner_save_signup_room_suggestion_v1(p_enabled boolean,p_room_ids bigint[],p_expected_revision integer)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare actor uuid; before_row private.signup_room_suggestion_v1%rowtype; result jsonb;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_enabled is null or p_room_ids is null or p_expected_revision is null or p_expected_revision<0
 or coalesce(array_ndims(p_room_ids),1)<>1 or cardinality(p_room_ids)>3
 or exists(select 1 from unnest(p_room_ids) i where i is null or i<=0 or i>=1000000000000000)
 or (select count(distinct i) from unnest(p_room_ids) i)<>cardinality(p_room_ids) then
 raise exception 'Invalid settings' using errcode='22023';end if;
 if p_enabled and exists(select 1 from unnest(p_room_ids) i where not exists(
 select 1 from public.rooms r where r.public_id=i and r.visibility::text='public' and r.is_locked is false and char_length(btrim(r.name))>0)) then
 raise exception 'Use public unlocked rooms' using errcode='22023';end if;
 select * into strict before_row from private.signup_room_suggestion_v1 where singleton for update;
 perform private.assert_web_runtime_founder_v1();
 if before_row.revision<>p_expected_revision then raise exception 'Settings changed' using errcode='40001';end if;
 update private.signup_room_suggestion_v1 set enabled=p_enabled,room_ids=p_room_ids,revision=revision+1 where singleton
 returning jsonb_build_object('enabled',enabled,'roomIds',room_ids,'revision',revision) into result;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'signup_room.policy','signup_room_policy','singleton',
 jsonb_build_object('enabled',before_row.enabled,'roomIds',before_row.room_ids,'revision',before_row.revision),result,'{"source":"owner_policy"}');
 return result;
end $f$;

create or replace function public.owner_save_signup_room_policy_v2(p_enabled boolean,p_room_ids bigint[],p_expected_revision integer,p_reason text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare actor uuid; fingerprint text; receipt private.signup_room_policy_receipts_v2%rowtype; result jsonb;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_request_id is null or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500 then raise exception 'Audit reason and request required' using errcode='22023';end if;
 fingerprint:=jsonb_build_object('enabled',p_enabled,'rooms',p_room_ids,'expected',p_expected_revision,'reason',btrim(p_reason))::text;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text||p_request_id::text,0));
 select * into receipt from private.signup_room_policy_receipts_v2 where actor_id=actor and request_id=p_request_id;
 if found then
 if receipt.fingerprint<>fingerprint then raise exception 'Request conflict' using errcode='22023';end if;
 return receipt.result;end if;
 result:=public.owner_save_signup_room_suggestion_v1(p_enabled,p_room_ids,p_expected_revision);
 insert into private.signup_room_policy_receipts_v2(actor_id,request_id,fingerprint,result) values(actor,p_request_id,fingerprint,result);
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata)
 values(actor,'signup_room.web_receipt','signup_room_policy','singleton',jsonb_build_object('request_id',p_request_id,'reason',btrim(p_reason),'revision',result->'revision'));
 return result;
end $f$;

create or replace function public.load_my_first_entry_rooms_v1()
returns jsonb language plpgsql stable security definer set search_path='' as $f$
declare actor uuid:=auth.uid();c private.signup_room_suggestion_v1%rowtype;choices jsonb;
begin
 if actor is null or not exists(select 1 from public.profiles p where p.id=actor and p.public_id>0 and p.country_code~'^[A-Z]{2}$' and p.created_at>=statement_timestamp()-interval '7 days') then
 return jsonb_build_object('enabled',false,'defaultBaby',false,'rooms','[]'::jsonb);end if;
 select * into c from private.signup_room_suggestion_v1 where singleton;
 if c.enabled is distinct from true then return jsonb_build_object('enabled',false,'defaultBaby',false,'rooms','[]'::jsonb);end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'title',left(r.name,90)) order by i.pos),'[]'::jsonb) into choices
 from unnest(c.room_ids) with ordinality i(public_id,pos) join public.rooms r on r.public_id=i.public_id
 where r.visibility::text='public' and r.is_locked is false and char_length(btrim(r.name))>0;
 return jsonb_build_object('enabled',true,'defaultBaby',cardinality(c.room_ids)=0,'rooms',choices);
end $f$;
revoke all on function public.owner_read_signup_room_suggestion_v1(),public.owner_save_signup_room_suggestion_v1(boolean,bigint[],integer),public.owner_save_signup_room_policy_v2(boolean,bigint[],integer,text,uuid),public.load_my_first_entry_rooms_v1() from public,anon;
grant execute on function public.owner_read_signup_room_suggestion_v1(),public.owner_save_signup_room_suggestion_v1(boolean,bigint[],integer),public.owner_save_signup_room_policy_v2(boolean,bigint[],integer,text,uuid),public.load_my_first_entry_rooms_v1() to authenticated;
notify pgrst,'reload schema';
