'use strict';
// Browser regression suite for our public policy. No real payments, messages, auth,
// or writes to Funny Room; invite uses a synthetic code and the clipboard is local.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const { chromium }=require(process.env.POLICY_PLAYWRIGHT_MODULE||'playwright');
const ROOT=path.resolve(__dirname,'../download');
const ORIGIN='https://officialavora.github.io';
const BRAND='https://funnyroom.aquazal.com';
const PREFIX='/funny-room-owner-panel/download/';
const BASE=ORIGIN+PREFIX;
const live=process.argv.includes('--live');
const expectedHtml=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const exactVersionedAssets=['landing.css','policy-hub.mjs','combined-role-policy.mjs','sender-cashback-public.mjs','svip-rewards-public.mjs','public-site-visibility-bootstrap.mjs','public-site-visibility.css','legacy-brand-redirect.mjs'].map(file=>{
 const escaped=file.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const match=expectedHtml.match(new RegExp(escaped+'\\?v=([A-Za-z0-9._-]+)'));
 assert.ok(match,'versioned published asset '+file);return file+'?v='+match[1];
});
const revision=exactVersionedAssets[0].split('=')[1];
const results=[];
const shots=path.resolve(process.env.POLICY_SCREENSHOTS||'policy-browser-evidence');
fs.mkdirSync(shots,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const roomFamilyFixture=()=>{const now=Date.now(),start=new Date(now-86400000).toISOString(),end=new Date(now+86400000).toISOString(),base={state:'active',timing_revision:'0',min_score:'10000000',period_start:start,period_end:end};return {schema:1,environment:'production',observed_at:new Date(now).toISOString(),programs:{room_weekly:{...base,mode:'weekly',winner_limit:0,base_bps:1000,tiers:[10,20,30,40,50,100,200,300,400,500].map(n=>({threshold:String(n*1000000),bps:1000,reward_coins:String(n*100000)})),rank_shares:[],extension:{step_coins:'100000000',examples:[{score:'550000000',reward:'50000000'},{score:'600000000',reward:'60000000'}]},calculation:'completed_milestone'},family_monthly:{...base,mode:'monthly',winner_limit:10,base_bps:0,tiers:[{threshold:'10000000',bps:1000,reward_coins:null}],rank_shares:[3000,2000,1500,1000,700,300,400,300,300,300].map((bps,i)=>({rank:i+1,bps})),extension:null,calculation:'top_rank_shared_pool'}}};};
async function routes(context,{legacyNativeBase=true,brandAllowed=false}={}){
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());
  const cors=brandAllowed&&route.request().headers()['origin']===BRAND?BRAND:ORIGIN;
  if(u.href==='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_site_visibility_v1'){
   const headers={'access-control-allow-origin':cors,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'apikey,content-type'};
   if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers});return;}
   const {keys}=await import('../download/public-site-visibility.mjs');
   assert.equal(route.request().method(),'POST');
   await route.fulfill({status:200,headers:{...headers,'content-type':'application/json'},body:JSON.stringify({schema:'funnyroom.public-site.visibility.v1',environment:'production',checked_at:new Date().toISOString(),revision:'1',site_enabled:true,sections:Object.fromEntries(keys.map(k=>[k,true]))})});return;
  }
  if(u.href==='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_room_family_rewards_v1'){if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'access-control-allow-origin':cors,'access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'apikey,accept'}});return;}await route.fulfill({status:200,headers:{'access-control-allow-origin':cors,'content-type':'application/json'},body:JSON.stringify(roomFamilyFixture())});return;}
  if(u.href==='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_global_role_pay_v1'){if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'access-control-allow-origin':cors,'access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'apikey,accept'}});return;}const f=JSON.parse(fs.readFileSync(path.join(ROOT,'canonical-role-pay-fixture.json'),'utf8'));f.observed_at=new Date().toISOString();await route.fulfill({status:200,headers:{'access-control-allow-origin':cors,'content-type':'application/json'},body:JSON.stringify(f)});return;}
  if(u.href==='https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_lucky_policy_v1'){if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'access-control-allow-origin':cors,'access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'apikey,accept'}});return;}await route.fulfill({status:200,headers:{'access-control-allow-origin':cors,'content-type':'application/json'},body:JSON.stringify({schema:1,environment:'production',observed_at:new Date().toISOString(),revision:'cbd6d6978cb513cd9672581149815db3',enabled:true,win_bps:1000,loss_bps:9000,salary_lucky_percent:10,salary_normal_percent:100,diamond_exchange_bps:1000})});return;}
  // Live mode permits only the public Funny Room download path. Everything else,
  // including the optional external reward RPC, remains fail-closed/offline.
  if(!(u.origin===ORIGIN||(brandAllowed&&u.origin===BRAND))||!u.pathname.startsWith(PREFIX)){await route.abort();return;}
  const landing=legacyNativeBase&&u.origin===ORIGIN&&[PREFIX,PREFIX+'index.html'].includes(u.pathname);
  // The historical layout suite verifies the exact legacy/native transport. The native reader
  // inserts a base before any script; only that marker is reproduced by the test response.
  const nativeHtml=html=>{assert.ok(/<head\b[^>]*>/i.test(html));assert.doesNotMatch(html,/<base\b/i);const base=u.href.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');return html.replace(/<head\b[^>]*>/i,m=>m+'<base href="'+base+'">');};
  if(live){if(!landing){await route.continue();return;}const response=await route.fetch({maxRedirects:0});assert.equal(response.status(),200,'legacy HTTP must remain 200');await route.fulfill({response,body:nativeHtml(await response.text())});return;}
  let rel=decodeURIComponent(u.pathname.slice(PREFIX.length));
  if(rel===''||rel.endsWith('/'))rel+='index.html';
  const f=path.resolve(ROOT,rel);
  if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){await route.fulfill({status:404,body:'Not found'});return;}
  const body=landing?nativeHtml(fs.readFileSync(f,'utf8')):fs.readFileSync(f);
  await route.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body});
 });
}
async function waitForDeploy(){
 if(!live)return;
 const deadline=Date.now()+6*60*1000;
 while(Date.now()<deadline){
  try{
   const [h,css]=await Promise.all([fetch(BASE+'?policy_qa='+Date.now(),{cache:'no-store'}),fetch(BASE+'landing.css?policy_qa='+Date.now(),{cache:'no-store'})]);
   const html=h.ok?await h.text():'';if(h.ok&&css.ok&&exactVersionedAssets.every(asset=>html.includes(asset))&&(await css.text()).includes('.policy-role-tabs > a')){
    console.log('Verified published landing and role-row stylesheet revision',revision);return;
   }
  }catch{}
  await new Promise(r=>setTimeout(r,15000));
 }
 throw Error('Expected Pages revision was not published within six minutes');
}
async function noOverflow(page,w,label){
 const m=await page.evaluate(()=>({inner:innerWidth,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,over:[...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().right>document.documentElement.clientWidth+1&&!e.closest('.policy-table-scroll,.policy-role-tabs,.policy-package-group,.policy-reward-types')).slice(0,8).map(e=>({tag:e.tagName,cls:e.className?.toString().slice(0,80),right:Math.round(e.getBoundingClientRect().right)}))}));
 assert.ok(m.inner<=w+1&&m.scroll<=w+1,label+' horizontal page overflow: '+JSON.stringify(m));
}
async function waitRoute(page,hash){
 await page.waitForFunction(h=>location.hash===h,hash);
 await page.locator(hash).waitFor({state:'visible'});
 // Existing policy router updates ARIA after the native hash.
 await page.waitForFunction(h=>h==='#policies'||!!document.querySelector('[aria-current="location"][href="'+h+'"]'),hash);
}
async function action(page,selector,mobile){
 const a=page.locator(selector);
 await a.waitFor({state:'visible'});
 if(mobile)await a.tap({timeout:8000});else await a.click({timeout:8000});
}
async function selectedRoleVisible(page){
 const boxes=await page.evaluate(()=>{
  const a=document.querySelector('#policy-section-nav [aria-current="location"]');
  const n=a?.closest('.policy-role-tabs,.policy-reward-types');
  if(!a)return null;
  const b=a.getBoundingClientRect(),r=n.getBoundingClientRect();
  return {active:a.getAttribute('href'),left:b.left,right:b.right,nleft:r.left,nright:r.right,top:b.top,bottom:b.bottom,ntop:r.top,nbottom:r.bottom};
 });
 assert.ok(boxes&&boxes.left>=boxes.nleft-3&&boxes.right<=boxes.nright+3&&boxes.top>=boxes.ntop-3&&boxes.bottom<=boxes.nbottom+3,'Selected role tab is clipped: '+JSON.stringify(boxes));
}
async function verifyRoom(page,w,mobile){
 await page.waitForFunction(()=>document.querySelectorAll('#policy-room-rewards tbody tr').length===10);
 assert.equal(await page.locator('#policy-room-rewards tbody tr').count(),10);
 const last=(await page.locator('#policy-room-rewards tbody tr').last().innerText()).trim().split(/\s+/);
 assert.deepEqual(last,['10','500,000,000','50,000,000']);
 const view=await page.evaluate(()=>({
  color:getComputedStyle(document.body).backgroundColor,
  accent:getComputedStyle(document.querySelector('#policy-room-rewards tbody tr td:last-child')).color,
  header:getComputedStyle(document.querySelector('#policy-room-rewards thead th')).backgroundColor,
  toolbar:getComputedStyle(document.querySelector('#policy-toolbar')).position,
  sticky:getComputedStyle(document.querySelector('#policy-role-tabs')).position,
  top:document.querySelector('#policy-room-rewards h4').getBoundingClientRect().top,
  toolbarBottom:document.querySelector('#policy-toolbar').getBoundingClientRect().bottom,
  height:innerHeight
 }));
 assert.equal(view.color,'rgb(245, 241, 255)');
 assert.equal(view.accent,'rgb(75, 35, 206)');
 assert.equal(view.header,'rgb(238, 231, 255)');
 assert.equal(view.sticky,'sticky');
 assert.ok(view.top<view.height, 'Room heading below viewport: '+JSON.stringify(view));
 await noOverflow(page,w,'Room Rewards');
}
async function checkDocs(page,w,mobile){
 const slugs=['privacy','terms','community','child-safety','delete-account','complaints'];
 for(const lang of ['en','hi','ar','ur','bn','fr','ru','es','pt','zh','ja','id','tr']){
  for(const slug of slugs){
   const url=BASE+'policies/'+(lang==='en'?'':lang+'/')+slug+'/';
   const response=await page.goto(url,{waitUntil:'load'});
   assert.ok(response?.ok(),url+' HTTP error');
   await page.locator('.policy-document h1').waitFor();
   const state=await page.evaluate(()=>({lang:document.documentElement.lang,dir:document.documentElement.dir,
    title:document.querySelector('.policy-document h1').innerText,background:getComputedStyle(document.body).backgroundColor,
    surface:getComputedStyle(document.querySelector('.policy-document')).backgroundColor,heading:getComputedStyle(document.querySelector('.policy-document h1')).color,
    documents:document.querySelectorAll('nav.policy-links:not(.policy-languages) a').length,languages:document.querySelectorAll('nav.policy-languages a').length,
    brand:document.querySelector('.site-header .brand').href,support:document.querySelector('.site-header .support-link').href}));
   assert.ok(state.title.length>2,slug);
   assert.equal(state.lang,lang);assert.equal(state.dir,['ar','ur','fa','sd','he'].includes(lang)?'rtl':'ltr');
   assert.equal(state.background,'rgb(245, 241, 255)',url+' background');assert.equal(state.surface,'rgb(255, 255, 255)');
   assert.equal(state.heading,'rgb(75, 35, 206)');assert.equal(state.documents,6);assert.equal(state.languages,13);
   assert.equal(state.brand,BASE+'#download');assert.match(state.support,/^mailto:/);
   await noOverflow(page,w,lang+'/'+slug);
   if(slug==='privacy')await page.screenshot({path:path.join(shots,(live?'live':'candidate')+'-legal-'+lang+'-'+w+'.png')});
   results.push({width:w,route:lang+'/'+slug,status:'PASS'});
  }
 }
 // Actual document language and navigation clicks, not merely href lookups.
 await action(page,'.policy-languages a[lang="hi"]',mobile);
 await page.waitForURL(BASE+'policies/hi/complaints/');
 await action(page,'nav.policy-links:not(.policy-languages) a[href$="/privacy/"]',mobile);
 await page.waitForURL(BASE+'policies/hi/privacy/');
 await action(page,'.site-header .brand',mobile);await page.waitForURL(BASE+'#download');
 await page.locator('#download').waitFor();
}
async function testViewport(browser,w,h,mobile,full){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,locale:'en-US',reducedMotion:'reduce',acceptDownloads:true,
  ...(mobile?{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Mobile Safari/537.36'}:{})});
 await routes(ctx);
 await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:ORIGIN});
 const page=await ctx.newPage();page.setDefaultTimeout(12000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const prefix=(live?'live':'candidate')+'-'+w;
 try{
  const response=await page.goto(BASE+'#policy-room-rewards',{waitUntil:'load'});
  assert.ok(response?.ok(),'landing HTTP error');
  await page.waitForFunction(()=>document.getElementById('policies').classList.contains('is-policy-route'));
  await waitRoute(page,'#policy-room-rewards');
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await verifyRoom(page,w,mobile);
  await selectedRoleVisible(page);
  await page.screenshot({path:path.join(shots,prefix+'-room.png')});
  // All role views, selected indicator, and original merchant table content.
  const tabOrder=await page.locator('#policy-role-tabs > a').evaluateAll(as=>as.map(a=>a.hash));assert.deepEqual(tabOrder,['#policy-rewards','#policy-host','#policy-agency','#policy-bd','#policy-bdm','#policy-admin','#policy-super-admin','#policy-coin-seller','#policy-tips','#policy-all']);
  assert.equal((await page.locator('#policy-role-tabs a[href="#policy-all"]').innerText()).trim(),'All Policies');
  const horizontalRow=await page.locator('#policy-role-tabs').evaluate(n=>{const a=[...n.children].map(x=>x.getBoundingClientRect());return a.every(b=>Math.abs(b.top-a[0].top)<2);});assert.ok(horizontalRow,'Primary role tabs must stay on the same row');
  const roles=['policy-host','policy-agency','policy-bd','policy-bdm','policy-admin','policy-super-admin','policy-coin-seller','policy-tips','policy-rewards'];
  for(const id of roles){
   await action(page,'#policy-section-nav a[href="#'+id+'"]',mobile);
   await waitRoute(page,'#'+id);await selectedRoleVisible(page);await noOverflow(page,w,id);
   if(id==='policy-coin-seller'){
    assert.equal(await page.locator('#policy-coin-seller tbody tr').count(),6);
    const totals=await page.locator('#policy-coin-seller tbody tr td:last-child').allTextContents();
    assert.deepEqual(totals,['550,000,000','1,150,000,000','2,360,000,000','3,600,000,000','6,150,000,000','12,500,000,000']);
    if(w<440){
     const moved=await page.locator('.policy-package-group').last().evaluate(e=>{const max=e.scrollWidth-e.clientWidth;e.scrollLeft=max;return {max,left:e.scrollLeft};});
     assert.ok(moved.max>0&&moved.left>0,'Merchant table must scroll locally to show totals');
     await page.locator('.policy-package-group').last().evaluate(e=>{e.scrollLeft=0;});
    }
    await page.screenshot({path:path.join(shots,prefix+'-seller.png')});
   }
  }
  await action(page,'#policy-section-nav a[href="#policy-all"]',mobile);await waitRoute(page,'#policy-all');await selectedRoleVisible(page);await page.locator('.combined-role-table tbody tr').first().waitFor();assert.equal(await page.locator('.combined-role-table tbody tr').count(),20);assert.equal(await page.locator('.combined-role-table thead th').count(),4);assert.equal(await page.locator('#combined-reward-links a').count(),21);assert.ok(await page.locator('#policy-host').isVisible());assert.ok(await page.locator('#policy-agency').isVisible());assert.ok(await page.locator('#policy-bd').isVisible());assert.ok(!(await page.locator('#policy-room-rewards').isVisible()));await noOverflow(page,w,'all policy');const readable=await page.evaluate(()=>({small:parseFloat(getComputedStyle(document.querySelector('#combined-reward-links a span')).fontSize),weight:parseFloat(getComputedStyle(document.querySelector('#combined-reward-links a span')).fontWeight),numbers:parseFloat(getComputedStyle(document.querySelector('.combined-role-table td')).fontSize),ink:getComputedStyle(document.querySelector('#combined-reward-links a span')).color}));assert.ok(readable.small>=15&&readable.weight>=550&&readable.numbers>=15);assert.equal(readable.ink,'rgb(21, 18, 30)');
  await action(page,'#policy-section-nav a[href="#policy-rewards"]',mobile);await waitRoute(page,'#policy-rewards');
  const rewards=await page.locator('.policy-reward-types a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
  assert.equal(rewards.length,21);assert.equal(rewards.filter(h=>h==='#policy-reward-weekly-star').length,1);assert.equal(rewards.filter(h=>h==='#policy-reward-lucky-gift').length,1);
  assert.equal(await page.locator('#policy-rewards').isVisible(),true);
  assert.equal(await page.locator('#policies > .policy-topic:visible').count(),0);
  assert.equal(await page.locator('#policy-section-nav .reward-type-value').count(),0);
  assert.equal(await page.locator('#policy-rewards a').filter({hasText:/[0-9%]/}).count(),0);
  await page.screenshot({path:path.join(shots,prefix+'-rewards-expanded.png')});
  for(const hash of rewards){
   await action(page,'.policy-reward-types a[href="'+hash+'"]',mobile);
   await waitRoute(page,hash);await selectedRoleVisible(page);await noOverflow(page,w,hash);
   assert.equal(await page.locator('.reward-room-entry:visible').count(),1);
   assert.equal(await page.locator('#policies > .policy-topic:visible').count(),1);
   if(hash==='#policy-reward-cashback'){const copy=await page.locator(hash).innerText();assert.match(copy,/Self-gifts, received gifts and reversed gifts do not qualify/);assert.doesNotMatch(copy,/Lucky/i);assert.ok(await page.locator('#sender-cashback-current').isVisible());}
   if(hash==='#policy-reward-weekly-star'){const copy=await page.locator(hash).innerText();assert.match(copy,/separate weekly receiving ranking for each designated gift/);assert.match(copy,/No active Weekly Star gift list or reward amounts are currently published/);}
   if(hash==='#policy-reward-svip'){assert.ok(await page.locator('#svip-catalogue-summary').isVisible());assert.ok(await page.locator('#svip-catalogue-status').isVisible());}
   if(hash==='#policy-reward-lucky-gift'){await page.locator('#lucky-gift-current').filter({hasText:'10%'}).waitFor();const copy=await page.locator(hash).innerText();assert.match(copy,/10%.*90%/s);assert.match(copy,/do not award Diamonds/);assert.match(copy,/not 100%/);assert.match(copy,/No win or specific return is guaranteed/);assert.doesNotMatch(copy,/December 2026/);}
   const layout=await page.evaluate(h=>{const a=document.querySelector('#policy-rewards').getBoundingClientRect(),b=document.querySelector(h).getBoundingClientRect();return innerWidth<=540?(a.bottom<=b.top+2&&b.width>=innerWidth*.85):(a.right<=b.left+1||b.right<=a.left+1);},hash);
   assert.ok(layout,'Reward detail must have full-width mobile reading space, desktop sidebar otherwise');
  }
  // Tap the already-selected reward to return to its directory, then role toggle.
  await action(page,'.policy-reward-types a[href="'+rewards.at(-1)+'"]',mobile);
  await waitRoute(page,'#policy-rewards');
  await action(page,'#policy-section-nav a[href="#policy-rewards"]',mobile);
  await waitRoute(page,'#policies');
  assert.equal(await page.locator('#policies > .policy-topic:visible').count(),0);
  assert.equal(await page.locator('#policy-rewards').isVisible(),false);
  await action(page,'#policy-section-nav a[href="#policy-rewards"]',mobile);
  await waitRoute(page,'#policy-rewards');
  await action(page,'#policy-rewards a[href="#policy-room-rewards"]',mobile);
  await waitRoute(page,'#policy-room-rewards');
  await page.goBack();await waitRoute(page,'#policy-rewards');
  await page.goForward();await waitRoute(page,'#policy-room-rewards');
  await action(page,'#policy-section-nav a[href="#policy-rewards"]',mobile);
  await waitRoute(page,'#policies');assert.equal(await page.locator('#policy-rewards').isVisible(),false);
  await page.locator('#policy-section-nav a[href="#policy-rewards"]').focus();
  await page.keyboard.press('Space');await waitRoute(page,'#policy-rewards');
  await page.locator('#policy-rewards a[href="#policy-reward-cashback"]').focus();
  await page.keyboard.press('Enter');await waitRoute(page,'#policy-reward-cashback');
  await page.locator('#policy-language').selectOption('hi');
  assert.equal(await page.locator('#policy-rewards a[href="#policy-reward-cashback"]').innerText(),'सेंडर कैशबैक');
  await action(page,'#policy-rewards a[href="#policy-reward-lucky-gift"]',mobile);await waitRoute(page,'#policy-reward-lucky-gift');assert.equal(await page.locator('#policy-reward-lucky-gift h4').innerText(),'लकी गिफ्ट पॉलिसी');await page.locator('#lucky-gift-current').filter({hasText:'10%'}).waitFor();assert.match(await page.locator('#policy-reward-lucky-gift').innerText(),/डिफ़ॉल्ट जीतने की संभावना 10%/);await page.locator('#policy-language').selectOption('ar');assert.equal(await page.locator('#policy-reward-lucky-gift h4').innerText(),'سياسة هدايا الحظ');await page.locator('#policy-language').selectOption('en');
  // Locale switching leaves the current route and amounts intact, including RTL.
  await action(page,'#policy-section-nav a[href="#policy-coin-seller"]',mobile);await waitRoute(page,'#policy-coin-seller');
  for(const lang of ['hi','ar','ur','bn','ru','id','ne','tr','es','fr','ja','fil','pa','ml','bho','ta','as','gu','te','mai','mr','kn','or','fa','kok','sw','sd','zh','doi','pt','ko','it','nl','pl','sv','da','nb','ms','th','vi','de','fi','el','ro','he','uk','cs','en']){
   await page.locator('#policy-language').selectOption(lang);
   await page.waitForFunction(l=>document.documentElement.lang===l,lang);
   assert.equal(await page.evaluate(()=>document.documentElement.dir),['ar','ur','fa','sd','he'].includes(lang)?'rtl':'ltr');
   assert.equal(await page.locator('#policy-coin-seller tbody tr').count(),6);
   await selectedRoleVisible(page);await noOverflow(page,w,lang);
   if(lang==='ar')await page.screenshot({path:path.join(shots,prefix+'-rtl.png')});
  }
  await action(page,'[data-policy-quick-link]',mobile);await waitRoute(page,'#policy-app-rules');
  assert.equal(await page.locator('#policy-app-rules a[data-policy-slug]').count(),6);
  await page.locator('#policy-language').selectOption('ur');await page.waitForFunction(()=>document.documentElement.lang==='ur');assert.equal(await page.evaluate(()=>document.documentElement.dir),'rtl');assert.equal(await page.locator('#policy-app-rules a[data-policy-slug=privacy]').getAttribute('href'),'./policies/ur/privacy/');await page.locator('#policy-language').selectOption('bn');assert.equal(await page.locator('#policy-app-rules a[data-policy-slug=privacy]').getAttribute('href'),'./policies/bn/privacy/');for(const l of ['fr','ru','es','pt','zh','ja','id','tr']){await page.locator('#policy-language').selectOption(l);assert.equal(await page.locator('#policy-app-rules a[data-policy-slug=privacy]').getAttribute('href'),'./policies/'+l+'/privacy/');}for(const l of ['ne','fil','pa','ml','bho','ta','as','gu','te','mai','mr','kn','or','fa','kok','sw','sd','doi','ko','it','nl','pl','sv','da','nb','ms','th','vi','de','fi','el','ro','he','uk','cs']){await page.locator('#policy-language').selectOption(l);assert.ok(await page.locator('#legal-fallback-'+l).isVisible());assert.equal(await page.locator('#policy-app-rules a[data-policy-slug=privacy]').getAttribute('href'),'./policies/privacy/');}await page.locator('#policy-language').selectOption('en');assert.equal(await page.locator('#policy-app-rules a[data-policy-slug=privacy]').getAttribute('href'),'./policies/privacy/');
  await action(page,'#policy-close',mobile);
  await page.waitForFunction(()=>!document.querySelector('#policies').classList.contains('is-policy-route'));
  assert.equal(await page.locator('#policies').isVisible(),false);
  assert.equal(await page.locator('#android-download').getAttribute('href'),'https://play.google.com/store/apps/details?id=com.funnyroomdev.funnyroom');
  assert.equal(await page.locator('.policy-qr-card').getAttribute('href'),'./assets/funny-room-page-qr.png');
  assert.match(await page.locator('.support-link').getAttribute('href'),/^https:\/\/t\.me\//);
  assert.ok(await page.locator('#ios-availability .ios-notice').isVisible());
  await action(page,'[data-policy-toggle].action-button',mobile);await waitRoute(page,'#policy-rewards');assert.ok(await page.locator('#policy-rewards').isVisible());await action(page,'#policy-close',mobile);
  const [download]=await Promise.all([page.waitForEvent('download'),action(page,'.policy-qr-card',mobile)]);
  assert.equal(download.suggestedFilename(),'Funny-Room-QR.png');assert.equal(await download.failure(),null);
  await page.screenshot({path:path.join(shots,prefix+'-landing.png')});
  // Confirm direct inviter entry and referrer without linking an account.
  await page.goto(BASE+'#invite',{waitUntil:'load'});await page.locator('#inviter-code-input').fill('123456ABCD');await action(page,'#inviter-form button',mobile);await page.waitForFunction(()=>location.hash==='#invite'&&new URLSearchParams(location.search).get('ref')==='123456ABCD'&&document.getElementById('invite-code')?.textContent==='123456ABCD'&&document.getElementById('inviter-code-input')?.value==='123456ABCD');assert.equal(await page.locator('#invite-code').innerText(),'123456ABCD');assert.equal(await page.locator('#inviter-code-input').inputValue(),'123456ABCD');
  // Confirm invite/referrer/copy behavior with synthetic, non-user data.
  await page.goto(BASE+'?ref=123456ABCD#invite',{waitUntil:'load'});await page.locator('#invite-details').waitFor();
  assert.equal(await page.locator('#invite-code').innerText(),'123456ABCD');
  const install=new URL(await page.locator('#android-download').getAttribute('href'));
  assert.equal(new URLSearchParams(install.searchParams.get('referrer')).get('fr_invite'),'123456ABCD');
  await action(page,'#copy-code',mobile);
  await page.waitForFunction(()=>document.getElementById('copy-status').textContent.includes('copied'));
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'123456ABCD');
  await action(page,'#invite-close',mobile);await page.waitForFunction(()=>location.hash==='#download');
  assert.equal(await page.locator('#invite-details').isVisible(),false);
  await action(page,'[data-invite-toggle].action-button',mobile);await page.locator('#invite-details').waitFor();
  await action(page,'#invite-close',mobile);
  if(full && !process.env.POLICY_SKIP_DOCS)await checkDocs(page,w,mobile);
  assert.deepEqual(errors,[],'Unexpected page JS errors');
  const languageChoices=await page.locator('#policy-language option').count();assert.equal(languageChoices,48);results.push({width:w,height:h,mode:live?'live':'candidate',roleTabs:10,rewardNames:21,languageChoices,invite:true,copy:true,legalDocuments:full&&!process.env.POLICY_SKIP_DOCS?78:0,status:'PASS'});
  console.log('PASS',w+'x'+h, '10 role tabs, 21 reward names, 48 landing languages, invite and close, no horizontal page overflow', full?'78 legal pages':'');
 }catch(e){await page.screenshot({path:path.join(shots,prefix+'-FAILED.png'),fullPage:false}).catch(()=>{});throw e;}
 finally{await ctx.close();}
}
async function testLegacyBrowserRedirect(browser){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'en-US'});
 try{
  await routes(ctx,{legacyNativeBase:false,brandAllowed:true});
  const page=await ctx.newPage();page.setDefaultTimeout(18000);
  const old=BASE+'?lang=hi#policy-agency',target=BRAND+PREFIX+'?lang=hi#policy-agency';
  await page.goto(old,{waitUntil:'load'});
  await page.waitForURL(target,{timeout:18000});
  await page.waitForFunction(()=>document.documentElement.lang==='hi'&&document.querySelector('#policy-language')?.value==='hi',null,{timeout:18000});
  assert.equal(await page.locator('#policy-agency h3').textContent(),'एजेंसी नीति');
  assert.equal(await page.locator('base').count(),0);
  if(live)await page.locator('#policy-agency').waitFor({state:'visible'});
  results.push({route:'legacy-browser-brand',language:'hi',anchor:'#policy-agency',status:'PASS'});
  console.log('PASS exact legacy browser redirect, Hindi actual text, no native base');
 }finally{await ctx.close();}
}
(async()=>{
 await waitForDeploy();
 const browser=await chromium.launch({headless:true, ...(process.env.POLICY_CHROMIUM?{executablePath:process.env.POLICY_CHROMIUM}: {})});
 try{
  await testLegacyBrowserRedirect(browser);
  for(const [w,h,mobile,full] of [[320,720,true,false],[390,844,true,true],[430,932,true,false],[768,1024,true,false],[1366,960,false,false]]){
   await testViewport(browser,w,h,mobile,full);
  }
  // A separate normal-motion context verifies that reduced-motion tests have not
  // accidentally disabled the default transition/smooth-scroll experience.
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await routes(ctx);const p=await ctx.newPage();
  await p.goto(BASE+'#policy-room-rewards',{waitUntil:'load'});
  assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'smooth');
  await ctx.close();
  fs.writeFileSync(path.join(shots,(live?'live':'candidate')+'-results.json'),JSON.stringify({revision,results},null,2));
  console.log(JSON.stringify({revision,live,results},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
