BEGIN;
SET LOCAL lock_timeout='3s'; SET LOCAL statement_timeout='15s';
CREATE TEMP TABLE preview_hidden_proof(v1_before integer,v1_hidden integer,v2_hidden integer,checks integer) ON COMMIT DROP;
DO $proof$
DECLARE a uuid; sid uuid; rid uuid; before_count integer; after_count integer; second_count integer; room_before jsonb; restored jsonb; count_check integer; checks integer:=0;
BEGIN
 SELECT p.id,s.id INTO a,sid FROM public.profiles p JOIN auth.sessions s ON s.user_id=p.id
 WHERE p.status::text='active' AND (s.not_after IS NULL OR s.not_after>clock_timestamp())
 AND NOT private.user_access_restricted(p.id,'account') LIMIT 1;
 IF a IS NULL THEN RAISE EXCEPTION 'NO_CURRENT_TEST_SESSION'; END IF;
 PERFORM set_config('request.jwt.claim.sub',a::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','session_id',sid)::text,true);
 SELECT r.id INTO rid FROM public.rooms r JOIN public.profiles p ON p.id=r.owner_id
 WHERE r.visibility::text='public' AND p.status::text='active'
 AND NOT EXISTS(SELECT 1 FROM private.founder_hidden_rooms_v1 h WHERE h.room_id=r.id)
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=a AND b.blocked_id=r.owner_id) OR (b.blocker_id=r.owner_id AND b.blocked_id=a))
 AND NOT EXISTS(SELECT 1 FROM private.room_access_blocks b WHERE b.room_id=r.id AND b.user_id=a AND b.active AND (b.expires_at IS NULL OR b.expires_at>now()))
 LIMIT 1;
 IF rid IS NULL THEN RAISE EXCEPTION 'NO_VISIBLE_ROOM_FIXTURE'; END IF;
 SELECT to_jsonb(r) INTO room_before FROM public.rooms r WHERE r.id=rid;
 SELECT count(*) INTO before_count FROM public.load_room_card_previews_v1(ARRAY[rid]);
 IF before_count<>1 THEN RAISE EXCEPTION 'VISIBLE_V1_MISSING'; END IF; checks:=checks+1;
 SELECT count(*) INTO count_check FROM public.load_room_card_previews_v2(ARRAY[rid]); IF count_check<>1 THEN RAISE EXCEPTION 'VISIBLE_V2_MISSING'; END IF; checks:=checks+1;
 SELECT count(*) INTO count_check FROM public.load_room_card_previews_v1(ARRAY[rid,rid]); IF count_check<>1 THEN RAISE EXCEPTION 'DUPLICATE_ROOM_NOT_BOUNDED'; END IF; checks:=checks+1;
 SELECT count(*) INTO count_check FROM public.load_room_card_previews_v1(ARRAY[]::uuid[]); IF count_check<>0 THEN RAISE EXCEPTION 'EMPTY_REQUEST_LEAK'; END IF; checks:=checks+1;
 SELECT count(*) INTO count_check FROM public.load_room_card_previews_v1(NULL); IF count_check<>0 THEN RAISE EXCEPTION 'NULL_REQUEST_LEAK'; END IF; checks:=checks+1;
 BEGIN PERFORM public.load_room_card_previews_v1(array_fill(rid,ARRAY[1001])); RAISE EXCEPTION 'OVERSIZE_ALLOWED'; EXCEPTION WHEN SQLSTATE '22023' THEN checks:=checks+1; END;
 INSERT INTO private.founder_hidden_rooms_v1(room_id) VALUES(rid);
 SELECT count(*) INTO after_count FROM public.load_room_card_previews_v1(ARRAY[rid]);
 SELECT count(*) INTO second_count FROM public.load_room_card_previews_v2(ARRAY[rid]);
 IF after_count<>0 OR second_count<>0 THEN RAISE EXCEPTION 'HIDDEN_CARD_PREVIEW_LEAK'; END IF; checks:=checks+2;
 IF (SELECT to_jsonb(r) FROM public.rooms r WHERE r.id=rid) IS DISTINCT FROM room_before THEN RAISE EXCEPTION 'ROOM_CHANGED'; END IF; checks:=checks+1;
 DELETE FROM private.founder_hidden_rooms_v1 WHERE room_id=rid;
 SELECT count(*) INTO count_check FROM public.load_room_card_previews_v1(ARRAY[rid]); IF count_check<>1 THEN RAISE EXCEPTION 'UNHIDE_V1_FAILED'; END IF; checks:=checks+1;
 SELECT count(*) INTO count_check FROM public.load_room_card_previews_v2(ARRAY[rid]); IF count_check<>1 THEN RAISE EXCEPTION 'UNHIDE_V2_FAILED'; END IF; checks:=checks+1;
 IF has_table_privilege('authenticated','private.founder_hidden_rooms_v1','SELECT') THEN RAISE EXCEPTION 'PRIVATE_POLICY_EXPOSED'; END IF; checks:=checks+1;
 PERFORM set_config('request.jwt.claim.sub','',true);
 PERFORM set_config('request.jwt.claims','{}',true);
 BEGIN PERFORM public.load_room_card_previews_v1(ARRAY[rid]); RAISE EXCEPTION 'ANONYMOUS_READ_ALLOWED'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'Authentication required' THEN RAISE; END IF;checks:=checks+1;END;
 PERFORM set_config('request.jwt.claim.sub',a::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','session_id',gen_random_uuid())::text,true);
 BEGIN PERFORM public.load_room_card_previews_v1(ARRAY[rid]); RAISE EXCEPTION 'INVALID_SESSION_ALLOWED'; EXCEPTION WHEN OTHERS THEN IF SQLERRM<>'Your login session is no longer active' THEN RAISE; END IF;checks:=checks+1;END;
 INSERT INTO preview_hidden_proof VALUES(before_count,after_count,second_count,checks);
END $proof$;
SELECT * FROM preview_hidden_proof;
ROLLBACK;
