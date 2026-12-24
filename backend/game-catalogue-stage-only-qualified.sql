BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='15s';
LOCK TABLE public.game_catalog IN SHARE ROW EXCLUSIVE MODE;
DO $guard$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM private.usd_instant_global_host_environment_v1 WHERE singleton AND environment='staging' AND project_ref='supaxsiylqysvzutwjrw')
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.load_game_catalog()')) IS DISTINCT FROM '35b13556459107ced2170d1c364f5725'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('private.assert_web_runtime_founder_v1()')) IS DISTINCT FROM '0c88534af20243f42fd1bbfc6f855c4b'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.owner_remaining_online_save_v1(text,boolean,integer,integer,text)')) IS DISTINCT FROM '5fd43ad96c90c6028dcc289852ecf6d2'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.owner_remaining_practice_save_v1(text,boolean,integer,text)')) IS DISTINCT FROM '0e36396d555a993499a308e2af4c69b6'
 OR (SELECT md5(prosrc) FROM pg_proc WHERE oid=to_regprocedure('public.owner_room_social_save_v1(text,boolean,integer,integer,text)')) IS DISTINCT FROM 'b50045b791d43b14f3401fdc58c13f24'
 OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='public.game_catalog'::regclass AND relrowsecurity)
 OR (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='game_catalog')<>1
 OR NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='game_catalog' AND policyname='game_catalog_read' AND cmd='SELECT' AND roles=ARRAY['authenticated']::name[] AND qual='active' AND with_check IS NULL)
 OR EXISTS(SELECT 1 FROM public.game_catalog WHERE config?'presentation_v1')
 OR (SELECT count(*) FROM public.game_catalog WHERE game_key=ANY(ARRAY['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards','ludo','dragon_tiger','crash_rush','pool','mic_number_pk','vote_poll']) AND active AND status='coming' AND jsonb_typeof(config)='object' AND config->'wallet_wagering'='false'::jsonb)<>21
 OR to_regprocedure('private.game_catalogue_display_v1(public.game_catalog)') IS NOT NULL
 OR to_regprocedure('public.owner_game_catalogue_load_v1()') IS NOT NULL
 OR to_regprocedure('public.owner_game_catalogue_save_v1(text,int,boolean,boolean,int,text,text)') IS NOT NULL
 THEN RAISE EXCEPTION 'GAME_CATALOGUE_PRESENTATION_PREIMAGE_CHANGED'; END IF;
END $guard$;
-- Presentation only; never create/activate a gameplay engine or alter odds/funding.
create or replace function private.game_catalogue_display_v1(g public.game_catalog)
returns jsonb language plpgsql stable set search_path='' as $$
declare p jsonb:=g.config->'presentation_v1';
begin
 if p is null then return jsonb_build_object('revision',0,'home',true,'room',true,'rank',null,'label',g.name);end if;
 if jsonb_typeof(p) is distinct from 'object' or (select count(*) from jsonb_object_keys(p))<>5
 or jsonb_typeof(p->'revision') is distinct from 'number' or (p->>'revision') !~ '^[0-9]{1,9}$'
 or not (p ? 'rank') or (p->'rank' is distinct from 'null'::jsonb and case when jsonb_typeof(p->'rank')='number' and (p->>'rank') ~ '^[0-9]{1,6}$' then (p->>'rank')::int>100000 else true end)
 or jsonb_typeof(p->'home') is distinct from 'boolean' or jsonb_typeof(p->'room') is distinct from 'boolean'
 or jsonb_typeof(p->'label') is distinct from 'string' or char_length(btrim(p->>'label')) not between 2 and 80 or p->>'label' is distinct from g.name
 then raise exception 'INVALID_CATALOGUE_PRESENTATION' using errcode='22023';end if;
 return p;
end $$;
revoke all on function private.game_catalogue_display_v1(public.game_catalog) from public,anon,authenticated,service_role;
create or replace function public.owner_game_catalogue_load_v1()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform private.assert_web_runtime_founder_v1();
 if auth.jwt()->>'iss' is distinct from 'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1' or not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw') then raise exception 'STAGING_GAME_CATALOGUE_REQUIRED' using errcode='42501';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('key',g.game_key,'name',g.name,'category',g.category,'engine',g.engine,'status',g.status,'active',g.active,'mode',g.config->>'mode','originalOrder',g.sort_order,'display',private.game_catalogue_display_v1(g),'legacyOnly',g.game_key='food_ferris') order by g.sort_order,g.name,g.game_key) from public.game_catalog g where g.active and g.status='coming' and jsonb_typeof(g.config)='object' and g.config->'wallet_wagering'='false'::jsonb and g.game_key=any(array['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards']||array['ludo','dragon_tiger','crash_rush','pool','mic_number_pk','vote_poll'])),'[]'::jsonb);
end $$;
revoke all on function public.owner_game_catalogue_load_v1() from public,anon,authenticated,service_role;
grant execute on function public.owner_game_catalogue_load_v1() to authenticated;
create or replace function public.owner_game_catalogue_save_v1(p_game text,p_revision int,p_home boolean,p_room boolean,p_rank int,p_label text,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.assert_web_runtime_founder_v1();g public.game_catalog%rowtype;prior jsonb;next jsonb;why text:=btrim(coalesce(p_reason,''));label text:=btrim(coalesce(p_label,''));
begin
 if auth.jwt()->>'iss' is distinct from 'https://supaxsiylqysvzutwjrw.supabase.co/auth/v1' or not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw') then raise exception 'STAGING_GAME_CATALOGUE_REQUIRED' using errcode='42501';end if;
 if p_game is null or p_game<>all(array['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards']||array['ludo','dragon_tiger','crash_rush','pool','mic_number_pk','vote_poll']) or p_revision is null or p_revision not between 0 and 999999998 or p_home is null or p_room is null or (p_rank is not null and p_rank not between 0 and 100000) or char_length(label) not between 2 and 80 or char_length(why) not between 8 and 500 then raise exception 'INVALID_DISPLAY_POLICY' using errcode='22023';end if;
 select * into g from public.game_catalog where game_key=p_game for update;
 if not found or g.active is distinct from true or g.status is distinct from 'coming' or g.config->'wallet_wagering' is distinct from 'false'::jsonb then raise exception 'UNKNOWN_GAME' using errcode='22023';end if;
 if jsonb_typeof(g.config) is distinct from 'object' then raise exception 'INVALID_GAME_CONFIG' using errcode='22023';end if;
 prior:=private.game_catalogue_display_v1(g);
 if label is distinct from g.name or label is distinct from (prior->>'label') or (p_game<>all(array['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards']) and p_home is distinct from (prior->>'home')::boolean) then raise exception 'UNSUPPORTED_PRESENTATION_FIELD' using errcode='22023';end if;
 if (prior->>'revision')::int<>p_revision then raise exception 'DISPLAY_POLICY_CHANGED_RELOAD' using errcode='40001';end if;
 next:=jsonb_build_object('revision',p_revision+1,'home',p_home,'room',p_room,'rank',p_rank,'label',label);
 if (prior-'revision')=(next-'revision') then raise exception 'DISPLAY_POLICY_UNCHANGED' using errcode='22023';end if;
 update public.game_catalog set config=jsonb_set(g.config,'{presentation_v1}',next,true),updated_at=clock_timestamp() where game_key=p_game;
 insert into public.audit_log(actor_id,action,target_type,target_id,metadata) values(actor,'game.catalogue_display.save','game_catalogue',p_game,jsonb_build_object('before',prior,'after',next,'reason',why));
 return jsonb_build_object('key',p_game,'display',next,'active',g.active,'status',g.status,'originalOrder',g.sort_order);
end $$;
revoke all on function public.owner_game_catalogue_save_v1(text,int,boolean,boolean,int,text,text) from public,anon,authenticated,service_role;
grant execute on function public.owner_game_catalogue_save_v1(text,int,boolean,boolean,int,text,text) to authenticated;

COMMIT;
