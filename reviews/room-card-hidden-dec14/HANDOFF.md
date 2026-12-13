# Founder hidden-room preview enforcement — 14 December 2026

Applied migration room_card_hidden_discovery_dec14 independently to both existing Supabase projects. Existing hidden choices were preserved. Shared room_preview_api_v1.members reader now applies the same indexed private.founder_hidden_rooms_v1 exclusion already used by discovery and recommendations. Both public card-preview v1/v2 consume it. No application build or Owner web deployment is required for this existing saved policy to reach its reader.

Before: rollback-only fixture hid an eligible public room and both card API versions still returned it (before1/hidden1/hidden1), on both servers. After: 14 rolled-back checks per server passed (before1/hidden0/hidden0). Covered both API versions, duplicate/empty/null/bounded requests, hide/unhide, unchanged room row, private policy ACL, anonymous and invalid-session denial. Test used transaction-local SQL identity against an existing active session, not a real HTTP sign-in, device or Owner browser test. No real hidden-room choice or fixture data retained.

Exact function-definition guard preceded replacement; original ACL and authenticated-session guard compared unchanged. Current reader MD5 88845da48d2b9da72d88230fd3f8f19a; session guard MD5 7b5ed2dcb41b31a9dfa8ebefa31e1f91; reader ACL postgres/authenticated execute only. Both projects' security/performance/health critical checks complete with no critical issues before/after. No settings, room admission, money, grants, source media, Live login or first phone changed.

Native combined source remains773d8fd84d6b05941266d0e9d4e71a7c29050894. Broader roadmap40/51/56 and remaining feature/device acceptance are not closed by this narrow completion. New hosted CI, APK or OTA is not claimed.
