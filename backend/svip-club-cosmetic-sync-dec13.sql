-- Repair only missing membership cosmetics. No wallet/activation package paths.
create function public.activate_my_svip_club_cosmetics_v2() returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=auth.uid();m private.svip_memberships;b record;cg uuid;added integer:=0;until_at timestamptz;existing private.svip_entitlement_grants;
begin
 if a is null or auth.jwt()->>'is_anonymous'='true' or not exists(select 1 from public.profiles where id=a and status='active') then raise exception 'ACTIVE_ACCOUNT_REQUIRED' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('svip-cosmetic-sync:'||a::text,0));
 select * into m from private.svip_memberships where user_id=a order by created_at desc limit 1 for update;
 if m.id is null or m.status<>'active' or m.starts_at>statement_timestamp() or(not coalesce(m.permanent,false) and(m.ends_at is null or m.ends_at<=statement_timestamp())) or m.revoked_at is not null then return jsonb_build_object('active',false,'added',0);end if;
 -- Existing matching-set receipt prevents duplicate/revoked set resurrection.
 perform private.grant_cosmetic_set_reward_v142(a,'ai142_svip_'||m.tier,'svip:'||m.id::text,m.starts_at,case when m.permanent then null else m.ends_at end);
 for b in select bc.*,tb.duration_days,tb.permanent tier_permanent from public.svip_tier_benefits tb join public.svip_benefit_catalog bc on bc.code=tb.benefit_code join public.cosmetic_catalog cc on cc.code=bc.cosmetic_code and cc.active where tb.tier=m.tier and bc.enabled and bc.status='active' and bc.consumer_key is not null loop
  select * into existing from private.svip_entitlement_grants where membership_id=m.id and benefit_code=b.code;
  if found then continue;end if; -- includes explicit revoked/locked/expired decisions
  until_at:=case when m.permanent or b.tier_permanent then null else least(m.ends_at,m.starts_at+make_interval(days=>coalesce(b.duration_days,36500))) end;
  if until_at is not null and until_at<=statement_timestamp() then continue;end if;
  select id into cg from private.cosmetic_grants where user_id=a and cosmetic_code=b.cosmetic_code and source='vip' and source_ref='svip:'||m.id::text order by created_at desc limit 1;
  if cg is not null then
   -- Existing revoked/suspended grant is a deliberate decision, never resurrect it.
   if not exists(select 1 from private.cosmetic_grants where id=cg and status='active') then continue;end if;
  else
   insert into private.cosmetic_grants(user_id,cosmetic_code,source,source_ref,status,starts_at,expires_at,reason) values(a,b.cosmetic_code,'vip','svip:'||m.id::text,'active',m.starts_at,until_at,'SVIP cosmetic entitlement repair') returning id into cg;
   added:=added+1;
  end if;
  insert into private.svip_entitlement_grants(membership_id,user_id,benefit_code,cosmetic_grant_id,status,starts_at,ends_at,permanent,snapshot) values(m.id,a,b.code,cg,'active',m.starts_at,until_at,m.permanent or b.tier_permanent,to_jsonb(b));
 end loop;
 if added>0 then insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'svip.cosmetics_repaired','svip_membership',m.id::text,jsonb_build_object('added',added,'tier',m.tier));end if;
 return jsonb_build_object('active',true,'tier',m.tier,'membership_id',m.id,'added',added);
end $fn$;
revoke all on function public.activate_my_svip_club_cosmetics_v2() from public,anon,authenticated,service_role;
grant execute on function public.activate_my_svip_club_cosmetics_v2() to authenticated;
notify pgrst,'reload schema';
