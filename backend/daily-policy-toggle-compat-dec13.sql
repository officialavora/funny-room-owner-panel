-- Compatibility entry for the retained native daily-policy pause/resume action.
-- Delegate the existing campaign policy; never reset cohort cutoff, account age, amounts or receipts.
create function public.owner_set_new_user_coin_enabled_v1(p_enabled boolean,p_expected_updated_at timestamptz,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
begin
 perform private.assert_web_runtime_founder_v1();
 if p_enabled is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'DAILY_POLICY_REQUEST_INVALID' using errcode='22023';end if;
 return public.owner_save_daily_coin_policy_v1(jsonb_build_object('enabled',p_enabled),p_expected_updated_at,btrim(p_reason));
end $fn$;
revoke all on function public.owner_set_new_user_coin_enabled_v1(boolean,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_set_new_user_coin_enabled_v1(boolean,timestamptz,text) to authenticated;
