# Tasks & Activities checkpoint — 3 December 2026 (Asia/Riyadh)

Scope: seven provided videos, original Funny Room design, deduplicated tasks, editable Founder controls, earned/free spins, app + approved Owner panel + staging backend. This is an implementation checkpoint, not a completed production release.

## Source reconciliation

- App draft: officialavora/funny-room, PR #236, review/tasks-center-20261203.
- App original parent: 797ae17a114f53c46363e912b276df724292c299 (combined 01–16). Preserve the newer room-background-fee source 6ed2c02c61c0d7e8d0912d0f2319d529377da8f0: comparison is ahead by six commits, behind zero, with five changed files. All five files included verbatim; RoomProfileEditor does not overlap Tasks edits.
- Owner draft: officialavora/funny-room-owner-panel PR #44, feat/tasks-reference-center-20261203. Newer main 59f39601b04a6a92f50700a8b1f9162360743053 adds room-background-fee.js and the Founder settings mount. Preserve all three changed files; app.js is an additive integration.
- Approved Owner host remains https://officialavora.github.io/funny-room-owner-panel/ . No alternate admin host created.

## Implemented

38 unique reference templates, with video filename/seconds and reward quantities. Seven-day check-in 10/10/30/10/10/10/50 coins, reset after missing a day. Chat/football/red/yellow card quantities retained in a private virtual inventory. Unmapped cosmetic entitlements are not falsely promised.

Founder-only list/create/edit/activate/pause/archive/restore, stale revision checks, reasoned audit, request replay/conflict, proof approval/rejection/resubmission and private screenshot preview. Future terms can change; claimed and approved rewards retain snapshots. Task identity cannot change after participation. Archive is reversible and preserves history. Ordinary staff are not granted Founder access.

App: original purple/gold AI artwork with provenance and hash; category filters, check-in boxes, real progress, claims, evidence/post links + private screenshot picker, own history/inventory, existing campaigns, invitation link/code/local QR. Server-authoritative free/earned Stars wheel, disclosed weights, reduced-motion support, replay-safe receipts, history, allowance and earned-credit balance. Stars have no monetary value, conversion, transfer, purchase or withdrawal. Paid/betting spin eligibility and cash wheel are excluded.

Verified metrics read existing server records: profile/bio/email, photos/followers/moments/likes, distinct room messages, valid non-self/non-reversed gifts, canonical received diamonds, verified/credited recharge coin amounts (never money micros), room/mic service events. RTC gaps >120 seconds do not accrue, parallel devices are unioned, private/locked rooms excluded. No salary/session heartbeat writer changed.

Direct friend verification and 15 continuous mic minutes within three days earn configured spins per friend; binding must occur within 24 hours. Separate unique inviter/invitee/rule ledger prevents repeat awards across task revisions. Existing referral linking remains unchanged; no automatic incoming deep-link binding claim.

Social channels: Facebook/X/TikTok/Instagram, private proof, human review, one reward per channel/week and one channel/day, Riyadh Monday reset. Quality template is 2,000 base + 3,000 extra as a single 5,000 grant; qualified clicks reward 5,000. No external posts sent automatically.

## Actual validation

- Local Owner checks: 18 commands PASS (task actual DOM mocks plus existing props, salary, gift, video reuse, uploads, login, navigation/dialog/cancellation guards).
- Local app: task action validation PASS; actual session gate + private image transport test PASS (self-only, magic MIME, 5 MiB, insert-only receipt, redirects denied, account-switch cancellation, no retry; existing avatar/room budgets retained).
- Existing combined hold, weekly rotation and SVIP intent guards PASS.
- Local Expo Android export PASS, 2,344 modules, 659 assets. Hermes bundle index-2ce17b0cce36cb3e11d7e7c82fcb1e2b.hbc. latest gated metadata.json SHA256 b9b56d6694a0f0bb3fbb15de118873546bcaa64874dfde57a953086fb96d34c4. Node 24.22.3 local, not hosted Node22 CI. Package and lock bytes match downloaded source archive.
- Staging PostgreSQL transactional rollback suites PASS: core authorization/idempotency/duplicates/future-edit history; seven-day canonical coin rewards and card inventory; spin policy/receipt/allowance/ACL; social channels/private proof/limits/RLS; RTC accounting; per-invitee earned spins including replay, foreign/late binding denial and wallet unchanged. Synthetic users/JWT actors and metadata fixtures, not physical-device/native picker/Agora acceptance. No real user balances changed.
- Historical room-profile and image-editor harnesses currently fail before assertions on unmocked ThemePrimitives / AsyncStorage dependencies. These are not reported PASS or silently weakened. New image transport coverage does not replace all editor UI regressions.

## Delivery state and remaining gates

Task functions deployed only to Funny Room Staging supaxsiylqysvzutwjrw; production zspcgyhchaqpiyujyxqp unchanged by this feature. No persistent task definitions activated, Owner main merge, Task OTA, native build or Play release. Draft source is not live.

Still required: qualified native screenshot/animation/account-switch acceptance, device deep-link proof, authenticated Owner browser operation, final combined CI on reconciled exact source, two-session concurrency tests, and source/runtime/backend/audience eligibility before OTA. Private billing/Actions usage navigation was rejected by automatic approval review because sensitive account billing inspection was not clearly authorized. No retry through another route and no paid resource admission.

Reference gaps remain explicit: progressive recharge-invite tiers, invite search/rankings, timed cosmetic multi-rewards, selected compound/PK/chat/share metrics currently require evidence review, alternative check-in box/feather economy, and noncash cosmetic mappings. Card inventory quantities are recorded but do not invent downstream card powers. Reference includes cash/betting referral systems that are excluded; no invented winners or payout records.

Canonical clean-install candidate: backend/task_center_install_v1.sql. Other *_v1 upgrade snapshots record intermediate work and MUST NOT be applied in filename order: some contain older RPC bodies. The exact gated clean installer was installed in a separate empty qualification schema and all eight rollback suites passed. No business task definitions were activated. New draft-only source should remain held until remaining release gates pass.

Original AI asset SHA256: 898aeae64777eb261661fa6a2a50b2fc1526148b52395e4ccab858371dcaaf95, 62,796 bytes. Review provenance: 284 video samples at three-second intervals plus direct key-screen inspection, not frame-by-frame/audio/device verification.

## Latest user addition — configurable room-time gates

User explicitly confirmed EVERY DAY: one hour of server-observed room presence in their own room before Tasks unlock. Reset is midnight Asia/Riyadh. This is a common gate for all new Tasks/evidence/reward claims/invite awards and new Spins; old receipts can still reconcile without another credit. Existing unrelated financial/salary writers are untouched.

Separately, EACH task has an optional additional gate: On/Off, own / another member's / any room, duration in minutes or hours, daily or lifetime. Common and individual conditions both apply when enabled. Founder policy and individual edits are revision checked and audited. Existing approved reward snapshots stay unchanged; current access policy is enforced at claim time. Initial individual gates are Off, preserving the distinct video completion conditions in addition to the required common hour.

The Tasks screen reads the common gate first and avoids all bulk task/RTC/invite reads while locked. It shows real elapsed/required minutes and a Refresh action. Daily-boundary refresh relocks the screen. Individual gates expose their own progress. Eligibility never trusts the phone clock or client completion values. RTC overlap is unioned; stale gaps are excluded. Common gate uses verified room presence (microphone not required); room ownership scope is checked against the room's current owner. Public/unlocked requirements of pre-existing activity metrics are preserved independently.

PASS: 3,599 seconds stays locked, 3,600 unlocks; yesterday and another room do not satisfy today's own-room condition; direct claim and spin calls fail while locked; independent two-hour other-room task remains locked after common own-hour completes; lowering that task time and switching common gate Off work separately; lifetime mode includes earlier days; Founder/ordinary/ACL/stale-write controls hold. Whole exact clean installer plus eight isolated rollback suites passed. Verified payment/gift metrics additionally cover settled credits, money micros vs coins, refunds/chargebacks, unverified/uncredited/old orders, self/reversed gifts and canonical received diamonds.

Mounted actual screen checks pass for confirmed claim/header, double tap, pending lock, account race, close fence and 3,599-second locked state. Owner actual DOM checks cover common/per-task time controls, minute/hour conversion, daily limits, lifetime mode and disabled pagination. A pinned separate test-tool lock is provided; app package/lock stay unchanged. Original locally generated QR independently decoded through libzbar to the exact invite deep link; no phone/WebView navigation claim.

Owner source hosted CI PASS at 9962125c71c35a11bcfcfe9209fed628d1118e35, run 46994032493 (before the additional time-gate edits). New gate source requires its own hosted CI; prior pass is not reused as exact-head evidence. No Tasks production/OTA publication yet.
