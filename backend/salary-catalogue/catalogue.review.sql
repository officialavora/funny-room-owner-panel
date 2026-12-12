-- Staging information only: not referenced by salary accrual, approval, advance, or release routes.
create table private.owner_salary_catalogue_reviews_v1(
 version text primary key,
 catalogue jsonb not null,
 created_at timestamptz not null default now(),
 check(jsonb_typeof(catalogue)='object'),
 check(catalogue->>'status'='reference_only_not_payable'),
 check(catalogue->>'catalogueVersion'=version)
);
alter table private.owner_salary_catalogue_reviews_v1 enable row level security;
revoke all on private.owner_salary_catalogue_reviews_v1 from public,anon,authenticated;
create function public.owner_load_salary_catalogue_review_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or auth.jwt()->>'is_anonymous'='true' or private.is_founder(auth.uid()) is distinct from true then
  raise exception 'Founder required' using errcode='42501';
 end if;
 return (select catalogue from private.owner_salary_catalogue_reviews_v1 order by created_at desc,version desc limit 1);
end $$;
revoke all on function public.owner_load_salary_catalogue_review_v1() from public,anon,authenticated;
grant execute on function public.owner_load_salary_catalogue_review_v1() to authenticated;

insert into private.owner_salary_catalogue_reviews_v1(version,catalogue) values('fr-salary-catalogue-2026-12-08',$catalogue${"catalogueVersion":"fr-salary-catalogue-2026-12-08","status":"reference_only_not_payable","scope":"global","cycle":"monthly","timezone":"Asia/Riyadh","currency":"USD","tiers":[{"target":"5000000","hostCents":250,"agencyCents":50},{"target":"10000000","hostCents":500,"agencyCents":100},{"target":"20000000","hostCents":1000,"agencyCents":200},{"target":"30000000","hostCents":1500,"agencyCents":300},{"target":"50000000","hostCents":2500,"agencyCents":500},{"target":"70000000","hostCents":3500,"agencyCents":700},{"target":"100000000","hostCents":5000,"agencyCents":1000},{"target":"150000000","hostCents":7500,"agencyCents":1500},{"target":"200000000","hostCents":10000,"agencyCents":2000},{"target":"300000000","hostCents":15000,"agencyCents":3000},{"target":"400000000","hostCents":20000,"agencyCents":4000},{"target":"500000000","hostCents":25000,"agencyCents":5000},{"target":"700000000","hostCents":35000,"agencyCents":7000},{"target":"1000000000","hostCents":50000,"agencyCents":10000},{"target":"1500000000","hostCents":75000,"agencyCents":15000},{"target":"2000000000","hostCents":100000,"agencyCents":20000},{"target":"2500000000","hostCents":125000,"agencyCents":25000},{"target":"3000000000","hostCents":150000,"agencyCents":30000},{"target":"3500000000","hostCents":175000,"agencyCents":35000},{"target":"5000000000","hostCents":250000,"agencyCents":50000}],"agencyRateBps":2000,"normalGiftTargetBps":10000,"luckyGiftTargetBps":1000,"agencyReleaseMinimumCents":10000,"staffBasis":"eligible_original_host_salary_plus_earned_agency_commission","staff":[{"key":"bd","label":"BD","rateBps":500,"qualifiedBaseMinimumCents":30000},{"key":"bd_leader","label":"BDM (BD Manager)","rateBps":150,"qualifiedBaseMinimumCents":500000},{"key":"manager","label":"Manager","rateBps":30,"qualifiedBaseMinimumCents":1000000}],"ratesPending":["assistant_manager","admin","super_admin","country_manager","co_owner","root_founder"],"nonSalaryRoles":["user"],"extension":{"status":"review_separately_no_unapproved_interpolation","step":"5000000000","hostCents":250000,"agencyCents":50000,"intermediatePolicy":"pending_owner_decision"},"sources":["host-agency-bd-20261115","owner-2026-12-02-terms","five-role-salary-20261114"]}$catalogue$::jsonb);
