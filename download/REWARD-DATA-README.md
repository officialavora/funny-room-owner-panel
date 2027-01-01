# Public reward data on the download/policy page — how it loads

## Symptom fixed by this change
On `https://funnyroom.aquazal.com/funny-room-owner-panel/download/` the reward
sections stayed on "Checking current reward…" / "Current reward could not be
verified." forever.

## Root cause
Each public module in `download/` guards its read with an exact site check
before fetching. Most modules only allowed the old origin
`https://officialavora.github.io`, so on the canonical
`https://funnyroom.aquazal.com` origin (see the canonical link in
`download/index.html`) the read returned `null` immediately and no request was
ever sent. Two modules (`festival-public.mjs`, `optional-contact-public.mjs`)
already allowed the new origin; this change applies the same allow-list to the
remaining reward/policy modules:

- `core-reward-public.mjs` (Welcome, Check-In, Tasks, First Recharge, Spin, Rocket)
- `cp-reward-public.mjs`, `agency-reward-current.mjs`,
  `approved-reward-plans-public.mjs`, `rank-reward-window-public.mjs`,
  `room-family-public.mjs`, `rank-publication-public.mjs`,
  `monthly-recharge-public.mjs`, `sender-cashback-public.mjs`,
  `svip-rewards-public.mjs`, `lucky-policy-public.mjs`

Allowed origins are now the same four everywhere: the GitHub Pages origin, the
canonical aquazal domain, and the two existing `pages.dev` preview origins.
The path check (`/funny-room-owner-panel/download/` or `.../index.html`),
username/password refusal, and all payload validation are unchanged.

## How the data is read (read-only)
- Browser sends a plain `GET` to the existing Supabase REST RPC for that
  section (for example `read_core_reward_public_v1`,
  `read_cp_reward_public_v1`, `load_public_agency_weekly_policy_v1`,
  `read_public_approved_reward_plans_v1`) with the publishable key already in
  the module, `credentials: 'omit'`, `redirect: 'error'`, no-store cache and an
  8-second timeout.
- The response is strictly validated (exact keys, freshness ≤ 60s, state/mode
  enums) before anything renders. Stale, malformed, draft or off states never
  render amounts.
- Nothing is written: no session, no user data, no server change. This PR only
  lets the existing read run on the canonical domain.

## When data still does not arrive
The English/Hindi missing-data message in the core, CP and agency modules is
now "Reward jald aa raha hai — rewards are coming soon." instead of
"could not be verified". Other languages keep their existing translations.

## After merging — verification steps (owner)
1. Open the canonical download page and open a reward section; amounts should
   replace the "Checking…" placeholder within a few seconds.
2. If it still shows the coming-soon message, check the browser console: a
   CORS error means the Supabase project API settings must allow the
   `https://funnyroom.aquazal.com` origin. That is a server-side setting and is
   deliberately not changed by this PR.
3. Hard-refresh once if an old cached module is suspected; module URLs were
   cache-busted to `?v=20270101-reward-origin-fix`.

## Tests
`node --test download/core-reward-public.test.mjs download/cp-reward-public.test.mjs download/agency-reward-current.test.mjs download/approved-reward-plans-public.test.mjs download/reward-origin-fix.test.mjs`
— 31/31 pass, including new regression tests that the aquazal origin reaches
the RPC and unknown origins are still refused before any fetch.
