-- Owner explicitly requested showing these five approved plans on the Public Policy page.
-- Read-only metadata. No reward activation, eligibility, wallet, wagers, scheduled settlement or private actor data.
do $guard$ begin
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='production' and project_ref='zspcgyhchaqpiyujyxqp')
 or to_regprocedure('public.read_public_approved_reward_plans_v1()') is null
 or md5(pg_get_functiondef('public.read_public_approved_reward_plans_v1()'::regprocedure)) is distinct from '4668930300b0c2792284e61929abd2fe'
 or to_regprocedure('private.public_site_manifest_v1()') is null
 or md5(pg_get_functiondef('private.public_site_manifest_v1()'::regprocedure)) is distinct from '2ba0b928fd6e039321034edd958ed562'
 or has_function_privilege('anon','private.public_site_manifest_v1()','execute')
 or has_function_privilege('authenticated','private.public_site_manifest_v1()','execute')
 then raise exception 'APPROVED_REWARD_PLAN_PUBLIC_PREIMAGE_CHANGED'; end if;
end $guard$;
create or replace function public.read_public_approved_reward_plans_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare env text; ref text; m jsonb; sections jsonb; plans jsonb; k text;
begin
 select environment,project_ref into strict env,ref from private.usd_instant_global_host_environment_v1 where singleton;
 if (env,ref) is distinct from ('production'::text,'zspcgyhchaqpiyujyxqp'::text) then return null;end if;
 m:=private.public_site_manifest_v1();
 if m is null or m->>'schema' is distinct from 'funnyroom.public-site.visibility.v1' or m->>'environment' is distinct from env or jsonb_typeof(m->'site_enabled') is distinct from 'boolean' or jsonb_typeof(m->'sections') is distinct from 'object' or coalesce(m->>'revision','')!~'^[1-9][0-9]{0,18}$' then return null;end if;
 sections:=m->'sections';
 foreach k in array array['policy-rewards','policy-reward-cp','policy-reward-family','policy-reward-weekly-star','policy-reward-invite','policy-reward-game','policy-reward-svip'] loop
 if jsonb_typeof(sections->k) is distinct from 'boolean' then return null;end if;
 end loop;
 if m->'site_enabled' is distinct from 'true'::jsonb or sections->'policy-rewards' is distinct from 'true'::jsonb then
 plans:=jsonb_build_object('cp',null,'family',null,'weekly_star',null,'invite',null,'game',null,'svip',null);
 else
 plans:=jsonb_build_object(
    'cp',case when sections->'policy-reward-cp'='true'::jsonb then (SELECT jsonb_build_object('status','planned_not_active','source','owner_draft','period','weekly','rank_count',d.winner_limit,'thresholds',(SELECT jsonb_agg(jsonb_build_object('rank',(v->>'rank_min')::int,'target_coins',v->>'minimum_score','reward_coins',v->>'pair_coins') ORDER BY (v->>'rank_min')::int) FROM jsonb_array_elements(d.bands)v),'fallback_mode',d.fallback_mode,'pair_split','equal','existing_score_treatment','split_existing_score') FROM private.cp_fixed_plan_drafts_v1 d JOIN public.ranking_reward_programs p ON p.program='cp_weekly' AND p.active AND p.reward_mode='percentage' WHERE d.revision=1 AND d.revision=(SELECT max(revision) FROM private.cp_fixed_plan_drafts_v1) AND d.winner_limit=10 AND d.fallback_mode='lower_qualified' AND d.asset_revision=0 AND d.source='owner_initial_direction' AND private.cp_fixed_plan_valid_v1(d.winner_limit,d.fallback_mode,d.bands) AND jsonb_array_length(d.bands)=10 AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(d.bands)v WHERE (v->>'rank_min')::int IS DISTINCT FROM (v->>'rank_max')::int) AND NOT EXISTS(SELECT 1 FROM private.cp_coin_method_admissions_v2 a WHERE a.fixed_revision=d.revision)) else null end,
    'family',case when sections->'policy-reward-family'='true'::jsonb then (select jsonb_build_object('status','planned_not_active','source','owner_draft','period','weekly','rank_count',10,'qualification_levels',to_jsonb(d.thresholds)) from private.rank_reward_threshold_draft_revisions_v1 d where d.program='family_monthly' and d.revision=1 and d.revision=(select max(revision) from private.rank_reward_threshold_draft_revisions_v1 where program='family_monthly') and d.proposed_period_kind='weekly' and d.proposed_winner_limit=10 and to_jsonb(d.thresholds)='["100000000","200000000","300000000","400000000","500000000","600000000","700000000","800000000","900000000","1000000000"]'::jsonb and not exists(select 1 from private.ranking_reward_schedule_revisions_v1 where program='family_monthly' and admitted_at is not null and cancelled_at is null)) else null end,
    'weekly_star',case when sections->'policy-reward-weekly-star'='true'::jsonb then (select jsonb_build_object('status','planned_not_active','source','owner_draft','period','weekly','rank_count',10,'qualification_levels',d.template_thresholds,'score_side','receiving','grouping','separate_by_gift') from private.weekly_star_rank_threshold_draft_v2 d where d.singleton and d.revision=1 and d.template_rank_limit=10 and d.template_thresholds='["100000000","200000000","300000000","400000000","500000000","600000000","700000000","800000000","900000000","1000000000"]'::jsonb and private.valid_weekly_star_threshold_ladder_v2(d.template_rank_limit,d.template_thresholds) and d.current_gifts='[]'::jsonb and d.next_gifts='[]'::jsonb) else null end,
    'invite',case when sections->'policy-reward-invite'='true'::jsonb then (case when not exists(select 1 from public.reward_campaigns where (config->>'variant'='invite_friends' OR title='Invite Friends') and status<>'archived') and not exists(select 1 from private.task_definitions_v1 where (lower(category)='invite' or metric in ('invite-verified','invite-mic-minutes','invite-mic')) and state='active' and reward_kind in ('coin','coins')) then jsonb_build_object('status','planned_not_active','source','approved_specification','period','once_per_verified_invite','reward_coins','1000000','same_task_center_reward',true) else null end) else null end,
    'game',case when sections->'policy-reward-game'='true'::jsonb then (case when to_regclass('private.weekly_game_win_policy_v1') is null and not exists(select 1 from private.game_funding_policy_v1 where main_enabled) and not exists(select 1 from private.ranking_event_reward_catalog_v1 where category='games' and published is true) then jsonb_build_object('status','planned_not_active','source','approved_specification','period','weekly','metric','qualifying_total_wins','target_coins','1000000000','reward_coins','10000000') else null end) else null end
    ,'svip',case when sections->'policy-reward-svip'='true'::jsonb then (SELECT case when count(*)=10 then jsonb_build_object('status','planned_not_active','source','approved_specification','period','daily_30_days','tiers',jsonb_agg(jsonb_build_object('tier',c.tier,'daily_coins',(c.price_minor*100)::text,'days',c.duration_days,'total_coins',(c.price_minor*100*c.duration_days)::text) order by c.tier)) else null end FROM public.svip_tier_catalog c JOIN private.svip_club_daily_policies_v1 p USING(tier) JOIN private.svip_activation_packages a USING(tier) WHERE c.enabled and c.currency_code='USD' and c.duration_days=30 and c.tier between 1 and 10 and c.price_minor=c.tier::bigint*10000 and p.enabled is false and p.amount in (0,c.price_minor*100) and a.coin_reward=0) else null end
 );
 end if;
 return jsonb_build_object('schema','funnyroom.approved-reward-plans.public.v1','environment',env,'checked_at',statement_timestamp(),'visibility_revision',m->>'revision','plans',plans);
end $$;
revoke all on function public.read_public_approved_reward_plans_v1() from public,anon,authenticated,service_role;
grant execute on function public.read_public_approved_reward_plans_v1() to anon,authenticated;
notify pgrst,'reload schema';