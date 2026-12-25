-- HELD STAGE ONLY metadata draft. Never applies to any request, reserve or settlement.
BEGIN;
DO $guard$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='staging' AND project_ref='supaxsiylqysvzutwjrw')
 OR (SELECT count(*) FROM private.usd_instant_global_host_environment_v1 WHERE singleton)<>1
 OR md5(pg_get_functiondef(to_regprocedure('private.assert_web_runtime_founder_v1()'))) IS DISTINCT FROM '39c254d1b39513ee250dd3d2e1e0e179'
 OR md5(pg_get_functiondef(to_regprocedure('private.assert_usd_request_window_v1(text,uuid,timestamp with time zone)'))) IS DISTINCT FROM '2ab78f1aa16a82e69c1986a8fae2c846'
 OR md5(pg_get_functiondef(to_regprocedure('public.owner_load_usd_request_window_v1(text)'))) IS DISTINCT FROM '23812cb07be08da01927d54e0c81306f'
 OR md5(pg_get_functiondef(to_regprocedure('public.owner_save_usd_request_window_v1(text,bigint,boolean,date,date,integer,integer,time without time zone,time without time zone,integer,text)'))) IS DISTINCT FROM '1b9ebe3ccf494795b0d2dfd9d514e05b'
 OR md5(pg_get_functiondef(to_regprocedure('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text)'))) IS DISTINCT FROM '05f04d401c7d44f9e2a42e46c97913e7'
 OR md5(pg_get_functiondef(to_regprocedure('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text,uuid)'))) IS DISTINCT FROM 'b7c7659fb97ab568c23b943c4db247d7'
 OR md5(pg_get_functiondef(to_regprocedure('public.owner_review_company_usd_withdrawal_v1(uuid,uuid,bigint,text,text,text,bigint,text,boolean)'))) IS DISTINCT FROM 'cda44315cfedfda19e14d22cc77ef7ce'
 OR (SELECT count(*) FROM private.usd_company_withdrawal_policy_v1 WHERE singleton AND revision=1 AND NOT request_enabled AND NOT request_admitted AND NOT settlement_enabled AND NOT settlement_admitted AND minimum_minor=10000 AND fee_bps=500)<>1
 OR (SELECT count(*) FROM private.usd_request_access_rule_v1 WHERE route='company_usd' AND revision=0 AND open_for_requests AND starts_on IS NULL AND ends_on IS NULL AND day_from IS NULL AND day_through IS NULL AND opens_at IS NULL AND closes_at IS NULL AND monthly_max IS NULL)<>1
 OR to_regclass('private.company_two_monthly_windows_draft_v1') IS NOT NULL OR to_regclass('private.company_two_monthly_windows_command_v1') IS NOT NULL
 OR to_regprocedure('private.company_two_monthly_windows_valid_v1(jsonb)') IS NOT NULL
 OR to_regprocedure('private.company_two_monthly_windows_at_v1(jsonb,timestamp with time zone)') IS NOT NULL
 OR to_regprocedure('private.require_stage_company_window_founder_v1()') IS NOT NULL
 OR to_regprocedure('public.owner_load_company_two_windows_draft_v1()') IS NOT NULL
 OR to_regprocedure('public.owner_save_company_two_windows_draft_v1(bigint,uuid,jsonb,text)') IS NOT NULL
 OR to_regprocedure('public.owner_preview_company_two_windows_draft_v1(bigint,timestamp with time zone)') IS NOT NULL
 THEN RAISE EXCEPTION 'EXACT_STAGE_COMPANY_WINDOWS_HELD_PREIMAGE_REQUIRED'; END IF;
END $guard$;

CREATE FUNCTION private.company_two_monthly_windows_valid_v1(p_config jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path TO ''
AS $body$
DECLARE w jsonb; i integer; a integer[]:=ARRAY[]::integer[]; b integer[]:=ARRAY[]::integer[]; n integer; s text; e text; mode text;
BEGIN
 IF p_config IS NULL THEN RETURN true;END IF;
 IF jsonb_typeof(p_config) IS DISTINCT FROM 'object' THEN RETURN false;END IF;
 IF NOT (p_config ?& ARRAY['short_month_rule','windows'])
  OR (SELECT count(*) FROM jsonb_object_keys(p_config))<>2 OR jsonb_typeof(p_config->'short_month_rule') IS DISTINCT FROM 'string'
  OR jsonb_typeof(p_config->'windows') IS DISTINCT FROM 'array' THEN RETURN false;END IF;
 IF jsonb_array_length(p_config->'windows')<>2 THEN RETURN false;END IF;
 mode:=p_config->>'short_month_rule';
 IF mode NOT IN ('reject_nonexistent','clamp_to_last_day') THEN RETURN false;END IF;
 FOR i IN 0..1 LOOP
  w:=p_config->'windows'->i;
  IF jsonb_typeof(w) IS DISTINCT FROM 'object' THEN RETURN false;END IF;
  IF NOT(w ?& ARRAY['day_from','day_through','opens_at','closes_at'])
   OR (SELECT count(*) FROM jsonb_object_keys(w))<>4 OR jsonb_typeof(w->'day_from') IS DISTINCT FROM 'number' OR jsonb_typeof(w->'day_through') IS DISTINCT FROM 'number'
   OR w->>'day_from' !~ '^([1-9]|[12][0-9]|3[01])$' OR w->>'day_through' !~ '^([1-9]|[12][0-9]|3[01])$' THEN RETURN false;END IF;
  a:=array_append(a,(w->>'day_from')::integer);b:=array_append(b,(w->>'day_through')::integer);
  IF a[i+1]>b[i+1] THEN RETURN false;END IF;
  IF mode='reject_nonexistent' AND b[i+1]>28 THEN RETURN false;END IF;
  s:=w->>'opens_at';e:=w->>'closes_at';
  IF s IS NULL OR e IS NULL THEN IF s IS NOT NULL OR e IS NOT NULL OR jsonb_typeof(w->'opens_at')<>'null' OR jsonb_typeof(w->'closes_at')<>'null' THEN RETURN false;END IF;
  ELSE
   IF jsonb_typeof(w->'opens_at')<>'string' OR jsonb_typeof(w->'closes_at')<>'string' OR s !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR e !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR s>=e THEN RETURN false;END IF;
  END IF;
 END LOOP;
 IF b[1]>=a[2] THEN RETURN false;END IF;
 -- Validate both distinct recurring windows in every real Gregorian month length.
 FOR n IN 28..31 LOOP
  IF least(a[1],n)>least(b[1],n) OR least(a[2],n)>least(b[2],n) OR least(b[1],n)>=least(a[2],n) THEN RETURN false;END IF;
 END LOOP;
 RETURN true;
END $body$;

CREATE FUNCTION private.company_two_monthly_windows_at_v1(p_config jsonb,p_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO ''
AS $body$
DECLARE local_at timestamp; days integer; d integer; i integer; w jsonb; matched integer:=NULL; a integer; b integer; s text;e text;
BEGIN
 IF p_at IS NULL OR NOT isfinite(p_at) OR NOT private.company_two_monthly_windows_valid_v1(p_config) THEN RAISE EXCEPTION 'Exact valid preview and timestamp required' USING ERRCODE='22023';END IF;
 local_at:=p_at AT TIME ZONE 'Asia/Riyadh';
 d:=extract(day FROM local_at)::integer;
 days:=extract(day FROM (date_trunc('month',local_at)+interval '1 month'-interval '1 day'))::integer;
 IF p_config IS NOT NULL THEN
  FOR i IN 0..1 LOOP
   w:=p_config->'windows'->i;a:=least((w->>'day_from')::integer,days);b:=least((w->>'day_through')::integer,days);
   s:=w->>'opens_at';e:=w->>'closes_at';
   IF d BETWEEN a AND b AND (s IS NULL OR (local_at::time>=s::time AND local_at::time<e::time)) THEN matched:=i+1;EXIT;END IF;
  END LOOP;
 END IF;
 RETURN jsonb_build_object('configured',p_config IS NOT NULL,'would_match',matched IS NOT NULL,'window_index',matched,'local_at',local_at,'month_days',days,'zone','Asia/Riyadh','applies_to_requests',false,'activates_withdrawals',false);
END $body$;

CREATE TABLE private.company_two_monthly_windows_draft_v1(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 revision bigint NOT NULL DEFAULT 1 CHECK(revision>=1),
 config jsonb CHECK(private.company_two_monthly_windows_valid_v1(config)),
 changed_at timestamptz,
 changed_by uuid,
 CHECK((changed_at IS NULL)=(changed_by IS NULL))
);
INSERT INTO private.company_two_monthly_windows_draft_v1(singleton,revision) VALUES(true,1);
CREATE TABLE private.company_two_monthly_windows_command_v1(
 request_id uuid PRIMARY KEY,
 actor_id uuid NOT NULL,
 session_id uuid NOT NULL,
 expected_revision bigint NOT NULL,
 payload jsonb NOT NULL,
 receipt jsonb NOT NULL,
 changed boolean NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE private.company_two_monthly_windows_draft_v1 ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.company_two_monthly_windows_command_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.company_two_monthly_windows_draft_v1,private.company_two_monthly_windows_command_v1 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION private.require_stage_company_window_founder_v1()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $body$
DECLARE a uuid; j jsonb:=auth.jwt(); sid text:=j->>'session_id';
BEGIN
 a:=private.assert_web_runtime_founder_v1();
 IF a IS NULL OR a IS DISTINCT FROM auth.uid()
 OR j->>'sub' IS DISTINCT FROM a::text OR j->>'iss' IS DISTINCT FROM 'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1'
 OR j->>'role' IS DISTINCT FROM 'authenticated' OR j->>'is_anonymous' IS DISTINCT FROM 'false'
 OR sid IS NULL OR sid !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
 OR j->>'exp' IS NULL OR j->>'exp' !~ '^[0-9]{1,12}$'
 OR NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='staging' AND project_ref='supaxsiylqysvzutwjrw')
 OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active')
 THEN RAISE EXCEPTION 'EXACT_STAGE_COMPANY_WINDOW_FOUNDER_REQUIRED' USING ERRCODE='42501'; END IF;
 IF to_timestamp((j->>'exp')::double precision)<=statement_timestamp()
 OR NOT EXISTS(SELECT 1 FROM auth.sessions WHERE id=sid::uuid AND user_id=a AND (not_after IS NULL OR not_after>statement_timestamp()))
 THEN RAISE EXCEPTION 'EXACT_STAGE_COMPANY_WINDOW_FOUNDER_REQUIRED' USING ERRCODE='42501';END IF;
 RETURN a;
END $body$;

CREATE FUNCTION public.owner_load_company_two_windows_draft_v1()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $body$
DECLARE d private.company_two_monthly_windows_draft_v1%rowtype; p private.usd_company_withdrawal_policy_v1%rowtype; r private.usd_request_access_rule_v1%rowtype;
BEGIN
 PERFORM private.require_stage_company_window_founder_v1();
 SELECT * INTO STRICT d FROM private.company_two_monthly_windows_draft_v1 WHERE singleton;
 SELECT * INTO STRICT p FROM private.usd_company_withdrawal_policy_v1 WHERE singleton;
 SELECT * INTO STRICT r FROM private.usd_request_access_rule_v1 WHERE route='company_usd';
 RETURN jsonb_build_object('schema',1,'environment','staging','route','company_usd','zone','Asia/Riyadh','revision',d.revision::text,'configured',d.config IS NOT NULL,'config',d.config,
 'applies_to_requests',false,'activates_withdrawals',false,'monthly_count_changed',false,'gate_changed',false,'moves_money',false,
 'current_policy',jsonb_build_object('revision',p.revision::text,'minimum_minor',p.minimum_minor::text,'fee_bps',p.fee_bps,'request_enabled',p.request_enabled,'request_admitted',p.request_admitted,'settlement_enabled',p.settlement_enabled,'settlement_admitted',p.settlement_admitted),
 'existing_single_rule',jsonb_build_object('revision',r.revision::text,'open_for_requests',r.open_for_requests,'starts_on',r.starts_on,'ends_on',r.ends_on,'day_from',r.day_from,'day_through',r.day_through,'opens_at',r.opens_at,'closes_at',r.closes_at,'monthly_max',r.monthly_max));
END $body$;

CREATE FUNCTION public.owner_preview_company_two_windows_draft_v1(p_expected_revision bigint,p_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $body$
DECLARE d jsonb;
BEGIN
 d:=public.owner_load_company_two_windows_draft_v1();
 IF p_expected_revision IS NULL OR (d->>'revision')::bigint<>p_expected_revision THEN RAISE EXCEPTION 'Stale draft revision' USING ERRCODE='40001';END IF;
 RETURN d||jsonb_build_object('preview',private.company_two_monthly_windows_at_v1(CASE WHEN d->'config'='null'::jsonb THEN NULL ELSE d->'config' END,p_at));
END $body$;

CREATE FUNCTION public.owner_save_company_two_windows_draft_v1(p_expected_revision bigint,p_request uuid,p_config jsonb,p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $body$
DECLARE a uuid; sid uuid; d private.company_two_monthly_windows_draft_v1%rowtype;c private.company_two_monthly_windows_command_v1%rowtype;
 payload jsonb; result jsonb; changed boolean;
BEGIN
 a:=private.require_stage_company_window_founder_v1();sid:=(auth.jwt()->>'session_id')::uuid;
 IF p_expected_revision IS NULL OR p_expected_revision<1 OR p_request IS NULL OR substring(p_request::text,15,1)<>'4'
 OR char_length(btrim(coalesce(p_reason,''))) NOT BETWEEN 8 AND 250 OR p_reason~'[[:cntrl:]]'
 OR NOT private.company_two_monthly_windows_valid_v1(p_config)
 THEN RAISE EXCEPTION 'Explicit revision, request ID, reason and valid two-window draft required' USING ERRCODE='22023';END IF;
 payload:=jsonb_build_object('expected_revision',p_expected_revision::text,'config',p_config,'reason',btrim(p_reason));
 SELECT * INTO STRICT d FROM private.company_two_monthly_windows_draft_v1 WHERE singleton FOR UPDATE;
 SELECT * INTO c FROM private.company_two_monthly_windows_command_v1 WHERE request_id=p_request;
 IF FOUND THEN
  IF c.actor_id IS DISTINCT FROM a OR c.session_id IS DISTINCT FROM sid OR c.payload IS DISTINCT FROM payload THEN RAISE EXCEPTION 'Request ID already used by another draft command or session' USING ERRCODE='22023';END IF;
  RETURN c.receipt;
 END IF;
 IF d.revision<>p_expected_revision THEN RAISE EXCEPTION 'Stale draft revision' USING ERRCODE='40001';END IF;
 changed:=d.config IS DISTINCT FROM p_config;
 IF changed THEN UPDATE private.company_two_monthly_windows_draft_v1 SET revision=revision+1,config=p_config,changed_at=clock_timestamp(),changed_by=a WHERE singleton RETURNING * INTO STRICT d;END IF;
 result:=public.owner_load_company_two_windows_draft_v1()||jsonb_build_object('draft_changed',changed,'request_id',p_request,'command_receipt',true,'requires_current_reload',true);
 IF (result->>'revision')::bigint IS DISTINCT FROM d.revision OR result->'config' IS DISTINCT FROM coalesce(d.config,'null'::jsonb) THEN RAISE EXCEPTION 'Draft receipt not current';END IF;
 INSERT INTO private.company_two_monthly_windows_command_v1(request_id,actor_id,session_id,expected_revision,payload,receipt,changed)
 VALUES(p_request,a,sid,p_expected_revision,payload,result,changed);
 RETURN result;
END $body$;
REVOKE ALL ON FUNCTION private.company_two_monthly_windows_valid_v1(jsonb),private.company_two_monthly_windows_at_v1(jsonb,timestamptz),private.require_stage_company_window_founder_v1() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.owner_load_company_two_windows_draft_v1(),public.owner_save_company_two_windows_draft_v1(bigint,uuid,jsonb,text),public.owner_preview_company_two_windows_draft_v1(bigint,timestamptz) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_company_two_windows_draft_v1(),public.owner_save_company_two_windows_draft_v1(bigint,uuid,jsonb,text),public.owner_preview_company_two_windows_draft_v1(bigint,timestamptz) TO authenticated;
DO $post$
BEGIN
 IF (SELECT count(*) FROM private.company_two_monthly_windows_draft_v1 WHERE singleton AND revision=1 AND config IS NULL AND changed_at IS NULL AND changed_by IS NULL)<>1
 OR EXISTS(SELECT 1 FROM private.company_two_monthly_windows_command_v1)
 OR EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='private' AND c.relname IN ('company_two_monthly_windows_draft_v1','company_two_monthly_windows_command_v1') AND NOT c.relrowsecurity)
 OR EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace CROSS JOIN unnest(ARRAY['anon','authenticated','service_role']) role CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) privilege WHERE n.nspname='private' AND c.relname IN ('company_two_monthly_windows_draft_v1','company_two_monthly_windows_command_v1') AND has_table_privilege(role,c.oid,privilege))
 OR EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE (n.nspname='private' AND p.proname IN ('company_two_monthly_windows_valid_v1','company_two_monthly_windows_at_v1','require_stage_company_window_founder_v1') AND (has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE') OR has_function_privilege('service_role',p.oid,'EXECUTE'))) OR (n.nspname='public' AND p.proname IN ('owner_load_company_two_windows_draft_v1','owner_save_company_two_windows_draft_v1','owner_preview_company_two_windows_draft_v1') AND (has_function_privilege('anon',p.oid,'EXECUTE') OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE') OR has_function_privilege('service_role',p.oid,'EXECUTE'))))
 OR md5(pg_get_functiondef(to_regprocedure('private.assert_usd_request_window_v1(text,uuid,timestamp with time zone)'))) IS DISTINCT FROM '2ab78f1aa16a82e69c1986a8fae2c846'
 OR md5(pg_get_functiondef(to_regprocedure('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text)'))) IS DISTINCT FROM '05f04d401c7d44f9e2a42e46c97913e7'
 OR md5(pg_get_functiondef(to_regprocedure('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text,uuid)'))) IS DISTINCT FROM 'b7c7659fb97ab568c23b943c4db247d7'
 OR md5(pg_get_functiondef(to_regprocedure('public.owner_review_company_usd_withdrawal_v1(uuid,uuid,bigint,text,text,text,bigint,text,boolean)'))) IS DISTINCT FROM 'cda44315cfedfda19e14d22cc77ef7ce'
 OR (SELECT count(*) FROM private.usd_company_withdrawal_policy_v1 WHERE singleton AND revision=1 AND NOT request_enabled AND NOT request_admitted AND NOT settlement_enabled AND NOT settlement_admitted AND minimum_minor=10000 AND fee_bps=500)<>1
 OR (SELECT count(*) FROM private.usd_request_access_rule_v1 WHERE route='company_usd' AND revision=0 AND open_for_requests AND starts_on IS NULL AND ends_on IS NULL AND day_from IS NULL AND day_through IS NULL AND opens_at IS NULL AND closes_at IS NULL AND monthly_max IS NULL)<>1
 THEN RAISE EXCEPTION 'STAGE_COMPANY_WINDOWS_HELD_POSTIMAGE_REQUIRED';END IF;
END $post$;
COMMIT;
