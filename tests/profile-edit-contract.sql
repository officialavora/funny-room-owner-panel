\set ON_ERROR_STOP on
-- Disposable CI database only. No application credentials or real records.
do $$begin if current_database()<>'profile_contract_test' then raise exception 'DISPOSABLE_DATABASE_REQUIRED'; end if; end$$;
create role anon nologin;
create role authenticated nologin;
create schema auth;
create schema private;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('test.jwt',true),''),'{}')::jsonb$$;
create function private.has_permission_for_user(p_permission text,p_target uuid,p_actor uuid) returns boolean language sql stable as $$
 select p_permission='profiles.manage' and p_actor='10000000-0000-4000-8000-000000000001'::uuid and p_target='20000000-0000-4000-8000-000000000001'::uuid
$$;
create table public.profiles(id uuid primary key,public_id bigint unique,display_name text,bio text,avatar_url text,cover_url text,updated_at timestamptz,wallet bigint,role_key text);
create table public.audit_log(actor_id uuid,action text,target_type text,target_id text,metadata jsonb);
insert into public.profiles values('20000000-0000-4000-8000-000000000001',9223372036854775807,'Original','  preserve exact bio  ','https://example.invalid/avatar','https://example.invalid/cover','2026-12-01T00:00:00Z',9007199254740993,'protected-role');
\i backend/user-profile-partial.sql
create temp table checks(label text);
create function pg_temp.assert(ok boolean,label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;insert into checks values(label);end$$;
create function pg_temp.denied(statement text,code text,label text) returns void language plpgsql as $$
declare actual text;
begin
 begin execute statement;exception when others then get stacked diagnostics actual=returned_sqlstate;end;
 perform pg_temp.assert(actual is not distinct from code,label);
end$$;
select pg_temp.assert(not has_function_privilege('anon','public.owner_load_profile_edit_v1(bigint)','execute'),'anon read denied');
select pg_temp.assert(not has_function_privilege('anon','public.owner_patch_user_profile_v1(bigint,jsonb,timestamptz,text)','execute'),'anon write denied');
select pg_temp.assert(has_function_privilege('authenticated','public.owner_load_profile_edit_v1(bigint)','execute'),'authenticated entry delegates scope');
select pg_temp.denied($q$select public.owner_load_profile_edit_v1(9223372036854775807)$q$,'42501','missing actor denied');
select pg_temp.denied($q$select public.owner_patch_user_profile_v1(9223372036854775807,'{"display_name":"Changed"}','2026-12-01','Valid reason')$q$,'42501','missing actor write denied');
select set_config('test.actor','10000000-0000-4000-8000-000000000002',false);
select pg_temp.denied($q$select public.owner_load_profile_edit_v1(9223372036854775807)$q$,'42501','wrong branch read denied');
select pg_temp.denied($q$select public.owner_patch_user_profile_v1(9223372036854775807,'{"display_name":"Changed"}','2026-12-01','Valid reason')$q$,'42501','wrong branch write denied');
select set_config('test.actor','10000000-0000-4000-8000-000000000001',false);
select set_config('test.jwt','{"is_anonymous":true}',false);
select pg_temp.denied($q$select public.owner_load_profile_edit_v1(9223372036854775807)$q$,'42501','anonymous actor denied');
select set_config('test.jwt','{}',false);
select pg_temp.denied($q$select public.owner_load_profile_edit_v1(123456789)$q$,'42501','unknown target not disclosed');
select pg_temp.assert(jsonb_typeof(public.owner_load_profile_edit_v1(9223372036854775807)->'public_id')='string','int64 public ID serialized exactly');
select pg_temp.assert(public.owner_load_profile_edit_v1(9223372036854775807)->>'public_id'='9223372036854775807','exact int64 ID value');
do $$
declare patch jsonb;
begin
 for patch in select value from jsonb_array_elements('[null,[],{}, {"avatar_url":""},{"cover_url":""},{"wallet":0},{"role_key":"owner"},{"display_name":null},{"display_name":5},{"display_name":"A"},{"bio":null}]') loop
  perform pg_temp.denied(format('select public.owner_patch_user_profile_v1(9223372036854775807,%L::jsonb,''2026-12-01'',''Valid reason'')',patch::text),'22023','invalid or protected patch rejected: '||patch::text);
 end loop;
end$$;
select pg_temp.denied($q$select public.owner_patch_user_profile_v1(9223372036854775807,'{"display_name":"Changed"}',null,'Valid reason')$q$,'22023','missing revision denied');
select pg_temp.denied($q$select public.owner_patch_user_profile_v1(9223372036854775807,'{"display_name":"Changed"}','2026-12-01','short')$q$,'22023','short audit reason denied');
select pg_temp.assert(not exists(select 1 from public.audit_log),'rejected attempts did not write audit or profile');
create temp table before_profile as select to_jsonb(p) as snapshot_data from public.profiles p;
select public.owner_patch_user_profile_v1(9223372036854775807,'{"display_name":"Changed"}','2026-12-01','Correct display name');
select pg_temp.assert((select to_jsonb(p)-'display_name'-'updated_at'=(select snapshot_data-'display_name'-'updated_at' from before_profile) from public.profiles p),'name-only patch preserves exact bio media wallet role');
select pg_temp.assert((select updated_at>'2026-12-01'::timestamptz from public.profiles),'revision increases');
select pg_temp.assert((select count(*)=1 from public.audit_log where metadata->'fields'='["display_name"]'::jsonb and metadata->>'reason'='Correct display name'),'one scoped audit with reason and changed fields');
select pg_temp.denied($q$select public.owner_patch_user_profile_v1(9223372036854775807,'{"bio":"Stale overwrite"}','2026-12-01','Valid reason')$q$,'40001','stale revision cannot overwrite');
select pg_temp.assert((select bio='  preserve exact bio  ' from public.profiles),'stale attempt preserved bio');
do $$declare revision timestamptz;begin
 select updated_at into revision from public.profiles;
 perform public.owner_patch_user_profile_v1(9223372036854775807,'{"bio":""}',revision,'Explicitly clear bio');
 perform pg_temp.assert((select bio='' and display_name='Changed' and avatar_url='https://example.invalid/avatar' from public.profiles),'explicit bio clear does not erase media or name');
end$$;
alter table public.audit_log add constraint test_audit_failure check(metadata->>'reason'<>'Simulated audit failure');
do $$declare revision timestamptz;begin
 select updated_at into revision from public.profiles;
 perform pg_temp.denied(format('select public.owner_patch_user_profile_v1(9223372036854775807,''{"display_name":"Should rollback"}'',%L,''Simulated audit failure'')',revision),'23514','audit failure rolls back whole operation');
 perform pg_temp.assert((select display_name='Changed' and updated_at=revision from public.profiles),'profile and revision rolled back with audit failure');
end$$;
select 'PROFILE_CONTRACT_PASS' result,count(*) checks from checks;
