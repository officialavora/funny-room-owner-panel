DO $guard$ BEGIN IF md5(pg_get_functiondef('public.owner_review_settlement(uuid,text,text,text)'::regprocedure))<>'52d2d27b3d1f743d5e56cae955436585' THEN RAISE EXCEPTION 'SETTLEMENT_SOURCE_CHANGED';END IF;END $guard$;
CREATE OR REPLACE FUNCTION public.owner_review_settlement(p_request uuid, p_action text, p_external_reference text DEFAULT NULL::text, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid();r private.settlement_requests%rowtype;bal bigint;next_status text;
begin
 if me is null then raise exception 'Authentication required'; end if;
 select * into r from private.settlement_requests where id=p_request for update;
 if r.id is null then raise exception 'Settlement request not found'; end if;
 if r.processing_route<>'company' then raise exception 'Merchant withdrawals must be processed by the Merchant queue'; end if;
 if not private.has_permission_for_user('withdrawals.approve',r.user_id,me) then raise exception 'Settlement approval permission required for this user scope'; end if;
 if r.source_account not in('coin_wallet','earned_diamonds','seller_balance') then raise exception 'DEDICATED_USD_WITHDRAWAL_REVIEW_REQUIRED' using errcode='0A000';end if;
 if p_action='approve' then if r.status<>'pending' then raise exception 'Only pending request can be approved'; end if;next_status:='approved';
 elsif p_action='paid' then if r.status not in('pending','approved') then raise exception 'Request is not payable'; end if;
  if char_length(btrim(coalesce(p_external_reference,'')))<3 then raise exception 'External payment/reference is required before marking paid'; end if;next_status:='paid';
 elsif p_action='reject' then if r.status not in('pending','approved') then raise exception 'Request cannot be rejected'; end if;next_status:='rejected';
  if r.source_account='coin_wallet' then
   update public.wallets set coin_balance=coin_balance+r.amount_units,updated_at=now() where user_id=r.user_id returning coin_balance into bal;
   insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
    values(r.user_id,'settlement_refund',r.amount_units,0,'settlement_request',r.id::text,me,'Rejected company coin withdrawal refund');
  elsif r.source_account='earned_diamonds' then
   update public.wallets set earned_balance=earned_balance+r.amount_units,updated_at=now() where user_id=r.user_id returning earned_balance into bal;
   insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
    values(r.user_id,'settlement_refund',0,r.amount_units,'settlement_request',r.id::text,me,'Rejected Diamond withdrawal refund');
  else
   update private.financial_accounts set balance=balance+r.amount_units,updated_at=now() where user_id=r.user_id and account_type='seller_balance' returning balance into bal;
   insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note)
    values(r.user_id,'seller_balance',r.amount_units,bal,'settlement.refund','settlement_request',r.id::text,me,'Rejected settlement refund');
  end if;
 else raise exception 'Action must be approve, paid or reject'; end if;
 update private.settlement_requests set status=next_status,external_reference=coalesce(nullif(btrim(coalesce(p_external_reference,'')),''),external_reference),review_note=left(coalesce(p_note,''),500),reviewer_id=me,reviewed_at=case when next_status in('approved','rejected') then now() else coalesce(reviewed_at,now()) end,paid_at=case when next_status='paid' then now() else paid_at end,updated_at=now() where id=r.id;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata)
  values(me,'settlement.'||next_status,'settlement_request',r.id::text,jsonb_build_object('processing_route','company','amount_units',r.amount_units,'source_account',r.source_account,'external_reference',nullif(btrim(coalesce(p_external_reference,'')),''),'note',left(coalesce(p_note,''),500)));
 perform private.notify_user(r.user_id,'settlement','Settlement '||next_status,replace(r.source_account,'_',' ')||' • '||r.amount_units::text||' units');
 return jsonb_build_object('id',r.id,'status',next_status,'processing_route','company','amount_units',r.amount_units,'source_account',r.source_account);
end
$function$
;

