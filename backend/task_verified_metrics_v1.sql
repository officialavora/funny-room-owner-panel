-- Read existing authoritative records; never interpret money micros as coin counts.
CREATE OR REPLACE FUNCTION private.task_progress_v1(t private.task_definitions_v1,u uuid) RETURNS bigint
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE p public.profiles;n bigint:=0;start_at timestamptz;stop_at timestamptz:=least(now(),coalesce(t.ends_at,now()));
BEGIN
 SELECT * INTO p FROM public.profiles WHERE id=u AND status='active';IF NOT FOUND OR t.verification<>'automatic' THEN RETURN 0;END IF;
 start_at:=greatest(t.starts_at,CASE t.cadence WHEN 'daily' THEN date_trunc('day',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' WHEN 'weekly' THEN date_trunc('week',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' WHEN 'monthly' THEN date_trunc('month',now() AT TIME ZONE 'Asia/Riyadh') AT TIME ZONE 'Asia/Riyadh' ELSE p.created_at END);
 CASE t.metric
 WHEN 'checkin' THEN n:=1;
 WHEN 'bio' THEN n:=CASE WHEN length(btrim(coalesce(p.bio,'')))>=3 THEN 1 ELSE 0 END;
 WHEN 'profile' THEN n:=CASE WHEN length(btrim(coalesce(p.display_name,'')))>=2 AND length(btrim(coalesce(p.bio,'')))>=3 AND coalesce(p.avatar_url,'')<>'' AND p.country_code IS NOT NULL THEN 1 ELSE 0 END;
 WHEN 'email' THEN SELECT count(*) INTO n FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL;
 WHEN 'photos' THEN SELECT count(DISTINCT x) INTO n FROM unnest(p.cover_gallery) x WHERE x~'^https://';
 WHEN 'followers' THEN SELECT count(DISTINCT f.follower_id) INTO n FROM public.follows f JOIN public.profiles q ON q.id=f.follower_id AND q.status='active' WHERE f.followed_id=u AND f.follower_id<>u AND f.created_at BETWEEN start_at AND stop_at;
 WHEN 'moment' THEN SELECT count(*) INTO n FROM public.moments m WHERE m.author_id=u AND m.status='active' AND m.created_at BETWEEN start_at AND stop_at AND (length(btrim(coalesce(m.body,'')))>0 OR m.media_url IS NOT NULL);
 WHEN 'moment-likes' THEN SELECT count(DISTINCT m.author_id) INTO n FROM public.moment_likes l JOIN public.moments m ON m.id=l.moment_id AND m.status='active' WHERE l.user_id=u AND m.author_id<>u AND l.created_at BETWEEN start_at AND stop_at;
 WHEN 'rooms-messaged' THEN SELECT count(DISTINCT room_id) INTO n FROM public.room_messages WHERE sender_id=u AND message_type='text' AND deleted_at IS NULL AND length(btrim(coalesce(body,'')))>0 AND created_at BETWEEN start_at AND stop_at;
 WHEN 'gift-count','gift-recipients','gift-coins-sent','gift-coins-received','gift-diamonds-received' THEN
  IF t.metric='gift-diamonds-received' THEN
   SELECT coalesce(sum(w.earned_delta),0) INTO n FROM public.gift_transactions g JOIN public.wallet_entries w ON w.user_id=u AND w.reference_type='gift' AND w.reference_id=g.id::text AND w.kind='gift_received' AND w.earned_delta>0
   WHERE g.receiver_id=u AND g.sender_id<>g.receiver_id AND NOT g.is_self_gift AND g.created_at BETWEEN start_at AND stop_at AND NOT EXISTS(SELECT 1 FROM private.gift_transaction_reversal_markers_v1 r WHERE r.gift_transaction_id=g.id);
  ELSE
   SELECT CASE t.metric WHEN 'gift-count' THEN count(*) WHEN 'gift-recipients' THEN count(DISTINCT g.receiver_id) ELSE coalesce(sum(g.total_coins),0) END INTO n FROM public.gift_transactions g
   WHERE (CASE WHEN t.metric='gift-coins-received' THEN g.receiver_id=u ELSE g.sender_id=u END) AND g.sender_id<>g.receiver_id AND NOT g.is_self_gift AND g.total_coins>0 AND g.created_at BETWEEN start_at AND stop_at AND NOT EXISTS(SELECT 1 FROM private.gift_transaction_reversal_markers_v1 r WHERE r.gift_transaction_id=g.id);
  END IF;
 WHEN 'recharge-count','recharge-coins','single-recharge-coins' THEN
  SELECT CASE t.metric WHEN 'recharge-count' THEN count(*) WHEN 'single-recharge-coins' THEN coalesce(max(o.coin_amount),0) ELSE coalesce(sum(o.coin_amount),0) END INTO n FROM private.payment_orders o
  WHERE o.user_id=u AND o.status IN ('paid','settled') AND o.credited_at IS NOT NULL AND o.verified_at IS NOT NULL AND o.coin_amount>0 AND coalesce(o.purchased_at,o.credited_at) BETWEEN start_at AND stop_at;
 WHEN 'room-minutes','mic-minutes' THEN n:=private.task_rtc_seconds_v1(u,start_at,stop_at,t.metric='mic-minutes',false)/60;
 WHEN 'invite-mic-minutes' THEN
  SELECT count(*) INTO n FROM public.referrals r JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active' WHERE r.inviter_id=u AND r.invitee_id<>u AND r.created_at BETWEEN start_at AND stop_at AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours' AND private.task_rtc_seconds_v1(q.id,greatest(q.created_at,t.starts_at),least(stop_at,q.created_at+interval '3 days'),true,true)>=900;
 WHEN 'invite-verified' THEN
  SELECT count(*) INTO n FROM public.referrals r JOIN public.profiles q ON q.id=r.invitee_id AND q.status='active' JOIN auth.users au ON au.id=q.id
  WHERE r.inviter_id=u AND r.invitee_id<>u AND r.created_at BETWEEN start_at AND stop_at AND r.created_at BETWEEN q.created_at AND q.created_at+interval '24 hours' AND au.email_confirmed_at BETWEEN q.created_at AND q.created_at+interval '3 days';
 ELSE n:=0;
 END CASE;
 RETURN least(t.target,greatest(0,coalesce(n,0)));
END $$;
REVOKE ALL ON FUNCTION private.task_progress_v1(private.task_definitions_v1,uuid) FROM PUBLIC,anon,authenticated;

