-- Pauses future housekeeping ONLY; does not reopen expired pockets or reverse audited system coin retirement.
select cron.unschedule(jobid) from cron.job where jobname='funnyroom-rocket-lp-expiry-v1';
drop function if exists private.expire_due_rocket_lp_v1(integer);
