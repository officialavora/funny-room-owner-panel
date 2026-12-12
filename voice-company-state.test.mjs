import {test} from 'node:test';
import assert from 'node:assert/strict';
import {showOwnerVoiceProviderPage} from './owner-voice-provider-page.mjs';
class Element{
 constructor(doc,tag='root'){this.ownerDocument=doc;this.tag=tag;this.child=[];this.value='';this.disabled=false;this.textContent='';}
 append(...a){this.child.push(...a);} replaceChildren(...a){this.child=a;}setAttribute(){}
 contains(n){return this===n||this.child.some(x=>x.contains(n));}
 all(){return [this,...this.child.flatMap(c=>c.all())];}
}
async function mount(activation){
 const doc={createElement:t=>new Element(doc,t)},root=new Element(doc),calls=[];
 await showOwnerVoiceProviderPage({root,isCurrent:()=>true,environment:'staging',rpc:async(n)=>{
  calls.push(n);if(n==='owner_load_voice_provider_prepare_v1')return {environment:'staging',ownerRole:'founder',revision:1,canPrepare:true,desiredProvider:'tencent',profiles:{},voiceConnected:false,activeProvider:null,mediaTestOnly:true};
  if(n==='owner_load_voice_activation_v1')return {prepareRevision:1,runtimeRevision:1,enabled:false,activeProvider:null,canActivate:false,readiness:'media_voice_off_test_pending',...activation};
  throw Error('unexpected write');
 }});await new Promise(r=>setImmediate(r));return {root,calls};
}
test('next Tencent and active Agora are distinct and opening page does not write',async()=>{
 const {root,calls}=await mount({enabled:true,activeProvider:'agora'}),texts=root.all().map(x=>x.textContent);
 assert(texts.includes('Next selected company: Tencent RTC'));assert(texts.includes('Current voice company: Agora'));
 assert.deepEqual(calls,['owner_load_voice_provider_prepare_v1','owner_load_voice_activation_v1']);
});
test('OFF readback cannot display selected Tencent as active',async()=>{
 const {root}=await mount();assert(root.all().some(x=>x.textContent==='Current voice company: OFF'));
});
for(const bad of [{enabled:true,activeProvider:'other'},{enabled:false,activeProvider:'agora'},{enabled:true,activeProvider:null}])
 test('contradictory runtime readback disables activation '+JSON.stringify(bad),async()=>{
  const {root}=await mount(bad);assert(root.all().some(x=>x.textContent==='Current voice company: unverified'));
  assert(root.all().find(x=>x.tag==='button'&&/^Turn voice/.test(x.textContent)).disabled);
 });
