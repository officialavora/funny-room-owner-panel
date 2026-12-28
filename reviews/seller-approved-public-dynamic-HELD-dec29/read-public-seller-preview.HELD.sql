-- HELD SOURCE REVIEW ONLY; no hosted execution or change of policy, payments, or public visibility.
BEGIN;
DO $$
BEGIN
 IF NOT false THEN RAISE EXCEPTION 'HELD_NO_DEPLOY'; END IF;
 IF to_regprocedure('public.read_public_coin_seller_preview_v1(text)') IS NOT NULL OR md5(pg_get_functiondef('private.public_site_manifest_v1()'::regprocedure)) IS DISTINCT FROM '2ba0b928fd6e039321034edd958ed562'
 OR NOT EXISTS (SELECT 1 FROM private.coin_seller_catalog_v1 WHERE singleton AND version=2 AND md5(config::text)='30e800c123eab146bbec16b3748df613') THEN RAISE EXCEPTION 'SELLER_PUBLIC_PREIMAGE_CHANGED'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.read_public_coin_seller_preview_v1(p_nonce text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $fn$
DECLARE
 e text; r text; v jsonb; c jsonb; cv integer; rowset jsonb; observed text;
BEGIN
 IF p_nonce IS NULL OR p_nonce !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
 SELECT environment,project_ref INTO STRICT e,r FROM private.usd_instant_global_host_environment_v1 WHERE singleton
 AND (environment,project_ref) IN (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp'));
 IF md5(pg_get_functiondef('private.public_site_manifest_v1()'::regprocedure)) IS DISTINCT FROM '2ba0b928fd6e039321034edd958ed562' THEN RETURN NULL; END IF;
 v:=private.public_site_manifest_v1();
 IF v->>'schema' IS DISTINCT FROM 'funnyroom.public-site.visibility.v1' OR v->>'environment' IS DISTINCT FROM e
 OR coalesce(v->>'revision','') !~ '^[1-9][0-9]{0,18}$'
 OR v->'site_enabled' IS DISTINCT FROM 'true'::jsonb OR v->'sections'->'policy-coin-seller' IS DISTINCT FROM 'true'::jsonb THEN RETURN NULL; END IF;
 SELECT version,config INTO STRICT cv,c FROM private.coin_seller_catalog_v1 WHERE singleton;
 -- Initial exact owner-approved public version only. Later versions need qualified approval/publication chain;
 -- never infer publishing from a saved draft, from channels, or from financial activation.
 IF cv<>2 OR md5(c::text) IS DISTINCT FROM '30e800c123eab146bbec16b3748df613'
 OR c->'applicationOpen' IS DISTINCT FROM 'false'::jsonb OR c->'checkoutOpen' IS DISTINCT FROM 'false'::jsonb
 OR c->>'catalogKind' IS DISTINCT FROM 'public_preview' OR c->'coinsPerUsd' IS DISTINCT FROM '1000000'::jsonb
 THEN RETURN NULL; END IF;
 SELECT jsonb_agg(jsonb_build_object('id',x->>'id','kind',x->>'kind','usdCents',x->'usdCents','bonusBps',x->'bonusBps',
 'totalCoins',(((x->>'usdCents')::bigint*10000)*(10000+(x->>'bonusBps')::bigint)/10000)::text) ORDER BY ord)
 INTO rowset FROM jsonb_array_elements(c->'packages') WITH ORDINALITY t(x,ord);
 IF jsonb_array_length(rowset)<>6 THEN RETURN NULL; END IF;
 observed:=to_char(statement_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
 RETURN jsonb_build_object('schema','funnyroom.coin-seller.public-preview.v1','environment',e,'nonce',p_nonce,'policyRevision',cv::text,
 'visibilityRevision',v->>'revision','checkedAt',observed,'coinsPerUsd',1000000,'rows',rowset);
EXCEPTION WHEN OTHERS THEN RETURN NULL;
END
$fn$;
REVOKE ALL ON FUNCTION public.read_public_coin_seller_preview_v1(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.read_public_coin_seller_preview_v1(text) TO anon,authenticated;

COMMIT;
