\set ON_ERROR_STOP on
-- Run only after the existing isolated runtime fixture. This transaction restores that fixture.
BEGIN;
DO $$BEGIN IF current_database()<>'runtime_controls_contract_test' THEN RAISE EXCEPTION 'DISPOSABLE_DATABASE_REQUIRED';END IF;END$$;
DO $$BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN;END IF;END$$;
\ir ../backend/popular-country-runtime-v2-dec13.sql
INSERT INTO public.feature_flags VALUES('popular_country_room_counts',false,'{"preserve":"exact"}','2030-01-01',null);
SELECT set_config('test.actor','10000000-0000-4000-8000-000000000001',true);
DO $test$ DECLARE before_flags jsonb;r jsonb;before_row public.feature_flags;audits bigint;BEGIN
 SELECT jsonb_agg(to_jsonb(f) ORDER BY key) INTO before_flags FROM public.feature_flags f WHERE key IN('room_rocket','lucky_gifts','payments_live');
 IF jsonb_array_length(public.owner_load_web_runtime_controls_v1())<>2 OR jsonb_array_length(public.owner_load_web_runtime_controls_v2())<>3 THEN RAISE EXCEPTION 'THREE_CONTROLS_REQUIRED';END IF;
 SELECT * INTO before_row FROM public.feature_flags WHERE key='popular_country_room_counts';
 r:=public.owner_save_web_runtime_control_v2(before_row.key,true,before_row.updated_at,'Qualified country count control');
 IF r->>'enabled'<>'true' OR (SELECT config FROM public.feature_flags WHERE key=before_row.key)<>before_row.config THEN RAISE EXCEPTION 'COUNT_CONFIG_CHANGED';END IF;
 IF (SELECT jsonb_agg(to_jsonb(f) ORDER BY key) FROM public.feature_flags f WHERE key IN('room_rocket','lucky_gifts','payments_live'))<>before_flags THEN RAISE EXCEPTION 'UNRELATED_CONTROLS_CHANGED';END IF;
 BEGIN PERFORM public.owner_save_web_runtime_control_v2(before_row.key,false,before_row.updated_at,'Reject stale country counts');RAISE EXCEPTION 'STALE_ACCEPTED';EXCEPTION WHEN serialization_failure THEN NULL;END;
 BEGIN PERFORM public.owner_save_web_runtime_control_v2('payments_live',true,before_row.updated_at,'Unrelated financial switch denied');RAISE EXCEPTION 'PAYMENT_KEY_ACCEPTED';EXCEPTION WHEN invalid_parameter_value THEN NULL;END;
 SELECT count(*) INTO audits FROM public.audit_log;
 IF public.owner_save_web_runtime_control_v2(before_row.key,true,(r->>'revision')::timestamptz,'No-op country count control')<>r OR (SELECT count(*) FROM public.audit_log)<>audits THEN RAISE EXCEPTION 'NOOP_CHANGED_STATE';END IF;
END $test$;
SELECT 'POPULAR_COUNTRY_RUNTIME_CONTRACT_PASS' result;
ROLLBACK;
