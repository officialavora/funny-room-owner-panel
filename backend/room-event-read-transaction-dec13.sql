-- PostgREST chooses read-only transactions for STABLE functions.
-- These reads intentionally invoke the existing session guard, which takes a profile FOR SHARE lock.
-- Keep that complete guard and classify only its public callers as VOLATILE.
alter function public.owner_load_room_events_v2(bigint) volatile;
alter function public.load_my_room_event_history_v1(uuid) volatile;
notify pgrst,'reload schema';
