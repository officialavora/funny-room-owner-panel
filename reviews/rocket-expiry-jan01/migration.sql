-- Rocket-only due-pocket housekeeping. Claim cutoff stays enforced by original RPC.
-- The existing close helper retires SYSTEM coins only and never refunds a user.
create or replace function private.expire_due_rocket_lp_v1(p_limit integer default 100)
returns integer
language plpgsql
set search_path = ''
as $fn$
declare item record; processed integer := 0; receipt jsonb;
begin
  for item in
    select p.id from public.lucky_pockets p
    join private.rocket_lp_drops_v1 d on d.pocket_id = p.id
    where p.status = 'open' and p.expires_at <= clock_timestamp()
    order by p.expires_at, p.id
    limit greatest(1, least(coalesce(p_limit,100),100))
    for update of p skip locked
  loop
    receipt := private.close_rocket_lp_v1(item.id,'expired');
    if (receipt->>'status') is distinct from 'expired' or (receipt->>'refund')::bigint is distinct from 0 then
      raise exception 'ROCKET_EXPIRY_RECEIPT_MISMATCH';
    end if;
    processed := processed + 1;
  end loop;
  return processed;
end $fn$;
revoke all on function private.expire_due_rocket_lp_v1(integer) from public, anon, authenticated, service_role;
-- One bounded job, not per room; the 15-minute housekeeping interval is NOT the claim window.
select cron.schedule('funnyroom-rocket-lp-expiry-v1','*/15 * * * *','select private.expire_due_rocket_lp_v1(100)');
