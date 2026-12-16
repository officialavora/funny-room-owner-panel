// Explicit Founder verification on the direct Stage Owner Panel. Uses only the hosted
// private/non-service fixture RPCs. No change to global MP3 or to existing room metadata.
const ORIGIN='https://supaxsiylqysvzutwjrw.supabase.co';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
const possibleOutcomes=new Set(['begin','ok','timeout','aborted','network_or_policy','error','http','blocked_by_csp']);
const possiblePhases=new Set(['session.entry','file.read','file.digest','mode.before','mode.after','fixture.list','fixture.create','fixture.open','fixture.close',
 'rpc.auth.before','rpc.auth.after','edge.auth.before','edge.fetch','edge.auth.after','edge.json','edge.range.read','edge.receipt','browser.csp']);
const edgeLabel=(path)=>{
 if(path.includes('/stage-room-mp3-broker/control/'))return 'broker.'+path.split('/').at(-1);
 if(path.endsWith('/stage-room-mp3-upload/v1/reserve'))return 'upload.reserve';
 if(path.includes('/stage-room-mp3-upload/v1/upload/'))return 'upload.put';
 if(path.endsWith('/stage-room-mp3-range/v1/room-music/ticket'))return 'range.ticket';
 if(path.includes('/stage-room-mp3-range/v1/room-music/'))return 'range.get';
 return null;
};
const targets=new Set(['broker.join','broker.describe','broker.change','upload.reserve','upload.put','range.ticket','range.get',
 'mode.before','mode.after','fixture.list','fixture.create','fixture.open','fixture.close']);
const safeOut=e=>e?.name==='TimeoutError'?'timeout':e?.name==='AbortError'?'aborted':e?.name==='TypeError'?'network_or_policy':'error';
function safeDiagnostic(phase,phaseOutcome,target,cleanup=false,status=null){
 return Object.freeze({phase:possiblePhases.has(phase)?phase:'edge.receipt',outcome:possibleOutcomes.has(phaseOutcome)?phaseOutcome:'error',
  target:targets.has(target)?target:null,cleanup:cleanup===true,status:Number.isSafeInteger(status)&&status>=100&&status<=599?status:null});
}
const rpcName=(name,args,cleanup)=>name==='owner_stage_mp3_status_v1'?'mode.before':
 name==='owner_list_stage_mp3_fixtures_v1'?'fixture.list':name==='owner_create_stage_mp3_fixture_v1'?'fixture.create':
 name==='owner_stage_mp3_fixture_action_v1'?(args?.p_start===true?'fixture.open':'fixture.close'):null;
export function stageConnectViolation(event){
 const directive=event?.effectiveDirective;
 if(directive!=='connect-src'||event?.disposition!=='enforce')return null;
 try{const blocked=new URL(event.blockedURI);if(blocked.origin!==ORIGIN)return null;}catch{return null;}
 return safeDiagnostic('browser.csp','blocked_by_csp',null);
}
export async function verifyOwnStageMp3({client,publicKey,isCurrent,validateSession,file,allowCreateFixture=false,fetchImpl=fetch,onProgress=()=>{},onDiagnostic=()=>{}}){
 if(!isCurrent()||!file||!Number.isSafeInteger(file.size)||file.size<4||file.size>4096)throw Error('Choose a valid private test MP3 no larger than 4 KiB.');
 let actor,authSession,room,fixtureRequest,fixtureAttempted=false,playAttempted=false,playing=null,visit,asset,expected,proof,oldModeRevision,modeReading=false;
 const report=(p,o,t,c,s)=>{try{onDiagnostic(safeDiagnostic(p,o,t,c,s));}catch{}};
 const observe=async(phase,t,c,fn)=>{report(phase,'begin',t,c);try{const r=await fn();report(phase,'ok',t,c);return r;}
  catch(e){report(phase,safeOut(e),t,c);throw e;}};
 const failure=(t,c)=>report('edge.receipt','error',t,c);
 const session=async(cleanup=false)=>{
  if(!cleanup&&!isCurrent())throw Error('Test page changed.');
  const response=await client.auth.getSession(),s=response.data?.session;
  if(response.error||!s?.user?.id||(actor&&actor!==s.user.id))throw Error('Staging account changed.');
  validateSession(s);
  let claims;
  try{const part=s.access_token.split('.')[1];claims=JSON.parse(atob(part.replace(/-/g,'+').replace(/_/g,'/')));}
  catch{throw Error('Staging session could not be verified.');}
  if(claims.iss!==ORIGIN+'/auth/v1'||claims.sub!==s.user.id||claims.role!=='authenticated'||claims.is_anonymous===true||
     !UUID.test(claims.session_id??'')||(authSession&&authSession!==claims.session_id))throw Error('The exact Staging session changed.');
  actor=s.user.id;authSession=claims.session_id;return s;
 };
 const rpc=async(name,args,cleanup=false)=>{
  const target=name==='owner_stage_mp3_status_v1'&&modeReading?'mode.after':rpcName(name,args,cleanup);
  if(name==='owner_stage_mp3_status_v1')modeReading=true;
  const s=await observe('rpc.auth.before',target,cleanup,()=>session(cleanup));
  report(target,'begin',target,cleanup);
  let r;
  try{r=await client.rpc(name,args).setHeader('Authorization','Bearer '+s.access_token);}
  catch(e){report(target,safeOut(e),target,cleanup);throw e;}
  report(target,r.error?'error':'ok',target,cleanup,r.status);
  await observe('rpc.auth.after',target,cleanup,()=>session(cleanup));
  if(r.error)throw Error('Staging verification request was rejected.');return r.data;
 };
 const request=async(path,{method='POST',body,headers={}}={},cleanup=false)=>{
  if(!/^\/functions\/v1\/stage-room-mp3-(?:upload\/v1\/(?:reserve|upload\/[a-f0-9-]{36})|broker\/control\/(?:join|describe|change)|range\/v1\/room-music\/(?:ticket|[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}))$/.test(path))throw Error('Unapproved Stage route.');
  const label=edgeLabel(path),s=await observe('edge.auth.before',label,cleanup,()=>session(cleanup));
  report('edge.fetch','begin',label,cleanup);
  let r;
  try{
   r=await fetchImpl(ORIGIN+path,{method,headers:{apikey:publicKey,authorization:'Bearer '+s.access_token,...headers},body,redirect:'error',signal:AbortSignal.timeout(30000)});
  }catch(e){report('edge.fetch',safeOut(e),label,cleanup);throw e;}
  // Report actual HTTP status before awaiting the SDK session again.
  report('edge.fetch','http',label,cleanup,r.status);
  await observe('edge.auth.after',label,cleanup,()=>session(cleanup));
  if(r.redirected){failure(label,cleanup);throw Error('Staging response redirected.');}return r;
 };
 const post=async(path,data,cleanup=false)=>{
  const r=await request(path,{body:JSON.stringify(data),headers:{'content-type':'application/json'}},cleanup);
  if(r.status!==200){failure(edgeLabel(path),cleanup);throw Error('Staging server did not verify this step.');}
  return observe('edge.json',edgeLabel(path),cleanup,()=>r.json());
 };
 const control='/functions/v1/stage-room-mp3-broker/control/';
 const args=()=>({p_room:room,p_epoch:visit.epoch,p_visit:visit.visit,p_generation:visit.generation});
 const digest=async b=>hex(await crypto.subtle.digest('SHA-256',b));
 const fits=(r)=>UUID.test(r?.id??'')&&r.visibility==='private'&&r.is_service_room===false&&r.is_live===false;
 const list=async(cleanup=false)=>{
  const list=await rpc('owner_list_stage_mp3_fixtures_v1',{},cleanup);
  if(!Array.isArray(list)||list.length>100||list.some(r=>!fits(r))||new Set(list.map(x=>x.id)).size!==list.length)
   throw Error('Stage did not verify the eligible fixture list.');
  return list;
 };
 const matches=s=>s?.role==='owner'&&s.canShare===true&&s.scope?.actor===actor&&s.scope?.room===room&&
   s.scope.visit===visit.visit&&s.scope.epoch===visit.epoch&&s.scope.generation===visit.generation&&Number.isSafeInteger(s.revision)&&s.revision>=0;
 const describe=(cleanup=false)=>post(control+'describe',{p_room:room,p_epoch:visit.epoch,p_visit:visit.visit,p_gen:visit.generation},cleanup);
 try{
  await observe('session.entry',null,false,()=>session());
  const source=new Uint8Array(await observe('file.read',null,false,()=>file.arrayBuffer()));if(source.length!==file.size||source.length>4096)throw Error('Test file changed.');
  const sha256=await observe('file.digest',null,false,()=>digest(source));
  const mode=await rpc('owner_stage_mp3_status_v1',{});
  if(mode?.environment!=='staging'||mode.panel_enabled!==false||!Number.isSafeInteger(mode.revision))throw Error('The global Stage MP3 setting must remain OFF during this rehearsal.');
  oldModeRevision=mode.revision;
  onProgress('Finding an empty private, non-service Staging fixture…');
  let rooms=await list();
  if(rooms.length===0){
   if(allowCreateFixture!==true)throw Error('No existing private Stage fixture. Authorize creating the retained test room before continuing.');
   const created=await rpc('owner_create_stage_mp3_fixture_v1',{});
   if(created?.created!==true)throw Error('An eligible private Staging fixture could not be created.');
   rooms=await list();
   if(rooms.length!==1)throw Error('The new private Staging fixture could not be identified exactly.');
  }
  // Do not repurpose any public, service, live or occupied room. Prefer the dedicated test fixture.
  const dedicated=rooms.filter(r=>r.name==='Private MP3 test');
  if(dedicated.length===1)room=dedicated[0].id;
  else if(dedicated.length===0&&rooms.length===1)room=rooms[0].id;
  else throw Error('The private Staging fixture is ambiguous.');
  fixtureRequest=crypto.randomUUID();
  const fixtureArgs={p_room:room,p_request:fixtureRequest};
  fixtureAttempted=true; // Still close this exact request if the start response is lost after commit.
  const scope=await rpc('owner_stage_mp3_fixture_action_v1',{...fixtureArgs,p_start:true});
  const expiresAt=Date.parse(scope?.expiresAt);
  if(scope?.environment!=='staging'||scope?.testEnabled!==true||!Number.isFinite(expiresAt)||expiresAt<=Date.now()||expiresAt-Date.now()>900000)
   throw Error('Bounded Founder test scope was not verified.');
  onProgress('Opening the verified private Stage music visit…');
  visit=await post(control+'join',{p_room:room,p_request:crypto.randomUUID(),p_native_instance:crypto.randomUUID(),p_native_generation:1});
  if(!UUID.test(visit?.visit??'')||!UUID.test(visit?.epoch??'')||!Number.isSafeInteger(visit.generation))throw Error('Staging visit was not verified.');
  const state=await describe();
  if(!matches(state)||state.asset!==null)throw Error('The private fixture and its idle playback were not verified.');
  expected=state.revision;
  onProgress('Uploading and verifying the private test MP3…');
  const reserved=await post('/functions/v1/stage-room-mp3-upload/v1/reserve',{room,epoch:visit.epoch,visit:visit.visit,generation:visit.generation,requestId:crypto.randomUUID(),bytes:source.length,sha256,confirm:true});
  asset=reserved.asset;if(!UUID.test(asset??''))throw Error('Upload reservation was not verified.');
  const uploaded=await request('/functions/v1/stage-room-mp3-upload/v1/upload/'+asset,{method:'PUT',headers:{'content-type':'audio/mpeg','x-confirm-room-share':'1','x-content-sha256':sha256},body:source});
  if(uploaded.status!==200)throw Error('Private upload did not complete.');
  const receipt=await uploaded.json();if(receipt.asset!==asset||receipt.bytes!==source.length)throw Error('Uploaded asset does not match the source.');
  playAttempted=true;
  const p=await post(control+'change',{...args(),p_request:crypto.randomUUID(),p_expected:expected,p_op:'play',p_asset:asset});
  if(p.playing!==true||p.stopped!==false||p.revision!==expected+1)throw Error('Private playback was not verified.');playing=p.revision;
  onProgress('Comparing streamed bytes with the uploaded MP3…');
  const base='/functions/v1/stage-room-mp3-range/v1/room-music/';
  const t=await post(base+'ticket',{room,epoch:visit.epoch,visit:visit.visit,generation:visit.generation,asset,revision:playing});
  if(!/^fmp1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{43}$/.test(t.ticket??''))throw Error('Private range authorization was not verified.');
  const end=source.length-1,out=await request(base+[room,visit.epoch,asset].join('/'),{method:'GET',headers:{authorization:'Bearer '+t.ticket,range:'bytes=0-'+end}});
  if(out.status!==206||out.headers.get('content-type')!=='audio/mpeg'||out.headers.get('content-range')!==`bytes 0-${end}/${source.length}`||Number(out.headers.get('content-length'))!==end+1)throw Error('Private range response did not match the upload.');
  const received=new Uint8Array(await observe('edge.range.read','range.get',false,()=>out.arrayBuffer()));
  if(received.length!==end+1||received.some((b,i)=>b!==source[i]))throw Error('Private range bytes differ from the uploaded MP3.');
  proof={kind:'authenticated-stage-server-observation',verifiedAt:new Date().toISOString(),assetSha256:sha256,bytes:source.length,rangeBytes:received.length,verifiedRangeSha256:await digest(received),revision:playing,phoneTested:false};
 }finally{
  let failed=false;
  if(playAttempted){
   try{
    // If the play response was lost after commit, reconcile only our asset and exact next revision.
    // Never stop a different track, revision or session. Always attempt exact fixture closure below.
    const actual=await describe(true);
    if(!matches(actual))failed=true;
    else if(actual.asset===asset&&actual.revision===expected+1){
     const stopped=await post(control+'change',{...args(),p_request:crypto.randomUUID(),p_expected:actual.revision,p_op:'stop'},true);
     if(stopped?.stopped!==true||stopped.playing!==false||stopped.revision!==actual.revision+1)failed=true;
    }else if(actual.asset!==null||actual.revision!==expected)failed=true;
   }catch{failed=true;}
  }
  if(fixtureAttempted){
   try{
    const closed=await rpc('owner_stage_mp3_fixture_action_v1',{p_room:room,p_request:fixtureRequest,p_start:false},true);
    if(closed?.fixtureClosed!==true||!(await list(true)).some(r=>r.id===room))failed=true;
   }catch{failed=true;}
  }
  if(failed)throw Error('Exact Stage fixture cleanup could not be verified. Check the private Stage scope before retrying.');
 }
 const after=await rpc('owner_stage_mp3_status_v1',{});
 if(after?.environment!=='staging'||after.panel_enabled!==false||after.revision!==oldModeRevision||after.server_ready!==true)
  throw Error('Stage server readiness or unchanged MP3 mode was not verified.');
 return {...proof,fullRangeVerified:true,fixtureClosed:true,globalPreferenceUnchanged:true,serverReadyAfterCleanup:true};
}
export function mountPrivateMp3Test({root,...options}){
 const d=root.ownerDocument,section=d.createElement('section'),title=d.createElement('h3'),note=d.createElement('p'),file=d.createElement('input'),allowLabel=d.createElement('label'),allowCreate=d.createElement('input'),run=d.createElement('button'),status=d.createElement('p'),proof=d.createElement('pre'),diagnostic=d.createElement('pre');
 title.textContent='Verify private MP3 in your test room';note.textContent='Uses or creates one empty private non-service Staging fixture. The full test file is compared, playback stops, and this exact fixture visit closes. The main MP3 setting stays OFF.';
 file.type='file';file.accept='.mp3,audio/mpeg';file.setAttribute('aria-label','Test MP3 up to 4 KiB');run.type='button';run.textContent='Run private Staging MP3 test';status.setAttribute('role','status');proof.setAttribute('aria-label','Staging MP3 verification evidence');
 allowCreate.type='checkbox';allowCreate.checked=false;allowCreate.setAttribute('aria-label','Allow creation of a retained private Stage test room');allowLabel.textContent='Allow creation if none exists. This uses the one ordinary Stage room slot and remains after the test. ';allowLabel.append(allowCreate);
 diagnostic.setAttribute('aria-label','Redacted Stage MP3 test diagnostics');
 section.append(title,note,file,allowLabel,run,status,proof,diagnostic);root.append(section);
 run.onclick=async()=>{
  if(run.disabled||!options.isCurrent())return;
  run.disabled=true;proof.textContent='';diagnostic.textContent='';
  const timeline=[],started=performance.now(),startedAt=new Date().toISOString();
  const showTrace=(record)=>{
   if(!options.isCurrent())return;
   const x=safeDiagnostic(record.phase,record.outcome,record.target,record.cleanup,record.status);
   if(timeline.length>=110)timeline.shift();
   timeline.push({ms:Math.round(performance.now()-started),...x});
   diagnostic.textContent=JSON.stringify({startedAt,events:timeline},null,2);
  };
  const csp=(event)=>{const record=stageConnectViolation(event);if(record)showTrace(record);};
  d.addEventListener('securitypolicyviolation',csp);
  try{
   const result=await verifyOwnStageMp3({...options,file:file.files?.[0],allowCreateFixture:allowCreate.checked===true,
    onProgress:t=>{if(options.isCurrent())status.textContent=t;},onDiagnostic:showTrace});
   if(options.isCurrent()){proof.textContent=JSON.stringify(result,null,2);status.textContent='Upload and private stream matched. Playback stopped, test scope closed and test room left.';}
  }catch{
   if(options.isCurrent()){
    const last=timeline.find(x=>!x.cleanup&&['timeout','aborted','network_or_policy','error','blocked_by_csp'].includes(x.outcome));
    status.textContent=last?'Test stopped at '+(last.target||last.phase)+' ('+last.outcome+'). Review the redacted diagnostics and cleanup.':
      'Verification did not complete. Review the redacted steps before retrying.';
   }
  }finally{
   d.removeEventListener('securitypolicyviolation',csp);
   run.disabled=false;
  }
 };
}
