BEGIN;
CREATE SCHEMA private;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon;END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated;END IF;END $$;
CREATE TABLE public.profiles(id uuid PRIMARY KEY,created_at timestamptz NOT NULL);
CREATE TABLE private.task_definitions_v1(gate_enabled boolean,gate_seconds integer,gate_room_scope text,gate_period text);
CREATE TABLE private.task_access_policy_v1(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),count_mode text NOT NULL CHECK(count_mode IN ('unmuted','presence')));
CREATE TABLE private.fixture_rtc(scope text PRIMARY KEY,presence integer,unmuted integer);
INSERT INTO public.profiles VALUES('11111111-1111-4111-8111-111111111111','2026-01-01Z');
INSERT INTO private.task_access_policy_v1 VALUES(true,'unmuted');
INSERT INTO private.fixture_rtc VALUES('own',7200,3599),('other',3600,1800),('any',10800,5399);
CREATE FUNCTION private.task_rtc_scoped_seconds_v1(u uuid,p_start timestamptz,p_end timestamptz,p_mic boolean,p_continuous boolean,p_room_scope text,p_access_gate boolean) RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT CASE WHEN p_mic THEN unmuted ELSE presence END FROM private.fixture_rtc WHERE scope=p_room_scope $$;
CREATE TABLE public.fixture_checks(label text);
CREATE FUNCTION public.check_task_gate(ok boolean,label text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'Task gate check failed: %',label;END IF;INSERT INTO public.fixture_checks VALUES(label);END $$;
CREATE OR REPLACE FUNCTION private.task_gate_status_v1(u uuid, enabled boolean, seconds integer, room_scope text, period text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE start_at timestamptz;elapsed bigint:=0;
BEGIN
 IF enabled THEN
  SELECT greatest(created_at,CASE WHEN period='daily' THEN date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' ELSE created_at END) INTO start_at FROM public.profiles WHERE id=u;
  elapsed:=private.task_rtc_scoped_seconds_v1(u,start_at,now(),false,false,room_scope,true);
 END IF;
 RETURN jsonb_build_object('enabled',enabled,'unlocked',NOT enabled OR elapsed>=seconds,'elapsed_seconds',elapsed,'required_seconds',seconds,'room_scope',room_scope,'period',period,'timezone','Asia/Riyadh');
END $function$

;
CREATE OR REPLACE FUNCTION private.task_definition_access_v1(t private.task_definitions_v1, u uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 SELECT private.task_gate_status_v1(u,t.gate_enabled,t.gate_seconds,t.gate_room_scope,t.gate_period)
$function$

;
CREATE OR REPLACE FUNCTION private.task_gate_status_v1(u uuid, enabled boolean, seconds integer, room_scope text, period text, count_mode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE start_at timestamptz;elapsed bigint:=0;
BEGIN
 IF enabled THEN
  SELECT greatest(created_at,CASE WHEN period='daily' THEN date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' ELSE created_at END) INTO start_at FROM public.profiles WHERE id=u;
  elapsed:=private.task_rtc_scoped_seconds_v1(u,start_at,now(),count_mode='unmuted',false,room_scope,true);
 END IF;
 RETURN jsonb_build_object('enabled',enabled,'unlocked',NOT enabled OR elapsed>=seconds,'elapsed_seconds',elapsed,'required_seconds',seconds,'room_scope',room_scope,'period',period,'timezone','Asia/Riyadh','count_mode',count_mode);
END $function$
;
REVOKE ALL ON FUNCTION private.task_definition_access_v1(private.task_definitions_v1,uuid) FROM PUBLIC;
CREATE TABLE private.fixture_baseline AS SELECT oid::regprocedure::text sig,md5(pg_get_functiondef(oid)) def,proacl::text acl,proowner,proconfig FROM pg_proc WHERE oid IN('private.task_definition_access_v1(private.task_definitions_v1,uuid)'::regprocedure,'private.task_gate_status_v1(uuid,boolean,integer,text,text)'::regprocedure,'private.task_gate_status_v1(uuid,boolean,integer,text,text,text)'::regprocedure);
SELECT public.check_task_gate((private.task_definition_access_v1(ROW(true,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'legacy defect reproduced: presence unlocks with only3599 unmuted');

\ir ../reviews/task-gate-count-mode-dec12/20261212072316_task_definition_gate_count_mode.sql

SELECT public.check_task_gate(NOT(private.task_definition_access_v1(ROW(true,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'3599 unmuted stays locked');
SELECT public.check_task_gate(private.task_definition_access_v1(ROW(true,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'elapsed_seconds'='3599','presence7200 excluded');
SELECT public.check_task_gate(private.task_definition_access_v1(ROW(true,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'count_mode'='unmuted','inherits Owner count mode');
UPDATE private.fixture_rtc SET unmuted=3600 WHERE scope='own';
SELECT public.check_task_gate((private.task_definition_access_v1(ROW(true,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'3600 unmuted unlocks');
UPDATE private.fixture_rtc SET presence=90000,unmuted=0 WHERE scope='own';
SELECT public.check_task_gate(NOT(private.task_definition_access_v1(ROW(true,60,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'muted presence never grants time');
SELECT public.check_task_gate((private.task_definition_access_v1(ROW(false,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'additional gate OFF remains OFF');
SELECT public.check_task_gate(private.task_definition_access_v1(ROW(false,3600,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'elapsed_seconds'='0','OFF gate does not accrue time');
SELECT public.check_task_gate(NOT(private.task_definition_access_v1(ROW(true,3600,'other','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'other room1800 not presence3600');
SELECT public.check_task_gate((private.task_definition_access_v1(ROW(true,1800,'other','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'per-task30 minutes preserved');
SELECT public.check_task_gate(NOT(private.task_definition_access_v1(ROW(true,5400,'any','once')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'any room5399 below5400');
SELECT public.check_task_gate(private.task_definition_access_v1(ROW(true,5400,'any','once')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'period'='once','once period preserved');
SELECT public.check_task_gate(private.task_definition_access_v1(ROW(true,5400,'any','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'timezone'='Asia/Riyadh','Riyadh metadata preserved');
UPDATE private.task_access_policy_v1 SET count_mode='presence';
SELECT public.check_task_gate(private.task_definition_access_v1(ROW(true,60,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'elapsed_seconds'='90000','explicit Owner presence option still works');
UPDATE private.task_access_policy_v1 SET count_mode='unmuted';
SELECT public.check_task_gate(NOT(private.task_definition_access_v1(ROW(true,60,'own','daily')::private.task_definitions_v1,'11111111-1111-4111-8111-111111111111')->>'unlocked')::boolean,'Owner unmuted change applies to next read');
SELECT public.check_task_gate((SELECT bool_and(p.proacl::text IS NOT DISTINCT FROM b.acl AND p.proowner=b.proowner AND p.proconfig=b.proconfig) FROM private.fixture_baseline b JOIN pg_proc p ON p.oid=b.sig::regprocedure),'all owners ACL search paths unchanged');
SELECT public.check_task_gate((SELECT bool_and(md5(pg_get_functiondef(p.oid))=b.def) FROM private.fixture_baseline b JOIN pg_proc p ON p.oid=b.sig::regprocedure WHERE p.proname='task_gate_status_v1'),'both underlying gates unchanged');
SELECT public.check_task_gate(NOT has_function_privilege('anon','private.task_definition_access_v1(private.task_definitions_v1,uuid)','EXECUTE') AND NOT has_function_privilege('authenticated','private.task_definition_access_v1(private.task_definitions_v1,uuid)','EXECUTE'),'no direct client execute added');
SELECT count(*) AS checks FROM public.fixture_checks;
ROLLBACK;
