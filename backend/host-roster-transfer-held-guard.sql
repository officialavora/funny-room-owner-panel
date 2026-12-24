-- Roster-only move guard for existing Host work, no grant or mutation performed by this migration.
DO $g$ BEGIN
IF (select md5(pg_get_functiondef('public.owner_relationship_membership_v1(bigint,text,uuid,uuid,bigint,text,jsonb,text,uuid)'::regprocedure))) IS DISTINCT FROM '3463fd6c8d62b4fcc76b87ebb2d8b8cf' then raise exception 'HOST_ROSTER_TRANSFER_GUARD_PREIMAGE_CHANGED';end if;end $g$;
CREATE OR REPLACE FUNCTION public.owner_relationship_membership_v1(p_public_id bigint, p_kind text, p_from uuid, p_to uuid, p_to_owner_public_id bigint, p_role text, p_expected jsonb, p_reason text, p_request uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=private.owner_relationship_guard_v1(); u uuid; before_state jsonb; after_state jsonb; payload jsonb; saved private.owner_relationship_receipts_v1%rowtype; r jsonb; dst_owner uuid; src_role text;
begin
 if p_kind is null or p_kind not in ('agency','family') or p_request is null or p_expected is null or length(trim(coalesce(p_reason,''))) not between 3 and 500
 or (p_from is null and p_to is null) or (p_to is not null and p_to_owner_public_id is null) or (p_to is null and p_to_owner_public_id is not null) or (p_to is not null and (p_role is null or p_role not in ('host','member','admin','manager'))) or (p_to is null and p_role is not null)
 then raise exception 'INVALID_MEMBERSHIP_REQUEST' using errcode='22023';end if;
 select id into u from public.profiles where public_id=p_public_id and status='active' for update;
 if u is null or private.is_protected_test_account(u) or private.is_founder(u) then raise exception 'INVALID_OR_PROTECTED_USER' using errcode='42501';end if;
 payload:=jsonb_build_object('public_id',p_public_id,'kind',p_kind,'from',p_from,'to',p_to,'to_owner_public_id',p_to_owner_public_id,'role',p_role,'reason',trim(p_reason),'expected',p_expected);
 perform pg_advisory_xact_lock(hashtextextended('relationship-request:'||p_request::text,0));
 select * into saved from private.owner_relationship_receipts_v1 where request_id=p_request;
 if found then
  if saved.actor_id<>actor or saved.operation<>'membership' or saved.payload<>payload then raise exception 'REQUEST_REUSED' using errcode='22023';end if;
  return saved.result;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_kind||'-membership:'||u::text,0));
 perform 1 from public.organizations o where o.id in(p_from,p_to) order by o.id for update;
 perform 1 from public.organization_members m where m.user_id=u for update;
 before_state:=private.owner_relationship_snapshot_v1(u,p_kind);
 if before_state<>p_expected then raise exception 'RELATIONSHIP_CHANGED_RELOAD' using errcode='40001';end if;
 if jsonb_array_length(before_state->'owned')>0 then raise exception 'ORGANIZATION_OWNER_PROTECTED' using errcode='42501';end if;
 if p_from is not null then
  select m.role::text into src_role from public.organization_members m join public.organizations o on o.id=m.organization_id
   where m.user_id=u and o.id=p_from and o.kind::text=p_kind and o.status='active';
  if src_role is null or src_role='owner' then raise exception 'SOURCE_MEMBERSHIP_INVALID_OR_PROTECTED' using errcode='42501';end if;
 end if;
 -- Preserve immutable historical work: current salary retry fallback still depends on the
 -- existing Host assignment/membership row. Ordinary non-host Agency and Family moves stay unchanged.
 if p_kind='agency' then
  perform 1 from private.role_assignments a where a.user_id=u and a.role_key='host' and a.context_type='agency' order by a.id for share;
  if p_from is not null and (p_from is distinct from p_to or p_role is distinct from 'host') and
    (src_role='host' or exists(select 1 from private.role_assignments a where a.user_id=u and a.role_key='host' and a.context_type='agency' and a.context_id=p_from::text and a.status in ('active','temporary') and a.starts_at<=statement_timestamp() and (a.expires_at is null or a.expires_at>statement_timestamp()) and (a.suspended_at is null or a.suspended_at>statement_timestamp()) and (a.revoked_at is null or a.revoked_at>statement_timestamp()))
      or exists(select 1 from private.salary_gift_context_v1 c where c.receiver_id=u and c.agency_id=p_from and c.host_eligible))
  then raise exception 'HOST_TRANSFER_REQUIRES_HISTORICAL_WORK_ADAPTER' using errcode='42501';end if;
  if p_to is not null and exists(select 1 from private.role_assignments a where a.user_id=u and a.role_key='host' and a.context_type='agency' and a.status in ('active','temporary') and a.starts_at<=statement_timestamp() and (a.expires_at is null or a.expires_at>statement_timestamp()) and (a.suspended_at is null or a.suspended_at>statement_timestamp()) and (a.revoked_at is null or a.revoked_at>statement_timestamp()) and (a.context_id is distinct from p_to::text or p_role is distinct from 'host'))
  then raise exception 'HOST_TRANSFER_REQUIRES_SCOPED_APPROVAL' using errcode='42501';end if;
 end if;
 if p_to is not null then
  select o.owner_id into dst_owner from public.organizations o join public.profiles oprofile on oprofile.id=o.owner_id
   where o.id=p_to and o.kind::text=p_kind and o.status='active' and oprofile.status='active' and oprofile.public_id=p_to_owner_public_id;
  if dst_owner is null or dst_owner=u then raise exception 'DESTINATION_NOT_ACTIVE' using errcode='22023';end if;
  if exists(select 1 from public.organization_members m join public.organizations o on o.id=m.organization_id
   where m.user_id=u and o.kind::text=p_kind and o.status='active' and o.id is distinct from p_from)
  then raise exception 'OTHER_ACTIVE_MEMBERSHIP_REMOVE_FIRST' using errcode='23505';end if;
 end if;
 if p_from is not null and p_from is distinct from p_to then
  delete from public.organization_members where organization_id=p_from and user_id=u;
 end if;
 if p_to is not null then
  insert into public.organization_members(organization_id,user_id,role) values(p_to,u,p_role::public.org_role)
   on conflict(organization_id,user_id) do update set role=excluded.role;
 end if;
 after_state:=private.owner_relationship_snapshot_v1(u,p_kind);
 r:=jsonb_build_object('request_id',p_request,'operation','membership','public_id',p_public_id,'kind',p_kind,'before',before_state,'after',after_state);
 insert into private.owner_relationship_receipts_v1(request_id,actor_id,target_id,operation,payload,before_snapshot,result) values(p_request,actor,u,'membership',payload,before_state,r);
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata) values(actor,'owner.relationship_membership','user',u::text,before_state,after_state,jsonb_build_object('request_id',p_request,'reason',trim(p_reason),'kind',p_kind));
 return r;
end $function$
;
