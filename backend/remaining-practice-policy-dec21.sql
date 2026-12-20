-- Additive Founder-only practice rollout controls; existing catalog, status, wallet and real-money policy preserved.
-- This installs no enabled flag by default.
create or replace function public.owner_remaining_practice_load_v1()
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.assert_web_runtime_founder_v1(); result jsonb;
begin
 if actor is null or auth.uid() is null then raise exception 'FOUNDER_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object(
  'key',g.game_key,'name',g.name,'status',g.status,'active',g.active,
  'enabled',coalesce(g.config#>'{remaining_practice_v1,enabled}'='true'::jsonb,false),
  'revision',case when coalesce(g.config#>>'{remaining_practice_v1,revision}','')~'^[1-9][0-9]{0,8}$' then (g.config#>>'{remaining_practice_v1,revision}')::int else 0 end,
  'wallet',false) order by g.sort_order),'[]'::jsonb)
 into result from public.game_catalog g
 where g.game_key=any(array['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards']);
 return result;
end $$;
revoke all on function public.owner_remaining_practice_load_v1() from public,anon,authenticated;
grant execute on function public.owner_remaining_practice_load_v1() to authenticated;
create or replace function public.owner_remaining_practice_save_v1(p_key text,p_enabled boolean,p_revision integer,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.assert_web_runtime_founder_v1(); g public.game_catalog%rowtype; old_rev int; old_value jsonb; new_value jsonb;
begin
 if actor is null or auth.uid() is null then raise exception 'FOUNDER_REQUIRED' using errcode='42501'; end if;
 if p_key is null or not(p_key=any(array['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards'])) or p_enabled is null or p_revision is null or p_revision<0 or p_revision>=999999999 or length(btrim(coalesce(p_reason,''))) not between 5 and 500 then
  raise exception 'PRACTICE_POLICY_INVALID' using errcode='22023'; end if;
 select * into strict g from public.game_catalog where game_key=p_key for update;
 -- Prevent any change to an admitted wallet or already-qualified status in this route.
 if not g.active or g.status<>'coming' or g.config->'wallet_wagering' is distinct from 'false'::jsonb then raise exception 'PRACTICE_POLICY_NOT_ELIGIBLE' using errcode='22023'; end if;
 old_value:=g.config->'remaining_practice_v1';
 if old_value is not null and (jsonb_typeof(old_value)<>'object' or jsonb_typeof(old_value->'enabled') is distinct from 'boolean' or coalesce(old_value->>'revision','')!~'^[1-9][0-9]{0,8}$') then raise exception 'PRACTICE_POLICY_BAD_STATE' using errcode='22023'; end if;
 old_rev:=case when old_value is null then 0 else (old_value->>'revision')::int end;
 if old_rev<>p_revision then raise exception 'PRACTICE_POLICY_CHANGED_REFRESH' using errcode='40001';end if;
 new_value:=jsonb_build_object('enabled',p_enabled,'revision',old_rev+1,'mode','local_practice','wallet',false);
 update public.game_catalog set config=jsonb_set(config,'{remaining_practice_v1}',new_value,true),updated_at=clock_timestamp() where game_key=p_key;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(actor,'game.remaining_practice_policy','game',p_key,jsonb_build_object('reason',btrim(p_reason),'before',old_value,'after',new_value));
 return jsonb_build_object('key',p_key,'enabled',p_enabled,'revision',old_rev+1,'wallet',false);
end $$;
revoke all on function public.owner_remaining_practice_save_v1(text,boolean,integer,text) from public,anon,authenticated;
grant execute on function public.owner_remaining_practice_save_v1(text,boolean,integer,text) to authenticated;
