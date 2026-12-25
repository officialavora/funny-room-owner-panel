import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { androidInviteInstall, inviteFromQuery, legacyInviteDestination, mountInvite } from './invite/invite.mjs';

import { enhancePolicyToggle, inviteRouteVisible, policyCloseDestination, policyDocumentHref, policyRouteVisible, selectedPolicySection, visiblePolicyScrollSection } from './policy-hub.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const html = read('./index.html');
const css = read('./landing.css');
const legalCss = read('./styles.css');
const contacts = read('./optional-contact-public.mjs');
const block=(selector)=>[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m=>m[1].trim().split(',').map(x=>x.trim()).includes(selector)).map(m=>m[2]).join(';');
const nav=()=>html.match(/<nav class="policy-role-nav"[\s\S]*?<\/nav>/)?.[0];
const tabs=()=>nav().match(/<div class="policy-role-tabs"[^>]*>[\s\S]*?<\/div>/)?.[0];
const categories=()=>nav().match(/<div id="policy-rewards"[^>]*>[\s\S]*?<\/div>/)?.[0];
const section=id=>html.match(new RegExp('<section class="[^"]*" id="policy-'+id+'"[\\s\\S]*?<\\/section>'))?.[0];
const entry = 'https://officialavora.github.io/funny-room-owner-panel/download/#invite';
const canonical = 'https://officialavora.github.io/funny-room-owner-panel/download/';
const officialCanonical='https://funnyroom.aquazal.com/funny-room-owner-panel/download/';
const play = 'https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom';
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);

test('exactly four cards in visual and document order; responsive grid remains bounded',()=>{
 assert.deepEqual([...html.matchAll(/<article class="platform-card[^"]*"[^>]*aria-labelledby="([^"]+)"/g)].map(m=>m[1]),['android-title','ios-title','invite-card-title','policies-card-title']);
 assert.match(html, /id="invite-card-title"><a[^>]*>Your Invite<\/a><\/h3>/);
 assert.match(block('.platform-grid'),/display:\s*grid;\s*grid-template-columns:\s*repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\s*\(max-width:\s*340px\)\s*\{\s*\.platform-grid\s*\{\s*grid-template-columns:\s*minmax\(0,1fr\)/);
 assert.doesNotMatch(css,/\.ios-card\s*\{[^}]*order\s*:/);
});
test('official store, truthful iPhone availability and approved optional contact placeholders',()=>{
 assert.ok(html.includes('id="android-download" href="'+play+'"'));
 assert.match(html,/iPhone version is not available yet/);
 assert.match(html,/<link rel="canonical" href="https:\/\/funnyroom\.aquazal\.com\/funny-room-owner-panel\/download\/">/);
 assert.doesNotMatch(html,/mailto:|https:\/\/t\.me\//);
 const header=html.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0];
 assert.match(header,/FUNNY ROOM[\s\S]*id="optional-support-links" hidden/);
 assert.match(contacts,/p_surface:'website'/);
 assert.match(contacts,/validateContactProjection\(await r\.json\(\),\{environment:'production',surface:'website'\}\)/);
});
test('same-page destinations resolve without changing the query or breaking direct invite entry', () => {
  assert.equal(new URL('#invite', entry).href, entry);
  assert.equal(new URL('#policies', entry).href, canonical + '#policies');
  assert.equal(new URL('#invite', canonical + '?ref=ABCDEF1234').href, canonical + '?ref=ABCDEF1234#invite');
  assert.equal(new Set(ids).size, ids.length);
  for (const [,target] of html.matchAll(/ href="#([^"]+)"/g)) assert.ok(ids.includes(target), target);
  assert.match(html, /<a id="open-app" hidden>/);
});
test('six documents remain reachable in all thirteen published legal languages and role status is informational',()=>{
 const languages=['en','hi','ar','ur','bn','fr','ru','es','pt','zh','ja','id','tr'];
 for(const slug of ['privacy','terms','community','child-safety','delete-account','complaints']){
  assert.ok(html.includes('href="./policies/'+slug+'/"'));
  const doc=read('./policies/'+slug+'/index.html');
  for(const language of languages){
   const path='./policies/'+(language==='en'?'':language+'/')+slug+'/';
   assert.ok(doc.includes('lang="'+language+'" href="'+canonical+path.slice(2)+'"'),language+':'+slug);
   assert.match(read(path+'index.html'),new RegExp('<html lang="'+language+'" dir="'+(['ar','ur'].includes(language)?'rtl':'ltr')+'">'));
   assert.equal(policyDocumentHref(language,slug),path);
  }
 }
 assert.doesNotMatch(html,/No separate role guidance is published in this directory|Separate public policy not available here/);
 assert.doesNotMatch(html,/id="policy-(?:cd|cs-leader|cs|event-manager)(?:-title)?"|href="#policy-(?:cd|cs-leader|cs|event-manager)"|>(?:CD|CS Leader|CS|Event Manager)</);
 assert.match(tabs(),/href="#policy-agency"[^>]*>Agency<\/a>/);
 assert.match(html,/id="policy-agency-title">Agency Policy<\/h3>/);
 assert.doesNotMatch(html,/Agency \/ Agent/);
});
test('valid invite opens the production deep link; generic and duplicate references never generate a link', async () => {
  assert.equal(inviteFromQuery(''), '');
  assert.equal(inviteFromQuery('?ref=abcdef1234&ref=abcdef1234'), '');
  assert.equal(legacyInviteDestination('?ref=abcdef1234'), '../?ref=ABCDEF1234#invite');
  const nodes = Object.fromEntries(['invite-code','code-row','open-app','copy-status','code-note','copy-code'].map(id=>[id,{hidden:true,dataset:{},addEventListener(_type, fn){this.click=fn;}}]));
  const doc={documentElement:{dataset:{}},getElementById:id=>nodes[id]};
  const clipboard={async writeText(code){assert.equal(code,'ABCDEF1234');}};
  assert.equal(mountInvite(doc,new URL(entry),clipboard),false);
  assert.equal(nodes['open-app'].hidden,true);
  assert.equal(mountInvite(doc,new URL(canonical+'?ref=abcdef1234#invite'),clipboard),true);
  assert.equal(nodes['open-app'].href,'funnyroom://invite?ref=ABCDEF1234');
  assert.equal(nodes['invite-code'].textContent,'ABCDEF1234');
  await nodes['copy-code'].click();
  assert.equal(nodes['copy-status'].textContent,'Invite code copied.');
});

test('sticky policy anchors, role labels, banner and default selection',()=>{
 const keys=['rewards','host','agency','bd','bdm','admin','super-admin','coin-seller','tips','all'].map(x=>'#policy-'+x);
 assert.deepEqual([...tabs().matchAll(/href="(#[^"]+)"/g)].map(x=>x[1]),keys);
 assert.equal((tabs().match(/aria-expanded="false"/g)||[]).length,keys.length);
 assert.match(html,/id="policy-title">Policy directory</);
 assert.equal((html.match(/class="policy-banner(?: |")/g)||[]).length,1);
 assert.match(block('.policy-role-tabs'),/position:\s*sticky;[^}]*overflow-x:\s*auto/);
 for(const retired of ['#policy-cd','#policy-cs-leader','#policy-cs','#policy-event-manager']){
  assert.equal(policyRouteVisible(retired,keys),true);
  assert.equal(selectedPolicySection(retired,keys),'#policy-app-rules');
 }
 assert.equal(selectedPolicySection('#invite',keys),'#policy-app-rules');
 assert.equal(policyDocumentHref('hi','privacy'),'./policies/hi/privacy/');
 assert.equal(policyDocumentHref('ar','delete-account'),'./policies/ar/delete-account/');
 assert.equal(policyDocumentHref('en','privacy'),'./policies/privacy/');
 assert.equal(policyDocumentHref('ne','privacy'),'./policies/privacy/');
 assert.equal(policyDocumentHref('en','../evil'),null);
});
test('main banner is a named Rewards link; optional email remains footer-only',()=>{
 assert.match(html,/<a class="policy-banner main-policy-banner" href="#policy-rewards" aria-label="Funny Room Policies" data-policy-toggle aria-controls="policies">/);
 assert.match(html,/<strong>Funny Room Policies<\/strong>/);
 assert.match(block('.policy-share-row'),/display:\s*grid;\s*grid-template-columns:\s*minmax\(0,1fr\) minmax\(116px,154px\)/);
 assert.match(block('.policy-banner'),/min-height:\s*152px/);
 const footer=html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];assert.ok(footer);
 assert.match(footer,/id="optional-email-links" hidden/);
 assert.equal((html.match(/id="optional-email-links"/g)||[]).length,1);
 assert.doesNotMatch(html,/mailto:|>officialavora7@gmail\.com\s*</);
 assert.match(contacts,/const target=c\.kind==='email'\?footer:header/);
 assert.match(contacts,/header\.hidden=true;footer\.hidden=true/);
 assert.match(contacts,/Date\.now\(\)>current\.expiresAt/);
 assert.match(section('app-rules'),/data-policy-slug="complaints" href="\.\/policies\/complaints\/">Support &amp; Complaints/);
 const fallback=html.match(/<nav class="site-legal-access" data-site-withheld[^>]*>[\s\S]*?<\/nav>/)?.[0];assert.ok(fallback);
 assert.equal((section('app-rules').match(/data-policy-slug="complaints"/g)||[]).length,1);
 assert.match(fallback,/href="\.\/policies\/complaints\/" data-policy-slug="complaints"/);
 assert.equal((fallback.match(/data-policy-slug="complaints"/g)||[]).length,1);
 assert.equal((html.match(/data-policy-slug="complaints"/g)||[]).length,2);
 const visibility=read('./public-site-visibility.css');assert.match(visibility,/\[data-site-withheld\]\{display:none!important\}/);assert.match(visibility,/html\[data-site-checking\] main\{visibility:hidden\}/);assert.match(visibility,/html\[data-site-checking\] \.site-legal-access\{display:block!important\}/);
});
test('landing and Invite exclude directory; canonical and deep role links reveal it',()=>{
 const sections=['#policy-host','#policy-coin-seller'];
 for(const x of ['','#invite','#download','#policy-missing'])assert.equal(policyRouteVisible(x,sections),false);
 for(const x of ['#policies',...sections])assert.equal(policyRouteVisible(x,sections),true);
 assert.match(block('#policies'),/display:\s*none/);
 for(const selector of ['#policies:target','#policies.is-policy-route','#policies:has(.policy-topic:target)'])assert.match(block(selector),/display:\s*grid/);
 const footer=html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
 assert.match(footer,/class="footer-brand">FUNNY ROOM<span>Room for a little more fun\.<\/span><\/div>\s*<span id="optional-email-links" hidden><\/span>/);
 assert.doesNotMatch(footer,/Share|Policies/);
});
test('direct invite lands on the left card beside Policies; old chapter and Share are gone',()=>{
 assert.match(html, /<article class="platform-card action-card" id="invite" aria-labelledby="invite-card-title"/);
 assert.match(html, /<section class="invite-section" id="invite-details" aria-labelledby="invite-title"/);
 assert.match(block('#invite-details'),/display:\s*none/);
 assert.match(block('main:has(#invite:target) #invite-details'),/display:\s*block/);
 assert.doesNotMatch(html, /Share Funny Room|id="share-download"|OFFICIAL WEBSITE · AVORA DIGITAL|FUNNY ROOM · AVORA DIGITAL|FUNNY ROOM · INVITE FRIENDS/);
 assert.equal(inviteRouteVisible(new URL(entry)),true);
 assert.equal(inviteRouteVisible(new URL(canonical+'?ref=ABCDEF1234')),true);
 assert.equal(inviteRouteVisible(new URL(canonical+'?room=1234')),true);
 assert.equal(inviteRouteVisible(new URL(canonical+'?room=1234&ref=ABCDEF1234')),false);
 for(const x of ['','#policies','?ref=bad','?ref=ABCDEF1234#policies'])assert.equal(inviteRouteVisible(new URL(canonical+x)),false);
});

test('same control opens and closes while deep links, browser history and ref stay intact',()=>{
 const events=new Map(),keyboard=new Map(),calls=[];
 let route='#invite',ref='?ref=ABCDEF1234',history=['#invite'],at=0;
 const readRoute=()=>events.get('hashchange')?.();
 const l={get search(){return ref;},get hash(){return route;},set hash(v){route=v;history=history.slice(0,at+1);history.push(v);at++;readRoute();}};
 const win={location:l,addEventListener:(name,fn)=>events.set(name,fn),requestAnimationFrame:fn=>fn()};
 const doc={getElementById:id=>id==='policy-close'?close:inviteClose,querySelectorAll:sel=>sel==='[data-policy-toggle]'?[banner,toggle]:[invite],addEventListener:(name,fn)=>keyboard.set(name,fn)};
 const button=(name,href)=>{const hs=new Map(),attrs={};return{attrs,hidden:true,setAttribute(k,v){attrs[k]=v;},addEventListener:(k,v)=>hs.set(k,v),focus:()=>calls.push(name),click(){const e={button:0,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};hs.get('click')?.(e);if(href&&!e.defaultPrevented)l.hash=href;},space(){hs.get('keydown')({key:' ',preventDefault(){}});}};};
 const banner=button('banner','#policy-rewards'),toggle=button('toggle','#policy-rewards'),close=button('close'),invite=button('invite','#invite'),inviteClose=button('inviteClose');
 enhancePolicyToggle({doc,win,sections:['#policy-host','#policy-rewards'],onRoute:()=>{}});
 assert.equal(close.hidden,false);assert.equal(toggle.attrs['aria-expanded'],'false');
 toggle.click();assert.equal(route,'#policy-rewards');assert.equal(banner.attrs['aria-expanded'],'true');
 toggle.click();assert.equal(route,'#invite');assert.equal(toggle.attrs['aria-expanded'],'false');assert.equal(calls.at(-1),'toggle');assert.equal(l.search,ref);
 route=history[--at];readRoute();assert.equal(toggle.attrs['aria-expanded'],'true');
 route=history[++at];readRoute();assert.equal(toggle.attrs['aria-expanded'],'false');
 l.hash='#policy-host';assert.equal(toggle.attrs['aria-expanded'],'true');
 keyboard.get('keydown')({key:'Escape',target:{closest:()=>null},preventDefault(){}});
 assert.equal(route,'#invite');
 toggle.space();assert.equal(route,'#policy-rewards');
 close.click();assert.equal(route,'#invite');
 assert.equal(invite.attrs['aria-expanded'],'true');
 invite.click();assert.equal(route,'#download');assert.equal(invite.attrs['aria-expanded'],'false');assert.equal(calls.at(-1),'invite');assert.equal(l.search,ref);
 invite.click();assert.equal(route,'#invite');assert.equal(invite.attrs['aria-expanded'],'true');
 toggle.click();assert.equal(route,'#policy-rewards');assert.equal(invite.attrs['aria-expanded'],'false');
 toggle.click();assert.equal(route,'#invite');
 inviteClose.click();assert.equal(route,'#download');assert.equal(invite.attrs['aria-expanded'],'false');
 l.hash='';assert.equal(invite.attrs['aria-expanded'],'true');
 inviteClose.click();assert.equal(route,'#download');assert.equal(invite.attrs['aria-expanded'],'false');
 assert.equal(policyCloseDestination(null,''),'#download');
 assert.equal(policyCloseDestination(null,ref),'#invite');
 assert.match(html,/<button class="policy-close" id="policy-close"[^>]*aria-label="Close policies" hidden>×<\/button>/);
});

test('official app logo is shared by left header, native browser icon and social metadata', () => {
  const social = new URL('./funny-room-icon.png', officialCanonical).href;
  assert.ok(html.includes(`property="og:image" content="${social}"`));
  assert.ok(html.includes(`name="twitter:image" content="${social}"`));
  assert.match(html, /rel="icon" type="image\/png" sizes="1024x1024" href="\.\/funny-room-icon\.png"/);
  assert.match(html, /class="brand"[^>]*>\s*<img class="brand-icon" src="\.\/funny-room-icon\.png" width="34" height="34" alt="">\s*<span>FUNNY ROOM<\/span>/);
  const logo = readFileSync(new URL('./funny-room-icon.png', import.meta.url));
  assert.deepEqual([...logo.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(logo.subarray(12, 16).toString(), 'IHDR');
  assert.equal(logo.readUInt32BE(16), 1024);
  assert.equal(logo.readUInt32BE(20), 1024);
});

test('download heading replaces middle promotion while approved top banner stays',()=>{
 assert.doesNotMatch(html,/class="hero"|class="app-tile"|id="page-title"|A LITTLE MORE FUN|Find your download|Make room<br>|GET FUNNY ROOM/);
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.match(html,/<h1 class="download-title" id="download-title">Get Funny Room<\/h1>/);
 assert.match(html,/class="policy-banner main-policy-banner"/);
 assert.match(html,/<p class="download-heading-caption">Download, invite &amp; policies\.<\/p>/);
 assert.doesNotMatch(html,/id="device-note"/);
 assert.match(block('.download-title'),/font-size:\s*clamp\(24px,4vw,34px\)/);
 assert.match(block('.download-heading'),/flex-direction:\s*column/);
});
test('verified policy summaries and Tips preserve original links without promising payouts',()=>{
 const mounts={host:'host-instant-public',agency:'public-pay-agency',bd:'public-pay-bd'};
 for(const [id,mount] of Object.entries(mounts)){assert.ok(section(id),id);assert.match(section(id),new RegExp('id="'+mount+'"'));assert.doesNotMatch(section(id),/data-policy-slug="complaints"/);}
 for(const id of ['admin','super-admin','coin-seller','tips']){assert.ok(section(id));assert.match(section(id),/class="policy-copy">[^<]{25,}/);assert.doesNotMatch(section(id),/data-policy-slug="complaints"/);}
 assert.match(section('bdm'),/BDM payouts are not active/);
 assert.match(section('bdm'),/New joiner policy \(planned\)/);
 assert.equal((html.match(/<select id="policy-language"/g)||[]).length,1);
 assert.match(html,/selector changes the language of this page and linked policy documents/);
 assert.doesNotMatch(html,/guaranteed (?:payout|payment)/i);
 assert.match(section('coin-seller'),/neither promises cash redemption/);
 assert.match(section('tips'),/Merchant USD → Coins: currently unavailable; minimum \$10 and no fee when enabled\. Official \(Company\) USD withdrawal: currently unavailable; minimum \$100 and a 5% fee when enabled\. Request times are set by the Owner\./);
 assert.doesNotMatch(section('tips'),/one request per calendar month|twice a month|requests open daily/i);
});
test('Rewards first category; all current 22 routes and former room/follow links remain valid',()=>{
 assert.match(tabs(),/^<div[^>]*>\s*<a href="#policy-rewards"[^>]*data-policy-kind="rewards">Rewards<\/a>/);
 assert.doesNotMatch(tabs(),/href="#policy-room-rewards"/);
 assert.match(html,/id="policy-room-rewards"[\s\S]*?id="rank-detail-room_weekly"/);
 const subRoutes=[...categories().matchAll(/href="(#[^"]+)"/g)].map(x=>x[1]);
 const expected=['room-rewards','reward-welcome','reward-check-in','reward-tasks','reward-gifts','reward-cashback','reward-lucky-gift','reward-svip','reward-recharge','reward-invite','reward-birthday','reward-ranking','reward-spin','reward-rocket','reward-weekly-star','reward-family','reward-cp','reward-agency','reward-bd','reward-pk','reward-game','reward-festival'].map(x=>'#policy-'+x);
 assert.deepEqual(subRoutes,expected);
 assert.equal((categories().match(/aria-expanded="false"/g)||[]).length,expected.length);
 assert.match(categories(),/id="festival-reward-tab" data-site-withheld/);
 assert.match(block('.policy-reward-types'),/display:\s*none/);
 assert.match(block('.policy-reward-types.is-rewards-route'),/display:\s*flex/);
 assert.match(block('#policies:has(.reward-room-entry:target) .policy-reward-types'),/display:\s*flex/);
 assert.doesNotMatch(categories(),/Enabled|Active|guaranteed/i);
 for(const route of subRoutes){assert.equal(policyRouteVisible(route,['#policy-rewards']),true);assert.equal(selectedPolicySection(route,['#policy-rewards']),'#policy-rewards');assert.ok(ids.includes(route.slice(1)));}
 assert.equal(policyRouteVisible('#policy-reward-unknown',['#policy-rewards']),false);
 assert.equal(policyRouteVisible('#policy-room-rewards',['#policy-host']),false);
 assert.equal(policyRouteVisible('#policy-reward-follow',['#policy-rewards']),true);
 assert.match(read('./policy-hub.mjs'),/if\(hash==='#policy-reward-follow'\)[\s\S]*?location\.replace\('#policy-reward-tasks'\)/);
});
test('policy scrollspy ignores hidden Rewards geometry until a Rewards route opens', () => {
 const item=(top,rendered=true)=>({getClientRects:()=>rendered?[{top}]:[],getBoundingClientRect:()=>({top})});
 const rules=['#policy-app-rules',item(-12)],host=['#policy-host',item(120)];
 const hidden=['#policy-rewards',item(0,false)],rendered=['#policy-rewards',item(10)];
 assert.equal(visiblePolicyScrollSection([rules,host,hidden],62,'#policies'),'#policy-app-rules');
 assert.equal(visiblePolicyScrollSection([rules,host,rendered],62,'#policies'),'#policy-app-rules');
 assert.equal(visiblePolicyScrollSection([rules,host,rendered],62,'#policy-room-rewards'),'#policy-rewards');
 assert.equal(visiblePolicyScrollSection([rules,host,rendered],62,'#policy-rewards'),'#policy-rewards');
 assert.equal(visiblePolicyScrollSection([['#policy-host',item(-5)],hidden],62,'#policy-host'),'#policy-host');
 assert.equal(visiblePolicyScrollSection([host,hidden],62,'#policies'),null);
});


test('App Rules six documents and responsive grid; language/country/quick link controls above directory',()=>{
 const rules=section('app-rules');assert.ok(rules);
 assert.match(rules,/id="policy-app-rules-title">App Rules<\/h3>/);
 assert.doesNotMatch(rules,/id="policy-language"/);
 const controls=html.match(/<div class="policy-intro-grid">[\s\S]*?<a class="policy-quick-link" data-policy-quick-link[^>]*>/)?.[0];assert.ok(controls);
 assert.ok(controls.indexOf('id="policy-title"')<controls.indexOf('id="country-currency-toggle"'));
 assert.ok(controls.indexOf('id="country-currency-toggle"')<controls.indexOf('id="policy-language"'));
 assert.ok(controls.indexOf('id="policy-language"')<controls.indexOf('data-policy-quick-link'));
 assert.match(controls,/href="#policy-app-rules"/);
 assert.deepEqual([...rules.matchAll(/data-policy-slug="([^"]+)"/g)].map(x=>x[1]),['privacy','terms','community','child-safety','delete-account','complaints']);
 assert.match(rules,/class="policy-links policy-document-grid"/);
 assert.match(block('.policy-document-grid'),/display:\s*grid;\s*grid-template-columns:\s*repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(block('#policies .policy-document-grid'),/grid-template-columns:\s*1fr/);
 assert.match(block('#policies > .policy-topic'),/display:\s*none/);
 assert.match(block('#policies > .policy-topic.is-selected-policy'),/display:\s*block/);
});
test('landing headings and policy buttons use darker, bold readable typography',()=>{
 assert.match(block('.download-title'),/font-weight:\s*800/);
 assert.match(block('.platform-identity h3'),/font-weight:\s*800/);
 assert.match(css,/--ink:\s*#15121e/);
 assert.match(block('#policies .policy-role-nav a'),/font-size:\s*15px;\s*font-weight:\s*750/);
 assert.match(block('#policies .policy-role-nav a:not([aria-current="location"])'),/color:\s*var\(--ink\)/);
});
test('role headings and body text stay large and strong',()=>{
 assert.match(block('.policy-group-title'),/font-size:\s*clamp\(22px,3vw,28px\);\s*font-weight:\s*800/);
 assert.match(block('#policies .policy-copy'),/font-size:\s*16\.5px;\s*font-weight:\s*550;\s*color:\s*var\(--ink\)/);
});
test('landing uses an actual local Google Play badge and truthful accessible action icons',()=>{
 assert.match(html,/<img src="\.\/assets\/google-play-badge-en\.png" width="646" height="250" alt="Get it on Google Play">/);
 const badge=readFileSync(new URL('./assets/google-play-badge-en.png',import.meta.url));
 assert.equal(badge.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.match(html,/<div class="ios-notice store-action"><svg aria-hidden="true"[\s\S]*?iPhone version is not available yet/);
 for(const key of ['ios','invite','policies'])assert.match(html,new RegExp('class="store-mark store-mark-'+key+'"'));
 assert.match(block('.store-mark'),/display:\s*block;\s*width:\s*25px/);
 assert.doesNotMatch(html,/https:\/\/apps\.apple\.com|Download on the App Store/);
 for(const action of ['invite','policies'])assert.match(html,new RegExp('class="download-button action-button store-action" href="#'+(action==='policies'?'policy-rewards':action)+'"[^>]*><svg aria-hidden="true"'));
});

test('fine policy and reward text is darker; landing styles remain isolated from legal documents',()=>{
 assert.match(block('#policies .policy-copy'),/font-size:\s*16\.5px;\s*font-weight:\s*550;\s*color:\s*var\(--ink\)/);
 assert.match(block('.reward-room-entry > h4'),/font-size:\s*clamp\(22px,3vw,28px\);\s*font-weight:\s*800/);
 assert.match(block('#policies .policy-reward-types a'),/font-size:\s*15px;\s*font-weight:\s*750/);
 assert.match(block('#policies .policy-intro-label'),/color:\s*var\(--muted\);\s*font-size:\s*14\.5px;\s*font-weight:\s*550/);
 assert.match(html,/href="\.\/landing\.css\?/);
 assert.match(read('./policies/privacy/index.html'),/href="\.\.\/\.\.\/styles\.css\?/);
 assert.doesNotMatch(legalCss,/#policies\s+\.policy-copy/);
});
test('landing microcopy, optional contact footer and language use strong readable type',()=>{
 assert.match(block('.footer-brand'),/font-weight:\s*800/);
 assert.match(block('.footer-brand span'),/font-size:\s*14px;\s*font-weight:\s*550/);
 assert.match(block('#optional-email-links a'),/font-weight:\s*650/);
 assert.match(block('.policy-language-control select'),/min-height:\s*44px/);
 assert.match(block('#policies .policy-language-control select'),/font-size:\s*15px;\s*font-weight:\s*750/);
});
test('Invite heading opens existing details and WhatsApp-shared Android install keeps exact inviter',()=>{
 assert.match(html,/<h3 id="invite-card-title"><a href="#invite" data-invite-toggle aria-controls="invite-details"/);
 assert.match(html,/<a id="invite-install" href="#download">Get the app<\/a>/);
 const input='?ref=abcdef1234',play=new URL(androidInviteInstall(input));
 assert.equal(play.origin,'https://play.google.com');
 assert.equal(play.pathname,'/store/apps/details');
 assert.equal(play.searchParams.get('id'),'com.funnyroomdev.funnyroom');
 assert.deepEqual([...new URLSearchParams(play.searchParams.get('referrer'))],[['fr_v','1'],['fr_invite','ABCDEF1234']]);
 for(const s of ['', '?ref=short', '?ref=abcdef1234&ref=ABCDEF1234','?ref=https%3A%2F%2Fevil.example']){
   assert.equal(new URL(androidInviteInstall(s)).searchParams.has('referrer'),false);
 }
 for(const [stage,apple] of [[false,false],[false,true],[true,false]]){
   const nodes=Object.fromEntries(['invite-code','code-row','open-app','copy-status','code-note','copy-code','android-download','invite-install'].map(id=>[id,{hidden:true,href:'unchanged',dataset:{},addEventListener(){}}]));
   const doc={documentElement:{dataset:{stageInvite:String(stage)}},getElementById:id=>nodes[id]};
   assert.equal(mountInvite(doc,new URL(canonical+input),null,{appleDevice:apple}),true);
   assert.equal(nodes['android-download'].href,stage?'unchanged':play.href);
   assert.equal(nodes['invite-install'].href,stage||apple?'unchanged':play.href);
   assert.equal(nodes['open-app'].href,(stage?'funnyroom-staging':'funnyroom')+'://invite?ref=ABCDEF1234');
 }
});
