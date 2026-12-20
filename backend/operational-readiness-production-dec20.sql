-- Replace only the two deployment literals with the exact target project.
-- Read-only Founder inventory: no payout, flag, admission, grant or provider mutation.
create or replace function public.owner_read_operational_readiness_v1(p_environment text)
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare actor uuid; shared jsonb; instant_gate jsonb; period_gate jsonb; advance_gate jsonb; merchant jsonb;
 guest_count integer; advance_count integer; company_count integer; schedule_installed boolean; schedule jsonb;
 actual_environment constant text := 'production'; actual_project constant text := 'zspcgyhchaqpiyujyxqp';
begin
 actor:=private.assert_web_runtime_founder_v1();
 if p_environment is distinct from actual_environment or auth.jwt()->>'iss' is distinct from 'https://'||actual_project||'.supabase.co/auth/v1'
 then raise exception 'Operational readiness target mismatch' using errcode='42501';end if;
 if to_regclass('private.room_shared_music_settings_v1') is not null then
  execute 'select jsonb_build_object(''enabled'',enabled,''revision'',revision) from private.room_shared_music_settings_v1 where singleton' into shared;
 end if;
 if to_regclass('private.usd_instant_salary_gate_v1') is not null then
  execute 'select jsonb_build_object(''admitted'',admitted,''panel_enabled'',panel_enabled) from private.usd_instant_salary_gate_v1 where singleton' into instant_gate;
 end if;
 if to_regclass('private.usd_payroll_release_gate_v2') is not null then
  execute 'select jsonb_build_object(''ready'',ready,''panel_enabled'',panel_enabled) from private.usd_payroll_release_gate_v2 where singleton' into period_gate;
 end if;
 if to_regclass('private.usd_payroll_advance_gate_v1') is not null then
  execute 'select jsonb_build_object(''ready'',ready,''panel_enabled'',panel_enabled) from private.usd_payroll_advance_gate_v1 where singleton' into advance_gate;
 end if;
 if to_regclass('private.usd_merchant_withdrawal_policy_v1') is not null then
  execute 'select jsonb_build_object(''enabled'',enabled,''revision'',revision) from private.usd_merchant_withdrawal_policy_v1 where singleton' into merchant;
 end if;
 select count(*) into guest_count from pg_catalog.pg_proc where pronamespace='public'::regnamespace and prokind='f' and proname like '%guest%mic%';
 select count(*) into advance_count from pg_catalog.pg_proc where pronamespace='public'::regnamespace and prokind='f' and (proname like 'request%usd%advance%' or proname like 'request%advance%usd%');
 select count(*) into company_count from pg_catalog.pg_proc where pronamespace='public'::regnamespace and prokind='f' and (proname like 'request%company%usd%withdraw%' or proname like 'request%usd%company%withdraw%');
 schedule_installed:=to_regprocedure('public.owner_read_usd_salary_schedule_drafts_v2()') is not null;
 if schedule_installed then execute 'select public.owner_read_usd_salary_schedule_drafts_v2()' into schedule;end if;
 return jsonb_build_object('schema_version',1,'actor_id',actor,'environment',actual_environment,'project_ref',actual_project,'checked_at',statement_timestamp(),'runtime_certified',false,'checks',jsonb_build_array(
  jsonb_build_object('key','shared_music','title','Independent shared MP3','installed',shared is not null,'enabled',shared->'enabled','admission',case when shared is null then 'missing' else 'not_applicable' end,'control',case when shared is not null then 'sharedMusic' else null end,'detail','Room/session-authorized service settings. Upload, shared playback and device acceptance are checked separately.'),
  jsonb_build_object('key','guest_mic','title','Guest Mic','installed',guest_count>0,'enabled',null,'admission',case when guest_count=0 then 'missing' else 'not_applicable' end,'control',null,'detail',case when guest_count=0 then 'Hosted Guest Mic API is missing. A display-only option or review SQL does not provide two-way audio.' else 'Hosted API exists; trusted presence, consent, revocation and provider/device acceptance still require verification.' end),
  jsonb_build_object('key','usd_instant_salary','title','USD instant salary','installed',instant_gate is not null,'enabled',instant_gate->'panel_enabled','admission',case when instant_gate is null then 'missing' when (instant_gate->>'admitted')::boolean then 'admitted' else 'held' end,'control',case when instant_gate is not null then 'salaryPolicy' else null end,'detail','The admitted server gate and panel preference must both allow the qualified earning worker. This view does not prove a salary payout.'),
  jsonb_build_object('key','usd_period_salary','title','USD period salary','installed',period_gate is not null,'enabled',period_gate->'panel_enabled','admission',case when period_gate is null then 'missing' when (period_gate->>'ready')::boolean then 'admitted' else 'held' end,'control',case when period_gate is not null then 'salaryPolicy' else null end,'detail','Period close, attendance, ledger reconciliation and deductions remain part of release qualification.'),
  jsonb_build_object('key','usd_advance','title','USD salary advance','installed',advance_count>0,'enabled',advance_gate->'panel_enabled','admission',case when advance_count=0 or advance_gate is null then 'missing' when (advance_gate->>'ready')::boolean then 'admitted' else 'held' end,'control',null,'detail',case when advance_count=0 then 'No dedicated USD advance request API is installed. The legacy coin advance route cannot pay a USD salary advance.' else 'A request API exists; exact-cent earnings, saved-request recovery and final-salary deduction require verification.' end),
  jsonb_build_object('key','usd_merchant_withdrawal','title','USD merchant withdrawal','installed',merchant is not null,'enabled',merchant->'enabled','admission',case when merchant is null then 'missing' else 'not_applicable' end,'control',case when merchant is not null then 'salaryPolicy' else null end,'detail','Server policy availability is separate from app route admission, eligible released balance, reserve/review and settlement.'),
  jsonb_build_object('key','usd_company_withdrawal','title','USD company withdrawal','installed',company_count>0,'enabled',null,'admission',case when company_count=0 then 'missing' else 'not_applicable' end,'control',null,'detail',case when company_count=0 then 'No dedicated Company USD withdrawal request API is installed. Draft limits and fees do not activate withdrawals.' else 'Hosted request API exists; Company policy, authorization, reserve/review and final settlement require verification.' end),
  jsonb_build_object('key','usd_schedule','title','USD schedule configuration','installed',schedule_installed,'enabled',null,'admission',case when not schedule_installed then 'missing' else 'not_applicable' end,'control',case when schedule_installed then 'salaryPolicy' else null end,'detail',case when schedule->>'activates_payroll'='false' then 'Saved schedules are draft-only and do not activate payroll.' else 'Schedule activation state is not established by this inventory. Open salary controls to review the exact contract.' end)
 ));
end $fn$;
revoke all on function public.owner_read_operational_readiness_v1(text) from public,anon;
grant execute on function public.owner_read_operational_readiness_v1(text) to authenticated;
notify pgrst,'reload schema';
