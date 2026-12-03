-- User confirmed: every Riyadh day, one hour of server-observed presence in own room.
CREATE TABLE private.task_access_policy_v1 (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),enabled boolean NOT NULL DEFAULT true,
 required_seconds integer NOT NULL DEFAULT 3600 CHECK(required_seconds BETWEEN 60 AND 31536000 AND required_seconds%60=0),
 room_scope text NOT NULL DEFAULT 'own' CHECK(room_scope IN ('own','other','any')),
 period text NOT NULL DEFAULT 'daily' CHECK(period IN ('daily','once')),
 revision bigint NOT NULL DEFAULT 1,updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(period<>'daily' OR required_seconds<=86400)
);
INSERT INTO private.task_access_policy_v1(singleton) VALUES(true);
ALTER TABLE private.task_access_policy_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_access_policy_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_gate_status_v1(u uuid,enabled boolean,seconds integer,room_scope text,period text) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE start_at timestamptz;elapsed bigint:=0;
BEGIN
 IF enabled THEN
  SELECT greatest(created_at,CASE WHEN period='daily' THEN date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' ELSE created_at END) INTO start_at FROM public.profiles WHERE id=u;
  elapsed:=private.task_rtc_scoped_seconds_v1(u,start_at,now(),false,false,room_scope,true);
 END IF;
 RETURN jsonb_build_object('enabled',enabled,'unlocked',NOT enabled OR elapsed>=seconds,'elapsed_seconds',elapsed,'required_seconds',seconds,'room_scope',room_scope,'period',period,'timezone','Asia/Riyadh');
END $$;
CREATE FUNCTION private.task_global_access_v1(u uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT private.task_gate_status_v1(u,enabled,required_seconds,room_scope,period) FROM private.task_access_policy_v1
$$;
CREATE FUNCTION private.task_definition_access_v1(t private.task_definitions_v1,u uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT private.task_gate_status_v1(u,t.gate_enabled,t.gate_seconds,t.gate_room_scope,t.gate_period)
$$;
CREATE FUNCTION private.task_assert_access_v1(u uuid,t private.task_definitions_v1) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT coalesce((private.task_global_access_v1(u)->>'unlocked')::boolean,false) THEN RAISE EXCEPTION 'DAILY_ROOM_TIME_REQUIRED';END IF;
 IF NOT coalesce((private.task_definition_access_v1(t,u)->>'unlocked')::boolean,false) THEN RAISE EXCEPTION 'TASK_ROOM_TIME_REQUIRED';END IF;
END $$;
REVOKE ALL ON FUNCTION private.task_gate_status_v1(uuid,boolean,integer,text,text),private.task_global_access_v1(uuid),private.task_definition_access_v1(private.task_definitions_v1,uuid),private.task_assert_access_v1(uuid,private.task_definitions_v1) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.load_task_access_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 RETURN jsonb_build_object('actor_id',a,'access',private.task_global_access_v1(a));
END $$;
CREATE FUNCTION public.owner_task_access_policy_v1(p_revision bigint DEFAULT NULL,p_payload jsonb DEFAULT NULL,p_reason text DEFAULT NULL) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();p private.task_access_policy_v1;k text;previous jsonb;
BEGIN
 IF a IS NULL OR NOT private.is_founder(a) THEN RAISE EXCEPTION USING errcode='42501',message='FOUNDER_REQUIRED';END IF;
 SELECT * INTO p FROM private.task_access_policy_v1 FOR UPDATE;previous:=to_jsonb(p);
 IF p_payload IS NOT NULL THEN
  IF p.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING errcode='40001',message='ACCESS_POLICY_CHANGED_REFRESH';END IF;
  IF length(btrim(coalesce(p_reason,'')))<5 OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'REASON_AND_PAYLOAD_REQUIRED';END IF;
  FOR k IN SELECT jsonb_object_keys(p_payload) LOOP IF k NOT IN ('enabled','required_seconds','room_scope','period') THEN RAISE EXCEPTION 'UNKNOWN_ACCESS_FIELD';END IF;END LOOP;
  IF jsonb_typeof(p_payload->'enabled') IS DISTINCT FROM 'boolean' OR coalesce(p_payload->>'required_seconds','') !~ '^[0-9]+$' OR (p_payload->>'required_seconds')::bigint NOT BETWEEN 60 AND 31536000 OR (p_payload->>'required_seconds')::bigint%60<>0 OR coalesce(p_payload->>'room_scope','') NOT IN ('own','other','any') OR coalesce(p_payload->>'period','') NOT IN ('daily','once') OR p_payload->>'period'='daily' AND (p_payload->>'required_seconds')::bigint>86400 THEN RAISE EXCEPTION 'ACCESS_POLICY_INVALID';END IF;
  UPDATE private.task_access_policy_v1 SET enabled=(p_payload->>'enabled')::boolean,required_seconds=(p_payload->>'required_seconds')::integer,room_scope=p_payload->>'room_scope',period=p_payload->>'period',revision=revision+1,updated_at=now() RETURNING * INTO p;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'tasks.access_policy_changed','task_access','global',jsonb_build_object('reason',p_reason,'before',previous,'after',to_jsonb(p)));
 END IF;
 RETURN jsonb_build_object('actor_id',a,'policy',to_jsonb(p));
END $$;
REVOKE ALL ON FUNCTION public.load_task_access_v1(),public.owner_task_access_policy_v1(bigint,jsonb,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_task_access_v1(),public.owner_task_access_policy_v1(bigint,jsonb,text) TO authenticated;
