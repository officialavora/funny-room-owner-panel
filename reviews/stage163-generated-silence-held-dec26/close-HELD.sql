-- HELD. Root-only cleanup, including failed/expired QA: exact new seal+approval+observed epoch hash.
-- Replace EXACT_OPEN_EPOCH_SHA256 with the single actual opaque value from the opening receipt.
do $cleanup$
declare w stage_room_mp3_review.rehearsal_window_v2%rowtype; n timestamptz; changed integer;
begin
 select * into strict w from stage_room_mp3_review.rehearsal_window_v2 where singleton for update;
 if w.stage_project<>'supaxsiylqysvzutwjrw' or w.release_sha256<>'9977d225fa735e2563d8b4079beef69e9d9f2773be5576a2d48414ec376b0b43' or w.approval_reference<>'EXACT_NEW_SYNTHETIC_QA_APPROVAL_REFERENCE'
 or encode(extensions.digest(convert_to(w.window_epoch::text,'UTF8'),'sha256'),'hex') is distinct from 'EXACT_OPEN_EPOCH_SHA256' then raise exception 'Refusing to revoke another Stage epoch';end if;
 -- Exact revoke is deliberately independent of whether proof succeeded; preserve every other row.
 if w.revoked_at is null then
 n:=clock_timestamp();update stage_room_mp3_review.rehearsal_window_v2 set revoked_at=n where singleton and window_epoch=w.window_epoch and release_sha256=w.release_sha256 and revoked_at is null;
 get diagnostics changed=row_count;if changed<>1 then raise exception 'Stage163 exact revocation not confirmed';end if;
 end if;
 if stage_room_mp3_review.active_epoch_v3(false) is not null then raise exception 'Stage163 epoch still active';end if;
end $cleanup$;
select statement_timestamp() checked_at,release_sha256,starts_at,expires_at,revoked_at,encode(extensions.digest(convert_to(window_epoch::text,'UTF8'),'sha256'),'hex') epoch_sha256 from stage_room_mp3_review.rehearsal_window_v2 where singleton and release_sha256='9977d225fa735e2563d8b4079beef69e9d9f2773be5576a2d48414ec376b0b43';
