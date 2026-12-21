import test from 'node:test';
import assert from 'node:assert/strict';
import {rocketLpRows,rocketLpArgs,rocketLpReceipt,showRocketLpControls} from './owner-rocket-lp.mjs';
const rows=()=>[1,2,3,4,5].map(level=>({level,enabled:true,coins:level*100000,seconds:level*60,packets:60,distribution:'random',revision:1}));
test('five exact validated levels and whole coin/time/packet bounds',()=>{
 assert.equal(rocketLpRows(rows()).length,5);
 for(const mutate of [r=>r.pop(),r=>r[4].level=1,r=>r[0].coins=1000001,r=>r[0].seconds=29,r=>r[0].packets=61,r=>r[0].enabled='true',r=>r[0].revision=0,r=>r[0].distribution='unknown']){const r=rows();mutate(r);assert.throws(()=>rocketLpRows(r));}
});
test('changed policy args carry exact expected revision and reject no-op',()=>{
 const r=rows()[0],v={enabled:false,coins:'120000',seconds:'120',packets:'30',distribution:'equal',reason:'owner requested adjustment'};
 const a=rocketLpArgs(r,v);assert.equal(a.p_revision,1);assert.equal(a.p_coins,120000);assert.equal(a.p_enabled,false);
 assert.throws(()=>rocketLpArgs(r,{...v,seconds:'120.1'}));assert.throws(()=>rocketLpArgs(r,{...v,reason:'no'}));
 assert.throws(()=>rocketLpArgs(r,{...r,reason:'unchanged policy'}));
 assert(rocketLpReceipt({...r,enabled:false,coins:120000,seconds:120,packets:30,distribution:'equal',revision:2},a));
 assert(!rocketLpReceipt({...r,enabled:false,coins:120000,seconds:120,packets:30,distribution:'equal',revision:1},a));
});
class Element{
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.events={};this.disabled=false;this.value='';}
 append(...xs){this.children.push(...xs);}replaceChildren(...xs){this.children=xs;}setAttribute(k,v){this[k]=v;}addEventListener(k,fn){this.events[k]=fn;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}remove(){this.removed=true;}
}
function setup({delay=0,badReceipt=false}={}){
 const document={body:new Element('body'),createElement:t=>new Element(t),querySelectorAll:()=>[]},calls=[];let changed,policy=rows(),actor='owner-a';
 const client={supabaseUrl:'https://supaxsiylqysvzutwjrw.supabase.co',auth:{getSession:async()=>({data:{session:{user:{id:actor},access_token:'fixture'}}}),onAuthStateChange:fn=>{changed=fn;return {data:{subscription:{unsubscribe(){}}}};}},rpc(name,args={}){calls.push({name,args});let signal;return {setHeader(){return this;},abortSignal(s){signal=s;return this;},then(ok,no){return new Promise(resolve=>setTimeout(()=>{
 if(signal?.aborted)return resolve({error:{message:'aborted'}});
 if(name==='owner_rocket_lp_save_v1'){const r={level:args.p_level,enabled:args.p_enabled,coins:args.p_coins,seconds:args.p_seconds,packets:args.p_packets,distribution:args.p_distribution,revision:args.p_revision+1};policy=policy.map(x=>x.level===r.level?r:x);return resolve({data:badReceipt?{...r,coins:r.coins+1}:r});}
 resolve({data:name==='owner_rocket_lp_load_v1'?policy:[]});
 },delay)).then(ok,no);}};}};
 const all=()=>{const out=[];function walk(e){out.push(e);for(const c of e.children||[])walk(c);}walk(document.body);return out;};
 return {document,client,calls,all,changeActor(){actor='owner-b';changed?.('SIGNED_IN',{user:{id:actor}});}};
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,30));
test('actual dialog loads five forms and saves once with server readback',async()=>{
 const s=setup();await showRocketLpControls(s);await settle();
 assert.equal(s.all().filter(e=>e.tag==='form').length,5);
 const form=s.all().find(e=>e.tag==='form');const amount=form.children.find(e=>e.tag==='label'&&e.textContent==='Total LP coins ').children[0];const reason=form.children.find(e=>e.tag==='textarea');amount.value='140000';reason.value='qualified owner adjustment';
 form.onsubmit({preventDefault(){}});form.onsubmit({preventDefault(){}});await settle();
 assert.equal(s.calls.filter(c=>c.name==='owner_rocket_lp_save_v1').length,1);
 assert.equal(s.calls.filter(c=>c.name==='owner_rocket_lp_load_v1').length,2);
 assert(s.all().some(e=>e.textContent==='Saved and read back. Future drops use these values.'));
 s.document.body.children[0].close();
});
test('unverified save receipt retires forms and does not resend',async()=>{
 const s=setup({badReceipt:true});await showRocketLpControls(s);await settle();const form=s.all().find(e=>e.tag==='form');form.children.find(e=>e.tag==='label'&&e.textContent==='Total LP coins ').children[0].value='150000';form.children.find(e=>e.tag==='textarea').value='owner test reason';form.onsubmit({preventDefault(){}});await settle();
 assert.equal(s.all().filter(e=>e.tag==='form').length,0);assert.equal(s.calls.filter(c=>c.name==='owner_rocket_lp_save_v1').length,1);s.document.body.children[0].close();
});
test('account change closes active dialog and arbitrary backend is rejected',async()=>{
 const s=setup();await showRocketLpControls(s);await settle();s.changeActor();assert(s.document.body.children[0].removed);await assert.rejects(()=>showRocketLpControls({...s,client:{...s.client,supabaseUrl:'https://other.invalid'}}));
});
test('timeout fences late results and leaves no editable forms',async()=>{
 const s=setup({delay:30});await showRocketLpControls({...s,deadlineMs:5});await settle();assert.equal(s.all().filter(e=>e.tag==='form').length,0);assert(s.all().some(e=>String(e.textContent).includes('Outcome not verified')));s.document.body.children[0].close();
});
