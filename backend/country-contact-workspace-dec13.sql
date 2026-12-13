create table private.country_contact_requests_v2(
 actor_id uuid not null references public.profiles(id),request_id uuid not null,body_hash text not null,result jsonb not null,primary key(actor_id,request_id));
alter table private.country_contact_requests_v2 enable row level security;
revoke all on private.country_contact_requests_v2 from public,anon,authenticated,service_role;
create function public.owner_load_country_contact_workspace_v2(p_country text) returns jsonb
language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();c text:=upper(btrim(p_country));r jsonb;h jsonb;
begin
 if c is null or c!~'^[A-Z]{2}$' then raise exception 'COUNTRY_REQUIRED' using errcode='22023';end if;
 r:=public.owner_read_country_official_contacts_v1(c,true);
 select coalesce(jsonb_agg(to_jsonb(t) order by t.at desc,t.contact_id,t.revision),'[]'::jsonb) into h from
 (select x.* from private.country_official_contact_changes_v1 x join private.country_official_contacts_v1 d on d.id=x.contact_id where d.country_code=c order by x.at desc,x.contact_id,x.revision limit 200) t;
 return jsonb_build_object('actor_id',a,'country',c,'rows',r,'history',h);
end $fn$;
revoke all on function public.owner_load_country_contact_workspace_v2(text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_country_contact_workspace_v2(text) to authenticated;
create function public.owner_save_country_contact_v2(p_action text,p_id uuid,p_revision integer,p_payload jsonb,p_reason text,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();h text;old private.country_contact_requests_v2;r jsonb;body jsonb;pid bigint;rev integer;cid uuid;
begin
 if p_request_id is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 or jsonb_typeof(p_payload) is distinct from 'object' or p_action is null or p_action not in ('create','edit','show','hide','archive') then raise exception 'CONTACT_REQUEST_INVALID' using errcode='22023';end if;
 if exists(select 1 from jsonb_object_keys(p_payload) f(key) where f.key not in ('country_code','member_public_id','contact_role','display_name','official_phone','allows_call','allows_whatsapp','confirm_public_phone')) then raise exception 'UNKNOWN_CONTACT_FIELD' using errcode='22023';end if;
 if p_action in ('create','edit') then
  if coalesce(p_payload->>'member_public_id','')!~'^[1-9][0-9]{0,17}$' or jsonb_typeof(p_payload->'allows_call') is distinct from 'boolean' or jsonb_typeof(p_payload->'allows_whatsapp') is distinct from 'boolean' then raise exception 'CONTACT_PAYLOAD_INVALID' using errcode='22023';end if;
  pid:=(p_payload->>'member_public_id')::bigint;
 else
  if exists(select 1 from jsonb_object_keys(p_payload) f(key) where f.key<>'confirm_public_phone') then raise exception 'CONTACT_OPERATION_PAYLOAD_INVALID' using errcode='22023';end if;
 end if;
 if p_payload ? 'confirm_public_phone' and jsonb_typeof(p_payload->'confirm_public_phone') is distinct from 'boolean' then raise exception 'CONTACT_PHONE_CONSENT_INVALID' using errcode='22023';end if;
 h:=md5(jsonb_build_array(p_action,p_id,p_revision,p_payload,btrim(p_reason))::text);
 perform pg_advisory_xact_lock(hashtextextended('country-contact:'||a::text||p_request_id::text,0));
 select * into old from private.country_contact_requests_v2 x where x.actor_id=a and x.request_id=p_request_id;
 if found then if old.body_hash<>h then raise exception 'CONTACT_REQUEST_CONFLICT' using errcode='22023';end if;return old.result;end if;
 r:=public.owner_manage_country_official_contact_v1(p_action,p_id,p_revision,upper(btrim(p_payload->>'country_code')),pid,p_payload->>'contact_role',p_payload->>'display_name',nullif(btrim(p_payload->>'official_phone'),''),coalesce((p_payload->>'allows_call')::boolean,false),coalesce((p_payload->>'allows_whatsapp')::boolean,false),coalesce((p_payload->>'confirm_public_phone')::boolean,false));
 cid:=(r->>'id')::uuid;rev:=(r->>'revision')::integer;
 select to_jsonb(t) into body from (select id,country_code,member_public_id::text,contact_role,display_name,official_phone,allows_call,allows_whatsapp,published,archived_at,revision,updated_at from private.country_official_contacts_v1 where id=cid) t;
 r:=jsonb_build_object('actor_id',a,'request_id',p_request_id,'action',p_action,'row',body);
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'country_contact.'||p_action,'country_contact',cid::text,jsonb_build_object('reason',btrim(p_reason),'revision',rev,'request_id',p_request_id));
 insert into private.country_contact_requests_v2 values(a,p_request_id,h,r);
 return r;
end $fn$;
revoke all on function public.owner_save_country_contact_v2(text,uuid,integer,jsonb,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.owner_save_country_contact_v2(text,uuid,integer,jsonb,text,uuid) to authenticated;
