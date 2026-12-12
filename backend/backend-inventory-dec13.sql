-- Founder-only inventory. Presence/ACL does not certify runtime behavior.
create or replace function public.owner_read_backend_inventory_v1(p_contracts text[])
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare actor uuid;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_contracts is null or cardinality(p_contracts)>2000
 or exists(select 1 from unnest(p_contracts) x where x is null or x !~ '^[a-z][a-z0-9_]{1,100}$')
 then raise exception 'INVALID_CONTRACT_INVENTORY' using errcode='22023';end if;
 return jsonb_build_object('schema_version',1,'actor_id',actor,'checked_at',statement_timestamp(),
 'flags',(select coalesce(jsonb_agg(jsonb_build_object('key',key,'enabled',enabled,'updated_at',updated_at) order by key),'[]'::jsonb) from public.feature_flags),
 'contracts',(select coalesce(jsonb_agg(jsonb_build_object('name',q.name,'installed',exists(select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=q.name and p.prokind='f'),
 'overloads',(select coalesce(jsonb_agg(jsonb_build_object('arguments',pg_catalog.pg_get_function_identity_arguments(p.oid),'authenticated_execute',pg_catalog.has_function_privilege('authenticated',p.oid,'execute'),'anonymous_execute',pg_catalog.has_function_privilege('anon',p.oid,'execute')) order by p.oid),'[]'::jsonb) from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=q.name and p.prokind='f')) order by q.name),'[]'::jsonb) from (select distinct unnest(p_contracts) name) q),
 'runtime_certified',false);
end $fn$;
revoke all on function public.owner_read_backend_inventory_v1(text[]) from public,anon;
grant execute on function public.owner_read_backend_inventory_v1(text[]) to authenticated;
notify pgrst,'reload schema';

