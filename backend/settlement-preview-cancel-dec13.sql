create function public.owner_cancel_settlement_review_v2(p_request_id uuid) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();op private.owner_settlement_reviews_v2;
begin
 if a is null then raise exception 'AUTH_REQUIRED' using errcode='42501';end if;
 select * into op from private.owner_settlement_reviews_v2 where actor_id=a and request_id=p_request_id for update;
 if op.id is null then raise exception 'SETTLEMENT_REVIEW_DENIED' using errcode='42501';end if;
 perform public.owner_load_settlement_review_v2(p_request_id);
 if op.state='executed' then raise exception 'EXECUTED_REVIEW_CANNOT_BE_CANCELLED' using errcode='55000';end if;
 if op.state='prepared' then
 update private.owner_settlement_reviews_v2 set state='cancelled' where id=op.id;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'settlement.review_cancelled','settlement_request',op.settlement_id::text,jsonb_build_object('request_id',p_request_id));
 end if;
 return public.owner_load_settlement_review_v2(p_request_id);
end $fn$;
revoke all on function public.owner_cancel_settlement_review_v2(uuid) from public,anon,authenticated,service_role;
grant execute on function public.owner_cancel_settlement_review_v2(uuid) to authenticated;
notify pgrst,'reload schema';

