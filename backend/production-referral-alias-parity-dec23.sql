-- PUBLIC/PRIVATE referral alias and immutable future duration parity.
-- Detached review; apply only after explicit root preflight and isolated SQL qualification.
begin;
do $guard$
begin
 if to_regclass('private.referral_aliases_v1') is not null or to_regclass('private.referral_alias_audit_v1') is not null
 or exists(select 1 from information_schema.columns where table_schema='public' and table_name='referrals' and column_name in ('alias_policy_revision','alias_benefit_days'))
 or md5(pg_get_functiondef('public.claim_referral(text)'::regprocedure)) is distinct from 'ecf40d1cadd2ed95c466958ab4737033'
 or md5(pg_get_functiondef('public.load_my_referral_dashboard()'::regprocedure)) is distinct from '8bbb592528c3e0740fb1f88d413832b9'
 or md5(pg_get_functiondef('public.complete_onboarding(text,public.gender_type,text,text,text)'::regprocedure)) is distinct from 'f794459bdf395d7ba944a9936a3c09d5'
 or md5(pg_get_functiondef('private.handle_new_user()'::regprocedure)) is distinct from '63b19a19d93c5674c47e1403e05ef2b5'
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or not exists(select 1 from pg_class where oid='public.referrals'::regclass and relrowsecurity)
 then raise exception 'Referral parity preflight changed; review exact current definitions, no write performed';end if;
end;
$guard$;
-- Stage actual same table layout and constraints; no owner records copied and no defaults assigned.
create table private.referral_aliases_v1 (
 code text primary key check (code ~ '^[A-F0-9]{10}$'::text),
 profile_id uuid not null,
 starts_at timestamptz not null,
 expires_at timestamptz,
 retired_at timestamptz,
 benefit_days integer not null check (benefit_days >= 0 and benefit_days <= 3650),
 revision bigint not null check (revision > 0)
);
create unique index referral_alias_active_v1 on private.referral_aliases_v1 using btree(profile_id) where retired_at is null;
create table private.referral_alias_audit_v1 (
 profile_id uuid not null, revision bigint not null, actor uuid not null, code text not null,
 expires_at timestamptz, benefit_days integer not null, changed_at timestamptz not null,
 primary key(profile_id,revision)
);
alter table private.referral_aliases_v1 enable row level security;
alter table private.referral_alias_audit_v1 enable row level security;
revoke all on table private.referral_aliases_v1, private.referral_alias_audit_v1 from public, anon, authenticated, service_role;
-- Existing referral rows receive two NULL columns without update, backfill, or grant recalculation.
alter table public.referrals add column alias_policy_revision bigint, add column alias_benefit_days integer;
-- Detached, not applied. Stage body hash preserved; production preflight required.

-- Stage actual MD5 697feaed03634b58d0b308857f87c8aa
CREATE OR REPLACE FUNCTION private.referral_alias_owner_v1(p_supplied text)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare stored uuid; legacy uuid; owner_id uuid;
begin
 select a.profile_id into stored from private.referral_aliases_v1 a where a.code=p_supplied;
 select p.id into legacy from public.profiles p where upper(p.invite_code)=p_supplied order by p.id limit 1;
 if stored is not null and legacy is not null and stored<>legacy then raise exception 'Invite code unavailable'; end if;
 if (select count(*) from (select 1 from public.profiles p where upper(p.invite_code)=p_supplied limit 2) dup)>1 then raise exception 'Invite code unavailable'; end if;
 owner_id:=coalesce(stored,legacy);
 if owner_id is null and p_supplied ~ '^[0-9]{6,19}$' then
   if p_supplied::numeric<=9223372036854775807 then
     select p.id into owner_id from public.profiles p where p.public_id=p_supplied::bigint;
   end if;
 end if;
 return owner_id;
end $function$;

-- Stage actual MD5 3f002a2894b28ae664351584bf6f985d
CREATE OR REPLACE FUNCTION public.owner_read_referral_alias_v1(p_profile uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.profiles%rowtype; a private.referral_aliases_v1%rowtype;
begin
 if auth.uid() is null or not coalesce(private.is_founder(auth.uid()),false) then raise exception 'Founder required'; end if;
 select * into p from public.profiles where id=p_profile;
 if not found then raise exception 'Profile unavailable'; end if;
 select * into a from private.referral_aliases_v1 where profile_id=p_profile and retired_at is null;
 return jsonb_build_object('profile_id',p.id,'public_id',p.public_id,'code',coalesce(a.code,p.invite_code),'expires_at',a.expires_at,'benefit_days',a.benefit_days,'revision',coalesce(a.revision,0),'activates_benefit',false);
end $function$;

-- Stage actual MD5 0e5ccd991774da35abdd4143b9b892ac
CREATE OR REPLACE FUNCTION public.owner_save_referral_alias_v1(p_profile uuid, p_expected bigint, p_code text, p_expires timestamp with time zone, p_benefit_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.profiles%rowtype; a private.referral_aliases_v1%rowtype; normalized text:=upper(btrim(coalesce(p_code,''))); current_at timestamptz; next_rev bigint;
begin
 if auth.uid() is null or not coalesce(private.is_founder(auth.uid()),false) then raise exception 'Founder required'; end if;
 select * into p from public.profiles where id=p_profile for update;
 if not found then raise exception 'Profile unavailable'; end if;
 select * into a from private.referral_aliases_v1 where profile_id=p_profile and retired_at is null;
 if p_expected is distinct from coalesce(a.revision,0) then raise exception 'Invite policy changed. Reload.'; end if;
 current_at:=clock_timestamp();
 if normalized !~ '^[A-F0-9]{10}$' or (normalized !~ '[A-F]' and normalized<>upper(p.invite_code)) then raise exception 'Invalid invite code'; end if;
 if p_benefit_days is null or p_benefit_days not between 0 and 3650 or (p_expires is not null and (not isfinite(p_expires) or p_expires<=current_at)) then raise exception 'Invalid invite policy'; end if;
 if exists(select 1 from public.profiles q where q.id<>p_profile and upper(q.invite_code)=normalized) then raise exception 'Invite code unavailable'; end if;
 if a.code is distinct from normalized and exists(select 1 from private.referral_aliases_v1 where code=normalized) then raise exception 'Invite code unavailable'; end if;
 if a.code is not null and a.code<>normalized and normalized=upper(p.invite_code) then raise exception 'Invite code unavailable'; end if;
 next_rev:=coalesce(a.revision,0)+1;
 if a.code=normalized then
   update private.referral_aliases_v1 set expires_at=p_expires, benefit_days=p_benefit_days, revision=next_rev where code=normalized;
 else
   update private.referral_aliases_v1 set retired_at=current_at where profile_id=p_profile and retired_at is null;
   insert into private.referral_aliases_v1(code,profile_id,starts_at,expires_at,benefit_days,revision) values(normalized,p_profile,current_at,p_expires,p_benefit_days,next_rev);
 end if;
 insert into private.referral_alias_audit_v1(profile_id,revision,actor,code,expires_at,benefit_days,changed_at) values(p_profile,next_rev,auth.uid(),normalized,p_expires,p_benefit_days,current_at);
 return public.owner_read_referral_alias_v1(p_profile);
end $function$;

-- Stage actual MD5 469635fe357550aa1b7c631290e59e4d
CREATE OR REPLACE FUNCTION public.owner_read_referral_alias_by_public_id_v1(p_public_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE profile uuid; result jsonb;
BEGIN
 PERFORM private.assert_web_runtime_founder_v1();
 IF p_public_id IS NULL OR p_public_id<1 THEN RAISE EXCEPTION 'Valid permanent ID required'; END IF;
 SELECT id INTO STRICT profile FROM public.profiles WHERE public_id=p_public_id;
 result:=public.owner_read_referral_alias_v1(profile);
 RETURN result||jsonb_build_object('public_id',p_public_id::text,'revision',result->>'revision');
END $function$;

-- Stage actual MD5 dfe17cd632cd29a69d98818ecf2259e8
CREATE OR REPLACE FUNCTION public.owner_save_referral_alias_by_public_id_v1(p_public_id bigint, p_expected bigint, p_code text, p_expires timestamp with time zone, p_benefit_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE profile uuid; result jsonb;
BEGIN
 PERFORM private.assert_web_runtime_founder_v1();
 IF p_public_id IS NULL OR p_public_id<1 OR p_expected IS NULL OR p_expected<0 THEN
  RAISE EXCEPTION 'Valid permanent ID and revision required';
 END IF;
 SELECT id INTO STRICT profile FROM public.profiles WHERE public_id=p_public_id FOR UPDATE;
 result:=public.owner_save_referral_alias_v1(profile,p_expected,p_code,p_expires,p_benefit_days);
 RETURN result||jsonb_build_object('public_id',p_public_id::text,'revision',result->>'revision');
END $function$;

-- Stage actual MD5 bdf35e516ba7a6cca12ef87e74f535ab
CREATE OR REPLACE FUNCTION public.claim_referral(p_inviter text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); supplied text:=upper(btrim(coalesce(p_inviter,'')));
 invite_exact boolean:=left(supplied,7)='FRPLAY:';
 inviter public.profiles%rowtype; target uuid; used_code text; used_rev bigint; used_days integer; alias private.referral_aliases_v1%rowtype; current_at timestamptz;
begin
 if actor is null then raise exception 'Not authenticated'; end if;
 if supplied='' then raise exception 'Enter an invite code or permanent ID'; end if;
 if invite_exact then
   if supplied !~ '^FRPLAY:[A-F0-9]{10}$' then raise exception 'Invalid invite code or permanent ID'; end if;
   supplied:=substring(supplied from 8);
 end if;
 if exists(select 1 from public.referrals where invitee_id=actor) then raise exception 'An inviter is already linked to this ID'; end if;
 target:=private.referral_alias_owner_v1(supplied);
 if target is null then raise exception 'Invalid invite code or permanent ID'; end if;
 if target=actor then raise exception 'You cannot use your own invite code'; end if;
 -- Share-lock the inviter; Owner edits take an update lock on the same row.
 select p.* into inviter from public.profiles p where p.id=target for share;
 if not found then raise exception 'Invite code unavailable'; end if;
 if private.referral_alias_owner_v1(supplied) is distinct from target then raise exception 'Invite changed. Retry.'; end if;
 current_at:=clock_timestamp();
 select a.* into alias from private.referral_aliases_v1 a where a.code=supplied;
 if found then
   if alias.retired_at is not null or alias.starts_at>current_at or alias.expires_at<=current_at then raise exception 'Invite code has expired'; end if;
   used_code:=alias.code; used_rev:=alias.revision; used_days:=alias.benefit_days;
 elsif upper(inviter.invite_code)=supplied then
   if exists(select 1 from private.referral_aliases_v1 a where a.profile_id=target) then raise exception 'Invite code has expired'; end if;
   used_code:=inviter.invite_code;
 elsif invite_exact then
   raise exception 'Invalid invite code or permanent ID';
 else
   -- Preserve legacy permanent ID attribution, without promising code-specific benefit.
   used_code:=inviter.invite_code;
 end if;
 insert into public.referrals(invitee_id,inviter_id,invite_code,alias_policy_revision,alias_benefit_days)
 values(actor,target,used_code,used_rev,used_days)
 on conflict (invitee_id) do nothing;
 if not found then raise exception 'An inviter is already linked to this ID'; end if;
 return jsonb_build_object('linked',true,'inviter_public_id',inviter.public_id,'inviter_name',inviter.display_name);
end $function$;

-- Stage actual MD5 ab82fb84b360a9e46d8ad1226c1b2d67
CREATE OR REPLACE FUNCTION public.load_my_referral_dashboard()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with me as (
 select p.id,p.public_id,p.display_name,case when a.code is null then p.invite_code when (a.expires_at is null or a.expires_at>statement_timestamp()) and a.starts_at<=statement_timestamp() and not exists (select 1 from public.profiles q where q.id<>p.id and upper(q.invite_code)=a.code) then a.code else null end invite_code from public.profiles p left join private.referral_aliases_v1 a on a.profile_id=p.id and a.retired_at is null where p.id=auth.uid()
), linked as (
 select jsonb_build_object('public_id',p.public_id,'display_name',p.display_name,'invite_code',r.invite_code,'linked_at',r.created_at) value
 from public.referrals r join public.profiles p on p.id=r.inviter_id where r.invitee_id=auth.uid()
), invited as (
 select coalesce(jsonb_agg(jsonb_build_object('public_id',p.public_id,'display_name',p.display_name,'avatar_url',p.avatar_url,'joined_at',r.created_at) order by r.created_at desc),'[]'::jsonb) value
 from public.referrals r join public.profiles p on p.id=r.invitee_id where r.inviter_id=auth.uid()
)
select jsonb_build_object(
 'my_public_id',me.public_id,'my_invite_code',me.invite_code,'my_name',me.display_name,
 'linked_inviter',(select value from linked limit 1),
 'invite_count',jsonb_array_length((select value from invited)),
 'invitees',(select value from invited)
) from me;
$function$;

-- Existing public user API ACL; private alias resolver and UUID helper denied to client/service.
revoke all on function private.referral_alias_owner_v1(text) from public, anon, authenticated, service_role;
revoke all on function public.owner_read_referral_alias_v1(uuid) from public, anon, authenticated, service_role;
revoke all on function public.owner_save_referral_alias_v1(uuid,bigint,text,timestamptz,integer) from public, anon, authenticated, service_role;
revoke all on function public.owner_read_referral_alias_by_public_id_v1(bigint) from public, anon, authenticated, service_role;
grant execute on function public.owner_read_referral_alias_by_public_id_v1(bigint) to authenticated;
revoke all on function public.owner_save_referral_alias_by_public_id_v1(bigint,bigint,text,timestamptz,integer) from public, anon, authenticated, service_role;
grant execute on function public.owner_save_referral_alias_by_public_id_v1(bigint,bigint,text,timestamptz,integer) to authenticated;
revoke all on function public.claim_referral(text) from public, anon, authenticated;
grant execute on function public.claim_referral(text) to authenticated;
revoke all on function public.load_my_referral_dashboard() from public, anon, authenticated;
grant execute on function public.load_my_referral_dashboard() to authenticated;

-- Preserve all existing first-signup profile fields, country gate and actor scope; exact Stage onboarding body.
CREATE OR REPLACE FUNCTION public.complete_onboarding(p_name text, p_gender gender_type, p_country_code text, p_bio text DEFAULT ''::text, p_invite_code text DEFAULT NULL::text)
 RETURNS profiles
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  result public.profiles;
  supplied text := upper(btrim(coalesce(p_invite_code,'')));
  invite_exact boolean := left(supplied,7)='FRPLAY:';
begin
  if invite_exact and supplied !~ '^FRPLAY:[A-F0-9]{10}$' then raise exception 'Invalid invite code or permanent ID'; end if;
  if char_length(btrim(coalesce(p_name,''))) < 2 or char_length(p_name) > 40 then
    raise exception 'Display name must be 2 to 40 characters';
  end if;
  if upper(btrim(coalesce(p_country_code,''))) !~ '^[A-Z]{2}$' then
    raise exception 'Choose a valid country';
  end if;

  perform set_config('app.onboarding_country','1',true);
  update public.profiles
     set display_name=btrim(p_name),
         gender=p_gender,
         country_code=upper(btrim(p_country_code)),
         bio=btrim(coalesce(p_bio,''))
   where id=auth.uid()
     and (not invite_exact or country_code is null)
   returning * into result;

  if result.id is null then
    if invite_exact and auth.uid() is not null then raise exception 'Invite attribution is only available during first sign-up'; end if;
    raise exception 'Not authenticated';
  end if;

  if supplied <> '' then
    perform public.claim_referral(supplied);
  end if;
  return result;
end
$function$;

-- Canonical RPC/first-signup path now exclusively creates client referral links.
-- Service-role administrative access remains unchanged; no policy or reading permissions are modified.
revoke insert on table public.referrals from public, anon, authenticated;
revoke insert (invitee_id,inviter_id,invite_code,created_at,alias_policy_revision,alias_benefit_days) on table public.referrals from public, anon, authenticated;
do $verify$
begin
 if has_table_privilege('anon','public.referrals','insert') or has_table_privilege('authenticated','public.referrals','insert')
 or has_any_column_privilege('anon','public.referrals','insert') or has_any_column_privilege('authenticated','public.referrals','insert')
 or has_table_privilege('anon','private.referral_aliases_v1','select') or has_table_privilege('authenticated','private.referral_aliases_v1','insert') or has_table_privilege('service_role','private.referral_aliases_v1','insert')
 or has_function_privilege('anon','public.claim_referral(text)','execute') or has_function_privilege('authenticated','private.referral_alias_owner_v1(text)','execute')
 or not has_function_privilege('authenticated','public.owner_save_referral_alias_by_public_id_v1(bigint,bigint,text,timestamptz,integer)','execute')
 or not has_function_privilege('authenticated','public.complete_onboarding(text,public.gender_type,text,text,text)','execute')
 then raise exception 'Referral parity verification failed; abort transaction';end if;
end;
$verify$;
commit;
