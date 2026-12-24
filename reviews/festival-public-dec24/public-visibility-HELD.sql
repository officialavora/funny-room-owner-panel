-- REVIEW ONLY; migration is additive, starts Festival visibility OFF, no event/award writes.
begin;
DO $guard$
DECLARE f record;
BEGIN
 IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='private' AND table_name='public_site_visibility_v1' AND column_name='festival_enabled') THEN RAISE EXCEPTION 'FESTIVAL_ALREADY_INSTALLED'; END IF;
 FOR f IN SELECT * FROM (VALUES
 ('private.public_site_manifest_v1()','2ba0b928fd6e039321034edd958ed562'),
 ('public.owner_save_public_site_visibility_v1(bigint,boolean,jsonb,text)','209c2f022d31c7ecf9ceb54c30a340b5'),
 ('public.owner_load_public_site_visibility_v1()','a6504fcec8d851c4a791811339f912b9'),
 ('public.read_public_site_visibility_v1()','73ae24d900116c64f4e54c62d310c2b2'),
 ('public.load_published_gift_rank_events_v1()','b6f48bd0ec79672db359edfa02efaf35'),
 ('public.owner_save_gift_rank_event_v1(uuid,integer,text,jsonb,text)','f55bff36b362f072c6930d173a598a1a'),
 ('private.gift_rank_event_top3(private.gift_rank_events,timestamptz)','ea71a8d9fdfa06aaf743095f722ff316')
 ) t(signature,expected) LOOP
  IF md5(pg_get_functiondef(to_regprocedure(f.signature))) IS DISTINCT FROM f.expected THEN RAISE EXCEPTION 'FESTIVAL_PREIMAGE_MISMATCH %',f.signature;END IF;
 END LOOP;
 IF private.public_site_manifest_v1() IS NULL THEN RAISE EXCEPTION 'FESTIVAL_WRONG_ENVIRONMENT';END IF;
END $guard$;
ALTER TABLE private.public_site_visibility_v1 ADD COLUMN festival_enabled boolean NOT NULL DEFAULT false;
CREATE FUNCTION public.owner_load_festival_public_visibility_v1() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();m jsonb:=private.public_site_manifest_v1();
BEGIN
 IF m IS NULL THEN RAISE EXCEPTION 'FESTIVAL_WRONG_ENVIRONMENT';END IF;
 RETURN (SELECT jsonb_build_object('actor_id',a,'environment',m->>'environment','revision',s.revision::text,'enabled',s.festival_enabled,'site_enabled',s.site_enabled,'rewards_enabled',coalesce((s.sections->>'policy-rewards')::boolean,false)) FROM private.public_site_visibility_v1 s WHERE singleton);
END $$;
CREATE FUNCTION public.owner_save_festival_public_visibility_v1(p_expected_revision bigint,p_enabled boolean,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a uuid:=private.assert_web_runtime_founder_v1();s private.public_site_visibility_v1;old boolean;
BEGIN
 IF private.public_site_manifest_v1() IS NULL OR p_expected_revision IS NULL OR p_enabled IS NULL OR length(btrim(coalesce(p_reason,''))) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'FESTIVAL_VISIBILITY_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO STRICT s FROM private.public_site_visibility_v1 WHERE singleton FOR UPDATE;
 IF s.revision<>p_expected_revision THEN RAISE EXCEPTION 'FESTIVAL_VISIBILITY_CHANGED_REFRESH' USING ERRCODE='40001'; END IF;
 old:=s.festival_enabled;
 IF old IS DISTINCT FROM p_enabled THEN
  UPDATE private.public_site_visibility_v1 SET festival_enabled=p_enabled,revision=revision+1 WHERE singleton;
  INSERT INTO public.audit_log(actor_id,action,target_type,target_id,metadata) VALUES(a,'public_site.festival_visibility','public_site','singleton',jsonb_build_object('reason',btrim(p_reason),'before',old,'after',p_enabled,'revision',s.revision+1));
 END IF;
 RETURN public.owner_load_festival_public_visibility_v1();
END $$;
CREATE FUNCTION public.read_public_festival_policy_v1() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE m jsonb:=private.public_site_manifest_v1();s private.public_site_visibility_v1;show boolean:=false;events jsonb:='[]';
BEGIN
 IF m IS NULL THEN RETURN NULL;END IF;
 SELECT * INTO STRICT s FROM private.public_site_visibility_v1 WHERE singleton;
 show:=s.site_enabled AND s.festival_enabled AND coalesce((s.sections->>'policy-rewards')::boolean,false);
 IF show THEN
  SELECT coalesce(jsonb_agg(jsonb_build_object('title',e.title,'starts_at',e.starts_at,'ends_at',e.ends_at,'phase',CASE WHEN statement_timestamp()<e.starts_at THEN 'upcoming' WHEN statement_timestamp()<e.ends_at THEN 'active' ELSE 'ended' END,'qualification_coins',e.qualifier_coins::text,
   'gifts',(SELECT jsonb_agg(g.name ORDER BY array_position(e.gift_ids,g.id)) FROM public.gift_catalog g WHERE g.id=ANY(e.gift_ids) AND g.active AND g.audience_scope='everyone'),
   'rank_rewards',(SELECT jsonb_agg(jsonb_build_object('rank',n,'mode',r->>'mode','value',r->>'value','frame',coalesce(r->>'frame','')<>'','entry',coalesce(r->>'entry','')<>'') ORDER BY n) FROM jsonb_array_elements(e.rank_rewards) WITH ORDINALITY x(r,n))
  ) ORDER BY e.starts_at,e.id),'[]') INTO events
  FROM (SELECT * FROM private.gift_rank_events e WHERE e.enabled AND e.settled_at IS NULL AND e.ends_at>statement_timestamp()-interval '90 days' AND e.starts_at<e.ends_at AND e.qualifier_coins>0 AND cardinality(e.gift_ids) BETWEEN 1 AND 20 AND length(e.title) BETWEEN 2 AND 100
    AND (SELECT count(*) FROM public.gift_catalog g WHERE g.id=ANY(e.gift_ids) AND g.active AND g.audience_scope='everyone' AND length(g.name) BETWEEN 1 AND 120)=cardinality(e.gift_ids)
    AND CASE WHEN jsonb_typeof(e.rank_rewards)='array' THEN jsonb_array_length(e.rank_rewards)=3 ELSE false END
    AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(e.rank_rewards)='array' THEN e.rank_rewards ELSE '[]' END) x WHERE NOT coalesce(x->>'mode' IN ('fixed','percent') AND x->>'value' ~ '^[0-9]{1,10}$',false) OR CASE WHEN x->>'value' ~ '^[0-9]{1,10}$' THEN (x->>'value')::numeric>CASE WHEN x->>'mode'='percent' THEN 100 ELSE 1000000000 END ELSE true END)
   ORDER BY e.starts_at,e.id LIMIT 20) e;
 END IF;
 RETURN jsonb_build_object('schema','funnyroom.festival.public.v1','environment',m->>'environment','checked_at',statement_timestamp(),'revision',s.revision::text,'visible',show,'settlement_method','manual_founder_review_after_close','payout_verified',false,'events',events);
END $$;
REVOKE ALL ON FUNCTION public.owner_load_festival_public_visibility_v1(),public.owner_save_festival_public_visibility_v1(bigint,boolean,text),public.read_public_festival_policy_v1() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.owner_load_festival_public_visibility_v1(),public.owner_save_festival_public_visibility_v1(bigint,boolean,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.read_public_festival_policy_v1() TO anon,authenticated;
commit;
