-- REVIEW ONLY: Founder-scoped read-only Family chain preview. No reservation, schedule, qualification, payment or campaign write.
do $g$ begin
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and (environment,project_ref) in (('production','zspcgyhchaqpiyujyxqp'),('staging','supaxsiylqysvzutwjrw'))) or md5(pg_get_functiondef('private.assert_family_weekly_chain_founder_v1()'::regprocedure)) is distinct from '886ff63faa71a4b330473e727bac471c' or md5(pg_get_functiondef('public.owner_reserve_family_weekly_chain_v1(bigint,text,uuid)'::regprocedure)) is distinct from '76ddf17cba2e95da1316540e36d6ca7a' or to_regprocedure('public.owner_preview_family_weekly_chain_v1()') is not null then raise exception 'FAMILY_PREVIEW_PREIMAGE_CHANGED';end if;
end $g$;
create function public.owner_preview_family_weekly_chain_v1() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a uuid:=private.assert_family_weekly_chain_founder_v1();e text;t private.family_reward_weekly_terms_held_v1%rowtype;w jsonb;drafts jsonb;reserved bigint;future_count bigint;safe boolean;
begin
 select environment into strict e from private.usd_instant_global_host_environment_v1 where singleton;
 select * into strict t from private.family_reward_weekly_terms_held_v1 where singleton;
 w:=private.rank_reward_schedule_window_v1('family_monthly',statement_timestamp());
 select coalesce(jsonb_agg(jsonb_build_object('revision',revision::text,'mode',mode,'effective_from',effective_from,'custom_end',custom_end,'admitted',admitted_at is not null) order by revision),'[]'::jsonb) into drafts from private.ranking_reward_schedule_revisions_v1 where program='family_monthly' and cancelled_at is null;
 select count(*) into reserved from private.family_weekly_chain_reservations_v1 where cancelled_at is null;
 select count(*) into future_count from public.ranking_reward_settlements where program='family_monthly' and period_end>t.stub_from;
 safe:=jsonb_array_length(drafts)=0 and reserved=0 and future_count=0 and private.rank_reward_schedule_activation_qualified_v1() is false and not t.qualified and not t.admitted and t.stub_from>statement_timestamp() and w->>'state'='legacy' and w->>'mode'='monthly' and (w->>'period_end')::timestamptz=t.stub_from;
 return jsonb_build_object('schema',1,'environment',e,'current_window',w,'existing_active_drafts',drafts,'reserved_count',reserved,'future_settlements',future_count,'safe_without_replacing_existing_draft',safe,'proposed_stub_from',t.stub_from,'proposed_stub_end',t.stub_end,'proposed_weekly_from',t.weekly_from,'qualification_gate',private.rank_reward_schedule_activation_qualified_for_program_v1('family_monthly'),'qualified',t.qualified,'admitted',t.admitted,'posted',false,'read_only',true,'blocker',case when jsonb_array_length(drafts)>0 then 'existing_schedule_requires_explicit_resolution' when not safe then 'qualification_or_boundary_review_required' else null end);
end $$;
revoke all on function public.owner_preview_family_weekly_chain_v1() from public,anon,authenticated,service_role;
grant execute on function public.owner_preview_family_weekly_chain_v1() to authenticated;
