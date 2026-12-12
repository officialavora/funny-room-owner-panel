-- Edits only nonpayable salary drafts. No links/triggers to either wallet or settlement.
create table private.owner_salary_catalogue_drafts_v1(
 revision bigint primary key check(revision>0), draft jsonb not null, actor uuid not null,
 reason text not null check(char_length(reason) between 8 and 500),created_at timestamptz not null default now()
);
alter table private.owner_salary_catalogue_drafts_v1 enable row level security;
revoke all on private.owner_salary_catalogue_drafts_v1 from public,anon,authenticated;

create function private.owner_salary_draft_int_v1(p_v jsonb,p_min numeric,p_max numeric) returns boolean
language sql immutable set search_path='' as $$
 select case when jsonb_typeof(p_v)='number' and p_v::text ~ '^(0|[1-9][0-9]{0,15})$'
   then (p_v::text)::numeric between p_min and p_max else false end;
$$;
revoke all on function private.owner_salary_draft_int_v1(jsonb,numeric,numeric) from public,anon,authenticated;

create function public.owner_load_salary_catalogue_draft_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare prior private.owner_salary_catalogue_drafts_v1%rowtype;
begin
 -- This existing read performs the Founder/session check before anything is returned.
 perform public.owner_load_salary_catalogue_review_v1();
 select * into prior from private.owner_salary_catalogue_drafts_v1 order by revision desc limit 1;
 return jsonb_build_object('revision',coalesce(prior.revision,0),'draft',prior.draft,'payable',false,
   'catalogue',public.owner_load_salary_catalogue_review_v1());
end $$;

create function public.owner_save_salary_catalogue_draft_v1(p_expected_revision bigint,p_draft jsonb,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_actor uuid:=auth.uid(); current_rev bigint; item jsonb; v_key text; known text[]:=array[]::text[];
  prior numeric:=0; target numeric; proposed_date date;
begin
 perform public.owner_load_salary_catalogue_review_v1();
 if p_expected_revision is null or p_expected_revision<0 or jsonb_typeof(p_draft) is distinct from 'object'
  or length(p_draft::text)>24000 or char_length(btrim(coalesce(p_reason,''))) not between 8 and 500
 then raise exception 'INVALID_SALARY_DRAFT' using errcode='22023';end if;
 if exists(select 1 from jsonb_object_keys(p_draft) k
  where k not in ('scope','timezone','cycle','effectiveDate','tiers','staff','agencyRateBps','agencyReleaseMinimumCents','normalGiftTargetBps','luckyGiftTargetBps'))
 or coalesce(p_draft->>'scope','') !~ '^(\*|[A-Z]{2})$'
 or coalesce(p_draft->>'cycle','') not in ('instant','after_24_hours','daily','weekly','every_15_days','monthly')
 or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=p_draft->>'timezone' and z.name like '%/%')
 or not private.owner_salary_draft_int_v1(p_draft->'agencyRateBps',0,10000)
 or not private.owner_salary_draft_int_v1(p_draft->'agencyReleaseMinimumCents',0,100000000000)
 or not private.owner_salary_draft_int_v1(p_draft->'normalGiftTargetBps',0,10000)
 or not private.owner_salary_draft_int_v1(p_draft->'luckyGiftTargetBps',0,10000)
 then raise exception 'INVALID_SALARY_FIELDS' using errcode='22023';end if;
 if p_draft->>'effectiveDate' is not null then
   if p_draft->>'effectiveDate' !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then raise exception 'INVALID_PROPOSED_DATE';end if;
   proposed_date:=(p_draft->>'effectiveDate')::date;
   if to_char(proposed_date,'YYYY-MM-DD')<>p_draft->>'effectiveDate'
     or proposed_date<(now() at time zone (p_draft->>'timezone'))::date
     or (p_draft->>'cycle'='monthly' and extract(day from proposed_date)<>1)
    then raise exception 'INVALID_PROPOSED_DATE';end if;
 end if;
 if jsonb_typeof(p_draft->'tiers') is distinct from 'array' or jsonb_typeof(p_draft->'staff') is distinct from 'array' then
   raise exception 'DRAFT_LIST_REQUIRED';end if;
 if jsonb_array_length(p_draft->'tiers') not between 1 and 40 or jsonb_array_length(p_draft->'staff')>11 then
   raise exception 'DRAFT_LIST_OUT_OF_RANGE';end if;
 for item in select value from jsonb_array_elements(p_draft->'tiers') loop
  if jsonb_typeof(item) is distinct from 'object' or coalesce(item->>'target','') !~ '^[1-9][0-9]{0,15}$'
   or not private.owner_salary_draft_int_v1(item->'hostCents',0,100000000000)
   or exists(select 1 from jsonb_object_keys(item) k where k not in ('target','hostCents'))
  then raise exception 'INVALID_HOST_TIER';end if;
  target:=(item->>'target')::numeric;
  if target<=prior then raise exception 'HOST_TIERS_NOT_IN_STRICT_ORDER';end if;
  prior:=target;
 end loop;
 for item in select value from jsonb_array_elements(p_draft->'staff') loop
  if jsonb_typeof(item) is distinct from 'object' then raise exception 'INVALID_STAFF_TIER';end if;
  v_key:=coalesce(item->>'key','');
  if v_key not in ('bd','bd_leader','manager','assistant_manager','admin','super_admin','country_manager','co_owner','root_founder')
   or v_key=any(known) or not private.owner_salary_draft_int_v1(item->'rateBps',0,10000)
   or not private.owner_salary_draft_int_v1(item->'qualifiedBaseMinimumCents',0,100000000000)
   or exists(select 1 from jsonb_object_keys(item) k where k not in ('key','rateBps','qualifiedBaseMinimumCents'))
  then raise exception 'INVALID_STAFF_TIER';end if;
  known:=array_append(known,v_key);
 end loop;
 perform pg_advisory_xact_lock(hashtextextended('owner_salary_catalogue_drafts_v1',0));
 select coalesce(max(revision),0) into current_rev from private.owner_salary_catalogue_drafts_v1;
 if current_rev<>p_expected_revision then raise exception 'SALARY_DRAFT_CHANGED_RELOAD' using errcode='40001';end if;
 insert into private.owner_salary_catalogue_drafts_v1(revision,draft,actor,reason)
 values(current_rev+1,p_draft,v_actor,btrim(p_reason));
 return public.owner_load_salary_catalogue_draft_v1();
end $$;
revoke all on function public.owner_load_salary_catalogue_draft_v1(),public.owner_save_salary_catalogue_draft_v1(bigint,jsonb,text) from public,anon,authenticated;
grant execute on function public.owner_load_salary_catalogue_draft_v1(),public.owner_save_salary_catalogue_draft_v1(bigint,jsonb,text) to authenticated;
