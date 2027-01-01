# Panel Se Sab Control — A-to-Z Naksha (1 Jan 2027, DRAFT)

Suhail bhai ka order: kiston wala kaam nahi, poora combine. Kal panel kholein
to saara kaam panel se ho. Kai voice companies plugin hon, minute khatm hon to
panel se switch badal kar kaam aage badhe. Baar-baar CI/OTA/Build/APK na lage.

Ye doc + `owner-master-switches.mjs` usi ka draft hai. **Kuch live ON nahi,
main/production/server ko haath nahi.** Panel code padh kar jo mila, wahi likha
hai — dawa nahi, cross-check hai.

## 1. Pehle se panel mein kya hai (code mein mila)

| Control | Panel file | Server raasta | Haalat |
|---|---|---|---|
| Voice company chunna (Agora / Cloudflare / Tencent / ZEGOCLOUD) | `owner-voice-provider-page.mjs`, `owner-voice-panel.mjs`, `provider-registry.mjs` | `owner_load/save_voice_provider_prepare_v1` | Hai — "next company" save hota hai, activate alag |
| Voice ON/OFF + handoff (staging) | `owner-voice-v2-control.mjs` | `owner_read_voice_v2_readiness`, `owner_request_voice_activation_v2`, `owner_request_voice_handoff_v2` | Hai — sirf staging, budget reserve ke saath |
| Production voice | `owner-production-voice-capability.mjs`, `production-zego-room-draft.mjs` | Agora credential stop/resume RPC, Zego mapping draft | Adhoora — production mein sirf Agora broker; Cloudflare/Tencent/ZEGOCLOUD production se jude nahi (code mein saaf likha hai) |
| Feature switches (panel) | `runtime-controls.js` | `owner_load_web_runtime_controls_v3` / `owner_save_web_runtime_control_v3` | Sirf 4 keys: `room_rocket`, `lucky_gifts`, `popular_country_room_counts`, `owner_center_entry` |
| Banner | `banner-workspace.js` | `owner_banner_workspace_list/save_v1` | Hai |
| Gift / rate | `gift-control.js` | `gift_catalog`, `owner_save_gift_v3` | Hai |
| Frame / props / entry | `props-control.js`, `catalogue-owner-controls.mjs` | `owner_load/save_prop(s)_v169` | Hai |
| Event / campaign timing | `campaign-timing-controls.mjs`, `room-event-controls.mjs`, `gift-rank-events.js` | `owner_gift_rank_events_v1`, `owner_save_gift_rank_event_v1` aadi | Hai |
| Host / agency / BD target + salary | `salary-policy.js`, `owner-bd-pk-held-plan.mjs`, agency modules | `owner_host_agency_salary_policy_v1`, `owner_bd_commission_policy_v1` aadi | Hai (kai hisse held/draft) |
| Recharge | `first-recharge-controls.js`, `owner-country-recharge-limit-control.mjs`, `monthly-recharge-fixed-draft.mjs` | alag-alag RPC | Hai, lekin `payments_live` master switch panel se nahi badalta |
| Payout / withdrawal | `owner-withdrawal-route-readiness.mjs`, `owner-withdrawal-destination-route-control.mjs` | `owner_withdrawal_route_readiness_v1` aadi | Hai (readiness/route), master ON/OFF switch nahi |
| Payment company readiness | `owner-payment-provider-readiness.mjs` | `owner_read_payment_provider_readiness_held_v1` | Held — sirf padhna |
| Maintenance / launch | `owner-launch-maintenance.mjs` | `feature_flags`, `owner_save_launch_maintenance_v1` | Hai |
| App visibility (per-ID) | `owner-app-visibility.mjs` | — | Hai |

Sab upar wale module `app.js` se jude mile (import count check kiya).

## 2. Asli gap (yahi build/OTA ki jad hai)

App (`funny-room` `src/runtimeConfig.js`) `feature_flags` table se **17 core
switches** padhta hai: `global_maintenance`, `server_runtime`,
`voice_provider_ready`, `payments_live`, `demo_economy`, `games`, `gifts`,
`lucky_gifts`, `lucky_pocket`, `premium_cosmetics`, `emotion_social`, `reels`,
`audio_rooms`, `audio_pk`, `video_live`, `private_video_calls`, `video_pk`.
Default sab OFF (fallback false).

Panel inmein se sirf `lucky_gifts` badal sakta hai. Baaki 16 ke liye panel par
switch hi nahi — isiliye har ON/OFF par server haath ya build ki naubat.

Doosra gap: app ka voice adapter (app PR #262 draft) sirf Agora token function
`agora-rtc-token` bulata hai; panel se company badalne ki khabar app tak
pahunchane ka raasta (config mein provider naam) abhi design mein nahi tha.

## 3. Is draft mein kya banaya

- `owner-master-switches.mjs` — **wired nahi hai** (app.js/index.html ko haath
  nahi). Ismein:
  - Saare 20 switches ek list mein (app ke 17 + panel ke 4, `lucky_gifts`
    dono mein tha), group ke saath: voice / money / feature / safety.
    Paisa aur live awaaz wale `danger:true` — ON par doosri tasdeeq.
  - Voice company config ka pakka shape:
    `voice_provider_ready.config = {provider, fallback:[order], minuteAlertAt}`.
    Company chune bina voice ON payload banta hi nahi (fail-closed).
  - Server jawab ki sakht jaanch (poori list, har key ek baar, revision) —
    `runtime-controls.js` wali hi sakhti, taaki adhoora jawab edit na khole.
  - Save payload proposed RPC `owner_save_web_runtime_control_v4` ke liye:
    CAS revision + audit reason (8–500) lazmi. Purana v3 (4 keys) waisa hi
    rahega, bane kaam ko haath nahi.
  - `nextProviderSuggestion`: minute khatm hon par fallback order se agli
    company; jo company app build mein bundled nahi, us par `needsBuild:true`
    saaf dikhega — jhooti tasalli nahi.
- `owner-master-switches.test.mjs` — 6 test, sab pass (local node par chalaye).

## 4. Panel se switch badalne par app ko bina build ke kaise pata chalega

1. Panel save → server RPC v4 → `feature_flags` row badli
   (`enabled` / `config` / `updated_at`), audit record ke saath.
2. App pehle se har ~5 minute aur app foreground aane par `feature_flags`
   dobara padhta hai (`runtimeConfig.js`, cache 5 minute). Naya switch agle
   refresh par lag jata hai. **Build/OTA/APK nahi.**
3. Voice company: app room-join ke waqt `voice_provider_ready.config.provider`
   padhe, usi company ka token server broker se le. Minute khatm → panel par
   company badlo → naye join nayi company par; chal raha room purani company
   par khatm ho (handoff staging mein pehle se design hai).
4. **Sach wali shart:** bina build switch tabhi jab us company ka SDK/plugin
   app build mein **pehle se bundled** ho. Nayi company ka native SDK pehli
   baar jodna ek build maangta hai. Isiliye ek hi build mein saari companies
   (Agora + ZEGOCLOUD + Cloudflare/Tencent jahan mumkin) ke plugin pehle se
   rakho — phir switch hamesha panel se, build kabhi nahi. Har SDK app size
   badhata hai, isliye companies gin kar rakho (2–3 kaafi).
5. Secret kabhi panel/app mein nahi: har company ki key sirf server broker
   (Edge Function secrets) mein, token chhoti umar wala.

## 5. Lagane ka order (Suhail bhai ki haan ke baad, ek-ek kadam)

1. Server par `owner_load/save_web_runtime_control_v4` RPC (founder-only, CAS,
   audit) + `feature_flags` mein 20 keys ki rows default OFF. ← server kaam,
   alag approval.
2. Panel mein master switches page `owner-master-switches.mjs` se wire karo
   (staging pehle, phir production).
3. App adapter provider config padhe (app PR #262 ke aage ka kaam) + bundled
   SDKs wala ek build.
4. Production voice broker mein doosri company (Zego mapping draft pehle se
   hai) jodo, do phone par test, phir panel se switch ON.
5. `payments_live` sabse aakhir mein, KYC/payout taiyaar hone par hi.

## 6. Atka hua / dhyaan

- Server RPC v4 abhi hai nahi — ye draft panel taraf taiyaar hai, server kadam
  alag approval maangta hai. Tab tak module wired nahi, kuch live nahi badlega.
- Production mein doosri voice company ka broker abhi juda nahi (sirf Agora +
  Zego mapping draft). Panel switch akela company nahi badal sakta jab tak
  broker + bundled SDK na ho — upar order mein rakha hai.
- Panel repo public hai (GitHub Pages) — is draft mein koi secret value nahi,
  sirf switch ke naam aur design hai.
