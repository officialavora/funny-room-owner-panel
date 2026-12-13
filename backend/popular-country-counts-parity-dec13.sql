-- Staging review: one public-directory aggregate, no member or room identities.
insert into public.feature_flags(key,enabled,config)
values ('popular_country_room_counts',false,'{}'::jsonb)
on conflict (key) do nothing;

create or replace function public.load_popular_country_room_counts_v1()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if not exists (select 1 from public.feature_flags f
    where f.key='popular_country_room_counts' and f.enabled is true) then
    return jsonb_build_object('enabled',false);
  end if;
  return (
    with listed as (
      select upper(btrim(r.country_code)) code
      from public.rooms r
      where r.visibility in ('public','locked')
        and exists (select 1 from public.profiles p where p.id=r.owner_id)
        and not exists (select 1 from private.founder_hidden_rooms_v1 h where h.room_id=r.id)
    ), tally as (
      select code,count(*) n from listed group by code
    )
    select jsonb_build_object('enabled',true,
      'total',coalesce(sum(n),0),
      'by_country',coalesce(jsonb_object_agg(code,n) filter (where code ~ '^[A-Z]{2}$'),'{}'::jsonb))
    from tally
  );
end;
$$;
revoke all on function public.load_popular_country_room_counts_v1() from public,anon,authenticated;
grant execute on function public.load_popular_country_room_counts_v1() to authenticated;

