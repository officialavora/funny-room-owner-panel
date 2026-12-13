CREATE OR REPLACE FUNCTION public.owner_load_signup_coin_policy_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p private.daily_coin_grant_policy%rowtype;
begin
 perform private.assert_web_runtime_founder_v1();
 select * into strict p from private.daily_coin_grant_policy where singleton;
 return jsonb_build_object('enabled',p.enabled,'amount',p.signup_amount,'revision',p.updated_at);
end $function$;


CREATE OR REPLACE FUNCTION public.owner_save_signup_coin_policy_v1(p_enabled boolean, p_amount bigint, p_expected_updated_at timestamp with time zone, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); oldp private.daily_coin_grant_policy%rowtype; newp private.daily_coin_grant_policy%rowtype;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_enabled is null or p_amount is null or p_amount not between 0 and 1000000000000
  or p_expected_updated_at is null or char_length(btrim(coalesce(p_reason,''))) not between 5 and 500 then
  raise exception 'INVALID_SIGNUP_POLICY' using errcode='22023';
 end if;
 select * into strict oldp from private.daily_coin_grant_policy where singleton for update;
 if oldp.updated_at is distinct from p_expected_updated_at then
  raise exception 'REVISION_CONFLICT_RELOAD' using errcode='40001';
 end if;
 if oldp.enabled is not distinct from p_enabled and oldp.signup_amount is not distinct from p_amount then
  return jsonb_build_object('enabled',oldp.enabled,'amount',oldp.signup_amount,'revision',oldp.updated_at);
 end if;
 update private.daily_coin_grant_policy set enabled=p_enabled,signup_amount=p_amount,
  updated_at=greatest(clock_timestamp(),oldp.updated_at+interval '1 microsecond'),updated_by=actor where singleton returning * into strict newp;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'owner_update_signup_coin_policy','daily_coin_grant_policy','singleton',
  jsonb_build_object('enabled',oldp.enabled,'signup_amount',oldp.signup_amount),
  jsonb_build_object('enabled',newp.enabled,'signup_amount',newp.signup_amount),
  jsonb_build_object('reason',btrim(p_reason)));
 return jsonb_build_object('enabled',newp.enabled,'amount',newp.signup_amount,'revision',newp.updated_at);
end $function$;

revoke all on function public.owner_load_signup_coin_policy_v1(),public.owner_save_signup_coin_policy_v1(boolean,bigint,timestamptz,text) from public,anon;
grant execute on function public.owner_load_signup_coin_policy_v1(),public.owner_save_signup_coin_policy_v1(boolean,bigint,timestamptz,text) to authenticated;
notify pgrst,'reload schema';

