CREATE OR REPLACE FUNCTION private.apply_reward_canonical(p_user uuid, p_kind text, p_code text, p_quantity bigint, p_duration_seconds bigint, p_permanent boolean, p_request_id uuid, p_actor uuid, p_reason text, p_grant uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare w public.wallets%rowtype;we uuid;fa private.financial_accounts%rowtype;fl bigint;cg uuid;cc public.cosmetic_catalog%rowtype;up private.user_progression%rowtype;new_vip integer;va uuid;v bigint;
begin
 if p_quantity<=0 or p_quantity>1000000000 then raise exception using errcode='22023',message='REWARD_QUANTITY_INVALID';end if;
 if p_duration_seconds is not null and (p_duration_seconds<=0 or p_duration_seconds>315360000) then raise exception using errcode='22023',message='REWARD_DURATION_INVALID';end if;
 if p_kind in('coins','diamonds') then
  insert into public.wallets(user_id) values(p_user) on conflict(user_id) do nothing;select * into w from public.wallets where user_id=p_user for update;
  if p_kind='coins' then update public.wallets set coin_balance=coin_balance+p_quantity,updated_at=now() where user_id=p_user returning * into w;
  else update public.wallets set earned_balance=earned_balance+p_quantity,updated_at=now() where user_id=p_user returning * into w;end if;
  insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(p_user,'owner_grant',case when p_kind='coins' then p_quantity else 0 end,case when p_kind='diamonds' then p_quantity else 0 end,'reward_grant',p_grant::text,p_actor,left(p_reason,500)) returning id into we;
  insert into private.financial_accounts(user_id,account_type,balance) values(p_user,'event_rewards',p_quantity) on conflict(user_id,account_type) do update set balance=private.financial_accounts.balance+excluded.balance,updated_at=now() returning * into fa;
  insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note) values(p_user,'event_rewards',p_quantity,fa.balance,'campaign_reward','reward_grant',p_grant::text,p_actor,left(p_reason,500)) returning id into fl;
  return jsonb_build_object('canonical_table','public.wallet_entries','canonical_id',we,'financial_ledger_id',fl,'coin_balance',w.coin_balance,'earned_balance',w.earned_balance);
 elsif p_kind in('frame','profile_frame','room_frame','seat_frame','entry','entry_effect','bubble','chat_bubble','badge','vehicle','cosmetic','room_theme','nameplate','noble','medal') then
  select * into cc from public.cosmetic_catalog where code=p_code and active; if not found then raise exception using errcode='P0002',message='COSMETIC_NOT_FOUND';end if;
  if p_kind in('frame','profile_frame','seat_frame') and cc.kind<>'frame' then raise exception using errcode='22023',message='COSMETIC_KIND_MISMATCH';end if;
  if p_kind in('entry','entry_effect') and cc.kind<>'entry' then raise exception using errcode='22023',message='COSMETIC_KIND_MISMATCH';end if;
  if p_kind in('bubble','chat_bubble') and cc.kind<>'bubble' then raise exception using errcode='22023',message='COSMETIC_KIND_MISMATCH';end if;
  if p_kind='room_frame' and cc.kind not in('room_frame','frame') then raise exception using errcode='22023',message='COSMETIC_KIND_MISMATCH';end if;
  if p_kind in('room_theme','nameplate','noble','medal') and cc.kind<>p_kind then raise exception using errcode='22023',message='COSMETIC_KIND_MISMATCH';end if;
  insert into private.cosmetic_grants(user_id,cosmetic_code,source,source_ref,status,starts_at,expires_at,granted_by,reason)
  values(p_user,cc.code,'event',p_request_id::text,'active',now(),case when p_permanent then null else now()+make_interval(secs=>p_duration_seconds::int) end,p_actor,p_reason) returning id into cg;
  return jsonb_build_object('canonical_table','private.cosmetic_grants','canonical_id',cg,'cosmetic_code',cc.code,'expires_at',case when p_permanent then null else now()+make_interval(secs=>p_duration_seconds::int) end);
 elsif p_kind='vip' then
  if p_duration_seconds is not null then raise exception using errcode='0A000',message='VIP_DURATION_NOT_CANONICAL';end if;
  -- Legacy CP/manual reward quantity is POINTS, not recharge EXP, VIP level or days.
  -- Preserve its canonical point credit/receipt; it must not grant/revoke earned VIP.
  -- No profile row lock/update: avoid introducing a profile/up lock-order inversion.
  insert into private.user_progression(user_id,prestige_points) values(p_user,p_quantity) on conflict(user_id) do update set prestige_points=private.user_progression.prestige_points+excluded.prestige_points,updated_at=now() returning * into up;
  select vip_level into new_vip from public.profiles where id=p_user;
  if not found then raise exception using errcode='P0002',message='VIP_REWARD_TARGET_NOT_FOUND';end if;
  return jsonb_build_object('canonical_table','private.user_progression','canonical_id',p_user,'prestige_points',up.prestige_points,'vip_level',new_vip,
    'reward_points_applied',p_quantity,'earned_vip_changed',false,'vip_reward_contract','points_only_v1');
 elsif p_kind='svip' then raise exception using errcode='0A000',message='SVIP_CANONICAL_PENDING';
 elsif p_kind='vanity_id' then
  v:=coalesce(nullif(p_code,'')::bigint,0);perform pg_advisory_xact_lock(v);perform 1 from public.vanity_id_inventory where vanity_id=v and status='available' and not protected for update;
  if not found then raise exception using errcode='23505',message='VANITY_UNAVAILABLE_OR_PROTECTED';end if;
  insert into public.vanity_id_assignments(vanity_id,user_id,starts_at,ends_at,permanent,state,source,source_grant_id,assigned_by,reason) values(v,p_user,now(),case when p_permanent then null else now()+make_interval(secs=>p_duration_seconds::int) end,p_permanent,'active','campaign',p_grant,p_actor,p_reason) returning id into va;
  update public.vanity_id_inventory set status='assigned',updated_at=now() where vanity_id=v;return jsonb_build_object('canonical_table','public.vanity_id_assignments','canonical_id',va,'vanity_id',v);
 else raise exception using errcode='0A000',message='REWARD_KIND_UNSUPPORTED:'||p_kind;end if;
end$function$
;
CREATE OR REPLACE FUNCTION public.owner_reverse_reward_grant(p_grant uuid, p_operation_id uuid, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid:=private.require_reward_founder('owner.recharge_reward.reverse');g public.reward_grants;op private.owner_operations;orig private.owner_operations;w public.wallets%rowtype;fa private.financial_accounts%rowtype;cg private.cosmetic_grants%rowtype;up private.user_progression%rowtype;va public.vanity_id_assignments%rowtype;lvl int;conflict text;v_result jsonb;
begin
 if length(btrim(coalesce(p_reason,'')))<5 then raise exception using errcode='22023',message='REASON_REQUIRED'; end if;
 select * into op from private.owner_operations where id=p_operation_id for update;
 if not found or op.actor_id<>a or op.operation_type<>'reward.reverse' or op.status<>'prepared' then raise exception using errcode='22023',message='OWNER_OPERATION_PREVIEW_REQUIRED'; end if;
 select * into g from public.reward_grants where id=p_grant for update;
 if not found or g.owner_operation_id is null then conflict:='ORIGINAL_OPERATION_LINK_MISSING';
 elsif g.reversed_at is not null or g.state='reversed' then conflict:='DOUBLE_REVERSAL_BLOCKED'; end if;
 select * into orig from private.owner_operations where id=g.owner_operation_id;
 if orig.id is null then conflict:=coalesce(conflict,'ORIGINAL_OPERATION_NOT_FOUND'); end if;
 if conflict is null and g.reward_kind in('coins','diamonds') then
  select * into w from public.wallets where user_id=g.user_id for update;
  if w.user_id is null or (g.reward_kind='coins' and w.coin_balance<g.quantity) or (g.reward_kind='diamonds' and w.earned_balance<g.quantity) then conflict:='INSUFFICIENT_BALANCE'; end if;
  select * into fa from private.financial_accounts where user_id=g.user_id and account_type='event_rewards' for update;
  if fa.user_id is null or fa.balance<g.quantity then conflict:=coalesce(conflict,'FINANCIAL_LEDGER_BALANCE_CONFLICT'); end if;
 elsif conflict is null and g.reward_kind in('frame','profile_frame','room_frame','seat_frame','entry','entry_effect','bubble','chat_bubble','badge','vehicle','cosmetic','room_theme','nameplate','noble','medal') then
  select * into cg from private.cosmetic_grants where id=g.canonical_id::uuid for update;
  if cg.id is null or cg.source_ref<>g.request_id::text or cg.status not in('active','expired') then conflict:='COSMETIC_GRANT_VERSION_CONFLICT'; end if;
 elsif conflict is null and g.reward_kind='vip' then
  select * into up from private.user_progression where user_id=g.user_id for update;
  if not found or up.prestige_points is distinct from coalesce((g.after_snapshot->>'prestige_points')::bigint,-1)
     or up.prestige_points<g.quantity then conflict:='VIP_LATER_ACTIVITY_CONFLICT'; end if;
  -- Older rewards also overwrote VIP/cosmetics and have no safe before-state.
  -- Do not pretend subtracting points reverses that legacy entitlement side effect.
  if g.after_snapshot->>'vip_reward_contract' is distinct from 'points_only_v1'
     or g.after_snapshot->>'earned_vip_changed' is distinct from 'false'
     or (g.after_snapshot->>'reward_points_applied')::bigint is distinct from g.quantity then
    conflict:=coalesce(conflict,'LEGACY_VIP_REWARD_RECONCILIATION_REQUIRED');
  end if;
 elsif conflict is null and g.reward_kind='vanity_id' then
  select * into va from public.vanity_id_assignments where id=g.canonical_id::uuid for update;
  if va.id is null or va.source_grant_id<>g.id or va.state not in('active','frozen','restored') then conflict:='VANITY_ASSIGNMENT_VERSION_CONFLICT'; end if;
 end if;
 if conflict is not null then
  v_result:=jsonb_build_object('operation_id',op.id,'grant_id',p_grant,'status','manual_review_required','code','MANUAL_REVIEW_REQUIRED','conflict',conflict,'mutation_executed',false);
  update private.owner_operations set preview_only=false,status='failed',result=v_result,error_summary=jsonb_build_array(jsonb_build_object('code','MANUAL_REVIEW_REQUIRED','conflict',conflict)),started_at=coalesce(started_at,now()),completed_at=now() where id=op.id;
  return v_result;
 end if;
 if g.reward_kind in('coins','diamonds') then
  update public.wallets set coin_balance=coin_balance-case when g.reward_kind='coins' then g.quantity else 0 end,earned_balance=earned_balance-case when g.reward_kind='diamonds' then g.quantity else 0 end,updated_at=now() where user_id=g.user_id returning * into w;
  insert into public.wallet_entries(user_id,kind,coin_delta,earned_delta,reference_type,reference_id,actor_id,note) values(g.user_id,'adjustment',case when g.reward_kind='coins' then -g.quantity else 0 end,case when g.reward_kind='diamonds' then -g.quantity else 0 end,'reward_reversal',g.id::text,a,p_reason);
  update private.financial_accounts set balance=balance-g.quantity,updated_at=now() where user_id=g.user_id and account_type='event_rewards' returning * into fa;
  insert into private.financial_ledger(user_id,account_type,delta,balance_after,action,reference_type,reference_id,actor_id,note) values(g.user_id,'event_rewards',-g.quantity,fa.balance,'reward_reversal','reward_grant',g.id::text,a,p_reason);
 elsif g.reward_kind in('frame','profile_frame','room_frame','seat_frame','entry','entry_effect','bubble','chat_bubble','badge','vehicle','cosmetic','room_theme','nameplate','noble','medal') then
  update private.cosmetic_grants set status='revoked',updated_at=now(),reason=left(reason||' | reversed: '||p_reason,500) where id=cg.id;
  update public.profiles set frame_code=case when frame_code=cg.cosmetic_code then null else frame_code end,entry_code=case when entry_code=cg.cosmetic_code then null else entry_code end,bubble_code=case when bubble_code=cg.cosmetic_code then null else bubble_code end,badge_code=case when badge_code=cg.cosmetic_code then null else badge_code end where id=g.user_id;
 elsif g.reward_kind='vip' then
  -- Reverse only the exact newly recorded point credit. Earned VIP and cosmetics
  -- are outside this receipt and cannot be recalculated via the legacy 0-8 curve.
  update private.user_progression set prestige_points=prestige_points-g.quantity,updated_at=now() where user_id=g.user_id returning * into up;
 elsif g.reward_kind='vanity_id' then
  update public.vanity_id_assignments set state='revoked',updated_at=now() where id=va.id;update public.vanity_id_inventory set status=case when protected then 'blocked' else 'available' end,updated_at=now() where vanity_id=va.vanity_id;
 else raise exception using errcode='0A000',message='REWARD_REVERSAL_UNSUPPORTED'; end if;
 update public.reward_grants set state='reversed',reversed_at=now() where id=g.id;
 update private.owner_operations set preview_only=false,status='completed',reversal_of=orig.id,before_snapshot=to_jsonb(g),after_snapshot=jsonb_build_object('state','reversed'),result=jsonb_build_object('grant_id',g.id,'reversed',true),started_at=coalesce(started_at,now()),completed_at=now() where id=op.id;
 update private.owner_operations set status='reversed' where id=orig.id;
 update private.owner_operation_reversals set eligibility_status='reversed',reversal_operation_id=op.id,reversed_at=now() where operation_id=orig.id and eligibility_status='eligible';
 insert into public.reward_grant_audit(grant_id,actor_id,operation,reason,before_snapshot,after_snapshot) values(g.id,a,'canonical_reverse',p_reason,to_jsonb(g),jsonb_build_object('reversed_at',now(),'operation_id',op.id));
 return jsonb_build_object('operation_id',op.id,'grant_id',g.id,'status','completed','reversed',true,'canonical_public_id_unchanged',true);
end $function$
;

