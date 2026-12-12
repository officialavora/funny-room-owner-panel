create table private.store_purchase_policy_v1(singleton boolean primary key default true check(singleton),locked boolean not null default true,revision integer not null default 1 check(revision>0));
create table private.store_purchase_policy_requests_v1(actor_id uuid not null,request_id uuid not null,response jsonb not null,primary key(actor_id,request_id));
alter table private.store_purchase_policy_v1 enable row level security;
alter table private.store_purchase_policy_requests_v1 enable row level security;
revoke all on private.store_purchase_policy_v1,private.store_purchase_policy_requests_v1 from public,anon,authenticated;
insert into private.store_purchase_policy_v1(singleton,locked) values(true,false);
CREATE OR REPLACE FUNCTION private.require_store_purchases_open_v1()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare is_locked boolean;
begin
 select locked into is_locked from private.store_purchase_policy_v1 where singleton for share;
 if is_locked is distinct from false then raise exception 'Store purchases are locked' using errcode='42501'; end if;
end $function$
;
CREATE OR REPLACE FUNCTION public.load_store_purchase_policy_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid := auth.uid(); policy private.store_purchase_policy_v1%rowtype;
begin
 if actor is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into strict policy from private.store_purchase_policy_v1 where singleton;
 return jsonb_build_object('scope','all_store_cosmetics','locked',policy.locked,'revision',policy.revision,'can_unlock',coalesce(private.is_founder(actor),false));
end $function$
;
CREATE OR REPLACE FUNCTION public.owner_set_store_purchase_policy_v1(p_locked boolean, p_expected_revision integer, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid := auth.uid(); prior private.store_purchase_policy_v1%rowtype; saved private.store_purchase_policy_v1%rowtype; receipt jsonb; previous jsonb; intent jsonb;
begin
 if actor is null or private.is_founder(actor) is distinct from true then raise exception 'Founder access required' using errcode='42501'; end if;
 if p_locked is null or p_expected_revision is null or p_request_id is null or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'Lock, revision, request ID and reason are required'; end if;
 intent := jsonb_build_object('locked',p_locked,'revision',p_expected_revision,'reason',btrim(p_reason));
 select * into strict prior from private.store_purchase_policy_v1 where singleton for update;
 select response into previous from private.store_purchase_policy_requests_v1 where actor_id=actor and request_id=p_request_id;
 if found then
   if previous->'intent' is distinct from intent then raise exception 'Request ID belongs to another policy change'; end if;
   return previous->'receipt';
 end if;
 if prior.revision<>p_expected_revision then raise exception 'Store policy changed. Refresh and retry.'; end if;
 update private.store_purchase_policy_v1 set locked=p_locked,revision=revision+1 where singleton returning * into saved;
 insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
 values(actor,'store.purchase_policy.changed','store','all_store_cosmetics',to_jsonb(prior),to_jsonb(saved),jsonb_build_object('reason',btrim(p_reason),'request_id',p_request_id));
 receipt := jsonb_build_object('scope','all_store_cosmetics','locked',saved.locked,'revision',saved.revision,'can_unlock',true);
 insert into private.store_purchase_policy_requests_v1(actor_id,request_id,response)
 values(actor,p_request_id,jsonb_build_object('intent',intent,'receipt',receipt));
 return receipt;
end $function$
;CREATE OR REPLACE FUNCTION public.purchase_cosmetic(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid(); item public.cosmetic_catalog%rowtype; bal bigint; current_exp timestamptz; new_exp timestamptz; grant_id uuid;
begin
 if me is null then raise exception 'Authentication required'; end if;
 perform private.require_store_purchases_open_v1();
 select * into item from public.cosmetic_catalog where code=p_code and active;
 if item.code is null then raise exception 'Item not found'; end if;
 if not coalesce(item.purchasable,false) or coalesce(item.price_coins,0)<=0 then raise exception 'This item is not for sale'; end if;
 select expires_at into current_exp from private.cosmetic_grants where user_id=me and cosmetic_code=item.code and status='active' and starts_at<=now() and (expires_at is null or expires_at>now()) order by expires_at desc nulls first limit 1;
 if found and current_exp is null then raise exception 'You already own this item permanently'; end if;
 select coin_balance into bal from public.wallets where user_id=me for update;
 if coalesce(bal,0)<item.price_coins then raise exception 'Not enough coins'; end if;
 update public.wallets set coin_balance=coin_balance-item.price_coins,updated_at=now() where user_id=me;
 insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note)
 values(me,'cosmetic_purchase',-item.price_coins,0,'cosmetic',item.code,me,'Premium Mall purchase: '||item.name);
 new_exp:=greatest(coalesce(current_exp,now()),now()) + make_interval(days=>greatest(1,least(coalesce(item.duration_days,30),3650)));
 update private.cosmetic_grants set status='expired',updated_at=now() where user_id=me and cosmetic_code=item.code and status='active' and expires_at is not null;
 insert into private.cosmetic_grants(user_id,cosmetic_code,source,source_ref,status,starts_at,expires_at,granted_by,reason)
 values(me,item.code,'purchase','coin_purchase','active',now(),new_exp,me,'Purchased with Funny Room coins') returning id into grant_id;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(me,'cosmetic.purchase','cosmetic',item.code,jsonb_build_object('price_coins',item.price_coins,'expires_at',new_exp,'grant_id',grant_id));
 return jsonb_build_object('code',item.code,'name',item.name,'kind',item.kind,'price_coins',item.price_coins,'expires_at',new_exp,'balance',bal-item.price_coins);
end $function$
;
CREATE OR REPLACE FUNCTION public.purchase_cosmetics_v142(p_codes text[], p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid();codes text[];payload jsonb;saved private.cosmetic_requests_v142%rowtype;item public.cosmetic_catalog%rowtype;v_code text;result jsonb:='[]';one jsonb;balance bigint;total numeric:=0;
begin
 if me is null or p_request_id is null then raise exception 'Authentication and request ID required';end if;
 select array_agg(distinct x order by x) into codes from unnest(p_codes) x;
 if coalesce(cardinality(codes),0) not between 1 and 9 or array_position(codes,null) is not null then raise exception 'Select 1–9 cosmetics';end if;
 payload:=to_jsonb(codes);perform pg_advisory_xact_lock(hashtextextended(me::text||':cp142:'||p_request_id::text,0));
 select * into saved from private.cosmetic_requests_v142 where user_id=me and request_id=p_request_id;
 if found then if saved.payload<>payload then raise exception 'Request ID belongs to another selection';end if;return saved.response||jsonb_build_object('replayed',true);end if;
 perform private.require_store_purchases_open_v1();
 -- Lock catalog rows in one deterministic order before taking the wallet lock.
 foreach v_code in array codes loop
 select * into item from public.cosmetic_catalog c where c.code=v_code and c.active for share;
 if item.code is null then raise exception 'Cosmetic not found';end if;
 if item.tier='official' or not item.purchasable or item.price_coins<=0 or exists(select 1 from private.cosmetic_role_defaults d where d.cosmetic_code=v_code) or exists(select 1 from public.cosmetic_set_items_v142 i join public.cosmetic_sets_v142 s on s.code=i.set_code where i.cosmetic_code=v_code and s.official) then raise exception 'This cosmetic is assignment only';end if;
 if not private.cosmetic_active_v142(me,v_code) then total:=total+item.price_coins;end if;
 end loop;
 select coin_balance into balance from public.wallets where user_id=me for update;
 if balance is null or balance<total then raise exception 'Not enough coins';end if;
 foreach v_code in array codes loop
 if not private.cosmetic_active_v142(me,v_code) then one:=public.purchase_cosmetic(v_code);else one:=jsonb_build_object('code',v_code,'already_owned',true,'price_coins',0);end if;
 perform public.equip_cosmetic_v142(v_code);result:=result||jsonb_build_array(one);
 end loop;
 select coin_balance into balance from public.wallets where user_id=me;
 one:=jsonb_build_object('items',result,'balance',balance,'request_id',p_request_id,'replayed',false);
 insert into private.cosmetic_requests_v142(user_id,request_id,payload,response) values(me,p_request_id,payload,one);
 return one;
end $function$
;
revoke all on function private.require_store_purchases_open_v1() from public,anon,authenticated;
revoke all on function public.load_store_purchase_policy_v1(),public.owner_set_store_purchase_policy_v1(boolean,integer,text,uuid) from public,anon;
grant execute on function public.load_store_purchase_policy_v1(),public.owner_set_store_purchase_policy_v1(boolean,integer,text,uuid) to authenticated;

notify pgrst, 'reload schema';

