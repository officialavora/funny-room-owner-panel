CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA private;CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('fixture.actor',true),'')::uuid$$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$SELECT coalesce(nullif(current_setting('fixture.jwt',true),'')::jsonb,'{}')$$;
CREATE TABLE private.admin_roles(user_id uuid,role text,protected boolean);CREATE TABLE private.role_assignments(user_id uuid,role_key text,status text,starts_at timestamptz,expires_at timestamptz);CREATE TABLE private.role_definitions(role_key text,active boolean);
CREATE FUNCTION private.is_founder(p uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT EXISTS(SELECT 1 FROM private.admin_roles WHERE user_id=p AND role='owner' AND protected)$$;
CREATE TABLE public.profiles(id uuid PRIMARY KEY,public_id bigint NOT NULL);
CREATE TABLE private.fixture_finance_scope(actor uuid,target uuid,PRIMARY KEY(actor,target));
CREATE FUNCTION private.has_permission_for_user(p text,t uuid,a uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT p='finance.view' AND (private.is_founder(a) OR EXISTS(SELECT 1 FROM private.fixture_finance_scope WHERE actor=a AND target=t))$$;
CREATE TABLE private.usd_instant_global_host_environment_v1(singleton boolean PRIMARY KEY,project_ref text NOT NULL,environment text NOT NULL);
INSERT INTO private.usd_instant_global_host_environment_v1 VALUES(true,'supaxsiylqysvzutwjrw','staging');
CREATE TABLE private.owner_wallet_adjust_gate_v1(asset text PRIMARY KEY,enabled boolean,revision bigint,review_ref text);
CREATE TABLE private.owner_wallet_adjust_admission_v1(project_ref text,asset text,review_ref text);
INSERT INTO private.owner_wallet_adjust_gate_v1 VALUES('COIN',false,0,NULL),('DIAMOND',false,0,NULL);
CREATE TABLE public.rooms(id uuid PRIMARY KEY,public_id bigint);CREATE TABLE public.gift_catalog(id uuid PRIMARY KEY,name text);
CREATE TABLE public.gift_transactions(id uuid PRIMARY KEY,gift_id uuid,sender_id uuid,receiver_id uuid,room_id uuid,quantity integer,total_coins bigint,is_self_gift boolean);
CREATE TABLE private.seller_transfers(id uuid PRIMARY KEY,seller_id uuid,recipient_id uuid,coin_amount bigint,seller_balance_after bigint,note text);
CREATE TABLE private.economy_audit_v1(event_id uuid PRIMARY KEY,user_id uuid,event_type text,coin_delta bigint,diamond_delta bigint,coin_balance_after bigint,diamond_balance_after bigint,reference_type text,reference_id text,actor_id uuid,note text,occurred_at timestamptz);
CREATE OR REPLACE FUNCTION private.assert_web_runtime_founder_v1()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid();
begin
 if actor is null or auth.jwt()->>'is_anonymous'='true'
 or private.is_founder(actor) is distinct from true then
  raise exception 'FOUNDER_REQUIRED' using errcode='42501';
 end if;
 -- Stage's legacy founder helper omits start/definition checks. Narrow this new
 -- web entry identically on both projects without changing legacy authority APIs.
 if not exists(select 1 from private.admin_roles a where a.user_id=actor and a.role='owner' and a.protected)
 and not exists(select 1 from private.role_assignments a join private.role_definitions d on d.role_key=a.role_key and d.active
  where a.user_id=actor and a.role_key='root_founder' and a.status in ('active','temporary')
   and (a.starts_at is null or a.starts_at<=now()) and (a.expires_at is null or a.expires_at>now())) then
  raise exception 'FOUNDER_REQUIRED' using errcode='42501';
 end if;
 return actor;
end $function$;
CREATE OR REPLACE FUNCTION private.owner_wallet_adjust_actor_v1()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare op uuid:=private.assert_web_runtime_founder_v1(); env text;
begin
 select project_ref into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if op is null or private.is_founder(op) is distinct from true or coalesce(auth.jwt()->>'is_anonymous','false')<>'false'
  or auth.jwt()->>'iss' is distinct from 'https://'||env||'.supabase.co/auth/v1'
 then raise exception 'Verified project Founder required' using errcode='42501';end if;
 return op;
end $function$;
CREATE OR REPLACE FUNCTION public.owner_read_wallet_adjustment_gate_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid:=private.owner_wallet_adjust_actor_v1(); env private.usd_instant_global_host_environment_v1%rowtype; payload jsonb;
begin
 select * into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 select jsonb_object_agg(g.asset,jsonb_build_object('enabled',g.enabled,'revision',g.revision::text,'reviewRef',g.review_ref,
 'admitted',exists(select 1 from private.owner_wallet_adjust_admission_v1 d where d.project_ref=env.project_ref and d.asset=g.asset)))
 into payload from private.owner_wallet_adjust_gate_v1 g;
 return jsonb_build_object('actor_id',a,'lane',env.environment,'assets',payload,'usdRoute','existing_manual_usd_single_user','teamAndAllExecution',false,'reversalSupported',false);
end $function$;
CREATE OR REPLACE FUNCTION public.owner_user_economy_report(p_public_id bigint, p_limit integer DEFAULT 200)
 RETURNS TABLE(event_id uuid, event_type text, coin_delta bigint, diamond_delta bigint, coin_balance_after bigint, diamond_balance_after bigint, reference_type text, reference_id text, actor_public_id bigint, note text, details jsonb, occurred_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me uuid:=auth.uid(); target uuid;begin
 select p.id into target from public.profiles p where p.public_id=p_public_id;
 if target is null then raise exception 'User not found'; end if;
 if me is null or not private.has_permission_for_user('finance.view',target,me) then raise exception 'Finance permission required for this user scope'; end if;
 return query
 select ea.event_id,ea.event_type,ea.coin_delta,ea.diamond_delta,ea.coin_balance_after,ea.diamond_balance_after,ea.reference_type,ea.reference_id,ap.public_id,ea.note,
   case
    when ea.reference_type='gift' then (select jsonb_build_object('gift_name',gc.name,'sender_public_id',sp.public_id,'receiver_public_id',rp.public_id,'room_public_id',ro.public_id,'quantity',gt.quantity,'total_coins',gt.total_coins,'is_self_gift',gt.is_self_gift) from public.gift_transactions gt join public.gift_catalog gc on gc.id=gt.gift_id join public.profiles sp on sp.id=gt.sender_id join public.profiles rp on rp.id=gt.receiver_id left join public.rooms ro on ro.id=gt.room_id where gt.id::text=ea.reference_id)
    when ea.reference_type='seller_transfer' then (select jsonb_build_object('seller_public_id',sp.public_id,'recipient_public_id',rp.public_id,'coin_amount',st.coin_amount,'seller_balance_after',st.seller_balance_after,'note',st.note) from private.seller_transfers st join public.profiles sp on sp.id=st.seller_id join public.profiles rp on rp.id=st.recipient_id where st.id::text=ea.reference_id)
    else jsonb_build_object('reference_type',ea.reference_type,'reference_id',ea.reference_id)
   end as details,
   ea.occurred_at
 from private.economy_audit_v1 ea left join public.profiles ap on ap.id=ea.actor_id
 where ea.user_id=target
 order by ea.occurred_at desc,ea.event_id desc
 limit greatest(1,least(coalesce(p_limit,200),1000));
end$function$;
