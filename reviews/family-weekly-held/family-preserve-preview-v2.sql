-- Stage-only read-only preserve-Feb proof. This migration does not reserve, qualify, admit, activate or settle.
do $guard$ begin
 if not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw')
 or md5(pg_get_functiondef('private.assert_family_weekly_chain_founder_v1()'::regprocedure)) is distinct from '886ff63faa71a4b330473e727bac471c'
 or md5(pg_get_functiondef('public.owner_reserve_family_weekly_chain_v1(bigint,text,uuid)'::regprocedure)) is distinct from 'af022614fea2b21ac3d4e831d7ae8d56'
 or md5(pg_get_functiondef('public.owner_reserve_family_weekly_chain_preserve_feb_v2(bigint,text,uuid)'::regprocedure)) is distinct from 'fbe5512913bb5d68f302664e12fd705b'
 or md5(pg_get_functiondef('public.owner_preview_family_weekly_chain_v1()'::regprocedure)) is distinct from 'de55283674794fc4f24ffed4e3ecf9f3'
 or md5(pg_get_functiondef('private.rank_reward_planned_window_v1(text,timestamptz,timestamptz,timestamptz)'::regprocedure)) is distinct from 'd606d98637cbfd8d1fc193cdd26e0409'
 or to_regprocedure('public.owner_preview_family_weekly_preserve_feb_v2()') is not null then raise exception 'Family preserve preview preimage changed';end if;
end $guard$;
create function public.owner_preview_family_weekly_preserve_feb_v2() returns jsonb
language plpgsql stable security definer set search_path='' set timezone='UTC' as $$
declare a uuid:=private.assert_family_weekly_chain_founder_v1();e text;r text;d text;old private.ranking_reward_schedule_revisions_v1%rowtype;p jsonb;c jsonb;periods jsonb;ok boolean;ready boolean;st timestamptz:='2026-12-31T21:00:00Z';wk timestamptz:='2027-01-03T21:00:00Z';feb timestamptz:='2027-01-31T21:00:00Z';
begin
 select environment,project_ref into strict e,r from private.usd_instant_global_host_environment_v1 where singleton;
 if (e,r) is distinct from ('staging','supaxsiylqysvzutwjrw') then raise exception 'Stage Founder preserve preview only' using errcode='42501';end if;
 if md5(pg_get_functiondef('public.owner_reserve_family_weekly_chain_v1(bigint,text,uuid)'::regprocedure)) is distinct from 'af022614fea2b21ac3d4e831d7ae8d56' or md5(pg_get_functiondef('public.owner_reserve_family_weekly_chain_preserve_feb_v2(bigint,text,uuid)'::regprocedure)) is distinct from 'fbe5512913bb5d68f302664e12fd705b' or md5(pg_get_functiondef('public.owner_preview_family_weekly_chain_v1()'::regprocedure)) is distinct from 'de55283674794fc4f24ffed4e3ecf9f3' or md5(pg_get_functiondef('private.rank_reward_planned_window_v1(text,timestamptz,timestamptz,timestamptz)'::regprocedure)) is distinct from 'd606d98637cbfd8d1fc193cdd26e0409' then raise exception 'Family preserve source changed';end if;
 select * into old from private.ranking_reward_schedule_revisions_v1 where program='family_monthly' and revision=1;
 if found then d:=md5(to_jsonb(old)::text);end if;
 ok:=coalesce(d='491d6511545fdd8d349e5a9edd1a5307' and old.mode='weekly' and old.effective_from=feb and old.custom_end is null and old.admitted_at is null and old.cancelled_at is null,false);
 p:=public.owner_preview_family_weekly_chain_v1();c:=public.owner_load_family_weekly_chain_held_v1();
 if p->>'environment' is distinct from 'staging' or c->>'environment' is distinct from 'staging' or p->>'qualification_gate' is distinct from 'false' or p->>'qualified' is distinct from 'false' or p->>'admitted' is distinct from 'false' or c->>'qualified' is distinct from 'false' or c->>'admitted' is distinct from 'false' or private.rank_reward_schedule_activation_qualified_v1() is distinct from false then raise exception 'Stage held state changed';end if;
 select jsonb_agg(jsonb_build_object('mode',q.mode,'from',w.period_start,'until',w.period_end) order by q.n) into periods
 from (select 0 n,'custom'::text mode,st observed union all select i+1,'weekly',wk+i*interval '7 days' from generate_series(0,3)i)q cross join lateral private.rank_reward_planned_window_v1(q.mode,case when q.mode='custom' then st else wk end,case when q.mode='custom' then wk else null end,q.observed)w;
 ready:=ok and jsonb_array_length(periods)=5 and p->>'blocker'='existing_schedule_requires_explicit_resolution' and jsonb_array_length(p->'existing_active_drafts')=1 and p->>'reserved_count'='0' and p->>'future_settlements'='0' and c->>'latest_revision'='1' and c->>'reserved'='false' and p->'current_window'->>'state'='legacy' and p->'current_window'->>'mode'='monthly' and (p->'current_window'->>'period_end')::timestamptz=st and statement_timestamp()<st;
 return jsonb_build_object('schema',2,'environment','staging','read_only',true,'state',case when ready then 'preserve_bridge_preview_verified' else 'preserve_bridge_preview_blocked' end,'predecessor_revision','1','predecessor_digest',d,'predecessor_preserved',ok,'predecessor_from',feb,'future_windows',periods,'safe_to_reserve_held',coalesce(ready,false),'qualification_gate',false,'qualified',false,'admitted',false,'posted',false,'observed_at',statement_timestamp());
end $$;
revoke all on function public.owner_preview_family_weekly_preserve_feb_v2() from public,anon,authenticated,service_role;
grant execute on function public.owner_preview_family_weekly_preserve_feb_v2() to authenticated;
