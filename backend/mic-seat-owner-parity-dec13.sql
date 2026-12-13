-- Backend availability is separate from the saved artwork. No design selected here.
create table if not exists private.room_mic_seat_design(
 revision bigint generated always as identity primary key,
 object_key text,changed_by uuid not null,created_at timestamptz not null default now());
alter table private.room_mic_seat_design enable row level security;
revoke all on private.room_mic_seat_design from public,anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('room-seat-art','room-seat-art',true,524288,array['image/png']) on conflict(id) do nothing;

create or replace function public.load_mic_seat_design_v1()
returns jsonb language sql stable security definer set search_path='' as $f$
select jsonb_build_object('object_key',case when auth.uid() is not null then
(select object_key from private.room_mic_seat_design order by revision desc limit 1) else null end)
$f$;
create or replace function public.owner_load_mic_seat_design_v1()
returns jsonb language plpgsql stable security definer set search_path='' as $f$
begin
 perform private.assert_web_runtime_founder_v1();
 return jsonb_build_object('revision',coalesce((select revision from private.room_mic_seat_design order by revision desc limit 1),0),
 'object_key',(select object_key from private.room_mic_seat_design order by revision desc limit 1),
 'previous_key',(select object_key from private.room_mic_seat_design order by revision desc offset 1 limit 1),
 'has_previous',(select count(*)>=2 from private.room_mic_seat_design));
end $f$;
create or replace function public.owner_save_mic_seat_design_v1(p_expected_revision bigint,p_object_key text)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare actor uuid;before_row private.room_mic_seat_design%rowtype;result jsonb;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_expected_revision is null or p_expected_revision<0 then raise exception 'Expected revision required' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('room-mic-seat-design-v1',0));
 select * into before_row from private.room_mic_seat_design order by revision desc limit 1;
 if p_expected_revision is distinct from coalesce(before_row.revision,0) then raise exception 'Design changed elsewhere. Reload before saving.' using errcode='40001';end if;
 if p_object_key is not null and (p_object_key!~'^seat-[0-9a-f-]{36}[.]png$' or not exists(
 select 1 from storage.objects where bucket_id='room-seat-art' and name=p_object_key and metadata->>'mimetype'='image/png'
 and case when metadata->>'size'~'^[0-9]{1,7}$' then (metadata->>'size')::integer between 1 and 524288 else false end)) then
 raise exception 'Select a valid uploaded PNG.' using errcode='22023';end if;
 perform private.assert_web_runtime_founder_v1();
 if p_object_key is distinct from before_row.object_key then
 insert into private.room_mic_seat_design(object_key,changed_by) values(p_object_key,actor);
 result:=public.owner_load_mic_seat_design_v1();
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'mic_seat.design','room_mic_seat_design','global',jsonb_build_object('revision',coalesce(before_row.revision,0),'object_key',before_row.object_key),result,'{"source":"owner_control"}');
 else result:=public.owner_load_mic_seat_design_v1();end if;
 return result;
end $f$;
revoke all on function public.load_mic_seat_design_v1(),public.owner_load_mic_seat_design_v1(),public.owner_save_mic_seat_design_v1(bigint,text) from public,anon;
grant execute on function public.load_mic_seat_design_v1(),public.owner_load_mic_seat_design_v1(),public.owner_save_mic_seat_design_v1(bigint,text) to authenticated;

-- Replace only this bucket's existing policies. Other storage audiences unchanged.
drop policy if exists "seat art founder immutable insert" on storage.objects;
drop policy if exists "seat art bucket insert isolation" on storage.objects;
drop policy if exists "seat art bucket forbids overwrite" on storage.objects;
drop policy if exists "seat art bucket forbids client delete" on storage.objects;
create policy "seat art founder immutable insert" on storage.objects for insert to authenticated
with check(bucket_id='room-seat-art' and auth.uid() is not null and private.is_founder(auth.uid()) and name~'^seat-[0-9a-f-]{36}[.]png$');
create policy "seat art bucket insert isolation" on storage.objects as restrictive for insert to authenticated
with check(bucket_id<>'room-seat-art' or (auth.uid() is not null and private.is_founder(auth.uid()) and name~'^seat-[0-9a-f-]{36}[.]png$'));
create policy "seat art bucket forbids overwrite" on storage.objects as restrictive for update to authenticated
using(bucket_id<>'room-seat-art') with check(bucket_id<>'room-seat-art');
create policy "seat art bucket forbids client delete" on storage.objects as restrictive for delete to authenticated
using(bucket_id<>'room-seat-art');
notify pgrst,'reload schema';
