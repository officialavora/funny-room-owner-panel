CREATE OR REPLACE FUNCTION public.owner_load_first_recharge_bundle_v4()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();c private.fr_bundle_program_v4;
BEGIN SELECT * INTO STRICT c FROM private.fr_bundle_program_v4 WHERE singleton;
 RETURN jsonb_build_object('schema_version',4,'actor_id',a,'revision',c.revision::text,'enabled',c.enabled,'draft_revision',c.draft_revision::text);
END $function$;
DROP FUNCTION private.fr_bundle_activation_readiness_v4();
