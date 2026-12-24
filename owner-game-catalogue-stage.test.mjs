import {gameDisplayCatalogue,applyGameDisplay,legacyGameCenterRows} from './game-catalogue-layout.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogueRows,catalogueSaveArgs,catalogueReceipt,hasVerifiedHome,hasVerifiedRoom,verifiedGameCatalogueSession,showGameCatalogueDisplay} from './owner-game-catalogue-display.mjs';
const p={revision:0,home:true,room:true,rank:null,label:'Canonical name'};
const row=key=>({key,name:'Canonical name',status:'coming',active:true,category:'room',engine:'supabase',mode:null,originalOrder:240,legacyOnly:false,display:p});
const why='Approved placement test';
test('Only canonical active mapped routes; home vs room coverage is exact',()=>{
 assert.equal(hasVerifiedHome('roulette'),true);assert.equal(hasVerifiedHome('pool'),false);assert.equal(hasVerifiedRoom('pool'),true);
 assert.equal(hasVerifiedRoom('food_ferris'),false);
 assert.deepEqual(catalogueRows([row('pool'),row('food_ferris'),{...row('roulette'),active:false}]).map(r=>r.key),['pool']);
 assert.throws(()=>catalogueRows([row('pool'),row('pool')]));
});
test('Original order nullable, name read-only, unsupported placement rejected',()=>{
 assert.deepEqual(catalogueSaveArgs(row('roulette'),{home:false,room:true,rank:'',label:'fake'},why),{p_game:'roulette',p_revision:0,p_home:false,p_room:true,p_rank:null,p_label:'Canonical name',p_reason:why});
 assert.throws(()=>catalogueSaveArgs(row('pool'),{home:false,room:true,rank:''},why));
 assert.throws(()=>catalogueSaveArgs(row('food_ferris'),{home:false,room:false,rank:''},why));
 assert.throws(()=>catalogueSaveArgs(row('roulette'),{home:true,room:true,rank:'100001'},why));
 assert.throws(()=>catalogueSaveArgs(row('roulette'),{home:true,room:true,rank:''},why));
});
test('Receipt must bind current key, exact revision, unchanged admission and nullable rank',()=>{
 const old=row('pool'),args=catalogueSaveArgs(old,{home:true,room:false,rank:''},why);
 const valid={...old,display:{...p,revision:1,room:false}};
 assert.equal(catalogueReceipt(valid,args,old),true);
 for(const bad of [{...valid,status:'live'},{...valid,active:false},{...valid,key:'roulette'},{...valid,display:{...valid.display,revision:0}},{...valid,display:{...valid.display,rank:1}}])assert.equal(catalogueReceipt(bad,args,old),false);
});
test('Current mounted Owner control is separate from runtime/odds/funding; verified readback',()=>{
 const read=p=>readFileSync(new URL('./'+p,import.meta.url),'utf8');
 const launcher=read('game-policy-controls.js'),panel=read('owner-game-catalogue-display.mjs'),app=read('app.js');
 assert.match(launcher,/if\(client\.supabaseUrl==='https:\/\/supaxsiylqysvzutwjrw\.supabase\.co'\)\{[\s\S]*?showGameCatalogueDisplay\(\{client,document,isCurrent,deadlineMs\}\)/);
 assert.match(launcher,/owner_save_game_policy_workspace_v2/);
 assert.match(app,/game-policy-controls\.js\?v=20261224-stage-placement-/);
 assert.match(panel,/owner_game_catalogue_save_v1/);assert.match(panel,/owner_game_catalogue_load_v1/);
 assert.match(panel,/catalogueReceipt\(receipt,a,row\)/);
 assert.match(panel,/catalogueReceipt\(next\.find\(x=>x\.key===row\.key\),a,row\)/);
 assert.match(panel,/home\.disabled=locked\|\|!hasVerifiedHome\(row\.key\)/);
 assert.match(panel,/label\.readOnly=true/);assert.match(panel,/editEnabled=false/);assert.match(panel,/!editEnabled/);assert.match(panel,/Original catalogue sort order/);assert.match(panel,/globalThis\.confirm/);
 assert.doesNotMatch(panel,/owner_save_game_policy_workspace|owner_.*odds|wallet.*rpc|\.insert\(|\.update\(|\.delete\(/);
});

test('unmodified, null-rank or unqualified catalogue settings preserve original tile labels and order',()=>{
 const entries=[{id:'remaining_roulette_practice',name:'Original roulette'},{id:'ludo_free_online',name:'Local Ludo'},{id:'remaining_jackpot_practice',name:'Original jackpot'},{id:'other_original',name:'Other original'}];
 assert.deepEqual(applyGameDisplay(entries,{},'home'),entries);
 const p={...row('roulette').display,revision:1,label:'Color Roulette'};
 const canonical=[{game_key:'roulette',name:'Color Roulette',status:'coming',config:{wallet_wagering:false,presentation_v1:p}}];
 assert.deepEqual(applyGameDisplay(entries,gameDisplayCatalogue(canonical),'home'),entries);
 const unknown={game_key:'other_original',name:'Other original',status:'coming',config:{wallet_wagering:false,presentation_v1:{...p,label:'Other original',home:false,rank:0}}};
 const badLabel={...canonical[0],config:{...canonical[0].config,presentation_v1:{...p,label:'spoof',home:false}}};
 for(const bad of [badLabel,unknown,{...canonical[0],status:'live'},{...canonical[0],config:{...canonical[0].config,wallet_wagering:true}}])assert.deepEqual(gameDisplayCatalogue([bad]),{});
 assert.throws(()=>catalogueRows([{...row('roulette'),display:{...p,label:'spoof'}}]));
 const settings={ludo:{...p,home:true,room:false,rank:0,label:'Ludo'}};
 assert.deepEqual(applyGameDisplay(entries,settings,'home'),entries);
 assert.equal(applyGameDisplay(entries,settings,'room').some(x=>x.id==='ludo_free_online'),false);
 const legacy=[{key:'roulette',name:'Canonical roulette'},{key:'ludo',name:'Canonical Ludo'},{key:'other_original',name:'Original other'}];
 assert.deepEqual(applyGameDisplay(legacy,settings,'home',{legacy:true}),legacy);
 assert.equal(applyGameDisplay(legacy,{roulette:{...p,label:'fake',rank:0}},'room',{legacy:true})[0].name,'Canonical roulette');
});
test('explicit qualified hide/order only, unchanged unrelated entries',()=>{
 const entries=[{id:'remaining_roulette_practice',name:'R'},{id:'remaining_jackpot_practice',name:'J'},{id:'other_original',name:'O'}];const p={revision:1,home:true,room:true,rank:0,label:'Room Jackpot'};
 const data=[{game_key:'jackpot',name:'Room Jackpot',status:'coming',config:{wallet_wagering:false,presentation_v1:p}}];
 assert.deepEqual(applyGameDisplay(entries,gameDisplayCatalogue(data),'home').map(x=>x.name),['J','R','O']);
 assert.deepEqual(applyGameDisplay(entries,gameDisplayCatalogue([{...data[0],config:{wallet_wagering:false,presentation_v1:{...p,home:false}}}]),'home').map(x=>x.name),['R','O']);
});
test('exact token actor and project issuer, never anonymous or cross-lane',()=>{
 const stage='https://supaxsiylqysvzutwjrw.supabase.co',prod='https://zspcgyhchaqpiyujyxqp.supabase.co';
 const actor='fixture',s=(iss,sub=actor,anonymous=false)=>({user:{id:actor},access_token:'x.'+Buffer.from(JSON.stringify({iss,sub,is_anonymous:anonymous})).toString('base64url')+'.x'});
 assert.equal(verifiedGameCatalogueSession(s(stage+'/auth/v1'),stage),true);assert.equal(verifiedGameCatalogueSession(s(prod+'/auth/v1'),prod),false);
 for(const bad of [s(prod+'/auth/v1'),s(stage+'/auth/v1','other'),s(stage+'/auth/v1',actor,true),s(stage+'/auth/v1',actor,'true'),{user:{id:actor},access_token:'garbage'}])assert.equal(verifiedGameCatalogueSession(bad,stage),false);
});

test('Stage dialog opens readonly; only explicit edit and save confirmation dispatch current revision',async()=>{
 const stage='https://supaxsiylqysvzutwjrw.supabase.co',actor='fixture-founder',raw={...row('roulette'),name:'Color Roulette',display:{...p,label:'Color Roulette'}};
 class Node{constructor(tag){this.tag=tag;this.children=[];this.value='';this.events={};this.disabled=false;this.textContent='';}append(...items){for(const x of items){x.parent=this;this.children.push(x)}}replaceChildren(){this.children=[]}setAttribute(k,v){this[k]=v}addEventListener(k,fn){this.events[k]=fn}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}showModal(){}close(){this.events.close?.()}}
 const doc={body:new Node('body'),createElement:t=>new Node(t),querySelectorAll:()=>[]};
 const deep=x=>[x,...x.children.flatMap(deep)],nodes=()=>deep(doc.body),button=t=>nodes().find(x=>x.tag==='button'&&x.textContent===t);
 const calls=[];let saved=false;const session={user:{id:actor},access_token:'x.'+Buffer.from(JSON.stringify({iss:stage+'/auth/v1',sub:actor,is_anonymous:false})).toString('base64url')+'.x'};
 const result=()=>({...raw,display:{...raw.display,revision:1,home:false}});
 const client={supabaseUrl:stage,auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc(name,args){calls.push([name,args]);let response;if(name==='owner_game_catalogue_load_v1')response={data:[saved?result():raw],error:null};else{saved=true;response={data:result(),error:null}}const req={setHeader:()=>req,abortSignal:()=>req,then:(a,b)=>Promise.resolve(response).then(a,b)};return req;}};
 const settle=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate)};
 const previous=globalThis.confirm;let approve=false;globalThis.confirm=()=>approve;
 try{
  await assert.rejects(()=>showGameCatalogueDisplay({client:{...client,supabaseUrl:'https://zspcgyhchaqpiyujyxqp.supabase.co'},document:doc}),/Official scoped/);
  await showGameCatalogueDisplay({client,document:doc});await settle();
  assert.deepEqual(calls.map(x=>x[0]),['owner_game_catalogue_load_v1']);
  assert.equal(button('Save presentation').disabled,true);
  assert.ok(nodes().map(x=>x.textContent).join(' ').includes('Original catalogue sort order 240'));
  button('Enable Stage placement editing').onclick();assert.equal(button('Save presentation').disabled,true);
  approve=true;button('Enable Stage placement editing').onclick();assert.equal(button('Save presentation').disabled,false);
  const form=nodes().find(x=>x.tag==='form'&&x['data-game-catalogue-key']==='roulette');
  const children=deep(form);children.find(x=>x.type==='checkbox').checked=false;children.find(x=>x.tag==='textarea').value='fixture explicit stage display only';
  approve=false;form.onsubmit({preventDefault(){}});await settle();assert.equal(calls.length,1);
  approve=true;form.onsubmit({preventDefault(){}});await settle();
  assert.deepEqual(calls.map(x=>x[0]),['owner_game_catalogue_load_v1','owner_game_catalogue_save_v1','owner_game_catalogue_load_v1']);
  assert.equal(calls[1][1].p_revision,0);assert.equal(calls[1][1].p_home,false);assert.equal(button('Save presentation').disabled,true);
  button('Close').onclick();assert.equal(doc.body.children.length,0);
 }finally{globalThis.confirm=previous;}
});
