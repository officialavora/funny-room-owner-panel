BEGIN;DO $test$ DECLARE a uuid;p jsonb;after_row jsonb;r jsonb;BEGIN
select user_id into a from private.admin_roles where role='owner' and protected limit 1;perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
select to_jsonb(x) into p from private.daily_coin_grant_policy x where singleton;
r:=public.owner_set_new_user_coin_enabled_v1(not(p->>'daily_enabled')::boolean,(p->>'updated_at')::timestamptz,'Rollback compatibility toggle check');
select to_jsonb(x) into after_row from private.daily_coin_grant_policy x where singleton;
if (after_row->>'daily_enabled')::boolean=(p->>'daily_enabled')::boolean or (after_row-array['daily_enabled','updated_at','updated_by']) is distinct from (p-array['daily_enabled','updated_at','updated_by']) then raise exception 'CAMPAIGN_OR_SIGNUP_RULE_CHANGED';end if;
begin perform public.owner_set_new_user_coin_enabled_v1((p->>'daily_enabled')::boolean,(p->>'updated_at')::timestamptz,'Reject stale compatibility toggle');raise exception 'STALE_ACCEPTED';exception when raise_exception then if SQLERRM<>'POLICY_CHANGED_RELOAD' then raise;end if;end;
if has_function_privilege('anon','public.owner_set_new_user_coin_enabled_v1(boolean,timestamptz,text)','EXECUTE') then raise exception 'ANON_ALLOWED';end if;
END $test$;SELECT 'PASS: enabled-only canonical update, complete cohort/amount/age/window/signup preservation, stale denial, anonymous denied; rollback only' result;ROLLBACK;
