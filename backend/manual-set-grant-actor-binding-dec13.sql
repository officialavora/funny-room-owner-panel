create or replace function public.owner_grant_store_set_v1(p_public_id bigint,p_expected_user_id uuid,p_set text,p_days integer,p_reason text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare actor uuid:=auth.uid();old private.owner_manual_set_receipts_v1%rowtype;recipient uuid;codes text[];code text;grant_id uuid;grants jsonb:='[]'::jsonb;result jsonb;
begin
 perform private.owner_require_manual_prop_actor_v1(actor);
 if p_public_id is null or p_public_id<1000 or p_expected_user_id is null or p_request_id is null
 or p_set is null or char_length(p_set) not between 1 and 128 or p_set<>btrim(p_set)
 or (p_days is not null and p_days not between 1 and 3650) or char_length(btrim(coalesce(p_reason,''))) not between 5 and 500 then
 raise exception 'INVALID_SET_GRANT' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('owner_set_v1/'||actor::text||'/'||p_request_id::text,0));
 select r.* into old from private.owner_manual_set_receipts_v1 r where r.actor=auth.uid() and r.request_id=p_request_id;
 if found then
 if old.target is distinct from p_expected_user_id or old.public_id is distinct from p_public_id or old.set_code is distinct from p_set or old.days is distinct from p_days or old.reason is distinct from btrim(p_reason) then raise exception 'REQUEST_KEY_ALREADY_BOUND' using errcode='22023';end if;
 return old.result;end if;
 perform 1 from public.cosmetic_sets_v142 where public.cosmetic_sets_v142.code=p_set and active for share;
 if not found then raise exception 'ACTIVE_SET_REQUIRED' using errcode='22023';end if;
 perform 1 from public.cosmetic_set_items_v142 where set_code=p_set order by cosmetic_code for share;
 perform 1 from public.cosmetic_catalog c join public.cosmetic_set_items_v142 i on i.cosmetic_code=c.code where i.set_code=p_set order by c.code for share of c;
 select array_agg(c.code order by c.code) into codes from public.cosmetic_set_items_v142 i join public.cosmetic_catalog c on c.code=i.cosmetic_code where i.set_code=p_set and c.active;
 if coalesce(cardinality(codes),0) not between 1 and 64 or cardinality(codes)<>(select count(*) from public.cosmetic_set_items_v142 where set_code=p_set) then raise exception 'ALL_SET_ITEMS_MUST_BE_ACTIVE' using errcode='22023';end if;
 select id into recipient from public.profiles where public_id=p_public_id and status='active' for update;
 if recipient is distinct from p_expected_user_id then raise exception 'RECIPIENT_CHANGED' using errcode='22023';end if;
 foreach code in array codes loop
 grant_id:=public.owner_grant_cosmetic(p_public_id,code,p_days,btrim(p_reason));
 if grant_id is null then raise exception 'GRANT_RECEIPT_UNVERIFIED';end if;
 grants:=grants||jsonb_build_array(jsonb_build_object('code',code,'grant_id',grant_id));
 end loop;
 result:=jsonb_build_object('set',p_set,'public_id',p_public_id::text,'user_id',recipient,'grants',grants);
 insert into private.owner_manual_set_receipts_v1(actor,request_id,target,public_id,set_code,days,reason,result) values(actor,p_request_id,recipient,p_public_id,p_set,p_days,btrim(p_reason),result);
 insert into public.audit_log(actor_id,action,target_type,target_id,after_data,metadata)
 values(actor,'owner_manual_set_grant','user',recipient::text,result,jsonb_build_object('request_id',p_request_id,'days',p_days,'reason',btrim(p_reason)));
 return result;
end $f$;
revoke all on function public.owner_grant_store_set_v1(bigint,uuid,text,integer,text,uuid) from public,anon;
grant execute on function public.owner_grant_store_set_v1(bigint,uuid,text,integer,text,uuid) to authenticated;
notify pgrst,'reload schema';


