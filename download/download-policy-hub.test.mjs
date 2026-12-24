import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { androidInviteInstall, inviteFromQuery, legacyInviteDestination, mountInvite } from './invite/invite.mjs';

import { enhancePolicyToggle, inviteRouteVisible, policyCloseDestination, policyDocumentHref, policyRouteVisible, selectedPolicySection, visiblePolicyScrollSection } from './policy-hub.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const html = read('./index.html');
const css = read('./styles.css');
const entry = 'https://officialavora.github.io/funny-room-owner-panel/download/#invite';
const canonical = 'https://officialavora.github.io/funny-room-owner-panel/download/';
const officialCanonical='https://funnyroom.aquazal.com/funny-room-owner-panel/download/';
const play = 'https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom';
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);

test('exactly four cards in visual and document order, with a two-column mobile grid', () => {
  assert.deepEqual([...html.matchAll(/<article class="platform-card[^"]*"[^>]*aria-labelledby="([^"]+)"/g)].map(match => match[1]),
    ['android-title', 'ios-title', 'invite-card-title', 'policies-card-title']);
  assert.match(html, /id="invite-card-title">Your Invite</);
  assert.match(css, /\.platform-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(css, /\.platform-grid\{grid-template-columns:1fr|\.ios-card\{order:/);
});
test('official store and truthful iPhone availability are unchanged', () => {
  assert.ok(html.includes('id="android-download" href="' + play + '"'));
  assert.match(html, /iPhone version is not available yet/);
  assert.match(html, /<link rel="canonical" href="https:\/\/funnyroom\.aquazal\.com\/funny-room-owner-panel\/download\/">/);
  assert.equal((html.match(/mailto:officialavora7@gmail\.com/g)||[]).length,1);
  const header=html.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0];
  assert.match(header, /FUNNY ROOM[\s\S]*class="support-link" href="https:\/\/t\.me\/NRI9400" aria-label="Support on Telegram" rel="noreferrer">Support/);
});
test('same-page destinations resolve without changing the query or breaking direct invite entry', () => {
  assert.equal(new URL('#invite', entry).href, entry);
  assert.equal(new URL('#policies', entry).href, canonical + '#policies');
  assert.equal(new URL('#invite', canonical + '?ref=ABCDEF1234').href, canonical + '?ref=ABCDEF1234#invite');
  assert.equal(new Set(ids).size, ids.length);
  for (const [,target] of html.matchAll(/ href="#([^"]+)"/g)) assert.ok(ids.includes(target), target);
  assert.match(html, /<a id="open-app" hidden>/);
});
test('six documents remain reachable in all three published languages and role status is informational', () => {
  for (const slug of ['privacy','terms','community','child-safety','delete-account','complaints']) {
    assert.ok(html.includes('href="./policies/' + slug + '/"'));
    const doc = read('./policies/' + slug + '/index.html');
    for (const {language,folder,direction} of [{language:'en',folder:'',direction:'ltr'},{language:'hi',folder:'hi',direction:'ltr'},{language:'ar',folder:'ar',direction:'rtl'}]) {
      const path = './policies/' + (folder ? folder + '/' : '') + slug + '/';
      assert.ok(doc.includes('lang="'+language+'" href="'+canonical+path.slice(2)+'"'));
      assert.match(read(path+'index.html'),new RegExp('<html lang="'+language+'" dir="'+direction+'">'));
    }
  }
  assert.doesNotMatch(html, /No separate role guidance is published in this directory/);
  assert.doesNotMatch(html, /Separate public policy not available here/);
  assert.doesNotMatch(html, /id="policy-(?:cd|cs-leader|cs|event-manager)(?:-title)?"|href="#policy-(?:cd|cs-leader|cs|event-manager)"|>(?:CD|CS Leader|CS|Event Manager)</);
  assert.match(html, /href="#policy-agency"[^>]*>Agency Policy<\/a>/);
  assert.match(html, /id="policy-agency-title">Agency Policy<\/h3>/);
  assert.doesNotMatch(html, /Agency \/ Agent/);
});
test('valid invite opens the production deep link; generic and duplicate references never generate a link', async () => {
  assert.equal(inviteFromQuery(''), '');
  assert.equal(inviteFromQuery('?ref=abcdef1234&ref=abcdef1234'), '');
  assert.equal(legacyInviteDestination('?ref=abcdef1234'), '../?ref=ABCDEF1234#invite');
  const nodes = Object.fromEntries(['invite-code','code-row','open-app','copy-status','code-note','copy-code'].map(id=>[id,{hidden:true,addEventListener(_type, fn){this.click=fn;}}]));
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

test('sticky policy anchors, honest role status, banner and default selection are explicit',()=>{
  const nav=html.match(/<nav class="policy-role-nav"[\s\S]*?<\/nav>/)?.[0];
  const keys=['rewards','host','agency','bd','bdm','admin','super-admin','coin-seller','tips'].map(x=>'#policy-'+x);
  assert.deepEqual([...nav.matchAll(/href="(#[^"]+)"/g)].map(x=>x[1]),keys);
  assert.equal((nav.match(/aria-expanded="false"/g)||[]).length,keys.length);
  assert.match(html, /id="policy-title">Policy directory</);
  assert.equal((html.match(/class="policy-banner(?: |")/g) ?? []).length, 1);
  assert.doesNotMatch(html, /App rules, safety, support and role policies\./);
  assert.match(css,/\.policy-role-nav\{[^\n]*position:sticky;[^\n]*overflow-x:auto/);
  for(const retired of ['#policy-cd','#policy-cs-leader','#policy-cs','#policy-event-manager']){
    assert.equal(policyRouteVisible(retired,keys),true);
    assert.equal(selectedPolicySection(retired,keys),'#policy-app-rules');
  }
  assert.equal(selectedPolicySection('#invite',keys),'#policy-app-rules');
  assert.equal(policyDocumentHref('hi','privacy'),'./policies/hi/privacy/');
  assert.equal(policyDocumentHref('ar','delete-account'),'./policies/ar/delete-account/');
  assert.equal(policyDocumentHref('en','privacy'),'./policies/privacy/');
  assert.equal(policyDocumentHref('en','../evil'),null);
});

test('main banner is a named policy link and the official address is visible only in the footer',()=>{
  assert.match(html, /<a class="policy-banner main-policy-banner" href="#policies" aria-label="Funny Room Policies" data-policy-toggle aria-controls="policies">/);
  assert.match(html, /<strong>Funny Room Policies<\/strong>/);
  assert.match(css, /\.main-policy-banner\{[^\n]*aspect-ratio:1536 \/ 750/);
  const supportFooter = html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
  assert.ok(supportFooter);
  assert.equal((supportFooter.match(/>officialavora7@gmail\.com\s*</g) || []).length, 1);
  assert.doesNotMatch(html.replace(supportFooter, ''), />officialavora7@gmail\.com\s*</);
  assert.deepEqual([...html.matchAll(/mailto:([^"?#\s]+)/g)].map(match => match[1]),
    ['officialavora7@gmail.com']);
  assert.doesNotMatch(html, /Email Funny Room Support/);
  const rules = html.match(/<section class="policy-topic" id="policy-app-rules"[\s\S]*?<\/section>/)?.[0];
  assert.match(rules, /data-policy-slug="complaints" href="\.\/policies\/complaints\/">Support &amp; Complaints/);
  assert.equal((html.match(/data-policy-slug="complaints"/g)||[]).length,1);
});

test('landing and Invite exclude the directory; canonical and exact deep role links reveal it',()=>{
 const sections=['#policy-host','#policy-coin-seller'];
 for(const x of ['','#invite','#download','#policy-missing'])assert.equal(policyRouteVisible(x,sections),false);
 for(const x of ['#policies',...sections])assert.equal(policyRouteVisible(x,sections),true);
 assert.match(css, /#policies\{display:none\}/);
 assert.match(css, /#policies:target,#policies\.is-policy-route\{display:block\}/);
 assert.match(css, /#policies:has\(\.policy-topic:target\)\{display:block\}/);
 const footer=html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
 assert.match(footer, /class="footer-brand">FUNNY ROOM<span>Room for a little more fun\.<\/span><\/div>\s*<a href="mailto:officialavora7@gmail\.com">officialavora7@gmail\.com <span aria-hidden="true">↗<\/span><\/a>/);
 assert.match(css, /footer>a span\{[^}]*color:var\(--gold\)/);
 assert.doesNotMatch(footer, /Support|Share|Policies/);
});

test('direct invite lands on the left card beside Policies; old chapter and Share are gone',()=>{
 assert.match(html, /<article class="platform-card action-card" id="invite" aria-labelledby="invite-card-title"/);
 assert.match(html, /<section class="invite-section" id="invite-details" aria-labelledby="invite-title"/);
 assert.match(css, /#invite-details\{display:none\}/);
 assert.match(css, /main:has\(#invite:target\) #invite-details\{display:block\}/);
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
 const banner=button('banner','#policies'),toggle=button('toggle','#policies'),close=button('close'),invite=button('invite','#invite'),inviteClose=button('inviteClose');
 enhancePolicyToggle({doc,win,sections:['#policy-host'],onRoute:()=>{}});
 assert.equal(close.hidden,false);assert.equal(toggle.attrs['aria-expanded'],'false');
 toggle.click();assert.equal(route,'#policies');assert.equal(banner.attrs['aria-expanded'],'true');
 toggle.click();assert.equal(route,'#invite');assert.equal(toggle.attrs['aria-expanded'],'false');assert.equal(calls.at(-1),'toggle');assert.equal(l.search,ref);
 route=history[--at];readRoute();assert.equal(toggle.attrs['aria-expanded'],'true');
 route=history[++at];readRoute();assert.equal(toggle.attrs['aria-expanded'],'false');
 l.hash='#policy-host';assert.equal(toggle.attrs['aria-expanded'],'true');
 keyboard.get('keydown')({key:'Escape',target:{closest:()=>null},preventDefault(){}});
 assert.equal(route,'#invite');
 toggle.space();assert.equal(route,'#policies');
 close.click();assert.equal(route,'#invite');
 assert.equal(invite.attrs['aria-expanded'],'true');
 invite.click();assert.equal(route,'#download');assert.equal(invite.attrs['aria-expanded'],'false');assert.equal(calls.at(-1),'invite');assert.equal(l.search,ref);
 invite.click();assert.equal(route,'#invite');assert.equal(invite.attrs['aria-expanded'],'true');
 toggle.click();assert.equal(route,'#policies');assert.equal(invite.attrs['aria-expanded'],'false');
 toggle.click();assert.equal(route,'#invite');
 inviteClose.click();assert.equal(route,'#download');assert.equal(invite.attrs['aria-expanded'],'false');
 l.hash='';assert.equal(invite.attrs['aria-expanded'],'true');
 inviteClose.click();assert.equal(route,'#download');assert.equal(invite.attrs['aria-expanded'],'false');
 assert.equal(policyCloseDestination(null,''),'#download');
 assert.equal(policyCloseDestination(null,ref),'#invite');
 assert.match(html,/<button class="policy-close" id="policy-close"[^>]*>Close policies<\/button>/);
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

test('download heading replaces the middle promotion while the approved top banner stays', () => {
  assert.doesNotMatch(html, /class="hero"|class="app-tile"|id="page-title"|A LITTLE MORE FUN|Find your download|Make room<br>|GET FUNNY ROOM/);
  assert.equal((html.match(/<h1\b/g)??[]).length,1);
  assert.match(html, /<h1 class="download-title" id="download-title">Get Funny Room<\/h1>/);
  assert.match(html, /class="main-policy-banner"|class="policy-banner main-policy-banner"/);
  assert.match(html, /<p class="download-heading-caption">Download, invite &amp; policies\.<\/p>/);
  assert.doesNotMatch(html, /id="device-note"/);
  assert.match(css, /\.download-heading\{display:grid;grid-template-columns:minmax\(0,1\.1fr\) minmax\(0,1fr\)/);
  assert.match(css, /\.download-heading-meta\{[^}]*text-align:right/);
});

test('verified policy summaries and Tips preserve original links without promising payouts', () => {
 for(const id of ['host','agency','bd','bdm','admin','super-admin','coin-seller','tips']){
   const start=html.indexOf('id="policy-'+id+'"');
   assert.ok(start>=0,id);
   const item=html.slice(start,html.indexOf('</section>',start));
   assert.match(item,/class="policy-copy">[^<]{25,}/);
   assert.doesNotMatch(item,/data-policy-slug="complaints"/);
 }
 assert.equal((html.match(/<select id="policy-language"/g)||[]).length,1);
 assert.match(html,/selector changes the language of this page and linked policy documents/);
 assert.doesNotMatch(html,/guaranteed (?:payout|payment)|\$\d|\d+%/i);
});

test('Rewards is the first category in the main row and former room link remains valid', () => {
 const nav=html.match(/<nav class="policy-role-nav"[\s\S]*?<\/nav>/)?.[0];
 assert.match(nav, /<nav[^>]*>\s*<a href="#policy-rewards"[^>]*data-policy-kind="rewards">Rewards<\/a>/);
 assert.doesNotMatch(nav, /href="#policy-room-rewards"/);
 assert.match(html, /id="policy-rewards"[\s\S]*?id="policy-room-rewards"[\s\S]*?rank frames are a separate award/);
 const categories=html.match(/<nav class="policy-reward-types"[\s\S]*?<\/nav>/)?.[0];
 const subRoutes=[...categories.matchAll(/href="(#[^"]+)"/g)].map(x=>x[1]);
 assert.equal(subRoutes.length,11);
 assert.ok(subRoutes.indexOf('#policy-reward-cashback')===subRoutes.indexOf('#policy-reward-gifts')+1);
 assert.equal((categories.match(/aria-expanded="false"/g)||[]).length,11);
 assert.match(css,/\.reward-room-entry\{display:none;/);
 assert.match(css,/\.reward-room-entry:target\{display:block\}/);
 assert.match(css,/#policies \.policy-reward-directory\{display:none\}/);
 assert.match(css,/\.policy-reward-directory:target,#policies \.policy-reward-directory\.is-rewards-route\{display:block\}/);
 assert.match(css,/\.policy-reward-directory:has\(\.reward-room-entry:target\)\{display:block\}/);
 assert.doesNotMatch(categories,/\d|Enabled|Active|guaranteed/i);
 for(const route of subRoutes){
   assert.equal(policyRouteVisible(route,['#policy-rewards']),true);
   assert.equal(selectedPolicySection(route,['#policy-rewards']),'#policy-rewards');
   assert.ok(ids.includes(route.slice(1)));
 }
 assert.equal(policyRouteVisible('#policy-reward-unknown',['#policy-rewards']),false);
 assert.equal(policyRouteVisible('#policy-room-rewards',['#policy-rewards']),true);
 assert.equal(policyRouteVisible('#policy-room-rewards',['#policy-host']),false);
 assert.equal(selectedPolicySection('#policy-room-rewards',['#policy-rewards']),'#policy-rewards');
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


test('App Rules shows six documents in a three-column grid; the chooser stays above the directory',()=>{
 const section=html.match(/<section class="policy-topic" id="policy-app-rules"[\s\S]*?<\/section>/)?.[0];
 assert.ok(section);
 assert.match(section,/id="policy-app-rules-title">App Rules<\/h3>/);
 assert.doesNotMatch(section,/id="policy-language"/);
 const controls=html.match(/<div class="policy-intro-grid">[\s\S]*?<\/div>/)?.[0];
 assert.ok(controls.indexOf('Choose Policy')<controls.indexOf('id="policy-language"'));
 assert.ok(controls.indexOf('id="policy-language"')<controls.indexOf('id="policy-title"'));
 assert.ok(controls.indexOf('id="policy-title"')<controls.indexOf('data-policy-quick-link'));
 assert.match(controls,/href="#policy-app-rules"/);
 assert.deepEqual([...section.matchAll(/data-policy-slug="([^"]+)"/g)].map(x=>x[1]),['privacy','terms','community','child-safety','delete-account','complaints']);
 assert.match(section,/class="policy-links policy-document-grid"/);
 assert.match(css,/\.policy-document-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/\.policy-intro-grid \.policy-language-control\{grid-area:1\/2;justify-self:end/);
 assert.match(css,/\.policy-intro-grid \.policy-quick-link\{grid-area:2\/2/);
 assert.doesNotMatch(section,/policy-support-last/);
 assert.match(css,/#policies > \.policy-topic,#policies > \.policy-role-disclaimer\{display:none\}/);
});

test('landing headings and policy buttons are dark, bold and sized to fit the same layout',()=>{
 assert.match(css,/body\.download-landing \.download-heading \.download-title\{color:#142847;[^}]*font-size:clamp\(23px,5\.8vw,36px\);font-weight:700/);
 assert.match(css,/body\.download-landing \.platform-identity h3\{color:#142847;[^}]*font-weight:800/);
 assert.match(css,/#policies \.policy-role-nav a\{color:var\(--policy-ink\);[^}]*font-weight:750/);
});

test('role text matches the previous 16px heading size, and the labels read heavier',()=>{
 assert.match(css,/#policies \.policy-topic:not\(\.policy-reward-directory\) > \.policy-group-title\{font-size:16px;font-weight:800\}/);
 assert.match(css,/#policies \.policy-topic:not\(\.policy-reward-directory\) > \.policy-copy,.*\{font-size:16px;color:var\(--policy-ink\)\}/);
});

test('landing uses an actual local Google Play badge and truthful accessible action icons',()=>{
 assert.match(html,/<img src="\.\/assets\/google-play-badge-en\.png" width="646" height="250" alt="Get it on Google Play">/);
 const badge=readFileSync(new URL('./assets/google-play-badge-en.png',import.meta.url));
 assert.equal(badge.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.match(html,/<div class="ios-notice store-action"><svg aria-hidden="true"[\s\S]*?iPhone version is not available yet/);
 for(const key of ['ios','invite','policies'])assert.match(html,new RegExp('class="store-mark store-mark-'+key+'"'));
 assert.match(css,/\.store-mark\{display:block;flex:0 0 28px/);
 assert.doesNotMatch(html,/https:\/\/apps\.apple\.com|Download on the App Store/);
 for(const action of ['invite','policies'])assert.match(html,new RegExp('class="download-button action-button store-action" href="#'+action+'"[^>]*><svg aria-hidden="true"'));
});

test('fine policy and reward text is darker and heavier without touching policy documents',()=>{
 assert.match(css,/\.policy-copy\{color:var\(--policy-ink\);font-size:16px;font-weight:600;line-height:1\.55\}/);
 assert.match(css,/\.reward-room-entry h4\{color:var\(--policy-ink\);font-size:18px;font-weight:800/);
 assert.match(css,/\.policy-reward-types a\{font-size:14px;font-weight:750\}/);
 assert.match(css,/\.policy-intro-label\{color:var\(--policy-ink\);font-size:14px;font-weight:600\}/);
});

test('landing microcopy, footer and language control use consistent dark strong type',()=>{
 assert.match(css, /\.site-header \.support-link[^}]*color:#20242a;font-size:14px;font-weight:700/);
 assert.match(css, /\.footer-brand,\.footer-brand span,footer>a\)\{color:#20242a;font-size:13px;font-weight:750/);
 assert.match(css, /\.policy-language-control select\{min-height:36px;color:var\(--policy-ink\);font-size:14px;font-weight:750/);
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
   const nodes=Object.fromEntries(['invite-code','code-row','open-app','copy-status','code-note','copy-code','android-download','invite-install'].map(id=>[id,{hidden:true,href:'unchanged',addEventListener(){}}]));
   const doc={documentElement:{dataset:{stageInvite:String(stage)}},getElementById:id=>nodes[id]};
   assert.equal(mountInvite(doc,new URL(canonical+input),null,{appleDevice:apple}),true);
   assert.equal(nodes['android-download'].href,stage?'unchanged':play.href);
   assert.equal(nodes['invite-install'].href,stage||apple?'unchanged':play.href);
   assert.equal(nodes['open-app'].href,(stage?'funnyroom-staging':'funnyroom')+'://invite?ref=ABCDEF1234');
 }
});
