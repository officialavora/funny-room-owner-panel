-- Detached Stage direct-write guard; no data writes. Apply independently only after exact source acceptance.
begin;
do $guard$
begin
 if md5(pg_get_functiondef('public.complete_onboarding(text,public.gender_type,text,text,text)'::regprocedure)) is distinct from '0b759c21299915f5466d4f32d64f61f4'
 or md5(pg_get_functiondef('public.claim_referral(text)'::regprocedure)) is distinct from 'bdf35e516ba7a6cca12ef87e74f535ab'
 or to_regclass('private.referral_aliases_v1') is null then raise exception 'Stage referral source changed; no write performed';end if;
end;$guard$;
revoke insert on table public.referrals from public, anon, authenticated;
revoke insert (invitee_id,inviter_id,invite_code,created_at,alias_policy_revision,alias_benefit_days) on table public.referrals from public, anon, authenticated;
do $verify$
begin
 if has_table_privilege('anon','public.referrals','insert') or has_table_privilege('authenticated','public.referrals','insert')
 or has_any_column_privilege('anon','public.referrals','insert') or has_any_column_privilege('authenticated','public.referrals','insert')
 or not has_function_privilege('authenticated','public.claim_referral(text)','execute')
 or not has_function_privilege('authenticated','public.complete_onboarding(text,public.gender_type,text,text,text)','execute')
 then raise exception 'Stage referral permission verification failed';end if;
end;$verify$;
commit;
