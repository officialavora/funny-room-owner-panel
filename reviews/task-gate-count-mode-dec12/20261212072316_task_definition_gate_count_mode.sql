-- Staging-only Task correction. No Live apply is authorized by this file.
-- Preserve the existing private wrapper identity, owner, ACL, security and scope.
DO $guard$
BEGIN
 IF md5(pg_get_functiondef('private.task_definition_access_v1(private.task_definitions_v1,uuid)'::regprocedure))<>'3a085a507c928aaa32a2bf604314560a' OR
    md5(pg_get_functiondef('private.task_gate_status_v1(uuid,boolean,integer,text,text)'::regprocedure))<>'c142ae9384603ac73700026167ad53a9' OR
    md5(pg_get_functiondef('private.task_gate_status_v1(uuid,boolean,integer,text,text,text)'::regprocedure))<>'6c4ea4fc14974976988d069de69ca2ea'
 THEN RAISE EXCEPTION 'TASK_GATE_BASELINE_CHANGED_REVIEW_REQUIRED';END IF;
END $guard$;
CREATE OR REPLACE FUNCTION private.task_definition_access_v1(t private.task_definitions_v1, u uuid)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
 SELECT private.task_gate_status_v1(u,t.gate_enabled,t.gate_seconds,t.gate_room_scope,t.gate_period,p.count_mode)
 FROM private.task_access_policy_v1 p
$function$;
