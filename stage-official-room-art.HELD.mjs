// HELD Stage-only official brand restoration. No provider or Production fallback.
// The existing review queue remains the sole background approval/promotion route.
export const SCOPE=Object.freeze({
 stage:'https://supaxsiylqysvzutwjrw.supabase.co',room:'93acb601-57bc-4e8d-a10a-433a1788edbc',publicId:99999,
 sha:'01a71a96ef74ffeb42eaf81fa826a7e02fa40bc7bdb88b98a48d26e2d88b3621',bytes:1355825,mime:'image/png',
 avatarPath:'93acb601-57bc-4e8d-a10a-433a1788edbc/official-baby-01a71a96ef74ffeb42eaf81fa826a7e02fa40bc7bdb88b98a48d26e2d88b3621.png',
 privatePath:'93acb601-57bc-4e8d-a10a-433a1788edbc/review-background-20261229-1355825.png'
});
const origin=c=>String(c?.supabaseUrl||'').replace(/\/$/,'');
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const avatarUrl=SCOPE.stage+'/storage/v1/object/public/room-media/'+SCOPE.avatarPath;
const isRecoveryKind=kind=>kind==='recover-background';
const need=(v,message)=>{if(!v)throw Error(message);};
const data=(v,message)=>{need(v&&!v.error,message);return v.data;};
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export async function verifyOfficialPng(file,cryptoImpl=globalThis.crypto){
 need(file&&file.type===SCOPE.mime&&file.size===SCOPE.bytes&&typeof file.arrayBuffer==='function','Choose the exact official PNG only.');
 const b=await file.arrayBuffer(),u=new Uint8Array(b);
 need(u.byteLength===SCOPE.bytes&&[137,80,78,71,13,10,26,10].every((v,i)=>u[i]===v),'PNG bytes differ.');
 const view=new DataView(b);need(view.getUint32(16)===1254&&view.getUint32(20)===1254,'PNG dimensions differ.');
 need(hex(await cryptoImpl.subtle.digest('SHA-256',b))===SCOPE.sha,'Official approved PNG hash differs.');
 return b;
}
export function createOfficialArtController({client,actor,isCurrent,cryptoImpl=globalThis.crypto}){
 const current=()=>isCurrent()===true&&origin(client)===SCOPE.stage;
 let busy=false,blocked=false,selected=null,avatarDone=false,backgroundDone=false;
 async function own(){
  need(current()&&uuid.test(actor||''),'Stage Founder context changed.');
  const a=data(await client.auth.getUser(),'Session could not be verified.');
  need(current()&&a?.user?.id===actor&&a.user.is_anonymous!==true,'Stage Founder session changed.');
  const v=data(await client.rpc('current_authority_contexts'),'Founder authority could not be verified.');
  need(current()&&v?.is_founder===true,'Current Founder authority required.');
 }
 async function room(){
  await own();
  const lobby=data(await client.rpc('load_customer_service_lobby_v1'),'Official lobby could not be verified.');
  need(current()&&lobby?.roomId===SCOPE.room&&lobby.serviceIdentity==='customer-service-ai','Official lobby binding changed.');
  const r=data(await client.from('rooms').select('id,public_id,is_service_room,avatar_url,background_url').eq('id',SCOPE.room).eq('public_id',SCOPE.publicId).eq('is_service_room',true).single(),'Official room could not be verified.');
  need(current()&&r?.id===SCOPE.room&&Number(r.public_id)===SCOPE.publicId&&r.is_service_room===true,'Official room identity differs.');
  return r;
 }
 async function status(){
  const s=data(await client.rpc('read_my_room_background_review_v1',{p_room:SCOPE.room}),'Review state could not be verified.');
  need(current()&&s?.contract==='room-background-review-v1'&&s.room_id===SCOPE.room&&s.state==='none','Existing review or history requires manual check. No duplicate request.');
 }
 async function pending(request){
  const p=data(await client.rpc('read_my_room_background_review_v1',{p_room:SCOPE.room}),'Pending review state could not be verified. HOLD.');
  need(current()&&p?.contract==='room-background-review-v1'&&p.room_id===SCOPE.room&&p.request_id===request&&p.state==='pending'&&Number(p.fee_coins)===0,'Pending review receipt differs. HOLD; never approve without exact preview.');
 }
 async function fee(){
  const f=data(await client.rpc('read_room_background_fee_v1'),'Current fee could not be verified.');
  need(current()&&f?.enabled===false&&Number.isSafeInteger(Number(f.revision))&&Number(f.revision)>0,'Fee is not verified OFF. Nothing submitted.');
  return Number(f.revision);
 }
 async function select(file){need(!busy&&!blocked&&current(),'Context changed or operation held.');selected=null;await verifyOfficialPng(file,cryptoImpl);need(current(),'Stage context changed.');selected=file;return true;}
 function validateTarget(r,kind){
  need(r.background_url===null,'Background preimage changed. Stop.');
  if(kind==='avatar')need(r.avatar_url===null,'Avatar preimage changed. Stop.');
  else if(isRecoveryKind(kind))need(r.avatar_url===avatarUrl,'Restored official Stage avatar must match before recovery. Stop.');
  else need(r.avatar_url===null||r.avatar_url===avatarUrl,'Avatar preimage changed. Stop.');
 }
 async function exactUpload(bucket,key){
  // Only no-upsert upload. Deterministic path fences duplicates across navigation.
  const u=await client.storage.from(bucket).upload(key,selected,{contentType:SCOPE.mime,upsert:false});
  need(current()&&!u?.error&&u?.data?.path===key,'Upload not confirmed or already exists. HOLD; inspect before manual recovery.');
  await own();
  const got=data(await client.storage.from(bucket).download(key),'Uploaded PNG readback unavailable. HOLD.');
  await verifyOfficialPng(got,cryptoImpl);need(current(),'Stage context changed.');
 }
 async function run(kind){
  need(!busy&&!blocked&&selected&&current(),'Select exact PNG or resolve held operation.');
  need(kind==='avatar'||kind==='background'||isRecoveryKind(kind),'Unknown action.');
  need(!(kind==='avatar'?avatarDone:backgroundDone),'Already verified. No duplicate.');
  busy=true;let writeStarted=false;
  try{
   await verifyOfficialPng(selected,cryptoImpl);const r=await room();validateTarget(r,kind);
   if(isRecoveryKind(kind)){
    // One explicit Stage Founder recovery: preexisting private object is write-once. Its
    // authenticated read is deliberately denied until the review row exists. No upload,
    // probing other keys, fallback or approval; submit validates exact owner/path/fee.
    await status();const rev=await fee();await own();validateTarget(await room(),kind);await status();need(await fee()===rev,'Fee revision changed. Stop.');
    await own();const request=cryptoImpl.randomUUID();need(uuid.test(request),'Request identity unavailable.');
    const args={p_room:SCOPE.room,p_request_id:request,p_private_path:SCOPE.privatePath,p_prior_background_url:null,p_fee_revision:rev,p_accepted_coins:0};
    writeStarted=true;
    const v=data(await client.rpc('submit_room_background_review_v1',args),'Review submission not confirmed. HOLD; refresh existing queue. Never upload or resubmit.');
    need(current()&&v?.contract==='room-background-review-v1'&&v.room_id===SCOPE.room&&v.request_id===request&&v.state==='pending'&&Number(v.fee_coins)===0,'Review receipt differs. HOLD; refresh existing queue.');
    await own();await pending(request);
    const got=data(await client.storage.from('room-background-review').download(SCOPE.privatePath),'Pending request exists but exact private PNG readback unavailable. HOLD; do not approve or retry.');
    await verifyOfficialPng(got,cryptoImpl);await own();await pending(request);validateTarget(await room(),kind);
    backgroundDone=true;return 'Existing Stage background submitted and exact pending PNG verified. Refresh reviews and separately preview and approve. No upload or Coins charged.';
   }
   if(kind==='background'){await status();const rev=await fee();await own();validateTarget(await room(),kind);await status();need(await fee()===rev,'Fee revision changed. Stop.');writeStarted=true;
    await exactUpload('room-background-review',SCOPE.privatePath);
    validateTarget(await room(),kind);await status();need(await fee()===rev,'Fee revision changed after upload. HOLD.');
    await own();const request=cryptoImpl.randomUUID();need(uuid.test(request),'Request identity unavailable.');
    const args={p_room:SCOPE.room,p_request_id:request,p_private_path:SCOPE.privatePath,p_prior_background_url:null,p_fee_revision:rev,p_accepted_coins:0};
    const v=data(await client.rpc('submit_room_background_review_v1',args),'Review request not confirmed. HOLD; refresh existing queue.');
    need(current()&&v?.contract==='room-background-review-v1'&&v.room_id===SCOPE.room&&v.request_id===request&&v.state==='pending'&&Number(v.fee_coins)===0,'Review receipt did not match. HOLD.');
    backgroundDone=true;return 'Background submitted for genuine Founder preview and approval. No Coins charged now.';
   }
   // Avatar uses existing authenticated row-level policy with a one-column null-CAS.
   // This avoids accidentally overwriting changed name, announcement, audio or background.
   writeStarted=true;await exactUpload('room-media',SCOPE.avatarPath);
   validateTarget(await room(),kind);await own();
   const v=data(await client.from('rooms').update({avatar_url:avatarUrl}).eq('id',SCOPE.room).eq('public_id',SCOPE.publicId).eq('is_service_room',true).is('avatar_url',null).is('background_url',null).select('id,public_id,is_service_room,avatar_url,background_url').single(),'Avatar CAS not confirmed. HOLD.');
   need(current()&&v?.id===SCOPE.room&&Number(v.public_id)===SCOPE.publicId&&v.is_service_room===true&&v.avatar_url===avatarUrl&&v.background_url===null,'Avatar receipt did not match. HOLD.');
   const check=await room();need(check.avatar_url===avatarUrl&&check.background_url===null,'Avatar readback differs. HOLD.');
   avatarDone=true;return 'Official Stage room avatar restored and read back. Background unchanged.';
  }catch(e){if(writeStarted)blocked=true;throw e;}finally{busy=false;}
 }
 return {select,run,state:()=>({busy,blocked,avatarDone,backgroundDone})};
}
export async function showStageOfficialRoomArt({root,client,actor,isCurrent,toast=()=>{}}){
 if(origin(client)!==SCOPE.stage||!isCurrent())return;
 const doc=root.ownerDocument,make=(tag,t)=>{const e=doc.createElement(tag);if(t)e.textContent=t;return e;};
 const h=make('h3','Official Stage BABY room art · 99999'),status=make('p','Choose the approved official PNG. The known previously uploaded Stage background can be submitted for private review without uploading again; approval remains a separate action.'),pick=make('input');pick.type='file';pick.accept='image/png';
 const preview=make('img');preview.alt='Approved official BABY art preview';preview.style.maxWidth='180px';preview.hidden=true;
 const avatar=make('button','Restore Stage room DP'),background=make('button','Recover existing Stage background review · no upload');avatar.type=background.type='button';avatar.disabled=background.disabled=true;
 root.replaceChildren(h,status,pick,preview,avatar,background);
 const controller=createOfficialArtController({client,actor,isCurrent:()=>root.isConnected&&isCurrent()});let url=null,selection=0,ready=false;
 function clear(){if(url)URL.revokeObjectURL(url);url=null;preview.hidden=true;ready=false;avatar.disabled=background.disabled=true;}
 function buttons(){const s=controller.state();avatar.disabled=!ready||s.busy||s.blocked||s.avatarDone;background.disabled=!ready||s.busy||s.blocked||s.backgroundDone;pick.disabled=s.busy||s.blocked;}
 pick.onchange=async()=>{const generation=++selection;clear();try{const file=pick.files?.[0];await controller.select(file);if(generation!==selection||!root.isConnected||!isCurrent())return;url=URL.createObjectURL(file);preview.onload=()=>{if(generation===selection&&root.isConnected&&isCurrent()&&preview.naturalWidth===1254&&preview.naturalHeight===1254){ready=true;preview.hidden=false;status.textContent='Exact approved official PNG verified. Choose one action.';buttons();}};preview.onerror=()=>{clear();status.textContent='Preview failed. No action.';};preview.src=url;}catch(e){status.textContent=e.message;buttons();}};
 const choose=kind=>async()=>{if(!ready||!root.isConnected||!isCurrent())return;if(!doc.defaultView.confirm(kind==='avatar'?'Restore only the Stage official room DP?':'Submit the previously uploaded exact Stage background for Founder review, without uploading again? The selected local file must match; pending bytes will be checked after submission. Approval is separate and the current fee must be zero.'))return;avatar.disabled=background.disabled=pick.disabled=true;try{const v=await controller.run(kind);status.textContent=v;toast(v);}catch(e){status.textContent=e.message;}finally{buttons();}};
 avatar.onclick=choose('avatar');background.onclick=choose('recover-background');
 const observer=new MutationObserver(()=>{if(!root.isConnected||!isCurrent()){clear();observer.disconnect();}});observer.observe(doc.documentElement,{childList:true,subtree:true});
}
