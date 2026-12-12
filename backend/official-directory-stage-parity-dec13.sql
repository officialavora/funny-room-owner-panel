create table private.official_directory_documents_v1(key text primary key check(key='official'),revision bigint not null check(revision>0),document jsonb not null,updated_by uuid not null,updated_at timestamptz not null default now());
create table private.official_directory_receipts_v1(actor_id uuid not null,request_id uuid not null,fingerprint text not null,revision bigint not null,created_at timestamptz not null default now(),primary key(actor_id,request_id));
alter table private.official_directory_documents_v1 enable row level security;
alter table private.official_directory_receipts_v1 enable row level security;
revoke all on private.official_directory_documents_v1,private.official_directory_receipts_v1 from public,anon,authenticated;
CREATE OR REPLACE FUNCTION private.can_manage_official_directory_v1()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.status::text='active')
 and exists(
  select 1 from private.role_assignments ra join private.role_definitions rd using(role_key)
  where ra.user_id=auth.uid() and ra.role_key in('root_founder','co_owner') and rd.active
  and ra.context_type='global' and coalesce(ra.context_id,'*')='*'
  and ra.status in('active','temporary') and ra.revoked_at is null and ra.suspended_at is null
  and (ra.starts_at is null or ra.starts_at<=now()) and (ra.expires_at is null or ra.expires_at>now())
 );
$function$
;
CREATE OR REPLACE FUNCTION private.default_official_directory_v1()
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select '{"schema":1,"enabled":true,"title":"Official Directory","subtitle":"The people behind Funny Room","banner_url":"","sections":[{"id":"root_founder","label":"Owner / Founder"},{"id":"co_owner","label":"Co-Owner"},{"id":"super_admin","label":"Super Admin"},{"id":"admin","label":"Admin"},{"id":"country_manager","label":"Country Manager"},{"id":"manager","label":"Manager"},{"id":"assistant_manager","label":"Assistant Manager"},{"id":"bd_leader","label":"BD Leader"},{"id":"cs_leader","label":"CS Leader"},{"id":"bd","label":"BD"},{"id":"event_manager","label":"Event Manager"},{"id":"coin_seller","label":"Seller"},{"id":"merchant","label":"Merchant"},{"id":"cs","label":"Customer Support"},{"id":"moderator","label":"Moderator"},{"id":"agency_owner","label":"Agency Owner"},{"id":"host","label":"Host"}],"entries":[]}'::jsonb;
$function$
;
CREATE OR REPLACE FUNCTION private.validate_official_directory_v1(d jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare x jsonb; v text;
begin
 if d is null or jsonb_typeof(d)<>'object' or octet_length(d::text)>524288
 or jsonb_typeof(d->'schema') is distinct from 'number' or (d->>'schema') is distinct from '1' or jsonb_typeof(d->'enabled') is distinct from 'boolean'
 or jsonb_typeof(d->'sections') is distinct from 'array' or jsonb_typeof(d->'entries') is distinct from 'array'
 or exists(select 1 from jsonb_object_keys(d) k where k not in('schema','enabled','title','subtitle','banner_url','sections','entries')) then
  raise exception 'Invalid directory document' using errcode='22023';
 end if;
 if jsonb_array_length(d->'sections')>64 or jsonb_array_length(d->'entries')>500 then raise exception 'Directory size limit' using errcode='22023';end if;
 foreach v in array array['title','subtitle','banner_url'] loop
  if jsonb_typeof(d->v) is distinct from 'string' or (d->>v)~'[[:cntrl:]]' then raise exception 'Invalid directory text' using errcode='22023';end if;
 end loop;
 if length(d->>'title') not between 1 and 80 or btrim(d->>'title')='' or length(d->>'subtitle')>160 then raise exception 'Invalid directory title' using errcode='22023';end if;
 if (d->>'banner_url')<>'' and ((d->>'banner_url')!~'^https://[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}(/[^[:space:]\\]*)?$' or length(d->>'banner_url')>2048 or (d->>'banner_url')~*'%0[ad]') then raise exception 'Invalid banner HTTPS URL' using errcode='22023';end if;
 for x in select value from jsonb_array_elements(d->'sections') loop
  if jsonb_typeof(x)<>'object' or jsonb_typeof(x->'id') is distinct from 'string' or (x->>'id')!~'^[a-z][a-z0-9_-]{0,63}$'
   or jsonb_typeof(x->'label') is distinct from 'string' or length(x->>'label') not between 1 and 80 or btrim(x->>'label')='' or (x->>'label')~'[[:cntrl:]]'
   or exists(select 1 from jsonb_object_keys(x) k where k not in('id','label')) then raise exception 'Invalid directory section' using errcode='22023';end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(d->'sections') j group by j->>'id' having count(*)>1) then raise exception 'Duplicate section' using errcode='22023';end if;
 for x in select value from jsonb_array_elements(d->'entries') loop
  if jsonb_typeof(x)<>'object' or jsonb_typeof(x->'id') is distinct from 'string' or (x->>'id')!~'^[a-z][a-z0-9_-]{0,63}$'
   or jsonb_typeof(x->'public_id') is distinct from 'string' or (x->>'public_id')!~'^[1-9][0-9]{0,18}$'
   or jsonb_typeof(x->'country') is distinct from 'string' or (x->>'country')!~'^(GLOBAL|[A-Z]{2})$'
   or jsonb_typeof(x->'visible') is distinct from 'boolean'
   or not exists(select 1 from jsonb_array_elements(d->'sections') s where s->>'id'=x->>'section_id')
   or exists(select 1 from jsonb_object_keys(x) k where k not in('id','section_id','country','public_id','name','avatar_url','whatsapp','visible')) then raise exception 'Invalid directory entry' using errcode='22023';end if;
  foreach v in array array['name','avatar_url','whatsapp'] loop
   if jsonb_typeof(x->v) is distinct from 'string' or (x->>v)~'[[:cntrl:]]' then raise exception 'Invalid entry text' using errcode='22023';end if;
  end loop;
  if length(x->>'name')>80 or ((x->>'whatsapp')<>'' and (x->>'whatsapp')!~'^[1-9][0-9]{7,14}$') then raise exception 'Invalid name or WhatsApp number' using errcode='22023';end if;
  if (x->>'avatar_url')<>'' and ((x->>'avatar_url')!~'^https://[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}(/[^[:space:]\\]*)?$' or length(x->>'avatar_url')>2048 or (x->>'avatar_url')~*'%0[ad]') then raise exception 'Invalid avatar HTTPS URL' using errcode='22023';end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(d->'entries') j group by j->>'id' having count(*)>1) then raise exception 'Duplicate entry' using errcode='22023';end if;
 if exists(select 1 from jsonb_array_elements(d->'entries') j left join public.profiles p on p.public_id::text=j->>'public_id' and p.status::text='active' where p.id is null) then raise exception 'Every directory ID must belong to an active existing account' using errcode='22023';end if;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.load_official_directory_v1(p_edit boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d jsonb; rev bigint; can_manage boolean; profiles jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and status::text='active') then raise exception 'Sign in required' using errcode='42501';end if;
 if p_edit is null then raise exception 'Explicit read mode required' using errcode='22023';end if;
 can_manage:=private.can_manage_official_directory_v1();
 if p_edit and not can_manage then raise exception 'Owner directory access required' using errcode='42501';end if;
 select document,revision into d,rev from private.official_directory_documents_v1 where key='official';
 d:=coalesce(d,private.default_official_directory_v1());rev:=coalesce(rev,0);
 if not p_edit then
  d:=jsonb_set(d,'{entries}',coalesce((select jsonb_agg(x) from jsonb_array_elements(d->'entries') x where (d->>'enabled')::boolean and (x->>'visible')::boolean),'[]'::jsonb));
 end if;
 select coalesce(jsonb_object_agg(p.public_id::text,jsonb_build_object('id',p.id,'public_id',p.public_id::text,'display_name',p.display_name,'avatar_url',p.avatar_url)),'{}'::jsonb) into profiles
 from public.profiles p where p.status::text='active' and exists(select 1 from jsonb_array_elements(d->'entries') x where x->>'public_id'=p.public_id::text);
 -- Deleted/banned IDs are excluded from public content and cannot be clicked.
 if not p_edit then d:=jsonb_set(d,'{entries}',coalesce((select jsonb_agg(x) from jsonb_array_elements(d->'entries') x where profiles ? (x->>'public_id')),'[]'::jsonb));end if;
 return jsonb_build_object('schema',1,'document',d,'revision',rev::text,'profiles',profiles,'can_manage',can_manage);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.save_official_directory_v1(p_document jsonb, p_expected_revision bigint, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare rev bigint; finger text; receipt private.official_directory_receipts_v1%rowtype;
begin
 if not private.can_manage_official_directory_v1() then raise exception 'Owner directory access required' using errcode='42501';end if;
 if p_request_id is null or p_expected_revision is null or p_expected_revision<0 then raise exception 'Expected revision/request ID required' using errcode='22023';end if;
 perform private.validate_official_directory_v1(p_document);
 finger:=encode(sha256(convert_to(p_document::text,'UTF8')),'hex');
 perform pg_advisory_xact_lock(64730182028);
 -- Recheck after waiting: queued save must not retain revoked authority.
 if not private.can_manage_official_directory_v1() then raise exception 'Owner directory access required' using errcode='42501';end if;
 select * into receipt from private.official_directory_receipts_v1 where actor_id=auth.uid() and request_id=p_request_id;
 if found then
  if receipt.fingerprint<>finger then raise exception 'Request ID payload mismatch' using errcode='22023';end if;
  return jsonb_build_object('ok',true,'duplicate',true,'revision',receipt.revision::text);
 end if;
 select revision into rev from private.official_directory_documents_v1 where key='official' for update;
 rev:=coalesce(rev,0);if rev<>p_expected_revision then raise exception 'Directory revision conflict' using errcode='PT409';end if;
 rev:=rev+1;
 insert into private.official_directory_documents_v1(key,revision,document,updated_by) values('official',rev,p_document,auth.uid())
 on conflict(key) do update set revision=excluded.revision,document=excluded.document,updated_by=excluded.updated_by,updated_at=now();
 insert into private.official_directory_receipts_v1(actor_id,request_id,fingerprint,revision) values(auth.uid(),p_request_id,finger,rev);
 return jsonb_build_object('ok',true,'duplicate',false,'revision',rev::text);
end;
$function$
;
revoke all on function private.can_manage_official_directory_v1(),private.default_official_directory_v1(),private.validate_official_directory_v1(jsonb) from public,anon,authenticated;
revoke all on function public.load_official_directory_v1(boolean),public.save_official_directory_v1(jsonb,bigint,uuid) from public,anon;
grant execute on function public.load_official_directory_v1(boolean),public.save_official_directory_v1(jsonb,bigint,uuid) to authenticated;
notify pgrst,'reload schema';

