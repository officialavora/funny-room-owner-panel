do $verify$
declare actor uuid; member uuid; initial jsonb; off_row jsonb; on_row jsonb; compare_before jsonb; restored jsonb; audits bigint; passed boolean:=false;
begin
 select a.user_id into actor from private.admin_roles a where a.role='owner' and a.protected limit 1;
 if actor is null then select a.user_id into actor from private.role_assignments a join private.role_definitions d on d.role_key=a.role_key and d.active where a.role_key='root_founder' and a.status in ('active','temporary') and (a.starts_at is null or a.starts_at<=now()) and (a.expires_at is null or a.expires_at>now()) limit 1;end if;
 if actor is null then raise exception 'NO_FOUNDER_FIXTURE';end if;
 if has_table_privilege('authenticated','private.owner_center_entry_policy','select') or has_table_privilege('authenticated','private.owner_center_entry_policy','update') or has_function_privilege('anon','public.load_owner_center_entry_v1()','execute') then raise exception 'PRIVILEGE_LEAK';end if;
 begin
  perform set_config('request.jwt.claim.sub','',true);perform set_config('request.jwt.claims','{}',true);
  begin perform public.load_owner_center_entry_v1();raise exception 'MISSING_ACTOR_ACCEPTED';exception when insufficient_privilege then null;end;
  member:=gen_random_uuid();
  perform set_config('request.jwt.claim.sub',member::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
  begin perform public.owner_save_web_runtime_control_v3('owner_center_entry',false,now(),'Unauthorized test only');raise exception 'UNAUTHORIZED_ACCEPTED';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub',actor::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated','is_anonymous',false)::text,true);
  initial:=public.load_owner_center_entry_v1();
  if initial->>'enabled'<>'true' then raise exception 'DEFAULT_CHANGED';end if;
  if jsonb_array_length(public.owner_load_web_runtime_controls_v2())<>3 or jsonb_array_length(public.owner_load_web_runtime_controls_v3())<>4 then raise exception 'V2_V3_PARITY';end if;
  compare_before:=public.owner_load_web_runtime_controls_v2();
  off_row:=public.owner_save_web_runtime_control_v3('owner_center_entry',false,(initial->>'revision')::timestamptz,'Rollback-only Stage visibility test');
  if off_row->>'enabled'<>'false' or off_row->>'revision'=initial->>'revision' then raise exception 'OFF_UNVERIFIED';end if;
  begin perform public.owner_save_web_runtime_control_v3('owner_center_entry',true,(initial->>'revision')::timestamptz,'Rollback-only stale edit test');raise exception 'STALE_ACCEPTED';exception when serialization_failure then null;end;
  on_row:=public.owner_save_web_runtime_control_v3('owner_center_entry',true,(off_row->>'revision')::timestamptz,'Rollback-only Stage visibility restore');
  if on_row->>'enabled'<>'true' or public.owner_load_web_runtime_controls_v2() is distinct from compare_before then raise exception 'RESTORE_OR_OTHER_FLAG_CHANGED';end if;
  select count(*) into audits from public.audit_log where target_type='app_entry' and target_id='owner_center_entry' and metadata->>'reason' like 'Rollback-only Stage visibility%';
  if audits<>2 then raise exception 'AUDIT_NOT_VERIFIED';end if;
  passed:=true;
  raise exception using errcode='PT999',message='rollback test';
 exception when sqlstate 'PT999' then
  if not passed then raise;end if;
 end;
 if (select updated_at from private.owner_center_entry_policy where singleton) is distinct from (initial->>'revision')::timestamptz then raise exception 'ROLLBACK_FAILED';end if;
end $verify$;
select enabled, (select count(*) from public.audit_log where target_type='app_entry' and target_id='owner_center_entry' and metadata->>'reason' like 'Rollback-only Stage visibility%') as persistent_test_audits, has_table_privilege('authenticated','private.owner_center_entry_policy','update') as direct_update_granted, 'rollback-only checks passed' as proof from private.owner_center_entry_policy where singleton;