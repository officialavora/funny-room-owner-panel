BEGIN;SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;b uuid;rid uuid;mid uuid:=gen_random_uuid();req uuid:=gen_random_uuid();p jsonb;r jsonb;initial_public bigint;anon_count bigint;sid text;before_membership jsonb;
begin
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;
 select x.id into b from public.profiles x where x.id<>a and x.status='active' and not exists(select 1 from public.user_blocks z where (z.blocker_id=a and z.blocked_id=x.id) or(z.blocker_id=x.id and z.blocked_id=a)) and not exists(select 1 from public.profile_visits v where v.visitor_id=a and v.visited_id=x.id and v.visited_at>now()-interval '30 minutes') limit 1;
 select id into rid from public.rooms where owner_id=a limit 1;
 if a is null or b is null or rid is null then raise exception 'PRIVACY_FIXTURE_MISSING';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 p:=public.load_my_svip_privacy_v4(null);
 if p->'effective'<>'{"ghost_visit":false,"anti_tracking":false}'::jsonb then raise exception 'NEW_PRIVACY_NOT_OFF';end if;
 begin perform public.save_my_svip_privacy_v4('ghost_visit',true,0,gen_random_uuid());raise exception 'UNENTITLED_ENABLE_ALLOWED';exception when insufficient_privilege then null;end;
 perform public.owner_save_svip_privacy_policy_v4(10::smallint,true,true,(select revision from private.svip_privacy_tier_policies_v4 where tier=10),'Rollback privacy eligibility qualification');
 update private.svip_memberships set status='expired' where user_id=a and status='active';
 insert into private.svip_memberships(id,user_id,tier,status,source,starts_at,ends_at,created_at) values(mid,a,10,'active','owner_manual',now()-interval '2 days',now()+interval '1 day',clock_timestamp());
 r:=public.save_my_svip_privacy_v4('ghost_visit',true,0,req);
 if r->>'contract'<>'svip_privacy_receipt_v4' or r->>'version'<>'1' or r->>'enabled'<>'true' then raise exception 'PRIVACY_RECEIPT_INVALID';end if;
 if public.save_my_svip_privacy_v4('ghost_visit',true,0,req)<>r then raise exception 'PRIVACY_REPLAY_CHANGED';end if;
 begin perform public.save_my_svip_privacy_v4('ghost_visit',false,0,req);raise exception 'REQUEST_CONFLICT_ALLOWED';exception when invalid_parameter_value then null;end;
 p:=public.load_my_svip_privacy_v4(req);
 if p->'effective'->>'ghost_visit'<>'true' or p->'receipt'<>r then raise exception 'PRIVACY_RECOVERY_INVALID';end if;
 if public.can_record_public_profile_visit_v4() then raise exception 'GHOST_PUBLIC_INSERT_NOT_FENCED';end if;
 begin perform public.save_my_svip_privacy_v4('anti_tracking',true,0,gen_random_uuid());raise exception 'STALE_PRIVACY_VERSION_ALLOWED';exception when serialization_failure then null;end;
 if has_table_privilege('authenticated','public.profile_visits','INSERT') then
  execute 'set local role authenticated';
  begin
   insert into public.profile_visits(visitor_id,visited_id) values(a,b);
   raise exception 'DIRECT_GHOST_INSERT_ALLOWED';
  exception when insufficient_privilege then
   if position('row-level security' in sqlerrm)=0 then raise;end if;
  end;
  execute 'reset role';
 end if;
 select count(*) into initial_public from public.profile_visits where visitor_id=a and visited_id=b;
 perform public.track_profile_visit(b);perform public.track_profile_visit(b);
 if (select count(*) from public.profile_visits where visitor_id=a and visited_id=b)<>initial_public or (select count(*) from private.svip_anonymous_profile_visits_v4 where visitor_id=a and visited_id=b)<>1 then raise exception 'GHOST_IDENTITY_LEAK_OR_DUPLICATE';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 if not exists(select 1 from public.load_my_visitors(10) where visitor_id is null and public_id is null and display_name='Mystery user' and visit_count=1 and active_room_id is null) then raise exception 'MYSTERY_PROJECTION_MISSING';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 if not exists(select 1 from public.load_profiles_i_visited(10) where visitor_id=b) then raise exception 'OWN_VISIT_HISTORY_MISSING';end if;
 perform public.save_my_svip_privacy_v4('ghost_visit',false,1,gen_random_uuid());
 perform public.save_my_svip_privacy_v4('anti_tracking',true,2,gen_random_uuid());
 update public.rooms set is_live=true,visibility='public',is_locked=false where id=rid;
 insert into public.room_members(room_id,user_id,last_active_at,left_at) values(rid,a,now(),null) on conflict(room_id,user_id) do update set last_active_at=now(),left_at=null;
 insert into private.user_presence(user_id,online,last_heartbeat_at,show_online) values(a,true,now(),true) on conflict(user_id) do update set online=true,last_heartbeat_at=now(),show_online=true;
 if (select active_room_id from private.profile_room_snapshot(a,b)) is not null or (select active_room_id from private.profile_room_snapshot(a,a)) is distinct from rid then raise exception 'ANTI_TRACKING_SCOPE_INVALID';end if;
 update private.svip_memberships set status='expired',ends_at=now()-interval '1 day' where id=mid;
 p:=public.load_my_svip_privacy_v4(null);
 if p->'effective'->>'anti_tracking'<>'false' or p->'values'->>'anti_tracking'<>'true' then raise exception 'EXPIRED_ENTITLEMENT_STILL_EFFECTIVE';end if;
 perform public.save_my_svip_privacy_v4('anti_tracking',false,3,gen_random_uuid());
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 if not exists(select 1 from public.load_my_visitors(10) where visitor_id is null and display_name='Mystery user' and visit_count=1) then raise exception 'OLD_GHOST_VISIT_UNMASKED';end if;
 if public.load_my_svip_privacy_v4(req)->'receipt' is distinct from 'null'::jsonb then raise exception 'OTHER_USER_RECEIPT_LEAK';end if;
 if has_function_privilege('anon','public.load_my_svip_privacy_v4(uuid)','EXECUTE') or has_table_privilege('authenticated','private.svip_anonymous_profile_visits_v4','SELECT') then raise exception 'PRIVACY_ACL_INVALID';end if;
end $test$;
SELECT 'PASS: default OFF, eligibility/replay/conflict/recovery, anonymous immutable visit, debounce/own-history, anti-tracking self scope, expiry/disable and private receipt isolation; rollback only' result;
ROLLBACK;
