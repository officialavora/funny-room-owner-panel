import {test} from 'node:test';
import assert from 'node:assert/strict';
import {showOwnerVoiceProviderPage} from './owner-voice-provider-page.mjs';
class Element{
 constructor(doc,tag='root'){this.ownerDocument=doc;this.tag=tag;this.child=[];this.value='';this.disabled=false;this.textContent='';}
 append(...a){this.child.push(...a);} replaceChildren(...a){this.child=a;}setAttribute(){}
 contains(n){return this===n||this.child.some(x=>x.contains(n));}
 all(){return [this,...this.child.flatMap(c=>c.all())];}
}
async function mount(activation,backend={},preflight={}){
 const doc={createElement:t=>new Element(doc,t)},root=new Element(doc),calls=[];
 await showOwnerVoiceProviderPage({root,isCurrent:()=>true,environment:'staging',rpc:async(n)=>{
  calls.push(n);if(n==='owner_load_voice_provider_prepare_v1')return {environment:'staging',ownerRole:'founder',revision:1,canPrepare:true,desiredProvider:'tencent',profiles:{},voiceConnected:false,activeProvider:null,mediaTestOnly:true};
  if(n==='owner_load_voice_activation_v1')return {prepareRevision:1,runtimeRevision:1,enabled:false,activeProvider:null,canActivate:false,readiness:'media_voice_off_test_pending',...activation};
  if(n==='owner_load_stage_voice_backend_v1')return {environment:'staging',prepareRevision:1,routingEnabled:!!activation?.enabled,databaseExecutorInstalled:true,runtimeRoleMembershipObserved:false,roomMappingPresent:false,hardwareProofStorageInstalled:true,vendorConnection:'not_verified',remainingMinutes:'unknown',...backend};
  if(n==='owner_preflight_voice_switch_v1')return {provider:'tencent',preparedRevision:1,runtimeRevision:1,routingChanged:false,status:'blocked',...preflight};
  throw Error('unexpected write');
 }});await new Promise(r=>setImmediate(r));return {root,calls};
}
test('next Tencent and active Agora are distinct and opening page does not write',async()=>{
 const {root,calls}=await mount({enabled:true,activeProvider:'agora'}),texts=root.all().map(x=>x.textContent);
 assert(texts.includes('Next selected company: Tencent RTC'));assert(texts.includes('Current voice company: Agora'));
 assert.deepEqual(calls,['owner_load_voice_provider_prepare_v1','owner_load_voice_activation_v1','owner_load_stage_voice_backend_v1','owner_preflight_voice_switch_v1']);
});
test('OFF readback cannot display selected Tencent as active',async()=>{
 const {root}=await mount();assert(root.all().some(x=>x.textContent==='Current voice company: OFF'));
});
for(const bad of [{enabled:true,activeProvider:'other'},{enabled:false,activeProvider:'agora'},{enabled:true,activeProvider:null}])
 test('contradictory runtime readback disables activation '+JSON.stringify(bad),async()=>{
  const {root}=await mount(bad);assert(root.all().some(x=>x.textContent==='Current voice company: unverified'));
  assert(root.all().find(x=>x.tag==='button'&&/^Turn voice/.test(x.textContent)).disabled);
 });

test('OFF backend shows scoped role and allowance unknown with no switch call',async()=>{const {root,calls}=await mount();assert(root.all().some(x=>x.textContent.includes('scoped runtime roles not observed')&&x.textContent.includes('remaining provider minutes are unverified')));assert(!calls.includes('owner_preflight_voice_switch_v1'));});
test('active different company blocked handoff status only',async()=>{const {root,calls}=await mount({enabled:true,activeProvider:'agora'});assert(root.all().some(x=>x.textContent.includes('Provider handoff blocked. This preflight made no routing change; reopen to verify current routing.')));assert(calls.every(x=>x.startsWith('owner_load_')||x==='owner_preflight_voice_switch_v1'));});
test('ready preflight never sends switch',async()=>{const {root,calls}=await mount({enabled:true,activeProvider:'agora'},{},{status:'ready'});assert(root.all().some(x=>x.textContent.includes('Legacy handoff preflight returned ready; separate verified v2 admission is still required. No switch was requested.')));assert(!calls.some(x=>x.includes('request_voice_switch')));});
for(const b of [{environment:'production'},{prepareRevision:2},{routingEnabled:true},{vendorConnection:'verified'},{remainingMinutes:123},{runtimeRoleMembershipObserved:null}])test('reject inconsistent backend '+JSON.stringify(b),async()=>{const {root,calls}=await mount(undefined,b);assert(root.all().some(x=>x.textContent.includes('Backend evidence could not be verified')));assert(!calls.includes('owner_preflight_voice_switch_v1'));});
for(const pre of [{routingChanged:true},{preparedRevision:2},{provider:'agora'},{status:'unknown'}])test('reject inconsistent handoff '+JSON.stringify(pre),async()=>{const {root}=await mount({enabled:true,activeProvider:'agora'},{},pre);assert(root.all().some(x=>x.textContent.includes('Provider handoff could not be verified')));});
test('navigation invalidation ignores late backend response',async()=>{let current=true,resolveBackend;const doc={createElement:t=>new Element(doc,t)},root=new Element(doc),calls=[];await showOwnerVoiceProviderPage({root,isCurrent:()=>current,environment:'staging',rpc:async(n)=>{calls.push(n);if(n==='owner_load_voice_provider_prepare_v1')return {environment:'staging',ownerRole:'founder',revision:1,canPrepare:true,desiredProvider:'tencent',profiles:{},voiceConnected:false,activeProvider:null,mediaTestOnly:true};if(n==='owner_load_voice_activation_v1')return {prepareRevision:1,runtimeRevision:1,enabled:true,activeProvider:'agora',canActivate:false,readiness:'provider_evidence_missing'};if(n==='owner_load_stage_voice_backend_v1')return new Promise(r=>{resolveBackend=r});throw Error('unexpected request');}});await new Promise(r=>setImmediate(r));assert.equal(typeof resolveBackend,'function');current=false;resolveBackend({environment:'staging',prepareRevision:1,routingEnabled:true,databaseExecutorInstalled:true,runtimeRoleMembershipObserved:true,roomMappingPresent:true,hardwareProofStorageInstalled:true,vendorConnection:'not_verified',remainingMinutes:'unknown'});await new Promise(r=>setImmediate(r));assert(!calls.includes('owner_preflight_voice_switch_v1'));assert(!root.all().some(x=>x.textContent.includes('runtime roles observed')));});