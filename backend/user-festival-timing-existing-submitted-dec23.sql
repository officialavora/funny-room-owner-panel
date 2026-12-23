begin;
do $triggers$ begin if exists(select 1 from pg_trigger where tgrelid='private.user_festival_events_v1'::regclass and not tgisinternal) then raise exception 'USER_FESTIVAL_UNREVIEWED_TRIGGER';end if;end $triggers$;
do $guard$
begin
 if coalesce((select environment from private.usd_instant_global_host_environment_v1 where singleton),'') not in ('production','staging')
 or md5(pg_get_functiondef(to_regprocedure('public.submit_user_festival_event_v1(uuid,uuid,text,date,date,uuid[])'))) is distinct from '65d47cc1a95f9524f1ec227d4fb9b073'
 or md5(pg_get_functiondef(to_regprocedure('public.owner_load_user_event_review_v1()'))) is distinct from 'e5e66a8fcb638e45a1b0f4f4c5b2db98'
 or md5(pg_get_functiondef(to_regprocedure('public.owner_review_user_festival_event_v1(uuid,text,text)'))) is distinct from 'b80dca26043c8992d766f03dc1f71f3b'
 or to_regclass('private.user_festival_timing_revisions_v1') is not null
 or to_regprocedure('public.owner_save_user_festival_timing_v1(uuid,bigint,date,date,date,date,text,uuid)') is not null
 then raise exception 'USER_FESTIVAL_TIMING_PREIMAGE_MISMATCH';end if;
end $guard$;
-- Append-only evidence only; existing event row remains the sole event/date authority.
create table private.user_festival_timing_revisions_v1(
 event_id uuid not null references private.user_festival_events_v1(id) on delete restrict,
 revision bigint not null check(revision>0),
 request_id uuid not null unique,
 old_starts_on date not null,old_ends_on date not null,
 new_starts_on date not null,new_ends_on date not null,
 actor_id uuid not null,reason text not null check(length(btrim(reason)) between 4 and 300),
 created_at timestamptz not null default statement_timestamp(),
 primary key(event_id,revision),
 check(old_ends_on>=old_starts_on and new_ends_on>=new_starts_on and new_ends_on-new_starts_on<=92),
 check((old_starts_on,old_ends_on) is distinct from (new_starts_on,new_ends_on))
);
alter table private.user_festival_timing_revisions_v1 enable row level security;
revoke all on private.user_festival_timing_revisions_v1 from public,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.submit_user_festival_event_v1(p_request uuid, p_room uuid, p_title text, p_starts_on date, p_ends_on date, p_gift_ids uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE actor uuid:=private.active_event_actor_v1(); title_clean text:=regexp_replace(btrim(coalesce(p_title,'')),'[[:space:]]+',' ','g'); existing private.user_festival_events_v1%rowtype; today date:=(now() AT TIME ZONE 'Asia/Riyadh')::date; original_start date; original_end date;
BEGIN
 IF p_request IS NULL THEN RAISE EXCEPTION 'INVALID_EVENT' USING ERRCODE='22023';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,80171));
 SELECT * INTO existing FROM private.user_festival_events_v1 WHERE creator_id=actor AND request_id=p_request FOR SHARE;
 IF FOUND THEN
  SELECT old_starts_on,old_ends_on INTO original_start,original_end FROM private.user_festival_timing_revisions_v1 WHERE event_id=existing.id ORDER BY revision LIMIT 1;
  IF NOT FOUND THEN original_start:=existing.starts_on;original_end:=existing.ends_on;END IF;
  IF (existing.room_id,existing.title,original_start,original_end,existing.gift_ids) IS DISTINCT FROM (p_room,title_clean,p_starts_on,p_ends_on,p_gift_ids) THEN RAISE EXCEPTION 'REQUEST_PAYLOAD_CHANGED' USING ERRCODE='22023'; END IF;
 ELSE
  IF NOT (SELECT enabled FROM private.user_event_release_v1 WHERE singleton) THEN RAISE EXCEPTION 'EVENT_CREATION_NOT_RELEASED' USING ERRCODE='55000'; END IF;
  IF char_length(title_clean) NOT BETWEEN 4 AND 100 OR p_starts_on IS NULL OR p_ends_on IS NULL OR p_starts_on<today OR p_starts_on>today+366 OR p_ends_on<p_starts_on OR p_ends_on-p_starts_on>92 OR NOT private.event_gift_ids_valid_v1(p_gift_ids)
  THEN RAISE EXCEPTION 'INVALID_EVENT' USING ERRCODE='22023'; END IF;
  IF p_room IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.rooms r WHERE r.id=p_room AND r.owner_id=actor AND r.visibility='public' AND NOT r.is_locked)
  THEN RAISE EXCEPTION 'PUBLIC_ROOM_OWNER_REQUIRED' USING ERRCODE='42501'; END IF;
  IF (SELECT count(*) FROM private.user_festival_events_v1 e WHERE e.creator_id=actor AND e.status='submitted')>=3 THEN RAISE EXCEPTION 'TOO_MANY_PENDING_EVENTS' USING ERRCODE='55000'; END IF;
  INSERT INTO private.user_festival_events_v1(creator_id,request_id,room_id,title,subject_key,starts_on,ends_on,gift_ids)
  VALUES(actor,p_request,p_room,title_clean,lower(title_clean),p_starts_on,p_ends_on,p_gift_ids) RETURNING * INTO existing;
 END IF;
 RETURN jsonb_build_object('id',existing.id,'status',existing.status,'title',existing.title);
END $function$
;
CREATE OR REPLACE FUNCTION public.owner_load_user_event_review_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE actor uuid:=private.assert_web_runtime_founder_v1();env text;
BEGIN
 SELECT environment INTO STRICT env FROM private.usd_instant_global_host_environment_v1 WHERE singleton;
 IF env NOT IN('staging','production') OR env IS NULL THEN RAISE EXCEPTION 'EVENT_ENVIRONMENT_INVALID';END IF;
 RETURN jsonb_build_object(
  'actor_id',actor,'environment',env,
  'release',(SELECT jsonb_build_object('enabled',enabled,'exclusive_enabled',exclusive_enabled,'exclusive_min_usd_micros',exclusive_min_usd_micros::text,'exclusive_effective_from',exclusive_effective_from) FROM private.user_event_release_v1 WHERE singleton),
  'events',coalesce((SELECT jsonb_agg(to_jsonb(e)) FROM (SELECT v.id,v.creator_id,v.room_id,v.title,v.starts_on,v.ends_on,v.gift_ids,v.status,v.created_at,coalesce((SELECT max(t.revision) FROM private.user_festival_timing_revisions_v1 t WHERE t.event_id=v.id),0)::text timing_revision,coalesce((SELECT t.old_starts_on FROM private.user_festival_timing_revisions_v1 t WHERE t.event_id=v.id ORDER BY t.revision LIMIT 1),v.starts_on) original_starts_on,coalesce((SELECT t.old_ends_on FROM private.user_festival_timing_revisions_v1 t WHERE t.event_id=v.id ORDER BY t.revision LIMIT 1),v.ends_on) original_ends_on,(v.status='submitted' AND v.published_at IS NULL AND v.notice_id IS NULL AND v.reviewed_by IS NULL AND v.review_reason IS NULL) timing_editable FROM private.user_festival_events_v1 v ORDER BY v.created_at DESC LIMIT 100)e),'[]'),
  'exclusive_requests',coalesce((SELECT jsonb_agg(to_jsonb(e)) FROM (SELECT user_id,title,requested_price,media_object,duration_ms,status,created_at FROM private.exclusive_gift_requests_v1 ORDER BY created_at DESC LIMIT 100)e),'[]')
 );
END $function$
;
create function public.owner_save_user_festival_timing_v1(p_event uuid,p_expected_revision bigint,p_expected_starts_on date,p_expected_ends_on date,p_new_starts_on date,p_new_ends_on date,p_reason text,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare a uuid:=private.assert_web_runtime_founder_v1(); env text; e private.user_festival_events_v1; prior private.user_festival_timing_revisions_v1; latest bigint; today date:=(statement_timestamp() at time zone 'Asia/Riyadh')::date; n text:=btrim(coalesce(p_reason,''));
begin
 select environment into strict env from private.usd_instant_global_host_environment_v1 where singleton;
 if env not in('production','staging') or env is null or p_event is null or p_request_id is null or p_expected_revision is null or p_expected_revision<0 or p_expected_revision>=9223372036854775807 or p_expected_starts_on is null or p_expected_ends_on is null or p_new_starts_on is null or p_new_ends_on is null or not isfinite(p_expected_starts_on) or not isfinite(p_expected_ends_on) or not isfinite(p_new_starts_on) or not isfinite(p_new_ends_on) or length(n) not between 4 and 300 then raise exception using errcode='22023',message='USER_FESTIVAL_TIMING_INVALID';end if;
 select * into strict e from private.user_festival_events_v1 where id=p_event for update;
 perform pg_advisory_xact_lock(hashtextextended('user-festival-timing-request:'||p_request_id::text,0));
 select * into prior from private.user_festival_timing_revisions_v1 where request_id=p_request_id;
 if found then
  if prior.event_id is distinct from p_event or prior.revision is distinct from p_expected_revision+1 or prior.actor_id is distinct from a or prior.reason is distinct from n or (prior.old_starts_on,prior.old_ends_on,prior.new_starts_on,prior.new_ends_on) is distinct from (p_expected_starts_on,p_expected_ends_on,p_new_starts_on,p_new_ends_on) then raise exception using errcode='23505',message='USER_FESTIVAL_TIMING_REQUEST_CONFLICT';end if;
  return jsonb_build_object('actor_id',a,'environment',env,'event_id',p_event,'request_id',p_request_id,'revision',prior.revision::text,'starts_on',prior.new_starts_on,'ends_on',prior.new_ends_on,'status',e.status,'idempotent',true);
 end if;
 if e.status<>'submitted' or e.published_at is not null or e.notice_id is not null or e.reviewed_by is not null or e.review_reason is not null then raise exception using errcode='55000',message='USER_FESTIVAL_SUBMITTED_ONLY';end if;
 select coalesce(max(revision),0) into latest from private.user_festival_timing_revisions_v1 where event_id=p_event;
 if latest is distinct from p_expected_revision or (e.starts_on,e.ends_on) is distinct from (p_expected_starts_on,p_expected_ends_on) then raise exception using errcode='40001',message='USER_FESTIVAL_TIMING_CHANGED';end if;
 if p_new_starts_on<=today or p_new_starts_on>today+366 or p_new_ends_on<p_new_starts_on or p_new_ends_on-p_new_starts_on>92 or (e.starts_on,e.ends_on) is not distinct from (p_new_starts_on,p_new_ends_on) then raise exception using errcode='22023',message='USER_FESTIVAL_TIMING_FUTURE_REQUIRED';end if;
 insert into private.user_festival_timing_revisions_v1(event_id,revision,request_id,old_starts_on,old_ends_on,new_starts_on,new_ends_on,actor_id,reason) values(p_event,latest+1,p_request_id,e.starts_on,e.ends_on,p_new_starts_on,p_new_ends_on,a,n);
 update private.user_festival_events_v1 set starts_on=p_new_starts_on,ends_on=p_new_ends_on where id=p_event;
 return jsonb_build_object('actor_id',a,'environment',env,'event_id',p_event,'request_id',p_request_id,'revision',(latest+1)::text,'starts_on',p_new_starts_on,'ends_on',p_new_ends_on,'status','submitted','idempotent',false);
end $fn$;
revoke all on function public.owner_save_user_festival_timing_v1(uuid,bigint,date,date,date,date,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.owner_save_user_festival_timing_v1(uuid,bigint,date,date,date,date,text,uuid) to authenticated;
commit;
