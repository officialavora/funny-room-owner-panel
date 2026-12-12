CREATE OR REPLACE FUNCTION public.report_content_for_actor_v1(p_target_type text, p_target_id text, p_reason text, p_details text, p_expected_actor uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE actor uuid:=auth.uid();
BEGIN
 IF p_expected_actor IS NULL OR actor IS DISTINCT FROM p_expected_actor THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='REPORT_ACTOR_MISMATCH';
 END IF;
 RETURN public.report_content(p_target_type,p_target_id,p_reason,p_details);
END;
$function$
;
revoke all on function public.report_content_for_actor_v1(text,text,text,text,uuid) from public,anon;
grant execute on function public.report_content_for_actor_v1(text,text,text,text,uuid) to authenticated;
notify pgrst,'reload schema';

