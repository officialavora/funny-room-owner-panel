-- Held Company acceptance guard only: no policy, request, escrow or payment mutation.
begin;
set local lock_timeout='5s';set local statement_timeout='30s';set local TimeZone='UTC';
lock table private.usd_company_withdrawal_policy_v1 in share row exclusive mode;
do $g$ declare e text; p text; expected_policy text; expected_history text;
begin
 select environment,project_ref into strict e,p from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,p)=('production','zspcgyhchaqpiyujyxqp') then expected_policy:='ecc8b0884734593626decd5c75281ce2';expected_history:='16dd8396575cd6fd75d03634afa86248';
 elsif (e,p)=('staging','supaxsiylqysvzutwjrw') then expected_policy:='16b672a0489d972f3e5e7bd510cf3553';expected_history:=null;
 else raise exception 'COMPANY_APPROVAL_LANE_UNVERIFIED';end if;
 if current_user<>'postgres'
 or md5(pg_get_functiondef('public.owner_review_company_usd_withdrawal_v1(uuid,uuid,bigint,text,text,text,bigint,text,boolean)'::regprocedure)) is distinct from 'c988b3b04ca51b71e7ab1d631878aded'
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or md5(pg_get_functiondef('public.cancel_my_company_usd_withdrawal_v1(uuid)'::regprocedure)) is distinct from '865f54549f5feffe0dfaccd36a4986cd'
 or md5(pg_get_functiondef('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text)'::regprocedure)) is distinct from 'e43e49369ca6eeb9775e74f1c0c980e9'
 or md5(pg_get_functiondef('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text,uuid)'::regprocedure)) is distinct from 'b7c7659fb97ab568c23b943c4db247d7'
 or md5(pg_get_functiondef('private.usd_company_receipt_v1(private.usd_company_withdrawal_request_v1)'::regprocedure)) is distinct from '9426bd6c075316834b8e86dabde2a42e'
 or md5(pg_get_functiondef('private.usd_company_refund_v1(uuid,text,uuid,text)'::regprocedure)) is distinct from '2bddead6ae37a5caef77ea47f91ba8d7'
 or md5(pg_get_functiondef('private.usd_runtime_actor_v2()'::regprocedure)) is distinct from '02912e60fc9e958e3926ef67e41829de'
 or not exists(select 1 from private.company_runtime_schedule_v1 where singleton and revision=3 and draft_revision=2 and expiry_hours=48 and auto_expiry and worker_enabled and worker_admitted)
 or not exists(select 1 from private.usd_company_withdrawal_policy_v1 where singleton and revision=1 and minimum_minor=10000 and fee_bps=500 and not request_enabled and not request_admitted and not settlement_enabled and not settlement_admitted)
 or exists(select 1 from private.usd_company_withdrawal_request_v1)
 or exists(select 1 from private.usd_company_withdrawal_payment_v1)
 or exists(select 1 from private.usd_company_withdrawal_command_v1)
 or exists(select 1 from private.usd_company_withdrawal_allocation_v1)
 or exists(select 1 from private.usd_company_withdrawal_debit_reversal_v1)
 or exists(select 1 from private.company_expiry_review_v1)
 or exists(select 1 from private.merchant_usd_receipt_v2)
 or (select md5(to_jsonb(r)::text) from private.usd_company_withdrawal_policy_v1 r) is distinct from expected_policy
 or (select md5(string_agg(md5(to_jsonb(r)::text),',' order by md5(to_jsonb(r)::text))) from private.settlement_requests r where processing_route in ('company','merchant')) is distinct from expected_history
 then raise exception 'COMPANY_APPROVAL_GUARD_PREIMAGE_CHANGED';end if;
end $g$;
CREATE OR REPLACE FUNCTION public.owner_review_company_usd_withdrawal_v1(p_command uuid, p_request uuid, p_expected_version bigint, p_action text, p_note text, p_external_reference text DEFAULT NULL::text, p_paid_minor bigint DEFAULT NULL::bigint, p_proof_reference text DEFAULT NULL::text, p_no_external_payment boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=private.usd_runtime_actor_v2();cfg private.usd_company_withdrawal_policy_v1%rowtype;r private.usd_company_withdrawal_request_v1%rowtype;
 prior private.usd_company_withdrawal_command_v1%rowtype;payload jsonb;result jsonb;normalized text;
begin
 perform private.assert_web_runtime_founder_v1();
 if p_command is null or p_request is null or p_expected_version is null or coalesce(p_action,'') not in('approve','reject','cancel','mark_paid') or char_length(coalesce(p_note,'')) not between 8 and 500 then raise exception 'Valid review command and audit reason required';end if;
 payload:=jsonb_build_object('request',p_request,'version',p_expected_version::text,'action',p_action,'note',p_note,'reference',p_external_reference,'paidMinor',p_paid_minor::text,'proof',p_proof_reference,'noExternalPayment',p_no_external_payment);
 perform pg_advisory_xact_lock(hashtextextended('fr/usd/company/command/'||me::text||'/'||p_command::text,1));
 select * into prior from private.usd_company_withdrawal_command_v1 where actor_id=me and command_id=p_command;
 if found then if prior.payload<>payload then raise exception 'Review command reused with different details';end if;return prior.result;end if;
 select * into strict r from private.usd_company_withdrawal_request_v1 where id=p_request for update;
 if r.version<>p_expected_version then raise exception 'Company request changed; refresh before reviewing';end if;
 if p_action in('reject','cancel') then
  if p_no_external_payment is distinct from true then raise exception 'Confirm that no external payment was made before refunding';end if;
  if not exists(select 1 from private.settlement_requests q where q.id=r.id and q.user_id=r.user_id and q.processing_route='company' and q.source_account='usd_wallet' and q.amount_units=r.gross_minor and q.status='pending' and q.external_reference is null and q.paid_at is null and q.reviewed_at is null and q.reviewer_id is null for update) then raise exception 'Company shared pending escrow requires reconciliation';end if;
  if r.status<>'pending' or r.approved_by is not null or r.paid_by is not null or r.approved_at is not null or r.paid_at is not null or r.external_reference is not null or r.normalized_external_reference is not null or r.proof_reference is not null or exists(select 1 from private.usd_company_withdrawal_payment_v1 where request_id=r.id) then raise exception 'Only unaccepted, externally unpaid Company request may be returned here; reconcile accepted payment separately';end if;
  result:=private.usd_company_refund_v1(r.id,case when p_action='cancel' then 'cancelled' else 'rejected' end,me,p_note);
 elsif p_action='approve' then
  -- While settlement is held, keep unaccepted escrow returnable and expiry active.
  SELECT * INTO STRICT cfg FROM private.usd_company_withdrawal_policy_v1 WHERE singleton FOR SHARE;
  IF NOT cfg.settlement_admitted OR NOT cfg.settlement_enabled THEN RAISE EXCEPTION 'Company approval held; settlement is not enabled and admitted' USING ERRCODE='55000';END IF;
  if r.status<>'pending' then raise exception 'Only a pending Company request can be approved';end if;
  if not exists(select 1 from private.settlement_requests q where q.id=r.id and q.user_id=r.user_id and q.processing_route='company' and q.source_account='usd_wallet' and q.amount_units=r.gross_minor and q.status='pending' and q.external_reference is null and q.paid_at is null and q.reviewed_at is null and q.reviewer_id is null for update) or exists(select 1 from private.usd_company_withdrawal_payment_v1 where request_id=r.id) then raise exception 'Company pending escrow requires reconciliation';end if;
  if exists(select 1 from private.company_pending_expiry_v1 e where e.request_id=r.id and e.due_at<=clock_timestamp()) then raise exception 'Pending request expired; automatic cancellation or manual check required';end if;
  perform private.usd_company_requester_allowed_v1(r.user_id);
  update private.usd_company_withdrawal_request_v1 set status='approved',approved_by=me,approved_at=clock_timestamp(),version=version+1,updated_at=clock_timestamp() where id=r.id returning * into r;
  update private.settlement_requests set status='approved',reviewer_id=me,review_note=p_note,reviewed_at=clock_timestamp(),updated_at=clock_timestamp() where id=r.id;
  result:=private.usd_company_receipt_v1(r);
 else
  select * into strict cfg from private.usd_company_withdrawal_policy_v1 where singleton for share;
  if not cfg.settlement_admitted or not cfg.settlement_enabled then raise exception 'Manual Company settlement is not enabled and admitted';end if;
  if r.status<>'approved' or p_paid_minor is distinct from r.net_minor or char_length(coalesce(p_external_reference,'')) not between 8 and 160 or char_length(coalesce(p_proof_reference,'')) not between 8 and 500
   or p_external_reference~'[[:cntrl:]]' or p_proof_reference~'[[:cntrl:]]' then raise exception 'Approved request, exact net USD, transaction reference and payment proof reference required';end if;
  normalized:=lower(regexp_replace(p_external_reference,'[[:space:]]','','g'));
  if char_length(normalized)<8 then raise exception 'Valid external transaction reference required';end if;
  insert into private.usd_company_withdrawal_payment_v1(request_id,net_minor,fee_minor,external_reference,proof_reference,attested_by)
  values(r.id,r.net_minor,r.fee_minor,normalized,p_proof_reference,me);
  update private.usd_company_withdrawal_request_v1 set status='paid',external_reference=p_external_reference,normalized_external_reference=normalized,proof_reference=p_proof_reference,paid_by=me,paid_at=clock_timestamp(),version=version+1,updated_at=clock_timestamp() where id=r.id returning * into r;
  update private.settlement_requests set status='paid',reviewer_id=me,external_reference=p_external_reference,review_note=p_note,reviewed_at=clock_timestamp(),paid_at=clock_timestamp(),updated_at=clock_timestamp() where id=r.id;
  result:=private.usd_company_receipt_v1(r);
 end if;
 insert into private.usd_company_withdrawal_command_v1(actor_id,command_id,payload,result)values(me,p_command,payload,result);
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata)values(me,'usd.company.review.'||p_action,'company_usd',p_request::text,jsonb_build_object('commandId',p_command,'version',result->>'version','externalProviderVerified',false));
 return result;
end $function$
;
do $post$ declare e text; p text; expected_policy text; expected_history text;
begin
 select environment,project_ref into strict e,p from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,p)=('production','zspcgyhchaqpiyujyxqp') then expected_policy:='ecc8b0884734593626decd5c75281ce2';expected_history:='16dd8396575cd6fd75d03634afa86248';
 elsif (e,p)=('staging','supaxsiylqysvzutwjrw') then expected_policy:='16b672a0489d972f3e5e7bd510cf3553';expected_history:=null;
 else raise exception 'COMPANY_APPROVAL_LANE_UNVERIFIED';end if;
 if current_user<>'postgres'
 or md5(pg_get_functiondef('private.assert_web_runtime_founder_v1()'::regprocedure)) is distinct from '39c254d1b39513ee250dd3d2e1e0e179'
 or md5(pg_get_functiondef('public.cancel_my_company_usd_withdrawal_v1(uuid)'::regprocedure)) is distinct from '865f54549f5feffe0dfaccd36a4986cd'
 or md5(pg_get_functiondef('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text)'::regprocedure)) is distinct from 'e43e49369ca6eeb9775e74f1c0c980e9'
 or md5(pg_get_functiondef('public.request_company_usd_withdrawal_v1(uuid,bigint,bigint,text,text,text,uuid)'::regprocedure)) is distinct from 'b7c7659fb97ab568c23b943c4db247d7'
 or md5(pg_get_functiondef('private.usd_company_receipt_v1(private.usd_company_withdrawal_request_v1)'::regprocedure)) is distinct from '9426bd6c075316834b8e86dabde2a42e'
 or md5(pg_get_functiondef('private.usd_company_refund_v1(uuid,text,uuid,text)'::regprocedure)) is distinct from '2bddead6ae37a5caef77ea47f91ba8d7'
 or md5(pg_get_functiondef('private.usd_runtime_actor_v2()'::regprocedure)) is distinct from '02912e60fc9e958e3926ef67e41829de'
 or not exists(select 1 from private.company_runtime_schedule_v1 where singleton and revision=3 and draft_revision=2 and expiry_hours=48 and auto_expiry and worker_enabled and worker_admitted)
 or not exists(select 1 from private.usd_company_withdrawal_policy_v1 where singleton and revision=1 and minimum_minor=10000 and fee_bps=500 and not request_enabled and not request_admitted and not settlement_enabled and not settlement_admitted)
 or exists(select 1 from private.usd_company_withdrawal_request_v1)
 or exists(select 1 from private.usd_company_withdrawal_payment_v1)
 or exists(select 1 from private.usd_company_withdrawal_command_v1)
 or exists(select 1 from private.usd_company_withdrawal_allocation_v1)
 or exists(select 1 from private.usd_company_withdrawal_debit_reversal_v1)
 or exists(select 1 from private.company_expiry_review_v1)
 or exists(select 1 from private.merchant_usd_receipt_v2)
 or (select md5(to_jsonb(r)::text) from private.usd_company_withdrawal_policy_v1 r) is distinct from expected_policy
 or (select md5(string_agg(md5(to_jsonb(r)::text),',' order by md5(to_jsonb(r)::text))) from private.settlement_requests r where processing_route in ('company','merchant')) is distinct from expected_history
 then raise exception 'COMPANY_APPROVAL_GUARD_POSTIMAGE_CHANGED';end if;
end $post$;
commit;
