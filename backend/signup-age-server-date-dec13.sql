create or replace function public.signup_age_utc_today_v1() returns text language sql stable security invoker set search_path='' as $fn$ select to_char(statement_timestamp() at time zone 'UTC','YYYY-MM-DD'); $fn$;
revoke all on function public.signup_age_utc_today_v1() from public;
grant execute on function public.signup_age_utc_today_v1() to anon,authenticated;
notify pgrst,'reload schema';

