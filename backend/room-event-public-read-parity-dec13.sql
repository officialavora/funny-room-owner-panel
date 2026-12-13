CREATE OR REPLACE FUNCTION public.load_room_event_public_v1(p_room uuid)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('room_id',v.room_id,'is_locked',v.is_locked,'server_now',v.server_now,'valid_until',v.valid_until,'live_event',v.live_event)),'[]'::jsonb)
 from public.load_room_card_previews_v2(array[p_room]) v
$function$
;
revoke all on function public.load_room_event_public_v1(uuid) from public,anon;grant execute on function public.load_room_event_public_v1(uuid) to authenticated;
