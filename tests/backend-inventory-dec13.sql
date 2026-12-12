begin;
do $test$
declare actor uuid; r jsonb;
begin
 perform set_config('request.jwt.claim.sub','',true);
 begin perform public.owner_read_backend_inventory_v1(array['current_staff_access']);raise exception 'anonymous accepted';exception when insufficient_privilege then null;end;
 select a.user_id into actor from private.admin_roles a where a.role='owner' and a.protected limit 1;
 if actor is null then raise exception 'Existing founder missing';end if;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated','is_anonymous',false)::text,true);
 r:=public.owner_read_backend_inventory_v1(array['current_staff_access','audit_contract_nonexistent_dec13','current_staff_access']);
 if r->>'schema_version'<>'1' or r->>'actor_id'<>actor::text or (r->>'runtime_certified')::boolean is distinct from false then raise exception 'Envelope mismatch';end if;
 if jsonb_array_length(r->'contracts')<>2 then raise exception 'Dedup mismatch';end if;
 if not exists(select 1 from jsonb_array_elements(r->'contracts') v where v->>'name'='current_staff_access' and (v->>'installed')::boolean and jsonb_array_length(v->'overloads')>0) then raise exception 'Installed contract mismatch';end if;
 if exists(select 1 from jsonb_array_elements(r->'contracts') v where v->>'name'='audit_contract_nonexistent_dec13' and (v->>'installed')::boolean) then raise exception 'Missing contract mismatch';end if;
 if exists(select 1 from jsonb_array_elements(r->'flags') v where v ? 'config') then raise exception 'Unexpected config disclosure';end if;
 begin perform public.owner_read_backend_inventory_v1(array['x;drop_table']);raise exception 'invalid accepted';exception when invalid_parameter_value then null;end;
 begin perform public.owner_read_backend_inventory_v1(null);raise exception 'null accepted';exception when invalid_parameter_value then null;end;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin perform public.owner_read_backend_inventory_v1(array['current_staff_access']);raise exception 'nonfounder accepted';exception when insufficient_privilege then null;end;
 if has_function_privilege('anon','public.owner_read_backend_inventory_v1(text[])','execute') then raise exception 'anon ACL';end if;
end $test$;
rollback;
select jsonb_build_object('tests',10,'status','PASS','writes',0) verification;
