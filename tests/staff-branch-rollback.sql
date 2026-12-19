begin;
do $test$
declare founder uuid;a uuid:=gen_random_uuid();b uuid:=gen_random_uuid();c uuid:=gen_random_uuid();x uuid;label text;checks integer:=0;
begin
 select id into strict founder from auth.users where lower(email)='officialavora7@gmail.com';
 foreach x in array array[a,b,c] loop
  insert into auth.users(id,aud,role,email,raw_user_meta_data,raw_app_meta_data) values(x,'authenticated','authenticated','test-'||x||'@staff.funnyroom.invalid',jsonb_build_object('display_name','Branch Test'),jsonb_build_object('created_by',case when x=c then a else founder end,'panel_login_id','branch-rollback'));
 end loop;
 update public.profiles set country_code=case when id=b then 'IN' else 'SA' end where id in(a,b,c);
 perform set_config('request.jwt.claim.sub',founder::text,true);
 perform public.panel_create_explicit_staff_authority(a,'co_owner',array['users.view','roles.assign','permissions.assign'],'country','SA',null);
 perform public.panel_create_explicit_staff_authority(b,'co_owner',array['users.view','roles.assign','permissions.assign'],'country','IN',null);
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.panel_create_explicit_staff_authority(c,'admin',array['users.view'],'country','SA',null);
 if not private.has_permission('users.view','country','SA',c) or private.has_permission('users.view','country','IN',c) or private.has_permission('users.view','global','*',c) then raise exception 'Country scope escaped';end if;checks:=checks+1;
 if not exists(select 1 from public.panel_staff_tree() where user_id=c) or exists(select 1 from public.panel_staff_tree() where user_id=b) then raise exception 'Parent tree branch isolation failed';end if;checks:=checks+1;
 update private.permission_overrides set status='revoked' where user_id=c and permission_key='profiles.manage';
 if private.has_permission('profiles.manage','country','SA',c) then raise exception 'Omitted/future role power inherited';end if;checks:=checks+1;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.panel_staff_tree() where user_id in(a,c)) then raise exception 'Sibling branch visible';end if;checks:=checks+1;
 begin perform public.panel_staff_creation_options_v1('country','SA');raise exception 'Cross-country delegation accepted' using errcode='ZX001';exception when insufficient_privilege then checks:=checks+1;end;
 perform set_config('request.jwt.claim.sub',c::text,true);
 if private.can_view_user(a,c) or exists(select 1 from public.panel_staff_tree() where user_id in(a,b)) then raise exception 'Child saw parent/sibling';end if;checks:=checks+1;
 update private.role_assignments set status='suspended' where user_id=a;
 if private.has_permission('users.view','country','SA',c) or private.has_staff_access(a) or private.has_staff_access(c) then raise exception 'Suspended ancestor revived explicit branch';end if;checks:=checks+1;
 insert into private.admin_roles(user_id,role) values(a,'admin') on conflict do nothing;
 if private.active_role_rank(a)>0 or private.has_staff_access(a) or private.has_permission('users.view','country','SA',c) then raise exception 'Legacy fallback revived suspended branch';end if;checks:=checks+1;
 if checks<>8 then raise exception 'Incomplete branch tests';end if;
end $test$;
rollback;
select '8 country, hierarchy, future-power and ancestor-suspension checks passed; all fixture accounts rolled back' as result;
