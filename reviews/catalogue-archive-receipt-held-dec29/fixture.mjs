import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const root=process.argv[2]||process.cwd(),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const h=await import('data:text/javascript;base64,'+Buffer.from(read('catalogue-save-guard.mjs')).toString('base64'));let tests=0;const eq=(a,b)=>{assert.deepEqual(a,b);tests++};
const actor='10000000-0000-4000-8000-000000000001',actor2='10000000-0000-4000-8000-000000000002',id='20000000-0000-4000-8000-000000000001';
const prod='https://zspcgyhchaqpiyujyxqp.supabase.co',stage='https://supaxsiylqysvzutwjrw.supabase.co';
let a=actor,live=true;const client={supabaseUrl:prod,auth:{getSession:async()=>({data:{session:{user:{id:a}}}})}};
const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const open=(c=client)=>h.catalogueWriteJournal({client:c,isCurrent:()=>live,storage});
eq(h.activeEditLabel(true),'Edit / archive');eq(h.activeEditLabel(false),'Edit / restore');eq(h.activeEditLabel(false,'emoji'),'Edit emoji / restore');
const gift={name:'Gift',category:'standard',asset_key:'🎁',effect_kind:'standard',effect_asset_url:null,sound_url:null,coin_price:1000,diamond_value:0,effect_duration_ms:4000,custom_combo_max:10,sort_order:1,min_vip_level:0,active:false,featured:false,allow_custom_combo:true,combo_quantities:[1,10]};
const old={id,slug:'fixture-gift',policy_version:3};
const receipt={...gift,id,slug:'fixture-gift',policy_version:4};
eq(h.giftReceiptMatches(receipt,gift,old),true);eq(h.giftReceiptMatches({...receipt,policy_version:1},gift,null),true);
for(const bad of [{...receipt,id:actor},{...receipt,slug:'other'},{...receipt,policy_version:3},{...receipt,active:true},{...receipt,coin_price:2000},{...receipt,combo_quantities:[10,1]},{...receipt,name:'other'},{...receipt,effect_asset_url:'https://other.invalid/'}])eq(h.giftReceiptMatches(bad,gift,old),false);
const prop={code:'fixture-frame',kind:'frame',name:'Frame',tier:'standard',asset_url:null,sound_url:null,sound_key:null,visual:{a:1,b:{z:2}},price_coins:0,duration_days:30,sort_order:1,purchasable:false,active:false};
eq(h.propReceiptMatches({...prop,visual:{b:{z:2},a:1}},prop),true);eq(h.propReceiptMatches({...prop,price_coins:'0'},prop),true);
for(const bad of [{...prop,code:'other'},{...prop,kind:'entry'},{...prop,active:true},{...prop,purchasable:true},{...prop,visual:{a:2}},{...prop,price_coins:999}])eq(h.propReceiptMatches(bad,prop),false);
const set={code:'fixture-set',name:'Set',category:'official',official:false,active:false,sort_order:1};eq(h.setReceiptMatches({...set,official:true},set),true);eq(h.setReceiptMatches({...set,official:false},set),false);
eq(h.setReadbackMatches({set:{...set,official:true},items:['b','a'],revision:'a'.repeat(32)},set,['a','b']),true);eq(h.setReadbackMatches({set:{...set,official:true},items:['a'],revision:'a'.repeat(32)},set,['a','b']),false);
let j=await open(),writes=0;
eq(await j.run('gift',id,async()=>{writes++;return receipt},r=>h.giftReceiptMatches(r,gift,old)),receipt);eq(map.size,0);eq(writes,1);
await assert.rejects(j.run('gift','new',async()=>{writes++;throw Error('network')},()=>true),/unconfirmed/);tests++;eq(map.size,1);
j=await open();assert.throws(()=>j.assertAvailable('gift','new'),/unconfirmed/);tests++;await assert.rejects(j.run('gift','new',async()=>{writes++;return {}},()=>true),/unconfirmed/);tests++;eq(writes,2);
await assert.rejects(j.run('gift',id,async()=>{writes++;throw Object.assign(Error('revision changed'),{code:'40001'})},()=>true),/revision changed/);tests++;eq(map.size,1);j.assertAvailable('gift',id);tests++;
await assert.rejects(j.run('prop',prop.code,async()=>{writes++;return {...prop,active:true}},r=>h.propReceiptMatches(r,prop)),/unconfirmed/);tests++;eq(map.size,2);
await assert.rejects(j.run('set',set.code,async()=>{writes++;return {...set,official:true}},async()=>false),/unconfirmed/);tests++;eq(map.size,3);
const stageJournal=await open({...client,supabaseUrl:stage});stageJournal.assertAvailable('gift','new');tests++;
a=actor2;const other=await open();other.assertAvailable('gift','new');tests++;await assert.rejects(j.run('gift','other',async()=>{writes++;return {}},()=>true),/session changed/);tests++;
a=actor;const interrupted=await open();await assert.rejects(interrupted.run('gift','other',async()=>{writes++;a=actor2;return receipt},()=>true),/unconfirmed/);tests++;eq(map.size,4);
a=actor;live=false;await assert.rejects(open(),/unavailable/);tests++;live=true;
await assert.rejects(open({...client,supabaseUrl:'https://unknown.invalid'}),/unavailable/);tests++;
const blockedStorage={...storage,setItem:()=>{throw Error('storage full')}};const badJournal=await h.catalogueWriteJournal({client,isCurrent:()=>true,storage:blockedStorage});const before=writes;await assert.rejects(badJournal.run('gift','fresh',async()=>{writes++;return receipt},()=>true),/storage full/);tests++;eq(writes,before);
for(const f of ['gift-control.js','props-control.js','emoji-control.js']){const s=read(f);assert.match(s,/activeEditLabel\(r.active/);tests++;assert(!/\.delete\(|\.remove\(\s*\[.*asset/i.test(s.replace(/uncertain\.delete\(/g,'')));tests++;}
// Real RPC SQL uses PostgreSQL left(text,n), not JS UTF-16 slices.
const unicode='😀'.repeat(80)+'tail',category='🧪'.repeat(30)+'more';
const unicodeGift={...gift,name:unicode,category};
eq(h.giftReceiptMatches({...receipt,name:'😀'.repeat(80),category:'🧪'.repeat(30)},unicodeGift,old),true);
eq(h.giftReceiptMatches({...receipt,name:'😀'.repeat(40),category:'🧪'.repeat(30)},unicodeGift,old),false);
const unicodeProp={...prop,name:unicode,tier:category};
eq(h.propReceiptMatches({...unicodeProp,name:'😀'.repeat(80),tier:'🧪'.repeat(30)},unicodeProp),true);
eq(h.propReceiptMatches({...unicodeProp,name:'😀'.repeat(40),tier:'🧪'.repeat(30)},unicodeProp),false);
// PostgreSQL btrim removes literal ASCII spaces, not NBSP/other whitespace.
const whitespace={...prop,name:' \u00a0Frame\u00a0 '};
eq(h.propReceiptMatches({...whitespace,name:'\u00a0Frame\u00a0'},whitespace),true);
eq(h.propReceiptMatches({...whitespace,name:'Frame'},whitespace),false);
// No actual storage upload, write or external request: all fakes above.
console.log('Catalogue recovery and visibility fixtures PASS',tests);
