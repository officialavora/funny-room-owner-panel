# Task centre reference implementation · 3 December 2026 Riyadh

User scope: review seven task references, deduplicate, integrate app/approved Owner panel/backend, give Owner editable rules/rewards and remove/pause controls, qualify before compatible CI/OTA.

App parent: 797ae17a114f53c46363e912b276df724292c299, tree 2e169deaa342e96023cc7f6dd5b8bc1f8e6da1cb (combined 01–16 review candidate, NOT assumed shipping source). ActivityTaskCenter preimage blob 04706ede968593cc4772a0ee2ed30353224143bc.
Owner parent: 9f09b667285947d87ff688ab2220dbc6eab3a338, tree f8440695122a6841f2471ae56ea53212c3994159.

33 unique task templates are in the Owner repo task-reference-catalogue.json, with source filenames and distinct cadence/milestone semantics. No competitor artwork, IDs, names or fictional winner/withdrawal records copied. Cash-out spins, betting turnover rewards and gambling-linked referral commissions excluded.

Implemented source: additive private task definitions/participations/request receipts; Founder-only edit/publish/pause/archive and proof review; task/user/period uniqueness, request replay/conflict and stale-revision guards; immutable participated terms; fixed points/coins/existing cosmetic canonical delivery; app progress, Claim, proof-text/link submission, task history and legacy campaign information; same account/navigation fencing and existing Pearl styling retained.

Staging only: task_center_v1_staging and task_center_history_v1_staging installed in Funny Room Staging. Transactional tests reproduce draft/replay/conflict/duplicates/stale edits, unsupported automatic metrics, simulated Founder/ordinary/anonymous authorization, exact-once points, history protection, reviewed approval, pause/resume and ACL denial. All fixture users/roles/profiles/rewards/tasks rolled back; task definitions count 0 afterward. This is PostgreSQL execution with simulated JWT identities, not end-user login or two-session concurrency proof. Coins/cosmetics delivery and refund/settlement integration remain NOT QUALIFIED.

Automatic metrics currently qualified in source: check-in, bio, profile, verified email. Other reference tasks use explicit evidence review; they MUST NOT be described as automatically tracked. Pending work: server event metrics for room/mic sessions, gifts/refunds, recharge validity, invites/anti-self-referral and PK; seven-day streak schedules; invite code/link/QR binding and rankings; social template/image upload workflow; original AI artwork and provenance; explicit reward amounts/rules; installed binary/source/runtime/backend/audience qualification; full hosted CI/export, authenticated browser/device acceptance and OTA receipt. No live task definitions, backend deployment, Owner panel merge, native build, Store release or OTA claimed.

Task archive preserves all history. Existing financial/settlement paths, staff access and Root identity are unchanged. No new services, credentials or subscriptions created. Owner still needs to choose reward policy; no reward amounts copied or activated by assumption.
