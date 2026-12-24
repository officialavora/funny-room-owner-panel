-- HELD Stage Founder score-preview source only; no live deployment, no payout, no leaderboard replacement.
BEGIN;
DO $guard$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='staging' AND project_ref='supaxsiylqysvzutwjrw')
 OR md5(pg_get_functiondef('public.load_rank_category(text,text,integer)'::regprocedure))<>'ddeaa515770b4c3ca53ee189fe85dab7'
 OR md5(pg_get_functiondef('private.ranking_period_bounds(text)'::regprocedure))<>'7c1e492b8ef82ada770a4b3504163c0e'
 OR md5(pg_get_functiondef('private.weekly_star_eligible_events_v3(uuid)'::regprocedure))<>'f24718639320dea117951504cbc48737'
 OR md5(pg_get_functiondef('public.owner_save_rank_reward_threshold_draft_v1(text,bigint,jsonb,integer,text,text,uuid)'::regprocedure))<>'33a9375d0503be7b54fcf6690aefe773'
 OR md5(pg_get_functiondef('private.valid_cp_reward_thresholds_v1(jsonb)'::regprocedure))<>'ad1abf5fe2049d45a815af194ad63411'
 OR md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure))<>'39c254d1b39513ee250dd3d2e1e0e179'
 OR to_regprocedure('private.rank_gift_score_preview_held_v1(text,timestamptz)') IS NOT NULL
 OR to_regprocedure('public.owner_preview_rank_gift_score_held_v1(text)') IS NOT NULL
 THEN RAISE EXCEPTION 'STAGE_RANK_SCORE_PREIMAGE_CHANGED';END IF;
END $guard$;
CREATE FUNCTION private.rank_gift_score_preview_held_v1(p_kind text,p_observed timestamptz)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE a uuid; sid text:=auth.jwt()->>'session_id'; program_key text; draft private.rank_reward_threshold_draft_revisions_v1%rowtype;
 utc_start timestamptz;utc_end timestamptz;riyadh_start timestamptz;riyadh_end timestamptz;
 preview jsonb;
BEGIN
 a:=private.assert_web_runtime_founder_v1();
 IF auth.jwt()->>'iss' IS DISTINCT FROM 'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1'
 OR auth.jwt()->>'is_anonymous' IS DISTINCT FROM 'false' OR auth.jwt()->>'role' IS DISTINCT FROM 'authenticated'
 OR sid IS NULL OR sid !~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
 THEN RAISE EXCEPTION 'EXACT_STAGE_FOUNDER_REQUIRED' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM auth.sessions x WHERE x.id=sid::uuid AND x.user_id=a AND (x.not_after IS NULL OR x.not_after>statement_timestamp()))
 THEN RAISE EXCEPTION 'ACTIVE_FOUNDER_SESSION_REQUIRED' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='staging' AND project_ref='supaxsiylqysvzutwjrw') THEN RAISE EXCEPTION 'STAGE_PREVIEW_ONLY';END IF;
 IF p_kind NOT IN('wealth','charm') OR p_kind IS NULL OR p_observed IS NULL OR NOT isfinite(p_observed) THEN RAISE EXCEPTION 'UNSUPPORTED_NONFINANCIAL_RANK_SCORE' USING ERRCODE='22023';END IF;
 program_key:=p_kind||'_weekly';
 SELECT * INTO STRICT draft FROM private.rank_reward_threshold_draft_revisions_v1 WHERE program=program_key ORDER BY revision DESC LIMIT 1;
 IF draft.proposed_period_kind<>'weekly' OR draft.proposed_winner_limit NOT BETWEEN 1 AND 20 OR NOT private.valid_cp_reward_thresholds_v1(draft.thresholds) THEN RAISE EXCEPTION 'WEEKLY_THRESHOLD_DRAFT_REQUIRED';END IF;
 utc_start:=date_trunc('week',p_observed AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'; utc_end:=(date_trunc('week',p_observed AT TIME ZONE 'UTC')+interval '7 days') AT TIME ZONE 'UTC';
 riyadh_start:=date_trunc('week',p_observed AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh';riyadh_end:=(date_trunc('week',p_observed AT TIME ZONE 'Asia/Riyadh')+interval '7 days') AT TIME ZONE 'Asia/Riyadh';
 WITH windows(k,starts_at,ends_at) AS (VALUES ('current_display_utc',utc_start,utc_end),('riyadh_score_preview',riyadh_start,riyadh_end)),
 raw AS (
  SELECT w.k,g.id,g.sender_id,g.receiver_id,g.total_coins,g.created_at FROM windows w JOIN public.gift_transactions g ON g.created_at>=w.starts_at AND g.created_at<w.ends_at
  WHERE g.total_coins>0 AND NOT coalesce(g.is_self_gift,false)
  AND NOT EXISTS(SELECT 1 FROM public.wallet_entries r WHERE r.kind::text IN('refund','settlement_refund') AND r.reference_type IN('gift','room_gift') AND r.reference_id=g.id::text)
 ),
 strict_preview AS (
  SELECT r.* FROM raw r WHERE r.k='riyadh_score_preview' AND r.sender_id<>r.receiver_id
  AND NOT EXISTS(SELECT 1 FROM private.gift_transaction_reversal_markers_v1 m WHERE m.gift_transaction_id=r.id)
  AND (SELECT count(*) FROM public.wallet_entries e WHERE e.reference_type='gift' AND e.reference_id=r.id::text AND e.user_id=r.sender_id AND e.kind::text='gift_sent' AND e.coin_delta=-r.total_coins AND e.earned_delta=0)=1
  AND (SELECT count(*) FROM public.wallet_entries e WHERE e.reference_type='gift' AND e.reference_id=r.id::text AND e.user_id=r.receiver_id AND e.kind::text='gift_received' AND e.coin_delta>=0 AND e.earned_delta>=0)=1
 ),
 sources AS (
  SELECT k,CASE WHEN p_kind='wealth' THEN sender_id ELSE receiver_id END uid,total_coins,created_at FROM raw
  UNION ALL SELECT 'riyadh_verified_eligibility_preview',CASE WHEN p_kind='wealth' THEN sender_id ELSE receiver_id END,total_coins,created_at FROM strict_preview
 ),
 grouped AS (
  SELECT s.k,s.uid,sum(s.total_coins)::numeric score,min(s.created_at) achieved_at FROM sources s GROUP BY s.k,s.uid
 ),
 ranked AS (
  SELECT x.k,row_number() OVER(PARTITION BY x.k ORDER BY x.score DESC,x.achieved_at,p.public_id) rank,x.score FROM grouped x JOIN public.profiles p ON p.id=x.uid AND p.status='active'
 ),
 rows AS (
  SELECT k,coalesce(jsonb_agg(jsonb_build_object('rank',rank,'score',score::text,'threshold_bands_reached',(SELECT count(*) FROM jsonb_array_elements_text(draft.thresholds) t(value) WHERE t.value::numeric<=score)) ORDER BY rank),'[]'::jsonb) scores
  FROM ranked WHERE rank<=draft.proposed_winner_limit GROUP BY k
 )
 SELECT jsonb_build_object('kind',p_kind,'status','score_preview_only','published',false,'reward_decided',false,'activation_available',false,'score_unit','original_gift_coins',
 'observed_at',p_observed,'draft_revision',draft.revision::text,'winner_limit',draft.proposed_winner_limit,'thresholds',draft.thresholds,
 'current_display_utc',jsonb_build_object('starts_at',utc_start,'ends_at',utc_end,'rows',coalesce((SELECT scores FROM rows WHERE k='current_display_utc'),'[]'::jsonb)),
 'riyadh_score_preview',jsonb_build_object('starts_at',riyadh_start,'ends_at',riyadh_end,'rows',coalesce((SELECT scores FROM rows WHERE k='riyadh_score_preview'),'[]'::jsonb)),
 'riyadh_verified_eligibility_preview',jsonb_build_object('starts_at',riyadh_start,'ends_at',riyadh_end,'rows',coalesce((SELECT scores FROM rows WHERE k='riyadh_verified_eligibility_preview'),'[]'::jsonb)),
 'riyadh_source_event_count',(SELECT count(*) FROM raw WHERE k='riyadh_score_preview'),'riyadh_verified_event_count',(SELECT count(*) FROM strict_preview))
 INTO preview;
 RETURN preview;
END $function$;
REVOKE ALL ON FUNCTION private.rank_gift_score_preview_held_v1(text,timestamptz) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.owner_preview_rank_gift_score_held_v1(p_category text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
 IF auth.jwt()->>'role' IS DISTINCT FROM 'authenticated' THEN RAISE EXCEPTION 'OWNER_PERMISSION_REQUIRED' USING ERRCODE='42501';END IF;
 RETURN private.rank_gift_score_preview_held_v1(p_category,statement_timestamp());
END $function$;
REVOKE ALL ON FUNCTION public.owner_preview_rank_gift_score_held_v1(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_preview_rank_gift_score_held_v1(text) TO authenticated;
COMMIT;