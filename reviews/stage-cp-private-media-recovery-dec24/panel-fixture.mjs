import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const filePath=process.argv[2];if(!filePath)throw Error('Supply authorized original CP1 Bubble file, never commit raw media');
const file=new File([readFileSync(filePath)],'approved.png',{type:'image/png'});
// HELD Stage Founder-only approved missing media recovery, explicitly mounted after backend qualification.
const STAGE='https://supaxsiylqysvzutwjrw.supabase.co',uuid=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const CP_MISSING_APPROVED=Object.freeze([{"code":"ai142_cp_1_bubble","kind":"bubble","sha256":"25e6cd09a2bfbfb798204b291110653094e8808004c3b851c2b0074c7fb48ef0","bytes":100613,"extension":"png"},{"code":"ai142_cp_1_entry","kind":"entry","sha256":"400dad4b57684a23201713654fb4434d03e715c45426550aad1e8a9168afef20","bytes":2009365,"extension":"mp4"},{"code":"ai142_cp_1_frame","kind":"frame","sha256":"d5368c83848d349faaa789764627567dd8b5cd17ca2011634f956304a69bdf2b","bytes":1394463,"extension":"gif"},{"code":"ai142_cp_1_medal","kind":"medal","sha256":"3e7686f269db2b42d3d44f30178f1959535ba890d222bc2bdd777eeca586e9ab","bytes":105860,"extension":"png"},{"code":"ai142_cp_1_nameplate","kind":"nameplate","sha256":"6c3ff990ee4fc75489f1553c091cf502797dd50aff0a92c4493df64eb8e09ccf","bytes":83588,"extension":"png"},{"code":"ai142_cp_1_noble","kind":"noble","sha256":"6b0d334627038969006356fa09b549de1f007df9c1517167429a08fd42c2da07","bytes":256689,"extension":"png"},{"code":"ai142_cp_1_room_frame","kind":"room_frame","sha256":"dd70a9b8e4705a3bcd431f75ec34bae614f91c231693d724744394a626761a15","bytes":1099211,"extension":"gif"},{"code":"ai142_cp_1_room_theme","kind":"room_theme","sha256":"bc61cbd3c98bc0e5afbc321b3e74096ef55e9ad51eec8ec08394c489d4c75a5a","bytes":74280,"extension":"jpg"},{"code":"ai142_cp_2_badge","kind":"badge","sha256":"3e6890fbe1fa1a6aed172aff92895bb3ed51a90bbc8056ce42fff1ab081f61cf","bytes":125143,"extension":"png"},{"code":"ai142_cp_2_bubble","kind":"bubble","sha256":"56e2cf92ec27ba61a505b6914cf0fd909972f04ba94fc1e3bf622fb76f1ee33d","bytes":90037,"extension":"png"},{"code":"ai142_cp_2_entry","kind":"entry","sha256":"4d2183069b29d113606935b51009125046ee8010bc75f06658cc2de07bb26e58","bytes":2871312,"extension":"mp4"},{"code":"ai142_cp_2_frame","kind":"frame","sha256":"54cd9e2e0e2383efe79a067399e2b3bb5419e41de840b167fe11af0bb9e5fe39","bytes":1452344,"extension":"gif"},{"code":"ai142_cp_2_medal","kind":"medal","sha256":"8d67158929b69f81d31bd96c03edc7bd5513917103280b65f23d72b452dafaf9","bytes":104885,"extension":"png"},{"code":"ai142_cp_2_nameplate","kind":"nameplate","sha256":"6ef21cfc091ace88f9112b6ffbaa75926a78e8c35d7a268e2ac6f7a2c3565ccd","bytes":58155,"extension":"png"},{"code":"ai142_cp_2_noble","kind":"noble","sha256":"37c7564bab280da0eaf5e482d9e88f27b119bf3762418208fc55e7eb044341a1","bytes":208679,"extension":"png"},{"code":"ai142_cp_2_room_frame","kind":"room_frame","sha256":"149e1b6e5a8e05aa01c25748ec6ee4a87d6b159c9074c93af83abbd044f1ebd8","bytes":1059368,"extension":"gif"},{"code":"ai142_cp_2_room_theme","kind":"room_theme","sha256":"0ef6a2a79a772baabd004666c867722952a2704678262e7eeb950330ab8df0fd","bytes":74015,"extension":"jpg"}].map(Object.freeze));
const expected=new Map(CP_MISSING_APPROVED.map(x=>[x.code,x]));
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
const assetPath=(value,actor,ext)=>typeof value==='string'&&value.startsWith(actor+'/props/')&&uuid.test(value.slice(actor.length+7,-ext.length-1))&&value.endsWith('.'+ext);
export function createCPMissingOnlyRecovery({client,actor,isCurrent,isFounder,upload,readback}){
 const receipts=new Map(),busy=new Set();
 const current=()=>client?.supabaseUrl?.replace(/\/$/,'')===STAGE&&uuid.test(actor||'')&&isCurrent()===true&&isFounder()===true;
 const assertActor=async()=>{if(!current())throw Error('Stage Founder context changed');const a=await client.auth.getUser();if(!current()||a.error||a.data?.user?.id!==actor)throw Error('Stage Founder session changed');};
 async function scope(code){const e=expected.get(code);if(!e)throw Error('Approved missing-only code required');await assertActor();const r=await client.rpc('owner_cp_media_recovery_scope_v1',{p_code:code});await assertActor();const x=r.data;if(r.error||x?.contract!=='cp-private-media-recovery-v1'||x.code!==code||x.kind!==e.kind||x.sha256!==e.sha256||Number(x.bytes)!==e.bytes||x.extension!==e.extension||typeof x.missing!=='boolean'||!/^([a-f0-9]{32})$/.test(x.revision||''))throw Error('Exact server recovery row not confirmed');return x;}
 async function recover(code,file,confirm){
  if(busy.has(code))throw Error('Recovery already in progress');busy.add(code);
  try{
   const e=expected.get(code);if(!e)throw Error('Approved missing-only code required');
   let state=await scope(code);if(!state.missing)return {state:'skipped_existing',code};
   if(!file||file.size!==e.bytes||String(file.name||'').split('.').pop().toLowerCase()!==e.extension)throw Error('Choose the exact original file type and size');
   const b=await file.arrayBuffer();if(b.byteLength!==e.bytes||await digest(b)!==e.sha256)throw Error('Approved source byte hash mismatch');
   await assertActor();if(typeof confirm!=='function'||await confirm({code,bytes:e.bytes,sha256:e.sha256})!==true)return {state:'cancelled',code};
   const revised=await scope(code);if(!revised.missing)return {state:'skipped_existing',code};if(revised.revision!==state.revision)throw Error('Row changed; refresh without upload');
   let held=receipts.get(code);
   if(!held){const u=await upload({client,file,slot:'artwork',isCurrent:current});await assertActor();
    if(!u||u.bucket!=='owner-catalog'||!assetPath(u.path,actor,e.extension)||u.url!==STAGE+'/storage/v1/object/authenticated/owner-catalog/'+u.path)throw Error('Private immutable upload receipt not verified');
    held=Object.freeze({path:u.path,url:u.url});receipts.set(code,held);
   }
   const stored=await readback(held.url,client,current);await assertActor();
   if(!stored||stored.size!==e.bytes||await digest(await stored.arrayBuffer())!==e.sha256)throw Error('Private uploaded bytes not verified; no catalogue attachment');
   state=await scope(code);if(!state.missing)return {state:'skipped_existing',code};if(state.revision!==revised.revision)throw Error('Row changed; private upload retained but not attached');
   const result=await client.functions.invoke('stage-cp-private-media-recovery',{body:{code,revision:state.revision,path:held.path}});await assertActor();
   if(result.error||result.data?.contract!=='cp-private-media-recovery-v1'||result.data.code!==code||!['attached','already_attached'].includes(result.data.state))throw Error('Attachment not confirmed; refresh before retry. Existing artwork never replaced.');
   const after=await scope(code);if(after.missing||after.revision!==result.data.revision)throw Error('Attachment readback not confirmed');
   receipts.delete(code);return {state:result.data.state,code};
  }finally{busy.delete(code);}
 }
 return Object.freeze({scope,recover});
}
export async function showCPMissingOnlyRecovery({root,client,actor,isCurrent,isFounder,toast=()=>{}}){
 if(!root?.isConnected||client?.supabaseUrl?.replace(/\/$/,'')!==STAGE||isCurrent()!==true||isFounder()!==true)return;
 const doc=root.ownerDocument,e=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;return n};
 const recovery=createCPMissingOnlyRecovery({client,actor,isCurrent,isFounder});
 const title=e('h3','CP approved private artwork recovery'),tip=e('p','17 previously approved missing originals only. CP1 Badge, generic rank aliases, prices, grants and other catalogue settings remain untouched.'),items=e('div');
 root.replaceChildren(title,tip,items);
 for(const x of CP_MISSING_APPROVED){const row=e('div');row.className='card section';row.append(e('strong',x.code));
  const state=e('p','Checking existing row…'),input=e('input'),button=e('button','Verify and attach missing original');input.type='file';input.accept='.'+x.extension;button.type='button';button.disabled=true;row.append(state,input,button);items.append(row);
  try{const s=await recovery.scope(x.code);if(!root.isConnected||!isCurrent()||!isFounder())return;if(!s.missing){state.textContent='Already present · skipped';input.disabled=true;continue;}state.textContent='Missing · choose exact approved '+x.extension.toUpperCase()+' ('+x.bytes.toLocaleString()+' bytes)';button.disabled=false;}catch(err){state.textContent=err.message;input.disabled=true;continue;}
  button.onclick=async()=>{if(!root.isConnected||!isCurrent()||!isFounder()||button.disabled)return;button.disabled=true;
   try{const result=await recovery.recover(x.code,input.files?.[0],v=>doc.defaultView.confirm('Attach exact approved private file to missing '+v.code+'? No other setting will change.'));if(!root.isConnected||!isCurrent()||!isFounder())return;state.textContent=result.state==='cancelled'?'Cancelled · no change':'Verified '+result.state.replaceAll('_',' ');if(result.state!=='cancelled'){input.disabled=true;toast(state.textContent);}else button.disabled=false;}
   catch(err){if(root.isConnected&&isCurrent()&&isFounder()){state.textContent=err.message;button.disabled=false;}}
  };
 }
}

const actor='11111111-1111-4111-8111-111111111111',code='ai142_cp_1_bubble',e=CP_MISSING_APPROVED.find(x=>x.code===code),path=actor+'/props/33333333-3333-4333-8333-333333333333.png',url=STAGE+'/storage/v1/object/authenticated/owner-catalog/'+path;
let state,events=[],wrongLane=false,founder=true,current=true,scenario={};
const reset=(s={})=>{scenario=s;state={contract:'cp-private-media-recovery-v1',code,kind:e.kind,sha256:e.sha256,bytes:e.bytes,extension:e.extension,missing:true,revision:'a'.repeat(32),...s.scope};events=[];wrongLane=false;founder=true;current=true;};
const client={get supabaseUrl(){return wrongLane?'https://zspcgyhchaqpiyujyxqp.supabase.co':STAGE},auth:{getUser:async()=>({data:{user:{id:actor}}})},rpc:async(name)=>{assert.equal(name,'owner_cp_media_recovery_scope_v1');events.push('scope');return {data:{...state}}},functions:{invoke:async(name,{body})=>{assert.equal(name,'stage-cp-private-media-recovery');assert.deepEqual(body,{code,path,revision:'a'.repeat(32)});events.push('attach');if(scenario.attachFail)return {error:'uncertain'};state={...state,missing:false,revision:'b'.repeat(32)};return {data:{contract:state.contract,code,state:'attached',revision:state.revision}}}}};
const make=()=>createCPMissingOnlyRecovery({client,actor,isCurrent:()=>current,isFounder:()=>founder,upload:async()=>{events.push('immutable upload');return{bucket:'owner-catalog',url,path}},readback:async()=>{events.push('readback');return scenario.badRead?new Blob([new Uint8Array(file.size)]):file}});
assert.equal(CP_MISSING_APPROVED.length,17);assert.equal(CP_MISSING_APPROVED.reduce((a,x)=>a+x.bytes,0),11168007);
reset({scope:{missing:false}});assert.equal((await make().recover(code,file,()=>true)).state,'skipped_existing');assert.deepEqual(events,['scope']);
reset();wrongLane=true;await assert.rejects(make().recover(code,file,()=>true),/Stage Founder/);assert.deepEqual(events,[]);
reset();founder=false;await assert.rejects(make().recover(code,file,()=>true),/Stage Founder/);assert.deepEqual(events,[]);
reset();await assert.rejects(make().recover('cp_weekly_car',file,()=>true),/Approved missing-only/);assert.deepEqual(events,[]);
reset();await assert.rejects(make().recover(code,new File([new Uint8Array(file.size)],'bad.png'),()=>true),/hash mismatch/);assert.ok(!events.includes('immutable upload'));
reset();assert.equal((await make().recover(code,file,()=>false)).state,'cancelled');assert.ok(!events.includes('immutable upload'));
reset({badRead:true});await assert.rejects(make().recover(code,file,()=>true),/bytes not verified/);assert.ok(!events.includes('attach'));
reset();assert.equal((await make().recover(code,file,()=>true)).state,'attached');assert.deepEqual(events,['scope','scope','immutable upload','readback','scope','attach','scope']);
reset({attachFail:true});let r=make();await assert.rejects(r.recover(code,file,()=>true),/not confirmed/);scenario.attachFail=false;assert.equal((await r.recover(code,file,()=>true)).state,'attached');assert.equal(events.filter(x=>x==='immutable upload').length,1);
console.log('PASS exact panel transfer helper against genuine authorized cached original bytes; no remote upload/network.');