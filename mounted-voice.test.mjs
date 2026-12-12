import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountStageOwnerRuntime,createStagePanelVoiceRpc} from './stage-owner-runtime.mjs';
import {stageVoiceConfig as conf} from './stage-voice-panel-config.mjs';
class Node {
 constructor(doc,tag='root'){this.ownerDocument=doc;this.tag=tag;this.child=[];this.value='';this.disabled=false;this.textContent='';}
 append(...a){this.child.push(...a)}
 replaceChildren(...a){this.child=a}
 setAttribute(){}
 contains(n){return this===n||this.child.some(x=>x.contains(n))}
 query(tag){return [...(tag===this.tag?[this]:[]),...this.child.flatMap(c=>c.query(tag))]}
}
const doc={createElement:t=>new Node(doc,t)};
const c={supabaseUrl:conf.url};
const make=()=>({root:new Node(doc),client:c,stageVoiceConfig:conf,isCurrent:()=>true,isFounder:()=>true,back:()=>{},toast:()=>{},
 showRuntimeSwitches:async r=>r.root.append(Object.assign(new Node(doc,'button'),{textContent:'Existing room control'}))});
test('real Settings mount adds exactly one voice switch; no write on entry',async()=>{
 const a=make(),calls=[];
 const rpc=async(n,args)=>{
  calls.push([n,args]);
  if(n==='owner_load_voice_provider_prepare_v1')return {environment:'staging',ownerRole:'founder',revision:1,canPrepare:true,desiredProvider:null,profiles:{},voiceConnected:false,activeProvider:null,mediaTestOnly:true};
  if(n==='owner_load_voice_activation_v1')return {prepareRevision:1,runtimeRevision:1,enabled:false,canActivate:false,readiness:'media_voice_off_test_pending'};
  throw Error('unexpected mutation');
 };
 await mountStageOwnerRuntime({...a,rpc});
 assert.deepEqual(calls.map(x=>x[0]),['owner_load_voice_provider_prepare_v1','owner_load_voice_activation_v1']);
 const btn=a.root.query('button');
 assert.equal(btn.filter(x=>/^Turn voice/.test(x.textContent)).length,1);
 assert(btn.find(x=>x.textContent==='Turn voice ON').disabled);
 assert(btn.some(x=>x.textContent==='Existing room control'));
});
test('Production context and non-Founder cannot render or call Stage Voice RPC',async()=>{
 const a=make();const rpc=()=>assert.fail('made a request');
 await assert.rejects(mountStageOwnerRuntime({...a,client:{supabaseUrl:'https://zspcgyhchaqpiyujyxqp.supabase.co'},rpc}));
 await assert.rejects(mountStageOwnerRuntime({...a,isFounder:()=>false,rpc}));
});
test('RPC list is narrow, and stale responses cannot be applied',async()=>{
 let current=true;
 const rpc=createStagePanelVoiceRpc({client:c,config:conf,isCurrent:()=>current,isFounder:()=>true,rpc:async()=>{current=false;return {};}});
 await assert.rejects(rpc('other',{p_environment:'staging'}));
 await assert.rejects(rpc('owner_load_voice_activation_v1',{p_environment:'production'}));
 await assert.rejects(rpc('owner_load_voice_activation_v1',{p_environment:'staging'}));
});
