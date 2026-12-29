-- Read-only diagnostic, no activation or financial mutation.
DO $guard$
BEGIN
 IF md5(pg_get_functiondef('public.owner_load_first_recharge_bundle_v4()'::regprocedure)) <> 'b6221741eebe7c6d034f3d55acd6508b'
 OR md5(pg_get_functiondef('public.owner_set_first_recharge_bundle_v4(bigint,bigint,boolean)'::regprocedure)) <> 'de889af5bb8eff15444a993b2f0144bd'
 OR to_regprocedure('private.fr_bundle_activation_readiness_v4()') IS NOT NULL
 THEN RAISE EXCEPTION 'First Recharge readiness preimage changed'; END IF;
END $guard$;
CREATE FUNCTION private.fr_bundle_activation_readiness_v4()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO ''
AS $readiness$
WITH draft AS (
 SELECT revision,policy_version,tiers FROM private.first_recharge_bundle_draft_v1 WHERE singleton
), paid AS (
 SELECT enabled,reversal_qualified FROM private.first_recharge_paid_usd_admission_v3 WHERE singleton
), task AS (
 SELECT enabled,daily_coin_budget FROM private.task_gift_program_v1 WHERE singleton
), tiers AS (
 SELECT x AS t FROM draft d CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(d.tiers)='array' THEN d.tiers ELSE '[]'::jsonb END) x
), keys AS (
 SELECT unnest(ARRAY['chhipkali','bandar','rabbit','mendhak']) AS k
), quantities AS (
 SELECT k,t,COALESCE(t->'cards'->>k,'') ~ '^(0|[1-9][0-9]{0,3})$' AS valid,
 CASE WHEN COALESCE(t->'cards'->>k,'') ~ '^(0|[1-9][0-9]{0,3})$' THEN (t->'cards'->>k)::int ELSE NULL END AS amount
 FROM tiers CROSS JOIN keys
), drafts_check AS (
 SELECT COALESCE((SELECT policy_version=2 FROM draft),false)
 AND (SELECT count(*)=5 AND count(DISTINCT t->>'threshold_coins') FILTER(WHERE t->>'threshold_coins' IN('1000000','5000000','10000000','50000000','100000000'))=5 FROM tiers)
 AND COALESCE((SELECT bool_and(valid) FROM quantities),false) AS complete
), cosmetics_check AS (
 SELECT COALESCE(bool_and(
  EXISTS(SELECT 1 FROM public.cosmetic_catalog WHERE code=t->>'entry_code' AND kind='entry' AND active AND purchasable AND COALESCE(visual->>'role_key','')='' AND COALESCE(visual->>'category','normal')='normal')
  AND EXISTS(SELECT 1 FROM public.cosmetic_catalog WHERE code=t->>'frame_code' AND kind='frame' AND active AND purchasable AND COALESCE(visual->>'role_key','')='' AND COALESCE(visual->>'category','normal')='normal')
  AND CASE WHEN COALESCE(t->>'entry_days','') ~ '^[1-9][0-9]{0,3}$' THEN (t->>'entry_days')::int<=3650 ELSE false END
  AND CASE WHEN COALESCE(t->>'frame_days','') ~ '^[1-9][0-9]{0,3}$' THEN (t->>'frame_days')::int<=3650 ELSE false END
 ),false) AS complete FROM tiers
), card_facts AS (
 SELECT k.k AS gift_key,
 EXISTS(SELECT 1 FROM quantities q WHERE q.k=k.k AND q.amount>0) AS required,
 COALESCE(d.enabled,false) AS enabled,
 COALESCE(d.initial_stock=0,false) AS initial_stock_zero,
 COALESCE(d.offer_expiry_seconds IS NOT NULL AND d.recipient_mode IN('all','female_only'),false) AS offer_ready,
 COALESCE(private.task_gift_art_qualified_v1(k.k,d.icon_path,d.icon_sha256),false) AS art_ready,
 COALESCE(d.reward_enabled AND d.reward_currency='coins' AND d.units_per_reward IS NOT NULL AND d.reward_amount IS NOT NULL AND d.daily_user_budget IS NOT NULL AND t.daily_coin_budget>=d.reward_amount AND d.daily_user_budget>=d.reward_amount,false) AS coin_reward_ready
 FROM keys k LEFT JOIN private.task_gift_definitions_v1 d ON d.gift_key=k.k LEFT JOIN task t ON true
), facts AS (
 SELECT COALESCE((SELECT enabled FROM paid),false) paid_enabled,
 COALESCE((SELECT reversal_qualified FROM paid),false) reversal_ready,
 COALESCE((SELECT enabled FROM task),false) task_enabled,
 (SELECT complete FROM drafts_check) draft_ready,
 (SELECT complete FROM cosmetics_check) cosmetics_ready,
 COALESCE((SELECT bool_and(NOT required OR (enabled AND initial_stock_zero AND offer_ready AND art_ready AND coin_reward_ready)) FROM card_facts),false) cards_ready
)
SELECT jsonb_build_object('schema_version',1,'draft_revision',(SELECT revision::text FROM draft),
 'paid_enabled',paid_enabled,'reversal_ready',reversal_ready,'task_enabled',task_enabled,
 'draft_ready',draft_ready,'cosmetics_ready',cosmetics_ready,'cards_ready',cards_ready,
 'ready',paid_enabled AND reversal_ready AND task_enabled AND draft_ready AND cosmetics_ready AND cards_ready,
 'cards',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.gift_key) FROM card_facts c)) FROM facts;
$readiness$;
REVOKE ALL ON FUNCTION private.fr_bundle_activation_readiness_v4() FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.owner_load_first_recharge_bundle_v4()
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();c private.fr_bundle_program_v4;
BEGIN SELECT * INTO STRICT c FROM private.fr_bundle_program_v4 WHERE singleton;
 RETURN jsonb_build_object('schema_version',4,'actor_id',a,'revision',c.revision::text,'enabled',c.enabled,'draft_revision',c.draft_revision::text,'readiness',private.fr_bundle_activation_readiness_v4());
END $function$;
