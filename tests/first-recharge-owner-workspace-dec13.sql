BEGIN;SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;b uuid;s jsonb;r jsonb;cfg jsonb;old_tiers jsonb;old_version bigint;rev bigint;bad jsonb;
begin
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;
 select id into b from public.profiles where id<>a and status='active' limit 1;
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 s:=public.owner_load_first_recharge_workspace_v2();
 if s->>'enabled'<>'false' or s->>'history_approved'<>'false' then raise exception 'FIRST_RECHARGE_CURRENT_POLICY_NOT_OFF';end if;
 old_version:=(s->>'policy_version')::bigint;rev:=(s->>'revision')::bigint;
 select jsonb_agg(to_jsonb(t) order by threshold_coins) into old_tiers from private.first_recharge_tiers_v2 t where policy_version=old_version;
 cfg:=jsonb_build_object('enabled',false,'self_recharge_policy','excluded','tiers',jsonb_set(s->'tiers','{0,bonus_coins}','"12345"'));
 r:=public.owner_save_first_recharge_policy_v2(cfg,rev,'Rollback future tier edit qualification');
 if r->>'enabled'<>'false' or r->>'history_approved'<>'false' or (r->>'policy_version')::bigint<>old_version+1 or (r->>'revision')::bigint<>rev+1 or r->'tiers'->0->>'bonus_coins'<>'12345' then raise exception 'OWNER_VERSIONED_TIER_EDIT_INVALID';end if;
 if (select jsonb_agg(to_jsonb(t) order by threshold_coins) from private.first_recharge_tiers_v2 t where policy_version=old_version)<>old_tiers then raise exception 'HISTORICAL_TIER_MUTATED';end if;
 begin perform public.owner_save_first_recharge_policy_v2(cfg,rev,'Rollback stale revision qualification');raise exception 'STALE_FIRST_RECHARGE_POLICY_ALLOWED';exception when serialization_failure then null;end;
 -- Visibility has its own saved switch and is covered by the same server revision.
 update public.feature_flags set enabled=true where key='first_recharge_claim';
 begin perform public.owner_save_first_recharge_policy_v2(cfg,(r->>'revision')::bigint,'Rollback external visibility revision rejection');raise exception 'EXTERNAL_VISIBILITY_CHANGE_OVERWRITTEN';exception when serialization_failure then null;end;
 update public.feature_flags set enabled=false where key='first_recharge_claim';
 r:=public.owner_load_first_recharge_workspace_v2();
 bad:=jsonb_set(cfg,'{tiers,0,bonus_coins}','"1000000001"');
 begin perform public.owner_save_first_recharge_policy_v2(bad,(r->>'revision')::bigint,'Rollback excessive reward rejection');raise exception 'EXCESSIVE_REWARD_ALLOWED';exception when invalid_parameter_value then null;end;
 begin perform public.owner_save_first_recharge_policy_v2(jsonb_set(cfg,'{enabled}','true'),(r->>'revision')::bigint,'Rollback unreviewed enable rejection');raise exception 'UNREVIEWED_PROGRAM_ENABLED';exception when invalid_parameter_value then null;end;
 -- Insert an unregistered canonical-source fixture in a deliberately rolled-back subtransaction.
 begin
  insert into private.seller_transfers(seller_id,recipient_id,coin_amount,seller_balance_after,note) values(a,b,1,0,'Rollback readiness-gap fixture');
  s:=public.owner_load_first_recharge_workspace_v2();
  if s->'history'->>'ready'<>'false' then raise exception 'HISTORY_GAP_REPORTED_READY';end if;
  begin perform public.owner_approve_first_recharge_history_v2((s->>'revision')::bigint,s->>'history_fingerprint','Rollback unready history rejection');raise exception 'UNREADY_HISTORY_APPROVED';exception when invalid_parameter_value then null;end;
  raise exception 'TEST_READINESS_SUBTRANSACTION_DONE' using errcode='P0004';
 exception when assert_failure then if sqlerrm<>'TEST_READINESS_SUBTRANSACTION_DONE' then raise;end if;
 end;
 s:=public.owner_load_first_recharge_workspace_v2();
 begin perform public.owner_approve_first_recharge_history_v2((s->>'revision')::bigint,repeat('0',64),'Rollback fingerprint rejection');raise exception 'WRONG_HISTORY_FINGERPRINT_APPROVED';exception when serialization_failure then null;end;
 if s->'history'->>'ready'='true' then
  r:=public.owner_approve_first_recharge_history_v2((s->>'revision')::bigint,s->>'history_fingerprint','Rollback qualified canonical history approval');
  if r->>'history_approved'<>'true' or r->>'enabled'<>'false' then raise exception 'HISTORY_APPROVAL_ACTIVATED_PROGRAM';end if;
  r:=public.owner_save_first_recharge_policy_v2(jsonb_set(cfg,'{enabled}','true'),(r->>'revision')::bigint,'Rollback explicit enable qualification');
  if r->>'enabled'<>'true' then raise exception 'QUALIFIED_EXPLICIT_ENABLE_FAILED';end if;
 end if;
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 begin perform public.owner_load_first_recharge_workspace_v2();raise exception 'NONFOUNDER_POLICY_READ_ALLOWED';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.owner_approve_first_recharge_history_v2(bigint,text,text)','EXECUTE') then raise exception 'ANON_HISTORY_APPROVAL_ALLOWED';end if;
end $test$;
SELECT 'PASS: OFF and history flags preserved on edit, append-only custom tier version, historical rows unchanged, reward cap/stale CAS/unreviewed enable denied, actual history gap/fingerprint guards, separate history approval and explicit enable, Founder/private ACL; rollback only' result;
ROLLBACK;
