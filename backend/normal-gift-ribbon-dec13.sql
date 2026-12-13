insert into public.feature_flags(key,enabled,config) values('normal_gift_ribbon',false,'{"duration_ms":4000}'::jsonb) on conflict(key) do nothing;
create function public.owner_load_normal_gift_ribbon_policy_v1() returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r public.feature_flags;
begin select * into strict r from public.feature_flags where key='normal_gift_ribbon';
 if jsonb_typeof(r.config->'duration_ms') is distinct from 'number' or r.config->>'duration_ms'!~'^[0-9]{4,5}$' or (r.config->>'duration_ms')::integer not between 1000 and 10000 then raise exception 'RIBBON_CONFIG_INVALID' using errcode='22023';end if;
 return jsonb_build_object('actor_id',a,'enabled',r.enabled,'duration_ms',(r.config->>'duration_ms')::integer,'revision',r.updated_at);end $fn$;
create function public.owner_save_normal_gift_ribbon_policy_v1(p_enabled boolean,p_duration_ms integer,p_expected_updated_at timestamptz,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();r public.feature_flags;next_at timestamptz;before_data jsonb;
begin
 if p_enabled is null or p_duration_ms is null or p_duration_ms not between 1000 and 10000 or p_expected_updated_at is null or not isfinite(p_expected_updated_at) or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'RIBBON_POLICY_INVALID' using errcode='22023';end if;
 select * into strict r from public.feature_flags where key='normal_gift_ribbon' for update;
 if r.updated_at is distinct from p_expected_updated_at then raise exception 'RIBBON_POLICY_CHANGED' using errcode='40001';end if;
 if r.enabled is not distinct from p_enabled and r.config->>'duration_ms'=p_duration_ms::text then return public.owner_load_normal_gift_ribbon_policy_v1();end if;
 before_data:=jsonb_build_object('enabled',r.enabled,'duration_ms',r.config->'duration_ms','revision',r.updated_at);
 next_at:=greatest(clock_timestamp(),r.updated_at+interval '1 microsecond');
 update public.feature_flags set enabled=p_enabled,config=r.config||jsonb_build_object('duration_ms',p_duration_ms),updated_at=next_at,updated_by=a where key='normal_gift_ribbon';
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'normal_gift_ribbon.policy','feature_flag','normal_gift_ribbon',jsonb_build_object('reason',btrim(p_reason),'before',before_data,'enabled',p_enabled,'duration_ms',p_duration_ms,'revision',next_at));
 return public.owner_load_normal_gift_ribbon_policy_v1();end $fn$;
create function public.load_normal_gift_ribbon_v1() returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=auth.uid();now_at timestamptz:=statement_timestamp();flag public.feature_flags;duration integer;gift jsonb;
begin
 if a is null or not exists(select 1 from public.profiles where id=a and status='active') then raise exception 'ACTIVE_ACCOUNT_REQUIRED' using errcode='42501';end if;
 select * into strict flag from public.feature_flags where key='normal_gift_ribbon';
 if not flag.enabled then return jsonb_build_object('enabled',false,'gift',null,'server_now_ms',floor(extract(epoch from now_at)*1000)::bigint);end if;
 if flag.config->>'duration_ms'!~'^[0-9]{4,5}$' or jsonb_typeof(flag.config->'duration_ms') is distinct from 'number' then raise exception 'RIBBON_CONFIG_INVALID' using errcode='22023';end if;
 duration:=(flag.config->>'duration_ms')::integer;if duration not between 1000 and 10000 then raise exception 'RIBBON_CONFIG_INVALID' using errcode='22023';end if;
 select jsonb_build_object('kind','normal_gift_ribbon','room_visibility','public','room_locked',false,'room_id',r.id,'transaction_id',t.id,'created_ms',floor(extract(epoch from t.created_at)*1000)::bigint,'duration_ms',duration,'quantity',t.quantity,'sender_name',left(s.display_name,60),'receiver_name',left(d.display_name,60),'name',left(g.name,60)) into gift
 from public.gift_transactions t join public.rooms r on r.id=t.room_id and r.visibility::text='public' and r.is_locked is false and r.is_live
 join public.gift_catalog g on g.id=t.gift_id and g.active and lower(g.category)<>'lucky'
 join public.profiles s on s.id=t.sender_id and s.status='active'
 join public.profiles d on d.id=t.receiver_id and d.status='active'
 where t.created_at<=now_at and t.created_at>now_at-make_interval(secs=>duration/1000.0) and t.quantity>0 and t.total_coins>0 and not t.is_self_gift
 and not exists(select 1 from public.user_blocks b where (b.blocker_id=a and b.blocked_id in(t.sender_id,t.receiver_id)) or (b.blocked_id=a and b.blocker_id in(t.sender_id,t.receiver_id)))
 and not exists(select 1 from private.gift_transaction_reversal_markers_v1 m where m.gift_transaction_id=t.id)
 and not exists(select 1 from private.room_access_blocks b where b.room_id=r.id and b.user_id=a and b.active and (b.expires_at is null or b.expires_at>now_at))
 and not exists(select 1 from private.owner_room_freeze_v149 f where f.room_id=r.id and f.frozen)
 order by t.created_at desc,t.id desc limit 1;
 return jsonb_build_object('enabled',true,'gift',gift,'server_now_ms',floor(extract(epoch from now_at)*1000)::bigint);
end $fn$;
revoke all on function public.owner_load_normal_gift_ribbon_policy_v1(),public.owner_save_normal_gift_ribbon_policy_v1(boolean,integer,timestamptz,text),public.load_normal_gift_ribbon_v1() from public,anon,authenticated,service_role;
grant execute on function public.owner_load_normal_gift_ribbon_policy_v1(),public.owner_save_normal_gift_ribbon_policy_v1(boolean,integer,timestamptz,text),public.load_normal_gift_ribbon_v1() to authenticated;
