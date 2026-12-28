import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=process.argv[2]||process.cwd(),read=f=>fs.readFileSync(path.join(root,'download',f),'utf8');
let checks=0;const check=(a,b)=>{assert.deepEqual(a,b);checks++};
const toUri=(s,salt='')=>'data:text/javascript;base64,'+Buffer.from(s+'\n//'+salt).toString('base64');
const src=read('global-role-pay-live-v2.mjs');let serial=0;
const fresh=()=>import(toUri(src,'fresh-'+(++serial)));
const m=await fresh();
const now=Date.parse('2026-12-28T21:31:58.672Z');
const s={schema:2,environment:'production',observed_at:new Date(now).toISOString(),revision:'69790865f07468fc45fc5e1bd08bc7de',scope:'global',currency:'USD',host_instant_verified:true,agency_minimum_enabled:true,agency_minimum_usd_minor:'10000',agency_uniform_rate_bps:2000,bd_policy_enabled:true,bd_release_enabled:false,bd_minimum_usd_minor:'30000',bd_minimum_basis:'agency_commission',bd_rate_percent:'5',bd_example_base:'eligible_host_salary_plus_earned_agency_commission',commission_automation:{agency_owner:'scheduled',bd:'scheduled'},rows:[{target_coins:'5000000',host_usd_minor:'250',agency_usd_minor:'50',bd_calculated_usd_minor:'15',bd_qualified_example_usd_minor:null},{target_coins:'5000000000',host_usd_minor:'250000',agency_usd_minor:'50000',bd_calculated_usd_minor:'15000',bd_qualified_example_usd_minor:'15000'}]};
const good=m.validateGlobalRolePay(s,now);check(good.rows.length,2);check(good.hostInstant,true);check(good.agencyMinimum,10000);check(good.bdMinimum,30000);check(good.bdAutoRelease,false);check(good.commissionAutomation,{agency_owner:'scheduled',bd:'scheduled'});
check(m.agencySnapshotFromGlobal(good).automation,'scheduled');check(m.bdSnapshotFromGlobal(good).automation,'scheduled');check(m.hostSnapshotFromGlobal(good).tiers[0],{minimumCoins:5000000,hostUsdMinor:250});
for(const state of ['active','scheduled','paused','unverified']){const r=m.validateGlobalRolePay({...s,commission_automation:{agency_owner:state,bd:state}},now);check(r.commissionAutomation.bd,state);const label=m.automationStatusCopy(state,'en');check(label.lang,'en');assert(label.text.length>10);checks++;}
check(m.automationStatusCopy('scheduled','hi').lang,'hi');check(m.automationStatusCopy('scheduled','fr').lang,'en');assert.match(m.automationStatusCopy('scheduled','en').text,/not active yet/);checks++;assert.match(m.automationStatusCopy('unverified','en').text,/could not be verified/);checks++;
const bads=[{...s,schema:1},{...s,environment:'staging'},{...s,currency:'COIN'},{...s,revision:'bad'},{...s,observed_at:new Date(now-60001).toISOString()},{...s,observed_at:new Date(now+3001).toISOString()},{...s,commission_automation:{agency_owner:'scheduled'}},{...s,commission_automation:{agency_owner:'active',bd:'unknown'}},{...s,commission_automation:{agency_owner:'scheduled',bd:'scheduled',staff:'active'}},{...s,actor_id:'synthetic-private'},{...s,rows:[...s.rows].reverse()},{...s,rows:[{...s.rows[0],target_coins:'-1'}]},{...s,rows:[{...s.rows[0],host_usd_minor:'900000000000001'}]},{...s,rows:[{...s.rows[0],bd_qualified_example_usd_minor:'16'}]},{...s,bd_policy_enabled:false}];
for(const b of bads)check(m.validateGlobalRolePay(b,now),null);
const page='https://officialavora.github.io/funny-room-owner-panel/download/?lang=en#policy-all',win={location:{href:page},AbortSignal};
const response=(payload,over={})=>({ok:true,redirected:false,url:'https://zspcgyhchaqpiyujyxqp.supabase.co/rest/v1/rpc/read_public_global_role_pay_v2',headers:{get:()=> 'application/json'},text:async()=>JSON.stringify(payload),...over});
let calls=0,currentNow=now,payload=s;
const fetcher=async(url,opt)=>{calls++;assert.match(url,/read_public_global_role_pay_v2$/);assert.equal(opt.credentials,'omit');assert.equal(opt.redirect,'error');assert.equal(opt.cache,'no-store');assert.equal(opt.method,'GET');assert(!Object.keys(opt.headers).some(k=>k.toLowerCase()==='authorization'));return response(payload)};
const r=await fresh();check((await r.readGlobalRolePay(win,fetcher,()=>currentNow)).commissionAutomation.bd,'scheduled');check(calls,1);
currentNow+=10000;check((await r.readGlobalRolePay(win,fetcher,()=>currentNow)).commissionAutomation.bd,'scheduled');check(calls,1);
currentNow=now+31000;payload={...s,observed_at:new Date(currentNow).toISOString(),revision:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',commission_automation:{agency_owner:'active',bd:'paused'}};check((await r.readGlobalRolePay(win,fetcher,()=>currentNow)).commissionAutomation.bd,'paused');check(calls,2);
for(const href of ['https://funnyroom.aquazal.com/','https://evil.invalid/funny-room-owner-panel/download/','https://officialavora.github.io/funny-room-owner-panel/','https://abc@officialavora.github.io/funny-room-owner-panel/download/']){const z=await fresh();let c=0;check(await z.readGlobalRolePay({location:{href}},async()=>{c++;return response(s)},()=>now),null);check(c,0);}
for(const resp of [response(s,{ok:false}),response(s,{redirected:true}),response(s,{url:'https://evil.invalid/'}),response(s,{headers:{get:()=> 'text/html'}}),response({...s,schema:1})]){const z=await fresh();check(await z.readGlobalRolePay(win,async()=>resp,()=>now),null);}
const z=await fresh();check(await z.readGlobalRolePay(win,async()=>{throw Error('offline')},()=>now),null);
const globalUri=toUri(src,'render');
const rewire=file=>read(file).replace(/'\.\/global-role-pay-live-v2\.mjs\?[^']+'/,"'"+globalUri+"'");
const renderer=await import(toUri(rewire('role-pay-public.mjs'),'role'));
await import(toUri(rewire('host-instant-public.mjs'),'host'));await import(toUri(rewire('combined-role-policy.mjs'),'all'));checks+=2;
function node(tag){return {tag,children:[],textContent:'',attrs:{},appendChild(n){this.children.push(n)},append(...ns){this.children.push(...ns)},setAttribute(k,v){this.attrs[k]=v},replaceChildren(...ns){this.children=ns}}}
const doc={createElement:node};const rootNode=node('root');rootNode.ownerDocument=doc;
renderer.renderRolePay(rootNode,'agency',m.agencySnapshotFromGlobal(good),{lang:'en',now});const notice=rootNode.children[0].children[1];assert.match(notice.textContent,/scheduled; not active yet/i);checks++;
renderer.renderRolePay(rootNode,'bd',m.bdSnapshotFromGlobal(good),{lang:'hi',now});check(rootNode.children[0].children[1].lang,'hi');
renderer.renderRolePay(rootNode,'bd',m.bdSnapshotFromGlobal(good),{lang:'en',now:now+60001});assert.match(rootNode.children[0].children[1].textContent,/could not be verified/i);checks++;
const html=read('index.html');assert(html.includes('BDM reference plan only. No currently published payable BDM terms.'));checks++;check((html.match(/No salary or commission terms are published here\./g)||[]).length,2);
for(const f of ['role-pay-public.mjs','host-instant-public.mjs','combined-role-policy.mjs'])assert.match(read(f),/global-role-pay-live-v2\.mjs\?v=20261228-global-role-pay-v2-automation/);checks+=3;
console.log('Public role policy V2 dynamic synthetic cases PASS',checks);
