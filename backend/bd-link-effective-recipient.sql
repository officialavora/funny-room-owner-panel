-- Effective role recipient only, preserve link snapshots/receipt/retry and no assignments.
DO $g$ BEGIN
IF to_regprocedure('private.lock_effective_bd_link_recipient_v1(uuid)') is not null OR
 (select md5(pg_get_functiondef('public.owner_relationship_bd_v1(bigint,bigint,date,bigint,text,uuid)'::regprocedure))) is distinct from 'e37b5a0b624c56fdd0a5b786e68f79be' OR
 (select md5(pg_get_functiondef('public.owner_bd_agency_link_v1(bigint,bigint,date,bigint)'::regprocedure))) is distinct from '4018e4c9e56540ab3046e0ba7ade09e6'
 THEN raise exception 'BD_LINK_EFFECTIVE_ROLE_PREIMAGE_CHANGED'; END IF;END $g$;
CREATE FUNCTION private.lock_effective_bd_link_recipient_v1(p_target uuid) returns boolean language plpgsql volatile security definer set search_path='' as $f$
declare admitted uuid;
begin
 if p_target is null then return false;end if;
 select a.id into admitted from private.role_assignments a join private.role_definitions d on d.role_key=a.role_key
 where a.user_id=p_target and a.role_key in ('bd','bd_leader') and d.active
   and a.status in ('active','temporary') and a.starts_at<=statement_timestamp()
   and (a.expires_at is null or a.expires_at>statement_timestamp())
   and (a.suspended_at is null or a.suspended_at>statement_timestamp())
   and (a.revoked_at is null or a.revoked_at>statement_timestamp())
 order by a.id limit 1 for share of a,d;
 return admitted is not null;
end $f$;
REVOKE ALL ON FUNCTION private.lock_effective_bd_link_recipient_v1(uuid) FROM public,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.owner_relationship_bd_v1(p_owner_public_id bigint, p_bd_public_id bigint, p_month date, p_expected_version bigint, p_reason text, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=private.owner_relationship_guard_v1(); u uuid; target uuid; payload jsonb; before_state jsonb; after_state jsonb; saved private.owner_relationship_receipts_v1%rowtype; r jsonb;
begin
 if p_request is null or p_month is null or p_expected_version is null or length(trim(coalesce(p_reason,''))) not between 3 and 500 then raise exception 'INVALID_BD_REQUEST' using errcode='22023';end if;
 select id into u from public.profiles where public_id=p_owner_public_id and status='active';
 if u is null or private.is_protected_test_account(u) then raise exception 'INVALID_OR_PROTECTED_USER' using errcode='42501';end if;
 payload:=jsonb_build_object('owner_public_id',p_owner_public_id,'bd_public_id',p_bd_public_id,'month',p_month,'version',p_expected_version,'reason',trim(p_reason));
 perform pg_advisory_xact_lock(hashtextextended('relationship-request:'||p_request::text,0));
 select * into saved from private.owner_relationship_receipts_v1 where request_id=p_request;
 if found then
  if saved.actor_id<>actor or saved.operation<>'bd' or saved.payload<>payload then raise exception 'REQUEST_REUSED' using errcode='22023';end if;
  return saved.result;
 end if;
 if p_bd_public_id is not null then
  select id into target from public.profiles where public_id=p_bd_public_id and status='active';
  if target is null or target=u or not private.lock_effective_bd_link_recipient_v1(target)
  then raise exception 'ACTIVE_BD_ROLE_REQUIRED' using errcode='22023';end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('bd-link:'||u::text||':'||p_month::text,0));
 select coalesce((select jsonb_build_object('month',l.effective_month,'bd_public_id',b.public_id,'version',l.version) from private.bd_agency_owner_links_v1 l left join public.profiles b on b.id=l.bd_id where l.agency_owner_id=u and l.effective_month=p_month),'null'::jsonb) into before_state;
 perform public.owner_bd_agency_link_v1(p_owner_public_id,p_bd_public_id,p_month,p_expected_version);
 select jsonb_build_object('month',l.effective_month,'bd_public_id',b.public_id,'version',l.version) into after_state from private.bd_agency_owner_links_v1 l left join public.profiles b on b.id=l.bd_id where l.agency_owner_id=u and l.effective_month=p_month;
 r:=jsonb_build_object('request_id',p_request,'operation','bd','public_id',p_owner_public_id,'before',before_state,'after',after_state);
 insert into private.owner_relationship_receipts_v1(request_id,actor_id,target_id,operation,payload,before_snapshot,result) values(p_request,actor,u,'bd',payload,before_state,r);
 return r;
end $function$
;
CREATE OR REPLACE FUNCTION public.owner_bd_agency_link_v1(p_owner_public_id bigint DEFAULT NULL::bigint, p_bd_public_id bigint DEFAULT NULL::bigint, p_month date DEFAULT NULL::date, p_expected_version bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare own uuid;bd uuid;old private.bd_agency_owner_links_v1%rowtype;begin
 if auth.uid() is null or not private.is_founder(auth.uid()) then raise exception using errcode='42501',message='Founder required';end if;
 if p_owner_public_id is not null then
  select id into own from public.profiles where public_id=p_owner_public_id;
  if own is null or not exists(select 1 from public.organizations o where o.owner_id=own and o.kind='agency' and o.status='active') then raise exception using errcode='22023',message='An active agency owner is required';end if;
  if p_bd_public_id is not null then select id into bd from public.profiles where public_id=p_bd_public_id and status='active';if bd is null or bd=own or not private.lock_effective_bd_link_recipient_v1(bd) then raise exception using errcode='22023',message='Effective BD role required';end if;end if;
  if p_month is null or extract(day from p_month)<>1 or (p_month<date_trunc('month',now() at time zone 'Asia/Riyadh')::date or (p_month=date_trunc('month',now() at time zone 'Asia/Riyadh')::date and exists(select 1 from private.bd_agency_owner_links_v1 where agency_owner_id=own and effective_month<=p_month))) then raise exception using errcode='22023',message='Use a future month, or current month for this owner first launch only';end if;
  if p_month=date_trunc('month',now() at time zone 'Asia/Riyadh')::date and exists(select 1 from private.salary_programs_v1 where active and effective_at<=now() and cycle<>'monthly') then raise exception using errcode='22023',message='Initial current-month association requires monthly-only programs';end if;
  perform pg_advisory_xact_lock(hashtextextended('bd-link:'||own::text||':'||p_month::text,0));
  select * into old from private.bd_agency_owner_links_v1 where agency_owner_id=own and effective_month=p_month for update;
  if p_expected_version is null or p_expected_version<>coalesce(old.version,0) then raise exception using errcode='40001',message='BD link changed; reload';end if;
  insert into private.bd_agency_owner_links_v1(agency_owner_id,effective_month,bd_id,version,updated_by) values(own,p_month,bd,p_expected_version+1,auth.uid()) on conflict(agency_owner_id,effective_month) do update set bd_id=excluded.bd_id,version=excluded.version,updated_by=excluded.updated_by,updated_at=now();
  insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(auth.uid(),'bd_agency_link_scheduled','agency_owner',own::text,jsonb_build_object('before',to_jsonb(old),'bd_id',bd,'month',p_month));
 end if;
 return jsonb_build_object('actor_id',auth.uid(),'links',(select coalesce(jsonb_agg(to_jsonb(l)||jsonb_build_object('owner_public_id',o.public_id,'bd_public_id',b.public_id) order by l.effective_month,l.agency_owner_id),'[]') from private.bd_agency_owner_links_v1 l join public.profiles o on o.id=l.agency_owner_id left join public.profiles b on b.id=l.bd_id));end $function$
;
