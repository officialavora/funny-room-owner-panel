begin;
do $t$
declare actor uuid;r jsonb;doc jsonb;req uuid:=gen_random_uuid();
begin
 perform set_config('request.jwt.claim.sub','',true);
 begin perform public.load_official_directory_v1(false);raise exception 'anon accepted';exception when insufficient_privilege then null;end;
 select a.user_id into actor from private.admin_roles a where a.role='owner' and a.protected limit 1;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated','is_anonymous',false)::text,true);
 r:=public.load_official_directory_v1(true);
 if r->>'schema'<>'1' or r->>'revision'<>'0' or (r->>'can_manage')::boolean is distinct from true or jsonb_array_length(r->'document'->'entries')<>0 then raise exception 'Initial empty Stage contract mismatch';end if;
 doc:=r->'document';
 r:=public.save_official_directory_v1(doc,0,req);
 if r->>'revision'<>'1' or (r->>'ok')::boolean is distinct from true then raise exception 'save mismatch';end if;
 r:=public.save_official_directory_v1(doc,0,req);
 if (r->>'duplicate')::boolean is distinct from true or r->>'revision'<>'1' then raise exception 'replay mismatch';end if;
 begin perform public.save_official_directory_v1(jsonb_set(doc,'{title}','"Different title"'),0,req);raise exception 'request conflict accepted';exception when invalid_parameter_value then null;end;
 begin perform public.save_official_directory_v1(doc,0,gen_random_uuid());raise exception 'stale accepted';exception when sqlstate 'PT409' then null;end;
 begin perform public.save_official_directory_v1(doc||'{"extra":1}',1,gen_random_uuid());raise exception 'unknown field accepted';exception when invalid_parameter_value then null;end;
 r:=public.load_official_directory_v1(false);
 if r->>'revision'<>'1' or jsonb_array_length(r->'document'->'entries')<>0 or r->'profiles'<>'{}'::jsonb then raise exception 'Public empty document mismatch';end if;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin perform public.save_official_directory_v1(doc,1,gen_random_uuid());raise exception 'nonfounder accepted';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.load_official_directory_v1(boolean)','execute') or has_function_privilege('authenticated','private.can_manage_official_directory_v1()','execute') then raise exception 'ACL mismatch';end if;
end $t$;
rollback;
select jsonb_build_object('checks',10,'status','PASS','test_writes','rolled_back','production_data_copied',false) verification;
