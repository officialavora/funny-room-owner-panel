CREATE OR REPLACE FUNCTION private.rocket_policy(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare t jsonb:=coalesce(p->'thresholds',p->'levels','[10000000,20000000,30000000,40000000,50000000]');
 w jsonb:=coalesce(p->'winner_counts','[3,5,7,9,10]'); r jsonb:=coalesce(p->'reward_percentages','[5,5,5,5,5]');
 i integer;v numeric;prev numeric:=0;cap numeric:=coalesce((p->>'unique_winner_cap')::numeric,10);
begin
 if cap<>trunc(cap) or cap<1 or cap>100 then raise exception 'Rocket round winner limit must be from1 to100';end if;
 if jsonb_typeof(t)<>'array' or jsonb_array_length(t)<>5 or jsonb_typeof(w)<>'array' or jsonb_array_length(w)<>5 or jsonb_typeof(r)<>'array' or jsonb_array_length(r)<>5 then raise exception 'Rocket requires exactly five targets, winner counts and percentages';end if;
 for i in 0..4 loop
  if jsonb_typeof(t->i)<>'number' or jsonb_typeof(w->i)<>'number' or jsonb_typeof(r->i)<>'number' then raise exception 'Rocket settings must be numbers';end if;
  v:=(t->>i)::numeric;if v<>trunc(v) or v<=prev or v>1000000000000 then raise exception 'Rocket targets must be positive, increasing whole coins (max 1 trillion)';end if;prev:=v;
  v:=(w->>i)::numeric;if v<>trunc(v) or v<1 or v>cap then raise exception 'Rocket winners must be whole numbers from 1 to 100';end if;
  v:=(r->>i)::numeric;if v<0 or v>100 then raise exception 'Rocket pool percentages must be from 0 to 100';end if;
 end loop;
 return jsonb_build_object('unique_winner_cap',cap,'policy_version',2,'reward_mode','weighted_target_pool','thresholds',t,'winner_counts',w,'reward_percentages',r);
end $function$;
