-- HELD. Root only after actual Pages Stage UI+exact file readiness, explicit approval and preflight.
do $guard$
declare w stage_room_mp3_review.rehearsal_window_v2%rowtype; s stage_room_mp3_review.owner_preview_scope_v1%rowtype; n timestamptz; changed integer;
begin
 if 'EXACT_NEW_SYNTHETIC_QA_APPROVAL_REFERENCE' not like 'Stage164-generated/%' then raise exception 'New explicit app-owned synthetic QA approval not pinned';end if;
 if (select count(*) from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw')<>1
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('stage_room_mp3_review.epoch_on_window_write_v3()')) is distinct from 'a811d7687ca74be599a7692463b8c221'
 or not exists(select 1 from pg_trigger where tgrelid='stage_room_mp3_review.rehearsal_window_v2'::regclass and tgname='stage_mp3_window_epoch_v3' and tgenabled='O' and tgfoid=to_regprocedure('stage_room_mp3_review.epoch_on_window_write_v3()'))
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('stage_room_mp3_review.active_epoch_v3(boolean)')) is distinct from '1f291c5f62357c8610bab8cd1d3c811c'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('stage_room_mp3_review.owner_set_preview_v1(uuid,boolean)')) is distinct from '762e81cf6e7ca1ca8c5fca4bb45afc32'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('stage_room_mp3_review.owner_service_ready(stage_room_mp3_review.owner_mode_control)')) is distinct from 'a07a506a8ea427257a1f6d8c395d65c5'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('public.owner_set_stage_mp3_test_scope_v1(uuid,boolean)')) is distinct from '999c854b680296c295a5100f448ffce8'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('public.stage_mp3_broker_v1(uuid,uuid,text,jsonb)')) is distinct from '11c410d33afab0eb15251b543e9efaaf'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('public.stage_mp3_ticket_cache_v1(text,text,jsonb)')) is distinct from 'f51f635861f76ceb0756ad128eba01e6'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('public.load_weekly_opening_payload_v1()')) is distinct from '9a16e6b08919b5761747f15d7b9dcc83'
 or (select md5(pg_get_functiondef(oid)) from pg_proc where oid=to_regprocedure('private.is_founder(uuid)')) is distinct from 'e325f855903f80a8b3a1576006cf4ffe'
 then raise exception 'Stage164 window preimage drift';end if;
 if has_table_privilege('authenticated','stage_room_mp3_review.rehearsal_window_v2','INSERT,UPDATE,DELETE') or has_table_privilege('anon','stage_room_mp3_review.rehearsal_window_v2','INSERT,UPDATE,DELETE') or has_table_privilege('service_role','stage_room_mp3_review.rehearsal_window_v2','INSERT,UPDATE,DELETE') then raise exception 'Unexpected window access';end if;
 select * into strict w from stage_room_mp3_review.rehearsal_window_v2 where singleton for update;
 perform pg_advisory_xact_lock(hashtextextended('funnyroom-stage-owner-private-mp3-test',0));
 perform 1 from stage_room_mp3_review.mode where singleton for share;
 perform 1 from stage_room_mp3_review.owner_mode_control where singleton for share;
 perform 1 from private.owner_voice_provider_runtime_v1 where singleton for share;
 select * into strict s from stage_room_mp3_review.owner_preview_scope_v1 where singleton for share;
 n:=clock_timestamp();
 if w.stage_project<>'supaxsiylqysvzutwjrw' or w.release_sha256<>'9977d225fa735e2563d8b4079beef69e9d9f2773be5576a2d48414ec376b0b43' or w.revoked_at is null or w.expires_at>n or w.starts_at>=n
 or stage_room_mp3_review.active_epoch_v3(false) is not null or s.window_epoch is distinct from w.window_epoch or s.revoked_at is null
 or encode(extensions.digest(convert_to(w.window_epoch::text,'UTF8'),'sha256'),'hex') is distinct from 'fd1fe72e5c4cebab1744c0c413b4ea3ceb0afdcd9bef0c1d20cbe84ea7e27da9'
 or encode(extensions.digest(convert_to('funnyroom/stage-private-mp3-clock-actor-binding-v1'||chr(10)||s.actor::text||chr(10)||w.release_sha256,'UTF8'),'sha256'),'hex') is distinct from 'e6cc99ae32f7f82f74477863d0ff563fe0a2971310abe5ddb2396a5c82adda47'
 or not exists(select 1 from public.profiles p where p.id=s.actor and p.status='active')
 or encode(extensions.digest(convert_to('funnyroom/stage-private-mp3-clock-actor-binding-v1'||chr(10)||s.actor::text||chr(10)||'b977d1ec2d58bacdfb1929e45e4a2b02a68132ad8bbcd122ab11fd9d731dc38b','UTF8'),'sha256'),'hex') is distinct from '36e1da9b96b436c436122010be53d62099649acb7c1c8e58c762ea4b91b2e81b'
 or private.is_founder(s.actor) is distinct from true
 or not exists(select 1 from auth.sessions a join auth.users u on u.id=a.user_id where a.id=s.auth_session and a.user_id=s.actor and (a.not_after is null or a.not_after>n) and u.deleted_at is null and (u.banned_until is null or u.banned_until<=n))
 or (select count(*) from public.rooms r where r.owner_id=s.actor and r.visibility::text='private' and r.is_service_room is false)<>1
 or not exists(select 1 from public.rooms r where r.id=s.room and r.owner_id=s.actor and r.visibility::text='private' and r.is_service_room is false and r.is_live is false)
 or exists(select 1 from public.room_members m where m.room_id=s.room and m.left_at is null)
 or not exists(select 1 from storage.buckets where id='room-music-private' and public=false)
 or not exists(select 1 from stage_room_mp3_review.mode m cross join stage_room_mp3_review.owner_mode_control c where m.singleton and c.singleton and m.enabled is false and c.revision=1 and stage_room_mp3_review.owner_service_ready(c) is distinct from true)
 or not exists(select 1 from private.owner_voice_provider_runtime_v1 where singleton and enabled is false and provider is null and revision=1)
 or exists(select 1 from stage_room_mp3_review.playback where playing)
 or exists(select 1 from stage_room_mp3_review.upload_intent where expires_at>n)
 or exists(select 1 from stage_room_mp3_review.range_ticket where expires_at_ms>extract(epoch from n)*1000)
 or exists(select 1 from stage_room_mp3_review.window_proof_v3 where expires_at>n or release_sha256='b977d1ec2d58bacdfb1929e45e4a2b02a68132ad8bbcd122ab11fd9d731dc38b')
 then raise exception 'Stage164 window baseline not qualified';end if;
 -- Only one exact new epoch; database trigger generates its UUID.
 n:=clock_timestamp();
 update stage_room_mp3_review.rehearsal_window_v2 set release_sha256='b977d1ec2d58bacdfb1929e45e4a2b02a68132ad8bbcd122ab11fd9d731dc38b',approval_reference='EXACT_NEW_SYNTHETIC_QA_APPROVAL_REFERENCE',starts_at=n,expires_at=n+interval '10 minutes',revoked_at=null where singleton and window_epoch=w.window_epoch and release_sha256='9977d225fa735e2563d8b4079beef69e9d9f2773be5576a2d48414ec376b0b43' and revoked_at is not null and expires_at<=n and encode(extensions.digest(convert_to(window_epoch::text,'UTF8'),'sha256'),'hex')='fd1fe72e5c4cebab1744c0c413b4ea3ceb0afdcd9bef0c1d20cbe84ea7e27da9';
 get diagnostics changed=row_count;
 if changed<>1 or stage_room_mp3_review.active_epoch_v3(false) is null or stage_room_mp3_review.active_epoch_v3(false)=w.window_epoch then raise exception 'Stage164 epoch did not advance exactly once';end if;
end $guard$;
select statement_timestamp() checked_at,release_sha256,starts_at,expires_at,encode(extensions.digest(convert_to(window_epoch::text,'UTF8'),'sha256'),'hex') epoch_sha256,revoked_at is null active from stage_room_mp3_review.rehearsal_window_v2 where singleton and release_sha256='b977d1ec2d58bacdfb1929e45e4a2b02a68132ad8bbcd122ab11fd9d731dc38b';
