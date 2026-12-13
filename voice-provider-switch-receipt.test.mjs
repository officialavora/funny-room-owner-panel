import test from 'node:test';
import assert from 'node:assert/strict';
import {showOwnerVoiceProviderPage} from './owner-voice-provider-page.mjs';
class El {
 constructor(tag,ownerDocument){this.tag=tag;this.ownerDocument=ownerDocument;this.children=[];this.textContent='';this.attrs={};}
 append(...xs){this.children.push(...xs);}
 replaceChildren(...xs){this.children=xs;}
 contains(x){return x===this||this.children.some(c=>c.contains(x));}
 setAttribute(k,v){this.attrs[k]=v;}
 find(f){return f(this)?this:this.children.map(c=>c.find(f)).find(Boolean);}
}
const mkRoot=()=>{const d={createElement:tag=>new El(tag,d)};return d.createElement('main');};
const load='owner_load_voice_activation_v1',write='owner_set_voice_activation_v1';
function result({enabled=false,activeProvider=null,runtimeRevision=1,readiness='ready_for_separate_approval'}={}){
 return {enabled,activeProvider,runtimeRevision,prepareRevision:3,readiness,canActivate:readiness==='ready_for_separate_approval'};
}
async function render({start=result(),reply=result({enabled:true,activeProvider:'cloudflare',runtimeRevision:2}),
 confirmChange=()=>true,desiredProvider='cloudflare',current=()=>true}={}){
 const root=mkRoot(), calls=[], toasts=[];let loads=0;
 await showOwnerVoiceProviderPage({root,environment:'staging',isCurrent:current,toast:m=>toasts.push(m),confirmChange,
  rpc:async(n,a)=>{calls.push([n,a]);if(n===load)return loads++===0?start:reply;if(n===write)return reply;
   return {environment:'staging',ownerRole:'founder',revision:3,canPrepare:true,desiredProvider,voiceConnected:false,activeProvider:null,mediaTestOnly:true,profiles:{}};}});
 await Promise.resolve();const button=root.find(x=>x.attrs.role==='switch');
 return {root,button,calls,toasts};
}
test('wrong supported provider is not reported as the selected company',async()=>{
 const v=await render({reply:result({enabled:true,activeProvider:'agora',runtimeRevision:2})});
 await v.button.onclick();
 assert.equal(v.toasts.length,0);
 assert(v.root.find(x=>x.textContent.startsWith('Voice switch outcome unverified')));
 assert.equal(v.calls.filter(([n])=>n===load).length,1);
});
test('exact provider and CAS revisions confirm routing, not a live call',async()=>{
 const v=await render();await v.button.onclick();
 assert.deepEqual(v.calls.find(([n])=>n===write)[1],{p_environment:'staging',p_expected_prepare:3,p_expected_runtime:1,p_enable:true});
 assert.deepEqual(v.toasts,['Voice routing ON confirmed.']);
});
test('missing evidence leaves activation disabled; no mutation',async()=>{
 const v=await render({start:result({readiness:'provider_evidence_missing'})});
 assert.equal(v.button.disabled,true);await v.button.onclick();assert(!v.calls.some(([n])=>n===write));
});
test('OFF remains available even if next provider has no evidence',async()=>{
 const v=await render({start:result({enabled:true,activeProvider:'agora',readiness:'provider_evidence_missing'}),reply:result({runtimeRevision:2,readiness:'provider_evidence_missing'})});
 assert.equal(v.button.disabled,false);await v.button.onclick();
 assert.equal(v.calls.find(([n])=>n===write)[1].p_enable,false);assert.deepEqual(v.toasts,['Voice routing OFF confirmed.']);
});
test('declining confirmation does not mutate server state',async()=>{
 const v=await render({confirmChange:()=>false});await v.button.onclick();assert(!v.calls.some(([n])=>n===write));
});
test('stale page cannot mutate server state',async()=>{
 let visible=true;const v=await render({current:()=>visible});visible=false;await v.button.onclick();assert(!v.calls.some(([n])=>n===write));
});