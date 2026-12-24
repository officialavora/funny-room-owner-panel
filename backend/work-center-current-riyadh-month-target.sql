-- Current calendar target projection only; no financial writes, no scheduler changes.
DO $guard$
DECLARE f_oid oid := 'public.load_my_active_salary_targets_v1()'::regprocedure;
 old_body text; old_def text; next_def text;
 old_clause constant text := 'from private.salary_records t where t.user_id=actor and t.role_key=r.role_key';
 new_clause constant text := 'from private.salary_records t where t.user_id=actor and t.role_key=r.role_key
    and t.period_key=to_char(now_at at time zone ''Asia/Riyadh'',''YYYY-MM'')';
BEGIN
 SELECT prosrc,pg_get_functiondef(oid) INTO STRICT old_body,old_def FROM pg_proc WHERE oid=f_oid;
 IF md5(old_body) NOT IN ('f3561d67752fbe79e0005c8cca0db625','7eaa43fbda6743dbbad9e1beba216fbf')
   OR (length(old_def)-length(replace(old_def,old_clause,''))) <> length(old_clause)
 THEN RAISE EXCEPTION 'ROLE_TARGET_CALENDAR_PREIMAGE_CHANGED';END IF;
 next_def:=replace(old_def,old_clause,new_clause);
 EXECUTE next_def;
 IF (SELECT prosrc FROM pg_proc WHERE oid=f_oid) IS DISTINCT FROM replace(old_body,old_clause,new_clause)
 THEN RAISE EXCEPTION 'ROLE_TARGET_CALENDAR_POSTIMAGE_CHANGED';END IF;
END
$guard$;
