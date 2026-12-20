-- Independent app-entry presentation policy. Not a staff privilege or feature flag.
-- The generic Owner/Co-Owner feature setter cannot reach this private singleton.
create table private.owner_center_entry_policy (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default true,
 updated_at timestamptz not null default clock_timestamp(),
 updated_by uuid
);
alter table private.owner_center_entry_policy enable row level security;
revoke all on table private.owner_center_entry_policy from public,anon,authenticated,service_role;
insert into private.owner_center_entry_policy(singleton,enabled) values(true,true);

create function public.load_owner_center_entry_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform private.assert_web_runtime_founder_v1();
 return (select jsonb_build_object('key','owner_center_entry','enabled',enabled,'revision',updated_at)
 from private.owner_center_entry_policy where singleton);
end $$;
revoke all on function public.load_owner_center_entry_v1() from public,anon,authenticated,service_role;
grant execute on function public.load_owner_center_entry_v1() to authenticated;

create function public.owner_load_web_runtime_controls_v3() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform private.assert_web_runtime_founder_v1();
 return public.owner_load_web_runtime_controls_v2() || jsonb_build_array(public.load_owner_center_entry_v1());
end $$;
revoke all on function public.owner_load_web_runtime_controls_v3() from public,anon,authenticated,service_role;
grant execute on function public.owner_load_web_runtime_controls_v3() to authenticated;

create function public.owner_save_web_runtime_control_v3(p_key text,p_enabled boolean,p_expected_updated_at timestamptz,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid; prior private.owner_center_entry_policy%rowtype; saved private.owner_center_entry_policy%rowtype; next_revision timestamptz;
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_key is distinct from 'owner_center_entry' then
  return public.owner_save_web_runtime_control_v2(p_key,p_enabled,p_expected_updated_at,p_reason);
 end if;
 if p_enabled is null or p_expected_updated_at is null or not isfinite(p_expected_updated_at)
 or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500 then
  raise exception 'INVALID_RUNTIME_CONTROL' using errcode='22023';
 end if;
 select * into strict prior from private.owner_center_entry_policy where singleton for update;
 perform private.assert_web_runtime_founder_v1();
 if prior.updated_at is distinct from p_expected_updated_at then raise exception 'STALE_RUNTIME_CONTROL' using errcode='40001'; end if;
 if prior.enabled is not distinct from p_enabled then return public.load_owner_center_entry_v1();end if;
 next_revision:=greatest(clock_timestamp(),prior.updated_at+interval '1 microsecond');
 update private.owner_center_entry_policy set enabled=p_enabled,updated_at=next_revision,updated_by=actor where singleton returning * into strict saved;
 if saved.enabled is distinct from p_enabled or saved.updated_at is distinct from next_revision or saved.updated_by is distinct from actor then
  raise exception 'RUNTIME_CONTROL_UNVERIFIED' using errcode='22000';
 end if;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'runtime_flag.web_control','app_entry','owner_center_entry',
 jsonb_build_object('enabled',prior.enabled,'revision',prior.updated_at),
 jsonb_build_object('enabled',saved.enabled,'revision',saved.updated_at),jsonb_build_object('reason',btrim(p_reason)));
 return public.load_owner_center_entry_v1();
end $$;
revoke all on function public.owner_save_web_runtime_control_v3(text,boolean,timestamptz,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_save_web_runtime_control_v3(text,boolean,timestamptz,text) to authenticated;
