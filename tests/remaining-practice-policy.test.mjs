import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePracticeRows,practiceSaveArgs,practiceReceiptMatches} from '../owner-remaining-practice.mjs';
import {readFileSync} from 'node:fs';
const keys=['roulette','jackpot','sun_moon','tiger_pick','buffalo_charge','burst_crystal','draw_guess','snake_ladder','lion_tiger','royal_battle','domino','jackaroo','color_cards','marble_race','trick_cards'];
const rows=keys.map(key=>({key,name:key,status:'coming',active:true,enabled:false,revision:0,wallet:false}));
test('strict complete list and no wallet',()=>{assert.equal(validatePracticeRows(rows).length,15);assert.throws(()=>validatePracticeRows(rows.slice(1)));assert.throws(()=>validatePracticeRows([...rows.slice(1),rows[1]]));assert.throws(()=>validatePracticeRows([{...rows[0],wallet:true},...rows.slice(1)]));});
test('revision, reason and receipt binding',()=>{const x=practiceSaveArgs(rows[0],true,'qualification passed');assert.deepEqual(x,{p_key:'roulette',p_enabled:true,p_revision:0,p_reason:'qualification passed'});assert.ok(practiceReceiptMatches({key:'roulette',enabled:true,revision:1,wallet:false},x));assert.ok(!practiceReceiptMatches({key:'roulette',enabled:true,revision:2,wallet:false},x));assert.throws(()=>practiceSaveArgs(rows[0],true,'x'));assert.throws(()=>practiceSaveArgs({...rows[0],key:'dice'},true,'approved'));assert.throws(()=>practiceSaveArgs(rows[0],false,'unchanged'));});
test('existing panel entry and post-save readback',()=>{const s=readFileSync(new URL('../game-policy-controls.js',import.meta.url),'utf8');assert.match(s,/showRemainingPracticeControls/);const q=readFileSync(new URL('../owner-remaining-practice.mjs',import.meta.url),'utf8');assert.match(q,/owner_remaining_practice_save_v1/);assert.match(q,/owner_remaining_practice_load_v1/);assert.match(q,/setHeader\('Authorization'/);assert.match(q,/Outcome not verified/);});
import {showRemainingPracticeControls} from '../owner-remaining-practice.mjs';
class El{
 constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.attrs={};}
 append(...x){this.children.push(...x);}
 replaceChildren(...x){this.children=x;}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,v){this.handlers[k]=v;}
 showModal(){this.open=true;}
 close(){this.open=false;this.handlers.close?.();}
 remove(){this.removed=true;}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function walk(node,pred){if(pred(node))return node;for(const ch of node.children??[]){const item=walk(ch,pred);if(item)return item;}return null;}
test('mounted owner dialog: 15 OFF, explicit save and exact readback, actor retirement',async()=>{
 const doc={body:new El('body'),createElement:t=>new El(t),querySelectorAll:()=>[]};
 let saved=structuredClone(rows),writes=0,authChange;
 const client={supabaseUrl:'https://supaxsiylqysvzutwjrw.supabase.co',auth:{getSession:async()=>({data:{session:{access_token:'test-token',user:{id:'founder'}}}}),onAuthStateChange:fn=>{authChange=fn;return{data:{subscription:{unsubscribe(){}}}}}},
 rpc(name,args){const request={setHeader(k,v){assert.equal(k,'Authorization');assert.equal(v,'Bearer test-token');return this},abortSignal(){return this},then(resolve){if(name==='owner_remaining_practice_load_v1')return Promise.resolve({data:structuredClone(saved)}).then(resolve);assert.equal(name,'owner_remaining_practice_save_v1');writes++;let p=saved.find(x=>x.key===args.p_key);assert.equal(p.revision,args.p_revision);p.enabled=args.p_enabled;p.revision++;return Promise.resolve({data:{key:p.key,enabled:p.enabled,revision:p.revision,wallet:false}}).then(resolve)}};return request;}};
 await showRemainingPracticeControls({client,document:doc});await tick();await tick();
 const dialog=doc.body.children[0],getForm=()=>walk(dialog,n=>n.tag==='form');
 const form=getForm();assert.ok(form);assert.equal(writes,0);
 const enabled=walk(form,n=>n.tag==='input'),reason=walk(form,n=>n.tag==='textarea');assert.equal(enabled.checked,false);assert.equal(enabled.disabled,false);
 enabled.checked=true;reason.value='Staging practice approved';form.onsubmit({preventDefault(){}});
 await tick();await tick();assert.equal(writes,1);assert.equal(walk(getForm(),n=>n.tag==='input').checked,true);
 assert.ok(walk(dialog,n=>n.textContent==='Saved game control verified.'));
 authChange('SIGNED_OUT',null);assert.equal(dialog.removed,true);
});
test('entry cache bust links current panel source',()=>{
 const entry=readFileSync(new URL('../app.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(entry.includes('game-policy-controls.js?v=20261221-remaining-practice'));
 assert.ok(html.includes('app.js?v=20261221-gift-economy-practice'));
});
