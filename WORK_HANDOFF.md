# 5 December 2026 — historical audit: scoped Inspect controls

Product candidate: `455c5536e59c9060f13927aa1ef3d6c18c379ffb`, [PR50](https://github.com/officialavora/funny-room-owner-panel/pull/50). [CI47455874493](https://github.com/officialavora/funny-room-owner-panel/actions/runs/47455874493) SUCCESS. All16 existing root/DOM suites execute on the current candidate, including11 read-only inspection scenarios. User and Room Inspect buttons now use existing `staff_list_users_v2`/`staff_list_rooms` server scopes and exact permanent-ID matching; missing/duplicate/denied data and stale account/navigation replies cannot display another record. Read-only dialog closes on logout/navigation/replacement/account change. Existing mutations and authorization remain unchanged. Two historical dialog tests now default to the repository app.js instead of an absent fixture folder.

Application counterpart is the independently published Android130 product `4a108b51a14b883404852ecc50e9a68b333960ef`; no app or server change is needed for these web-only readers. The separate app audit branch `f56617f9c00ef231e1a2fa3b7b868558ef317e4a` has CI47455083072 SUCCESS:45 current-source checks, zero inherited passes counted as current, plus28 exact-publication evidence scenarios. This does not establish phone acceptance or deployment of the audit publisher changes.

Production web deployment remains unconfirmed until the merge/Pages receipt and public module readback are recorded. Seven other unresolved web action keys (`batchReset`, `editProfile`, `financeReport`, `gamePolicy`, `lifecycle`, `runtime`, `settlement`) and paused exact-permission staff login creation remain open. This entry is a bounded repair, not A–Z project completion. No native build, wallet movement, role grant, reset, notification or financial policy activation was executed.

---

# Owner login eye and Remember me — 30 October 2026

Scoped change over main2201320: same approved login page gains an accessible show/hide eye and persistent/tab-only SDK session choice, standard browser autofill, no raw password storage. Server authority/RPC/financial behaviour and native source unchanged. See docs/LOGIN_CONTROLS_20261030.md for evidence, limitations and rollback. Seven focused cases and all existing Owner source workflow suites pass locally. Remote CI/publication IDs belong in the final delivery evidence; no browser or phone PASS inferred from source tests. This web-only change requires no Expo OTA/build. Previous unrelated v151/full-app release gates remain open.

---

# Gift section / ID / historical sending order — 28 October 2026

SOURCE + STAGING VERIFIED; NOT LIVE. User requires the same upload flow for the existing app's seven gift tabs, optional display ID and coin value, and most-sent-first order for ALL old and future gifts. Owner draft PR25 application source581cda37398be681e5e1ae9400732fa886ea5702 passed complete CI40606758564. New section/ID actual-DOM11 groups and existing regressions pass. Additive v4 writer/ranked reader installed ONLY on staging;11 simulated-actor/catalogue/audit/history rollback groups and separate historical-combo/reversal/promotion rollback fixtures pass. No LIVE rows or balances changed.

Latest R18 Loading source restored byte-for-byte (4761 files/base7af487...). Candidate ce7d4538f5ee8ebed2b63c9f3c793508c9a809464f4aa934334b9e6a45beb073 changes only GiftPickerModal.js, giftCategories.js and one mounted test;4758 other files unchanged. Final mounted41/41 and Android2127-module export pass; all614 accepted assets identical. App packet saved privately at officialavora/funny-room commit ed002d2f0f250fa9206f030e5a7e4103f67813f7, path review-archives/gift-sections-20261028 (review/gift-sections-20261028). Historical receipt-panel test still fails identically on published baseline and candidate; do not claim full-suite green. Final HBC805ec7c17fa1e2d3c8edca94f9929cf79102fd73077b19b948ddba18c679a4e3. Actual JWT, media Save/reopen/readback, phone and coordinated release gates remain. No Owner publication, LIVE schema install, OTA/native/Play/payment/reset. Do not deploy client before its ranked reader exists on the target. See docs/GIFT_SECTIONS_20261028.txt and private packet README for WHERE/WHY/HOW/WHAT/NEXT/rollback. Preserve previous histories below.

---

# Nine My Props upload audit and Unique ID gap — 28 October 2026 (Asia/Riyadh)

User supplied438647.jpg and explicitly named Frame, Entry, Bubble, Badge, Medal, Room Frame, Room Theme, Nameplate and Noble, then added Unique ID.

VERIFIED / ALREADY LIVE — all nine pictured prop kinds are included in the existing shared props-control.js editor. No missing file-selector implementation was found. Current main blob f86c6d9768cda2b9caa7dec671539a6f7afc43b7 matched the local tested module exactly (git hash-object). KINDS also includes legacy emoji_pack and gift_theme. Artwork file selection is deferred until Save; optional separate sound and sound-only saves preserve the other artwork. Entry supports MP4 including its own sound. The other eight pictured consumers accept PNG/JPEG/WebP/GIF and deliberately reject MP4. This audit does not claim every prop consumer plays sound merely because a sound URL can be saved.

Additional focused verification: ran the existing actual DOM media-upload harness with its non-entry loop expanded from frame/room_frame/emoji_pack to frame/bubble/badge/medal/room_frame/room_theme/nameplate/noble/emoji_pack/gift_theme. PASS57 groups: signatures/limits, choose-before-Save, image+optional audio, sound-only preserving artwork, all non-entry video rejection, Entry/Gift embedded audio, stable kind/code/revision/prices, immutable actor paths, denial/account drift, duplicate-save guard and null-price handling. Storage/native/RPC mocked; no live catalogue Save or physical phone rendering/audio acceptance was performed. No application source change, new build, OTA or fresh cloud CI was required for an already-present feature audit. Earlier release receipts remain below.

UNIQUE ID / VANITY — PARTIAL, NOT COMPLETE A-Z.
Canonical native source src/OwnerVanityIdScreen.js exists (file last_commit_id d7cc800c8c1539a2b058bec1ac35e5970c94ce2f on profile-reference-contact-20261018), with inventory, assignment/transfer/expiry/freeze/revoke/restore/import/history and preview/execute UI. LIVE database exposes owner_load_vanity_inventory, owner_vanity_history, owner_execute_vanity_operation, owner_import_vanity_inventory_v2 and legacy owner_manage_vanity. These presence/signature checks are NOT authenticated lifecycle/security/device acceptance.

Current approved web app.js blob4f059d254cef5c2223e9937fcb9788f143229417 has no dedicated Vanity/Unique ID module import/route. The Cosmetics & vanity tile leads to My Props, whose kinds exclude numeric vanity IDs. Do not tell the Owner the complete Unique ID web control is already implemented. Unique ID numbers are distinct from the nine media-upload categories; cosmetic Noble/SVIP-looking art never grants numeric identity or membership.

CONCRETE BLOCKER: selected workspace disconnected while inspecting Unique ID; shell returned exec-server transport disconnected and environment is now unavailable; browser tooling was removed. App/DB connector read-only verification remained available and was completed. Do not deploy an untested Unique ID editor just to claim completion. No ID assignment/import/transfer/revoke, permission or balance mutation was made. Next: restore working test environment, add the matching dedicated protected Unique ID web workflow using existing preview/execute contracts, verify exact-integer/duplicate/protected-ID/scoped-permission/expiry/history/idempotency cases, then publish only after checks. Physical device remains NOT TESTED.

This checkpoint is saved in the existing repository handoff via the working connector. The downloadable Library master still has the prior version3; its file could not be regenerated/synced after environment disconnect. Preserve it and replace the same identity later rather than claiming it already contains this new audit. All previous unfinished Festival/SVIP/Gift engine and Lotus/Diya video gates remain unchanged below.

---

# Final deployment receipt - banner/Room media checkpoint, 27 October 2026

Final Room upload PR24 source b3bacc9c2de014b8e41298efd01420c7783bec93; complete Owner CI40573929992 PASS; merge19f523ba246090c40de4866aac8cfef386418885; Pages40574204543 PASS. Earlier PR22/23 receipts and limitations below retained. Canonical app documentation-only checkpoint d597c8517072044e2693a0c110d2abb8c3d965c3 includes this scope and atomically updates only the WORK_HANDOFF after-hash in the existing approved-changes manifest. App JS remains aadae1297263c9169b796a264ee86c8ffbf3bdf3; no OTA/native/Play release. Live Founder read and guarded rollback tests passed, current Popular/Birthday/Campaign/Reward content fingerprints unchanged. New USD/Festival activation remains explicitly blocked by the missing LIVE metric/read contract; SVIP/sendable Gift campaign adapters and genuine free AI Lotus/Diya video remain incomplete. Couple file and full user checkpoint remain in the named master report; do not claim all requested work finished.

---

# Additional Room Reward banner uploader — 27 October 2026

Live audit found the separate Room Reward appearance controls still had URL-only banner/backdrop fields. Added both image/GIF file selectors with the same existing immutable uploader and one Save appearance. Preserved title/colors/other URL, existing Owner/co-owner route and protected runtime-flag RPC; actor-verified token pinned, preflight all files before upload, duplicate/navigation/account guards and unknown/readback mismatch fencing. No reward thresholds/rates/balance are edited.9 actual DOM groups PASS; physical device and real new Room artwork Save remain NOT OBSERVED.

Prior feature PR22 source92468a309332df4877bbcaf3094978d10ce95265, CI40572688220 PASS, merge9308ccecbe2ef5db044419b9ca4e2441d4552ec0, Pages40572829444 PASS. Additive Founder workspace installed on staging and existing LIVE backend. Full rollback tests passed on BOTH; new USD activation explicitly rejected with CAMPAIGN_METRIC_CONTRACT_NOT_INSTALLED on LIVE. Exact before/after Popular/Birthday/Campaign/Reward content hashes matched. No real offers, claims, wallets or grants changed. Security advisors reviewed: receipt table intentionally has no direct client policies; explicitly authenticated definer RPCs require Founder and empty search_path. Existing unrelated advisor backlog remains.

PR23 source7c46abc32583f32eb6a713c5264cbf37572e7503, CI40573248231 PASS, mergead8b738a36942296ac7d0338218cae5548805859. Live DOM review exposed pagination controls being wrongly re-enabled by loading cleanup; fixed by retaining each control's disabled state, with boundary assertions and cache bumps. Current follow-up preserves that fix. Real RootFounder browser opened6 Popular records and the active record's image/optional audio file controls. No browser Save/activation was performed.

Only existing remote fields can update without app delivery. New unsupported reward/consumer types need matching reviewed backend/compatible app integration; never guarantee every future kind works forever. Genuine lotus/diya AI video remains BLOCKED by prior free-generation limits and auto-review cost rejection. Polished couple MP4 complete as documented below; no paid run.

---

# Banner media workspace and polished couple download — 27 October 2026

Owner requested all current/future banners get choose-file + Save and configurable coins/catalogue prop rewards without routine native rebuilds, plus polished couple and lotus/diya videos. This checkpoint does not claim the entire request complete.

New Founder-only Banners & rewards page supports existing Official/Popular, Birthday, ops Home/Room/Activity/Profile, campaign banners, and reward campaign drafts. Image/GIF and optional sound (only existing music-capable Popular/Birthday consumers) use the existing immutable actor-scoped uploader/RLS. Existing target identities, schedules, permissions, state and history are retained. New rows are inactive/draft; activation is explicit. MP4 is rejected because these consumers render images/GIFs. New Birthday creation remains the existing event workflow, while existing Birthday media can be edited here.

Additive backend/banner_workspace_v1.sql: Founder authorization, row lock + entire snapshot revision, request-bound receipt/replay conflict, immutable public IDs, before/after audit. Reward metadata + tiers save in one transaction. Coins and existing cosmetic entitlements (entry/frame/noble/bubble/emoji packs etc.) use existing canonical grants. Claimed campaigns cannot have tiers replaced. No existing balance, claim, rate, publisher or catalogue content was changed. SVIP membership and sendable Gift campaign delivery are NOT implemented; do not present them as enabled.

Critical parity finding: LIVE claim_recharge_reward/load_my_recharge_reward_state still sum legacy recharge events, and LIVE load_recharge_campaigns omits config/variant. The CP171 money/invite/sending source in canonical app branch is NOT installed on LIVE. New USD/Festival publication is therefore fail-closed with CAMPAIGN_METRIC_CONTRACT_NOT_INSTALLED. Do not enable an offer by labelling legacy coin units USD or bypass this guard. This deeper financial bridge needs its own scoped reviewed integration and acceptance; the upload workspace alone is not that engine. Existing safe media editing is independent.

Tests: 15 actual DOM handler banner groups PASS; existing 21 Owner navigation/action checks, 19 Props groups, salary/grant/gift, 29 upload and16 Room Emoji groups PASS locally. The navigation page allowlist extended from19 to20 and explicitly checks Founder/navigation guards; existing assertions retained. Staging transactional tests PASS: five families, inactive creates, preservation, audio, atomic coins draft, request replay/conflict, stale revision, explicit Popular activation, unsupported reward rollback, video rejection, ordinary/anonymous denial. All test catalogue/campaign rows rolled back. Receipt table intentionally denies direct authenticated reads and has RLS without client policies; definer RPC access is intentional and Founder checked. No schema or search_path advisor issue on these functions.

Couple file: gift-delivery/Diwali-Couple-Dance-Gallery.mp4, 10.000s,720x1280,H.264/yuv420p,AAC,300frames,fast-start. Removed source phone-room intro/outro, refined crop, cinematic retiming and short fade. Original source soundtrack is trimmed and retimed without pitch shift; no new music or new AI footage. SHA256 a164e7edd9badfa3c5e40d20ca60e3d21578f977ec1c78c632e916a21972cb75,7705560bytes. Full decode and first/middle/last frame checks PASS. Direct listening/physical phone gallery save NOT OBSERVED. Updated same Library item libfile_37fe526eac0081918b92f27b08712453 version1. Source and prior version preserved. Reconstruction softness may remain.

Lotus/diya: only accepted AI artwork exists. Genuine AI video+music remains blocked by recorded exhausted free quotas and the earlier automatic approval rejection; no paid approval, trial, purchase or substitute still-image animation. Do not claim two rendered videos exist.

Application consumer source inspected at GitLab86955143/profile-reference-contact-20261018 aadae1297263c9169b796a264ee86c8ffbf3bdf3: rechargeRewards, RechargeCampaignBanner/Center, Owner campaign editors and CP171 bridge; app code unchanged. Installed binary/version and complete physical phone acceptance remain unverified. No native build, OTA or Play release for this workspace.

Deployment/CI receipts will be appended after exact candidate checks. Earlier history preserved below.

---

# Consolidated media handoff / Diwali and supplied-video review — 27 October 2026 (Asia/Riyadh)

Created Funny-Room-Media-Master-Handoff-2026-10-27.txt consolidating this conversation's Entry/Gift uploader, live cleaned Dragon receipt, Frame/Room Emoji controls, unreleased Best CP status, Diwali artwork/render blockers and the three user reference videos. Current full Frame/Emoji and Diwali reports read; current repository Entry/Gift/Dragon receipt read. Earlier separate Owner/Dragon Library archive access was not revalidated; no loss inferred. Prior history remains below.

Best CP app PR169 re-read: draft/open/unmerged, head e6577dc3143d5485f413bc667766c638764fc773. Do not claim CP/OTA/native/Play publication. Frame/Room Emoji controls and CI remain recorded live, while new asset live saves/device playback remain unobserved.

Diwali: original catalogue and clean first-frame AI images created, but no completed video/music MP4. Free connected quotas exhausted or unavailable; HeyGen402; open LTX model/server failures. Automatic approval review rejected Pika create_video before submission due potential credit/cost use under free-only authorization. No paid run, purchase, trial activation, subscription or catalogue change. Paid permission/budget remains absent; a handoff question is not approval. Retain the actual error/ready prompt report.

User supplied438524.mp4 (~8.085s, AAC stereo48kHz non-silent),438523.mp4 (10s,no audio stream),438522.mp4 (10s,no audio stream). All392x850; complete decode PASS and chronological frame sheets inspected.438524 is dancing couple/pink lotus finale;438523 couple/diya/romantic glow/water diyas;438522 palace/fireworks/red-yellow woman/diya circle. Direct auditory listening was unavailable: do not claim melody/instruments/voices heard. No edits/crop/watermark removal/audio addition or upload of these originals. Latest cinematic-character references are recorded; the earlier diya-only prompt is not a new locked final brief.

Documentation only: no new app code, backend/media mutation, CI rerun, OTA or native build in this handoff task. Exact refs, original file IDs/hashes, completed vs pending status, limitations, rollback and next actions are in the consolidated report.

---

# Frame / Room Emoji uploads — final live verification, 27 October 2026 (Asia/Riyadh)

Feature PR19 source6c0739abc4b93187290fd4e390274de8a700a6fe, merge e65e2029727c0d884a20f427743c342bf1f8058a, complete CI40557175273 PASS, Pages40557259982 PASS. Loader PR20 source2952b6b14e5b15ed3b99dfc0021a167c4d3ae362 / CI40557610459 PASS / merge5a2f2e6ac4d8cb6a0e70228cd2524c7a5364e330. Live verification exposed cached app.js and a legacy null-price grant-only frame, both corrected rather than reporting source-only completion.

Final corrective PR21: source bca7c37c8cf91e6bd895f2d33f7fbaf7851102b8, merge c98484c2e32f2be25507a1d8c4fc11dd472693c6; complete exact-code CI40558492320 PASS, including 29 media groups and 16 Room Emoji module groups plus all existing Owner regressions. Final loader-only version bump539d3300aa6fb3bb06a261aceb61a189f3faf795; final Pages40558732905 PASS. Application JS did not change after the final exact-code CI.

Authenticated live UI PASS: Root Founder session verified; new Room Emoji route loads 41 records through protected v3 RPC; existing thank_you editor shows image/GIF, optional still preview, optional sound and Save emoji. Frame svip_frame_10 editor shows Upload image/GIF and optional sound, hidden embedded-video control and coin price0 so Save validation is not blocked. For legacy null prices this display matches the existing backend coalesce(price,0) rule on an intentional save; purchasable remains false. No catalogue row was saved/changed during these inspections.

Before/after read-only fingerprints match: room_emoji41 rows942a7a34cfe34b5b0124ebfdc481666f; frame+room_frame389 rows419ac79b5e581b5a0331fd9b087a4cd6. No schema/RLS/grant/financial changes, no replacement media, no new fake/test catalogue entries. Artwork/sound-only/combined Save, denial, conflict, account/navigation and unknown-outcome behavior is verified through module DOM/auth/storage/RPC tests; actual newly uploaded frame/emoji saves and physical-device playback remain NOT OBSERVED. Entry/gift MP4 regressions pass. Do not claim full device E2E from source/UI evidence.

Same application v3 contract reviewed in canonical GitLab86955143/profile-reference-contact-20261018 OwnerEmojiCatalog.js and RoomReactionArt.js; image/GIF+optional sound/poster consumer remains unchanged. No app JS/OTA/native/Play release required or performed for these web controls. Room Emoji is the actual room catalogue, distinct from emoji_pack cosmetics.

Report: Frame-Room-Emoji-Upload-Handoff.txt. UI proof captured for both real editors. Existing tools/hosting/storage/CI used; no paid generation/new accounts/services. Rollback the reviewed feature/corrections and loader version while preserving unrelated source; no catalogue rollback is needed because this checkpoint did not mutate catalogue data. Original history retained below.

---

# Frame and Room Emoji file uploads — 27 October 2026

Frame, room_frame and emoji_pack use the existing props uploader; targeted choose-file + Save tests cover image/GIF only, image/GIF plus optional audio, sound-only and video rejection without upload. Artwork file types and embedded-sound checkbox now follow the selected prop kind; entry and gift MP4 workflows remain intact. Existing catalogue IDs, price, grants and revisions retained.

Added Room Emoji navigation and emoji-control.js for the actual room_emoji_catalog, not only emoji packs. Uses existing protected owner_list_room_emoji_catalog_v3 / owner_upsert_room_emoji_catalog_v3 and auth-token-pinned requests. One Save validates the draft and all files, uploads image/GIF, optional still preview and optional sound via the existing immutable actor-scoped helper, then saves the same stable key with expected updated_at. Existing permission/RLS/schema unchanged. MP4 is rejected for this image/GIF consumer. Conflict and unknown write outcomes block unsafe retry; matching newer authoritative refresh can reconcile a pending save. New emoji drafts are inactive by default.

Local verification: 28 media groups (including 12 targeted frame/room_frame/emoji_pack groups) PASS; 15 real-module Room Emoji DOM/auth/storage/RPC groups PASS; original 19 props checks and gift payload/editor tests PASS; JS parse PASS. Hosted complete Owner CI and approved Pages deploy must pass before declaring live. No catalogue media, test rows, grants, permissions or financial values changed for this UI feature.

Application parity: existing canonical GitLab project86955143/profile-reference-contact-20261018 OwnerEmojiCatalog.js and RoomReactionArt.js read/write the same v3 fields and consume image/GIF plus optional sound and poster, with motion/fallback behavior preserved. No app source/OTA/native build needed to add controls to the approved web panel. Physical-device playback and live media save remain unverified at this source checkpoint. Keep these distinct from CI/UI evidence.

---

# Media uploads — LIVE verified receipt (27 October 2026)

PR #18 merged, tested source cff213545836f80728870ecf3175cee0247b3d6e; main merge 66418cdee76254489e9c77f87168f46bd1ad6a3b. Complete source CI run 40429776061 PASS including existing regressions and 16 new DOM/storage groups. Pages build/deploy run 40429819142 PASS. Both live editors show video/image and optional sound file selectors; select then Save; embedded video audio by default; separate soundtrack and sound-only updates supported. MP4 gift uploads set effect_kind=video to match the existing application audio consumer. Gift duration remains editable (1–30 seconds).

Live existing Store entry167_14 / Crystal Dragon Empress · 10s Preview saved through approved authenticated panel; received Saved with audit history and reopened same row. Independent before/after readback changed only asset_url among checked catalogue fields including sanitized visual metadata, name/kind/tier, sound URL/key, price/days/order/sale/active. New object: owner-catalog/<existing actor>/props/4125937c-7cd5-4ca6-ac25-b47e45f315ee.mp4. Public download SHA256 exactly 004be03bf179b9005b2bf0b753246e82f6363a550b962eebea6931c1d29ae7d9; complete ffmpeg decode PASS. 10 seconds/300frames/360x640; decoded original soundtrack hash preserved. Moving MP4 watermark lettering reconstructed; small local texture differences possible. Existing poster/provenance and preview scope retained.

Live gift editor inspected in unsaved draft; no gift row changed. Real separate-audio saves covered by DOM/storage mocks, not a live gift mutation. Phone playback/audio output remains NOT TESTED. Existing EntryMovie uses absent sound_url => movie URL; GiftCinematicScene uses embedded audio with video kind and no separate sound. No app JS/OTA/native/Play release. Earlier Best CP candidate remains separate/unreleased (app repo PR169 e6577dc3143d5485f413bc667766c638764fc773); no CP publication inferred.

Durable handoff: Owner-Media-Upload-Handoff.txt; clean Dragon handoff packet updated to include actual receipt, source refs, hashes, controls screenshots and rollback. Existing free tooling/hosting/storage/CI used; no paid generation/new service/account. Rollback panel by reverting PR18; rollback this Store pointer to original Funny-Room-Dragon-Slow-Motion-10s-Preview.mp4 through latest versioned record, preserving concurrent fields. No bucket/RLS/schema/grant or financial changes.

---

# Catalogue media file uploads — 27 October 2026

Owner-requested update: both My Props (including entries) and Founder gift editor now have video/image and optional sound file selectors. Choosing files does not upload immediately. Save validates the complete draft and selected media, uploads immutable files through the existing authenticated storage client/RLS, fills media URLs, then calls the existing versioned audited save RPC. Video selection defaults to its embedded soundtrack; optional separate audio, sound-only updates and existing URL input remain supported.

Shared helper props-media-upload.js uses existing owner-catalog and owner-catalog-audio buckets, actor-scoped UUID paths and no overwrite. Extension, MIME, nonempty signature and size checks run before upload (video 50 MiB, image 10 MiB, audio 20 MiB). Controls lock during Save; duplicate submissions and stale navigation/account changes are fenced. Failed catalogue saves retain uploaded URLs in the draft for retry; uploaded immutable files may remain after abandoned drafts. No bucket/RLS/schema/grant changes.

Validation: 16 DOM/storage mock groups PASS, original 19 prop payload/navigation checks PASS, original gift payload and gift editor conflict/retry/duplicate/navigation tests PASS, original 19 Owner web checks PASS; edited JS syntax PASS. New DOM tests run via npm ci --prefix tests/media-upload && node tests/media-upload.test.cjs. Hosted CI adds this same command. Live browser upload/readback and deployment receipt will be recorded after publication. Device Store playback is a separate check.

Target Store replacement: existing entry167_14, Crystal Dragon Empress · 10s Preview, with cleaned 10-second MP4 SHA256 004be03bf179b9005b2bf0b753246e82f6363a550b962eebea6931c1d29ae7d9. Original decoded soundtrack is preserved. Pending live save at this source checkpoint; do not infer it from source publication. Existing item identity, placement, price, grants and provenance are retained.

---

# Host / Agency salary controls — 20 October 2026

New source candidate: Founder-only salary-policy.js uses the same live versioned Host/Agency backend as the current application. Includes automatic closed-period release toggle/status, global operation pause, future country/global daily/weekly/monthly policy scheduling, exact JSON tier/qualification editing and future-only removal. Current/paid history is retained. Session token pinned per RPC; navigation/actor changes, duplicate clicks and uncertain writes fenced. No salary/wallet or policy change is executed by loading the page.

Production backend is live: Global monthly Riyadh; no current time or host-count gate. Normal gifts100%, Lucky10%;20 salary tiers and completed5B extensions. Automatic wallet release every5minutes after period close, not a cash withdrawal. Staging auto/integration rollback tests passed, including duplicate, paused/open period and freeze hold. App source and SQL checkpoint are in the paired GitLab combined candidate; final refs recorded after save. No web deployment inferred here.

Local source checks:6 actual module handler groups PASS; original web behavioral suite extended from17 to18 exact routed pages, retaining every prior case and adding new Founder/navigation predicates;19 checks PASS. Props visibility/gift editor/browser/19 props module checks PASS. Hosted PR CI and Pages deployment remain to be recorded. Original history preserved below.

---

## 2026-10-18 - Room Reward / Recharge reference correction counterpart - UNDEPLOYED

App candidate9c3f01aada2dbe0bc551a3e305e644f2b8beaab1 in canonical GitLab profile-reference-contact-20261018 inherits earlier Profile/Store/Bag/WhatsApp work. This panel adds matching room_reward_appearance controls: HTTPS banner/backdrop URLs, title and colors. Existing protected owner_set_runtime_flag reused with readback; unknown save locks further writes. No appearance backend seed, rate/balance/permission/schema mutation or real transaction. Native/public app reads use bundled original AI defaults if missing/disabled/invalid. Existing contribution tier/program editor unchanged.

Actual web module fixture tests PASS for default load, invalid URL, normalized protected patch save/readback and denied/unknown lock preserved after refresh. App local layout/11 parses, original7 Room Reward groups and prior Profile/contact tests PASS. Native rendering, authenticated Owner E2E, full exact-source gate reconciliation/hosted export and panel deployment remain pending. Existing publisher is pinned to previous7225 source; no new OTA or old workflow retry. Do not call all tasks complete or deployed. Prior handoff preserved below.

---

## 2026-10-18 - Editable official WhatsApp contact - UNDEPLOYED

App source candidate f99cbfc21dd0040d67262270fb0fe7398d9eb719 in canonical GitLab project86955143 / profile-reference-contact-20261018. This matching panel branch adds Contact Official settings using existing protected owner_set_runtime_flag, single-key config patch and readback verification. User explicitly authorized WhatsApp +966537475484. Existing backend feature_flags official_contact is enabled with config.whatsapp_number=966537475484; public read and unauthenticated mutation rejection verified. No schema/permission/financial change or WhatsApp message.

Local JS parse and mocked-DOM editor validation/save/readback/denial tests PASS. Source candidate not deployed; real authenticated Owner E2E and browser/phone visual checks pending. Existing setter remains last-write-wins for concurrent same-field edits. App's complete integration gates, checksum reconciliation and preview OTA remain pending; no native build or Play action. Existing panel/public-download files unaffected outside app.js navigation, three new contact files and this handoff. Previous handoff preserved below.

---

## 2026-10-13 — Public download link

Added isolated /download/ static consumer download page. Android button points to official com.funnyroomdev.funnyroom Google Play listing; iPhone/iPad displays an availability notice, with no invented iOS or web application. Uses officialavora7@gmail.com. Existing Owner panel, authentication, backend and app releases are unchanged. Source checks: 10 device classification cases and static links/content PASS; physical mobile visual acceptance remains pending. Public Pages deployment and browser verification must be recorded after publication. Rollback: remove download directory or revert this isolated commit. No native build or Expo OTA is involved.

# Gift editor pending-save pagination repair — 9 October2026

Next previously started a catalog read during pending versioned gift save, replacing the edited draft. Guard it using the same busy/current checks as Previous/Search/Edit. Actual-handler regression now supplies100rows, opens/saves a gift and presses Next while the RPC is unresolved; verifies no additional read/draft replacement. Original ID/version payload, duplicate-submit, denied/conflict retry and stale navigation checks retained. Local test PASS; exact PR CI required before merge/deployment. No app source/build/OTA or LIVE catalog transaction. Main baseline022b8aa52c00ad769b7dbf8f4966296b8d934796. Play official-URL retry was blocked again by automatic review with reported google.play origin; no bypass.

# Combined app/Owner recovery — 9 October 2026

Paired app candidate MR188 source21165126e09ab3ef614526ea8f53e540a8a764e3; mandatory full CI37969124290 running. Exact GitHub runner is now available; previous dispatch/quota blocker is historical. Connected Expo Owner/Free verified9Oct: Android0/15 used, OTA36/1000 users; no build or update issued. Play fresh browser credential resumption blocked and known Google Play credential absent in independent runner, so native build has NOT started. Staging visibility rollback reverified all six kinds/permissions/expiry/delegation; source SQL bodies match actual staging functions; no live props release. Preserve original PR5 runtime and current main CP172 receipt, resolve documentation conflict with a real two-parent merge. Phone performance and genuine10second video remain unverified.

---

# Final paired props checkpoint — 9 October 2026

Owner runtime86e6aad4ae460d450f317383c76bc55bb6e382c3: complete source CI37948363551 SUCCESS (prior37948101610/job113879535340 also PASS). Approved Owner PR5 remains Draft, not deployed. Matching app MR185 final source7d33d2a2e893b1d3df94f98c201da4e60d3589cc; app full CI is BLOCKED, not PASS. GitLab2931043583/job17063947603 failed before a runner started due ci_quota_exceeded on prior8980901c. Full final source must be dispatched through the existing manual CP134 GitHub runner; current connector cannot dispatch and browser credential resumption remains blocked. No native build/OTA/merge/LIVE mutation.

Final staging rollback PASS covers other viewer, entry/frame/bubble/badge/medal/room frame, Founder override/target show, hide/unhide, explicit grant delegation/revoke/expiry, suspended operator denial with Founder revocation retained, official target post/unknown mapping/sale guard, newly appended item, auth denial and audit privacy. Staging migrations applied through current Supabase migration tool, latest props_operator_suspension_guard. No fixtures retained. Private tables are RPC-only: RLS and client privileges revoked. Existing control history records retained; receipts are not real two-phone runtime acceptance. Current restricted4s-retimed OpenArt video is unchanged; permitted genuine10second video remains pending. Keep app/backend/Owner compatibility gates together before release.

---

# All-user props visibility candidate — 9 October 2026

App paired MR185: GitLab project86955143, props-visibility-entry-hydration-20261009. Shared contract implemented and staging-only migration props_visibility_v1_role_mapping_guards applied; LIVE unchanged. Native My Props and this panel now have explicit hide/show, manual grants, Founder-only grant power/revoke/target visibility. Official posts remain server-authoritative; powers do not give post eligibility. New module validates public IDs/duration, confirmation, duplicate-click lock and navigation fencing. Module checks PASS; full Owner PR CI pending. GitLab exact app CI2931043583/job17063947603 failed before runner starts with ci_quota_exceeded; not a test failure. Existing manual GitHub exact-source runner is available but connector has no dispatch method and browser credential-resumption is blocked. No CI bypass, native build, OTA, Owner deploy or LIVE mutation. Native actual room/profile/device acceptance and distribution of the restricted original4s-retimed video remain pending. Preserve CP172 gift-editor main e738a7ed and other workers. Full completion must not be claimed before both source suites, backend integration, accepted release and actual device checks.

---

# CP172 gift editor deployment — verified receipt

App source: GitLab canonical 0c2c870413b2f1e691f4b2b44bf28672ed79c687, preserving CP171 and merged MR184. Candidate full CI37934456743 PASS; canonical release verification37953582599 PASS, publisher still running at this checkpoint.

Owner source: PR4 tested d1c6bfdb3bf90049f63adec0c2bdb4a778706453; merged e738a7ed7fc536d4bf035341d3b010b0dfb4d37e. CI37934166390 all required steps PASS. Pages37934493990 build/deploy/report SUCCESS on exact merge SHA. Approved host remains https://officialavora.github.io/funny-room-owner-panel/ .

Completed gift navigation and Founder boundary, existing owner_save_gift_v3 payload/version contract, archive/restore, busy duplicate-save guard, failed draft retry and navigation race checks. Existing catalogue/prices/IDs were not edited to demonstrate tests. This is editor source/deployment completion; signed-in runtime acceptance remains blocked by login. Recharge/Festival web control parity, CP171 shared-LIVE monetary/Edge/gift recovery and provider/device verification remain unfinished.

Fresh Play audit blocked by browser automatic review citing google.play versus play.google.com origin mismatch. No Store upload or promotion, native build, LIVE ID renumbering or financial migration occurred. No whole-system 100% completion claim.

---

# CP169 verified LIVE backend and recovered source — 9 October 2026, Asia/Riyadh

Connection recovered. Actual LIVE public owner_load_props_v169 / owner_save_prop_v169 / owner_save_prop_set_v169 were absent when re-read, then applied by successful checkpoint169_owner_props_verified_controls migration. Authenticated Owner eleven-kind create/edit/archive/category/matching-set, stale revisions, stranger and anon denial rollback checks PASS in staging and LIVE. Fixtures were rolled back; existing memberships, wallets and history retained. Durable SQL and tests are in GitLab app source checkpoint169-combined-recovery-20261009, latest275a1fbe1b5547856b6949a23beba770702349ed. Previous unknown/blocked statements below are historical and superseded here.

Owner runtime b86d52a12775f6316ec97df44b1cbfb976c55171 passed source CI37842386582; later e2a264e only added historical documentation. Nineteen module checks re-ran PASS with actual module source. This branch implements metadata/media URL edits and catalogue/matching-set controls, not a new upload converter or automatic reward/grant engine. Existing native Owner grant/media controls remain; complete phone acceptance is still pending. Approved Owner panel host remains officialavora.github.io/funny-room-owner-panel/.

App CP169 source is separately reconciled with newer Entry/Gift worker a5cbd450; full exact source CI37855161353 is queued, not PASS. Original AI recharge banner is integrated in source, Profile verified Today/Weekly/Monthly recharge read-only views implemented, actual blast exhaust enabled, discovery/notification/gift/category/layout fixes and six independent Test Coin game server routes are in candidate. LIVE game and recharge migrations and authenticated rollback tests PASS. Recordings419177/419178 were visually sampled, not post-fix device acceptance. No CP169 OTA, native build, Play release or balance reset yet. Other worker OTA37854533604 was in progress; never treat its success as publication of CP169.

---

# CP169 recovery receipt — 9 October 2026, Asia/Riyadh

This receipt supersedes status claims below while retaining historical handoffs.

## Verified completion and limits

- CP168 previously recovered 21 missing LIVE RPCs and appended 172 matching sets / 1,548 catalogue items and memberships. Existing balances, accounts and purchase history were retained. Rollback permission/retry/expiry checks passed; this does not certify complete phone acceptance.
- CP169 Owner candidate source b86d52a12775f6316ec97df44b1cbfb976c55171 is on this branch, PR #3. It adds eleven-kind catalogue add/edit/archive, matching-set/category controls, integer validation, audit reasons and stale-revision protection. Fourteen existing Owner checks plus nineteen new module checks passed locally; authenticated Owner, stranger and anon staging rollback checks passed.
- GitHub CI run https://github.com/officialavora/funny-room-owner-panel/actions/runs/37842386582 was freshly inspected in the browser: Success. PR #3 remains open and not deployed. CI passing is not LIVE or phone acceptance.
- Correction to the older paragraph: CP169 SQL drafts and tests were saved under scratch cp169; no GitLab commit receipt was obtained. Do not assume those drafts are durably committed to GitLab.
- The last LIVE migration request was interrupted without a returned receipt. LIVE CP169 application status is UNKNOWN. Read actual function definitions and migration history before retrying; do not blindly reapply or deploy the Owner candidate.
- An original AI recharge banner was generated and a WebP project asset prepared. It has not been integrated into the application.
- Rocket source root cause found: actual RoomRocketBlast uses RocketStageArt without the exhaust prop, while the preview enables it. This app correction is NOT yet applied.
- Existing recharge program has a legacy recharge_weekly key but monthly configuration. LIVE reward campaigns were empty. Today/Weekly/Monthly profile and Owner integration remains unfinished; do not invent bonus percentages or overwrite existing slabs.
- Mentor currently exists as a cosmetic matching-set category. This alone does not prove an enabled mentor relationship or administrative role.

## Remaining requested work — all pending unless separately evidenced

1. Verify CP169 LIVE state, durably checkpoint SQL/tests, finish Owner grant/revoke, media management and automatic category/reward mapping; deploy only after backend compatibility is proved.
2. Integrate the original official recharge banner and verified recharge coins/rewards with Today/Weekly/Monthly views and backend controls.
3. Apply and verify the actual rocket blast exhaust/flame behavior against the supplied reference.
4. New and returning account startup must land on Popular; notification details open only after an explicit click, without automatic startup navigation or repeated replay.
5. Rank active Popular rooms using gathering plus sending with a defined, verified server ordering.
6. Gift horizontal paging must advance through category pages including CP, Lucky and SVIP; retain correct vertical scrolling and button behavior.
7. Room wide/narrow toggle beside My Room / Real Activity must retain independent state per My Tab, Popular, Games and Video instead of changing every tab.
8. Cross-check Greedy, Greedy Line 2, Forest Party, Big Eater, Harvest Wheel and Speed Racing against working Greedy Line and Ferris Wheel. Verify actual play, result, retry and settlement behavior rather than marking screens alone as functional.
9. Audit unresolved prior worker/provider/media/game/permission gaps and record each with evidence. Preserve previous PASS work and history.
10. Run meaningful checks and combined app CI after actual fixes; compatible OTA only for verified remaining app changes. Do not publish a new native build or Store release merely to repeat previous work.
11. Play Console / policy / existing build readiness and actual phone acceptance remain incomplete; no new production approval is asserted.

New recordings 419177.mp4 and 419178.mp4 were supplied, but were not successfully decoded/viewed during this recovery. Do not claim video acceptance. Terminal/API orchestration repeatedly failed to return even pwd; browser GitHub inspection remained available. No new app CI, OTA, native build, Store publication, balance reset or purchase was executed during this blocked recovery. This documentation update records evidence and scope, not completion of the pending fixes.

---

# CP169 Owner My Props controls — candidate, 8 October 2026

Owner requested all My Props add/edit/archive and category/set controls. Main previously had a dangling Cosmetics action; LIVE legacy item upsert only accepted four kinds. Candidate adds a paginated eleven-kind catalogue (nine My Props plus emoji_pack/gift_theme), exact integer validation, artwork/sound URL and visual settings, matching-set membership/category/archive controls, audit reasons and stale revision rejection. Existing item code/kind cannot be changed; referenced purchased items are archived rather than hard-deleted. Existing grants/history remain retained. Actual authenticated Owner and stranger/anon stage rollback tests PASS; nineteen local module and fourteen prior Owner checks PASS. These are not browser/phone/release acceptance. Backend draft/tests are in GitLab CP169; staging migration applied, LIVE not yet applied. Gift/staff/game advanced controls and automated reward mapping remain separate pending gaps. Latest new references require original official recharge banner, actual rocket exhaust and recharge ranking/rewards Today/Weekly/Monthly; preserved as active follow-up, not completed by this panel alone. No app CI/build/OTA/Store/purchase/reset executed in this checkpoint yet.

# CP166 latest Owner/source audit handoff — 8 October 2026

Current instruction: NO CI, NO BUILD/export/Doctor, NO OTA. No live Owner deployment, staff creation/grant or backend write occurred.

Owner runtime correction commit: 807e37fb8a559a565951ce72cca13c58510458ad. App matching correction commit: acc5890d5cf4b9fc55b23586a7270ae43b183b17 in GitLab project86955143, branch checkpoint166-a2z-audit-fixes-20261008. Both changes are isolated source checkpoints; main and the sole approved host https://officialavora.github.io/funny-room-owner-panel/ remain unchanged.

Owner app.js now validates whole-number financial inputs, displays large integer strings exactly, fences stale responses on all12pages/session/logout, locks dialog submits, and describes preview-only results accurately.14local mocked web checks PASS. Combined new checks51PASS (app30/Play7/web14), React19.1.0 mocks, not hosted/device/real financial acceptance. No application dependency or native identity change.

Current backend findings:21client RPCs absent LIVE/all present staging; gift key differences25stage-only/10LIVE-only; cosmetics1,588stage-only/20LIVE-only.41LIVE emoji active with media URLs. LIVE legacy panel-admin v2 does not equal staging exact-selected-power workflow. Staff creation stays paused. Main advanced controls remain incomplete; CP161/CP162 candidate compiled full-controls module is preserved as separate work and is not this fixed standalone main-source app.js. No build to regenerate that bundle was run.

Full Hindi report and durable history/evidence:
https://gitlab.com/officialavora-apps/funny-room/-/blob/acc5890d5cf4b9fc55b23586a7270ae43b183b17/docs/CHECKPOINT166_AUDIT_CORRECTIONS_HANDOFF_HI.md

Available177historical document versions/5,549records retained.309GitLabbranches and14recent worker deltas inspected/reconciled structurally; this is not full semantic/device acceptance. Firebase/Codemagic/CircleCI sign-in and Cloudflare verification walls limit fresh hosted-provider audit. Play account-bound recovery, missing LIVE contracts/catalogues, provider/media/game/reference/device acceptance remain open. Do not label the app100% complete.

Prior recovered Owner CP162 handoff is preserved verbatim below; old release permissions are superseded by current no-CI/no-build/no-OTA instruction.

# CP161 latest verified source checkpoint — 7 October 2026
App source47cce0b652522b04766909f6b3046eabd0952cd6 passed full CI37588205780/job112683182863:122 unique source checks, Doctor18/18, Android export1692. Publisher112684724139 skipped. Documentation-only app checkpoint90f2d55b9e3660f08f7cf07faf9f88bd6e0f1e19 preserves full prior history, exact gate hashes, fresh OTA audit, recovered later CP159 final handoff, callback test receipt and screenshot. Post-CI delta verified to contain only reviewed docs/evidence/allowlist; runtime source unchanged.
Owner runtime correction da325bb11678c9276e7695c45e6518216d21a582 and actual bundle regression1a11c9597afdcd9833b44fd5ef641d53c349c21f remain candidate-only. Permission denial/scope/expiry and confirmed native action tests PASS. Main and sole approved host unchanged; no staff grant.
TOTAL A–Z remains INCOMPLETE. No new CP161 OTA/native build/live Owner release/Store remap/LIVE finance or catalog mutation. Fresh EAS audit confirms compatible preview0.10.65 still servesCP160. Missing LIVE contracts/catalog, preview-only server isolation, unfinished game/reference/media/provider/language/salary precision work, unavailable349484.mp4/full37-finding original report/TikTok materializationHTTP403 and authenticated phone acceptance remain recorded. Existing CI/OTA/build permission persists; do not re-ask or label this checkpoint a100% final delivery.

# CP161 current Owner recovery — 7 October 2026, authority regression correction
App candidate 880dd5027ce1c296a0a03a0c817370f90f09f422 includes five-OTA actual-artifact audit plus native explicit-denial/expiry correction. Matching Owner bundle correction da325bb11678c9276e7695c45e6518216d21a582 and executable bundle checks 1a11c9597afdcd9833b44fd5ef641d53c349c21f are on checkpoint161-owner-recovery-20261007; main/approved host unchanged. Tests executed against exact native and web callbacks PASS: boolean false is DENIED, only boolean true grants; revoked, expired, invalid expiry and wrong permission/context/room are ignored. Native confirmed Grant/Revoke RPC semantics tested without real grants. Owner tests/checkpoint161-authority-overrides.cjs requires @babel/parser (the app's existing test environment supplies it); no new runtime dependency.
GitHub full-source run 37587563396 is pending at this documentation time. Preceding run37586731997 failed only the document hash gate; no OTA executed. Native/runtime source itself is unchanged between4bf65dc and880dd502; exact master/handoff/report hashes corrected without removing baseline safeguards.
Full A–Z acceptance, matching live backend and authenticated physical-device/reference checks remain incomplete. No CP161 OTA/native build, live Owner deployment, new staff permissions or LIVE financial mutation. The five-OTA chain includes CP157 republishing actual CP141 old artifact; correct later source must be recovered, not presumed present on phone. No blanket37-findings completion: the original cross-chat full audit file was not available; actual source revealed still-unfixed salary numeric-precision concerns. Preserve all earlier records below.

# Owner recovery continuity — CP161, INCOMPLETE

Read AGENTS.md and CHECKPOINT161_HANDOFF.md. Original Owner main remains56443d6c9450773abf8b5872dd6eaf8ae649f309 at the sole approved host. Candidateapp.js source628142cb3cd2374d03139936e01606384284f5d2 and routing testafcff8bf3ac336d5fc8a9fb8a505711859b6cc50 restore three dangling control routes with lifecycle cleanup and original LIVE client. Actual source routing/syntax tests PASS; no Owner deployment or staff grant.

Matching app's verified source29255343de5078d6d0f8ad7ba885a9a032d8cf1a passed full CI37547154138:121 checks, Doctor18/18, export1692. App documentation checkpoint2a54efb7e2eeb0d59368038054c86975d794fccd preserves the entire master and177 recovered record versions/5549 indexed statements. Those are recovered history, not complete semantic acceptance. All previous Owner rules and migration-reference history remain unchanged in this repository.

LIVE lacks the exact-power staff SQL/Edge workflow, new catalog contracts and verified preview-only server scope. Staging finance/brand recovery is separate; keep original LIVE accounts and do not replace the installed app with empty staging. No CP161 OTA/native build/Store deployment; the complete combined recovery remains unaccepted. Necessary CI/test OTA/build permission is already granted within preserved test-only scope. Continue all26 app ledger areas, unavailable349484.mp4/reference parity, matching Owner/backend/device checks; no partial100% claim.


## CP167 — 2026-10-08 verified integration

User authorized completion and necessary CI/delivery after CP166's source-only checkpoint. CP166 input precision, duplicate submission, navigation and logout guards passed syntax and all14 mocked checks in GitHub Actions run37811384084 at89ea99bd6f1d822f295306c9556cc1c168b7c0ee. PR2 merged as22bcbf089d8e2b877974e0b676256f748bcef079. Approved-host Pages deployment run37811500473 SUCCESS; anonymous app.js readback exactly matches merged source SHA256c43873547da46963e3f828ea9f868fd8011993313ba8a86242092e2131198a94. Isolated test lock and read-only CI retained. No financial RPC executed, no new access granted, no authenticated browser acceptance claimed. Advanced CP153/CP161/CP162 controls remain separate and must preserve these guards on later integration. App CP167 integration MR178 is merged; actual exact-source CI37811114267 PASS. Public legal Edge funny-room-legal v4 corrected and verified; Play purchase-history Data Safety saved as draft. Alpha113 not reviewed/published; FGS requires actual113 background-playback demo.21 named LIVE contracts remain missing on fresh read; no shared LIVE financial/catalog migration applied.


# Retired dialog submit cleanup — 30 October 2026, source review candidate

Rebases the already reviewed one-line dialog cleanup from libfile_13be8e2377a48191ad87bdf21ba0d308 onto main6d231847a2c32bb997f748b4a5ce45ce05e911b5. If an action is pending when the dialog lifetime changes, its terminal finally now re-enables the shared submit control. The global actionInFlight guard still blocks another request until settlement; stale token success/error callbacks still cannot close/toast a new lifetime. All login eye/Remember-me changes remain byte-for-byte unchanged outside this exact replacement. No RPC, arguments, permission, financial rule, reset behaviour or native file changes.

Current app preimage SHA256 d458a0743fbf3a9618bd58ea7dc357ba9889685ccc786564c02cb29cfb5bfc4e; candidate92139a5fca4152aeac1e0ae26012a2897148b9b5d0ed9b4bd620e09512ae9bf7. Whole-byte inverse restores current source exactly. Existing four authored lifecycle cases and two independent stale-callback/doubleclick cases pass on the new candidate; current preimage fails the disabled-submit assertion. Only two imported login helper stubs were added to those retained VM harnesses to match current source; all lifecycle assertions stay exact. These are fake DOM/API tests with no actual wallet/backend request, authenticated acceptance or device PASS.

The existing Owner source workflow retains every prior check and adds both lifecycle tests. Remote verification IDs/outcome must be captured in the canonical START HERE after the PR run. SOURCE CANDIDATE ONLY: no merge, Pages/production deployment or authenticated web acceptance is claimed. Nine missing displayed-action contracts, paused Create staff, preview-only VIP/SVIP and app/backend/full-native acceptance gates remain open. Official panel/repository only; no alternative admin site. Native app source unchanged; its accepted v9 manifest and reviewed three-path candidate remain separately tracked in START HERE. Rollback is exact reversal of this one guarded-finally replacement and removal of the added tests/workflow step, preserving all login controls and previous handoff history.


## 2026-11-08 — Owner CI module-loading repair review candidate

- Owner base: `da4099949ee5e445b1144265190009e0480a2dd4`, the merge of PR #32 (`a9d4a06193715a2e99a539f070bd9f77f9dda7e3`). The failed run is https://github.com/officialavora/funny-room-owner-panel/actions/runs/42473092650, job `128708252092`. At the initial local preparation checkpoint, this candidate had not been committed, pushed, merged, or deployed.
- Exact failure: the Props test loaded `props-control.js` as a `data:` URL, so its new relative `./catalogue-media-history.js` import could not resolve (`ERR_UNSUPPORTED_RESOLVE_REQUEST`). The new imports also break the Gift tests' classic-script VM evaluation and the media/Emoji tests' `data:` loading.
- Repair is verification-only: import actual ES modules through file URLs in five test harnesses; use the already pinned jsdom for the Gift DOM test; install that existing dependency before Gift tests in CI. All existing assertions are retained. Production JavaScript, backend, catalogue, permissions, media, and application source are unchanged. No paired application commit was changed or release-tested by this correction.
- All source-check and test commands from `.github/workflows/cp167-owner-source.yml` pass locally on Node 22.23.4 (the failed runner's exact Node version) and Node 24.22.1. Existing locked parser and jsdom dependencies were installed with `npm ci --ignore-scripts --no-audit --no-fund`. The 44 captured baseline text files were verified against GitHub blob hashes before patching.
- Passed coverage includes Owner web 21 checks; Props 19 checks; salary 6; grant controls; Gift payload and DOM save/retry/navigation checks; media upload 29 groups; Emoji 16 groups; banner 15 groups; room banner 9 groups; login 7 tests; dialog lifecycle 4 plus 2 independent checks. A read-only independent patch review found no blocking findings.
- Limits: local synthetic source/DOM tests are not a successful remote CI run, authenticated browser acceptance, phone Gallery download proof, history/restore-button acceptance, a native build, OTA, or a production readiness statement. The existing workflow still needs to run on the published repair commit after coordination with the current Owner work. This patch adds no CI bypass or new release permission.

### Reconciliation after Owner PRs #33–36

- Rebased the local verification-only repair onto current Owner main `762cdcfd87ba0ceab5c043d380f6c39a8b61897f`, including the existing Entry-preview and Store-lock changes without editing their production source. All 46 captured text files match their GitHub blob hashes. Original repair applied without conflict.
- Runs `42476659932` (`e198903`), `42477156592` (`82be148`), and `42477299126` (`970e916`) still failed in the unmodified Props data-URL loader. The middle run first failed resolving `./entry-owner-trial.js`; the other two failed resolving `./catalogue-media-history.js`. New PR #36 run `42477621025` (`62d8e10`) also failed at the same Props step. The repair is absent from remote main.
- Every existing workflow source-check/test command passes on this reconciled local candidate under exact CI Node `22.23.4`. Logs are retained with the local patch. New Entry-preview, Store-lock, and media-history/download feature acceptance is outside the preserved test coverage and is not claimed.
- The coordinated next step is a separate review branch and draft PR for remote source verification. No merge or deployment is requested. No remote write, rerun, backend call, live catalogue modification, or production deployment was made during local reconciliation.

- Integration note: older open PR #25 also edits Gift test harnesses for its separate gift-section feature. This repair does not modify that branch. Its future integration must retain its additional assertions while loading the actual modules, rather than reintroducing string-based VM/data-URL imports.


## 11 December 2026: original roadmap 40/56, action-context and Room Control review

Parent Owner Panel source: `5856f4172abae99e3973ecb267e748c07ee47701`. Canonical status remains https://chatgpt.com/space/page_975fe6d19260819180751fa93f1c279b. This review preserves existing artwork, server permissions, financial rates and deployment.

Generic action dialogs now retire on page navigation and account replacement. Lost/rejected responses leave that submitted dialog disabled; the same retained callback cannot resend. Invalid input remains correctable. This is browser-side containment, not durable server idempotency: manually reopening an action after an uncertain response still requires audit reconciliation. No client-side change can prove whether an earlier server request committed. Mutation results are no longer printed to the browser console, and success wording no longer asserts a verified audit receipt.

Room Control previously offered `close,reopen,freeze_chat,unfreeze_chat,remove_member`, all unsupported by both currently inspected `owner_room_action` definitions. Its commands now match the existing native Inspector/server contract: `lock,unlock,mute,unmute,drop_seat,kick,clear_chat`; `kick` is explicitly labelled as a 24-hour member block. This does not implement the separately missing close/reopen/chat-freeze contracts. Read-only Live/Stage definition MD5: `1d245cfcb1c9f780b4edbb28bdbe3703`. No room command was executed against a real room. Dropdown tampering is rejected before dispatch.

The existing checkpoint166 audit was stale: it expected 22 pages although the parent already has 23 including Founder-only Greedy Lion Wallet. Update retains all prior expected pages and adds that page and its guard. Nine new actual-source VM regressions cover the repaired behavior; existing root/DOM tests remain required. Hosted workflow explicitly includes the new suite. Local regression logs and the private evidence index distinguish source, hosted CI, web deployment, APK/OTA and physical-device acceptance. This review is not a web deployment, new native build, OTA, permission grant, reset or financial transaction.


## 12 December 2026: continue independent source/server/Owner work; phone pending only

Owner explicitly instructed that phone acceptance remain pending without stopping source, server or Owner Panel corrections. Existing app Stage139 delivery is controller65014c7b / CI48873425575 / OTA4d137c67-439c-4a0c-aaea-62912625b8e5, runtime private-stage-android-native-v7. No new app OTA is needed for this web-only Finance route.

The existing User finance report card was unwired. It now opens a scoped read-only dialog using owner_finance_dashboard(p_public_id) and owner_finance_report(p_public_id,p_limit=200). Read-only catalog inspection confirms exact matching Live/Stage definitions: f6d0b0b4427900dd3f2b2bc5ca74becb and4f949cfa3f97c37d457cee6cc57bc778. Both require finance.view for that user via existing server scope. No server grant, wallet, payment, role or ledger mutation. This dialog fences navigation, account replacement and late responses, cancels waiting UI, rejects missing/wrong-user/malformed responses, prevents concurrent reads and renders strings with textContent. Big integer strings retain exact digits; unsafe numeric amounts are Unavailable, unsafe identities are rejected.12 focused DOM cases PASS plus retained context checks. The hosted workflow includes this suite after existing DOM dependencies; all previous commands retained. index.html app query is updated for cache refresh.

Do not casually wire other advanced buttons: existing owner_update_user_profile overwrites bio/avatar/cover when omitted, so a name-only form could erase them. Runtime-switch candidate cc506bf4 exists but its narrowed wrapper RPCs currently exist in Stage only; do not copy that whole older app.js or present them as Live-ready. Those separate contracts remain open. The current batch does not enable resets, settlements, game policy, staff creation or real financial actions. Phone performance remains pending and is not a release-success claim.

The final Finance web route uses additive owner_finance_dashboard_exact_v1 / owner_finance_report_exact_v1 serialization wrappers. They are SQL STABLE SECURITY INVOKER, delegate all data and finance.view scope checks to the unchanged existing RPCs, and return bigint values as exact JSON strings before JavaScript parsing. No direct wallet writes, SECURITY DEFINER elevation or broader data scope. Public/anon execute revoked; authenticated callers retain only the existing scoped read ability. Stage migration owner_finance_exact_read_serialization_v1 passed creation,7 precision/null/text checks and2 unauthenticated-denial checks. Definition MD5s0c8ed28a96422d967886c464674e3b3d and965dd40d3166b0fc43a7b5a787ee71d2. One total15-second UI deadline spans auth, parallel reads and account recheck; closing cancels waiting UI/abortable reads. Live rollout and hosted/web verification are recorded separately after they occur. This is not a payout, all advanced controls, positive signed-in Owner session or whole-app acceptance.

Live now has the same two exact-read wrappers and matching MD5s; both unauthenticated data requests are denied and anon has no execute permission. Existing finance.view authorization and underlying function definitions are unchanged. New hosted endpoint check verifies that the Live RPCs exist at the API gateway and reject anonymous maximum-bigint fixture requests without reading a real user's finance data. No service key, Owner login, balance, ledger or payment used. Hosted CI and publication are still pending at this source commit.


## 12 December — safe partial profile editor candidate
Existing Users Edit card was unwired. The legacy owner_update_user_profile defaults erase omitted bio/avatar/cover. The additive scoped read/patch contracts never assign media/wallet/role fields, check profiles.manage for the exact target before and after the row lock, require expected revision and audit reason, and record changed fields atomically. Omitted name/bio remain exact server values; explicit blank bio is supported. Int64 IDs are serialized as text. Legacy API remains unchanged.
The editor cancels on navigation/account replacement, has one total15s wait, sends only changed text fields and blocks repeat submission until a fresh verified server snapshot after success or an unknown outcome. Twelve DOM tests passed locally. Disposable PostgreSQL17 contract tests must pass before Stage then Live additive deployment and merge. No real profiles are edited for testing. Phone acceptance Pending by owner's instruction, independent source/server/panel work continues. Runtime control migration remains a separate open task, not activated by this profile fix.


### Verified delivery receipt — 12 December 2026, 00:46 Riyadh
PR59 head51f1758428105639b96d6ad0c192d989b9cbc6b8 merged3bf7566cc28d29bc05bda44cbb7cec7d2276632c; CI48877309622/Pages48877701095 SUCCESS. Read-only Finance Report and exact-number wrappers deployed Stage then Live; scope/negative checks retained.
PR60 final head43ef0b1162c4a590c38e22715451eb0f631869df merged878cfeb8e08c44e0a77a145b6d8bf1d4929c44a9; CI48881969329/job150325629230 SUCCESS,12 DOM+33 disposable PostgreSQL17 checks. Pages48882201810 SUCCESS. Eight final blob hashes matched; official cache attribute app.js?v=20261212-profile-partial independently observed. Migration owner_profile_partial_scope_revision_v1 applied Stage then Live; each denied two unauthenticated SQL calls and Live API denied both anonymous endpoints with HTTP401/code42501. No real profiles changed for testing. Legacy full-profile API hash20ee1f05139b821542a9ab94c9eacf70 remains unchanged.
Latest app Stage combined controller1b070cbca9fa1509cb4f4002e5a7f55e1bc10aeb / CI48879354337 SUCCESS; groupd1b42b53-5238-4081-b68a-c4c124328c17/update01a26704-2cad-7984-888c-36a21f692001/runtime private-stage-android-native-v7/staging-android. Retained Entry/BABY/foreground source plus13 finance-read deadline checks; dual2227-module exports matched. CLI and independent Expo UI readback verified;0downloads observed, no physical adoption/performance proof.
Phone acceptance remains Pending by latest owner instruction and does not block independent work. Five generic web controls remain settlement,batchReset,lifecycle,runtime,gamePolicy; paused staff and native Owner-finance route/precision/RTC/other roadmap items stay open. No all66 completion, financial mutation, newAPK/AAB, ProductionOTA, Play action or paid activation claimed. This follow-up changes documentation only; do not publish an app OTA/build for this receipt.


## 12 December continuation — runtime control and Owner read loading qualification

BEFORE: Settings runtime card has no action contract. Stage-only candidate wrappers have not been qualified/copied Live. Rocket's legacy setter also normalizes config on boolean saves (Stage fingerprint comparison showed a change), so the new Founder-only web command validates enabling policy read-only and updates only enabled/revision/actor, preserves exact config, requires reason/CAS/row lock and audits atomically. Existing private.is_founder remains unchanged; the new private boundary additionally enforces current Root role start/expiry/active definition, with the existing protected Owner fallback. Only room_rocket/lucky_gifts may be changed, not arbitrary config/payments/RTC/rates; both current flags remain ON.

UI: dedicated two-switch dialog,15s total auth/read/write/recheck budget, account/navigation fencing, no optimistic save or retry of unknown results, mandatory fresh server reload, exact revision, no config/notification inputs. Read-only initial data for15 pages and2 bootstrap authority calls uses a separate frozen17-endpoint bounded helper; all mutation RPC paths retain their original no-new-timeout/no-auto-retry semantics. Bootstrap failure now signs out scope:local so other devices are not globally signed out. New helper imports are loaded by the retained VM harnesses; source tests now have a completion watchdog and explicitly start the old in-flight read before testing navigation, rather than exiting with an unresolved promise.

Local:47 scoped DOM/read/retained editor cases PASS; retained26 source checks,9 action and4+2 dialog cases PASS. Disposable PostgreSQL fixture and two concurrent CAS clients are included in full required CI; no real flag/profile/wallet/room mutation is authorized as a test. Source/runtimeConfig blob4685407377eb3e9734ccc12c42aa4758feeed5b4 in both app baselines consumes these two keys; Rocket server credit and Lucky send enforce enabled, preserving Test Coin/payments-live guards and existing Rocket history. No app OTA/native build is needed for this web/API control of fields the deployed app already reads. Phone/authenticated-positive acceptance and other pending controls remain open. Canonical work40 recorded BEFORE through sequence954. The already-published loading app OTAs remain Stage4a91fb6b and Production368d4674; this Owner extension has not yet been deployed at this checkpoint.


## 12 December 2026 — Runtime controls AFTER / independent publication

12 दिसंबर AFTER: PR61 head8ca556b3d69116bdcf2cd77e590520501eeeaa4e / merge4bd1393dae2cfca81e933b53dc73b3149eb6129b प्रकाशित। CI48904354016/job150403266397 PASS:43 PostgreSQL17 cases, two-client CAS conflict,23 नए UI/read cases और retained suites; Pages48904886252 PASS। official page पर app.js?v=20261212-runtime-controls independently देखा। Runtime control में Founder-only room_rocket/lucky_gifts booleans, revision/config-preserving atomic audit; Stage→Live migrationowner_web_runtime_boolean_revision_v2 और exact definitions match। Admin-simulated transactional reads/no-op/unauthenticated denials PASS; दोनों existing ON/config/revision unchanged; real Founder UI toggle नहीं किया। Owner15 page+2 bootstrap reads bounded15s, mutations में timeout/retry नहीं; boot-failure signOut local-only। चार generic controls settlement/batchReset/lifecycle/gamePolicy और paused staff शेष; authenticated/phone/native-finance acceptance Pending। Security counts classified:248 no-policy findings unchanged,2 intentional anonymous read-only metadata RPC unchanged, authenticated definer688→690 includes these2 Root-guarded APIs; leaked-password protection warning unresolved; no blanket RLS/grant change.

App publications remain Production368d4674-666b-4900-b396-511e4b27cf87 / Stage4a91fb6b-8b46-4113-b2b3-cc1149e0aa4a. No new app/native/Play build for this web/API correction. First Live phone/login untouched. Preserve concurrent USD PR58; it is not certified by this release.


## 12 December 2026 — Lifecycle confirmation guard BEFORE

Owner requested continuing unfinished tasks while preserving published loading fixes. Existing Stage/Live lifecycle execute definitions match. Actual nullable comparison semantics can admit a missing confirmation or snapshot hash; this patch makes both comparisons NULL-safe and rejects missing current state. No new action/key/permission or UI capability is introduced. Existing idempotent completed replay stays unchanged. Thirty disposable PostgreSQL cases cover three legacy reproductions and27 guarded cases, including valid archive/restore/transfer and audit failure rollback. No production entity mutation is a test. Stage then Live migration only after required full Owner CI; phone remains Pending. Application loading/CP/native/media/source and Production368d4674 / Stage4a91fb6b stay unchanged. Other unfinished controls and concurrent USD work are not Done.


## 12 December — Lifecycle guards AFTER

AFTER — PR62 head a3041a00e7325c6dc53ef26ed30f86ba8e375a94, merge8b74110c51710c9fa0eb74f14ff6e155ba9f43a6. Required full Owner CI48915468566/job150441237451 SUCCESS. Actual PostgreSQL17 tests reproduced3 legacy NULL-input bypasses and passed27 guarded cases, including valid room/agency archive, room/family restore, room/agency transfer, expired/stale/protected/unauthenticated denial, completed idempotent replay and audit failure rollback. Same migration owner_entity_lifecycle_null_guards_v1 applied Stage then Live. Execute function MD5dc7571f3b68dfe6c9eaccde0fea7d098 matches both; history and prepare definitions, ACL/search_path unchanged; anon execute false. Both actual databases rejected3 unauthenticated calls in rolled-back transactions, selecting no real entity. Advisor counts unchanged. No real archive/restore/transfer/reset, payment, login/session, flag or policy setting changed. No app JS/asset/native change; no new OTA/build needed. Existing loading publications remain untouched. This corrects lifecycle execution guards; the generic lifecycle UI, other pending controls, prepare replay binding review and overall66 acceptance remain open. Phone Pending.


## 12 December 2026 — Task Stage invitation completion candidate

Branch review/task-stage-invite-dec12, based on ec6206c288d7834a4146ce13092d9e7be0aea026. Paired app source ba0a0edc69e1a333bbcd292508c30899ee08faa1 (review/task-native-v8-staging-dec12; new native-v8-tasks binary required). The existing app's Stage invitation URL pointed to absent download/staging-invite/. Added that isolated page on the existing official site, reusing download/invite/invite.mjs. The shared helper reads the fixed Stage page marker; Production/legacy behavior remains unchanged by default. Stage page opens only funnyroom-staging and offers copied validated invite code, without Supabase requests, Store/Production links or native URL fallback. Local contract suite PASS: real Stage and unchanged Production schemes, valid uppercase code, invalid/duplicate/injection denial, copy and unavailable clipboard fallback. New scoped read-only CI; no deployment or backend/auth/financial changes.

The separate old preview.html remains withdrawn. Do not mount dormant preview-app.js or restore the retired preview. Existing Task editor donor e4bc6f03 is retained; current preview-owner-session v2 is an isolation quarantine returning 503, not a usable bridge. Current Owner UI Task mounting, authenticated Stage app end-to-end, phone/QR scanning acceptance and published Stage landing remain pending. No Owner control is claimed enabled, and no draft reward was activated. Existing app loading/frame fixes, active Owner app.js, authentication and all previous handoff history are retained.


## 12 December — Lifecycle prepare binding BEFORE

Owner requested continuing pending work with phone Pending and accepted loading/room fixes untouched. Stage/Live prepare definition2456f722e6bf23d508b5fb4e10a7225d matches. The room lookup has ambiguous owner_id, and reused request keys return prior result without matching actor/entity/action/new owner/reason. Candidate qualifies explicit input guards, qualified room columns, transaction-scoped per-request advisory lock and strict replay binding. Valid exact replay must stay one operation/audit, preview must never mutate room/organization/profile/member state, and audit failure must roll back metadata. Separate disposable PostgreSQL17 fixture runs45 actual-function checks (legacy including4 defects plus guarded cases), followed by two independent-client races. Full retained Owner CI required before additive Stage→Live replacement of only the prepare function; existing execute/history/ACL/search_path stay unchanged. No real entity/ownership/user/session test changes, no payment, native, app source, OTA, build or paid-plan activation. Generic lifecycle web UI remains unfinished; this backend correction does not complete all66. Task140 reservation/signature issue belongs to existing build evidence, do not duplicate that build.


## 12 December — Prepare binding AFTER; Lifecycle web BEFORE

PR64 head2a5c13cbee30a19ffa3af5a495e7c0d5fa16e2b5 merged0d2c19e00b75eed9400f1639f4c6b0337d32b077. CI48942764405/job150531431911 PASS:45 prepare actual-function checks including recovered legacy defects,2 two-client races, retained30 execute checks,43 runtime/profile/UI suites. Guarded Stage→Live migrationowner_lifecycle_prepare_request_binding_v1 deployed; prepare definition47a52cbba106553f5a165c8bff590bb8 matches both, execute/history/ACL unchanged,2 actual unauthorized denials each with rollback/no entity selected. No real preview/entity/ownership/profile/session/money test mutation. Security advisor counts unchanged.

Next matched web flow replaces generic lifecycle placeholder on the existing official Owner Panel only: explicit bounded history, recorded preview with full server snapshot/proposal/warnings, checkbox plus exact typed confirmation, one execution and audited server response. Root-only entry, auth/account/navigation fencing,15s total deadline, no auto read/write on open, no automatic mutation retry; uncertain/malformed writes require verified history before another preview. Supported existing room/family/agency archive/restore/transfer/orphan_repair contracts only; CP/permanent deletion remain explicitly unsupported/pending. 18 actual jsdom interaction cases pass locally, including late/unknown writes, account change, cross-entity preview, huge IDs, XSS text rendering, exact arguments and cleanup. Existing app loading/room/Entry/frames and all native/OTA/Play/billing stay untouched; web UI is not released until full Owner CI passes. Real authenticated Owner action and phone acceptance Pending; no real entity changes are test-authorized. Task140 signer reservation remains separate; do not duplicate its build.


## 12 December — Lifecycle web flow AFTER

PR65 head a6dc6ef143406a2e9efd234b1a98bca83cb832be / merge50b875fd0b581eb82b7c881c4eda2ead9db88917. Full Owner CI48943830495/job150534847929 SUCCESS, including18 actual jsdom cases,45 prepare checks +2 independent-client races and retained30 execute/43 runtime/profile/media/dialog suites. Pages48943938438 SUCCESS; independent browser reload of official panel confirmed app.js?v=20261212-lifecycle (login screen only, no real Founder action). Five local/remote source hashes match. Entity lifecycle is now a dedicated Founder-only history/recorded-preview/typed-confirm/execute web flow on Recovery. No automatic RPC on open, no automatic mutation retry; uncertain/malformed writes require verified history. Matching server prepare binding is deployed Stage+Live under PR64 (definition47a52cbba106553f5a165c8bff590bb8); execute/history/ACL unchanged. No real entity/ownership/profile/login/wallet mutation performed. CP/permanent deletion and real authenticated Owner/phone acceptance remain Pending. Three generic controls settlement/batchReset/gamePolicy plus paused staff remain open. All accepted native app loading/room/frames/Entry/audio source and OTA groups untouched; no new app OTA/native/build/Play/billing changes. Task140 signer reservation not duplicated.


## 12 December — Task controls on the existing official Owner panel

Task editor retained from app e4bc6f03/reviews/task-stage-integration-20261205/tasks-control.mjs, paired native Task source e1f570f973c68b24075f6f248705d1e17c2b2c4c (accepted native CI48918913983). Existing root panel supports explicit ?environment=staging using only fixed Stage project, separate SDK session storage key and direct existing Stage panel-login. Default Live client/auth semantics retained. No Root session exchange, Live token fallback, retired preview restoration or preview-owner-session quarantine bypass. Existing separate Stage owner account and Founder scope confirmed by boolean-only readback; no account/role/password change.

Stage Founder Tasks navigation mounts reused draft/edit/state/archive/restore, per-task gate, common own/other/any minutes/hours daily/once + current Unmute-only policy, free Spin slots/weights, evidence/history/review/private screenshot and38 local reference templates. No templates automatically imported or active rewards changed. Save uses existing audited CAS/idempotent APIs and exact actor/session; stale account/navigation, unsafe revisions, duplicate submit and unknown response are guarded. Policy/review receipts validated. Unknown writes stay frozen until reopen/fresh verified state. Existing server API/ACL, Live data, Production loading/frame/app sources/OTA unchanged.

Local28 new Stage bootstrap/editor DOM cases PASS plus all retained source/DOM suites. Source audit retains all23 old pages and adds guarded Tasks as24th. Full required Owner hosted CI/PostgreSQL and web deploy not yet recorded at this source candidate; positive authenticated UI/real reward/phone acceptance not claimed. Native Stage140 signed delivery diagnostic run48943164174 verified the retained b62be873... certificate in the frozen managed keystore; actual APK final signing still being checked. Preserve build140 reservation; do not publish mismatched signer, request paid/cloud build, rotate credentials or touch first Live phone.



Task continuation evidence: actual Stage RPC12 rollback-only checks PASS for draft/idempotent replay/request conflict/edit/CAS/state publish-pause-archive-restore/access policy/Spin/audit. Stage actor simulated in SQL, not a real authenticated browser login. Full transaction rolled back; independent readback task_count0 and access revision2 own/daily3600/unmuted unchanged. Concurrent main50b875fd Lifecycle web route, tests, full CI additions and handoff were merged without dropping either feature. Initial Task CI48943883855 stopped at the retained Finance script's old literal-client regex; this test now resolves the actual default target factory and still checks both real Live endpoints deny anonymous reads. No finance behavior/permission changed.


### Task control delivery and Stage Remember isolation
PR66 head7785a172f1415a56d57a053b554d30c1b9aec3aa merged3b588bfcd1798e5e2b8d906738cce18ec175fe8e. Full Owner CI48944400403/job150536701210 and Pages48944491288 SUCCESS, retaining concurrent Lifecycle UI/tests/contracts. Actual Stage12 rollback-only Task state/CAS/idempotency/access/Spin/audit checks plus6 anonymous Owner endpoint denials PASS; post-rollback task_count0/access revision2 own/daily3600/unmuted unchanged. Positive authenticated browser acceptance remains pending.
A follow-up isolates the Remember-me preference as well as the already separate Stage SDK session key. Choosing Stage persistence must not affect the Live web panel's preference/session. The existing storage adapter gains an optional preference key; its Live default is unchanged. Added one actual shared-host storage regression; retained7 login and28 Task bootstrap/editor tests pass locally. Module and app cache refs bumped. This is a web-only correction; no native/Production app source, wallet, role, password, task reward or stored policy changed. Run full required Owner CI before publishing this follow-up.


## 12 December — additional per-task time gate consistency BEFORE

The common daily own-hour gate already uses Owner count_mode=unmuted (Stage policyrevision2), but private.task_definition_access_v1 still delegated to the legacy five-argument presence counter. Thus an additional per-task time gate could count muted time. The narrow correction delegates that one private wrapper to the existing six-argument gate with the current Owner policy count mode. Own/other/any room, minutes, daily/once, enable toggle, clock/RTC authority and all reward/claim code stay unchanged. No new field, public RPC, grant or task record. Existing Owner count-mode control remains authoritative rather than hardcoding an uneditable mode.

CLI2.81.0 generated migration20261212072316, retained under reviews/task-gate-count-mode-dec12 (not an automatic deployment folder). Baseline guards: wrapper3a085a507c928aaa32a2bf604314560a, legacygatec142ae9384603ac73700026167ad53a9, six-argumentgate6c4ea4fc14974976988d069de69ca2ea. Local PGlite18 actual SQL checks PASS (one legacy reproduction plus guarded threshold/mute/scope/period/Owner-option/ACL/dependency cases); RTC duration fixture is synthetic, not a phone event test. Full required Owner CI/PostgreSQL17 must pass before explicitly applying Stage only via MCP. No Live migration or policy/data mutation. Stage task_count0 and policyrev2 remain unchanged. Paired app sourcee1f570f/native CI48918913983 unchanged; no extra native build/OTA required for this server wrapper.

Owner PR67 merge dee4f69d1e93a484be6f73f92deb8725d785235b / CI48944724142 / Pages48944879473 SUCCESS. Published browser Stage login title/badges/cache app.js?v=20261212-task-stage-controls-r2 verified; real authenticated actions/phone Pending. Native140 signer issue diagnosed independently: old signed139 artifactSHA346194f8 verified by run48945653362; SDK37 prints V2 Signer instead of old Signer #1. Stable Build Tools36 retains strict original certificate pin; run48946117655 old139 precheck PASS and local build underway. Do not duplicate140 or change signer/Production loading/frame.


## 12 December — Task controls and additional gate AFTER, verified delivery state

Owner PR67 head5cb40dc36da00a57869076aa360cd360822d17c7 merged dee4f69d1e93a484be6f73f92deb8725d785235b; full required CI48944724142 and Pages48944879473 SUCCESS. Published official Stage login title, separate-data badges and app.js?v=20261212-task-stage-controls-r2 were browser-observed; login was not submitted. Stage SDK token key plus Remember preference are separate from default Live; 29 added Task/bootstrap/storage checks pass with all retained suites. Real authenticated Founder UI acceptance remains Pending.

Owner PR68 head eece96994fc70889f8c14f193baa46fb003cd302 merged c8580e0077da4813828d442b8c72a9d6800c8f3a; required full CI48947001319/job150545085235 and Pages48947105665 SUCCESS, including18 hosted PostgreSQL17 gate checks. Explicit Stage-only migration task_definition_gate_count_mode applied successfully. Actual private.task_definition_access_v1 MD5 is fcfb97db3aa1fee4dd4dd6535f7a48c9; underlying five/six argument function hashes c142ae9384603ac73700026167ad53a9 / 6c4ea4fc14974976988d069de69ca2ea unchanged. Owner postgres, empty search_path and postgres-only execute ACL retained. Stage task_count0/access policyrevision2 own/daily3600/unmuted unchanged. No Live migration, reward activation, wallet, user claim or staff credential mutation. Previous12 Stage rollback-only Task checks and6 anonymous Owner denials remain valid.

Native Stage140 signer issue fixed in delivery controller e4e05112e571ab7de6064ae1604b007f6b553078: pin verifier to the actual native Build Tools36, retain original strict single-signer public certificate b62be873..., fail if36 missing. Existing frozen managed keystore matches retained signed139; no app signing key exported or rotated. Run48946117655 successfully assembled and fully verified the APK (242274051 bytes/SHA16c1e0bc...), but draft Release upload403 prevented delivery and runner output was cleaned. Do not link that lost runner path or call the overall run successful. No Release permission expansion or artifact deletion.

A tiny included-cache save/private-download/hash preflight passed end-to-end under run48949013604 without new billing, credentials or permissions. Controller c93d05a7b922f47724a81f155d4e31102c1b2812 now rebuilds identical accepted app source e1f570f/native CI48918913983 under run48949120834, retaining only verified APK/SHA/public metadata for delivery. APK140 remains reserved here; do not run duplicate140 or confuse this Task build with the separate combined Entry/MP3/audio work. Final artifact hash/durable link must be recorded after bytes are recovered. Physical second-phone install/login/room/Unmute/claim/private-proof/QR flow and real authenticated Owner action remain Not tested. First Live phone and Production loading/frame/backend/OTA/Play untouched.


## 12 December — signed Task Staging140 DELIVERED; real phone remains Pending

Signing verification fixed without rotating the app signer: use native Build Tools36.0.0, retain strict single signer SHA256 b62be873037fbd6549552239d2b527b52fa899ba6abf88339392e5d95b7c48d7. Earlier SDK37 changed its printed certificate label; old139 hash/signature were independently checked. Run48946117655 built and verified but Release upload403 lost the runner-only output; do not link it.

Final controller c93d05a7b922f47724a81f155d4e31102c1b2812 / workflow48949120834 / job150551868551 SUCCESS including assembleRelease, both strict APK verifiers and retained private output. Actual downloaded APK SHA256 9fec40063aa50f4e70f619193667edaee3a6beabf0d6196ba325b61b48bd49c3,242274051 bytes. Download/hash/sidecar/metadata/Android archive/embedded bundle agreement PASS. Source e1f570f973c68b24075f6f248705d1e17c2b2c4c remains accepted native CI48918913983; package com.funnyroomdev.funnyroom.staging, code140, runtime private-stage-android-native-v8-tasks, staging-android channel. This is the first retained/delivered140; do not duplicate that version. [Saved APK140](https://chatgpt.com/library?file_id=libfile_fde3_f-136bfb5ba39081918225921654cb3374_52ef0993084481919e3c6651d1eca16e&account_id=personal), with public JSON/SHA sidecars. No signing private key in user files or repository.

Owner code PR66/67/68 merged (3b588bfc/dee4f69d/c8580e00), all required full hosted CI and Pages deployments SUCCESS. Official ?environment=staging now mounts existing Task controls with fixed separate Stage auth/session/Remember preference; default Live auth behavior retained, no retired preview or Root exchange. Draft/edit/state/archive/restore, metric/target/rewards/rules/schedules/cosmetic duration/order, common and additional time gates, free7-slot Stars Spin and evidence/history/private-review controls connected to existing audited APIs.29 new DOM/storage cases,12 actual Stage rollback-only Task RPC cases,6 anonymous denials PASS. Stage-only additional gate wrapper now uses Owner count_mode instead of the legacy presence-only overload;18 actual SQL checks PASS, migration applied, wrapper MD5fcfb97db3aa1fee4dd4dd6535f7a48c9, underlying gate hashes/ACL unchanged. Stage task_count0 and policyrevision2 own/daily3600/unmuted unchanged; no real reward/task activation or wallet/user claim mutation. Existing reward kinds only; Lucky Diamonds/USD mapping remains separate pending implementation.

Second physical test phone install/upgrade, real Stage login/profile/Home/reopen/room mic/unmuted unlock/claim/private proof/Invite-QR and actual authenticated Founder UI action remain NOT TESTED. Stage Google/RTC/provider activation and separate combined Entry/MP3/audio/native work are not proved by this Task APK. Preserve accepted Production loading/frame/room source, first Live phone/login, backend and OTA; no Play, Production OTA, cloud build, paid plan/budget change, Release-permission expansion or artifact/history deletion. Owner + app + backend receipts above are distinct from phone acceptance. Canonical Task34/56 remain open with those precise gates.


## 12 December 2026 — separate Greedy Lion 1, official application/Owner route

Owner explicitly rejected further work on an alternate game Site. New `greedy_lion_1` is prepared on app successor of Stage140 source9540f43f; old Greedy Lion/Greedy Lion 2 engines are untouched. This panel adds only a Staging Founder route with full audited bet/round/bonus/sound/rank/history/Auto configuration, gallery audio, cancellation/refunds and embedded original-game preview. Existing Live target, login storage, menus and wallet route remain. Reference445176.mp4 around45s establishes Salad=grapes/lettuce/corn/strawberry and Pizza=chicken/octopus/fish/meat; no separate group bets are invented. Numeric bonus defaults/weights are configurable original practice settings, not asserted reference odds.

Existing Stage migration20261212100401 installed. Actual rollback SQL, actual authenticated Postgres role denial, request/CAS/settlement/refund checks PASS; after rollback0 GL1 accounts/bets/rounds/audits, revision1. Local Owner DOM/transport9 and app HTML/transport8 checks PASS; touched JS parse PASS. Supabase critical security check complete/no critical findings. No genuine HTTP JWT, physical phone, multi-client load, complete native export or Expo delivery is certified. New coins are nontransferable/nonpurchasable practice coins; Main/recharge wallets and Production unchanged. This source receipt is not a live deployment receipt; record the PR/CI/Pages and app-delivery evidence below when available. Continue solely on the official existing panel and application. No new native build, OTA, Store action, role grant or paid resource was performed.


## Greedy Lion 1 final bounded receipt — 12 December 2026

App source411e2a05bd78bb58793b20d2ac62f1471b86a0a6 / draft PR250 (latest accepted Stage140 successor; not historical main). Owner PR69 product ca5b52e3 passed complete CI48962402304, merge dbc7cdbc, Pages48962510933 SUCCESS; official modules HTTP200 read back. Slow-network follow-up PR70 product0a959bb3 passed complete CI48963210291, merged980064a93f607e0574478c4fe6ea607f64200e7e. New transport coalesces slow reads/backoff; Owner DOM/transport10 and app HTML/transport9 pass. Existing staging auth/task10 and old dialog/action checks retained. First failed CI48962218143 remains evidence; VM staging-factory handling and page inventory24→25 corrected without dropping old assertions.

Stage-only migrations20261212100401 and20261212101903 installed; actual rollback/role checks pass and GL1 tables remain empty/revision1. Leader is masked when rankingOFF. Original Salad/Pizza mapping verified against445176.mp4 around45s. Numeric bonus/weight defaults are original configurable practice settings; reference contains no numeric threshold/probability/reset contract.

Critical delivery discovery: accepted APK140 native allowlist blocks all four new GL1 player RPCs. A new native StageHttp extension and preservation-checked materialization overlay are saved with the app;25 new Java compile/containment and67 unchanged Task/native checks PASS. Android full export/new runtime/native binary/real JWT/concurrency/second-phone acceptance remain NOT VERIFIED. This game cannot be sent as an OTA-only update to140. No new APK/OTA/Play/Production DB/Main Wallet change. Official browser Stage login page opened; authenticated Founder preview/control actions were not tested and no password was submitted. Do not infer device/live completion from source/CI/publication.
