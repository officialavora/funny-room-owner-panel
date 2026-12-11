-- Additive read-only serialization. Keep all authority checks in existing RPCs.
create function public.owner_finance_dashboard_exact_v1(p_public_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $finance$
 select jsonb_object_agg(e.key,case when jsonb_typeof(e.value)='number'
  then to_jsonb(e.value #>> '{}') else e.value end)
 from jsonb_each(public.owner_finance_dashboard(p_public_id)) e;
$finance$;

create function public.owner_finance_report_exact_v1(p_public_id bigint,p_limit integer default 200)
returns jsonb language sql stable security invoker set search_path='' as $finance$
 select coalesce(jsonb_agg((to_jsonb(r)-'ordinality') || jsonb_build_object(
  'coin_delta',r.coin_delta::text,'diamond_delta',r.diamond_delta::text,
  'seller_delta',r.seller_delta::text,'counterparty_public_id',r.counterparty_public_id::text,
  'room_public_id',r.room_public_id::text) order by r.ordinality),'[]'::jsonb)
 from public.owner_finance_report(p_public_id,p_limit) with ordinality r;
$finance$;

revoke all on function public.owner_finance_dashboard_exact_v1(bigint),
 public.owner_finance_report_exact_v1(bigint,integer) from public,anon,authenticated;
grant execute on function public.owner_finance_dashboard_exact_v1(bigint),
 public.owner_finance_report_exact_v1(bigint,integer) to authenticated;
