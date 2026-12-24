-- Presentation-only calculator; no wallet, package, fee, payout or role writes.
create table private.country_currency_display_v1 (
 singleton boolean primary key default true check(singleton),
 revision bigint not null default 1 check(revision>0),
 enabled boolean not null,
 markup_bps integer not null check(markup_bps between 0 and 5000),
 rates jsonb not null,
 rate_date date not null,
 updated_at timestamptz not null default clock_timestamp()
);
create table private.country_currency_display_audit_v1 (
 revision bigint primary key, actor_id uuid not null, reason text not null,
 before_state jsonb not null, after_state jsonb not null,
 created_at timestamptz not null default clock_timestamp()
);
alter table private.country_currency_display_v1 enable row level security;
alter table private.country_currency_display_audit_v1 enable row level security;
revoke all on private.country_currency_display_v1, private.country_currency_display_audit_v1 from public, anon, authenticated;
insert into private.country_currency_display_v1(enabled, markup_bps,rates,rate_date)
values(true,1500,'{"USD":1,"INR":92.8747426,"PKR":276.5578,"BDT":124.8872,"SAR":3.757497,"AED":3.6725,"PHP":64.055,"NPR":148.7685,"NGN":1394.63,"GHS":12.02434,"EGP":53.8805,"VND":25992.5,"JOD":0.709,"BRL":5.6493,"ETB":161.5466}'::jsonb,'2026-12-24');
create function private.country_currency_display_payload_v1() returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('schema','funnyroom.country-currency.v1','revision',c.revision::text,
 'enabled',c.enabled,'markup_bps',c.markup_bps,'rates',c.rates,'rate_date',c.rate_date,'updated_at',c.updated_at,
 'base_coins_per_usd',m.coins_per_usd,'merchant',jsonb_build_object('enabled',m.enabled,'minimum_minor',m.min_amount_minor,'maximum_minor',m.max_amount_minor,'fee_bps',m.fee_bps,'bonus_bps',m.bonus_bps),
 'official',jsonb_build_object('enabled',o.request_enabled and o.request_admitted and o.settlement_enabled and o.settlement_admitted,'minimum_minor',o.minimum_minor,'maximum_minor',o.maximum_minor,'fee_bps',o.fee_bps))
 from private.country_currency_display_v1 c cross join private.usd_merchant_withdrawal_policy_v1 m cross join private.usd_company_withdrawal_policy_v1 o
 where c.singleton and m.singleton and o.singleton
$$;
revoke all on function private.country_currency_display_payload_v1() from public,anon,authenticated;
create function public.read_country_currency_display_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v jsonb; s jsonb;
begin
 s:=private.public_site_manifest_v1();
 if coalesce((s->>'site_enabled')::boolean,false) is not true or coalesce((s->'sections'->>'policy-coin-seller')::boolean,false) is not true then
  return jsonb_build_object('schema','funnyroom.country-currency.v1','enabled',false);
 end if;
 v:=private.country_currency_display_payload_v1();
 if coalesce((v->>'enabled')::boolean,false) is not true then return jsonb_build_object('schema','funnyroom.country-currency.v1','enabled',false); end if;
 return v;
end $$;
create function public.owner_load_country_currency_display_v1() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or private.is_founder(auth.uid()) is distinct from true then raise exception using errcode='42501',message='Founder permission required'; end if;
 return jsonb_build_object('actor_id',auth.uid(),'policy',private.country_currency_display_payload_v1());
end $$;
create function public.owner_save_country_currency_display_v1(p_expected_revision bigint,p_enabled boolean,p_markup_bps integer,p_rates jsonb,p_rate_date date,p_reason text) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare a uuid:=auth.uid(); old_row private.country_currency_display_v1%rowtype; new_row private.country_currency_display_v1%rowtype; k text; v numeric;
begin
 if a is null or private.is_founder(a) is distinct from true then raise exception using errcode='42501',message='Founder permission required'; end if;
 if p_expected_revision is null or p_enabled is null or p_markup_bps is null or p_markup_bps not between 0 and 5000 or
 p_rate_date is null or p_rate_date < date '2020-01-01' or p_rate_date > current_date or p_reason is null or char_length(btrim(p_reason)) not between 5 and 500 or
 p_rates is null or jsonb_typeof(p_rates) <> 'object' then raise exception using errcode='22023',message='Invalid calculator policy'; end if;
 if (select count(*) from jsonb_object_keys(p_rates))<>15 then raise exception using errcode='22023',message='Invalid currency set'; end if;
 foreach k in array array['USD','INR','PKR','BDT','SAR','AED','PHP','NPR','NGN','GHS','EGP','VND','JOD','BRL','ETB'] loop
  if jsonb_typeof(p_rates->k) is distinct from 'number' then raise exception using errcode='22023',message='Invalid currency rate';end if;
  v:=(p_rates->>k)::numeric;
  if v not between 0.000001 and 10000000 or (k='USD' and v<>1) then raise exception using errcode='22023',message='Currency rate out of bounds';end if;
 end loop;
 select * into strict old_row from private.country_currency_display_v1 where singleton for update;
 if old_row.revision<>p_expected_revision then raise exception using errcode='40001',message='Refresh policy: revision changed'; end if;
 update private.country_currency_display_v1 set enabled=p_enabled,markup_bps=p_markup_bps,rates=p_rates,rate_date=p_rate_date,revision=revision+1,updated_at=clock_timestamp() where singleton returning * into new_row;
 insert into private.country_currency_display_audit_v1(revision,actor_id,reason,before_state,after_state) values(new_row.revision,a,btrim(p_reason),to_jsonb(old_row),to_jsonb(new_row));
 return jsonb_build_object('actor_id',a,'policy',private.country_currency_display_payload_v1());
end $$;
revoke all on function public.read_country_currency_display_v1() from public,anon,authenticated;
grant execute on function public.read_country_currency_display_v1() to anon,authenticated;
revoke all on function public.owner_load_country_currency_display_v1() from public,anon,authenticated;
revoke all on function public.owner_save_country_currency_display_v1(bigint,boolean,integer,jsonb,date,text) from public,anon,authenticated;
grant execute on function public.owner_load_country_currency_display_v1() to authenticated;
grant execute on function public.owner_save_country_currency_display_v1(bigint,boolean,integer,jsonb,date,text) to authenticated;
