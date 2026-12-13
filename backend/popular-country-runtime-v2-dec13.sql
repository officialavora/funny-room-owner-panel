CREATE OR REPLACE FUNCTION public.owner_load_web_runtime_controls_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 perform private.assert_web_runtime_founder_v1();
 return (select coalesce(jsonb_agg(jsonb_build_object('key',key,'enabled',enabled,'revision',updated_at) order by key),'[]'::jsonb)
  from public.feature_flags where key in ('room_rocket','lucky_gifts'));
end $function$
;
CREATE OR REPLACE FUNCTION public.owner_save_web_runtime_control_v1(p_key text, p_enabled boolean, p_expected_updated_at timestamp with time zone, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; before_row public.feature_flags%rowtype; after_row public.feature_flags%rowtype; next_revision timestamptz;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_key is null or p_key not in ('room_rocket','lucky_gifts') or p_enabled is null
 or p_expected_updated_at is null or not isfinite(p_expected_updated_at) or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500 then
  raise exception 'INVALID_RUNTIME_CONTROL' using errcode='22023';
 end if;
 select * into before_row from public.feature_flags where key=p_key for update;
 if not found then raise exception 'RUNTIME_CONTROL_UNAVAILABLE' using errcode='22023'; end if;
 perform private.assert_web_runtime_founder_v1();
 if before_row.updated_at is distinct from p_expected_updated_at then
  raise exception 'STALE_RUNTIME_CONTROL' using errcode='40001';
 end if;
 if before_row.enabled is not distinct from p_enabled then
  return jsonb_build_object('key',p_key,'enabled',before_row.enabled,'revision',before_row.updated_at);
 end if;
 -- Validate an enabled Rocket policy without normalizing or overwriting its
 -- existing config. The legacy setter normalizes Stage config even for a
 -- boolean-only save, so this narrow entry updates only its three named fields.
 if p_key='room_rocket' and p_enabled then perform private.rocket_policy(before_row.config);end if;
 next_revision:=greatest(clock_timestamp(),before_row.updated_at+interval '1 microsecond');
 update public.feature_flags set enabled=p_enabled,updated_at=next_revision,updated_by=actor
 where key=p_key returning * into strict after_row;
 if after_row.enabled is distinct from p_enabled or after_row.config is distinct from before_row.config
 or after_row.updated_by is distinct from actor or after_row.updated_at is distinct from next_revision then
  raise exception 'RUNTIME_CONTROL_UNVERIFIED' using errcode='22000';
 end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'runtime_flag.web_control','feature_flag',p_key,
  jsonb_build_object('enabled',before_row.enabled,'revision',before_row.updated_at),
  jsonb_build_object('enabled',p_enabled,'revision',next_revision),jsonb_build_object('reason',btrim(p_reason)));
 return jsonb_build_object('key',p_key,'enabled',p_enabled,'revision',next_revision);
end $function$
;

CREATE OR REPLACE FUNCTION public.owner_load_web_runtime_controls_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 perform private.assert_web_runtime_founder_v1();
 return (select coalesce(jsonb_agg(jsonb_build_object('key',key,'enabled',enabled,'revision',updated_at) order by key),'[]'::jsonb)
  from public.feature_flags where key in ('room_rocket','lucky_gifts','popular_country_room_counts'));
end $function$
;
CREATE OR REPLACE FUNCTION public.owner_save_web_runtime_control_v2(p_key text, p_enabled boolean, p_expected_updated_at timestamp with time zone, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid; before_row public.feature_flags%rowtype; after_row public.feature_flags%rowtype; next_revision timestamptz;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_key is null or p_key not in ('room_rocket','lucky_gifts','popular_country_room_counts') or p_enabled is null
 or p_expected_updated_at is null or not isfinite(p_expected_updated_at) or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500 then
  raise exception 'INVALID_RUNTIME_CONTROL' using errcode='22023';
 end if;
 select * into before_row from public.feature_flags where key=p_key for update;
 if not found then raise exception 'RUNTIME_CONTROL_UNAVAILABLE' using errcode='22023'; end if;
 perform private.assert_web_runtime_founder_v1();
 if before_row.updated_at is distinct from p_expected_updated_at then
  raise exception 'STALE_RUNTIME_CONTROL' using errcode='40001';
 end if;
 if before_row.enabled is not distinct from p_enabled then
  return jsonb_build_object('key',p_key,'enabled',before_row.enabled,'revision',before_row.updated_at);
 end if;
 -- Validate an enabled Rocket policy without normalizing or overwriting its
 -- existing config. The legacy setter normalizes Stage config even for a
 -- boolean-only save, so this narrow entry updates only its three named fields.
 if p_key='room_rocket' and p_enabled then perform private.rocket_policy(before_row.config);end if;
 next_revision:=greatest(clock_timestamp(),before_row.updated_at+interval '1 microsecond');
 update public.feature_flags set enabled=p_enabled,updated_at=next_revision,updated_by=actor
 where key=p_key returning * into strict after_row;
 if after_row.enabled is distinct from p_enabled or after_row.config is distinct from before_row.config
 or after_row.updated_by is distinct from actor or after_row.updated_at is distinct from next_revision then
  raise exception 'RUNTIME_CONTROL_UNVERIFIED' using errcode='22000';
 end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'runtime_flag.web_control','feature_flag',p_key,
  jsonb_build_object('enabled',before_row.enabled,'revision',before_row.updated_at),
  jsonb_build_object('enabled',p_enabled,'revision',next_revision),jsonb_build_object('reason',btrim(p_reason)));
 return jsonb_build_object('key',p_key,'enabled',p_enabled,'revision',next_revision);
end $function$
;

revoke all on function public.owner_load_web_runtime_controls_v2(),public.owner_save_web_runtime_control_v2(text,boolean,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_web_runtime_controls_v2(),public.owner_save_web_runtime_control_v2(text,boolean,timestamptz,text) to authenticated;
notify pgrst,'reload schema';
