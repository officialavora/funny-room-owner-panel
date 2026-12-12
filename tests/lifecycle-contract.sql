\set ON_ERROR_STOP on
do $$begin if current_database()<>'lifecycle_contract_test' then raise exception 'DISPOSABLE_DATABASE_REQUIRED';end if;end$$;
create schema auth;create schema private;create schema extensions;
create extension pgcrypto with schema extensions;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
create function private.is_founder(actor uuid) returns boolean language sql stable as $$select actor='10000000-0000-4000-8000-000000000001'::uuid$$;
create function private.owner_operation_target_is_protected(kind text,id text) returns boolean language sql stable as $$select coalesce(current_setting('test.protected',true),'false')='true'$$;
create type public.account_status as enum ('active','suspended');
create table private.owner_operations(id uuid primary key,actor_id uuid,status text,expires_at timestamptz,result jsonb,after_snapshot jsonb,preview_only boolean,completed_at timestamptz,reason text);
create table private.owner_entity_lifecycle_records(operation_id uuid primary key,entity_type text,entity_id text,action text,prior_owner_id uuid,target_owner_id uuid,before_state jsonb,after_state jsonb,executed_at timestamptz);
create table public.profiles(id uuid primary key,public_id bigint,status public.account_status);
create table public.rooms(id uuid primary key,public_id bigint,owner_id uuid,is_live boolean,is_locked boolean,updated_at timestamptz);
create table public.room_members(room_id uuid,left_at timestamptz);
create table public.room_rocket_rounds(id uuid primary key,room_id uuid);
create table public.room_rocket_rewards(round_id uuid);
create table private.settlement_requests(user_id uuid,status text);
create table public.organizations(id uuid primary key,owner_id uuid,status public.account_status,updated_at timestamptz);
create table public.organization_members(organization_id uuid,user_id uuid,role text,primary key(organization_id,user_id));
create table public.audit_log(actor_id uuid,action text,target_type text,target_id text,before_data jsonb,after_data jsonb,metadata jsonb);
create function private.owner_operation_transition(op uuid,old text[],next text) returns void language sql as $$update private.owner_operations set status=next where id=op and status=any(old)$$;
create function public.fixture_seed(kind text default 'room',act text default 'archive') returns text language plpgsql as $$
declare snapshot jsonb;h text;begin
 truncate private.owner_operations,private.owner_entity_lifecycle_records,public.profiles,public.rooms,public.organizations,public.organization_members,public.audit_log,public.room_members,public.room_rocket_rewards,public.room_rocket_rounds,private.settlement_requests;
 perform set_config('test.actor','10000000-0000-4000-8000-000000000001',false);perform set_config('test.protected','false',false);
 insert into public.profiles values('20000000-0000-4000-8000-000000000001',2001,'active'),('20000000-0000-4000-8000-000000000002',2002,'active');
 if kind='room' then
 insert into public.rooms values('30000000-0000-4000-8000-000000000001',3001,'20000000-0000-4000-8000-000000000001',true,false,'2026-01-01');
 select jsonb_build_object('entity',to_jsonb(r),'member_count',0,'reward_count',0,'owner_pending_settlements',0) into snapshot from public.rooms r;
 else
 insert into public.organizations values('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','active','2026-01-01');
 select jsonb_build_object('entity',to_jsonb(o),'members','[]'::jsonb,'member_count',0,'owner_pending_settlements',0) into snapshot from public.organizations o;
 end if;
 insert into private.owner_operations values('40000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','prepared',now()+interval '15 minutes','{}',snapshot,true,null,'Synthetic CI reason');
 insert into private.owner_entity_lifecycle_records values('40000000-0000-4000-8000-000000000001',kind,case when kind='room' then '3001' else '30000000-0000-4000-8000-000000000001' end,act,'20000000-0000-4000-8000-000000000001',case when act='transfer' then '20000000-0000-4000-8000-000000000002'::uuid else null end,snapshot,null,null);
 h:=encode(extensions.digest(convert_to(snapshot::text,'UTF8'),'sha256'),'hex');return h;
end$$;
create function public.fixture_confirmation() returns text language sql as $$select 'ENTITY '||upper(action)||' '||entity_id||' '||operation_id::text from private.owner_entity_lifecycle_records$$;
create function public.check_execute(label text,h text,c text,expected text) returns void language plpgsql as $$
declare got text:='OK';r jsonb;begin
 begin r:=public.owner_execute_entity_lifecycle('40000000-0000-4000-8000-000000000001',h,c);exception when others then get stacked diagnostics got=returned_sqlstate;end;
 if got is distinct from expected then raise exception '%: expected %, got %',label,expected,got;end if;
 if expected<>'OK' and (exists(select 1 from public.audit_log) or exists(select 1 from private.owner_operations where status='completed')) then raise exception '%: rejection leaked writes',label;end if;
 raise notice 'PASS % (%)',label,got;
end$$;
-- Actual recovered function: demonstrate NULL inputs bypassed its comparisons.
\ir lifecycle-execute-legacy-fixture.sql
select fixture_seed() as h \gset
select check_execute('legacy NULL confirmation accepted',:'h',null,'OK');
select fixture_seed() as h \gset
select check_execute('legacy NULL hash accepted',null,fixture_confirmation(),'OK');
select fixture_seed() as h \gset
select check_execute('legacy both NULL accepted',null,null,'OK');
-- Qualified replacement, tested against the same synthetic rows and function body.
\ir ../backend/entity-lifecycle-null-guards.sql
select fixture_seed() as h \gset
select check_execute('missing confirmation rejected',:'h',null,'22023');
select fixture_seed() as h \gset
select check_execute('missing hash rejected',null,fixture_confirmation(),'40001');
select fixture_seed() as h \gset
select check_execute('both missing rejected',null,null,'22023');
select fixture_seed() as h \gset
select check_execute('empty confirmation rejected',:'h','','22023');
select fixture_seed() as h \gset
select check_execute('wrong confirmation rejected',:'h','wrong','22023');
select fixture_seed() as h \gset
select check_execute('wrong hash rejected',repeat('0',64),fixture_confirmation(),'40001');
select fixture_seed() as h \gset
select check_execute('empty hash rejected','',fixture_confirmation(),'40001');
select fixture_seed() as h \gset
update public.rooms set is_locked=true;
select check_execute('changed room snapshot rejected',:'h',fixture_confirmation(),'40001');
select fixture_seed() as h \gset
update private.owner_entity_lifecycle_records set before_state=null;
select check_execute('missing saved snapshot rejected',:'h',fixture_confirmation(),'40001');
select fixture_seed() as h \gset
delete from public.rooms;
select check_execute('deleted room rejected',:'h',fixture_confirmation(),'40001');
select fixture_seed() as h \gset
select set_config('test.actor','',false);
select check_execute('anonymous rejected',:'h',fixture_confirmation(),'42501');
select fixture_seed() as h \gset
select set_config('test.actor','10000000-0000-4000-8000-000000000002',false);
select check_execute('non Founder rejected',:'h',fixture_confirmation(),'42501');
select fixture_seed() as h \gset
update private.owner_operations set actor_id='10000000-0000-4000-8000-000000000002';
select check_execute('different operation actor rejected',:'h',fixture_confirmation(),'42501');
select fixture_seed() as h \gset
update private.owner_operations set expires_at=now()-interval '1 second';
select check_execute('expired operation rejected',:'h',fixture_confirmation(),'55000');
select fixture_seed() as h \gset
update private.owner_operations set status='cancelled';
select check_execute('cancelled operation rejected',:'h',fixture_confirmation(),'42501');
select fixture_seed() as h \gset
select set_config('test.protected','true',false);
select check_execute('protected target rejected',:'h',fixture_confirmation(),'42501');
select fixture_seed() as h \gset
select check_execute('valid room archive preserved',:'h',fixture_confirmation(),'OK');
do $$begin if not exists(select 1 from rooms where not is_live and is_locked) or (select count(*) from audit_log)<>1 then raise exception 'archive or audit missing';end if;end$$;
select check_execute('completed replay remains idempotent',null,null,'OK');
do $$begin if (select count(*) from audit_log)<>1 then raise exception 'replay added audit';end if;end$$;
select fixture_seed('family') as h \gset
select check_execute('family NULL confirmation rejected',:'h',null,'22023');
select fixture_seed('family') as h \gset
select check_execute('family NULL hash rejected',null,fixture_confirmation(),'40001');
select fixture_seed('family') as h \gset
delete from public.organizations;
select check_execute('deleted family rejected',:'h',fixture_confirmation(),'40001');
select fixture_seed('agency') as h \gset
select check_execute('valid agency archive preserved',:'h',fixture_confirmation(),'OK');
select fixture_seed('room','transfer') as h \gset
select check_execute('valid room transfer preserved',:'h',fixture_confirmation(),'OK');
do $$begin if not exists(select 1 from rooms where owner_id='20000000-0000-4000-8000-000000000002') then raise exception 'room transfer missing';end if;end$$;
select fixture_seed('agency','transfer') as h \gset
select check_execute('valid agency transfer preserved',:'h',fixture_confirmation(),'OK');
do $$begin if not exists(select 1 from organization_members where user_id='20000000-0000-4000-8000-000000000002' and role='owner') then raise exception 'agency transfer missing';end if;end$$;
select fixture_seed('room','restore') as h \gset
select check_execute('valid room restore preserved',:'h',fixture_confirmation(),'OK');
select fixture_seed('family','restore') as h \gset
select check_execute('valid family restore preserved',:'h',fixture_confirmation(),'OK');
-- Audit failure must roll back actual entity and operation mutations.
select fixture_seed() as h \gset
create function public.fail_fixture_audit() returns trigger language plpgsql as $$begin raise exception using errcode='P0001',message='synthetic audit failure';end$$;
create trigger fixture_audit_failure before insert on audit_log for each row execute function fail_fixture_audit();
select check_execute('audit failure rolls back',:'h',fixture_confirmation(),'P0001');
do $$begin if not exists(select 1 from rooms where is_live and not is_locked) then raise exception 'audit failure leaked room mutation';end if;end$$;
\echo Lifecycle contract PASS: 3 legacy reproductions and 27 replacement cases, disposable data only.
