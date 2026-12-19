begin;
do $test$
declare founder uuid;staff uuid:=gen_random_uuid();result jsonb;key text;checks integer:=0;
begin
 select id into strict founder from auth.users where lower(email)='officialavora7@gmail.com';
 perform set_config('request.jwt.claim.sub',founder::text,true);
 insert into auth.users(id,aud,role,email,raw_user_meta_data,raw_app_meta_data) values(staff,'authenticated','authenticated','rollback-'||staff||'@staff.funnyroom.invalid',jsonb_build_object('display_name','Rollback Staff'),jsonb_build_object('created_by',founder,'panel_login_id','rollback-only'));
 if not exists(select 1 from public.profiles where id=staff) then raise exception 'Profile fixture missing';end if;
 result:=public.panel_create_explicit_staff_authority(staff,'admin',array['users.view'],'global','*',null);
 if result->>'permission_mode'<>'explicit' then raise exception 'Explicit mode missing';end if;checks:=checks+1;
 if not private.has_permission('users.view','global','*',staff) then raise exception 'Selected permission missing';end if;checks:=checks+1;
 for key in select permission_key from private.permission_definitions where permission_key<>'users.view' loop
  if private.has_permission(key,'global','*',staff) then raise exception 'Unselected permission inherited: %',key;end if;
 end loop;checks:=checks+1;
 update private.role_assignments set status='suspended' where user_id=staff;
 if private.has_permission('users.view','global','*',staff) then raise exception 'Suspended account retained power';end if;checks:=checks+1;
 update private.role_assignments set status='active',starts_at=now()-interval '2 seconds',expires_at=now()-interval '1 second' where user_id=staff;
 if private.has_permission('users.view','global','*',staff) then raise exception 'Expired account retained power';end if;checks:=checks+1;
 update private.role_assignments set status='active',expires_at=null where user_id=staff;
 if not private.has_permission('users.view','global','*',staff) then raise exception 'Restored account lost selected power';end if;checks:=checks+1;
 perform set_config('request.jwt.claim.sub',staff::text,true);
 begin perform public.panel_staff_creation_options_v1('global','*');raise exception 'Delegation accepted without selected delegation powers' using errcode='ZX001';exception when insufficient_privilege then checks:=checks+1;end;
 perform set_config('request.jwt.claim.sub','',true);
 begin perform public.panel_staff_creation_options_v1('global','*');raise exception 'Anonymous options accepted' using errcode='ZX001';exception when insufficient_privilege then checks:=checks+1;end;
 if checks<>8 then raise exception 'Incomplete staff checks';end if;
end $test$;
rollback;
select '8 staff exact-permission, suspension, expiry and delegation checks passed; all fixture accounts rolled back' as result;
