create table private.gift_rank_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  gift_ids uuid[] not null,
  qualifier_coins bigint not null,
  rank_rewards jsonb not null,
  enabled boolean not null default false,
  revision integer not null default 1,
  review jsonb,
  settled_at timestamptz,
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '366 days')
);
revoke all on private.gift_rank_events from public, anon, authenticated;

create function public.owner_gift_rank_events_v1() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(private.is_founder(auth.uid()),false) then raise exception 'Founder permission required' using errcode='42501'; end if;
  return jsonb_build_object(
    'events',coalesce((select jsonb_agg(to_jsonb(e) order by e.updated_at desc) from private.gift_rank_events e),'[]'),
    'gifts',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'price',coin_price) order by name,id) from public.gift_catalog where active),'[]'),
    'props',coalesce((select jsonb_agg(jsonb_build_object('code',code,'name',name,'kind',kind) order by name,code) from public.cosmetic_catalog where active and kind in ('frame','entry')),'[]')
  );
end $$;

create function private.gift_rank_event_top3(p_event private.gift_rank_events, p_cutoff timestamptz) returns jsonb
language sql stable set search_path='' as $$
  with totals as (
    select sender_id, sum(total_coins)::numeric as score, max(created_at) as reached_at
    from public.gift_transactions
    where gift_id = any(p_event.gift_ids)
      and created_at >= p_event.starts_at and created_at < least(p_event.ends_at,p_cutoff)
      and not coalesce(is_self_gift,false) and sender_id <> receiver_id and total_coins > 0
    group by sender_id
    having sum(total_coins) >= p_event.qualifier_coins
    order by score desc, reached_at, sender_id
    limit 3
  ), ranked as (
    select t.*, row_number() over(order by score desc,reached_at,sender_id)::integer as rank from totals t
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank',r.rank,'user_id',r.sender_id,'public_id',p.public_id,'name',p.display_name,'score',r.score::text,
    'reward_coins',case award->>'mode' when 'percent' then floor(r.score*(award->>'value')::numeric/100)::text else award->>'value' end,
    'frame',award->>'frame','entry',award->>'entry','days',(award->>'days')::integer
  ) order by r.rank),'[]')
  from ranked r left join public.profiles p on p.id=r.sender_id
  cross join lateral (select p_event.rank_rewards->(r.rank-1) as award) reward
$$;

create function public.owner_save_gift_rank_event_v1(p_id uuid, p_revision integer, p_action text, p_config jsonb, p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid(); old private.gift_rank_events; event private.gift_rank_events;
  item jsonb; winner jsonb; reward jsonb; chosen uuid[]; rewards jsonb;
  p_start timestamptz; p_end timestamptz; qualifier bigint; event_title text;
  request_id uuid; grant_id uuid; applied jsonb; award_end timestamptz;
begin
  if not coalesce(private.is_founder(actor),false) then raise exception 'Founder permission required' using errcode='42501'; end if;
  if p_action not in ('save','on','off','preview','freeze','settle') or p_action is null then raise exception 'Unknown event action'; end if;
  if p_action <> 'preview' and length(btrim(coalesce(p_reason,''))) not between 5 and 250 then raise exception 'Enter an audit reason of 5 to 250 characters'; end if;
  if p_id is not null then
    select * into old from private.gift_rank_events where id=p_id for update;
    if not found then raise exception 'Event not found'; end if;
    if old.revision is distinct from p_revision then raise exception 'Event changed. Reopen it and try again.' using errcode='40001'; end if;
  elsif p_action <> 'save' then raise exception 'Save the event first'; end if;
  if p_action='preview' then
    return jsonb_build_object('rows',coalesce(old.review,private.gift_rank_event_top3(old,statement_timestamp())));
  end if;
  if old.settled_at is not null then raise exception 'This event has already been settled'; end if;

  if p_action='save' then
    if old.enabled or old.review is not null then raise exception 'Switch the event off before editing. Results under review cannot be edited.'; end if;
    event_title:=btrim(coalesce(p_config->>'title',''));
    p_start:=(p_config->>'start')::timestamptz; p_end:=(p_config->>'end')::timestamptz;
    if length(event_title) not between 2 and 100 or p_start is null or p_end is null or p_end<=p_start or p_end>p_start+interval '366 days' then raise exception 'Check the title and event dates'; end if;
    if coalesce(p_config->>'minimum','') !~ '^[0-9]{1,15}$' then raise exception 'Enter a valid minimum coin score'; end if;
    qualifier:=(p_config->>'minimum')::bigint;
    if qualifier<1 then raise exception 'The qualifying score must be positive'; end if;
    if jsonb_typeof(p_config->'gifts') is distinct from 'array' or jsonb_array_length(p_config->'gifts') not between 1 and 20 then raise exception 'Select 1 to 20 gifts'; end if;
    select array_agg(distinct v::uuid) into chosen from jsonb_array_elements_text(p_config->'gifts') g(v);
    if cardinality(chosen)<>jsonb_array_length(p_config->'gifts') or
       (select count(*) from public.gift_catalog where active and id=any(chosen))<>cardinality(chosen) then raise exception 'Select distinct active gifts'; end if;
    rewards:=p_config->'rewards';
    if jsonb_typeof(rewards) is distinct from 'array' or jsonb_array_length(rewards)<>3 then raise exception 'Set rewards for ranks 1, 2 and 3'; end if;
    for item in select value from jsonb_array_elements(rewards) loop
      if coalesce(item->>'mode','') not in ('fixed','percent') or coalesce(item->>'value','') !~ '^[0-9]{1,10}$' or 
         coalesce(item->>'days','') !~ '^[0-9]{1,4}$' then raise exception 'Enter valid amounts and reward duration for all ranks'; end if;
      if (item->>'value')::bigint not between 0 and (case item->>'mode' when 'percent' then 100 else 1000000000 end) or
         (item->>'days')::integer not between 0 and 3650 then raise exception 'Reward amount or duration is outside the allowed range'; end if;
      if (item->>'value')::bigint=0 and coalesce(item->>'frame','')='' and coalesce(item->>'entry','')='' then raise exception 'Each rank needs a reward'; end if;
      if coalesce(item->>'frame','')<>'' and not exists(select 1 from public.cosmetic_catalog where code=item->>'frame' and active and kind='frame') then raise exception 'Select an active frame'; end if;
      if coalesce(item->>'entry','')<>'' and not exists(select 1 from public.cosmetic_catalog where code=item->>'entry' and active and kind='entry') then raise exception 'Select an active Room Entry'; end if;
    end loop;
    if p_id is null then
      insert into private.gift_rank_events(title,starts_at,ends_at,gift_ids,qualifier_coins,rank_rewards)
      values(event_title,p_start,p_end,chosen,qualifier,rewards) returning * into event;
    else
      update private.gift_rank_events set title=event_title, starts_at=p_start, ends_at=p_end, gift_ids=chosen,
        qualifier_coins=qualifier, rank_rewards=rewards, revision=revision+1, updated_at=now()
      where id=p_id returning * into event;
    end if;
  elsif p_action in ('on','off') then
    if old.review is not null or (p_action='on' and old.ends_at<=now()) then raise exception 'The event cannot be switched after review or closing'; end if;
    if p_action='on' and (select count(*) from public.gift_catalog where active and id=any(old.gift_ids))<>cardinality(old.gift_ids) then raise exception 'An eligible gift was archived. Check the selection.'; end if;
    update private.gift_rank_events set enabled=(p_action='on'),revision=revision+1,updated_at=now() where id=p_id returning * into event;
  elsif p_action='freeze' then
    if not old.enabled or old.ends_at>now() or old.review is not null then raise exception 'Only an enabled, closed event can be reviewed once'; end if;
    update private.gift_rank_events set review=private.gift_rank_event_top3(old,old.ends_at),revision=revision+1,updated_at=now() where id=p_id returning * into event;
  else
    if not old.enabled or old.review is null or old.ends_at>now() then raise exception 'Review the final results first'; end if;
    if exists(select 1 from jsonb_array_elements(old.review) x where (x->>'reward_coins')::numeric>1000000000) then raise exception 'One payout is above the 1 billion coin limit'; end if;
    for winner in select value from jsonb_array_elements(old.review) loop
      for reward in select value from jsonb_array_elements(jsonb_build_array(
        jsonb_build_object('kind','coins','code','','amount',winner->>'reward_coins'),
        jsonb_build_object('kind','frame','code',winner->>'frame','amount','1'),
        jsonb_build_object('kind','entry','code',winner->>'entry','amount','1')
      )) where (value->>'amount')::numeric>0 and (value->>'kind'='coins' or coalesce(value->>'code','')<>'') loop
        request_id:=gen_random_uuid(); award_end:=case when reward->>'kind'='coins' or (winner->>'days')::integer=0 then null else now()+make_interval(days=>(winner->>'days')::integer) end;
        insert into public.reward_grants(request_id,user_id,source,reward_kind,catalogue_code,quantity,ends_at,permanent,state,reason,actor_id)
        values(request_id,(winner->>'user_id')::uuid,'ranking',reward->>'kind',reward->>'code',(reward->>'amount')::bigint,award_end,award_end is null,'active',p_reason,actor) returning id into grant_id;
        applied:=private.apply_reward_canonical((winner->>'user_id')::uuid,reward->>'kind',reward->>'code',(reward->>'amount')::bigint,
          case when award_end is null then null else (winner->>'days')::bigint*86400 end,award_end is null,request_id,actor,p_reason,grant_id);
        update public.reward_grants set canonical_table=applied->>'canonical_table',canonical_id=applied->>'canonical_id',after_snapshot=applied,applied_at=now() where id=grant_id;
      end loop;
    end loop;
    update private.gift_rank_events set settled_at=now(),enabled=false,revision=revision+1,updated_at=now() where id=p_id returning * into event;
  end if;
  insert into public.audit_log(actor_id,action,target_type,target_id,before_data,after_data,metadata)
  values(actor,'gift_rank_event.'||p_action,'gift_rank_event',event.id::text,to_jsonb(old),to_jsonb(event),jsonb_build_object('reason',p_reason));
  return to_jsonb(event);
end $$;
revoke all on function private.gift_rank_event_top3(private.gift_rank_events,timestamptz) from public, anon, authenticated;
revoke all on function public.owner_gift_rank_events_v1() from public, anon, authenticated;
revoke all on function public.owner_save_gift_rank_event_v1(uuid,integer,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.owner_gift_rank_events_v1() to authenticated;
grant execute on function public.owner_save_gift_rank_event_v1(uuid,integer,text,jsonb,text) to authenticated;
