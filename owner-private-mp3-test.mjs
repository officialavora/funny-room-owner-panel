// Explicit Founder-only verification in a disposable, initially unoccupied own Stage room.
// Never changes the global MP3 preference or exposes a session or range ticket.
const ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
export async function verifyOwnStageMp3({client,publicKey,isCurrent,validateSession,file,fetchImpl=fetch,onProgress=()=>{}}){
 if(!isCurrent()||!file||file.size<4||file.size>1048576)throw Error('Choose a test MP3 under 1 MB.');
 let actor,room,joined=false,scoped=false,playing=null,visit,asset;
 const session=async(cleanup=false)=>{
  if(!cleanup&&!isCurrent())throw Error('Test page changed.');
  const response=await client.auth.getSession(),s=response.data?.session;
  if(response.error||!s?.user?.id||(actor&&actor!==s.user.id))throw Error('Staging account changed.');
  validateSession(s);actor=s.user.id;return s;
 };
 const rpc=async(name,args,cleanup=false)=>{
  const s=await session(cleanup),r=await client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);
  await session(cleanup);if(r.error)throw Error('Staging verification request was rejected.');return r.data;
 };
 const request=async(path,{method='POST',body,headers={}}={},cleanup=false)=>{
  if(!/^\/functions\/v1\/stage-room-mp3-(?:upload\/v1\/(?:reserve|upload\/[a-f0-9-]{36})|broker\/control\/(?:join|describe|change)|range\/v1\/room-music\/(?:ticket|[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}))$/.test(path))throw Error('Unapproved Stage route.');
  const s=await session(cleanup);
  const r=await fetchImpl(ORIGIN+path,{method,headers:{apikey:publicKey,authorization:'Bearer '+s.access_token,...headers},body,redirect:'error',signal:AbortSignal.timeout(30000)});
  await session(cleanup);if(r.redirected)throw Error('Staging response redirected.');return r;
 };
 const post=async(path,data,cleanup=false)=>{
  const r=await request(path,{body:JSON.stringify(data),headers:{'content-type':'application/json'}},cleanup);
  if(r.status!==200)throw Error('Staging server did not verify this step.');return r.json();
 };
 const control='/functions/v1/stage-room-mp3-broker/control/';
 const args=()=>({p_room:room,p_epoch:visit.epoch,p_visit:visit.visit,p_generation:visit.generation});
 const digest=async b=>hex(await crypto.subtle.digest('SHA-256',b));
 try{
  await session();onProgress('Checking your separate Staging test room…');
  const rooms=await client.from('rooms').select('id').eq('owner_id',actor).eq('visibility','private').eq('is_service_room',false).limit(2);
  if(rooms.error||rooms.data?.length!==1||!UUID.test(rooms.data[0].id))throw Error('Exactly one owned private, non-service Staging test room is required.');
  room=rooms.data[0].id;
  const members=await client.from('room_members').select('user_id').eq('room_id',room).is('left_at',null).limit(1);
  if(members.error||members.data?.length!==0)throw Error('The test room must be empty before verification.');
  const source=new Uint8Array(await file.arrayBuffer()),sha256=await digest(source);
  await rpc('join_room',{p_room:room});joined=true;
  const scope=await rpc('owner_set_stage_mp3_test_scope_v1',{p_room:room,p_enabled:true});
  if(scope?.testEnabled!==true)throw Error('Owner test scope was not verified.');scoped=true;
  visit=await post(control+'join',{p_room:room,p_request:crypto.randomUUID(),p_native_instance:crypto.randomUUID(),p_native_generation:1});
  if(!UUID.test(visit?.visit??'')||!UUID.test(visit?.epoch??'')||!Number.isSafeInteger(visit.generation))throw Error('Staging visit was not verified.');
  const state=await post(control+'describe',{p_room:room,p_epoch:visit.epoch,p_visit:visit.visit,p_gen:visit.generation});
  if(state?.canShare!==true||state?.scope?.room!==room||state?.scope?.visit!==visit.visit||state?.scope?.epoch!==visit.epoch||state?.scope?.generation!==visit.generation)throw Error('Current Stage room scope was not verified.');
  const expected=state.revision;
  if(!Number.isSafeInteger(expected)||expected<0)throw Error('Current revision is unavailable.');
  onProgress('Uploading and verifying the private test MP3…');
  const reserved=await post('/functions/v1/stage-room-mp3-upload/v1/reserve',{room,epoch:visit.epoch,visit:visit.visit,generation:visit.generation,requestId:crypto.randomUUID(),bytes:source.length,sha256,confirm:true});
  asset=reserved.asset;if(!UUID.test(asset??''))throw Error('Upload reservation was not verified.');
  const uploaded=await request('/functions/v1/stage-room-mp3-upload/v1/upload/'+asset,{method:'PUT',headers:{'content-type':'audio/mpeg','x-confirm-room-share':'1','x-content-sha256':sha256},body:source});
  if(uploaded.status!==200)throw Error('Private upload did not complete.');
  const receipt=await uploaded.json();if(receipt.asset!==asset||receipt.bytes!==source.length)throw Error('Uploaded asset does not match the source.');
  const p=await post(control+'change',{...args(),p_request:crypto.randomUUID(),p_expected:expected,p_op:'play',p_asset:asset});
  if(p.playing!==true||p.stopped!==false||p.revision!==expected+1)throw Error('Private playback was not verified.');playing=p.revision;
  onProgress('Comparing streamed bytes with the uploaded MP3…');
  const base='/functions/v1/stage-room-mp3-range/v1/room-music/';
  const t=await post(base+'ticket',{room,epoch:visit.epoch,visit:visit.visit,generation:visit.generation,asset,revision:playing});
  if(!/^fmp1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{43}$/.test(t.ticket??''))throw Error('Private range authorization was not verified.');
  const end=Math.min(4095,source.length-1),out=await request(base+[room,visit.epoch,asset].join('/'),{method:'GET',headers:{authorization:'Bearer '+t.ticket,range:'bytes=0-'+end}});
  if(out.status!==206||out.headers.get('content-type')!=='audio/mpeg'||out.headers.get('content-range')!==`bytes 0-${end}/${source.length}`||Number(out.headers.get('content-length'))!==end+1)throw Error('Private range response did not match the upload.');
  const received=new Uint8Array(await out.arrayBuffer());
  if(received.length!==end+1||received.some((b,i)=>b!==source[i]))throw Error('Private range bytes differ from the uploaded MP3.');
  return {kind:'authenticated-stage-server-observation',verifiedAt:new Date().toISOString(),assetSha256:sha256,bytes:source.length,rangeBytes:received.length,verifiedRangeSha256:await digest(received),revision:playing,phoneTested:false};
 }finally{
  let failed=false;
  if(playing!==null){try{const stopped=await post(control+'change',{...args(),p_request:crypto.randomUUID(),p_expected:playing,p_op:'stop'},true);if(stopped.stopped!==true||stopped.revision!==playing+1)failed=true;}catch{failed=true;}}
  if(scoped){try{const off=await rpc('owner_set_stage_mp3_test_scope_v1',{p_room:room,p_enabled:false},true);if(off?.testEnabled!==false)failed=true;}catch{failed=true;}}
  if(joined){try{await rpc('leave_room',{p_room:room},true);}catch{failed=true;}}
  if(failed)throw Error('Test cleanup could not be verified. The private scope expires automatically; refresh before retrying.');
 }
}
export function mountPrivateMp3Test({root,...options}){
 const d=root.ownerDocument,section=d.createElement('section'),title=d.createElement('h3'),note=d.createElement('p'),file=d.createElement('input'),run=d.createElement('button'),status=d.createElement('p'),proof=d.createElement('pre');
 title.textContent='Verify private MP3 in your test room';note.textContent='Uses your empty, owned Staging room for one upload and byte comparison, then stops playback and leaves. The main MP3 setting stays unchanged.';
 file.type='file';file.accept='.mp3,audio/mpeg';file.setAttribute('aria-label','Test MP3 under 1 MB');run.type='button';run.textContent='Run private Staging MP3 test';status.setAttribute('role','status');proof.setAttribute('aria-label','Staging MP3 verification evidence');
 section.append(title,note,file,run,status,proof);root.append(section);
 run.onclick=async()=>{if(run.disabled||!options.isCurrent())return;run.disabled=true;proof.textContent='';try{const result=await verifyOwnStageMp3({...options,file:file.files?.[0],onProgress:t=>{status.textContent=t;}});if(options.isCurrent()){proof.textContent=JSON.stringify(result,null,2);status.textContent='Upload and private stream matched. Playback stopped, test scope closed and test room left.';}}catch{if(options.isCurrent())status.textContent='Verification did not complete. Refresh and check the test room before retrying.';}finally{run.disabled=false;}};
}
