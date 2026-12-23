-- Detached prospective invite-code enable/disable extension.
-- Requires exact Stage alias authority (or verified Production parity), and direct-client insert guard already applied.
begin;
do $guard$
begin
 if md5(pg_get_functiondef('public.owner_read_referral_alias_v1(uuid)'::regprocedure)) is distinct from '3f002a2894b28ae664351584bf6f985d'
 or md5(pg_get_functiondef('public.owner_save_referral_alias_v1(uuid,bigint,text,timestamptz,integer)'::regprocedure)) is distinct from '0e5ccd991774da35abdd4143b9b892ac'
 or md5(pg_get_functiondef('public.load_my_referral_dashboard()'::regprocedure)) is distinct from 'ab82fb84b360a9e46d8ad1226c1b2d67'
 or md5(pg_get_functiondef('public.claim_referral(text)'::regprocedure)) is distinct from 'bdf35e516ba7a6cca12ef87e74f535ab'
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or to_regprocedure('public.owner_disable_referral_alias_by_public_id_v1(bigint,bigint)') is not null
 or exists(select 1 from information_schema.columns where table_schema='private' and table_name='referral_alias_audit_v1' and column_name='action')
 or has_any_column_privilege('authenticated','public.referrals','insert') or has_any_column_privilege('anon','public.referrals','insert')
 then raise exception 'Invite code disable preflight changed; review exact source and ACL';end if;
end;
$guard$;
-- Existing records get NULL only; no history update or reward grant.
alter table private.referral_alias_audit_v1 add column action text check (action in ('save','disable'));
CREATE OR REPLACE FUNCTION public.owner_read_referral_alias_v1(p_profile uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.profiles%rowtype; a private.referral_aliases_v1%rowtype; latest private.referral_aliases_v1%rowtype; rev bigint; state text; current_at timestamptz:=statement_timestamp();
begin
 if auth.uid() is null or not coalesce(private.is_founder(auth.uid()),false) then raise exception 'Founder required'; end if;
 select * into p from public.profiles where id=p_profile;
 if not found then raise exception 'Profile unavailable'; end if;
 select * into a from private.referral_aliases_v1 where profile_id=p_profile and retired_at is null;
 select * into latest from private.referral_aliases_v1 where profile_id=p_profile order by revision desc limit 1;
 select coalesce(max(revision),0) into rev from private.referral_alias_audit_v1 where profile_id=p_profile;
 if (latest.code is null and rev<>0) or (latest.code is not null and latest.revision>rev) or (a.code is not null and a.revision<>rev) then raise exception 'Invite policy history unavailable'; end if;
 state:=case when a.code is not null then case when a.starts_at>current_at then 'scheduled' when a.expires_at is not null and a.expires_at<=current_at then 'expired' else 'active' end when latest.code is not null then 'disabled' else 'legacy' end;
 return jsonb_build_object('profile_id',p.id,'public_id',p.public_id,'code',coalesce(a.code,latest.code,p.invite_code),'expires_at',case when a.code is not null then a.expires_at else latest.expires_at end,'benefit_days',coalesce(a.benefit_days,latest.benefit_days),'revision',rev,'alias_state',state,'activates_benefit',false);
end $function$;

CREATE OR REPLACE FUNCTION public.owner_save_referral_alias_v1(p_profile uuid, p_expected bigint, p_code text, p_expires timestamp with time zone, p_benefit_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.profiles%rowtype; a private.referral_aliases_v1%rowtype; normalized text:=upper(btrim(coalesce(p_code,''))); current_at timestamptz; next_rev bigint; current_rev bigint; latest_rev bigint;
begin
 if auth.uid() is null or not coalesce(private.is_founder(auth.uid()),false) then raise exception 'Founder required'; end if;
 select * into p from public.profiles where id=p_profile for update;
 if not found then raise exception 'Profile unavailable'; end if;
 select * into a from private.referral_aliases_v1 where profile_id=p_profile and retired_at is null;
 select coalesce(max(revision),0) into current_rev from private.referral_alias_audit_v1 where profile_id=p_profile;
 select coalesce(max(revision),0) into latest_rev from private.referral_aliases_v1 where profile_id=p_profile;
 if (latest_rev=0 and current_rev<>0) or latest_rev>current_rev or (a.code is not null and a.revision<>current_rev) then raise exception 'Invite policy history unavailable'; end if;
 if p_expected is distinct from current_rev then raise exception 'Invite policy changed. Reload.'; end if;
 current_at:=clock_timestamp();
 if normalized !~ '^[A-F0-9]{10}$' or (normalized !~ '[A-F]' and normalized<>upper(p.invite_code)) then raise exception 'Invalid invite code'; end if;
 if p_benefit_days is null or p_benefit_days not between 0 and 3650 or (p_expires is not null and (not isfinite(p_expires) or p_expires<=current_at)) then raise exception 'Invalid invite policy'; end if;
 if exists(select 1 from public.profiles q where q.id<>p_profile and upper(q.invite_code)=normalized) then raise exception 'Invite code unavailable'; end if;
 if a.code is distinct from normalized and exists(select 1 from private.referral_aliases_v1 where code=normalized) then raise exception 'Invite code unavailable'; end if;
 if current_rev>0 and a.code is distinct from normalized and normalized=upper(p.invite_code) then raise exception 'Invite code unavailable'; end if;
 next_rev:=current_rev+1;
 if a.code=normalized then
   update private.referral_aliases_v1 set expires_at=p_expires, benefit_days=p_benefit_days, revision=next_rev where code=normalized;
 else
   update private.referral_aliases_v1 set retired_at=current_at where profile_id=p_profile and retired_at is null;
   insert into private.referral_aliases_v1(code,profile_id,starts_at,expires_at,benefit_days,revision) values(normalized,p_profile,current_at,p_expires,p_benefit_days,next_rev);
 end if;
 insert into private.referral_alias_audit_v1(profile_id,revision,actor,code,expires_at,benefit_days,changed_at,action) values(p_profile,next_rev,auth.uid(),normalized,p_expires,p_benefit_days,current_at,'save');
 -- The mutation uses wall-clock time after its profile lock. A STABLE
 -- read RPC sees the outer statement's earlier timestamp, which can report
 -- our freshly saved alias as scheduled. Keep read RPC semantics unchanged
 -- and report the just-committed mutation's current active/expired state.
 return public.owner_read_referral_alias_v1(p_profile)||jsonb_build_object('alias_state',case when p_expires is not null and p_expires<=clock_timestamp() then 'expired' else 'active' end);
end $function$;

CREATE OR REPLACE FUNCTION public.load_my_referral_dashboard()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with me as (
 select p.id,p.public_id,p.display_name,case when a.code is null then case when exists(select 1 from private.referral_aliases_v1 retired where retired.profile_id=p.id) then null else p.invite_code end when (a.expires_at is null or a.expires_at>statement_timestamp()) and a.starts_at<=statement_timestamp() and not exists (select 1 from public.profiles q where q.id<>p.id and upper(q.invite_code)=a.code) then a.code else null end invite_code from public.profiles p left join private.referral_aliases_v1 a on a.profile_id=p.id and a.retired_at is null where p.id=auth.uid()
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

CREATE OR REPLACE FUNCTION public.owner_disable_referral_alias_by_public_id_v1(p_public_id bigint, p_expected bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; p public.profiles%rowtype; a private.referral_aliases_v1%rowtype;
 latest_rev bigint; current_rev bigint; next_rev bigint; current_at timestamptz; used_code text; used_expiry timestamptz; used_days integer;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_public_id is null or p_public_id<1 or p_expected is null or p_expected<0 then raise exception 'Valid permanent ID and revision required';end if;
 select * into p from public.profiles where public_id=p_public_id for update;
 if not found then raise exception 'Profile unavailable';end if;
 select * into a from private.referral_aliases_v1 where profile_id=p.id and retired_at is null;
 select coalesce(max(revision),0) into current_rev from private.referral_alias_audit_v1 where profile_id=p.id;
 select coalesce(max(revision),0) into latest_rev from private.referral_aliases_v1 where profile_id=p.id;
 if (latest_rev=0 and current_rev<>0) or latest_rev>current_rev or (a.code is not null and a.revision<>current_rev) then raise exception 'Invite policy history unavailable';end if;
 if p_expected is distinct from current_rev then raise exception 'Invite policy changed. Reload.';end if;
 if a.code is null and current_rev>0 then raise exception 'Invite code is already disabled';end if;
 current_at:=clock_timestamp();next_rev:=current_rev+1;
 if a.code is not null then
   update private.referral_aliases_v1 set retired_at=current_at where code=a.code and profile_id=p.id and retired_at is null;
   if not found then raise exception 'Invite policy changed. Reload.';end if;
   used_code:=a.code;used_expiry:=a.expires_at;used_days:=a.benefit_days;
 else
   used_code:=upper(btrim(coalesce(p.invite_code,'')));
   if used_code !~ '^[A-F0-9]{10}$' then raise exception 'Legacy invite code unavailable';end if;
   if private.referral_alias_owner_v1(used_code) is distinct from p.id or exists(select 1 from private.referral_aliases_v1 where code=used_code) then raise exception 'Invite code unavailable';end if;
   -- Legacy-only code tombstone; no active alias and no benefit grant is created.
   used_expiry:=null;used_days:=0;
   insert into private.referral_aliases_v1(code,profile_id,starts_at,expires_at,retired_at,benefit_days,revision)
   values(used_code,p.id,current_at,null,current_at,0,next_rev);
 end if;
 insert into private.referral_alias_audit_v1(profile_id,revision,actor,code,expires_at,benefit_days,changed_at,action)
 values(p.id,next_rev,actor,used_code,used_expiry,used_days,current_at,'disable');
 return public.owner_read_referral_alias_by_public_id_v1(p_public_id);
end
$function$;

revoke all on function public.owner_disable_referral_alias_by_public_id_v1(bigint,bigint) from public,anon,authenticated,service_role;
grant execute on function public.owner_disable_referral_alias_by_public_id_v1(bigint,bigint) to authenticated;
do $verify$
begin
 if has_function_privilege('anon','public.owner_disable_referral_alias_by_public_id_v1(bigint,bigint)','execute')
 or has_function_privilege('service_role','public.owner_disable_referral_alias_by_public_id_v1(bigint,bigint)','execute')
 or not has_function_privilege('authenticated','public.owner_disable_referral_alias_by_public_id_v1(bigint,bigint)','execute')
 then raise exception 'Invite disable permission verification failed';end if;
end;
$verify$;
commit;
