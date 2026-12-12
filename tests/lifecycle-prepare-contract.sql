\set ON_ERROR_STOP on
do $$begin if current_database()<>'lifecycle_prepare_contract_test' then raise exception 'DISPOSABLE_DATABASE_REQUIRED';end if;end$$;
create schema auth;create schema private;create schema extensions;create extension pgcrypto with schema extensions;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.actor',true),'')::uuid$$;
create function private.is_founder(actor uuid) returns boolean language sql stable as $$select actor in ('10000000-0000-4000-8000-000000000001'::uuid,'10000000-0000-4000-8000-000000000002'::uuid)$$;
create function private.owner_operation_target_is_protected(kind text,id text) returns boolean language sql stable as $$select id=coalesce(current_setting('test.protected_id',true),'none')$$;
create table public.profiles(id uuid primary key,public_id bigint,status text);
create table public.rooms(id uuid primary key,public_id bigint,owner_id uuid,is_live boolean,is_locked boolean,updated_at timestamptz);
create table public.room_members(room_id uuid,left_at timestamptz);
create table public.room_rocket_rounds(id uuid,room_id uuid);create table public.room_rocket_rewards(round_id uuid);
create table private.settlement_requests(user_id uuid,status text);
create table public.organizations(id uuid primary key,owner_id uuid,kind text,status text,updated_at timestamptz);
create table public.organization_members(organization_id uuid,user_id uuid,role text);
create table private.owner_operations(id uuid primary key default gen_random_uuid(),request_id uuid unique,actor_id uuid,operation_type text,scope_type text,reason text,preview_only boolean,status text,target_count integer,reversible boolean,expires_at timestamptz,before_snapshot jsonb,after_snapshot jsonb,result jsonb,created_at timestamptz default now(),completed_at timestamptz);
create table private.owner_entity_lifecycle_records(operation_id uuid primary key,entity_type text,entity_id text,action text,prior_owner_id uuid,target_owner_id uuid,before_state jsonb,after_state jsonb,snapshot_hash text,executed_at timestamptz);
create table public.audit_log(actor_id uuid,action text,target_type text,target_id text,before_data jsonb,after_data jsonb,metadata jsonb);
create function public.prepare_seed() returns void language plpgsql as $$begin
 truncate private.owner_operations,private.owner_entity_lifecycle_records,profiles,rooms,organizations,organization_members,audit_log,room_members,room_rocket_rounds,room_rocket_rewards,private.settlement_requests;
 perform set_config('test.actor','10000000-0000-4000-8000-000000000001',false);perform set_config('test.protected_id','none',false);
 insert into profiles values('20000000-0000-4000-8000-000000000001',2001,'active'),('20000000-0000-4000-8000-000000000002',2002,'active'),('20000000-0000-4000-8000-000000000003',2003,'active');
 insert into rooms values('30000000-0000-4000-8000-000000000001',3001,'20000000-0000-4000-8000-000000000001',true,false,'2026-01-01'),('30000000-0000-4000-8000-000000000002',3002,'20000000-0000-4000-8000-000000000001',true,false,'2026-01-01');
 insert into organizations values('40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','family','active','2026-01-01'),('40000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','agency','active','2026-01-01');
end$$;
create function public.business_hash() returns text language sql as $$select md5((select jsonb_agg(to_jsonb(r) order by id)::text from rooms r)||(select jsonb_agg(to_jsonb(o) order by id)::text from organizations o)||(select jsonb_agg(to_jsonb(p) order by id)::text from profiles p)||coalesce((select jsonb_agg(to_jsonb(m) order by user_id)::text from organization_members m),'[]'))$$;
create function public.check_prepare(label text,typ text default 'family',entity text default '40000000-0000-4000-8000-000000000001',act text default 'archive',target bigint default null,reason text default 'Synthetic test reason',req uuid default '50000000-0000-4000-8000-000000000001',expected text default 'OK') returns jsonb language plpgsql as $$
declare got text:='OK';reply jsonb;before_data text;ops bigint;audits bigint;begin
 before_data:=business_hash();select count(*) into ops from private.owner_operations;select count(*) into audits from audit_log;
 begin reply:=public.owner_prepare_entity_lifecycle(typ,entity,act,target,reason,req);exception when others then get stacked diagnostics got=returned_sqlstate;end;
 if got is distinct from expected then raise exception '% expected %, got %',label,expected,got;end if;
 if before_data is distinct from business_hash() then raise exception '% modified entity data during preview',label;end if;
 if expected<>'OK' and (ops<>(select count(*) from private.owner_operations) or audits<>(select count(*) from audit_log)) then raise exception '% rejection leaked operation/audit rows',label;end if;
 raise notice 'PASS % (%)',label,got;return reply;
end$$;
\ir lifecycle-prepare-legacy.sql
select prepare_seed();select check_prepare('legacy valid room fails ambiguous owner column','room','3001',expected=>'42702');
select prepare_seed();select check_prepare('legacy family first');select check_prepare('legacy request reused for different action',act=>'transfer',target=>2002);
select check_prepare('legacy request reused for different entity','agency','40000000-0000-4000-8000-000000000002');
select set_config('test.actor','10000000-0000-4000-8000-000000000002',false);select check_prepare('legacy request reused for different actor');
\ir ../backend/entity-lifecycle-prepare-binding.sql
select prepare_seed();select check_prepare('room archive preview repaired','room','3001');
select check_prepare('same room request replay','room','3001');
do $$begin if(select count(*) from private.owner_operations)<>1 or(select count(*) from audit_log)<>1 then raise exception 'replay duplicated operations/audit';end if;end$$;
select prepare_seed();select check_prepare('family archive preview');select check_prepare('family replay normalized reason',reason=>' Synthetic test reason ');
select check_prepare('different action conflicts',act=>'transfer',target=>2002,expected=>'22023');
select check_prepare('different entity conflicts','agency','40000000-0000-4000-8000-000000000002',expected=>'22023');
select check_prepare('different reason conflicts',reason=>'Another valid reason',expected=>'22023');
select set_config('test.actor','10000000-0000-4000-8000-000000000002',false);select check_prepare('different Founder actor conflicts',expected=>'22023');
select prepare_seed();select check_prepare('transfer preview',act=>'transfer',target=>2002);select check_prepare('different target owner conflicts',act=>'transfer',target=>2003,expected=>'22023');
select prepare_seed();select check_prepare('request first');update private.owner_operations set operation_type='another.operation';select check_prepare('different operation type conflicts',expected=>'22023');
select prepare_seed();select check_prepare('record first');delete from private.owner_entity_lifecycle_records;select check_prepare('missing lifecycle record conflicts',expected=>'22023');
select prepare_seed();select check_prepare('null type',typ=>null,expected=>'22023');
select prepare_seed();select check_prepare('null action',act=>null,expected=>'22023');
select prepare_seed();select check_prepare('null room ID','room',null,expected=>'22023');
select prepare_seed();select check_prepare('null organization ID',entity=>null,expected=>'22023');
select prepare_seed();select check_prepare('invalid type',typ=>'user',expected=>'22023');
select prepare_seed();select check_prepare('invalid action',act=>'delete',expected=>'22023');
select prepare_seed();select check_prepare('invalid room ID','room','abc',expected=>'22023');
select prepare_seed();select check_prepare('missing request ID',req=>null,expected=>'22023');
select prepare_seed();select check_prepare('short reason',reason=>'bad',expected=>'22023');
select prepare_seed();select set_config('test.actor','',false);select check_prepare('anonymous denied',expected=>'42501');
select prepare_seed();select set_config('test.actor','10000000-0000-4000-8000-000000000003',false);select check_prepare('non-Founder denied',expected=>'42501');
select prepare_seed();select set_config('test.protected_id','20000000-0000-4000-8000-000000000001',false);select check_prepare('protected owner denied',expected=>'42501');
select prepare_seed();select set_config('test.protected_id','2002',false);select check_prepare('protected target owner denied',act=>'transfer',target=>2002,expected=>'42501');
select prepare_seed();select check_prepare('missing new owner',act=>'transfer',expected=>'22023');
select prepare_seed();select check_prepare('same new owner',act=>'transfer',target=>2001,expected=>'22023');
select prepare_seed();select check_prepare('unknown new owner',act=>'transfer',target=>9999,expected=>'22023');
select prepare_seed();select check_prepare('unknown room','room','9999',expected=>'P0002');
select prepare_seed();select check_prepare('wrong organization kind','agency','40000000-0000-4000-8000-000000000001',expected=>'P0002');
select prepare_seed();select check_prepare('room transfer preview','room','3001','transfer',2002);
select prepare_seed();select check_prepare('agency archive preview','agency','40000000-0000-4000-8000-000000000002');
select prepare_seed();select check_prepare('orphan repair rejects active owner',act=>'orphan_repair',target=>2002,expected=>'55000');
select prepare_seed();update profiles set status='suspended' where public_id=2001;select check_prepare('orphan repair preview',act=>'orphan_repair',target=>2002);
select prepare_seed();select check_prepare('restore requires archive snapshot',act=>'restore',expected=>'55000');
select prepare_seed();select check_prepare('archive snapshot seed');update private.owner_entity_lifecycle_records set executed_at=now();select check_prepare('restore preview',act=>'restore',req=>'50000000-0000-4000-8000-000000000002');
select prepare_seed();create function fail_prepare_audit() returns trigger language plpgsql as $$begin raise exception using errcode='P0001',message='fixture audit failure';end$$;
create trigger fail_prepare_audit before insert on audit_log for each row execute function fail_prepare_audit();
select check_prepare('audit failure rolls back preview',expected=>'P0001');drop trigger fail_prepare_audit on audit_log;
select prepare_seed();
\echo Lifecycle prepare actual-function checks PASS; synthetic rows only.
