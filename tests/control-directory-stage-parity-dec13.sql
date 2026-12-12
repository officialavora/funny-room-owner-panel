begin;
do $t$
declare actor uuid;r jsonb;n bigint;
begin
 perform set_config('request.jwt.claim.sub','',true);
 begin perform public.load_owner_control_directory_v1();raise exception 'anon accepted';exception when insufficient_privilege then null;end;
 begin perform public.owner_unassigned_users_v1(0,10);raise exception 'anon list accepted';exception when insufficient_privilege then null;end;
 select a.user_id into actor from private.admin_roles a where a.role='owner' and a.protected limit 1;
 perform set_config('request.jwt.claim.sub',actor::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated','is_anonymous',false)::text,true);
 r:=public.load_owner_control_directory_v1();
 if r->>'contract'<>'owner_control_directory_v1' or r->>'ordinary_user_definition'<>'no_current_non_user_position' or jsonb_typeof(r->'roles')<>'array' or jsonb_typeof(r->'identity')<>'object' then raise exception 'Invalid directory envelope';end if;
 if exists(select 1 from jsonb_array_elements(r->'roles') x where x->>'role_key'='moderator') then raise exception 'Retired moderator restored';end if;
 if not private.control_center_has_position_v1(actor) then raise exception 'Founder classified as ordinary';end if;
 select count(*) into n from public.owner_unassigned_users_v1(0,100);
 if n>100 or exists(select 1 from public.owner_unassigned_users_v1(0,100) x where private.control_center_has_position_v1(x.user_id)) then raise exception 'Ordinary list role/scope mismatch';end if;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin perform public.load_owner_control_directory_v1();raise exception 'nonstaff accepted';exception when insufficient_privilege then null;end;
 begin perform public.owner_unassigned_users_v1(0,10);raise exception 'nonfounder list accepted';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.load_owner_control_directory_v1()','execute') or has_function_privilege('authenticated','private.control_center_has_position_v1(uuid)','execute') then raise exception 'ACL mismatch';end if;
end $t$;
rollback;
select jsonb_build_object('status','PASS','checks',10,'writes',0) verification;
