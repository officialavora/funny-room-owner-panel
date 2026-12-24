-- Read-only PUBLIC projection candidate; not deployed. No money, rank or policy control changes.
-- Current catalogue publication is not a payout or admission guarantee. No drafts/reward amounts exposed.
do $guard$ begin
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='production' and project_ref='zspcgyhchaqpiyujyxqp')
 or to_regprocedure('public.read_public_rank_publication_v1()') is not null
 or to_regprocedure('private.public_site_manifest_v1()') is null
 or md5(pg_get_functiondef('private.public_site_manifest_v1()'::regprocedure)) is distinct from '2ba0b928fd6e039321034edd958ed562'
 or has_function_privilege('anon','private.public_site_manifest_v1()','execute')
 or has_function_privilege('authenticated','private.public_site_manifest_v1()','execute')
 or (select count(*) from information_schema.columns where table_schema='private' and table_name='ranking_event_reward_catalog_v1' and (column_name,data_type) in(('category','text'),('period','text'),('published','boolean')))<>3
 or (select count(*) from information_schema.columns where table_schema='public' and table_name='ranking_reward_programs' and (column_name,data_type) in(('program','text'),('active','boolean')))<>2
 then raise exception 'PUBLIC_RANK_PUBLICATION_PREIMAGE_CHANGED';end if;
end $guard$;
create function public.read_public_rank_publication_v1() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare env text;ref text;cat text;period_key text;periods jsonb;result jsonb:='{}';legacy text;manifest jsonb;sections jsonb;site_on boolean;allowed boolean;linked text;
begin
 select environment,project_ref into strict env,ref from private.usd_instant_global_host_environment_v1 where singleton;
 if (env,ref) is distinct from ('production'::text,'zspcgyhchaqpiyujyxqp'::text) then raise exception 'PUBLIC_RANK_SNAPSHOT_ENVIRONMENT_INVALID';end if;
 manifest:=private.public_site_manifest_v1();
 if manifest is null or manifest->>'schema' is distinct from 'funnyroom.public-site.visibility.v1' or manifest->>'environment' is distinct from env
 or jsonb_typeof(manifest->'site_enabled') is distinct from 'boolean' or jsonb_typeof(manifest->'sections') is distinct from 'object'
 or coalesce(manifest->>'revision','')!~'^[1-9][0-9]{0,18}$' then return null;end if;
 sections:=manifest->'sections';site_on:=(manifest->>'site_enabled')::boolean;
 if exists(select 1 from unnest(array['policy-rewards','policy-reward-gifts','policy-reward-cashback','policy-reward-lucky-gift','policy-reward-ranking','policy-reward-game','policy-reward-pk','policy-reward-bd']) k where jsonb_typeof(sections->k) is distinct from 'boolean') then return null;end if;
 foreach cat in array array['wealth','charm','lucky','recharge','games','pk','bd'] loop
  linked:=case cat when 'wealth' then 'policy-reward-cashback' when 'charm' then 'policy-reward-gifts' when 'lucky' then 'policy-reward-lucky-gift' when 'recharge' then 'policy-reward-ranking' when 'games' then 'policy-reward-game' when 'pk' then 'policy-reward-pk' else 'policy-reward-bd' end;
  allowed:=site_on and (sections->>'policy-rewards')::boolean and (sections->>linked)::boolean
   and (cat in('pk','bd') or (sections->>'policy-reward-gifts')::boolean);
  if not allowed then result:=result||jsonb_build_object(cat,null);continue;end if;
  periods:='{}';
  foreach period_key in array array['daily','weekly','monthly'] loop
   periods:=periods||jsonb_build_object(period_key,exists(select 1 from private.ranking_event_reward_catalog_v1 c where c.category=cat and c.period=period_key and c.published is true));
  end loop;
  result:=result||jsonb_build_object(cat,periods);
 end loop;
 if jsonb_typeof(result->'recharge')='object' then
  select case when r.active is false then 'off' when r.active is true then 'active_unverified' else 'absent' end into legacy from public.ranking_reward_programs r where r.program='recharge_weekly';
  legacy:=coalesce(legacy,'absent');
 end if;
 return jsonb_build_object('schema','funnyroom.rank-publication.public.v1','environment',env,'checked_at',statement_timestamp(),'visibility_revision',manifest->>'revision','categories',result,'recharge_legacy_state',legacy);
end $$;
revoke all on function public.read_public_rank_publication_v1() from public,anon,authenticated,service_role;
grant execute on function public.read_public_rank_publication_v1() to anon,authenticated;
notify pgrst,'reload schema';
