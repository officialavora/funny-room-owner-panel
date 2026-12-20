// Explicit synthetic-file verification in the existing empty Founder-owned Stage room.
// No Production endpoint, voice flag, native admission gate or real user media is changed.
const ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
const hex=buffer=>Array.from(new Uint8Array(buffer),x=>x.toString(16).padStart(2,'0')).join('');
export async function verifySharedMusicStage({client,publicKey,file,isCurrent,validateSession,onProgress=()=>{}}){
 if(!file||file.size<1024||file.size>1048576||!isCurrent())throw Error('Choose a synthetic test MP3 between 1 KB and 1 MB.');
 let actor=null,room=null,visit=null,asset=null,joined=false,enabledRevision=null,original=null,state=null,proof=null;
 const session=async cleanup=>{if(!cleanup&&!isCurrent())throw Error('Test page changed.');const r=await client.auth.getSession(),s=r.data?.session;if(r.error||!s?.user?.id||(actor&&s.user.id!==actor))throw Error('Staging account changed.');validateSession(s);actor=s.user.id;return s;};
 const rpc=async(name,args={},cleanup=false)=>{const s=await session(cleanup),r=await client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token).abortSignal(AbortSignal.timeout(15000));await session(cleanup);if(r.error)throw Error(r.error.message||'Staging music request was rejected.');return r.data;};
 const setting=(cfg,enabled)=>({p_enabled:enabled,p_revision:cfg.revision,p_max_file_bytes:cfg.max_file_bytes,p_max_room_tracks:cfg.max_room_tracks,p_max_total_bytes:cfg.max_total_bytes});
 try{
  await session(false);onProgress('Checking the private empty Staging room…');
  const rooms=await client.from('rooms').select('id').eq('owner_id',actor).eq('visibility','private').eq('is_service_room',false).limit(2);
  if(rooms.error||rooms.data?.length!==1)throw Error('Exactly one owned private Staging test room is required.');room=rooms.data[0].id;
  const members=await client.from('room_members').select('user_id').eq('room_id',room).is('left_at',null).limit(1);
  if(members.error||members.data?.length)throw Error('The Staging test room must be empty.');
  original=await rpc('owner_room_shared_music_v1');
  if(!original.enabled){const enabled=await rpc('owner_room_shared_music_v1',setting(original,true));if(!enabled.enabled||enabled.revision!==original.revision+1)throw Error('Test activation was not verified.');enabledRevision=enabled.revision;}
  await rpc('join_room',{p_room:room});joined=true;
  const opened=await rpc('open_room_shared_music_v1',{p_room:room});visit=opened.visit_id;
  if(!opened.enabled||!visit)throw Error('Shared music visit was not verified.');
  state=await rpc('read_room_shared_music_v1',{p_room:room,p_visit:visit});
  const source=await file.arrayBuffer(),sha256=hex(await crypto.subtle.digest('SHA-256',source));
  const reserved=await rpc('reserve_room_shared_music_v1',{p_room:room,p_visit:visit,p_request:crypto.randomUUID(),p_title:'Synthetic shared MP3 verification',p_bytes:source.byteLength});asset=reserved.asset_id;
  const s=await session(false);onProgress('Uploading the bounded private MP3…');
  const upload=await fetch(ORIGIN+'/functions/v1/room-shared-mp3-upload',{method:'POST',headers:{apikey:publicKey,authorization:'Bearer '+s.access_token,'Content-Type':'audio/mpeg','x-room-id':room,'x-visit-id':visit,'x-asset-id':asset},body:source,signal:AbortSignal.timeout(30000),redirect:'error'});
  await session(false);const uploadResult=await upload.json();if(upload.status!==200||uploadResult.asset!==asset)throw Error('Private MP3 upload was not verified.');
  const controlArgs={p_room:room,p_visit:visit,p_request:crypto.randomUUID(),p_revision:state.revision,p_action:'select',p_asset:asset,p_position_ms:null};
  state=await rpc('control_room_shared_music_v1',controlArgs);
  if(state.asset_id!==asset||state.playing!==true)throw Error('Shared playback selection was not verified.');
  const repeated=await rpc('control_room_shared_music_v1',controlArgs);
  if(repeated.asset_id!==asset||repeated.revision!==state.revision)throw Error('Command idempotency was not verified.');
  const signed=await client.storage.from('room-shared-music').createSignedUrl(reserved.path,60);if(signed.error||!signed.data?.signedUrl)throw Error('Private media access was not verified.');
  onProgress('Checking HTTP Range and exact bytes…');
  const range=await fetch(signed.data.signedUrl,{headers:{Range:'bytes=0-'+(source.byteLength-1)},signal:AbortSignal.timeout(15000),redirect:'error'}),received=await range.arrayBuffer();
  const actual=hex(await crypto.subtle.digest('SHA-256',received));
  if(range.status!==206||received.byteLength!==source.byteLength||actual!==sha256)throw Error('MP3 Range bytes did not match.');
  const anonymous=await fetch(client.storage.from('room-shared-music').getPublicUrl(reserved.path).data.publicUrl,{signal:AbortSignal.timeout(10000),redirect:'error'});
  if(anonymous.status===200||anonymous.status===206)throw Error('Private MP3 was publicly accessible.');
  proof={stageProject:'supaxsiylqysvzutwjrw',checkedAt:new Date().toISOString(),roomId:room,uploadStatus:upload.status,rangeStatus:range.status,bytes:received.byteLength,sha256,anonymousStatus:anonymous.status,assetSelected:true,idempotentRevision:state.revision,phoneAudioTested:false};
 }finally{
  onProgress('Closing the synthetic Staging visit…');let cleanupFailed=false;
  if(visit){try{if(state?.asset_id){state=await rpc('control_room_shared_music_v1',{p_room:room,p_visit:visit,p_request:crypto.randomUUID(),p_revision:state.revision,p_action:'stop',p_asset:null,p_position_ms:null},true);if(state.playing!==false)cleanupFailed=true;}}catch{cleanupFailed=true;}}
  if(asset){try{const archived=await rpc('owner_archive_room_shared_music_v1',{p_asset:asset,p_archived:true,p_request:crypto.randomUUID()},true);if(archived.archived!==true)cleanupFailed=true;}catch{cleanupFailed=true;}}
  if(visit){try{await rpc('close_room_shared_music_v1',{p_room:room,p_visit:visit},true);}catch{cleanupFailed=true;}}
  if(joined){try{await rpc('leave_room',{p_room:room},true);}catch{cleanupFailed=true;}}
  if(enabledRevision!==null){try{const now=await rpc('owner_room_shared_music_v1',{},true);if(now.revision!==enabledRevision||!now.enabled)cleanupFailed=true;else{const off=await rpc('owner_room_shared_music_v1',setting({...original,revision:now.revision},false),true);if(off.enabled)cleanupFailed=true;}}catch{cleanupFailed=true;}}
  if(proof)proof.cleanup={roomLeft:joined&&!cleanupFailed,visitClosed:!cleanupFailed,assetArchived:!cleanupFailed,settingsRestored:!cleanupFailed,privateFixtureRetainedForEvidence:Boolean(asset)};
  if(cleanupFailed)throw Error('Staging cleanup could not be fully confirmed. Reload before another test.');
 }
 return proof;
}
export function mountSharedMusicStageTest({root,client,publicKey,isCurrent,validateSession}){
 const card=document.createElement('section');card.className='card';card.innerHTML='<h3>Staging shared-MP3 verification</h3><p>Use a synthetic MP3 in the empty owned private test room. The test temporarily enables shared music, verifies private bytes and closes its visit. No phone playback is claimed.</p><input type="file" accept="audio/mpeg,audio/mp3"><button>Run Staging shared-MP3 check</button><pre aria-live="polite"></pre>';root.append(card);
 const input=card.querySelector('input'),button=card.querySelector('button'),result=card.querySelector('pre');let busy=false;
 button.onclick=async()=>{if(busy||!isCurrent())return;busy=true;button.disabled=true;try{const proof=await verifySharedMusicStage({client,publicKey,file:input.files?.[0],isCurrent,validateSession,onProgress:message=>{result.textContent=message;}});result.textContent=JSON.stringify(proof,null,2);}catch(error){result.textContent=error.message||'Verification failed.';}finally{busy=false;}};
}
