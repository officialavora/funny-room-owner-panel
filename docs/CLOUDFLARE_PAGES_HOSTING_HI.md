# Panel Hosting Badalna — Cloudflare Pages (Free) Guide

Suhail bhai ke liye, button-by-button, Roman Hindi mein.
Tareekh: 2027-01-01. Haalat: **sirf taiyari hai, abhi kuch live nahi badla.**

## Pehle ye samajh lo — kyun aur kis order mein

- Panel ka repo `officialavora/funny-room-owner-panel` abhi **public** hai aur
  GitHub Pages (main branch, root folder, Jekyll) par chalta hai.
- Free plan par repo **private karte hi GitHub Pages band ho jayega** — panel
  ruk jayega. Is liye pehle dusri hosting taiyar + test, **phir** private.
- Cloudflare Pages free plan private repo se bhi panel chala sakta hai.
  Card/payment nahi chahiye. Free limit: mahine ke 500 builds, static files
  ki bandwidth unlimited — panel ke liye kaafi se zyada hai.
- `funnyroom.aquazal.com` **alag website hai** — use is kaam mein bilkul nahi
  chhedna. Uske purane Google/Cloudflare account ki permission abhi atki hai,
  is liye domain wala step is guide mein **aakhir mein, alag se** hai.

### Order (yehi order rahega, ulta nahi)

1. **Pehle** Cloudflare Pages par panel lagao aur `pages.dev` wale pate par
   achhe se test karo. Purana GitHub Pages saath-saath chalta rahega.
2. **Phir**, test pass ho aur Suhail bhai ki haan mile, tab repo private karo.
3. **Phir** keys/passwords rotate (badlo) — kyunki repo kabhi public raha hai.

### Laal line (kabhi nahi todni)

- Account hamesha **Suhail bhai ke naam aur unke email** par bane.
- Password aur OTP **sirf Suhail bhai khud type karenge** — kisi ko batana
  nahi, chat mein likhna nahi, Muse ko bhi nahi.
- Kahin card ya payment maange to **wahin ruk jao** — free plan mein nahi
  maangna chahiye. Screenshot lekar pehle poochho.
- Repo ko seedha private **mat** karo jab tak Phase 1 ka test pass na ho.

---

## Phase 0 — Shuru karne se pehle checklist

- [ ] Suhail bhai ka apna email khula ho (jis par Cloudflare account banega).
- [ ] GitHub login `officialavora` ka password Suhail bhai ke paas ho.
- [ ] Phone paas ho — OTP/verification ke liye.
- [ ] Ye guide khuli ho, aur har screen par button ka naam milakar dabao.
  Cloudflare kabhi-kabhi button ke naam thode badal deta hai — jahan do naam
  likhe hain, jo dikhe wahi dabana hai.

## Phase 1 — Cloudflare Pages par panel lagana (test hosting)

### 1.1 Cloudflare account banana (Suhail bhai ke naam)

1. Browser mein `dash.cloudflare.com` kholo.
2. **Sign up** dabao.
3. Suhail bhai ka **apna email** likho, naya mazboot password **khud** banao
   aur likho. Password kahin chat mein mat bhejo.
4. **Create Account** dabao.
5. Email par aaya verification link kholo / code daalo — **Verify** karo.
6. Agar "Add a domain / Add a site" wali screen aaye to **Skip** / "I'll do
   this later" dabao. Abhi koi domain nahi jodna hai.
7. Agar plan chunne ko kahe to **Free** chuno. Card maange to ruk jao
   (upar laal line dekho).

### 1.2 Pages project banana aur GitHub jodna

1. Left side menu mein **Workers & Pages** dabao.
2. **Create** (ya **Create application**) dabao.
3. **Pages** wala tab/hissa chuno, phir **Connect to Git** (ya **Import an
   existing Git repository**) dabao.
4. **GitHub** chuno → **Connect GitHub** dabao.
5. GitHub login screen aayegi — Suhail bhai **khud** apna GitHub password
   daalein. OTP aaye to woh bhi khud daalein.
6. GitHub poochhega Cloudflare ko kaun se repo dikhaye jayein:
   **Only select repositories** chuno → list mein sirf
   `funny-room-owner-panel` tick karo. Baaki repo **mat** do.
7. **Install & Authorize** dabao.
8. Wapas Cloudflare par repo list mein `funny-room-owner-panel` chuno →
   **Begin setup** dabao.

### 1.3 Build settings — ye exact bhharna hai

| Khana (field) | Kya likhna hai |
|---|---|
| Project name | `funny-room-owner-panel` |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `bash scripts/cloudflare-pages-build.sh` |
| Build output directory | `dist` |
| Root directory | khaali chhodo |

> **Sabse zaroori baat:** Build output directory mein root (`/`) **kabhi mat**
> rakhna. Repo ke root mein `backend/`, `supabase/`, `docs/`, `reviews/`,
> `tests/` aur handoff files bhi hain — abhi GitHub Pages ka Jekyll
> (`_config.yml`) inhe public hone se rokta hai. Cloudflare par root seedha
> lagaya to ye sab public ho jayega. Upar wali build script sirf wahi files
> `dist/` mein copy karti hai jo abhi public hain, aur galti ho to build
> khud rok deti hai.

9. **Save and Deploy** dabao.
10. Deploy khatm hone par pata milega:
    `https://funny-room-owner-panel.pages.dev` (naam thoda alag bhi ho sakta
    hai — jo screen par dikhe wahi sahi hai).

### 1.4 Test — ye sab pass hona chahiye (private karne se pehle)

`pages.dev` wale pate par ye check karo, phone aur computer dono par:

- [ ] Panel ka login page khulta hai, design sahi dikhta hai.
- [ ] **Staging panel** wale link se login karke andar ja sakte ho.
- [ ] Live panel login bhi kaam karta hai (sirf dekhna hai, koi setting
      nahi badalni).
- [ ] Download/legal page khulta hai (`/download/` wala hissa).
- [ ] Ye pate **nahi** khulne chahiye (404 / Not Found aana chahiye):
      `/AGENTS.md`, `/docs/`, `/backend/`, koi bhi `.test.mjs` file.
      Agar inmein se kuch khul jaye to **turant ruk jao** aur batao —
      private wala step bilkul nahi karna.
- [ ] Purana GitHub Pages wala panel abhi bhi chalu hai (woh band nahi hua).

Ek baat dhyaan rahe: Cloudflare har branch ka preview pata bhi banata hai.
Preview pata public hota hai, lekin panel ke andar ki suraksha server/login
par hai — bina login andar kuch nahi khulta. Phir bhi preview pata aage
baantna nahi hai.

**Phase 1 pass = upar sab tick.** Tabhi Phase 2 ki baat hogi, Suhail bhai ki
haan ke saath.

## Phase 2 — Repo private karna (sirf test pass + haan ke baad)

1. GitHub par `officialavora/funny-room-owner-panel` kholo.
2. **Settings** dabao (repo ke upar wali patti mein).
3. **General** page par sabse neeche **Danger Zone** tak jao.
4. **Change repository visibility** ke saamne **Change visibility** dabao →
   **Make private** chuno.
5. GitHub chetaavni dega ki GitHub Pages band ho jayega — ye expected hai,
   kyunki panel ab Cloudflare par hai. Repo ka naam type karke confirm karo
   (Suhail bhai khud karein).
6. Turant baad Cloudflare par jao: **Workers & Pages** → project →
   **Deployments** → sabse upar wale deployment par **Retry deployment**
   (ya ek chhota sa naya commit) — taaki pakka ho jaye ki private repo se
   bhi Cloudflare panel bana sakta hai.
7. `pages.dev` wala pata dobara kholkar Phase 1.4 wala test phir karo.

Agar kuch gadbad ho: repo wapas public karne se GitHub Pages phir chalu ho
sakta hai — ghabrana nahi, pehle batao, phir kadam uthao.

## Phase 3 — Keys aur passwords rotate karna (private ke baad)

Repo kabhi public raha hai, is liye jo cheez kabhi galti se public gayi ho
use badalna hi surakshit hai. **Koi key/password ki value is guide ya chat
mein kabhi nahi likhni.** Har badlav ke baad panel test karo, ek-ek karke:

1. Panel login ka password badlo.
2. GitHub account: password badlo + **two-factor authentication (2FA)** on
   karo (Settings → Password and authentication).
3. Cloudflare account: password + 2FA on karo (My Profile → Authentication).
4. Server/database ki woh keys jo kabhi public hui hon, unhe unke dashboard
   se rotate karo. Dhyaan: browser mein jaane wali publishable/anon key
   badalne par panel/app mein nayi key daalni padegi — ye kaam Muse ke saath
   milkar, pehle samjhakar, alag approval se hoga. Service-role jaisi
   khufiya key browser mein kabhi honi hi nahi chahiye; agar kabhi public
   hui ho to use sabse pehle rotate karo.
5. Purane tokens/sessions jahan "revoke/sign out everywhere" ka button ho,
   woh dabao.

## Domain wala hissa — abhi nahi, permission ke baad

- `funnyroom.aquazal.com` website hai, panel nahi — use panel se mat jodo.
- Panel ke liye alag subdomain socha jayega (jaise `panel.` wala), lekin
  `aquazal.com` ke purane account ki permission atki hai, is liye ye step
  abhi **band** hai. Tab tak `pages.dev` wala pata hi chalega — koi kharcha
  nahi, koi rukawat nahi.
- Jab permission mil jaye, order ye hoga: pehle Cloudflare Pages project →
  **Custom domains** → **Set up a custom domain** mein subdomain daalo,
  **phir** DNS mein CNAME record banao jo `funny-room-owner-panel.pages.dev`
  ki taraf ishara kare. Ulta order karne se error (522) aata hai.

## Agar kuch atke

| Dikkat | Kya karna hai |
|---|---|
| Card/payment maange | Ruk jao, screenshot lo, pehle poochho. Free plan mein nahi maangna chahiye. |
| Button ka naam guide se alag dikhe | Screen ka screenshot bhejkar poochho — andaze se mat dabao. |
| Deploy fail ho | **Deployments** mein fail wale par dabakar error ka screenshot lo. Build command/output dobara milao (Phase 1.3). |
| `pages.dev` par purani file dikhe | Thodi der ruko, phir refresh karo; phir bhi ho to batao. |
| Private karne ke baad panel na khule | Phase 2 step 6–7 dobara; na ho to repo wapas public karke batao. |

## Haalat ka record

- 2027-01-01: Ye guide aur `scripts/cloudflare-pages-build.sh` taiyar kiye
  gaye (draft PR se, main par kuch nahi badla). Cloudflare account abhi nahi
  bana, repo abhi public hai, domain permission atki hai.
- Aage jo bhi ho, yahin tareekh ke saath likha jayega — purani line mitayi
  nahi jayegi.
