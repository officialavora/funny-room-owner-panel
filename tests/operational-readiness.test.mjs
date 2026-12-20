import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {showOperationalReadiness,validOperationalReadiness} from '../operational-readiness.mjs';
import {readPanelData} from '../panel-read.js';
const require=createRequire(process.env.FR_OWNER_JSDOM_PACKAGE||new URL('./operational-readiness/package.json',import.meta.url));
const {JSDOM}=require('jsdom');
const keys=['shared_music','guest_mic','usd_instant_salary','usd_period_salary','usd_advance','usd_merchant_withdrawal','usd_company_withdrawal','usd_schedule'];
const payload=(environment='staging')=>({schema_version:1,actor_id:'fixture-owner',environment,project_ref:environment==='staging'?'supaxsiylqysvzutwjrw':'zspcgyhchaqpiyujyxqp',checked_at:'2026-12-20T12:00:00Z',runtime_certified:false,checks:keys.map(key=>({key,title:key,installed:key!=='guest_mic',enabled:key==='shared_music'?true:null,admission:key==='guest_mic'?'missing':key==='usd_advance'?'held':'not_applicable',detail:'Server readback; app acceptance unverified.',control:key==='shared_music'?'sharedMusic':null}))});
function fixture({environment='Staging',reply=payload(environment.toLowerCase()),changedAccount=false,hold=false,holdAuth=false,deadlineMs=1000}={}){
 const dom=new JSDOM('<main></main>'),root=dom.window.document.querySelector('main'),calls=[],navigation=[];let active=true,reads=0,release;
 const client={auth:{getUser:async()=>{reads++;if(holdAuth)await new Promise(r=>release=r);return {data:{user:{id:changedAccount&&reads>1?'different-owner':'fixture-owner'}}};}},rpc:async(name,args)=>{calls.push({name,args});if(hold)await new Promise(r=>release=r);return {data:reply,error:null};}};
 const work=showOperationalReadiness({root,client,isCurrent:()=>active,environment,navigate:name=>navigation.push(name),deadlineMs});
 return {root,calls,navigation,work,retire:()=>active=false,release:()=>release?.()};
}
test('both environments show the same feature rows and dispatch only the bound read RPC',async()=>{
 for(const environment of ['Staging','Production']){const f=fixture({environment});await f.work;assert.deepEqual(f.calls,[{name:'owner_read_operational_readiness_v1',args:{p_environment:environment.toLowerCase()}}]);assert.equal(f.root.querySelectorAll('tr').length,9);assert.match(f.root.textContent,/App\/device acceptance remains unverified/);assert.match(f.root.textContent,/Server switch ON/);const button=[...f.root.querySelectorAll('button')].find(x=>x.textContent==='Open shared music controls');button.onclick();assert.deepEqual(f.navigation,['sharedMusic']);assert.equal(f.calls.length,1);}
});
test('held admission is visible even if a panel preference is ON',async()=>{const r=payload();r.checks[2]={...r.checks[2],enabled:true,admission:'held'};const f=fixture({reply:r});await f.work;const row=[...f.root.querySelectorAll('tr')].find(x=>x.textContent.includes('usd_instant_salary'));assert.match(row.textContent,/Server admission held/);assert(!row.textContent.includes('Server switch ON'));});
test('cross-account, cross-environment, spoofed certification and arbitrary navigation are rejected',async()=>{
 for(const change of [{actor_id:'other'},{environment:'production'},{project_ref:'zspcgyhchaqpiyujyxqp'},{runtime_certified:true},{checks:[...payload().checks.slice(1),payload().checks[1]]},{checks:payload().checks.map((x,i)=>i?x:{...x,control:'unsafe-route'})}]){const f=fixture({reply:{...payload(),...change}});await f.work;assert.equal(f.root.querySelector('table'),null);assert.match(f.root.textContent,/could not be verified/);}
});
test('untrusted server descriptions render as text and never executable markup',async()=>{const r=payload();r.checks[0].detail='<img src=x onerror=alert(1)>';const f=fixture({reply:r});await f.work;assert.equal(f.root.querySelector('img'),null);assert.match(f.root.textContent,/<img src=x/);});
test('account replacement while reading prevents returned data rendering',async()=>{const f=fixture({changedAccount:true});await f.work;assert.equal(f.root.querySelector('table'),null);});
test('retired navigation discards an otherwise successful response',async()=>{const f=fixture({hold:true});await new Promise(r=>setImmediate(r));f.retire();f.release();await f.work;assert.equal(f.root.querySelector('table'),null);});
test('ignored transport abort settles once and cannot later render a result',async()=>{const f=fixture({hold:true,deadlineMs:15});await f.work;assert.match(f.root.textContent,/could not be verified/);f.release();await new Promise(r=>setImmediate(r));assert.equal(f.root.querySelector('table'),null);assert.equal(f.calls.length,1);});
test('auth deadline prevents a delayed authentication read from dispatching a request',async()=>{const f=fixture({holdAuth:true,deadlineMs:15});await f.work;f.release();await new Promise(r=>setImmediate(r));assert.equal(f.calls.length,0);assert.equal(f.root.querySelector('table'),null);});
test('new bounded read does not allow arbitrary privileged operations through page read helper',async()=>{let called=false;await assert.rejects(readPanelData({rpc:()=>{called=true;}},'owner_set_usd_instant_salary_gate_v1'),/Unsupported page read/);assert.equal(called,false);});
test('malformed readiness state cannot masquerade as installed or enabled',()=>{for(const change of [{installed:'true'},{enabled:'true'},{admission:'ready'},{detail:null}]){const r=payload();r.checks[0]={...r.checks[0],...change};assert.equal(validOperationalReadiness(r,{actor:'fixture-owner',environment:'staging'}),false);}});
