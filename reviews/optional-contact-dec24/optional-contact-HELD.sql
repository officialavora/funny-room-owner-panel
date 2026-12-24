-- HELD: optional contact directory only; legal developer identity never mutated.
begin;
create table private.official_contact_directory_v1(singleton boolean primary key default true check(singleton),revision bigint not null default 1 check(revision between 1 and 9007199254740991),channels jsonb not null check(jsonb_typeof(channels)='array'),updated_at timestamptz not null default clock_timestamp(),updated_by uuid);
alter table private.official_contact_directory_v1 enable row level security;
revoke all on private.official_contact_directory_v1 from public,anon,authenticated,service_role;
create function private.official_contact_valid_v1(channels jsonb) returns boolean language plpgsql immutable set search_path='' as $fn$
declare v jsonb;seen text[]:='{}';values_seen text[]:='{}';id text;kind text;val text;
begin
 if jsonb_typeof(channels)<>'array' or jsonb_array_length(channels)>30 then return false;end if;
 for v in select value from jsonb_array_elements(channels) loop
  if jsonb_typeof(v)<>'object' or (select count(*) from jsonb_object_keys(v))<>6 or not(v ?& array['id','kind','label','value','website','app']) or jsonb_typeof(v->'id')<>'string' or jsonb_typeof(v->'kind')<>'string' or jsonb_typeof(v->'label')<>'string' or jsonb_typeof(v->'value')<>'string' or jsonb_typeof(v->'website')<>'boolean' or jsonb_typeof(v->'app')<>'boolean' then return false;end if;
  id:=v->>'id';kind:=v->>'kind';val:=v->>'value';
  if id!~'^link_[A-Za-z0-9_-]{1,64}$' or id=any(seen) or val=any(values_seen) or length(v->>'label') not between 1 and 80 or btrim(v->>'label')<>v->>'label' or v->>'label'~'[[:cntrl:]]' or length(val)>500 or btrim(val)<>val or val~'[[:space:][:cntrl:]]' then return false;end if;
  if not(case kind
   when 'email' then val~'^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$' and length(val)<=254
   when 'telegram' then val~'^https://t\.me/[A-Za-z0-9_]{5,32}$'
   when 'whatsapp' then val~'^https://wa\.me/[1-9][0-9]{7,14}$'
   when 'website' then val~'^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,63}(/[A-Za-z0-9._~/-]*)?$' and val !~'(^|/)\.{1,2}(/|$)'
   else false end) then return false;end if;
  seen:=array_append(seen,id);values_seen:=array_append(values_seen,val);
 end loop; return true;
end $fn$;
revoke all on function private.official_contact_valid_v1(jsonb) from public,anon,authenticated,service_role;
-- Existing source/website contacts are copied, not newly enabled. Stage remains empty.
do $seed$
declare e text;old public.feature_flags%rowtype;links jsonb;channels jsonb;
begin
 select environment into strict e from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in(('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw'));
 select * into old from public.feature_flags where key='official_contact' for update;
 if e='production' then
  if not found or old.enabled is distinct from true or jsonb_typeof(old.config->'links')<>'array' or jsonb_array_length(old.config->'links')<>2 or not exists(select 1 from jsonb_array_elements(old.config->'links') x where x->>'id'='link_telegram_nri9400' and x->>'url'='https://t.me/NRI9400' and x->'enabled'='true'::jsonb) or not exists(select 1 from jsonb_array_elements(old.config->'links') x where x->>'id'='link_legacy_whatsapp' and x->>'url'='https://wa.me/'||(old.config->>'whatsapp_number') and x->'enabled'='true'::jsonb) then raise exception 'OFFICIAL_CONTACT_PREIMAGE_CHANGED';end if;
  select jsonb_agg(jsonb_build_object('id',x->>'id','kind',case x->>'id' when 'link_legacy_whatsapp' then 'whatsapp' else 'telegram' end,'label',x->>'label','value',x->>'url','website',x->>'id'='link_telegram_nri9400','app',true) order by x->>'id') into links from jsonb_array_elements(old.config->'links') x;
  channels:=links||jsonb_build_array(jsonb_build_object('id','link_official_email','kind','email','label','Email','value','officialavora7@gmail.com','website',true,'app',false));
 else if found then raise exception 'STAGING_CONTACT_PREIMAGE_CHANGED';end if; channels:='[]'::jsonb;end if;
 if not private.official_contact_valid_v1(channels) then raise exception 'OFFICIAL_CONTACT_SEED_INVALID';end if;
 insert into private.official_contact_directory_v1(singleton,channels) values(true,channels);
end $seed$;
create function private.official_contact_legacy_v1() returns jsonb language sql stable security definer set search_path='' as $fn$
 select jsonb_build_object('links',coalesce(jsonb_agg(jsonb_build_object('id',x->>'id','label',x->>'label','url',x->>'value','enabled',true) order by x->>'id') filter(where x->'app'='true'::jsonb and x->>'kind'<>'email'),'[]'::jsonb)) from private.official_contact_directory_v1 s cross join lateral jsonb_array_elements(s.channels) x where s.singleton
$fn$;
revoke all on function private.official_contact_legacy_v1() from public,anon,authenticated,service_role;
-- Keep the pre-existing Production in-app official directory entry alive when
-- optional external contacts are all OFF; legacy clients allow empty links for
-- their independent Inbox directory. No hidden address is returned.
create function private.official_contact_legacy_enabled_v1(cfg jsonb) returns boolean language sql stable security definer set search_path='' as $fn$ select jsonb_array_length(cfg->'links')>0 or exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='production') $fn$;
revoke all on function private.official_contact_legacy_enabled_v1(jsonb) from public,anon,authenticated,service_role;
-- Constrain only the official_contact row. Existing anonymous access to every
-- other feature flag is unchanged; old app authenticated readers still work.
do $rls$ begin if not exists(select 1 from pg_policies where schemaname='public' and tablename='feature_flags' and policyname='flags_public_read' and cmd='SELECT' and qual='true' and roles=array['public']::name[]) then raise exception 'OFFICIAL_CONTACT_RLS_PREIMAGE_CHANGED';end if;end $rls$;
alter policy flags_public_read on public.feature_flags using (key<>'official_contact' or (auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','false')<>'true'));
-- Protect only this existing public flag. Old app readers retain enabled HTTPS links,
-- but hidden values and legacy raw whatsapp_number are removed from the public row.
create function private.guard_official_contact_flag_v1() returns trigger language plpgsql security definer set search_path='' as $fn$
declare cfg jsonb;
begin
 if tg_op='DELETE' then if old.key='official_contact' then raise exception 'USE_OFFICIAL_CONTACT_DIRECTORY';end if;return old;end if;
 if tg_op='UPDATE' and old.key='official_contact' and new.key<>'official_contact' then raise exception 'USE_OFFICIAL_CONTACT_DIRECTORY';end if;
 if new.key='official_contact' then cfg:=private.official_contact_legacy_v1();if new.config is distinct from cfg or new.enabled is distinct from private.official_contact_legacy_enabled_v1(cfg) then raise exception 'USE_OFFICIAL_CONTACT_DIRECTORY';end if;end if;
 return new;
end $fn$;
revoke all on function private.guard_official_contact_flag_v1() from public,anon,authenticated,service_role;
create trigger official_contact_projection_guard_v1 before insert or update or delete on public.feature_flags for each row execute function private.guard_official_contact_flag_v1();
insert into public.feature_flags(key,enabled,config) select 'official_contact',private.official_contact_legacy_enabled_v1(x.c),x.c from(select private.official_contact_legacy_v1() c)x on conflict(key) do update set enabled=excluded.enabled,config=excluded.config,updated_at=clock_timestamp();
-- Anonymous website receives only website-visible optional channels. App auth can
-- request app-visible; no hidden value in either payload. No contact sending.
create function public.read_optional_contact_directory_v1(p_surface text) returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare r private.official_contact_directory_v1%rowtype;e text;entries jsonb;v jsonb;
begin
 if p_surface not in('website','app') or p_surface is null or (p_surface='app' and (auth.uid() is null or auth.jwt()->>'is_anonymous'='true')) then raise exception 'CONTACT_SURFACE_INVALID' using errcode='42501';end if;
 select environment into strict e from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in(('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw'));
 select * into strict r from private.official_contact_directory_v1 where singleton;
 if p_surface='website' then v:=private.public_site_manifest_v1(); if v->'site_enabled' is distinct from 'true'::jsonb then return jsonb_build_object('schema','funnyroom.optional-contact.v1','environment',e,'surface',p_surface,'revision',r.revision::text,'checked_at',statement_timestamp(),'channels','[]'::jsonb);end if;end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',x->>'id','kind',x->>'kind','label',x->>'label','value',x->>'value') order by x->>'id'),'[]'::jsonb) into entries from jsonb_array_elements(r.channels) x where x->p_surface='true'::jsonb;
 return jsonb_build_object('schema','funnyroom.optional-contact.v1','environment',e,'surface',p_surface,'revision',r.revision::text,'checked_at',statement_timestamp(),'channels',entries);
end $fn$;
revoke all on function public.read_optional_contact_directory_v1(text) from public,anon,authenticated,service_role;
grant execute on function public.read_optional_contact_directory_v1(text) to anon,authenticated;
create function public.owner_load_optional_contact_directory_v1() returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r private.official_contact_directory_v1%rowtype;e text;
begin
 perform private.require_policy_directory_founder_v2();
 select environment into strict e from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in(('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw')) and auth.jwt()->>'iss'='https://'||project_ref||'.supabase.co/auth/v1';
 select * into strict r from private.official_contact_directory_v1 where singleton;
 return jsonb_build_object('schema','funnyroom.optional-contact.owner.v1','actor_id',a,'environment',e,'revision',r.revision::text,'channels',r.channels);
end $fn$;
revoke all on function public.owner_load_optional_contact_directory_v1() from public,anon,authenticated,service_role;grant execute on function public.owner_load_optional_contact_directory_v1() to authenticated;
create function public.owner_save_optional_contact_directory_v1(p_expected_revision bigint,p_channels jsonb,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r private.official_contact_directory_v1%rowtype;loaded jsonb;cfg jsonb;
begin
 loaded:=public.owner_load_optional_contact_directory_v1();
 if p_expected_revision is null or p_channels is null or not private.official_contact_valid_v1(p_channels) or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'OFFICIAL_CONTACT_INVALID' using errcode='22023';end if;
 select * into strict r from private.official_contact_directory_v1 where singleton for update;
 if r.revision<>p_expected_revision then raise exception 'OFFICIAL_CONTACT_CHANGED_REFRESH' using errcode='40001';end if;
 if r.channels<>p_channels then
 update private.official_contact_directory_v1 set channels=p_channels,revision=revision+1,updated_at=clock_timestamp(),updated_by=a where singleton;
 cfg:=private.official_contact_legacy_v1();
 insert into public.feature_flags(key,enabled,config,updated_at,updated_by) values('official_contact',private.official_contact_legacy_enabled_v1(cfg),cfg,clock_timestamp(),a) on conflict(key) do update set enabled=excluded.enabled,config=excluded.config,updated_at=excluded.updated_at,updated_by=a;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'optional_contact.update','optional_contact','singleton',jsonb_build_object('reason',btrim(p_reason),'old_revision',r.revision,'new_revision',r.revision+1,'old_count',jsonb_array_length(r.channels),'new_count',jsonb_array_length(p_channels)));
 end if;
 return public.owner_load_optional_contact_directory_v1();
end $fn$;
revoke all on function public.owner_save_optional_contact_directory_v1(bigint,jsonb,text) from public,anon,authenticated,service_role;grant execute on function public.owner_save_optional_contact_directory_v1(bigint,jsonb,text) to authenticated;
commit;
