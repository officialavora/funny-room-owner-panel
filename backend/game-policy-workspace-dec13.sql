insert into public.feature_flags(key,enabled,config) values('games',false,'{}'),('demo_economy',false,'{}') on conflict(key) do nothing;
insert into private.policy_settings(policy_key,value,description) values('game.demo_reward_policy','{"enabled":false,"wagering":false,"return_percent":75,"min_percent":70,"max_percent":75,"real_money":false}','Existing Test Coin runtime policy') on conflict(policy_key) do nothing;
create function public.owner_load_game_policy_workspace_v2() returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();p jsonb;hash text;begin
 perform 1 from public.feature_flags where key in('games','demo_economy') order by key for share;
 select value into strict p from private.policy_settings where policy_key='game.demo_reward_policy' for share;
 select encode(extensions.digest(jsonb_build_array((select jsonb_agg(to_jsonb(f) order by key) from public.feature_flags f where key in('games','demo_economy')),(select to_jsonb(s) from private.policy_settings s where policy_key='game.demo_reward_policy'))::text,'sha256'),'hex') into hash;
 return jsonb_build_object('actor_id',a,'games_enabled',(select enabled from public.feature_flags where key='games'),'demo_economy_enabled',(select enabled from public.feature_flags where key='demo_economy'),'policy_enabled',coalesce((p->>'enabled')::boolean,false),'wagering',coalesce((p->>'wagering')::boolean,false),'return_percent',coalesce((p->>'return_percent')::numeric,75),'min_percent',70,'max_percent',75,'real_money',false,'snapshot_hash',hash);
end $fn$;
create function public.owner_save_game_policy_workspace_v2(p_games_enabled boolean,p_demo_economy_enabled boolean,p_policy_enabled boolean,p_wagering boolean,p_return_percent numeric,p_snapshot_hash text,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1();before_row jsonb;before_value jsonb;after_value jsonb;begin
 if p_games_enabled is null or p_demo_economy_enabled is null or p_policy_enabled is null or p_wagering is null or p_return_percent is null or p_return_percent not between 70 and 75 or p_return_percent*100<>trunc(p_return_percent*100) or p_snapshot_hash is null or p_snapshot_hash!~'^[a-f0-9]{64}$' or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then raise exception 'GAME_POLICY_INVALID' using errcode='22023';end if;
 perform 1 from public.feature_flags where key in('games','demo_economy') order by key for update;
 select value into strict before_value from private.policy_settings where policy_key='game.demo_reward_policy' for update;
 before_row:=public.owner_load_game_policy_workspace_v2();
 if before_row->>'snapshot_hash'<>p_snapshot_hash then raise exception 'GAME_POLICY_CHANGED_REFRESH' using errcode='40001';end if;
 after_value:=before_value||jsonb_build_object('enabled',p_policy_enabled,'wagering',p_wagering,'return_percent',p_return_percent,'min_percent',70,'max_percent',75,'real_money',false);
 update public.feature_flags set enabled=p_games_enabled,updated_at=clock_timestamp() where key='games' and enabled is distinct from p_games_enabled;
 update public.feature_flags set enabled=p_demo_economy_enabled,updated_at=clock_timestamp() where key='demo_economy' and enabled is distinct from p_demo_economy_enabled;
 update private.policy_settings set value=after_value,updated_by=a,updated_at=clock_timestamp() where policy_key='game.demo_reward_policy' and value is distinct from after_value;
 if before_row->>'snapshot_hash'<>(public.owner_load_game_policy_workspace_v2()->>'snapshot_hash') then
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(a,'game.policy_workspace','policy','game.demo_reward_policy',jsonb_build_object('reason',btrim(p_reason),'before',before_row,'before_policy',before_value,'after_policy',after_value,'games_enabled',p_games_enabled,'demo_economy_enabled',p_demo_economy_enabled));end if;
 return public.owner_load_game_policy_workspace_v2();
end $fn$;
revoke all on function public.owner_load_game_policy_workspace_v2(),public.owner_save_game_policy_workspace_v2(boolean,boolean,boolean,boolean,numeric,text,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_load_game_policy_workspace_v2(),public.owner_save_game_policy_workspace_v2(boolean,boolean,boolean,boolean,numeric,text,text) to authenticated;
notify pgrst,'reload schema';
