-- Each direct invitee can qualify once per earned-spin rule, across all task revisions.
CREATE TABLE private.task_invite_awards_v1 (
 inviter_id uuid NOT NULL REFERENCES public.profiles,invitee_id uuid NOT NULL REFERENCES public.profiles,
 metric text NOT NULL CHECK(metric IN ('invite-verified','invite-mic-minutes')),
 participation_id uuid NOT NULL UNIQUE REFERENCES private.task_participations_v1,
 PRIMARY KEY(inviter_id,invitee_id,metric),CHECK(inviter_id<>invitee_id)
);
ALTER TABLE private.task_invite_awards_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.task_invite_awards_v1 FROM PUBLIC,anon,authenticated;
CREATE FUNCTION private.task_invitee_qualified_v1(t private.task_definitions_v1,a uuid,b uuid) RETURNS boolean
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE joined timestamptz;confirmed timestamptz;stop_at timestamptz;
BEGIN
 IF t.metric NOT IN ('invite-verified','invite-mic-minutes') OR t.verification<>'automatic' OR t.target<>1 OR t.reward_kind<>'spin_token' THEN RETURN false;END IF;
 SELECT q.created_at,u.email_confirmed_at INTO joined,confirmed FROM public.referrals r JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active' JOIN auth.users u ON u.id=q.id
 WHERE r.inviter_id=a AND r.invitee_id=b AND a<>b AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours' AND r.created_at>=t.starts_at;
 IF NOT FOUND THEN RETURN false;END IF;
 stop_at:=least(now(),joined+interval '3 days',coalesce(t.ends_at,now()));
 IF t.metric='invite-verified' THEN RETURN confirmed BETWEEN joined AND stop_at;END IF;
 RETURN private.task_rtc_seconds_v1(b,greatest(joined,t.starts_at),stop_at,true,true)>=900;
END $$;
REVOKE ALL ON FUNCTION private.task_invitee_qualified_v1(private.task_definitions_v1,uuid,uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.load_my_invite_tasks_v1(p_offset integer DEFAULT 0) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=auth.uid();rows jsonb;access jsonb;
BEGIN
 IF a IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND status='active') THEN RAISE EXCEPTION USING errcode='42501',message='ACTIVE_ACCOUNT_REQUIRED';END IF;
 access:=private.task_global_access_v1(a);IF NOT (access->>'unlocked')::boolean THEN RETURN jsonb_build_object('actor_id',a,'access',access,'rows','[]'::jsonb);END IF;
 WITH task_gates AS MATERIALIZED (SELECT d.id,CASE WHEN d.gate_enabled THEN private.task_definition_access_v1(d,a) ELSE NULL END AS status FROM private.task_definitions_v1 d WHERE d.state='active' AND d.metric IN ('invite-verified','invite-mic-minutes'))
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]') INTO rows FROM (
 SELECT t.id::text||':'||q.id::text AS id,t.id AS task_id,q.id AS invitee_id,t.title||' · ID '||q.public_id::text AS title,t.description,t.category,1 AS target,t.cadence,t.verification,t.rules,t.ends_at,t.revision,
 coalesce(p.reward_snapshot->>'kind',t.reward_kind) AS reward_kind,coalesce((p.reward_snapshot->>'value')::bigint,t.reward_value) AS reward_value,t.reward_code,t.reward_days,tg.status AS task_access,
 CASE WHEN w.participation_id IS NOT NULL OR private.task_invitee_qualified_v1(t,a,q.id) THEN 1 ELSE 0 END AS progress,
 CASE WHEN w.participation_id IS NOT NULL THEN 'claimed' ELSE 'available' END AS state,
 CASE WHEN t.gate_enabled AND NOT (tg.status->>'unlocked')::boolean THEN 'Task room-time requirement incomplete' WHEN w.participation_id IS NULL AND now()>q.created_at+interval '3 days' AND NOT private.task_invitee_qualified_v1(t,a,q.id) THEN 'Qualification window ended' ELSE '' END AS blocking_reason
 FROM private.task_definitions_v1 t JOIN task_gates tg ON tg.id=t.id JOIN public.referrals r ON r.inviter_id=a JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active'
 LEFT JOIN private.task_invite_awards_v1 w ON w.inviter_id=a AND w.invitee_id=q.id AND w.metric=t.metric
 LEFT JOIN private.task_participations_v1 p ON p.id=w.participation_id
 WHERE t.metric IN ('invite-verified','invite-mic-minutes') AND t.state='active' AND t.starts_at<=now() AND (t.ends_at IS NULL OR t.ends_at>now())
 AND r.created_at>=t.starts_at AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours'
 ORDER BY r.created_at DESC,t.sort_order,t.id LIMIT 50 OFFSET greatest(0,p_offset)
 ) x;
 RETURN jsonb_build_object('actor_id',a,'rows',rows);
END $$;
CREATE FUNCTION public.claim_task_invite_reward_v1(p_task uuid,p_revision bigint,p_invitee uuid) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE result jsonb;
BEGIN
 IF p_invitee IS NULL THEN RAISE EXCEPTION 'INVITEE_REQUIRED';END IF;
 PERFORM set_config('funnyroom.task_invitee',p_invitee::text,true);
 result:=public.claim_task_reward_v1(p_task,p_revision);
 PERFORM set_config('funnyroom.task_invitee','',true);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.load_my_invite_tasks_v1(integer),public.claim_task_invite_reward_v1(uuid,bigint,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.load_my_invite_tasks_v1(integer),public.claim_task_invite_reward_v1(uuid,bigint,uuid) TO authenticated;
