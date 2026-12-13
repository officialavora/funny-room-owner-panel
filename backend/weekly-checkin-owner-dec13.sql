CREATE FUNCTION public.owner_load_weekly_checkin_policy_v1() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $fn$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();p private.weekly_checkin_policy_v1;legacy_enabled boolean;
BEGIN
 SELECT * INTO STRICT p FROM private.weekly_checkin_policy_v1 WHERE singleton;
 SELECT daily_enabled INTO legacy_enabled FROM private.daily_coin_grant_policy WHERE singleton;
 RETURN jsonb_build_object('actor_id',a,'enabled',p.enabled,'revision',p.revision,'activation_at',p.activation_at,'legacy_daily_enabled',coalesce(legacy_enabled,true),'schedule',jsonb_build_array(500,1000,2000,3000,4000,5000,10000),'timezone','Asia/Riyadh','claim_mode','manual','reset_on_missed',false);
END $fn$;
CREATE FUNCTION public.owner_save_weekly_checkin_policy_v1(p_enabled boolean,p_expected_revision uuid,p_reason text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();p private.weekly_checkin_policy_v1;before_row jsonb;legacy_enabled boolean;
BEGIN
 IF p_enabled IS NULL OR p_expected_revision IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'WEEKLY_POLICY_INVALID' USING ERRCODE='22023';END IF;
 SELECT daily_enabled INTO legacy_enabled FROM private.daily_coin_grant_policy WHERE singleton FOR SHARE;
 SELECT * INTO STRICT p FROM private.weekly_checkin_policy_v1 WHERE singleton FOR UPDATE;
 IF p.revision<>p_expected_revision THEN RAISE EXCEPTION 'WEEKLY_POLICY_CHANGED_REFRESH' USING ERRCODE='40001';END IF;
 IF p_enabled AND coalesce(legacy_enabled,true) THEN RAISE EXCEPTION 'LEGACY_DAILY_MUST_BE_OFF_FIRST' USING ERRCODE='22023';END IF;
 before_row:=to_jsonb(p);
 IF p.enabled IS DISTINCT FROM p_enabled THEN
 UPDATE private.weekly_checkin_policy_v1 SET enabled=p_enabled,activation_at=CASE WHEN p_enabled THEN coalesce(activation_at,clock_timestamp()) ELSE activation_at END,revision=gen_random_uuid() WHERE singleton;
 INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'weekly_checkin.policy','reward_policy','recurring_weekly_checkin_v1',jsonb_build_object('reason',btrim(p_reason),'before',before_row,'after',(SELECT to_jsonb(w) FROM private.weekly_checkin_policy_v1 w WHERE singleton)));
 END IF;
 RETURN public.owner_load_weekly_checkin_policy_v1();
END $fn$;
REVOKE ALL ON FUNCTION public.owner_load_weekly_checkin_policy_v1(),public.owner_save_weekly_checkin_policy_v1(boolean,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_weekly_checkin_policy_v1(),public.owner_save_weekly_checkin_policy_v1(boolean,uuid,text) TO authenticated;
NOTIFY pgrst,'reload schema';

