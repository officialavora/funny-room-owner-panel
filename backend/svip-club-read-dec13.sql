create function public.load_my_svip_club_v1() returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare a uuid:=auth.uid();shop jsonb;m jsonb;active_tier integer:=0;items jsonb;today date:=(statement_timestamp() at time zone 'UTC')::date;c private.svip_club_daily_claims_v1;p private.svip_club_daily_policies_v1;
begin
 if a is null or auth.jwt()->>'is_anonymous'='true' or not exists(select 1 from public.profiles where id=a and status='active') then raise exception 'ACTIVE_ACCOUNT_REQUIRED' using errcode='42501';end if;
 shop:=public.load_my_svip_coin_purchase_v1();m:=private.svip_snapshot(a);
 if m->>'status'='active' and (m->>'starts_at')::timestamptz<=statement_timestamp() and (coalesce((m->>'permanent')::boolean,false) or (m->>'ends_at')::timestamptz>statement_timestamp()) and m->>'revoked_at' is null then active_tier:=(m->>'tier')::integer;end if;
 select jsonb_agg(jsonb_build_object('tier',(t->>'tier')::integer,'version',greatest(dp.revision,pp.revision),'coin_price',(t->>'coin_price')::bigint,'duration_days',(t->>'duration_days')::integer,'daily_bonus',dp.amount,'daily_enabled',dp.enabled,'benefits',(
 select jsonb_agg(jsonb_build_object('key',f.key,'title',f.title,'description',f.description,'icon_index',f.ord-1,
 'state',case when f.key='ghost_visit' then case when pp.ghost_enabled then 'available' else 'disabled' end when f.key='anti_tracking' then case when pp.anti_enabled then 'available' else 'disabled' end when f.key='daily_bonus' then case when dp.enabled then 'available' else 'disabled' end
 when f.consumer is not null then case when exists(select 1 from jsonb_array_elements(t->'benefits') b where b->>'consumer_key'=f.consumer and b->>'status'='active' and b->>'enabled'='true') then 'available' else 'planned' end else 'planned' end,
 'entitled',active_tier=(t->>'tier')::integer and case when f.key='ghost_visit' then pp.ghost_enabled when f.key='anti_tracking' then pp.anti_enabled when f.key='daily_bonus' then dp.enabled when f.consumer is not null then exists(select 1 from jsonb_array_elements(t->'benefits') b where b->>'consumer_key'=f.consumer and b->>'status'='active' and b->>'enabled'='true') else false end) order by f.ord)
 from (values
 (1,'badge','Identity Badge','Membership identity badge.','profile.badge'),
 (2,'nickname','Colorful Nickname','Nickname appearance.','profile.nickname'),
 (3,'frame','Profile Frame','Membership profile frame.','profile.frame'),
 (4,'profile_card','Profile Card','Membership profile card.','profile.card'),
 (5,'entrance','Entrance Effect','Membership entrance effect.','profile.entry'),
 (6,'daily_bonus','Daily Check-in Bonus','Claim the configured bonus once per UTC day. Missed days do not accumulate.',null),
 (7,'chat_font','Colorful Chat Font','Membership chat font.','chat.font'),
 (8,'chat_bubble','Chat Bubble','Membership chat bubble.','chat.bubble'),
 (9,'level_acceleration','Faster Level Progress','Requires a separately approved progression policy.',null),
 (10,'exclusive_gifts','Exclusive Gifts','Gift availability follows the shared gift catalogue policy.',null),
 (11,'mount','Exclusive Mount','Membership mount.','profile.vehicle'),
 (12,'ghost_visit','Ghost Visit','New visits hide your identity. Existing anonymous visits remain anonymous after this preference is disabled.',null),
 (13,'anti_tracking','Anti-Tracking','Hide your current-room shortcut from other profile visitors. Your own room access remains available.',null),
 (14,'direct_message','Message Without Mutual Follow','Messaging follows existing consent and safety policy.',null),
 (15,'room_chat','Room Chat & Mic','Room admission and microphone rights follow the room policy.',null)
 ) f(ord,key,title,description,consumer))) order by (t->>'tier')::integer) into items
 from jsonb_array_elements(shop->'tiers') t join private.svip_club_daily_policies_v1 dp on dp.tier=(t->>'tier')::smallint join private.svip_privacy_tier_policies_v4 pp on pp.tier=dp.tier;
 select * into c from private.svip_club_daily_claims_v1 where user_id=a and day=today;
 select * into p from private.svip_club_daily_policies_v1 where tier=active_tier;
 return jsonb_build_object('contract','svip_club_v1','server_now',statement_timestamp(),'tiers',coalesce(items,'[]'::jsonb),'day',today,'membership_tier',active_tier,'claimed',c.id is not null,'claim_amount',coalesce(c.amount,case when p.enabled then p.amount else 0 end,0),'can_claim',c.id is null and active_tier>0 and coalesce(p.enabled,false) and coalesce(p.amount,0)>0);
end $fn$;
revoke all on function public.load_my_svip_club_v1() from public,anon,authenticated,service_role;
grant execute on function public.load_my_svip_club_v1() to authenticated;
notify pgrst,'reload schema';
