-- Candidate for Staging qualification only. No flag states are changed on install.
create function public.owner_load_web_runtime_controls_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or auth.jwt()->>'is_anonymous'='true'
  or private.is_founder(auth.uid()) is distinct from true then
  raise exception 'FOUNDER_REQUIRED' using errcode='42501';
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('key', key,'enabled',enabled,'revision',updated_at) order by key),'[]'::jsonb)
  from public.feature_flags where key in ('room_rocket','lucky_gifts'));
end $$;
create function public.owner_save_web_runtime_control_v1(p_key text,p_enabled boolean,p_expected_updated_at timestamptz,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare old_state public.feature_flags%rowtype; result jsonb; actor uuid:=auth.uid();
begin
 if actor is null or auth.jwt()->>'is_anonymous'='true' or private.is_founder(actor) is distinct from true then
  raise exception 'FOUNDER_REQUIRED' using errcode='42501';
 end if;
 if p_key is null or p_key not in ('room_rocket','lucky_gifts') or p_enabled is null
 or p_expected_updated_at is null or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500 then
  raise exception 'INVALID_RUNTIME_CONTROL' using errcode='22023';
 end if;
 select * into strict old_state from public.feature_flags where key=p_key for update;
 if old_state.updated_at is distinct from p_expected_updated_at then
  raise exception 'STALE_RUNTIME_CONTROL' using errcode='40001';
 end if;
 if old_state.enabled is not distinct from p_enabled then
  return jsonb_build_object('key',p_key,'enabled',old_state.enabled,'revision',old_state.updated_at);
 end if;
 -- Use the same server authority and config-preserving command, without notifications.
 result:=public.owner_set_runtime_flag(p_key,p_enabled,'{}'::jsonb,false);
 if result->>'key' is distinct from p_key or (result->>'enabled')::boolean is distinct from p_enabled then
  raise exception 'RUNTIME_CONTROL_UNVERIFIED';
 end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'runtime_flag.web_control','feature_flag',p_key,
 jsonb_build_object('enabled',old_state.enabled),jsonb_build_object('enabled',p_enabled),jsonb_build_object('reason',btrim(p_reason)));
 return jsonb_build_object('key',p_key,'enabled',p_enabled,'revision',result->'updated_at');
end $$;
revoke all on function public.owner_load_web_runtime_controls_v1(),public.owner_save_web_runtime_control_v1(text,boolean,timestamptz,text) from public,anon,authenticated;
grant execute on function public.owner_load_web_runtime_controls_v1(),public.owner_save_web_runtime_control_v1(text,boolean,timestamptz,text) to authenticated;
