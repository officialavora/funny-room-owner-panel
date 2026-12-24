-- Stage-only catalog parity for the pre-existing owner-approved production Assistant Manager role.
-- Source approved commit 5afcf77cabeb119ba3eb4bad0e2cb64847c5bcbe; GIF git blob 9f26c1d863d29bc4acbd1686bcb87799a3ba8475 (7005963 bytes); poster 467b6dc5d49499e442a6e7b8761e865c6f9d0ae8 (350282 bytes).
-- No permission grant, real assignment, role application, wallet, payout or production change.
DO $g$ BEGIN
 IF not exists(select 1 from private.usd_instant_global_host_environment_v1 where singleton and environment='staging' and project_ref='supaxsiylqysvzutwjrw')
  OR (select count(*) from private.role_definitions where active)<>17
  OR exists(select 1 from private.role_definitions where role_key='assistant_manager')
  OR exists(select 1 from private.role_permissions where role_key='assistant_manager')
  OR exists(select 1 from private.role_assignments where role_key='assistant_manager')
  OR exists(select 1 from private.cosmetic_role_defaults where role_key='assistant_manager' or cosmetic_code='official_frame_assistant_manager')
  OR exists(select 1 from public.cosmetic_catalog where code='official_frame_assistant_manager')
 THEN raise exception 'STAGE_ASSISTANT_MANAGER_CATALOG_PREIMAGE_CHANGED'; END IF;
END $g$;
INSERT INTO private.role_definitions (rank,active,role_key,created_at,display_name,is_sensitive,is_specialized,delegation_ceiling) VALUES (65,true,'assistant_manager','2026-10-23T00:49:25.634883+00:00','Assistant Manager',true,false,0);
INSERT INTO public.cosmetic_catalog (code,kind,name,tier,active,visual,asset_url,sound_key,sound_url,created_at,sort_order,price_coins,purchasable,duration_days) VALUES ('official_frame_assistant_manager','frame','Assistant Manager Official Frame','official',true,'{"rank":65,"official":true,"role_key":"assistant_manager","poster_url":"https://raw.githubusercontent.com/officialavora/funny-room-owner-panel/5afcf77cabeb119ba3eb4bad0e2cb64847c5bcbe/media/role-frames-20261023/assistant_manager-poster.png","duration_ms":4800,"media_sha256":"e6984a01b17a15975cdb4cdd4b53f0e9abbf58a7fb99a59e87469f1696ce836e","dp_ring_static":true,"portrait_scale":0.4099,"auto_role_frame":true,"portrait_center_y":0.4898,"server_role_frame":true,"role_frame_animation_enabled":true}'::jsonb,'https://raw.githubusercontent.com/officialavora/funny-room-owner-panel/5afcf77cabeb119ba3eb4bad0e2cb64847c5bcbe/media/role-frames-20261023/assistant_manager.gif',NULL,NULL,'2026-10-23T00:49:25.634883+00:00',100,0,false,30);
INSERT INTO private.cosmetic_role_defaults(role_key,cosmetic_code) VALUES('assistant_manager','official_frame_assistant_manager');
