\set ON_ERROR_STOP on
-- Isolated CI database, synthetic identities and flags only.
do $$begin if current_database()<>'runtime_controls_contract_test' then raise exception 'DISPOSABLE_DATABASE_REQUIRED';end if;end$$;
do $$begin
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin;end if;
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin;end if;
end$$;
create schema auth;
create schema private;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('test.jwt',true),''),'{}')::jsonb$$;
create table private.role_definitions(role_key text primary key,active boolean);
create table private.role_assignments(user_id uuid,role_key text,status text,starts_at timestamptz,expires_at timestamptz);
create table private.admin_roles(user_id uuid,role text,protected boolean);
insert into private.role_definitions values('root_founder',true),('co_owner',true);
insert into private.role_assignments values
 ('10000000-0000-4000-8000-000000000001','root_founder','active',now()-interval '1 day',null),
 ('10000000-0000-4000-8000-000000000002','co_owner','active',null,null),
 ('10000000-0000-4000-8000-000000000005','root_founder','active',now()+interval '1 year',null),
 ('10000000-0000-4000-8000-000000000006','root_founder','revoked',null,null),
 ('10000000-0000-4000-8000-000000000007','root_founder','active',null,now()-interval '1 day');
insert into private.admin_roles values('10000000-0000-4000-8000-000000000004','owner',true);
-- Reproduce Stage's older permissive helper; the new web boundary must still
-- deny a future Root assignment and disabled role definition.
create function private.is_founder(actor uuid) returns boolean language sql stable as $$
 select exists(select 1 from private.role_assignments a where a.user_id=actor and a.role_key='root_founder'
  and a.status in ('active','temporary') and(a.expires_at is null or a.expires_at>now()))
 or exists(select 1 from private.admin_roles a where a.user_id=actor and a.role='owner' and a.protected)
$$;
create table public.feature_flags(key text primary key,enabled boolean not null,config jsonb not null,updated_at timestamptz not null,updated_by uuid);
create table public.audit_log(id bigint generated always as identity,actor_id uuid,action text not null,target_type text not null,target_id text,before_data jsonb,after_data jsonb,metadata jsonb not null default '{}',created_at timestamptz not null default now());
insert into public.feature_flags values
 ('room_rocket',true,'{"levels":[10,20,30,40,50],"nested":{"keep":"exact"}}','2030-01-01',null),
 ('lucky_gifts',true,'{"rates":[10,20],"label":"keep"}','2026-12-01',null),
 ('payments_live',false,'{"never":"modify"}','2026-12-01',null);
create function public.owner_set_runtime_flag(p_key text,p_enabled boolean,p_config jsonb default '{}',p_notify boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.feature_flags%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 if p_notify then raise exception 'TEST_UNEXPECTED_NOTIFICATION';end if;
 update public.feature_flags set enabled=p_enabled,config=config||p_config,updated_at=now(),updated_by=auth.uid() where key=p_key returning * into r;
 if current_setting('test.corrupt_config',true)='true' then
  update public.feature_flags set config=config||'{"unexpected":true}'::jsonb where key=p_key returning * into r;
 end if;
 insert into public.audit_log(actor_id,action,target_type,target_id) values(auth.uid(),'runtime_flag.update','feature_flag',p_key);
 return jsonb_build_object('key',r.key,'enabled',r.enabled,'config',r.config,'updated_at',r.updated_at);
end$$;
create function private.test_corrupt_runtime() returns trigger language plpgsql as $$begin
 if current_setting('test.corrupt_config',true)='true' then new.config:=new.config||'{"unexpected":true}'::jsonb;end if;return new;
end$$;
create trigger test_corrupt_runtime before update of enabled on public.feature_flags for each row execute function private.test_corrupt_runtime();
\i tests/runtime-rocket-policy-fixture.sql
\i backend/web-runtime-controls.sql
create temp table checks(label text);
create function pg_temp.assert(ok boolean,label text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'FAIL: %',label;end if;insert into checks values(label);end$$;
create function pg_temp.denied(statement text,code text,label text) returns void language plpgsql as $$
declare actual text;begin begin execute statement;exception when others then get stacked diagnostics actual=returned_sqlstate;end;
 perform pg_temp.assert(actual is not distinct from code,label);end$$;
select pg_temp.assert(not has_function_privilege('anon','public.owner_load_web_runtime_controls_v1()','execute'),'anon load denied');
select pg_temp.assert(not has_function_privilege('anon','public.owner_save_web_runtime_control_v1(text,boolean,timestamptz,text)','execute'),'anon save denied');
select pg_temp.assert(not has_function_privilege('authenticated','private.assert_web_runtime_founder_v1()','execute'),'private authority helper is not a direct user API');
select pg_temp.assert(has_function_privilege('authenticated','public.owner_load_web_runtime_controls_v1()','execute'),'authenticated entry still delegates Founder checks');
select pg_temp.denied($q$select public.owner_load_web_runtime_controls_v1()$q$,'42501','missing actor denied');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',false,'2030-01-01','Valid audit reason')$q$,'42501','missing actor write denied');
do $$declare actor text;begin
 foreach actor in array array['10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000007'] loop
  perform set_config('test.actor',actor,false);
  perform pg_temp.denied('select public.owner_load_web_runtime_controls_v1()','42501','non-Root/future/revoked/expired load denied: '||actor);
  perform pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',false,'2030-01-01','Valid audit reason')$q$,'42501','non-Root/future/revoked/expired save denied: '||actor);
 end loop;
end$$;
select set_config('test.actor','10000000-0000-4000-8000-000000000001',false);
update private.role_definitions set active=false where role_key='root_founder';
select pg_temp.denied($q$select public.owner_load_web_runtime_controls_v1()$q$,'42501','disabled Root definition denied despite permissive legacy helper');
update private.role_definitions set active=true where role_key='root_founder';
select set_config('test.jwt','{"is_anonymous":true}',false);
select pg_temp.denied($q$select public.owner_load_web_runtime_controls_v1()$q$,'42501','anonymous identity denied');
select set_config('test.jwt','{}',false);
select set_config('test.actor','10000000-0000-4000-8000-000000000004',false);
select pg_temp.assert(jsonb_array_length(public.owner_load_web_runtime_controls_v1())=2,'existing protected Owner fallback remains authorized');
select set_config('test.actor','10000000-0000-4000-8000-000000000001',false);
select pg_temp.assert(jsonb_array_length(public.owner_load_web_runtime_controls_v1())=2,'read exposes only the two allowed switches');
select pg_temp.assert((select bool_and(jsonb_typeof(r->'revision')='string' and not (r?'config')) from jsonb_array_elements(public.owner_load_web_runtime_controls_v1())r),'read hides configs and serializes exact server revisions');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('payments_live',true,'2026-12-01','Valid audit reason')$q$,'22023','monetary key rejected');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1(null,false,'2030-01-01','Valid audit reason')$q$,'22023','null key rejected');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',null,'2030-01-01','Valid audit reason')$q$,'22023','null state rejected');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',false,null,'Valid audit reason')$q$,'22023','missing revision rejected');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',false,'infinity','Valid audit reason')$q$,'22023','non-finite revision rejected before any mutation');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',false,'2030-01-01','short')$q$,'22023','missing usable audit reason rejected');
update public.feature_flags set key='missing_rocket_fixture' where key='room_rocket';
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',false,'2030-01-01','Valid audit reason')$q$,'22023','missing switch cannot be invented by a save');
update public.feature_flags set key='room_rocket' where key='missing_rocket_fixture';
select pg_temp.assert((select config is distinct from config||private.rocket_policy(config) from public.feature_flags where key='room_rocket'),'fixture covers legacy normalization that would alter stored config');
select pg_temp.assert(not exists(select 1 from public.audit_log),'all prior rejections wrote no audit or feature changes');
create temp table initial_flags as select * from public.feature_flags;
select public.owner_save_web_runtime_control_v1('room_rocket',false,'2030-01-01','Temporarily pause Rocket');
select pg_temp.assert((select not enabled and updated_at>'2030-01-01'::timestamptz from public.feature_flags where key='room_rocket'),'successful change advances even a future revision');
select pg_temp.assert((select config=(select config from initial_flags where key='room_rocket') and updated_by='10000000-0000-4000-8000-000000000001'::uuid from public.feature_flags where key='room_rocket'),'nested config preserved exactly and actor attributed');
select pg_temp.assert(not exists(select 1 from public.feature_flags f join initial_flags i using(key) where key<>'room_rocket' and to_jsonb(f)<>to_jsonb(i)),'other flags including payment and Lucky remain exact');
select pg_temp.assert((select count(*)=1 from public.audit_log where action='runtime_flag.web_control' and metadata->>'reason'='Temporarily pause Rocket'),'one reasoned web audit without invoking legacy config mutator');
select pg_temp.denied($q$select public.owner_save_web_runtime_control_v1('room_rocket',true,'2030-01-01','Stale screen change')$q$,'40001','stale screen cannot overwrite');
do $$declare before_row public.feature_flags%rowtype;audits bigint;returned jsonb;begin
 select * into before_row from public.feature_flags where key='room_rocket';select count(*) into audits from public.audit_log;
 returned:=public.owner_save_web_runtime_control_v1('room_rocket',false,before_row.updated_at,'Verified unchanged switch');
 perform pg_temp.assert(returned->>'revision'=(to_jsonb(before_row.updated_at)#>>'{}'),'no-op returns unchanged exact revision');
 perform pg_temp.assert((select count(*)=audits from public.audit_log),'no-op creates no duplicate audit');
 perform set_config('test.corrupt_config','true',false);
 perform pg_temp.denied(format('select public.owner_save_web_runtime_control_v1(''room_rocket'',true,%L,''Config mutation must rollback'')',before_row.updated_at),'22000','unexpected trigger config mutation rolls back');
 perform set_config('test.corrupt_config','false',false);
 perform pg_temp.assert((select to_jsonb(f)=to_jsonb(before_row) from public.feature_flags f where key='room_rocket'),'unverified trigger mutation leaves whole flag exact');
 perform pg_temp.assert((select count(*)=audits from public.audit_log),'failed verification adds no partial audit');
end$$;
alter table public.audit_log add constraint test_audit_failure check(metadata->>'reason' is distinct from 'Simulated audit failure');
do $$declare before_row public.feature_flags%rowtype;audits bigint;begin
 select * into before_row from public.feature_flags where key='room_rocket';select count(*) into audits from public.audit_log;
 perform pg_temp.denied(format('select public.owner_save_web_runtime_control_v1(''room_rocket'',true,%L,''Simulated audit failure'')',before_row.updated_at),'23514','web audit failure rolls back entire mutation');
 perform pg_temp.assert((select to_jsonb(f)=to_jsonb(before_row) from public.feature_flags f where key='room_rocket'),'audit failure preserves enabled config actor and revision');
 perform pg_temp.assert((select count(*)=audits from public.audit_log),'audit failure leaves no partial audit');
end$$;
select 'RUNTIME_CONTROLS_CONTRACT_PASS' result,count(*) checks from checks;
