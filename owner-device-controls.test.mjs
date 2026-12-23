import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnerDeviceLookup,permanentId,projectDeviceRead,mountOwnerDeviceLookup,DEVICE_HOLD,adaptOfficialDeviceLookupV1,createOwnerDeviceReadTransport} from './owner-device-controls.mjs';
const base=()=>({environment:'staging',founderVerified:true,actorKey:'operator-local-opaque',sessionRevision:'fresh-verified-session'});
const observation=(id='100701',env='staging')=>({
 schema:'owner-device-lookup-v1',environment:env,public_id:id,
 observed_links:[{public_id:'100702',role_key:'host',device_key:'secret-fingerprint',user_id:'secret-uuid',push_token:'secret-push'}],
 official_binding:{state:'unavailable',linked_ids:[{public_id:'100703',role_key:'bd'}],account_diagnostics:'secret-trust'},
 raw_session_token:'secret-token',serial_number:'secret-serial'
});
const verified=(id='100701')=>({...observation(id),
 capabilities:{schema:'owner-device-official-enrollment-v1',officialBindingRead:true,officialResetPreview:true},
 official_binding:{state:'verified',verification:'server_verified',public_id:id,official_registered_public_id:id,linked_ids:[{public_id:'100703',role_key:'agency_owner',enrollment_receipt:'secret-authz'}]}
});
test('canonical exact ID, lossless bigint string, excludes ambiguous forms',()=>{
 assert.equal(permanentId(' 100701 '),'100701');assert.equal(permanentId('9223372036854775807'),'9223372036854775807');
 for(const id of ['00100701','1e5','100701.0','+123','-1','0','9223372036854775808','10 01','１２３',9007199254740992,null])assert.throws(()=>permanentId(id));
});
test('observed associations remain separate; drops raw device or identity identifiers',()=>{
 const data=projectDeviceRead(observation(),{environment:'staging',publicId:'100701'});
 assert.deepEqual(data.observed,[{publicId:'100702',role:'Host'}]);
 assert.deepEqual(data.verifiedLinks,[]);assert.equal(data.officialState,'unavailable');assert.equal(data.resetPreviewAvailable,false);
 assert.ok(!JSON.stringify(data).includes('secret'));assert.ok(!JSON.stringify(data).includes('100703'));
 const claimed={...observation(),official_binding:{state:'verified',verification:'server_verified',public_id:'100701'}};
 assert.equal(projectDeviceRead(claimed,{environment:'staging',publicId:'100701'}).officialState,'unavailable');
});
test('read and refresh are distinct calls for exactly the same signed context and ID',async()=>{
 let context=base();const calls=[];
 const m=createOwnerDeviceLookup({getContext:()=>context,read:async x=>{calls.push({...x});return observation(x.publicId,x.environment);}});
 assert.equal((await m.refresh()).phase,'invalid');assert.equal(calls.length,0);
 assert.equal((await m.lookup('100701')).phase,'ready');assert.equal((await m.refresh()).phase,'ready');
 assert.deepEqual(calls,[{environment:'staging',publicId:'100701',kind:'lookup'},{environment:'staging',publicId:'100701',kind:'refresh'}]);
 assert.equal(m.resetPreview().message,DEVICE_HOLD);assert.equal(calls.length,2);
 context={...context,sessionRevision:'rotated'};assert.equal(m.getState().phase,'idle');
 assert.equal((await m.refresh()).phase,'invalid');assert.equal(calls.length,2);
});
test('verified signed scope required, checks server response subject, never exposes arbitrary errors',async()=>{
 let context=base();let read=async()=>observation('100777','production');
 const m=createOwnerDeviceLookup({getContext:()=>context,read:x=>read(x)});
 assert.equal((await m.lookup('100701')).phase,'error');
 read=async()=>{throw Error('secret raw backend diagnostics');};
 assert.equal((await m.refresh()).phase,'error');assert.ok(!m.getState().message.includes('secret'));
 context={...context,founderVerified:false};assert.equal((await m.lookup('100701')).phase,'hold');
 const noEndpoint=createOwnerDeviceLookup({getContext:base});assert.equal((await noEndpoint.lookup('100701')).phase,'hold');
});
test('stale lookups never repaint after new ID or when the verified initiator changes',async()=>{
 let context=base();const delayed=[];
 const m=createOwnerDeviceLookup({getContext:()=>context,read:args=>new Promise(resolve=>delayed.push({args,resolve}))});
 const first=m.lookup('100701'), second=m.lookup('100702');
 delayed[1].resolve(observation('100702'));await second;
 delayed[0].resolve(observation('100701'));await first;
 assert.equal(m.getState().data.publicId,'100702');
 const third=m.refresh();context={...context,actorKey:'another verified Founder'};
 delayed[2].resolve(observation('100702'));await third;
 assert.equal(m.getState().data,null);assert.equal(m.resetPreview().status,'hold');
});
test('reset is only a local plan when exact server-provided enrollment is verified',async()=>{
 const context=base();let reads=0;
 const m=createOwnerDeviceLookup({getContext:()=>context,read:async()=>{reads++;return verified();}});
 const s=await m.lookup('100701');assert.equal(s.data.officialState,'verified');
 assert.deepEqual(s.data.verifiedLinks,[{publicId:'100703',role:'Agency'}]);assert.ok(!JSON.stringify(s.data).includes('secret'));
 assert.equal(m.resetPreview().status,'preview');assert.equal(reads,1);
 const unsupported={...verified(),capabilities:{...verified().capabilities,officialResetPreview:false}};
 assert.equal(projectDeviceRead(unsupported,{environment:'staging',publicId:'100701'}).resetPreviewAvailable,false);
 const foreign={...verified(),official_binding:{...verified().official_binding,public_id:'100799'}};
 assert.equal(projectDeviceRead(foreign,{environment:'staging',publicId:'100701'}).officialState,'unavailable');
});
test('DOM adapter keeps observed versus verified sections clear and never injects raw markup',async()=>{
 class Node{constructor(tag){this.tag=tag;this.children=[];this.events={};}append(...items){for(const x of items){x.parent=this;this.children.push(x);}}setAttribute(){}replaceChildren(){this.children=[];}remove(){this.parent.children=this.parent.children.filter(x=>x!==this);}addEventListener(k,fn){this.events[k]=fn;}}
 const root=new Node('root');
 const active=mountOwnerDeviceLookup(root,{document:{createElement:t=>new Node(t)},getContext:base,read:async()=>observation()});
 const deep=x=>[x,...x.children.flatMap(deep)];
 await active.model.lookup('100701');
 const choices=deep(root);const content=choices.map(x=>x.textContent).join(' ');
 assert.ok(content.includes('Observed links only'));assert.ok(!content.includes('Verified linked IDs'));assert.ok(!content.includes('secret'));
 assert.equal(choices.find(x=>x.textContent==='Refresh').disabled,false);
 assert.equal(choices.find(x=>x.textContent==='Reset preview').disabled,true);
 active.unmount();assert.equal(root.children.length,0);
});

test('release-agent exact read receipt adapts login counts but never promotes observations or enables reset',async()=>{
 const actor=base().actorKey, input={actor_id:actor,public_id:100701,version:1,selected_id_login_observations:4,
  verification:'unverified',linked_count:null,linked_public_ids:null,official_registered_public_id:null,raw_device_fingerprint:'sensitive'};
 const clean=adaptOfficialDeviceLookupV1(input,{environment:'staging',publicId:'100701',actorKey:actor});
 const x=projectDeviceRead(clean,{environment:'staging',publicId:'100701'});
 assert.equal(x.observedCount,4);assert.deepEqual(x.observed,[]);assert.equal(x.officialState,'unavailable');assert.equal(x.resetPreviewAvailable,false);
 assert.ok(!JSON.stringify(clean).includes('sensitive'));assert.ok(!JSON.stringify(clean).includes(actor));
 const invocations=[];const rpc=async(name,args)=>{invocations.push([name,args]);return {data:{...input,verification:'verified',linked_count:2,linked_public_ids:[100701,100702],official_registered_public_id:100701}};};
 assert.equal(createOwnerDeviceReadTransport({rpc,getContext:base}),undefined);
 const read=createOwnerDeviceReadTransport({rpc,getContext:base,verifiedEndpoint:true});
 const m=createOwnerDeviceLookup({read,getContext:base});const data=(await m.lookup('100701')).data;
 assert.equal(data.officialState,'verified');assert.deepEqual(data.linksOnly,['100701','100702']);
 assert.equal(data.officialRegisteredPublicId,'100701');assert.equal(data.resetPreviewAvailable,false);
 assert.equal(m.resetPreview().status,'hold');await m.refresh();assert.deepEqual(invocations,Array.from({length:2},()=>['owner_lookup_official_device_ids_v1',{p_public_id:'100701'}]));
 assert.throws(()=>adaptOfficialDeviceLookupV1({...input,actor_id:'different'},{environment:'staging',publicId:'100701',actorKey:actor}));
 assert.throws(()=>adaptOfficialDeviceLookupV1({...input,public_id:9007199254740992},{environment:'staging',publicId:'9007199254740992',actorKey:actor}));
 const ambiguous=adaptOfficialDeviceLookupV1({...input,verification:'ambiguous',linked_public_ids:[100702]},{environment:'staging',publicId:'100701',actorKey:actor});
 assert.deepEqual(ambiguous.official_binding.verified_public_ids,[]);
});

test('both hosted lanes stay held without injected verified read: all controls disabled and no result',async()=>{
 class Node{constructor(tag){this.tag=tag;this.children=[];this.events={};}append(...items){for(const x of items){x.parent=this;this.children.push(x);}}setAttribute(){}replaceChildren(){this.children=[];}remove(){this.parent.children=this.parent.children.filter(x=>x!==this);}addEventListener(k,fn){this.events[k]=fn;}}
 const deep=x=>[x,...x.children.flatMap(deep)];
 for(const environment of ['staging','production']){
  const root=new Node('root'), mounted=mountOwnerDeviceLookup(root,{document:{createElement:t=>new Node(t)},getContext:()=>({...base(),environment})});
  const nodes=deep(root);
  assert.equal(nodes.find(x=>x.tag==='input').disabled,true);
  for(const label of ['Look up','Refresh','Reset preview'])assert.equal(nodes.find(x=>x.textContent===label).disabled,true);
  assert.ok(nodes.map(x=>x.textContent).join(' ').includes('no device data was read'));
  const result=await mounted.model.lookup('100701');assert.equal(result.phase,'hold');assert.equal(result.data,null);
  assert.equal(mounted.model.resetPreview().status,'hold');mounted.unmount();assert.equal(root.children.length,0);
 }
});
