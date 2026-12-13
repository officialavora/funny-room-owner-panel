BEGIN;SET LOCAL lock_timeout='3s';SET LOCAL statement_timeout='15s';
DO $test$
declare a uuid;b uuid;c uuid;thread uuid;support_thread uuid;room uuid;req uuid:=gen_random_uuid();sent jsonb;inv jsonb;repeat_inv jsonb;notification uuid;message_id bigint;new_count bigint;
begin
 select user_id into a from private.admin_roles where role='owner' and protected limit 1;
 b:=gen_random_uuid();c:=gen_random_uuid();
 insert into auth.users(id,email,aud,role,raw_user_meta_data,created_at,updated_at)
 select id,'checkpoint-inbox-'||id::text||'@example.invalid','authenticated','authenticated','{"display_name":"Rollback Inbox participant"}'::jsonb,now(),now() from unnest(array[b,c]) id;
 insert into public.profiles(id,display_name,status) select id,'Rollback Inbox participant','active' from unnest(array[b,c]) id on conflict(id) do update set status='active';
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 select id into room from public.rooms where owner_id=a limit 1;
 if b is null or c is null or room is null then raise exception 'INBOX_FIXTURE_REQUIRED';end if;
 update public.friend_requests set status='pending' where(requester_id=b and addressee_id=c)or(requester_id=c and addressee_id=b)or(requester_id=a and addressee_id=b)or(requester_id=b and addressee_id=a);
 if not exists(select 1 from public.friend_requests where(requester_id=b and addressee_id=c)or(requester_id=c and addressee_id=b)) then insert into public.friend_requests(requester_id,addressee_id,status) values(b,c,'pending');end if;
 thread:=private.ensure_direct_conversation(b,c);support_thread:=private.ensure_direct_conversation(a,b);
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 begin perform public.send_my_inbox_text_v1(thread,'Nonfriend denial fixture');raise exception 'NONFRIEND_TEXT_ALLOWED';exception when insufficient_privilege then null;end;
 begin insert into public.direct_messages(conversation_id,sender_id,body) values(thread,b,'Direct INSERT bypass fixture');raise exception 'NONFRIEND_DIRECT_INSERT_ALLOWED';exception when insufficient_privilege then null;end;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',c::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
 update public.friend_requests set status='accepted' where(requester_id=b and addressee_id=c)or(requester_id=c and addressee_id=b);
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 sent:=public.send_my_inbox_text_v1(thread,'  Accepted friend text fixture  ');
 if sent->>'body'<>'Accepted friend text fixture' or sent->>'sender_id'<>b::text then raise exception 'FRIEND_TEXT_RECEIPT_INVALID';end if;
 begin insert into public.direct_messages(conversation_id,sender_id,body) values(thread,c,'Sender spoof fixture');raise exception 'SENDER_SPOOF_ALLOWED';exception when insufficient_privilege then null;end;
 execute 'reset role';
 -- A block must defeat the accepted friendship, without retaining the block.
 begin
  insert into public.user_blocks(blocker_id,blocked_id) values(b,c) on conflict do nothing;
  execute 'set local role authenticated';
  begin perform public.send_my_inbox_text_v1(thread,'Blocked denial fixture');raise exception 'BLOCKED_TEXT_ALLOWED';exception when insufficient_privilege then null;end;
  execute 'reset role';
  raise exception 'INBOX_BLOCK_SUBTRANSACTION_DONE' using errcode='P0004';
 exception when assert_failure then if sqlerrm<>'INBOX_BLOCK_SUBTRANSACTION_DONE' then raise;end if;
 end;
 -- Official roles may reply only after a user initiated this two-party conversation.
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 begin perform public.send_my_inbox_text_v1(support_thread,'Unsolicited official contact fixture');raise exception 'UNSOLICITED_OFFICIAL_TEXT_ALLOWED';exception when insufficient_privilege then null;end;
 begin perform public.load_my_direct_messages_with_invites_v1(thread);raise exception 'OUTSIDER_MESSAGE_WRAPPER_ALLOWED';exception when insufficient_privilege then null;end;
 execute 'reset role';
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 execute 'set local role authenticated';perform public.send_my_inbox_text_v1(support_thread,'User initiated official contact fixture');execute 'reset role';
 perform set_config('request.jwt.claim.sub',a::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 execute 'set local role authenticated';perform public.send_my_inbox_text_v1(support_thread,'Official reply after consent fixture');execute 'reset role';
 -- Live member + accepted friend + actual room entry policy are all required.
 update public.rooms set is_live=true,visibility='public',is_locked=false where id=room;
 insert into public.room_members(room_id,user_id,left_at,last_active_at) values(room,b,null,now()) on conflict(room_id,user_id) do update set left_at=null,last_active_at=now();
 perform set_config('request.jwt.claim.sub',b::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 inv:=public.send_my_inbox_room_invite_v1(c,room,req);repeat_inv:=public.send_my_inbox_room_invite_v1(c,room,req);
 if inv<>repeat_inv then raise exception 'INVITE_REPLAY_CHANGED';end if;
 begin perform public.send_my_inbox_room_invite_v1(c,gen_random_uuid(),req);raise exception 'INVITE_REQUEST_CONFLICT_ALLOWED';exception when invalid_parameter_value then null;end;
 execute 'reset role';
 select i.notification_id,i.message_id into notification,message_id from private.inbox_room_invites_v1 i where actor_id=b and request_id=req;
 perform set_config('request.jwt.claim.sub',c::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
 execute 'set local role authenticated';
 if not exists(select 1 from public.load_my_direct_messages_with_invites_v1(thread) m where m->>'id'=inv->>'message_id' and m->'room_invite'->>'room_id'=room::text and m->'room_invite'->>'can_enter'='true') then raise exception 'INVITE_RECIPIENT_PROJECTION_INVALID';end if;
 execute 'reset role';
 update public.user_notifications set room_invite_used_at=now() where id=notification;
 execute 'set local role authenticated';
 if not exists(select 1 from public.load_my_direct_messages_with_invites_v1(thread) m where m->>'id'=inv->>'message_id' and m->'room_invite'->>'can_enter'='false' and not(m->'room_invite' ? 'room_id')) then raise exception 'USED_INVITE_STILL_ACTIONABLE';end if;
 execute 'reset role';
 if has_function_privilege('anon','public.send_my_inbox_text_v1(uuid,text)','EXECUTE') or has_table_privilege('authenticated','private.inbox_room_invites_v1','SELECT') then raise exception 'INBOX_PRIVATE_ACL_INVALID';end if;
end $test$;
SELECT 'PASS: actual authenticated-role text/RLS sender/accepted-friend/block fences, consented official reply only, outsider denial, live-member room invite/replay/conflict, recipient projection and used-token redaction; all message/notification/contact fixtures rolled back' result;
ROLLBACK;
