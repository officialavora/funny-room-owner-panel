-- Owner-approved nominal fixed coin successor; PREPARE only, not publish.
-- Installs an audited Founder-only wrapper over existing package version RPC.
-- No price, payment control, existing package, SKU, intent, order or balance mutation at install.
do $guard$ begin
 if (select md5(prosrc) from pg_proc where oid='public.owner_create_google_play_package_version(text,text,bigint,integer,integer,boolean,text)'::regprocedure) is distinct from '07345c17645d03fdc8abaa21e502c5d6' then raise exception 'GOOGLE_PLAY_PACKAGE_CREATE_PREIMAGE_CHANGED';end if;
end $guard$;
create or replace function public.owner_prepare_clean_google_play_tiers_v3(p_expected_version integer,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $body$
declare actor uuid; lane text; project text; r record; held integer; expected bigint[]:=array[763000,1463000,2793000,5593000,11193000,22393000,45493000]::bigint[]; proposed bigint[]:=array[700000,1400000,2800000,5600000,11200000,22400000,45500000]::bigint[];
begin
 actor:=private.assert_web_runtime_founder_v1();
 select environment,project_ref into strict lane,project from private.usd_instant_global_host_environment_v1 where singleton;
 if (lane,project) not in (('staging','supaxsiylqysvzutwjrw'),('production','zspcgyhchaqpiyujyxqp')) or auth.jwt()->>'iss' is distinct from 'https://'||project||'.supabase.co/auth/v1' or not private.payment_admin_allowed(actor) then raise exception 'FOUNDER_ENVIRONMENT_REQUIRED' using errcode='42501';end if;
 if p_expected_version is distinct from 2 or length(trim(coalesce(p_reason,''))) not between 12 and 500 then raise exception 'PACKAGE_PREPARE_EXPECTATION_INVALID';end if;
 lock table private.payment_packages in share row exclusive mode;
 if (select count(*) from private.payment_packages where provider='google_play' and version=2)<>7
 or exists(select 1 from private.payment_packages p where p.provider='google_play' and p.version=2 and (p.display_order not between 1 and 7 or p.internal_code is distinct from 'tier_'||lpad(p.display_order::text,2,'0') or p.coin_amount is distinct from expected[p.display_order] or p.active is distinct from (lane='production')))
 or (select count(distinct provider_product_id) from private.payment_packages where provider='google_play' and version=2)<>7
 or exists(select 1 from private.payment_packages where provider='google_play' and (version>3 or (active and version<>2)))
 then raise exception 'CURRENT_GOOGLE_PLAY_PACKAGE_DRIFT';end if;
 select count(*) into held from private.payment_packages where provider='google_play' and version=3;
 if held not in (0,7) then raise exception 'PARTIAL_GOOGLE_PLAY_PACKAGE_DRAFT';end if;
 if held=0 then
  for r in select * from private.payment_packages where provider='google_play' and version=2 order by display_order loop
   perform public.owner_create_google_play_package_version(r.internal_code,r.provider_product_id,proposed[r.display_order],3,r.display_order,false,p_reason);
  end loop;
 end if;
 if (select count(*) from private.payment_packages where provider='google_play' and version=3)<>7
 or exists(select 1 from private.payment_packages n left join private.payment_packages o on o.provider=n.provider and o.version=2 and o.internal_code=n.internal_code where n.provider='google_play' and n.version=3 and (o.id is null or n.active or n.provider_product_id is distinct from o.provider_product_id or n.display_order is distinct from o.display_order or n.coin_amount is distinct from proposed[o.display_order]))
 then raise exception 'GOOGLE_PLAY_PACKAGE_DRAFT_MISMATCH';end if;
 return jsonb_build_object('environment',lane,'version',3,'state','held','active',false,'count',7,'coins',to_jsonb(proposed),'price_changed',false,'activation_available',false);
end $body$;
revoke all on function public.owner_prepare_clean_google_play_tiers_v3(integer,text) from public,anon,service_role;
grant execute on function public.owner_prepare_clean_google_play_tiers_v3(integer,text) to authenticated;
